let mockMode = 'ok';
export const setMockMode = (mode) => {
  mockMode = mode;
};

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
    return { status: 'offline' };
  }
}

export async function resetServer() {
  try {
    await fetch('/api/reset', { method: 'POST' });
    return true;
  } catch {
    return false;
  }
}
