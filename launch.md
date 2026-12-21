# P&S Earth Movers - Android Tablet Launch Guide

This guide explains how to install and open P&S Earth Movers on an Android tablet.

The recommended method is to host the app on the internet and open the hosted address in Chrome or another Android browser. The app can then be added to the Android home screen like an application.

## 1. Requirements

Before starting, prepare:

- An Android tablet with Chrome or Firefox
- A GitHub account
- A Supabase account
- A free hosting account such as Vercel or Netlify
- The repository: https://github.com/Jerin14-create/MyWork

## 2. Get the Supabase database ready

Without Supabase configuration, the app opens in demo mode. Demo data is stored only in the tablet browser and is not shared between devices.

### 2.1 Create a Supabase project

1. Open https://supabase.com
2. Create a new project.
3. Wait for the project database to become ready.
4. Open **Project Settings > API**.
5. Copy:
   - Project URL
   - Anon/Public key

Do not copy or publish the service-role key.

### 2.2 Apply the database migrations

1. Open **SQL Editor** in the Supabase dashboard.
2. Open `supabase/migrations/202611060001_initial_schema.sql` from the repository.
3. Copy the complete file contents into the SQL Editor.
4. Select and run the SQL.
5. If upgrading an existing database, also apply `supabase/migrations/202612210002_received_money.sql`.

The migrations create:

- Excavators
- Daily expense records
- Additional expense records
- Received-money and working-hour fields
- Administrator profile access
- Row Level Security policies
- The secure expense-save database function

### 2.3 Create the administrator account

1. Open **Authentication > Users** in Supabase.
2. Select **Add user**.
3. Enter the administrator email and password.
4. Confirm or enable the user if Supabase requires confirmation.
5. Open SQL Editor and promote the user:

```sql
insert into public.profiles (id, email, role)
select id, email, 'admin'
from auth.users
where email = 'admin@example.com'
on conflict (id) do update
set role = 'admin', email = excluded.email;
```

Replace `admin@example.com` with the actual administrator email.

## 3. Deploy the app

### Option A: Vercel

1. Open https://vercel.com and sign in.
2. Select **Add New > Project**.
3. Import `Jerin14-create/MyWork` from GitHub.
4. Keep:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`
5. Add environment variables:

```text
VITE_SUPABASE_URL = https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY = your-public-anon-key
```

6. Deploy the project.
7. Open the generated Vercel URL on the Android tablet.

### Option B: Netlify

1. Open https://app.netlify.com and sign in.
2. Select **Add new project > Import an existing project**.
3. Import `Jerin14-create/MyWork` from GitHub.
4. Configure:
   - Build command: `npm run build`
   - Publish directory: `dist`
5. Add the two `VITE_SUPABASE_*` environment variables.
6. Deploy the project.
7. Open the generated Netlify URL on the Android tablet.

## 4. Install the app shortcut on Android

1. Open the deployed app URL in Chrome on the tablet.
2. Sign in with the Supabase administrator account.
3. Open Chrome's menu.
4. Select **Add to Home screen** or **Install app**.
5. Confirm the app name.

The shortcut is now available on the tablet home screen.

## 5. Use the app

The administrator can:

- Record expense entries
- Record separate received-money entries
- Use the received-money multiselect to select excavators or Other
- Enter one optional working-hours value
- Enter an optional diesel quantity; if quantity is blank, the diesel price is treated as the total diesel cost
- Review daily, weekly, monthly, and yearly reports
- Export CSV, XLSX, or PDF reports
- Edit excavator names and record details

Profit is calculated as:

```text
Profit = Received money - Total expenses
```

## 6. Run locally on an Android tablet with Termux

Use this option only when the app must run directly from the tablet over the local network.

1. Install Termux from F-Droid.
2. Update Termux:

```sh
pkg update && pkg upgrade
```

3. Install Git and Node.js:

```sh
pkg install git nodejs-lts
```

4. Clone the repository:

```sh
git clone https://github.com/Jerin14-create/MyWork.git
cd MyWork
```

5. Install dependencies:

```sh
npm install
```

6. Create `.env.local`:

```sh
nano .env.local
```

Enter:

```text
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

Save with `Ctrl+O`, press Enter, then exit with `Ctrl+X`.

7. Start Vite with network access:

```sh
npm run dev -- --host 0.0.0.0
```

8. Open the tablet browser at:

```text
http://127.0.0.1:5173
```

If another tablet or computer needs to open the app, use the tablet's local IP address instead:

```text
http://TABLET-IP-ADDRESS:5173
```

Keep Termux and the app server running while using the local version.

## 7. Updating the installed app

### Hosted version

Push changes to the GitHub repository. Vercel or Netlify will rebuild and update the hosted app automatically.

### Termux version

```sh
cd MyWork
git pull
npm install
npm run build
npm run dev -- --host 0.0.0.0
```

## 8. Troubleshooting

### The app opens in demo mode

Add both `VITE_SUPABASE_*` environment values to hosting settings or `.env.local`, then rebuild or restart Vite.

### Administrator sign-in fails

- Verify that the user exists in Supabase Authentication.
- Verify the email is promoted in the `profiles` table with role `admin`.
- Verify that both Supabase migrations ran successfully.

### Database permission errors

Apply the latest migration and confirm that the administrator account has a matching `profiles` record.

### Termux cannot reach the app

- Confirm Termux is allowed to use local network access.
- Confirm the phone/tablet is on the same Wi-Fi network.
- Restart Vite with `--host 0.0.0.0`.

## 9. Important security rules

- Never put the Supabase service-role key in `.env.local` or hosting environment variables used by the browser.
- Use only the Supabase anon/public key in the frontend.
- Keep Supabase administrator accounts limited to trusted users.
