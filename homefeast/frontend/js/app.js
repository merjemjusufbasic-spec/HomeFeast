// Hash-based SPA router. Each route loads an HTML template from /views (no data inside),
// then the page controller in js/pages/ fills it with data from the API.
//   auth: true          -> must be logged in, otherwise -> #/login
//   roles: ['admin']    -> other roles get a "no permission" message

const routes = {
  '/login':     { view: 'login',     auth: false },
  '/register':  { view: 'register',  auth: false },
  '/dashboard': { view: 'dashboard', auth: true },
  '/explore':   { view: 'explore',   auth: true },
  '/pantry':    { view: 'pantry',    auth: true },
  '/recipes':   { view: 'recipes',   auth: true },
  '/favorites': { view: 'favorites', auth: true },
  '/profile':   { view: 'profile',   auth: true },
  '/admin':     { view: 'admin',     auth: true, roles: ['admin'] },
};

const app = document.getElementById('app');
const nav = document.getElementById('main-nav');

async function loadRoute() {
  const path = location.hash.replace('#', '') || '/dashboard';
  const route = routes[path];
  const loggedIn = Session.isLoggedIn();

  // Guards
  if (!route) { location.hash = loggedIn ? '#/dashboard' : '#/login'; return; }
  if (route.auth && !loggedIn) { location.hash = '#/login'; return; }
  if (!route.auth && loggedIn) { location.hash = '#/dashboard'; return; }

  // Close any open modal from the previous page
  document.querySelectorAll('.modal.show').forEach(m => bootstrap.Modal.getInstance(m)?.hide());

  updateNav(route, path);

  if (route.roles && !route.roles.includes(Session.getUser().role)) {
    app.innerHTML = `<div class="alert alert-danger"><i class="bi bi-shield-lock me-2"></i>
      <strong>403 - No permission.</strong> This page is only available to administrators.
      <a href="#/dashboard" class="alert-link ms-1">Back to home</a></div>`;
    return;
  }

  try {
    const res = await fetch('views/' + route.view + '.html');   // static template, not API data
    if (!res.ok) throw new Error('View not found');
    app.innerHTML = await res.text();
  } catch (err) {
    app.innerHTML = '<div class="alert alert-danger">Could not load this page.</div>';
    return;
  }

  window.scrollTo(0, 0);
  UI.applyRoles(app);
  if (Pages[route.view]) Pages[route.view]();
}

function updateNav(route, path) {
  nav.classList.toggle('d-none', !route.auth);
  UI.applyRoles(nav);
  const user = Session.getUser();
  document.getElementById('navUserName').textContent = user ? user.name : 'Profile';
  document.querySelectorAll('#navLinks .nav-link').forEach(link => {
    link.classList.toggle('active', link.getAttribute('href') === '#' + path);
  });
  // Collapse the mobile menu after navigating
  const menu = document.getElementById('navLinks');
  if (menu.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(menu).hide();
}

document.getElementById('logoutBtn').addEventListener('click', () => {
  AuthService.logout();
  Session.setFlash('You have been logged out.');
  location.hash = '#/login';
});

window.addEventListener('hashchange', loadRoute);
window.addEventListener('DOMContentLoaded', () => {
  if (!location.hash) location.hash = Session.isLoggedIn() ? '#/dashboard' : '#/login';
  else loadRoute();
});
