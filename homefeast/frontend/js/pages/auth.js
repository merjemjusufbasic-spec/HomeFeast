// Login and register pages.

Pages.login = function () {
  const form = document.getElementById('loginForm');
  const alertBox = document.getElementById('loginAlert');
  const btn = document.getElementById('loginBtn');

  const flash = Session.takeFlash();   // e.g. "Your session has expired"
  if (flash) showAlert(flash, 'warning');

  function showAlert(msg, type) {
    alertBox.className = 'alert alert-' + type;
    alertBox.textContent = msg;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    btn.disabled = true;
    try {
      const user = await AuthService.login(
        document.getElementById('loginEmail').value.trim(),
        document.getElementById('loginPassword').value
      );
      UI.toast('Welcome back, ' + user.name + '!');
      location.hash = '#/dashboard';
    } catch (err) {
      showAlert(err.message, 'danger');
    } finally {
      btn.disabled = false;
    }
  });
};

Pages.register = function () {
  const form = document.getElementById('registerForm');
  const alertBox = document.getElementById('registerAlert');
  const btn = document.getElementById('registerBtn');

  form.addEventListener('submit', async e => {
    e.preventDefault();
    alertBox.classList.add('d-none');
    form.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));
    btn.disabled = true;
    const data = {
      name: document.getElementById('regName').value.trim(),
      email: document.getElementById('regEmail').value.trim(),
      password: document.getElementById('regPassword').value,
    };
    try {
      await AuthService.register(data);
      await AuthService.login(data.email, data.password);   // log the new user in right away
      UI.toast('Account created. Welcome, ' + data.name + '!');
      location.hash = '#/dashboard';
    } catch (err) {
      UI.showFieldErrors(form, err.details);
      alertBox.textContent = err.message;
      alertBox.classList.remove('d-none');
    } finally {
      btn.disabled = false;
    }
  });
};
