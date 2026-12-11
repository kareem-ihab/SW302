import { isValidSave } from '../utils/validators.js';

const TRIP_KEY = 'trip-planner:trip';

export function loadTrip() {
  try {
    const saved = JSON.parse(localStorage.getItem(TRIP_KEY));
    return isValidSave(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function saveTrip({ data, synced, dirty }) {
  try {
    localStorage.setItem(TRIP_KEY, JSON.stringify({ data, synced, dirty }));
    return true;
  } catch {
    return false;
  }
}

export function readPreference(name, fallback) {
  try {
    return localStorage.getItem(`trip-planner:${name}`) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writePreference(name, value) {
  try {
    localStorage.setItem(`trip-planner:${name}`, value);
    return true;
  } catch {
    return false;
  }
}
