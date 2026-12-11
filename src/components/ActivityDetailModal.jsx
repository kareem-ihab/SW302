import { useState } from 'react';
import { formatDuration, formatMoney, TAGS } from '../utils/helpers.js';
import { validateActivity } from '../utils/validators.js';
import { Dialog } from './ConfirmDialog.jsx';

const EMPTY = { title: '', notes: '', duration: '60', cost: '0', tags: [] };

function Field({ label, error, children }) {
  return (
    <label className="mb-3 block text-sm font-medium">
      {label}
      {children}
      {error && (
        <span role="alert" className="block text-red-700 dark:text-red-300">
          {error}
        </span>
      )}
    </label>
  );
}

function ActivityForm({ card, days, dayId, onSave, onClose }) {
  const [form, setForm] = useState(() =>
    card ? { ...card, duration: String(card.duration), cost: String(card.cost) } : EMPTY,
  );
  const [targetDay, setTargetDay] = useState(dayId);
  const [errors, setErrors] = useState({});

  const set = (name) => (event) => setForm({ ...form, [name]: event.target.value });
  const toggle = (tag) =>
    setForm({
      ...form,
      tags: form.tags.includes(tag)
        ? form.tags.filter((item) => item !== tag)
        : [...form.tags, tag],
    });

  const submit = (event) => {
    event.preventDefault();
    const result = validateActivity(form);
    setErrors(result.errors);
    if (Object.keys(result.errors).length === 0) onSave(result.values, targetDay);
  };

  return (
    <form onSubmit={submit} noValidate>
      <Field label="Title" error={errors.title}>
        <input className="field" value={form.title} onChange={set('title')} />
      </Field>
      <Field label="Notes / Description">
        <textarea className="field" rows="3" value={form.notes} onChange={set('notes')} />
      </Field>
      <Field label="Duration (minutes)" error={errors.duration}>
        <input
          className="field"
          type="number"
          value={form.duration}
          onChange={set('duration')}
        />
      </Field>
      <Field label="Estimated cost (L.E.)" error={errors.cost}>
        <input
          className="field"
          type="number"
          step="0.01"
          value={form.cost}
          onChange={set('cost')}
        />
      </Field>
      {!card && (
        <Field label="Day">
          <select
            className="field"
            value={targetDay}
            onChange={(event) => setTargetDay(event.target.value)}
          >
            {days.map((day) => (
              <option key={day.id} value={day.id}>
                {day.title}
              </option>
            ))}
          </select>
        </Field>
      )}
      <fieldset className="mb-4 flex flex-wrap gap-3 text-sm">
        <legend className="mb-1 font-medium">Category tags</legend>
        {TAGS.map((tag) => (
          <label key={tag} className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={form.tags.includes(tag)}
              onChange={() => toggle(tag)}
            />
            {tag}
          </label>
        ))}
      </fieldset>
      <div className="flex justify-end gap-2">
        <button type="button" className="btn" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          Save activity
        </button>
      </div>
    </form>
  );
}

// mode: 'view' | 'edit' | 'new'
export default function ActivityDetailModal({
  mode: initialMode,
  card,
  days,
  dayId,
  currency,
  onSave,
  onClose,
}) {
  const [mode, setMode] = useState(initialMode);
  const titles = { view: card?.title, edit: 'Edit activity', new: 'New activity' };

  return (
    <Dialog title={titles[mode]} onClose={onClose}>
      {mode === 'view' ? (
        <>
          <dl className="mb-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="font-medium">Notes</dt>
            <dd className="whitespace-pre-wrap">{card.notes || '—'}</dd>
            <dt className="font-medium">Duration</dt>
            <dd>{formatDuration(card.duration)}</dd>
            <dt className="font-medium">Estimated cost</dt>
            <dd>{formatMoney(card.cost, currency)}</dd>
            <dt className="font-medium">Tags</dt>
            <dd>{card.tags.join(', ') || '—'}</dd>
            <dt className="font-medium">Version</dt>
            <dd>{card.version}</dd>
            <dt className="font-medium">Last modified</dt>
            <dd>{new Date(card.lastModifiedAt).toLocaleString()}</dd>
          </dl>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setMode('edit')}
            >
              Edit
            </button>
          </div>
        </>
      ) : (
        <ActivityForm
          card={card}
          days={days}
          dayId={dayId}
          onSave={onSave}
          onClose={onClose}
        />
      )}
    </Dialog>
  );
}
