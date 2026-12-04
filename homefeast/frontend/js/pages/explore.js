// Explore: our recipes (search + category filter) and TheMealDB search (external API).

Pages.explore = async function () {
  const form = document.getElementById('exploreForm');
  const queryInput = document.getElementById('exploreQuery');
  const categorySelect = document.getElementById('exploreCategory');
  const pills = document.getElementById('categoryPills');
  let favoriteIds = new Set();

  try {
    const [categories, favs] = await Promise.all([CategoryService.list(), UI.loadFavoriteIds()]);
    favoriteIds = favs;
    categorySelect.innerHTML = '<option value="">All categories</option>' +
      categories.map(c => `<option value="${c.id}">${UI.esc(c.name)}</option>`).join('');
    pills.innerHTML = [{ id: '', name: 'All' }, ...categories].map(c =>
      `<button type="button" class="btn btn-sm rounded-pill ${c.id === '' ? 'btn-success' : 'btn-light border'}" data-cat="${c.id}">${UI.esc(c.name)}</button>`).join('');
    pills.querySelectorAll('[data-cat]').forEach(btn => btn.addEventListener('click', () => {
      categorySelect.value = btn.dataset.cat;
      search();
    }));
  } catch (err) {
    UI.showError(err);
  }

  form.addEventListener('submit', e => { e.preventDefault(); search(); });
  search();

  async function search() {
    const q = queryInput.value.trim();
    pills.querySelectorAll('[data-cat]').forEach(b => {
      const active = b.dataset.cat === categorySelect.value;
      b.className = 'btn btn-sm rounded-pill ' + (active ? 'btn-success' : 'btn-light border');
    });
    searchLocal(q);
    searchMealDb(q);
  }

  async function searchLocal(q) {
    const box = document.getElementById('localResults');
    box.innerHTML = UI.spinner();
    try {
      const recipes = await RecipeService.list({ q, category_id: categorySelect.value });
      document.getElementById('localCount').textContent = recipes.length;
      box.innerHTML = recipes.map(r => UI.recipeCard(r, favoriteIds)).join('') ||
        '<p class="text-muted">No HomeFeast recipes match your search.</p>';
      UI.bindRecipeCards(box, favoriteIds, () => searchLocal(queryInput.value.trim()));
    } catch (err) {
      UI.showError(err, box);
    }
  }

  async function searchMealDb(q) {
    const box = document.getElementById('mealResults');
    if (!q) {
      box.innerHTML = '<p class="text-muted small">Type something in the search box to search TheMealDB.</p>';
      return;
    }
    box.innerHTML = UI.spinner();
    try {
      const meals = await MealService.search(q);
      box.innerHTML = meals.slice(0, 12).map(m => UI.mealCard(m)).join('') ||
        '<p class="text-muted">No meals found on TheMealDB.</p>';
      box.querySelectorAll('[data-view-meal]').forEach(btn =>
        btn.addEventListener('click', () => UI.showMeal(btn.dataset.viewMeal)));
    } catch (err) {
      // e.g. 503 "temporarily unavailable" - our own recipes above still work
      UI.showError(err, box);
    }
  }
};
