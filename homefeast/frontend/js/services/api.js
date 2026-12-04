// The ONLY place that calls fetch() on the backend.
// Every request sends the JWT token; 401 -> back to the login page, 403 -> a clear message.

class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details || {};   // per-field validation messages from the backend
  }
}

const Api = {
  async request(method, path, body) {
    const headers = { 'Accept': 'application/json' };
    const token = Session.getToken();
    if (token) headers['Authorization'] = 'Bearer ' + token;
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    let res;
    try {
      res = await fetch(API_BASE_URL + path, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (e) {
      throw new ApiError(0, 'Cannot reach the server. Is the backend running?');
    }

    const data = await res.json().catch(() => null);
    if (res.ok) return data;

    const message = (data && data.error) || 'Request failed (' + res.status + ').';

    // 401 = no/invalid/expired token. (A wrong password on the login form is also 401, but that page handles it itself.)
    if (res.status === 401 && path !== '/auth/login') {
      Session.clear();
      Session.setFlash(message);
      location.hash = '#/login';
    }
    // 403 = logged in, but not allowed (wrong role / not the owner)
    if (res.status === 403) {
      UI.toast(message, 'danger');
    }
    throw new ApiError(res.status, message, data && data.details);
  },

  get(path)          { return this.request('GET', path); },
  post(path, body)   { return this.request('POST', path, body || {}); },
  put(path, body)    { return this.request('PUT', path, body || {}); },
  delete(path)       { return this.request('DELETE', path); },
};

/** Builds "?a=1&b=x" from an object, skipping empty values. */
function queryString(params) {
  const qs = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== '') qs.append(k, v);
  });
  const s = qs.toString();
  return s ? '?' + s : '';
}
