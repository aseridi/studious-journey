# StudyBuddy

StudyBuddy is a self-hosted study planner with courses, assignments, a calendar, document analysis, AI chat with course context, coursework validation, and reminders.

This repository contains the application and database migrations. Each deployment uses its own Supabase project, hosting account, and AI/email credentials. No hosted service or provider credentials are included.

## Release status

This is a development release intended for self-hosting and customization. Review dependencies and security settings before offering an instance to other users.

## Requirements

- Node.js 22.12 or newer and npm.
- A new Supabase project for authentication, PostgreSQL/pgvector, and storage.
- A DeepSeek API key for chat, text extraction, and coursework validation.
- A Google Gemini API key for document analysis and retrieval embeddings.
- Optional: Resend credentials and a verified sender for reminder emails.

Provider usage may incur charges. Model names are configured in `src/lib/ai/models.ts` and `src/lib/ai/embeddings.ts`; confirm their availability for your account.

## Local setup

1. Clone or download this repository and install the locked dependencies:

   ```sh
   npm ci
   cp .env.example .env.local
   ```

2. Set the Supabase URL, anon/publishable client key, service-role key, and the provider API keys in `.env.local`. The client URL/key must belong to the same project as the service-role key. Keep the service-role and provider keys private; never give them a `NEXT_PUBLIC_` prefix.

3. Apply **all** migrations to a fresh Supabase project, in filename order. With the Supabase CLI:

   ```sh
   npx supabase init
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npm run db:migrate
   ```

   Use a new project: the migrations are not a database backup and include schema changes. The migration set creates the `materials`, `submissions`, and `feedback-screenshots` buckets. Confirm the pgvector extension is available. Configure bucket size and MIME restrictions explicitly in Supabase.

4. In Supabase Auth, set the site URL to `http://localhost:3000` and allow `http://localhost:3000/auth/callback` as a redirect URL. Add your production origin and callback URL when deploying.

5. Registration is closed in the included UI. Create and verify your first account through your own Supabase Auth dashboard, or invite it there. Set its verified email in `ADMIN_EMAILS` to use administrator APIs. Administrators can create additional invited accounts from `/admin`. The default admin list is empty.

6. Generate `CRON_SECRET` with `openssl rand -hex 32`. Set `NEXT_PUBLIC_APP_URL` for the current instance. Optional operator/contact values configure the template legal pages. `NEXT_PUBLIC_ADMIN_EMAILS` is only a public navigation hint; it does not grant access. Administrators can visit `/admin` directly without that hint.

7. Start the application:

   ```sh
   npm run dev
   ```

   Open `http://localhost:3000` and sign in with an account from your own Supabase project.

## Checks and development

```sh
npm run verify
npm run check:public
npm run build
```

`verify` runs type checking, lint, and the automated tests. Tests use synthetic credentials and mocked external services. `check:public` scans publishable files for common credential patterns and private-file types; it is a check, not proof that every secret has been detected.

`npm run verify:rls` creates temporary users and records against the Supabase project configured in `.env.local`. Run it only on a separate test/staging project. `npm run db:reset` resets the local Supabase database. `npm run db:generate` requires a running local Supabase stack. `npm run db:types` uses a temporary local PostgreSQL instance and requires Python 3 plus a full PostgreSQL installation.

## Deployment

Netlify configuration and the scheduled reminder function are included. Set environment variables in your host's secret settings. Use separate Supabase projects and credentials for production, staging, and deploy previews. Never copy a populated database or uploaded files into this repository.

For production, set `NEXT_PUBLIC_APP_URL` to the deployment's HTTPS origin and `NEXT_PUBLIC_ENVIRONMENT=production`. Configure Resend only when email reminders are wanted. The Netlify schedule runs every 15 minutes. Other hosting providers need an equivalent authenticated scheduler for `/api/notifications/process`.

Before accepting users, review the legal-page templates for that deployment and run a current dependency audit. This repository does not include a hosted instance, live credentials, users, or data.

## Repository layout

- `src/app`: pages, authentication callbacks, and API routes.
- `src/components`: reusable interface components.
- `src/lib`: authentication, data access, AI, files, and notifications.
- `supabase/migrations`: database schema and policies.
- `supabase/checks`: read-only schema and data diagnostics.
- `tests`: automated tests and synthetic document fixtures.
- `netlify`: scheduled notification processing.

## Contributing and license

Use your own test project and credentials. Run the checks before submitting changes, add regression coverage for security-sensitive behavior, and avoid committing generated logs, credentials, user data, or local assistant settings.

The source code is available under the [MIT license](LICENSE). Uploaded course materials and third-party dependencies retain their own rights and licenses. The `private` field in `package.json` prevents accidental npm publication; it does not control GitHub repository visibility.
