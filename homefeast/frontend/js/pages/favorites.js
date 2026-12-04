// Favorites: the logged-in user's saved recipes (GET /users/{id}/favorites).

Pages.favorites = function () {
  load();

  async function load() {
    const box = document.getElementById('favoriteResults');
    box.innerHTML = UI.spinner();
    try {
      const recipes = await FavoriteService.myRecipes();
      box.innerHTML = recipes.map(r => `
        <div class="col-6 col-md-4 col-lg-3"><div class="card h-100">
          ${UI.recipeImage(r)}
          <div class="card-body"><h6 class="mb-0">${UI.esc(r.title)}</h6>
            <div class="small text-muted">${r.prep_time ? r.prep_time + ' min · ' : ''}saved ${UI.esc(String(r.favorited_at).slice(0, 10))}</div></div>
          <div class="card-footer bg-transparent d-flex justify-content-between">
            <button class="btn btn-sm btn-outline-primary" data-view-recipe="${r.id}">View</button>
            <button class="btn btn-sm btn-outline-danger" data-remove="${r.id}"><i class="bi bi-heart-fill"></i> Remove</button>
          </div>
        </div></div>`).join('') ||
        '<p class="text-muted">No favorites yet. Tap the heart on any recipe in <a href="#/explore">Explore</a>.</p>';

      UI.bindRecipeCards(box, null, load);
      box.querySelectorAll('[data-remove]').forEach(btn => btn.addEventListener('click', async () => {
        try {
          await FavoriteService.unfavorite(btn.dataset.remove);
          UI.toast('Removed from favorites.');
          load();
        } catch (err) { UI.showError(err); }
      }));
    } catch (err) {
      UI.showError(err, box);
    }
  }
};
