// Loaded once for both SPA templates and dynamically created modal forms.
function validRecipeImage(value) {
  if (!value || /^assets\/[\w.-]+$/i.test(value)) return true;
  if (!/^https?:\/\/[^\s/]/i.test(value) || /\s/.test(value)) return false;
  try {
    return Boolean(new URL(value).hostname);
  } catch {
    return false;
  }
}

function fieldError(input) {
  const value = input.value.trim();
  if (input.required && !value) return 'Please fill in this field.';
  if (input.type === 'email' && value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) {
    return 'Enter a complete email address.';
  }
  if (input.type === 'password' && input.minLength === 8 && input.value) {
    if (Array.from(input.value).length < 8 || new TextEncoder().encode(input.value).length > 72) {
      return 'Use at least 8 characters and at most 72 bytes.';
    }
  }
  if (input.id === 'rfImage' && !validRecipeImage(value)) {
    return 'Use an HTTP or HTTPS image link or a file in assets/.';
  }
  if (input.dataset.f === 'ingredient_name' && !value) {
    const row = input.closest('.ingredient-row');
    if (row.dataset.id || row.querySelector('[data-f="quantity"]').value.trim()) {
      return 'Enter an ingredient name or remove this row.';
    }
  }
  return '';
}

// Clear custom errors before the next native validation pass.
document.addEventListener('input', event => {
  const input = event.target;
  if (!input.form) return;
  input.setCustomValidity('');
  input.classList.remove('is-invalid');
  if (input.dataset.f === 'quantity') {
    input.closest('.ingredient-row').querySelector('[data-f="ingredient_name"]').setCustomValidity('');
  }
});

document.addEventListener('submit', event => {
  const form = event.target;
  for (const input of form.querySelectorAll('input, textarea, select')) {
    input.setCustomValidity(fieldError(input));
  }
  if (!form.reportValidity()) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}, true);
