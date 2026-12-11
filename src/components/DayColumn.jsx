import { memo, useMemo, useState } from 'react';
import {
  dayTotals,
  formatDuration,
  formatMoney,
  OVERPACKED_MINUTES,
} from '../utils/helpers.js';
import ActivityCard from './ActivityCard.jsx';
import InlineEditor from './InlineEditor.jsx';

const VIRTUALIZE_ABOVE = 30;
const ROW = 136; // card height (128px) + gap (8px)
const VIEWPORT = 544;
const OVERSCAN = 4;

// Custom windowing: only the rows near the scroll position are in the DOM.
function CardList({ cards, label, renderCard }) {
  const [scrollTop, setScrollTop] = useState(0);
  const virtual = cards.length > VIRTUALIZE_ABOVE;

  if (!virtual) {
    return (
      <ul aria-label={label} className="flex flex-col gap-2">
        {cards.map((card) => (
          <li key={card.id}>{renderCard(card)}</li>
        ))}
      </ul>
    );
  }

  const maxTop = cards.length * ROW - VIEWPORT;
  const top = Math.min(scrollTop, maxTop);
  const start = Math.max(0, Math.floor(top / ROW) - OVERSCAN);
  const end = Math.min(cards.length, Math.ceil((top + VIEWPORT) / ROW) + OVERSCAN);

  return (
    <div
      data-virtual-list
      className="overflow-y-auto"
      style={{ height: VIEWPORT }}
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
    >
      <ul aria-label={label} className="relative" style={{ height: cards.length * ROW }}>
        {cards.slice(start, end).map((card, i) => (
          <li
            key={card.id}
            aria-setsize={cards.length}
            aria-posinset={start + i + 1}
            className="absolute inset-x-0 pr-1"
            style={{ top: (start + i) * ROW }}
          >
            {renderCard(card)}
          </li>
        ))}
      </ul>
    </div>
  );
}

function DayColumn({
  day,
  cards,
  visible,
  currency,
  onAdd,
  onRename,
  onArchive,
  onDrop,
  ...cardActions
}) {
  const [dragOver, setDragOver] = useState(false);
  const totals = useMemo(() => dayTotals(cards), [cards]);
  const overpacked = totals.minutes > OVERPACKED_MINUTES;

  const handleDrop = (event) => {
    event.preventDefault();
    setDragOver(false);
    const cardId = event.dataTransfer.getData('text/plain');
    const target = event.target.closest('[data-card-id]');
    let after = false;
    if (target) {
      const box = target.getBoundingClientRect();
      after = event.clientY > box.top + box.height / 2;
    }
    onDrop(cardId, day.id, target?.dataset.cardId ?? null, after);
  };

  return (
    // Mouse drag only; keyboard users have the move buttons on every card.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section
      data-day-id={day.id}
      aria-label={day.title}
      tabIndex={-1}
      onDragOver={(event) => {
        event.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setDragOver(false);
      }}
      onDrop={handleDrop}
      className={`flex w-72 shrink-0 flex-col gap-2 self-start rounded-lg border-2 p-2 ${
        dragOver
          ? 'border-dashed border-blue-600 bg-blue-100 dark:bg-blue-950'
          : 'border-transparent bg-slate-200 dark:bg-slate-900'
      }`}
    >
      <header className="flex flex-col gap-1">
        <h2 className="font-semibold">
          <InlineEditor
            value={day.title}
            label="day title"
            onSave={(title) => onRename(day.id, title)}
          />
        </h2>
        <p className="text-sm text-slate-700 dark:text-slate-300">
          {formatDuration(totals.minutes)} · {formatMoney(totals.cost, currency)}
        </p>
        {overpacked && (
          <p
            role="status"
            className="rounded border border-amber-700 bg-amber-100 px-2 py-1 text-sm font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200"
          >
            <span aria-hidden="true">⚠ </span>Overpacked Day: more than 12 hours
          </p>
        )}
        <div className="flex gap-1">
          <button
            type="button"
            className="btn btn-small"
            aria-label={`Add activity to ${day.title}`}
            onClick={() => onAdd(day.id)}
          >
            + Activity
          </button>
          <button
            type="button"
            className="btn btn-small"
            aria-label={`Archive ${day.title}`}
            onClick={() => onArchive(day.id)}
          >
            Archive
          </button>
        </div>
      </header>

      {visible.length === 0 ? (
        <p className="rounded border border-dashed border-slate-500 p-4 text-center text-sm">
          {cards.length === 0
            ? 'No activities yet. Add one or drag a card here.'
            : 'No activities match your filters.'}
        </p>
      ) : (
        <CardList
          cards={visible}
          label={`Activities in ${day.title}`}
          renderCard={(card) => (
            <ActivityCard card={card} currency={currency} {...cardActions} />
          )}
        />
      )}
    </section>
  );
}

// Filtering makes new arrays, so compare `visible` item by item.
function sameProps(prev, next) {
  return Object.keys(next).every((key) =>
    key === 'visible'
      ? prev.visible.length === next.visible.length &&
        prev.visible.every((card, i) => card === next.visible[i])
      : prev[key] === next[key],
  );
}

export default memo(DayColumn, sameProps);
