import { useCallback, useMemo } from 'react';
import { useTripActions, useTripState } from '../context/TripProvider.jsx';
import { filterCards } from '../utils/helpers.js';
import DayColumn from './DayColumn.jsx';

// Keep keyboard focus on a card after a button moved it somewhere else.
function refocus(cardId, direction) {
  setTimeout(() => {
    const find = () =>
      document.querySelector(`[data-card-id="${cardId}"] [data-action="${direction}"]`);
    if (find()) {
      find().focus();
      return;
    }
    // The card is outside a virtualized window: scroll the lists to the end.
    document.querySelectorAll('[data-virtual-list]').forEach((list) => {
      if (direction === 'left' || direction === 'right')
        list.scrollTop = list.scrollHeight;
    });
    setTimeout(() => find()?.focus(), 50);
  }, 0);
}

export default function ItineraryBoard({ filters, currency, ...handlers }) {
  const { data } = useTripState();
  const { dropCard, nudgeCard, renameDay, addDay } = useTripActions();
  const { query, tags } = filters;

  const columns = useMemo(
    () =>
      data.days
        .filter((day) => !day.archived)
        .map((day) => {
          const cards = data.cardsByDay[day.id];
          return { day, cards, visible: filterCards(cards, query, tags) };
        }),
    [data.days, data.cardsByDay, query, tags],
  );

  const move = useCallback(
    (cardId, direction) => {
      nudgeCard(cardId, direction);
      refocus(cardId, direction);
    },
    [nudgeCard],
  );

  if (columns.length === 0) {
    return (
      <div className="m-4 rounded-lg border border-dashed border-slate-500 p-8 text-center">
        <p className="mb-3">Your trip has no day columns yet.</p>
        <button type="button" className="btn btn-primary" onClick={addDay}>
          Add your first day
        </button>
      </div>
    );
  }

  return (
    <div className="flex gap-3 overflow-x-auto p-4">
      {columns.map(({ day, cards, visible }) => (
        <DayColumn
          key={day.id}
          day={day}
          cards={cards}
          visible={visible}
          currency={currency}
          onDrop={dropCard}
          onMove={move}
          onRename={renameDay}
          {...handlers}
        />
      ))}
    </div>
  );
}
