// XAMPP and production serve the two folders on the same origin.
const API_BASE_URL = ['localhost', '127.0.0.1'].includes(location.hostname)
  && ['5500', '5501', '5502'].includes(location.port)
  ? 'http://localhost/homefeast/homefeast/backend' // VS Code Live Server + XAMPP
  : new URL('../backend', document.baseURI).href;
