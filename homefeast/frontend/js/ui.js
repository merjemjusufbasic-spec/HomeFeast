// Shared UI helpers: escaping, toasts, role-based visibility and the shared modals.
// No fetch() here - data comes from the services in js/services/.

const UI = {
  /** Escape text before putting it into innerHTML (prevents XSS). */
  esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },

  toast(message, type = 'success') {
    const box = document.getElementById('toastBox');
    const el = document.createElement('div');
    el.className = 'toast align-items-center border-0 text-bg-' + type;
    el.setAttribute('role', 'alert');
    el.innerHTML = '<div class="d-flex"><div class="toast-body">' + this.esc(message) +
      '</div><button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>';
    box.append(el);
    el.addEventListener('hidden.bs.toast', () => el.remove());
    bootstrap.Toast.getOrCreateInstance(el, { delay: 4000 }).show();
  },

  /** Shows the error of a failed request (403 already got a toast from Api). */
  showError(err, fallbackEl) {
    if (err.status === 401) return;               // Api already sent the user to the login page
    if (fallbackEl) {
      fallbackEl.innerHTML = '<div class="alert alert-warning mb-0">' + this.esc(err.message) + '</div>';
    } else if (err.status !== 403) {
      this.toast(err.message, 'danger');
    }
  },

  /** Hide elements marked data-role="admin" from regular users. */
  applyRoles(root = document) {
    const admin = Session.isAdmin();
    root.querySelectorAll('[data-role="admin"]').forEach(el => el.classList.toggle('d-none', !admin));
  },

  spinner() {
    return '<div class="text-center text-muted py-4"><div class="spinner-border spinner-border-sm me-2"></div>Loading...</div>';
  },

  canEditRecipe(recipe) {
    return Session.isAdmin() || Number(recipe.user_id) === Session.userId();
  },

  imgClass(id) { return 'img-' + 'abcde'[Number(id) % 5]; },

  /**
   * Picture of a recipe: its photo (image_url) on top of a coloured placeholder.
   * If there is no photo or the link is broken, the placeholder stays visible.
   */
  recipeImage(r, extraClass = '') {
    const photo = r.image_url
      ? `<img src="${this.esc(r.image_url)}" alt="${this.esc(r.title)}" class="recipe-photo" loading="lazy">`
      : '';
    return `<div class="recipe-img ${this.imgClass(r.id)} ${extraClass}"><i class="bi bi-egg-fried"></i>${photo}</div>`;
  },

  /** Card for a recipe from OUR database. */
  recipeCard(r, favoriteIds) {
    const fav = favoriteIds && favoriteIds.has(Number(r.id));
    const meta = [r.category_name, r.prep_time ? r.prep_time + ' min' : null].filter(Boolean).join(' · ');
    return `
      <div class="col-6 col-md-4 col-lg-3"><div class="card h-100">
        ${this.recipeImage(r)}
        <div class="card-body"><h6 class="mb-0">${this.esc(r.title)}</h6><div class="small text-muted">${this.esc(meta || 'No category')}</div></div>
        <div class="card-footer bg-transparent d-flex justify-content-between">
          <button class="btn btn-sm btn-outline-primary" data-view-recipe="${r.id}">View</button>
          ${favoriteIds ? `<button class="btn btn-sm btn-outline-danger" data-fav="${r.id}" aria-label="Favorite"><i class="bi ${fav ? 'bi-heart-fill' : 'bi-heart'}"></i></button>` : ''}
        </div>
      </div></div>`;
  },

  /** Card for a meal from TheMealDB (external API). */
  mealCard(m) {
    return `
      <div class="col-6 col-md-4 col-lg-3"><div class="card h-100">
        ${m.thumbnail ? `<img src="${this.esc(m.thumbnail)}/preview" alt="${this.esc(m.title)}" class="card-img-top object-fit-cover" style="height:180px">` : `<div class="recipe-img img-c"><i class="bi bi-globe"></i></div>`}
        <div class="card-body"><h6 class="mb-0">${this.esc(m.title)}</h6><div class="small text-muted">${this.esc([m.category, m.area].filter(Boolean).join(' · '))}</div></div>
        <div class="card-footer bg-transparent"><button class="btn btn-sm btn-outline-primary" data-view-meal="${this.esc(m.id)}">View</button></div>
      </div></div>`;
  },

  /** The logged-in user's favorite recipe ids, as a Set. */
  async loadFavoriteIds() {
    const rows = await FavoriteService.mine();
    return new Set(rows.map(f => Number(f.recipe_id)));
  },

  /** Wires "View" and heart buttons inside a container of recipe cards. */
  bindRecipeCards(container, favoriteIds, onChange) {
    container.querySelectorAll('[data-view-recipe]').forEach(btn =>
      btn.addEventListener('click', () => this.showRecipe(btn.dataset.viewRecipe, { onChange })));
    container.querySelectorAll('[data-fav]').forEach(btn =>
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.fav);
        try {
          if (favoriteIds.has(id)) { await FavoriteService.unfavorite(id); favoriteIds.delete(id); this.toast('Removed from favorites.'); }
          else { await FavoriteService.add(id); favoriteIds.add(id); this.toast('Added to favorites.'); }
          btn.innerHTML = `<i class="bi ${favoriteIds.has(id) ? 'bi-heart-fill' : 'bi-heart'}"></i>`;
          if (onChange) onChange();
        } catch (err) { this.showError(err); }
      }));
  },

  /* ---------------- Generic form modal ----------------
   * fields: [{ name, label, type: text|email|password|number|textarea|select, value, required, options: [{value,label}], help }]
   * onSubmit(values) must return a promise; backend validation messages are shown next to the fields.
   */
  formModal({ title, fields, submitLabel = 'Save', onSubmit }) {
    const modalEl = document.getElementById('formModal');
    const form = document.getElementById('formModalForm');
    const errorBox = document.getElementById('formModalError');
    document.getElementById('formModalTitle').textContent = title;
    document.getElementById('formModalSubmit').textContent = submitLabel;
    errorBox.classList.add('d-none');

    document.getElementById('formModalFields').innerHTML = fields.map(f => {
      const id = 'fm_' + f.name;
      const limits = {
        name: 'maxlength="100"', email: 'maxlength="150"',
        password: 'minlength="8" maxlength="72"', description: 'maxlength="2000"',
        ingredient_name: 'maxlength="100"', unit: 'maxlength="50"',
        quantity: 'min="0" max="99999999" required',
      };
      const req = (f.required ? 'required ' : '') + (limits[f.name] || '');
      let input;
      if (f.type === 'select') {
        input = `<select class="form-select" id="${id}" name="${f.name}" ${req}>` +
          f.options.map(o => `<option value="${this.esc(o.value)}" ${String(o.value) === String(f.value ?? '') ? 'selected' : ''}>${this.esc(o.label)}</option>`).join('') +
          '</select>';
      } else if (f.type === 'textarea') {
        input = `<textarea class="form-control" id="${id}" name="${f.name}" rows="3" ${req}>${this.esc(f.value)}</textarea>`;
      } else {
        input = `<input type="${f.type || 'text'}" class="form-control" id="${id}" name="${f.name}" value="${this.esc(f.value)}" ${f.step ? 'step="' + f.step + '"' : ''} ${req}>`;
      }
      return `<div class="mb-3"><label class="form-label" for="${id}">${this.esc(f.label)}</label>${input}
              <div class="invalid-feedback" data-error-for="${f.name}"></div>${f.help ? `<div class="form-text">${this.esc(f.help)}</div>` : ''}</div>`;
    }).join('');

    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    form.onsubmit = async e => {
      e.preventDefault();
      form.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));
      errorBox.classList.add('d-none');
      const values = {};
      fields.forEach(f => { values[f.name] = form.elements[f.name].value; });
      try {
        await onSubmit(values);
        modal.hide();
      } catch (err) {
        if (err.status === 401) { modal.hide(); return; }
        this.showFieldErrors(form, err.details);
        errorBox.textContent = err.message;
        errorBox.classList.remove('d-none');
      }
    };
    modal.show();
  },

  showFieldErrors(form, details) {
    Object.entries(details || {}).forEach(([field, msg]) => {
      const input = form.elements[field];
      const box = form.querySelector(`[data-error-for="${field}"]`);
      if (input) input.classList.add('is-invalid');
      if (box) box.textContent = msg;
    });
  },

  /* ---------------- Recipe details (our DB) ---------------- */
  async showRecipe(id, { onChange } = {}) {
    const modalEl = document.getElementById('recipeViewModal');
    const body = document.getElementById('recipeViewBody');
    const footer = document.getElementById('recipeViewFooter');
    document.getElementById('recipeViewTitle').textContent = 'Recipe';
    body.innerHTML = this.spinner();
    footer.innerHTML = '';
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    modal.show();
    try {
      const [r, favIds] = await Promise.all([RecipeService.get(id), this.loadFavoriteIds()]);
      document.getElementById('recipeViewTitle').textContent = r.title;
      body.innerHTML = `
        ${r.image_url ? this.recipeImage(r, 'recipe-hero mb-3') : ''}
        ${r.description ? `<p class="text-muted">${this.esc(r.description)}</p>` : ''}
        ${r.prep_time ? `<p class="small"><i class="bi bi-clock me-1"></i>${r.prep_time} min</p>` : ''}
        <div class="row">
          <div class="col-md-5"><h6>Ingredients</h6>
            ${r.ingredients.length ? '<ul class="small">' + r.ingredients.map(i => `<li>${this.esc(i.quantity ? i.quantity + ' ' : '')}${this.esc(i.ingredient_name)}</li>`).join('') + '</ul>' : '<p class="small text-muted">No ingredients listed.</p>'}
          </div>
          <div class="col-md-7"><h6>Instructions</h6><p class="small" style="white-space:pre-line">${this.esc(r.instructions)}</p></div>
        </div>`;
      const isFav = favIds.has(Number(r.id));
      footer.innerHTML = `
        <button type="button" class="btn btn-outline-danger me-auto" id="rvFav"><i class="bi ${isFav ? 'bi-heart-fill' : 'bi-heart'} me-1"></i>${isFav ? 'Remove from favorites' : 'Add to favorites'}</button>
        ${this.canEditRecipe(r) ? '<button type="button" class="btn btn-outline-primary" id="rvEdit"><i class="bi bi-pencil me-1"></i>Edit</button>' : ''}
        <button type="button" class="btn btn-light" data-bs-dismiss="modal">Close</button>`;
      document.getElementById('rvFav').onclick = async () => {
        try {
          if (isFav) await FavoriteService.unfavorite(r.id); else await FavoriteService.add(r.id);
          this.toast(isFav ? 'Removed from favorites.' : 'Added to favorites.');
          modal.hide();
          if (onChange) onChange();
        } catch (err) { this.showError(err); }
      };
      const editBtn = document.getElementById('rvEdit');
      if (editBtn) editBtn.onclick = () => { modal.hide(); this.recipeForm(r.id, { onSaved: onChange }); };
    } catch (err) {
      this.showError(err, body);
    }
  },

  /* ---------------- Meal details (TheMealDB) ---------------- */
  async showMeal(mealId) {
    const body = document.getElementById('mealViewBody');
    const btn = document.getElementById('mealImportBtn');
    document.getElementById('mealViewTitle').textContent = 'Meal';
    body.innerHTML = this.spinner();
    btn.disabled = true;
    const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('mealViewModal'));
    modal.show();
    try {
      const m = await MealService.get(mealId);
      document.getElementById('mealViewTitle').textContent = m.title;
      body.innerHTML = `
        <div class="row">
          <div class="col-md-5 mb-3">
            ${m.thumbnail ? `<img src="${this.esc(m.thumbnail)}" alt="${this.esc(m.title)}" class="img-fluid rounded mb-2">` : ''}
            <div class="small text-muted mb-2">${this.esc([m.category, m.area].filter(Boolean).join(' · '))}</div>
            <h6>Ingredients</h6>
            <ul class="small">${m.ingredients.map(i => `<li>${this.esc(i.measure ? i.measure + ' ' : '')}${this.esc(i.name)}</li>`).join('')}</ul>
            ${m.youtube ? `<a href="${this.esc(m.youtube)}" target="_blank" rel="noopener" class="small"><i class="bi bi-youtube me-1"></i>Watch video</a>` : ''}
          </div>
          <div class="col-md-7"><h6>Instructions</h6><p class="small" style="white-space:pre-line">${this.esc(m.instructions)}</p></div>
        </div>`;
      btn.disabled = false;
      btn.onclick = async () => {
        btn.disabled = true;
        try {
          const categories = await CategoryService.list();
          await MealService.importAsRecipe(m, categories);
          this.toast('"' + m.title + '" was added to My recipes.');
          modal.hide();
        } catch (err) {
          this.showError(err);
          btn.disabled = false;
        }
      };
    } catch (err) {
      this.showError(err, body);
    }
  },

  /* ---------------- Create / edit recipe + ingredients ---------------- */
  async recipeForm(recipeId, { onSaved } = {}) {
    const form = document.getElementById('recipeForm');
    const errorBox = document.getElementById('recipeFormError');
    const list = document.getElementById('rfIngredients');
    const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('recipeFormModal'));
    errorBox.classList.add('d-none');
    form.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));

    let recipe = null, categories = [], users = [];
    try {
      [recipe, categories, users] = await Promise.all([
        recipeId ? RecipeService.get(recipeId) : null,
        CategoryService.list(),
        (Session.isAdmin() && !recipeId) ? UserService.list() : [],
      ]);
    } catch (err) { this.showError(err); return; }

    document.getElementById('recipeFormTitle').textContent = recipe ? 'Edit recipe' : 'New recipe';
    document.getElementById('rfTitle').value = recipe ? recipe.title : '';
    document.getElementById('rfPrep').value = recipe && recipe.prep_time ? recipe.prep_time : '';
    document.getElementById('rfDescription').value = recipe && recipe.description ? recipe.description : '';
    form.querySelectorAll('input, textarea, select').forEach(el => el.setCustomValidity(''));
    const imageInput = document.getElementById('rfImage');
    const preview = document.getElementById('rfImagePreview');
    const showPreview = () => {
      preview.innerHTML = '<i class="bi bi-image"></i>' +
        (imageInput.value.trim() && validRecipeImage(imageInput.value.trim()) ? `<img src="${this.esc(imageInput.value.trim())}" alt="" class="recipe-photo">` : '');
    };
    imageInput.value = recipe && recipe.image_url ? recipe.image_url : '';
    imageInput.oninput = showPreview;
    showPreview();
    document.getElementById('rfInstructions').value = recipe ? recipe.instructions : '';
    document.getElementById('rfCategory').innerHTML = '<option value="">No category</option>' +
      categories.map(c => `<option value="${c.id}" ${recipe && Number(recipe.category_id) === Number(c.id) ? 'selected' : ''}>${this.esc(c.name)}</option>`).join('');

    // Admins creating a recipe can choose its author
    const ownerWrap = document.getElementById('rfOwnerWrap');
    ownerWrap.classList.toggle('d-none', !users.length);
    document.getElementById('rfOwner').innerHTML = users.map(u =>
      `<option value="${u.id}" ${Number(u.id) === Session.userId() ? 'selected' : ''}>${this.esc(u.name)} (${this.esc(u.email)})</option>`).join('');

    const original = recipe ? recipe.ingredients : [];
    list.innerHTML = '';
    const addRow = (ing = {}) => {
      const row = document.createElement('div');
      row.className = 'row g-2 mb-2 ingredient-row';
      if (ing.id) row.dataset.id = ing.id;
      row.innerHTML = `
        <div class="col-7"><input type="text" class="form-control" placeholder="Ingredient" maxlength="100" data-f="ingredient_name" value="${this.esc(ing.ingredient_name)}"></div>
        <div class="col-3"><input type="text" class="form-control" placeholder="Qty" maxlength="50" data-f="quantity" value="${this.esc(ing.quantity)}"></div>
        <div class="col-2"><button type="button" class="btn btn-outline-danger w-100" aria-label="Remove ingredient"><i class="bi bi-trash"></i></button></div>`;
      row.querySelector('button').onclick = () => row.remove();
      list.append(row);
    };
    original.forEach(addRow);
    if (!original.length) addRow();
    document.getElementById('rfAddIngredient').onclick = () => addRow();

    form.onsubmit = async e => {
      e.preventDefault();
      errorBox.classList.add('d-none');
      const prep = document.getElementById('rfPrep').value;
      const data = {
        title: document.getElementById('rfTitle').value,
        category_id: document.getElementById('rfCategory').value || null,
        prep_time: prep === '' ? null : prep,
        description: document.getElementById('rfDescription').value || null,
        image_url: document.getElementById('rfImage').value.trim() || null,
        instructions: document.getElementById('rfInstructions').value,
      };
      if (users.length) data.user_id = document.getElementById('rfOwner').value;
      try {
        const saved = recipe ? await RecipeService.update(recipe.id, data) : await RecipeService.create(data);
        await this.syncIngredients(saved.id, original, list);
        this.toast(recipe ? 'Recipe updated.' : 'Recipe created.');
        modal.hide();
        if (onSaved) onSaved();
      } catch (err) {
        if (err.status === 401) { modal.hide(); return; }
        errorBox.textContent = err.message + (err.details ? ' ' + Object.values(err.details).join(' ') : '');
        errorBox.classList.remove('d-none');
      }
    };
    modal.show();
  },

  /** Compares the ingredient rows with the original list: POST new, PUT changed, DELETE removed. */
  async syncIngredients(recipeId, original, list) {
    const rows = [...list.querySelectorAll('.ingredient-row')].map(row => ({
      id: row.dataset.id ? Number(row.dataset.id) : null,
      ingredient_name: row.querySelector('[data-f="ingredient_name"]').value.trim(),
      quantity: row.querySelector('[data-f="quantity"]').value.trim() || null,
    }));
    const keptIds = new Set(rows.filter(r => r.id).map(r => r.id));
    for (const old of original) {
      const row = rows.find(r => r.id === Number(old.id));
      if (!keptIds.has(Number(old.id)) || (row && !row.ingredient_name)) {
        await RecipeIngredientService.remove(old.id);
      } else if (row.ingredient_name !== old.ingredient_name || row.quantity !== (old.quantity || null)) {
        await RecipeIngredientService.update(old.id, { ingredient_name: row.ingredient_name, quantity: row.quantity });
      }
    }
    for (const row of rows.filter(r => !r.id && r.ingredient_name)) {
      await RecipeIngredientService.create(recipeId, { ingredient_name: row.ingredient_name, quantity: row.quantity });
    }
  },
};

// A recipe photo whose link does not work is removed, so the coloured placeholder behind it shows.
document.addEventListener('error', e => {
  if (e.target.classList && e.target.classList.contains('recipe-photo')) e.target.remove();
}, true);

// Page controllers register themselves here (js/pages/*.js); app.js calls Pages[view]() after loading a view.
const Pages = {};
