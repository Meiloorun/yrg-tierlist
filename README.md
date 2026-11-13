# YRG Tierlist

SvelteKit starter for a community S-F tierlist, using Svelte, TypeScript, Tailwind CSS, and the Node adapter.

## Local development

Use Node.js 22.12+ (Node 22 LTS recommended).

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite, normally http://localhost:5173.

## Validation and production

```sh
npm run check
npm run build
npm start
```

`npm start` serves the production build, normally on port 3000. The server respects `PORT` and `HOST` environment variables. To load a local `.env` when running the production build, use `node --env-file=.env build`.

## Database

Use your existing PostgreSQL database. Create a `.env` file at the project root and set:

```dotenv
DATABASE_URL=postgresql://postgres:password@localhost:5432/yrg_tierlist
```

Replace the example with your own connection URL. On Railway, set the same `DATABASE_URL` variable to the Railway PostgreSQL connection URL. No code changes are needed between environments; SSL settings can be supplied through the connection URL when required.

The server-only connection helper is `getDb()` in `src/lib/server/db/index.ts`. It creates a reusable connection pool on first use, so building the app does not require a running database. Development and Drizzle commands load `.env`; Railway supplies variables directly at runtime. `.env` is ignored by Git.

The initial schema has only the agreed member fields: ID, optional Twitch username, and optional Twitter username. At least one nonblank username is required, and usernames are unique without case sensitivity.

```sh
# Generate SQL from schema changes (does not connect to the database)
npm run db:generate

# Apply generated migrations to the database in DATABASE_URL
npm run db:migrate
```

No database is provisioned or migrated automatically. Run migrations when you are ready to create the application tables.

## Railway

Deploy this directory as a Node application. `railway.json` defines the build and start commands. Set `RAILPACK_NODE_VERSION=22` to select Node 22.

Set `ORIGIN` to the exact public HTTPS origin of your deployment, for example `https://your-app.up.railway.app` (no trailing slash). Railway supplies `PORT`; the Node adapter listens on all interfaces by default.

Use the Railway private PostgreSQL connection URL for `DATABASE_URL` when both services share a Railway project. Authentication, social profile lookups, voting, and the admin/dashboard pages are not implemented yet.

## Structure

- `src/routes/`: pages and server endpoints.
- `src/routes/layout.css`: global styles and Tailwind entry point.
- `src/lib/`: reusable components and shared logic. Place private integrations in `src/lib/server/`.
- `static/`: public assets.
- `vite.config.ts`: SvelteKit, Tailwind, and Node adapter configuration.

The homepage is a static starter preview; it does not save rankings. The existing `zYRG CHATTERS` directory and ZIP are source material and are not served as public assets.
