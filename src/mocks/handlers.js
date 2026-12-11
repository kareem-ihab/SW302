// A pretend server. Its "database" lives in localStorage.
import { delay, http, HttpResponse } from 'msw';

const DB_KEY = 'mock-server:db';
const LATENCY_MS = 700;

// 'ok' | '500' | '409' - changed from the developer controls in the toolbar
let mode = 'ok';
export const setMockMode = (next) => {
  mode = next;
};

const readDb = () => JSON.parse(localStorage.getItem(DB_KEY) ?? '{}');
const writeDb = (db) => localStorage.setItem(DB_KEY, JSON.stringify(db));

// Pretend another user edited the same item before us.
function editedBySomeoneElse(key, record, version, dayIds) {
  const changed = {
    ...record,
    title: `${record.title} (edited by Sara)`,
    version,
    lastModifiedAt: new Date().toISOString(),
  };
  if (!key.startsWith('card')) return changed;
  return {
    ...changed,
    cost: record.cost + 100,
    duration: record.duration + 30,
    dayId: dayIds.find((id) => id !== record.dayId) ?? record.dayId,
    position: 0,
  };
}

async function handleChange({ request, params }) {
  const { record, base, baseVersion, dayIds } = await request.json();
  await delay(LATENCY_MS);

  if (mode === '500') {
    return HttpResponse.json({ message: 'Server error' }, { status: 500 });
  }

  const key = `${params.kind}:${params.id}`;
  const db = readDb();

  if (mode === '409') {
    mode = 'ok'; // only once, so "Keep My Version" can succeed
    const server = editedBySomeoneElse(key, record ?? base, baseVersion + 1, dayIds);
    writeDb({ ...db, [key]: server });
    return HttpResponse.json({ server }, { status: 409 });
  }

  // Real version check: reject writes that are based on an old version.
  if (db[key] && db[key].version !== baseVersion) {
    return HttpResponse.json({ server: db[key] }, { status: 409 });
  }

  // Otherwise last write wins.
  if (!record) {
    delete db[key];
    writeDb(db);
    return HttpResponse.json({ record: null });
  }
  const saved = { ...record, version: baseVersion + 1 };
  writeDb({ ...db, [key]: saved });
  return HttpResponse.json({ record: saved });
}

export const handlers = [
  http.post('/api/reset', () => {
    localStorage.removeItem(DB_KEY);
    return HttpResponse.json({ ok: true });
  }),
  http.put('/api/:kind/:id', handleChange),
  http.delete('/api/:kind/:id', handleChange),
];
