// One small service per backend resource. Views/pages never call fetch(); they call these.

const AuthService = {
  async login(email, password) {
    const result = await Api.post('/auth/login', { email, password });
    Session.save(result.token, result.user);
    return result.user;
  },
  register(data)          { return Api.post('/auth/register', data); },
  logout()                { Session.clear(); },
  me()                    { return Api.get('/auth/me'); },
  async updateProfile(data) {
    const user = await Api.put('/auth/me', data);
    Session.setUser(user);
    return user;
  },
  changePassword(current_password, new_password) {
    return Api.put('/auth/me/password', { current_password, new_password });
  },
};

const UserService = {
  list()            { return Api.get('/users'); },
  create(data)      { return Api.post('/users', data); },
  update(id, data)  { return Api.put('/users/' + id, data); },
  remove(id)        { return Api.delete('/users/' + id); },
};

const CategoryService = {
  list()            { return Api.get('/categories'); },
  create(data)      { return Api.post('/categories', data); },
  update(id, data)  { return Api.put('/categories/' + id, data); },
  remove(id)        { return Api.delete('/categories/' + id); },
};

const RecipeService = {
  list(filters)     { return Api.get('/recipes' + queryString(filters)); },   // filters: q, category_id, user_id
  get(id)           { return Api.get('/recipes/' + id); },                     // includes ingredients
  create(data)      { return Api.post('/recipes', data); },
  update(id, data)  { return Api.put('/recipes/' + id, data); },
  remove(id)        { return Api.delete('/recipes/' + id); },
};

const RecipeIngredientService = {
  create(recipeId, data) { return Api.post('/recipes/' + recipeId + '/ingredients', data); },
  update(id, data)       { return Api.put('/recipe-ingredients/' + id, data); },
  remove(id)             { return Api.delete('/recipe-ingredients/' + id); },
};

const PantryService = {
  list(userId)      { return Api.get('/pantry' + queryString({ user_id: userId })); },   // admin: all users when empty
  mine()            { return this.list(Session.userId()); },
  create(data)      { return Api.post('/pantry', data); },
  update(id, data)  { return Api.put('/pantry/' + id, data); },
  remove(id)        { return Api.delete('/pantry/' + id); },
  matches()         { return Api.get('/pantry/matches'); },
};

const FavoriteService = {
  list(userId)      { return Api.get('/favorites' + queryString({ user_id: userId })); },  // raw rows; admin: all when empty
  mine()            { return this.list(Session.userId()); },
  myRecipes()       { return Api.get('/users/' + Session.userId() + '/favorites'); },     // full recipes
  create(data)      { return Api.post('/favorites', data); },
  update(id, data)  { return Api.put('/favorites/' + id, data); },
  remove(id)        { return Api.delete('/favorites/' + id); },
  add(recipeId)     { return Api.post('/favorites', { recipe_id: recipeId }); },
  unfavorite(recipeId) { return Api.delete('/users/' + Session.userId() + '/favorites/' + recipeId); },
};

// External API (TheMealDB) - always through OUR backend
const MealService = {
  search(q)   { return Api.get('/external/meals/search' + queryString({ q })); },
  random()    { return Api.get('/external/meals/random'); },
  get(id)     { return Api.get('/external/meals/' + id); },

  /** Copies a TheMealDB meal into "My recipes" (recipe + its ingredients). */
  async importAsRecipe(meal, categories) {
    const match = (categories || []).find(c => meal.category && c.name.toLowerCase() === meal.category.toLowerCase());
    const recipe = await RecipeService.create({
      title: meal.title.slice(0, 150),
      description: [meal.category, meal.area].filter(Boolean).join(' · ') + ' (imported from TheMealDB)',
      instructions: meal.instructions || 'See ' + (meal.source || 'TheMealDB'),
      category_id: match ? match.id : null,
      image_url: meal.thumbnail || null,
    });
    for (const ing of meal.ingredients) {
      await RecipeIngredientService.create(recipe.id, {
        ingredient_name: ing.name.slice(0, 100),
        quantity: ing.measure ? ing.measure.slice(0, 50) : null,
      });
    }
    return recipe;
  },
};
