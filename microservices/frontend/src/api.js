export function createApi(fetcher = globalThis.fetch) {
  async function request(path, options = {}) {
    let response;
    try {
      response = await fetcher(`/api${path}`, {
        ...options,
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new Error('Cannot reach the API gateway. Check that the backend services are running.');
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const detail = data?.detail;
      const message = Array.isArray(detail)
        ? detail.map((issue) => `${issue.loc.slice(1).join('.')}: ${issue.msg}`).join('; ')
        : typeof detail === 'string' ? detail : `Request failed (${response.status}). Check the gateway and services.`;
      throw new Error(message);
    }
    if (data === null) throw new Error('The gateway returned an invalid response.');
    return data;
  }

  async function list(resource) {
    const records = [];
    const limit = 1000;
    for (let offset = 0; ; offset += limit) {
      const page = await request(`/${resource}?offset=${offset}&limit=${limit}`);
      if (!Array.isArray(page)) throw new Error('The gateway returned an invalid list.');
      records.push(...page);
      if (page.length < limit) return records;
    }
  }

  return {
    employees: () => list('employees'),
    departments: () => list('departments'),
    addEmployee: (payload) => request('/employees', { method: 'POST', body: JSON.stringify(payload) }),
    addDepartment: (payload) => request('/departments', { method: 'POST', body: JSON.stringify(payload) }),
  };
}

export const api = createApi();