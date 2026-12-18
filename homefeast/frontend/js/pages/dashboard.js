// Personalized dashboard: meal of the day (TheMealDB), my stats, what I can cook, newest recipes.

Pages.dashboard = function () {
  const user = Session.getUser();
  document.getElementById('dashName').textContent = user.name;

  loadMealOfDay();
  loadStatsAndLists();

  async function loadStatsAndLists() {
    try {
      const [all, favIds, pantry, matches] = await Promise.all([
        RecipeService.list(),
        UI.loadFavoriteIds(),
        PantryService.mine(),
        PantryService.matches(),
      ]);
      document.getElementById('statMyRecipes').textContent = all.filter(r => Number(r.user_id) === user.id).length;
      document.getElementById('statFavorites').textContent = favIds.size;
      document.getElementById('statPantry').textContent = pantry.length;
      document.getElementById('statAllRecipes').textContent = all.length;

      const box = document.getElementById('dashMatches');
      box.innerHTML = matches.length
        ? '<ul class="list-unstyled mb-0">' + matches.slice(0, 3).map(m =>
            `<li><i class="bi bi-check2-circle text-success me-1"></i>${UI.esc(m.title)} <span class="text-muted">(${m.matched_ingredients} of ${m.total_ingredients} ingredients)</span></li>`).join('') + '</ul>'
        : '<p class="text-muted mb-0">Add ingredients to your pantry and we will show what you can make.</p>';

      const latest = document.getElementById('dashLatest');
      latest.innerHTML = all.slice(0, 4).map(r => UI.recipeCard(r, favIds)).join('') ||
        '<p class="text-muted">No recipes yet.</p>';
      UI.bindRecipeCards(latest, favIds, loadStatsAndLists);
    } catch (err) {
      UI.showError(err);
    }
  }

  // The same meal for the whole day: remember its id + date in localStorage.
  async function loadMealOfDay() {
    const body = document.getElementById('mealOfDayBody');
    body.innerHTML = '<div class="opacity-75"><div class="spinner-border spinner-border-sm me-2"></div>Finding the meal of the day...</div>';
    const today = new Date().toISOString().slice(0, 10);
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('homefeast_meal_of_day')); } catch (e) { /* ignore */ }

    try {
      const meal = (saved && saved.date === today) ? await MealService.get(saved.id) : await MealService.random();
      localStorage.setItem('homefeast_meal_of_day', JSON.stringify({ date: today, id: meal.id }));
      body.parentElement.innerHTML = `
        <div class="row g-0">
          <div class="col-md-5 col-lg-4">
            ${meal.thumbnail ? `<img src="${UI.esc(meal.thumbnail)}" alt="${UI.esc(meal.title)}" class="img-fluid w-100 h-100 object-fit-cover meal-hero-img">` : ''}
          </div>
          <div class="col-md-7 col-lg-8">
            <div class="card-body p-4">
              <span class="badge text-bg-warning mb-2"><i class="bi bi-stars me-1"></i>Meal of the day</span>
              <h3 class="mb-1">${UI.esc(meal.title)}</h3>
              <div class="small opacity-75 mb-3">${UI.esc([meal.category, meal.area].filter(Boolean).join(' · '))} · ${meal.ingredients.length} ingredients</div>
              <button class="btn btn-accent me-1" id="motdView">View recipe</button>
              <span class="small opacity-75 d-block mt-2">From TheMealDB</span>
            </div>
          </div>
        </div>`;
      document.getElementById('motdView').onclick = () => UI.showMeal(meal.id);
    } catch (err) {
      if (err.status === 401) return;
      // The external API is down: the rest of the dashboard keeps working.
      body.innerHTML = `<span class="badge text-bg-warning mb-2"><i class="bi bi-stars me-1"></i>Meal of the day</span>
        <p class="mb-0"><i class="bi bi-cloud-slash me-2"></i>${UI.esc(err.message)}</p>`;
    }
  }
};
