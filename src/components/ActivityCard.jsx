import { memo } from 'react';
import { formatDuration, formatMoney } from '../utils/helpers.js';

const MOVES = [
  ['up', '↑', 'up'],
  ['down', '↓', 'down'],
  ['left', '←', 'to previous day'],
  ['right', '→', 'to next day'],
];

// Fixed height, so virtualized columns can calculate positions.
function ActivityCard({ card, currency, onView, onEdit, onDelete, onMove }) {
  return (
    // Mouse drag only; keyboard users have the move buttons on every card.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <article
      draggable
      data-card-id={card.id}
      aria-label={card.title}
      onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', card.id);
        event.dataTransfer.effectAllowed = 'move';
      }}
      className="flex h-32 cursor-grab flex-col justify-between rounded-md border border-slate-300 bg-white p-2 dark:border-slate-600 dark:bg-slate-800"
    >
      <h3 className="truncate text-sm font-semibold">
        <button
          type="button"
          className="max-w-full cursor-pointer truncate hover:underline"
          onClick={() => onView(card.id)}
        >
          {card.title}
        </button>
      </h3>
      <p className="text-xs text-slate-700 dark:text-slate-300">
        {formatDuration(card.duration)} · {formatMoney(card.cost, currency)}
      </p>
      <p className="flex h-5 gap-1 overflow-hidden text-xs">
        {card.tags.map((tag) => (
          <span key={tag} className="rounded bg-slate-200 px-1.5 dark:bg-slate-700">
            {tag}
          </span>
        ))}
      </p>
      <div className="flex flex-wrap gap-1">
        {MOVES.map(([direction, arrow, words]) => (
          <button
            key={direction}
            type="button"
            className="btn btn-small"
            data-action={direction}
            aria-label={`Move ${card.title} ${words}`}
            onClick={() => onMove(card.id, direction)}
          >
            {arrow}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-small ml-auto"
          aria-label={`Edit ${card.title}`}
          onClick={() => onEdit(card.id)}
        >
          Edit
        </button>
        <button
          type="button"
          className="btn btn-small"
          aria-label={`Delete ${card.title}`}
          onClick={() => onDelete(card.id)}
        >
          Delete
        </button>
      </div>
    </article>
  );
}

export default memo(ActivityCard);
