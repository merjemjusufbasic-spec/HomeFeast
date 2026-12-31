// Admin panel: full CRUD for users, categories, recipes, pantry items and favorites.
// The route is admin-only in app.js AND every endpoint is protected by RoleMiddleware / ownership rules on the backend.

Pages.admin = function () {
  let users = [], categories = [], recipes = [], pantry = [], favorites = [];

  const userName = id => { const u = users.find(x => Number(x.id) === Number(id)); return u ? u.name : '#' + id; };
  const recipeTitle = id => { const r = recipes.find(x => Number(x.id) === Number(id)); return r ? r.title : '#' + id; };
  const userOptions = () => users.map(u => ({ value: u.id, label: u.name + ' (' + u.email + ')' }));
  const recipeOptions = () => recipes.map(r => ({ value: r.id, label: r.title }));
  const actions = (id) => `<td class="text-end text-nowrap">
      <button class="btn btn-sm btn-outline-primary" data-edit="${id}">Edit</button>
      <button class="btn btn-sm btn-outline-danger" data-delete="${id}">Delete</button></td>`;

  /** Wires the Edit/Delete buttons of one table. */
  function bindRows(tbodyId, list, onEdit, removeFn, what) {
    const tbody = document.getElementById(tbodyId);
    tbody.querySelectorAll('[data-edit]').forEach(btn => btn.addEventListener('click', () =>
      onEdit(list.find(x => String(x.id) === btn.dataset.edit))));
    tbody.querySelectorAll('[data-delete]').forEach(btn => btn.addEventListener('click', async () => {
      if (!confirm('Delete this ' + what + '?')) return;
      try {
        await removeFn(btn.dataset.delete);
        UI.toast(what.charAt(0).toUpperCase() + what.slice(1) + ' deleted.');
        loadAll();
      } catch (err) { UI.showError(err); }
    }));
  }

  async function loadAll() {
    try {
      [users, categories, recipes, pantry, favorites] = await Promise.all([
        UserService.list(), CategoryService.list(), RecipeService.list(), PantryService.list(), FavoriteService.list(),
      ]);
    } catch (err) {
      UI.showError(err);
      return;
    }
    document.getElementById('cntUsers').textContent = users.length;
    document.getElementById('cntRecipes').textContent = recipes.length;
    document.getElementById('cntCategories').textContent = categories.length;
    document.getElementById('cntPantry').textContent = pantry.length;
    document.getElementById('cntFavorites').textContent = favorites.length;
    renderUsers(); renderCategories(); renderRecipes(); renderPantry(); renderFavorites();
  }

  /* ---------- Users ---------- */
  function renderUsers() {
    document.getElementById('usersRows').innerHTML = users.map(u => `
      <tr><td>${u.id}</td><td>${UI.esc(u.name)}</td><td>${UI.esc(u.email)}</td>
        <td><span class="badge ${u.role === 'admin' ? 'text-bg-danger' : 'text-bg-secondary'}">${UI.esc(u.role)}</span></td>
        ${actions(u.id)}</tr>`).join('');
    bindRows('usersRows', users, userForm, id => UserService.remove(id), 'user');
  }
  function userForm(u) {
    UI.formModal({
      title: u ? 'Edit user' : 'Add user',
      fields: [
        { name: 'name', label: 'Full name', value: u ? u.name : '', required: true },
        { name: 'email', label: 'Email', type: 'email', value: u ? u.email : '', required: true },
        { name: 'password', label: 'Password', type: 'password', value: '', required: !u, help: u ? 'Leave empty to keep the current password.' : 'At least 8 characters.' },
        { name: 'role', label: 'Role', type: 'select', value: u ? u.role : 'user', options: [{ value: 'user', label: 'user' }, { value: 'admin', label: 'admin' }] },
      ],
      onSubmit: async v => {
        if (u && !v.password) delete v.password;
        if (u) await UserService.update(u.id, v); else await UserService.create(v);
        UI.toast(u ? 'User updated.' : 'User created.');
        loadAll();
      },
    });
  }

  /* ---------- Categories ---------- */
  function renderCategories() {
    document.getElementById('categoriesRows').innerHTML = categories.map(c => `
      <tr><td>${c.id}</td><td>${UI.esc(c.name)}</td><td class="small">${UI.esc(c.description || '')}</td>${actions(c.id)}</tr>`).join('');
    bindRows('categoriesRows', categories, categoryForm, id => CategoryService.remove(id), 'category');
  }
  function categoryForm(c) {
    UI.formModal({
      title: c ? 'Edit category' : 'Add category',
      fields: [
        { name: 'name', label: 'Name', value: c ? c.name : '', required: true },
        { name: 'description', label: 'Description', type: 'textarea', value: c ? c.description || '' : '' },
      ],
      onSubmit: async v => {
        const data = { name: v.name, description: v.description || null };
        if (c) await CategoryService.update(c.id, data); else await CategoryService.create(data);
        UI.toast(c ? 'Category updated.' : 'Category created.');
        loadAll();
      },
    });
  }

  /* ---------- Recipes (form + ingredients shared with "My recipes") ---------- */
  function renderRecipes() {
    document.getElementById('recipesRows').innerHTML = recipes.map(r => `
      <tr><td>${r.id}</td><td>${UI.esc(r.title)}</td><td>${UI.esc(r.category_name || '–')}</td><td>${UI.esc(r.user_id ? userName(r.user_id) : '–')}</td>
        ${actions(r.id)}</tr>`).join('');
    bindRows('recipesRows', recipes, r => UI.recipeForm(r.id, { onSaved: loadAll }), id => RecipeService.remove(id), 'recipe');
  }

  /* ---------- Pantry items of all users ---------- */
  function renderPantry() {
    document.getElementById('pantryAdminRows').innerHTML = pantry.map(p => `
      <tr><td>${p.id}</td><td>${UI.esc(userName(p.user_id))}</td><td>${UI.esc(p.ingredient_name)}</td><td>${UI.esc(p.quantity)} ${UI.esc(p.unit || '')}</td>
        ${actions(p.id)}</tr>`).join('');
    bindRows('pantryAdminRows', pantry, pantryForm, id => PantryService.remove(id), 'pantry item');
  }
  function pantryForm(p) {
    const fields = [
      { name: 'ingredient_name', label: 'Ingredient', value: p ? p.ingredient_name : '', required: true },
      { name: 'quantity', label: 'Quantity', type: 'number', step: '0.01', value: p ? p.quantity : 1 },
      { name: 'unit', label: 'Unit', value: p ? p.unit || '' : '' },
    ];
    if (!p) fields.unshift({ name: 'user_id', label: 'User', type: 'select', options: userOptions(), required: true });
    UI.formModal({
      title: p ? 'Edit pantry item of ' + userName(p.user_id) : 'Add pantry item',
      fields,
      onSubmit: async v => {
        v.unit = v.unit || null;
        if (p) await PantryService.update(p.id, v); else await PantryService.create(v);
        UI.toast(p ? 'Pantry item updated.' : 'Pantry item created.');
        loadAll();
      },
    });
  }

  /* ---------- Favorites of all users ---------- */
  function renderFavorites() {
    document.getElementById('favoritesAdminRows').innerHTML = favorites.map(f => `
      <tr><td>${f.id}</td><td>${UI.esc(userName(f.user_id))}</td><td>${UI.esc(recipeTitle(f.recipe_id))}</td>
        <td class="small text-muted">${UI.esc(String(f.created_at).slice(0, 10))}</td>${actions(f.id)}</tr>`).join('');
    bindRows('favoritesAdminRows', favorites, favoriteForm, id => FavoriteService.remove(id), 'favorite');
  }
  function favoriteForm(f) {
    const fields = [{ name: 'recipe_id', label: 'Recipe', type: 'select', options: recipeOptions(), value: f ? f.recipe_id : '', required: true }];
    if (!f) fields.unshift({ name: 'user_id', label: 'User', type: 'select', options: userOptions(), required: true });
    UI.formModal({
      title: f ? 'Edit favorite of ' + userName(f.user_id) : 'Add favorite',
      fields,
      onSubmit: async v => {
        if (f) await FavoriteService.update(f.id, v); else await FavoriteService.create(v);
        UI.toast(f ? 'Favorite updated.' : 'Favorite created.');
        loadAll();
      },
    });
  }

  document.getElementById('addUserBtn').addEventListener('click', () => userForm(null));
  document.getElementById('addCategoryBtn').addEventListener('click', () => categoryForm(null));
  document.getElementById('addRecipeAdminBtn').addEventListener('click', () => UI.recipeForm(null, { onSaved: loadAll }));
  document.getElementById('addPantryBtn').addEventListener('click', () => pantryForm(null));
  document.getElementById('addFavoriteBtn').addEventListener('click', () => favoriteForm(null));

  loadAll();
};
