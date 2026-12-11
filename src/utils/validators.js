import { TAGS } from './helpers.js';

// Takes the form's string values; returns clean values and a map of error messages.
export function validateActivity(form) {
  const errors = {};
  const title = form.title.trim();
  const duration = Number(form.duration);
  const cost = Number(form.cost);

  if (!title) errors.title = 'Title is required.';
  if (!Number.isInteger(duration) || duration <= 0 || duration > 1440) {
    errors.duration = 'Duration must be a whole number from 1 to 1440 minutes.';
  }
  if (form.cost === '' || !Number.isFinite(cost) || cost < 0) {
    errors.cost = 'Cost must be 0 or more.';
  }

  const tags = form.tags.filter((tag) => TAGS.includes(tag));
  return {
    errors,
    values: { title, notes: form.notes.trim(), duration, cost, tags },
  };
}

export function isValidBudget(value) {
  return value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0;
}

export function isValidSave(saved) {
  return Boolean(
    saved &&
    Array.isArray(saved.data?.days) &&
    saved.data.cardsByDay &&
    saved.synced &&
    Array.isArray(saved.dirty),
  );
}
