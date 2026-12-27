# AI Log

## Milestone 1 — Setup, static frontend, ERD

**Tools used**: gemini pro, claude.

**Tasks completed by AI**
 1.generated static views for the front page. 
 2.generated placeholder meal examples.
 3.generated app.js generic code.
 4. helped me fix the logic in my db diagram.
 5. helped me center the images on the front page.

## Mistakes AI made 

1. what: asked AI to help me move my files from main to milestone1 and it moved everything but      index.html.
    noticed: checked my github repository and noticed the extra file.
    fix: fixed it by finding the inital commit hash and force reseting it.
2. what: AI placed <script> inside an html file which violated agents.md rules.
    noticed: noticed when reading the code AI generated.
    fix: fixed it by moving js code inside app.js.

## Milestone 2 — Database and DAO layer

### Tools used
gemini pro, claude.

### Most important prompts
1. help me resolve the milestone1 merge conflict.
2. give me all entity daos i need based on my database
3. give me dummy data and create test doa.

### Cases where the AI was wrong or produced poor code
1. **What was wrong:** the config template was named `config_example.php`, but `AGENTS.md` and the course requirements say `config.example.php`. **How I noticed:** checked file names against the requirements. **How I fixed it:** renamed the file.

2. **What was wrong:** `docs/ERD.md` still described an `ingredients` table and a `created_by` column, but the real database has `categories`, `recipe_ingredients` and `user_id`. **How I noticed:** compared the ERD against the exported `.sql`. **How I fixed it:** redrew the ERD from the actual schema.

## Milestone 3 — Services, routes, OpenAPI, external API

### Tools used
Claude (Claude Code, model claude-sonnet-5-5): wrote the service layer, the FlightPHP routes with OpenAPI annotations, the TheMealDB integration and the test harness; I reviewed the code and ran the checks.

### Most important prompts
1. Follow-up prompts on how `BaseService` validation, `ErrorHandler`, `.htaccess`, and `MealDbService` work so I can explain every file at the defense[cite: 3].
2. Troubleshooting prompts sharing the white-screen test results, Swagger UI `"Failed to load API definition"` error, and `logs\error.log` output to fix `index.php`, `config.php`, `doctrine/annotations`, and `DocsRoutes.php`
3. strictly follow the requirements for routes and services, make sure they work with my index.php.

### Cases where the AI was wrong or produced poor code
1. **What was wrong:** the AI added the new TheMealDB settings (`MEALDB_BASE_URL`, `MEALDB_API_KEY`, `EXTERNAL_API_TIMEOUT`) only to `config.example.php`. My real `config.php` is gitignored and did not have them, so every external API call failed with `Call to undefined method Config::MEALDB_BASE_URL()`. **How I noticed:** the first run of the test harness against my real config returned 500 for all `/external/...` calls and the error log showed that message. **How I fixed it:** copied the three new methods from `config.example.php` into my `config.php` and added this step to the README run instructions.
2. 2. **What was wrong:** `/openapi.json` returned `500 Internal Server Error` because `OpenApiSpec.php` was not required before `swagger-php` reflected on `\OpenApiSpec`, and `DocsRoutes.php` called `$generator->setLogger(...)` instead of passing `NullLogger` to the `OpenApi\Generator` constructor (causing FlightPHP to turn the `"Skipping unknown \OpenApiSpec"` warning into an `ErrorException`). **How I noticed:** Swagger UI at `http://localhost:8000/docs` failed to load `/openapi.json` and `backend/logs/error.log` recorded `ErrorException: Skipping unknown \OpenApiSpec`. **How I fixed it:** Added `require_once __DIR__ . '/OpenApiSpec.php';` and passed `new \Psr\Log\NullLogger()` into `new \OpenApi\Generator($logger)` inside `DocsRoutes::spec()`.

## Milestone 4 — JWT authentication, access control, logging and frontend integration

### Tools used
OpenAI Codex reviewed the code and Git history to draft this entry. The repository does not identify which AI tools were used during implementation.

### Most important prompts
These prompts are reconstructed from the changes in Milestone 4.

1. Add registration and login with JWT in FlightPHP. Explain how to check a user's role and prevent users from changing someone else's pantry or favorites.
2. Log the HTTP method, path, response status, user ID, role and response time in `info.log`. Include failed requests and keep error details in `error.log`.
3. Connect the frontend pages to the REST API through shared JavaScript services. Send the JWT as a Bearer token and handle expired sessions and permission errors separately.

### Cases where the AI was wrong or produced poor code
The code shows how two integration issues were handled. The commit history does not establish whether AI caused either issue.

1. **Problem:** A wrong password and an expired token can both return HTTP 401. Redirecting on every 401 would interrupt the login form's own error handling. **How I checked:** I compared the login request with the shared response handler in `frontend/js/services/api.js`. **Fix:** The handler skips the redirect for `/auth/login`. For other 401 responses, it clears the session and redirects to login. A 403 shows a message and keeps the user signed in.
2. **Problem:** Existing databases lacked the new `recipes.image_url` column. Updating the SQL file for fresh installations would leave those databases unchanged. **How I checked:** I compared the recipe schema in `homefeast.sql` with `migration_m4_recipe_image.sql`. **Fix:** The migration adds the column and sets image paths for three sample recipes. It only needs to run once on an older database.

## Milestone 5 — Frontend validation and deployment

### Tools used

ChatGPT (Codex), GitHub Actions, Playwright, Docker and Railway.

### Most important prompts

The following requests are summarized from the conversation.

- Check HomeFeast against the Milestone 5 rubric and implement the missing client-side and server-side validation.
- Deploy the application with MySQL, check TheMealDB and document the live URL and grading accounts.

### Work completed with AI assistance

Codex checked that only frontend services send API requests. It enabled browser validation, added checks for dynamic forms and updated PHP validation for login, passwords, pantry quantities and recipe images. It also prepared the Docker setup, configured Railway with a private MySQL database, added automated tests and updated both README files.

### Cases where the AI was wrong or produced poor code

1. The initial review counted HTML validation attributes without checking that seven forms used `novalidate`. Codex removed that attribute and added browser tests for valid and invalid submissions.
2. The first API test sent a request before the container was ready. The connection reset, so Codex changed the readiness check to retry startup errors.
3. The first live test expected an edit button in every pantry. The demo admin starts with an empty pantry. The corrected test checks the API response and accepts either an item or the empty-state message.

### Verification

The [GitHub Actions run](https://github.com/merjemjusufbasic-spec/HomeFeast/actions/runs/52165561110) passed all three jobs on 27 December 2026. The live browser test signed in with both roles, reloaded the pantry and checked that a chicken search displayed TheMealDB results.
