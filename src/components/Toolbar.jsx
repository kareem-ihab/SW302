import { useMemo } from 'react';
import { useTripActions, useTripState } from '../context/TripProvider.jsx';
import { filterCards, TAGS, tripTotals } from '../utils/helpers.js';

export default function Toolbar({
  filters,
  onFilters,
  mockMode,
  onMockMode,
  onSeed,
  onReset,
  onCrash,
  onQuickAdd,
}) {
  const { data, past, future, dirty } = useTripState();
  const { addDay, setArchived, undo, redo } = useTripActions();
  const { query, tags } = filters;
  const archived = data.days.filter((day) => day.archived);

  const shown = useMemo(
    () =>
      data.days
        .filter((day) => !day.archived)
        .reduce(
          (sum, day) => sum + filterCards(data.cardsByDay[day.id], query, tags).length,
          0,
        ),
    [data.days, data.cardsByDay, query, tags],
  );
  const { total } = useMemo(() => tripTotals(data), [data]);

  const toggleTag = (tag) =>
    onFilters({
      query,
      tags: tags.includes(tag) ? tags.filter((item) => item !== tag) : [...tags, tag],
    });

  return (
    <div className="flex flex-col gap-2 border-b border-slate-200 bg-white/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/40">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          className="field max-w-64"
          aria-label="Search activities"
          placeholder="Search activities"
          value={query}
          onChange={(event) => onFilters({ query: event.target.value, tags })}
        />
        <div role="group" aria-label="Filter by tag" className="flex gap-1">
          {TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              aria-pressed={tags.includes(tag)}
              className={`btn ${tags.includes(tag) ? 'btn-primary' : ''}`}
              onClick={() => toggleTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="text-sm">
          Showing {shown} of {total} activities
        </p>
        <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={onQuickAdd}>
            Quick add
          </button>
          <button type="button" className="btn" onClick={addDay}>
            Add day
          </button>
          <button type="button" className="btn" disabled={!past.length} onClick={undo}>
            Undo
          </button>
          <button type="button" className="btn" disabled={!future.length} onClick={redo}>
            Redo
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <p role="status">
          {dirty.length
            ? `${dirty.length} change(s) waiting to sync`
            : 'All changes synced'}
        </p>
        {archived.map((day) => (
          <button
            key={day.id}
            type="button"
            className="btn btn-small"
            onClick={() => setArchived(day.id, false)}
          >
            Restore {day.title}
          </button>
        ))}
        <fieldset className="ml-auto flex flex-wrap items-center gap-2">
          <legend className="sr-only">Developer tools</legend>
          <label className="flex items-center gap-2">
            Mock server
            <select
              className="field"
              value={mockMode}
              onChange={(event) => onMockMode(event.target.value)}
            >
              <option value="ok">Normal</option>
              <option value="500">Fail (500)</option>
              <option value="409">Conflict once (409)</option>
            </select>
          </label>
          <button type="button" className="btn btn-small" onClick={onSeed}>
            Seed 520 activities
          </button>
          <button type="button" className="btn btn-small" onClick={onReset}>
            Reset sample data
          </button>
          <button type="button" className="btn btn-small" onClick={onCrash}>
            Test error screen
          </button>
        </fieldset>
      </div>
    </div>
  );
}
