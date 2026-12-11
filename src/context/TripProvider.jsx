import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react';
import { pushChange, resetServer } from '../services/api.js';
import { loadTrip, saveTrip } from '../services/storage.js';
import { makeSampleTrip, newId } from '../utils/helpers.js';
import { getRecord, initialState, syncedFrom, tripReducer } from './tripReducer.js';

const SYNC_EVERY_MS = 30000;
const HYDRATE_DELAY_MS = 400; // long enough to see the loading skeleton

// Two contexts: components that only need actions do not re-render on data changes.
const StateContext = createContext(null);
const ActionsContext = createContext(null);
export const useTripState = () => useContext(StateContext);
export const useTripActions = () => useContext(ActionsContext);

const freshSave = (data) => ({ data, synced: syncedFrom(data), dirty: [] });

export function TripProvider({ children }) {
  const [state, dispatch] = useReducer(tripReducer, initialState);
  const stateRef = useRef(state);
  const busyRef = useRef(false);

  // Hydrate once from localStorage.
  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch({ type: 'HYDRATE', saved: loadTrip() ?? freshSave(makeSampleTrip()) });
    }, HYDRATE_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  // Persist after every change.
  useEffect(() => {
    stateRef.current = state;
    if (state.data) saveTrip(state);
  }, [state]);

  // Send the oldest queued change. One request at a time.
  const flush = useCallback(async () => {
    const { data, dirty, synced, conflict } = stateRef.current;
    if (busyRef.current || conflict || !dirty.length || !navigator.onLine) return;

    const key = dirty[0];
    const record = getRecord(data, key);
    const base = synced[key] ?? null;
    if (!record && !base) {
      // created and removed before the server ever saw it
      dispatch({ type: 'SYNC_OK', key, record: null, sent: null });
      return;
    }

    busyRef.current = true;
    const result = await pushChange({
      key,
      record,
      base,
      baseVersion: base?.version ?? 0,
      dayIds: data.days.filter((day) => !day.archived).map((day) => day.id),
    });
    busyRef.current = false;

    if (result.status === 'ok') {
      dispatch({ type: 'SYNC_OK', key, record: result.record, sent: record });
    } else if (result.status === 'conflict') {
      dispatch({ type: 'SYNC_CONFLICT', key, server: result.record });
    } else if (result.status === 'error') {
      const name = (record ?? base).title;
      dispatch({
        type: 'SYNC_FAILED',
        key,
        message: `Server error ${result.code}: your change to "${name}" was rolled back.`,
      });
    }
  }, []);

  // Sync as soon as something is queued (optimistic: the UI has already changed).
  useEffect(() => {
    flush();
  }, [flush, state.dirty, state.conflict]);

  // Background sync: on reconnect and every 30 seconds.
  useEffect(() => {
    window.addEventListener('online', flush);
    const timer = setInterval(flush, SYNC_EVERY_MS);
    return () => {
      window.removeEventListener('online', flush);
      clearInterval(timer);
    };
  }, [flush]);

  // dispatch never changes, so these functions are stable for the app's lifetime.
  const actions = useMemo(() => {
    const send = (type, payload) =>
      dispatch({ type, now: new Date().toISOString(), ...payload });
    return {
      renameTrip: (name) => send('RENAME_TRIP', { name }),
      setBudget: (budget) => send('SET_BUDGET', { budget }),
      addDay: () => send('ADD_DAY', { id: newId() }),
      renameDay: (dayId, title) => send('RENAME_DAY', { dayId, title }),
      setArchived: (dayId, archived) => send('SET_ARCHIVED', { dayId, archived }),
      addCard: (dayId, values) => send('ADD_CARD', { dayId, values, id: newId() }),
      editCard: (cardId, values) => send('EDIT_CARD', { cardId, values }),
      deleteCard: (cardId) => send('DELETE_CARD', { cardId }),
      dropCard: (cardId, toDayId, targetId, after) =>
        send('DROP_CARD', { cardId, toDayId, targetId, after }),
      nudgeCard: (cardId, direction) => send('NUDGE_CARD', { cardId, direction }),
      undo: () => send('UNDO'),
      redo: () => send('REDO'),
      resolveConflict: (keepMine) => send('RESOLVE_CONFLICT', { keepMine }),
      clearToast: () => send('CLEAR_TOAST'),
      replaceTrip: async (data) => {
        await resetServer();
        dispatch({ type: 'HYDRATE', saved: freshSave(data) });
      },
    };
  }, []);

  return (
    <ActionsContext.Provider value={actions}>
      <StateContext.Provider value={state}>{children}</StateContext.Provider>
    </ActionsContext.Provider>
  );
}
