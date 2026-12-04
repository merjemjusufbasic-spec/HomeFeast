// My recipes: CRUD for recipes written by the logged-in user (ingredients are edited in the same form).

Pages.recipes = function () {
  document.getElementById('addRecipeBtn').addEventListener('click', () => UI.recipeForm(null, { onSaved: load }));
  load();

  async function load() {
    const tbody = document.getElementById('myRecipeRows');
    tbody.innerHTML = `<tr><td colspan="5">${UI.spinner()}</td></tr>`;
    try {
      const recipes = await RecipeService.list({ user_id: Session.userId() });
      tbody.innerHTML = recipes.map(r => `
        <tr>
          <td>${UI.esc(r.title)}</td>
          <td>${UI.esc(r.category_name || '–')}</td>
          <td>${r.prep_time ? r.prep_time + ' min' : '–'}</td>
          <td class="d-none d-md-table-cell small text-muted">${UI.esc(String(r.created_at).slice(0, 10))}</td>
          <td class="text-end text-nowrap">
            <button class="btn btn-sm btn-outline-secondary" data-view-recipe="${r.id}">View</button>
            <button class="btn btn-sm btn-outline-primary" data-edit="${r.id}">Edit</button>
            <button class="btn btn-sm btn-outline-danger" data-delete="${r.id}">Delete</button>
          </td>
        </tr>`).join('') || '<tr><td colspan="5" class="text-muted">You have not added any recipes yet.</td></tr>';

      UI.bindRecipeCards(tbody, null, load);
      tbody.querySelectorAll('[data-edit]').forEach(btn =>
        btn.addEventListener('click', () => UI.recipeForm(btn.dataset.edit, { onSaved: load })));
      tbody.querySelectorAll('[data-delete]').forEach(btn => btn.addEventListener('click', async () => {
        if (!confirm('Delete this recipe? Its ingredients and favorites are deleted too.')) return;
        try {
          await RecipeService.remove(btn.dataset.delete);
          UI.toast('Recipe deleted.');
          load();
        } catch (err) { UI.showError(err); }
      }));
    } catch (err) {
      UI.showError(err, tbody);
    }
  }
};
