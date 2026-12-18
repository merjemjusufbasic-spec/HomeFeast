// Profile: own account details (GET/PUT /auth/me) and password change (PUT /auth/me/password).

Pages.profile = async function () {
  const form = document.getElementById('profileForm');
  const pwForm = document.getElementById('passwordForm');

  function show(boxId, msg, type) {
    const box = document.getElementById(boxId);
    box.className = 'alert alert-' + type;
    box.textContent = msg;
  }
  function clearErrors(f) { f.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid')); }

  try {
    const me = await AuthService.me();
    document.getElementById('profName').value = me.name;
    document.getElementById('profEmail').value = me.email;
    document.getElementById('profRole').value = me.role;
    document.getElementById('profSince').value = String(me.created_at).slice(0, 10);
  } catch (err) {
    UI.showError(err);
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    clearErrors(form);
    try {
      const user = await AuthService.updateProfile({
        name: document.getElementById('profName').value.trim(),
        email: document.getElementById('profEmail').value.trim(),
      });
      document.getElementById('navUserName').textContent = user.name;
      show('profileAlert', 'Profile saved.', 'success');
    } catch (err) {
      UI.showFieldErrors(form, err.details);
      show('profileAlert', err.message, 'danger');
    }
  });

  pwForm.addEventListener('submit', async e => {
    e.preventDefault();
    clearErrors(pwForm);
    try {
      await AuthService.changePassword(document.getElementById('pwCurrent').value, document.getElementById('pwNew').value);
      pwForm.reset();
      show('passwordAlert', 'Password changed.', 'success');
    } catch (err) {
      UI.showFieldErrors(pwForm, err.details);
      show('passwordAlert', err.message, 'danger');
    }
  });
};
