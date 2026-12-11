// All trip changes happen here. The reducer is pure: ids and timestamps come in actions.
//
// data   : what the user sees { meta, budget, days, cardsByDay }
// synced : last copy the server confirmed, by key ("card:<id>" / "day:<id>")
// dirty  : keys that still have to be sent to the server (the offline queue)

const HISTORY_LIMIT = 50;

export const initialState = {
  data: null,
  synced: {},
  dirty: [],
  past: [],
  future: [],
  conflict: null,
  toast: null,
  announcement: '',
};

// The server-shaped copy of one day or card, or null if it does not exist.
export function getRecord(data, key) {
  const [kind, id] = key.split(':');
  if (kind === 'day') {
    const position = data.days.findIndex((day) => day.id === id);
    return position < 0 ? null : { ...data.days[position], position };
  }
  for (const [dayId, cards] of Object.entries(data.cardsByDay)) {
    const position = cards.findIndex((card) => card.id === id);
    if (position >= 0) return { ...cards[position], dayId, position };
  }
  return null;
}

// key -> signature that changes whenever that day or card is changed
function signatures(data) {
  const map = new Map();
  for (const day of data.days) map.set(`day:${day.id}`, day.lastModifiedAt);
  for (const [dayId, cards] of Object.entries(data.cardsByDay)) {
    for (const card of cards) {
      map.set(`card:${card.id}`, `${card.lastModifiedAt}|${dayId}`);
    }
  }
  return map;
}

function changedKeys(before, after) {
  const a = signatures(before);
  const b = signatures(after);
  const keys = new Set([...a.keys(), ...b.keys()]);
  return [...keys].filter((key) => a.get(key) !== b.get(key));
}

export function syncedFrom(data) {
  return Object.fromEntries(
    [...signatures(data).keys()].map((key) => [key, getRecord(data, key)]),
  );
}

const addDirty = (dirty, keys) => [...new Set([...dirty, ...keys])];

// A user change: remember the old data for undo and queue what changed.
function commit(state, data, announcement = '') {
  return {
    ...state,
    data,
    past: [...state.past, state.data].slice(-HISTORY_LIMIT),
    future: [],
    dirty: addDirty(state.dirty, changedKeys(state.data, data)),
    announcement,
  };
}

function findCard(data, cardId) {
  for (const [dayId, cards] of Object.entries(data.cardsByDay)) {
    const index = cards.findIndex((card) => card.id === cardId);
    if (index >= 0) return { dayId, index, card: cards[index] };
  }
  return null;
}

// Only the columns that change get a new array, so other columns do not re-render.
function setColumn(data, dayId, cards) {
  return { ...data, cardsByDay: { ...data.cardsByDay, [dayId]: cards } };
}

function updateDay(data, dayId, changes) {
  return {
    ...data,
    days: data.days.map((day) => (day.id === dayId ? { ...day, ...changes } : day)),
  };
}

function removeCard(data, cardId) {
  const found = findCard(data, cardId);
  if (!found) return data;
  return setColumn(
    data,
    found.dayId,
    data.cardsByDay[found.dayId].filter((card) => card.id !== cardId),
  );
}

function insertCard(data, dayId, card, index) {
  const cards = [...(data.cardsByDay[dayId] ?? [])];
  cards.splice(index, 0, card);
  return setColumn(data, dayId, cards);
}

function move(state, cardId, toDayId, index, now) {
  const found = findCard(state.data, cardId);
  const target = state.data.days.find((day) => day.id === toDayId);
  if (!found || !target) return state;
  if (found.dayId === toDayId && found.index === index) return state;
  const card = { ...found.card, lastModifiedAt: now };
  const data = insertCard(removeCard(state.data, cardId), toDayId, card, index);
  const position = data.cardsByDay[toDayId].indexOf(card) + 1;
  return commit(
    state,
    data,
    `Moved ${card.title} to ${target.title}, position ${position}.`,
  );
}

// Put one day or card back to a given server record (null = it should not exist).
function applyRecord(data, key, record) {
  const [kind, id] = key.split(':');

  if (kind === 'card') {
    const without = removeCard(data, id);
    if (!record) return without;
    const { dayId, position, ...card } = record;
    const target = without.days.some((day) => day.id === dayId)
      ? dayId
      : without.days[0].id;
    return insertCard(without, target, card, position);
  }

  const days = data.days.filter((day) => day.id !== id);
  const cardsByDay = { ...data.cardsByDay };
  if (!record) {
    delete cardsByDay[id];
    return { ...data, days, cardsByDay };
  }
  const { position, ...day } = record;
  days.splice(position, 0, day);
  cardsByDay[id] ??= [];
  return { ...data, days, cardsByDay };
}

// Undo a change the server rejected with HTTP 500.
function rollback(state, key) {
  let { data } = state;
  const removed = [key];

  // A new day that failed to save may already hold cards: send them back first.
  if (key.startsWith('day:') && !state.synced[key]) {
    for (const card of data.cardsByDay[key.slice(4)] ?? []) {
      const cardKey = `card:${card.id}`;
      data = applyRecord(data, cardKey, state.synced[cardKey] ?? null);
      removed.push(cardKey);
    }
  }
  data = applyRecord(data, key, state.synced[key] ?? null);

  // Drop undo steps that would now change nothing.
  const past = [...state.past];
  while (past.length && changedKeys(past.at(-1), data).length === 0) past.pop();

  return {
    ...state,
    data,
    past,
    future: [],
    dirty: state.dirty.filter((item) => !removed.includes(item)),
  };
}

