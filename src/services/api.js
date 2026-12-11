// Fetch wrappers. MSW answers these requests (see mocks/handlers.js).

// Asks the mock server to misbehave (developer tools only).
let mockMode = 'ok';
export const setMockMode = (mode) => {
  mockMode = mode;
};

// record = null means "delete". Always resolves to { status, record }.
export async function pushChange({ key, record, base, baseVersion, dayIds }) {
  const [kind, id] = key.split(':');
  try {
    const response = await fetch(`/api/${kind}/${id}`, {
      method: record ? 'PUT' : 'DELETE',
      headers: { 'Content-Type': 'application/json', 'x-mock-mode': mockMode },
      body: JSON.stringify({ record, base, baseVersion, dayIds }),
    });
    if (response.status === 409) {
      const { server } = await response.json();
      return { status: 'conflict', record: server };
    }
    if (!response.ok) return { status: 'error', code: response.status };
    const body = await response.json();
    return { status: 'ok', record: body.record };
  } catch {
    return { status: 'offline' }; // keep it queued and retry later
  }
}

export async function resetServer() {
  try {
    await fetch('/api/reset', { method: 'POST' });
  } catch {
    // nothing to reset if the mock server is not reachable
  }
}
