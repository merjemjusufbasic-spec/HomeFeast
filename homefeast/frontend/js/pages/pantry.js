// My pantry: CRUD for the logged-in user's pantry items + "What can I cook?" (GET /pantry/matches).

Pages.pantry = function () {
  const form = document.getElementById('pantryForm');
  const exactOnly = document.getElementById('exactOnly');
  let matches = [];

  // Quick-add buttons are just shortcuts for the form (the item is still saved through the API).
  const quick = ['Eggs', 'Tomatoes', 'Garlic', 'Butter', 'Milk', 'Flour'];
  document.getElementById('quickAdd').innerHTML = quick.map(q =>
    `<button type="button" class="btn btn-sm btn-outline-secondary" data-quick="${q}">${q}</button>`).join('');
  document.querySelectorAll('[data-quick]').forEach(btn =>
    btn.addEventListener('click', () => addItem({ ingredient_name: btn.dataset.quick })));

  form.addEventListener('submit', e => {
    e.preventDefault();
    const qty = document.getElementById('pantryQty').value;
    addItem({
      ingredient_name: document.getElementById('pantryName').value.trim(),
      quantity: qty === '' ? undefined : qty,
      unit: document.getElementById('pantryUnit').value.trim() || null,
    });
  });
  exactOnly.addEventListener('change', renderMatches);

  loadPantry();
  loadMatches();

  async function addItem(data) {
    try {
      const item = await PantryService.create(data);
      UI.toast(item.ingredient_name + ' added to your pantry.');
      form.reset();
      loadPantry();
      loadMatches();
    } catch (err) {
      UI.showError(err);
      if (err.details) UI.toast(Object.values(err.details).join(' '), 'warning');
    }
  }

  async function loadPantry() {
    const tbody = document.getElementById('pantryRows');
    tbody.innerHTML = `<tr><td colspan="3">${UI.spinner()}</td></tr>`;
    try {
      const items = await PantryService.mine();
      tbody.innerHTML = items.map(i => `
        <tr>
          <td>${UI.esc(i.ingredient_name)}</td>
          <td>${UI.esc(i.quantity)} ${UI.esc(i.unit || '')}</td>
          <td class="text-end text-nowrap">
            <button class="btn btn-sm btn-outline-primary" data-edit="${i.id}" aria-label="Edit"><i class="bi bi-pencil"></i></button>
            <button class="btn btn-sm btn-outline-danger" data-delete="${i.id}" aria-label="Delete"><i class="bi bi-trash"></i></button>
          </td>
        </tr>`).join('') || '<tr><td colspan="3" class="text-muted">Your pantry is empty. Add your first ingredient above.</td></tr>';

      tbody.querySelectorAll('[data-edit]').forEach(btn => btn.addEventListener('click', () =>
        editItem(items.find(i => String(i.id) === btn.dataset.edit))));
      tbody.querySelectorAll('[data-delete]').forEach(btn => btn.addEventListener('click', async () => {
        if (!confirm('Remove this ingredient from your pantry?')) return;
        try {
          await PantryService.remove(btn.dataset.delete);
          UI.toast('Ingredient removed.');
          loadPantry();
          loadMatches();
        } catch (err) { UI.showError(err); }
      }));
    } catch (err) {
      UI.showError(err, tbody);
    }
  }

  function editItem(item) {
    UI.formModal({
      title: 'Edit pantry item',
      fields: [
        { name: 'ingredient_name', label: 'Ingredient', value: item.ingredient_name, required: true },
        { name: 'quantity', label: 'Quantity', type: 'number', step: '0.01', value: item.quantity },
        { name: 'unit', label: 'Unit', value: item.unit || '' },
      ],
      onSubmit: async v => {
        await PantryService.update(item.id, { ingredient_name: v.ingredient_name, quantity: v.quantity, unit: v.unit || null });
        UI.toast('Pantry item updated.');
        loadPantry();
        loadMatches();
      },
    });
  }

  async function loadMatches() {
    const box = document.getElementById('matchResults');
    box.innerHTML = UI.spinner();
    try {
      matches = await PantryService.matches();
      renderMatches();
    } catch (err) {
      UI.showError(err, box);
    }
  }

  function renderMatches() {
    const box = document.getElementById('matchResults');
    const list = exactOnly.checked ? matches.filter(m => m.matched_ingredients === m.total_ingredients) : matches;
    document.getElementById('matchCount').textContent = list.length;
    box.innerHTML = list.map(m => {
      const ready = m.matched_ingredients === m.total_ingredients;
      const missing = m.total_ingredients - m.matched_ingredients;
      return `
        <div class="col-12 col-sm-6"><div class="card h-100">
          ${UI.recipeImage(m, 'recipe-img-short')}
          <div class="card-body">
            <h6 class="mb-1">${UI.esc(m.title)}</h6>
            <span class="badge match-badge ${ready ? 'text-bg-success' : 'text-bg-warning'}">
              ${ready ? 'Ready: ' + m.total_ingredients + ' of ' + m.total_ingredients : 'Have ' + m.matched_ingredients + ' of ' + m.total_ingredients + ' · missing ' + missing}
            </span>
          </div>
          <div class="card-footer bg-transparent"><button class="btn btn-sm btn-outline-primary" data-view-recipe="${m.id}">View recipe</button></div>
        </div></div>`;
    }).join('') || '<p class="text-muted">No recipe uses your ingredients yet. Add more to your pantry!</p>';
    UI.bindRecipeCards(box);
  }
};
