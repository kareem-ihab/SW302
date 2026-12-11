import { memo } from 'react';
import { formatDuration, formatMoney } from '../utils/helpers.js';

const MOVES = [
  ['up', '↑', 'up'],
  ['down', '↓', 'down'],
  ['left', '←', 'to previous day'],
  ['right', '→', 'to next day'],
];

const TAG_COLORS = {
  Transit: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200',
  Food: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  Sightseeing: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
  Hotel: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200',
};

function ActivityCard({ card, currency, onView, onEdit, onDelete, onMove }) {
  return (
    <article
      draggable
      data-card-id={card.id}
      aria-label={card.title}
      onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', card.id);
        event.dataTransfer.effectAllowed = 'move';
      }}
      className="flex h-32 cursor-grab flex-col justify-between rounded-md border border-slate-200 bg-white p-2 shadow-sm hover:border-teal-300 dark:border-slate-600 dark:bg-slate-800 dark:hover:border-teal-600"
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
          <span
            key={tag}
            className={`rounded px-1.5 ${TAG_COLORS[tag] ?? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'}`}
          >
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