function travel(state, from, to, label) {
  if (!state[from].length) return state;
  const data = state[from].at(-1);
  return {
    ...state,
    data,
    [from]: state[from].slice(0, -1),
    [to]: [...state[to], state.data],
    dirty: addDirty(state.dirty, changedKeys(state.data, data)),
    announcement: `${label} done.`,
  };
}

export function tripReducer(state, action) {
  const { data } = state;
  const { now } = action;

  switch (action.type) {
    case 'HYDRATE':
      return { ...initialState, ...action.saved };

    case 'RENAME_TRIP':
      return commit(state, {
        ...data,
        meta: { ...data.meta, name: action.name, lastModifiedAt: now },
      });

    case 'SET_BUDGET':
      return commit(state, { ...data, budget: action.budget });

    case 'ADD_DAY': {
      const number = data.days.filter((day) => !day.unscheduled).length + 1;
      const day = {
        id: action.id,
        title: `Day ${number}`,
        archived: false,
        unscheduled: false,
        version: 0,
        lastModifiedAt: now,
      };
      return commit(
        state,
        {
          ...data,
          days: [...data.days, day],
          cardsByDay: { ...data.cardsByDay, [day.id]: [] },
        },
        `Added ${day.title}.`,
      );
    }

    case 'RENAME_DAY':
      return commit(
        state,
        updateDay(data, action.dayId, { title: action.title, lastModifiedAt: now }),
      );

    case 'SET_ARCHIVED':
      return commit(
        state,
        updateDay(data, action.dayId, { archived: action.archived, lastModifiedAt: now }),
        action.archived ? 'Day archived.' : 'Day restored.',
      );

    case 'ADD_CARD': {
      const card = { ...action.values, id: action.id, version: 0, lastModifiedAt: now };
      const end = data.cardsByDay[action.dayId].length;
      return commit(
        state,
        insertCard(data, action.dayId, card, end),
        `Added ${card.title}.`,
      );
    }

    case 'EDIT_CARD': {
      const found = findCard(data, action.cardId);
      if (!found) return state;
      const card = { ...found.card, ...action.values, lastModifiedAt: now };
      const cards = data.cardsByDay[found.dayId].map((item) =>
        item.id === card.id ? card : item,
      );
      return commit(state, setColumn(data, found.dayId, cards), `Saved ${card.title}.`);
    }

    case 'DELETE_CARD':
      return commit(state, removeCard(data, action.cardId), 'Activity deleted.');

    // Drag and drop: place the card before/after another card, or at the end.
    case 'DROP_CARD': {
      const { cardId, toDayId, targetId, after } = action;
      if (cardId === targetId) return state;
      const others = (data.cardsByDay[toDayId] ?? []).filter((c) => c.id !== cardId);
      const targetIndex = others.findIndex((c) => c.id === targetId);
      const index = targetIndex < 0 ? others.length : targetIndex + (after ? 1 : 0);
      return move(state, cardId, toDayId, index, now);
    }

    // Keyboard buttons: up/down inside a day, left/right between days.
    case 'NUDGE_CARD': {
      const found = findCard(data, action.cardId);
      if (!found) return state;
      const { dayId, index } = found;
      if (action.direction === 'up' || action.direction === 'down') {
        const next = index + (action.direction === 'up' ? -1 : 1);
        if (next < 0 || next >= data.cardsByDay[dayId].length) return state;
        return move(state, action.cardId, dayId, next, now);
      }
      const visible = data.days.filter((day) => !day.archived);
      const column = visible.findIndex((day) => day.id === dayId);
      const target = visible[column + (action.direction === 'left' ? -1 : 1)];
      if (!target) return state;
      const end = data.cardsByDay[target.id].length;
      return move(state, action.cardId, target.id, end, now);
    }

    case 'UNDO':
      return travel(state, 'past', 'future', 'Undo');
    case 'REDO':
      return travel(state, 'future', 'past', 'Redo');

    case 'SYNC_OK': {
      const { key, record } = action;
      // Was the item changed again while the request was in flight?
      const current = getRecord(data, key);
      const unchanged =
        current?.lastModifiedAt === action.sent?.lastModifiedAt &&
        current?.dayId === action.sent?.dayId;
      let nextData = data;
      if (current && record) {
        const { position, dayId, ...item } = { ...current, version: record.version };
        nextData = applyRecord(data, key, {
          ...item,
          position,
          ...(dayId && { dayId }),
        });
      }
      return {
        ...state,
        data: nextData,
        synced: { ...state.synced, [key]: record },
        dirty: unchanged ? state.dirty.filter((item) => item !== key) : [...state.dirty],
      };
    }

    case 'SYNC_FAILED':
      return { ...rollback(state, action.key), toast: action.message };

    case 'SYNC_CONFLICT':
      return { ...state, conflict: { key: action.key, server: action.server } };

    case 'RESOLVE_CONFLICT': {
      const { key, server } = state.conflict;
      // Either way we now know the server's version.
      const synced = { ...state.synced, [key]: server };
      if (action.keepMine) {
        return { ...state, synced, conflict: null, dirty: [...state.dirty] };
      }
      return {
        ...state,
        synced,
        data: applyRecord(data, key, server),
        past: [],
        future: [],
        conflict: null,
        dirty: state.dirty.filter((item) => item !== key),
      };
    }

    case 'CLEAR_TOAST':
      return { ...state, toast: null };

    default:
      return state;
  }
}
