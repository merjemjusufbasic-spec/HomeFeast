// Stores the JWT token and the logged-in user in localStorage.
const Session = {
  TOKEN_KEY: 'homefeast_token',
  USER_KEY: 'homefeast_user',

  save(token, user) {
    localStorage.setItem(this.TOKEN_KEY, token);
    this.setUser(user);
  },
  setUser(user) { localStorage.setItem(this.USER_KEY, JSON.stringify(user)); },

  getToken() { return localStorage.getItem(this.TOKEN_KEY); },
  getUser() {
    try { return JSON.parse(localStorage.getItem(this.USER_KEY)); } catch (e) { return null; }
  },

  clear() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
  },

  /** Logged in = we have a token that has not expired yet ("exp" is in the token payload). */
  isLoggedIn() {
    const token = this.getToken();
    if (!token || !this.getUser()) return false;
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        this.clear();
        this.setFlash('Your session has expired. Please log in again.');
        return false;
      }
    } catch (e) {
      return false;
    }
    return true;
  },

  isAdmin() { const u = this.getUser(); return !!u && u.role === 'admin'; },
  userId() { const u = this.getUser(); return u ? Number(u.id) : null; },

  /** One-time message shown on the next page (e.g. "session expired" on the login page). */
  setFlash(msg) { sessionStorage.setItem('homefeast_flash', msg); },
  takeFlash() {
    const msg = sessionStorage.getItem('homefeast_flash');
    sessionStorage.removeItem('homefeast_flash');
    return msg;
  },
};
