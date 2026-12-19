/**
 * Unified Frontend API service layer for Thanh tra số (Phòng 1).
 * Automatically uses HTTP cookie-based REST endpoints when the Backend API is reachable,
 * with graceful detection fallback for standalone local demo mode.
 */

async function requestJson(url, options = {}) {
  try {
    const res = await fetch(url, {
      credentials: 'include',
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, ...data };
  } catch {
    return { ok: false, networkError: true, status: 0, error: 'Không kết nối được tới máy chủ API.' };
  }
}

export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result || '');
      const comma = str.indexOf(',');
      resolve(comma >= 0 ? str.slice(comma + 1) : str);
    };
    reader.onerror = () => reject(new Error('Không đọc được nội dung tệp.'));
    reader.readAsDataURL(file);
  });
}

export const apiClient = {
  checkHealth() {
    return requestJson('/healthz', { method: 'GET' });
  },

  login(username, password) {
    return requestJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },

  logout() {
    return requestJson('/api/auth/logout', { method: 'POST', body: '{}' });
  },

  getMe() {
    return requestJson('/api/auth/me', { method: 'GET' });
  },

  fetchState() {
    return requestJson('/api/state', { method: 'GET' });
  },

  async ocrSuggest(file) {
    const contentBase64 = file ? await fileToBase64(file) : '';
    return requestJson('/api/documents/ocr', {
      method: 'POST',
      body: JSON.stringify({ fileName: file?.name || '', contentBase64 }),
    });
  },

  async uploadDocument({ file, code, category, title, issuer, date, year, summary, tags }) {
    const contentBase64 = await fileToBase64(file);
    return requestJson('/api/documents/upload', {
      method: 'POST',
      body: JSON.stringify({
        fileName: file.name,
        contentBase64,
        code,
        category,
        title,
        issuer,
        date,
        year,
        summary,
        tags,
      }),
    });
  },

  runReminders() {
    return requestJson('/api/admin/run-reminders', { method: 'POST', body: '{}' });
  },

  signReport(period, summary) {
    return requestJson('/api/reports/sign', {
      method: 'POST',
      body: JSON.stringify({ period, summary }),
    });
  },

  createUser(payload) {
    return requestJson('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateUser(id, payload) {
    return requestJson(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  updateConfig(payload) {
    return requestJson('/api/admin/config', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  updateRosterShift(id, payload) {
    return requestJson(`/api/roster/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  addUnit(name) {
    return requestJson('/api/units', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  },

  renameUnit(oldName, newName) {
    return requestJson('/api/units', {
      method: 'PATCH',
      body: JSON.stringify({ oldName, newName }),
    });
  },
};
