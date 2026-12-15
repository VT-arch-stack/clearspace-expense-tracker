# Clearspace expense tracker

A component-based React expense tracker built with Vite. Email/password accounts use Supabase Auth; each account's ledger is stored in a private Supabase row protected by row-level security. Transactions stay in the month they are dated. The app can import CSV/JSON backups and export monthly CSV/PDF reports.

## Run locally

```sh
npm install
copy .env.example .env.local
# Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local
# Run supabase/schema.sql in the Supabase SQL Editor
npm run dev
```

In Supabase, enable email/password sign-in. If email confirmation is on, add your local URL (for example `http://localhost:5173`) to the allowed redirect URLs. Create an account and confirm its email before signing in.

Create a production build with `npm run build`.

## Data and deployment notes

- Without Supabase configuration and an authenticated session, the tracker does not load or save finance data.
- Passwords are handled by Supabase Auth and are never stored by this app. Use only the Supabase project URL and public anon key in the frontend; never expose a service-role key.
- Run `supabase/schema.sql` to create the per-user ledger table and row-level access policies.
- Email reports open a prefilled draft in the device's email app. Review and send it there; the app does not send email or attach files automatically.
- `render.yaml` describes a Render Static Site deployment. Set the two `VITE_SUPABASE_*` values in Render and set the Supabase site/redirect URL to the deployed Render URL before enabling sign-up there.
