# P&S Earth Movers

P&S Earth Movers tracks daily operating costs and received money as separate financial entries for a three-excavator fleet. The React/Vite app includes dashboard financial summaries, expense entry and editing, received-money and profit calculations, history filters, date-based reports, and CSV/XLSX/PDF downloads. The interface contains no charts.

## Run locally

```sh
npm install
npm run dev
```

Without Supabase environment variables, the app opens in local demo mode. Demo records are stored in browser local storage and are not shared or suitable for production.

## Supabase setup

1. Create a Supabase project and copy `.env.example` to `.env.local`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the project URL and public anon key. Never put a service-role key in the frontend.
3. Apply `supabase/migrations/202611060001_initial_schema.sql` in the Supabase SQL editor. Existing databases should also apply `supabase/migrations/202612210002_received_money.sql` to add received-money support.
4. Create an administrator under Supabase Authentication. Then run the profile-promotion SQL at the bottom of the migration with that user's email. Public sign-up is not implemented; provision admins from the Supabase dashboard.
5. Restart the Vite server and sign in with that administrator's email and password.

The migration creates the relational tables, generated diesel/working-hour calculations, a transactional save function, and administrator-only Row Level Security policies. Expense records intentionally have no unique excavator/date constraint: the UI detects an existing date and requires explicit confirmation before creating an additional record.

## Commands

- `npm run dev` starts the development server.
- `npm run build` creates the production bundle.
- `npm run lint` runs Oxlint.

All report periods are derived from saved records. Profit is calculated as received-money entries minus expense entries for each record and period. Dates are stored as ISO dates and displayed as `DD-MM-YYYY`; currency is formatted as Indian Rupees.
