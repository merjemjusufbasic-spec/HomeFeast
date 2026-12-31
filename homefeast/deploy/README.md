# Deploy the grading demo

Use the repository root as the Docker build context and select the `milestone5` branch. The web container serves the SPA at `/` and Flight at `/backend` on port 80.

1. Create a dedicated MySQL service with persistent storage in the same Railway project as the web service.
2. Set web service variables using references to MySQL. Map `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` to `MYSQLHOST`, `MYSQLPORT`, `MYSQLDATABASE`, `MYSQLUSER`, `MYSQLPASSWORD` respectively. Use the private network.
3. Set `JWT_SECRET` to a private random value generated with `openssl rand -hex 32`. Set `INIT_DEMO=1` for the first launch on an empty database. The CLI bootstrap imports the existing schema and fixtures only when no tables exist. Disable the flag after provisioning. Do not run the older image migration on this schema.
4. Generate a public HTTPS domain pointing to port 80. Keep MySQL private. Check both roles and run `python homefeast/tests/api.py https://YOUR-DOMAIN --external` against the demo only. Verify that Pantry persists after a reload and Explore returns meals. Add the verified URL to both README files.

The container installs the locked Composer packages. It copies the config template during build and reads credentials at runtime. Keep local config, logs and private keys out of Git. TheMealDB uses the educational test key by default. Set `MEALDB_API_KEY` privately for a different key.

To test forms locally, install Playwright for Python and Chrome, then run `python tests/forms.py` from the homefeast directory. The browser test uses mocked modal and category services.
