# BoyColdCafe development setup

Stack: React + Vite, Tailwind CSS v4, Supabase.

```
BoyColdCafe/
  frontend/   React app (Vite + Tailwind)
  backend/    Supabase CLI project (database migrations)
  mobile/     Expo app (React Native)
```

## 1. Requirements

- Node.js 22.12 or newer (`node -v`)
- Git (`git --version`)
- A [Supabase](https://supabase.com) account
- Docker Desktop, only if you want to run Supabase locally (step 6)

Run all commands in PowerShell. Each section starts from the repository root.

## 2. Create the React app

```powershell
npm create vite@latest frontend -- --template react
```

Answer any prompts. Then install the packages:

```powershell
cd frontend
```

```powershell
npm install
```

```powershell
npm install tailwindcss @tailwindcss/vite @supabase/supabase-js
```

## 3. Set up Tailwind CSS

Edit `frontend/vite.config.js`:

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
```

If the generated file already has other plugins or options, keep them and only add the `tailwindcss` import and `tailwindcss()`.

Replace everything in `frontend/src/index.css` with:

```css
@import "tailwindcss";
```

Tailwind v4 needs no `tailwind.config.js` and no PostCSS config.

## 4. Create the Supabase project

1. Open the [Supabase dashboard](https://supabase.com/dashboard) and click **New project**.
2. Name it, set a database password, and pick the region closest to your users. Save the password in a password manager.
3. Copy the **Project URL** and the **publishable key** from the project's **Connect** dialog.

Create `frontend/.env.local`:

```
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

> **Warning:** Never put a secret key or `service_role` key in the frontend. Every `VITE_` variable is visible to anyone who opens the site. The Vite template's `.gitignore` already excludes `.env.local`.

Create `frontend/src/lib/supabaseClient.js`:

```js
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
)
```

## 5. Set up database migrations

Migrations keep your database schema in Git. From the repository root:

```powershell
cd backend
```

```powershell
npm init -y
```

```powershell
npm install supabase --save-dev
```

```powershell
npx supabase init
```

```powershell
npx supabase login
```

Your project ref is the ID in the dashboard URL (`/project/<ref>`).

```powershell
npx supabase link --project-ref your-project-ref
```

Create `backend/.gitignore`:

```
node_modules
.env*
```

Create a first migration:

```powershell
npx supabase migration new create_menu_items
```

Put this in the new file under `backend/supabase/migrations/`:

```sql
create table public.menu_items (
  id bigint primary key generated always as identity,
  name text not null,
  price numeric(10, 2) not null check (price >= 0)
);

alter table public.menu_items enable row level security;

grant select on public.menu_items to anon, authenticated;

create policy "anyone can read menu items"
  on public.menu_items for select
  to anon, authenticated
  using (true);

insert into public.menu_items (name, price) values ('Iced Latte', 120);
```

Apply it to your hosted project:

```powershell
npx supabase db push
```

> **Warning:** Enable row level security on every table. Without it, anyone with the publishable key may be able to read or change the data.

## 6. Optional: run Supabase locally

Install Docker Desktop and start it. Then, in `backend`:

```powershell
npx supabase start
```

The command prints a local URL and key. Use them in `frontend/.env.local` while developing locally. Local Studio runs at http://localhost:54323. Stop it with `npx supabase stop`.

## 7. Verify the setup

Replace `frontend/src/App.jsx` with:

```jsx
import { useEffect, useState } from 'react'
import { supabase } from './lib/supabaseClient'

export default function App() {
  const [items, setItems] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    supabase
      .from('menu_items')
      .select()
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setItems(data)
      })
  }, [])

  return (
    <main className="mx-auto max-w-md p-8">
      <h1 className="text-3xl font-bold">BoyColdCafe</h1>
      {error && <p className="mt-4 text-red-600">{error}</p>}
      <ul className="mt-4 space-y-2">
        {items.map((item) => (
          <li key={item.id} className="flex justify-between rounded border p-3">
            <span>{item.name}</span>
            <span>₱{item.price}</span>
          </li>
        ))}
      </ul>
    </main>
  )
}
```

In `frontend`:

```powershell
npm run dev
```

Open http://localhost:5173. A styled heading and "Iced Latte" mean React, Tailwind, and Supabase all work. Restart `npm run dev` after any change to `.env.local`.

## 8. First commit

From the repository root:

```powershell
git add .
```

```powershell
git status
```

Check that no `.env` file and no `node_modules` folder is listed. Then:

```powershell
git commit -m "Set up React, Tailwind, and Supabase"
```

```powershell
git push -u origin main
```

## 9. Mobile app (Expo)

The mobile app lives in `mobile/` and uses the same Supabase project. From the repository root:

```powershell
npx create-expo-app@latest mobile --template blank
```

```powershell
cd mobile
```

```powershell
npx expo install @supabase/supabase-js react-native-url-polyfill @react-native-async-storage/async-storage
```

Create `mobile/.env.local` (ignored by Git):

```
EXPO_PUBLIC_SUPABASE_URL=your-project-url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

> **Warning:** Every `EXPO_PUBLIC_` variable is readable inside the app. Never put a secret key or `service_role` key there.

The Supabase client is in `mobile/lib/supabase.js`, and `mobile/App.js` lists the menu items.

After a fresh clone, run `npm install` and create `.env.local` first. To run the app, see step 10.

Tailwind classes do not work in React Native without an extra library such as NativeWind, so this screen uses `StyleSheet`.

## 10. Offline first with PowerSync

Both apps read and write a SQLite database on the device. PowerSync downloads changes from Supabase and uploads local changes when the device is online. This step replaces the direct Supabase queries from steps 7 and 9.

### 10.1 Packages (already installed in this repository)

In `frontend`:

```powershell
npm install @powersync/web @powersync/react
```

```powershell
npm install -D vite-plugin-pwa
```

In `mobile`:

```powershell
npx expo install @powersync/react-native @powersync/react @op-engineering/op-sqlite@^18 @react-native-async-storage/async-storage expo-dev-client
```

### 10.2 Database

The migration `*_powersync_publication.sql` creates the `powersync` publication. Apply it with `npx supabase db push` in `backend`.

In the Supabase **SQL Editor**, create the replication user. Replace the password with a strong one, and do not save this statement in Git.

```sql
create role powersync_role with replication bypassrls login password 'REPLACE_WITH_STRONG_PASSWORD';
grant select on public.menu_items to powersync_role;
```

### 10.3 Anonymous sign-ins

In the Supabase dashboard, open **Authentication**, then the sign-in settings, and enable **Anonymous sign-ins**. The apps use this to get a token without a login screen.

> **Warning:** Anonymous users have the `authenticated` role. Any policy for `authenticated` also applies to them. Consider enabling CAPTCHA protection before going live.

### 10.4 PowerSync instance

1. Create an account and an instance in the [PowerSync dashboard](https://dashboard.powersync.com).
2. **Database Connection**: paste the Supabase **Direct connection** string, set the username to `powersync_role`, enter its password, then test and save.
3. **Client Auth**: select **Use Supabase Auth**, then save and deploy.
4. **Sync Streams**: paste `backend/powersync/sync-config.yaml`, then validate and deploy.
5. Copy the instance URL.

Add the URL to both environment files, then restart both dev servers:

```
# frontend/.env.local
VITE_POWERSYNC_URL=your-instance-url

# mobile/.env.local
EXPO_PUBLIC_POWERSYNC_URL=your-instance-url
```

### 10.5 Run the mobile app

**Expo Go** works for trying the screens. In `mobile`, run:

```powershell
npx expo start --go
```

In Expo Go the app reads Supabase directly and needs a connection; there is no offline database. Expo Go must support the project's Expo SDK (58), and on iOS you must sign in to the same Expo account in Expo Go and with `npx expo login`.

For real offline storage, PowerSync needs native code, so build a development app. For Android on Windows, install Android Studio, then connect a phone with USB debugging or start an emulator. In `mobile`:

```powershell
npx expo run:android
```

Later runs only need `npx expo start`.

#### iPhone (from Windows)

Windows cannot build iOS apps, so EAS builds it in the cloud. You need an [Expo account](https://expo.dev/signup), a paid [Apple Developer Program](https://developer.apple.com/programs/) membership, and the iPhone. The build profile is in `mobile/eas.json`, and the bundle identifier `com.boycoldcafe.app` is in `mobile/app.json`.

Run these in `mobile`, one at a time, and answer the prompts:

```powershell
npx eas-cli@latest login
```

```powershell
npx eas-cli@latest init
```

Register the iPhone (open the link it shows on the phone and install the profile):

```powershell
npx eas-cli@latest device:create
```

```powershell
npx eas-cli@latest build --profile development --platform ios
```

When the build finishes, open its link or QR code on the iPhone and install it. On the iPhone, turn on **Settings > Privacy & Security > Developer Mode**. Then start the dev server and open the BoyColdCafe app:

```powershell
npx expo start
```

Rebuild only after adding or updating a native package, or changing `app.json`.

### 10.6 Test offline

- Web: run `npm run build`, then `npm run preview` in `frontend`. Load the page, go offline, and reload. The dev server does not cache the app for offline use.
- Add a row in Supabase while the device is offline. It appears after reconnecting.

### 10.7 Adding tables

For each new table: enable row level security and add policies, add it to the publication (`alter publication powersync add table ...`), grant `select` to `powersync_role`, then add it to the sync config and to the schema in both `lib/powersync.js` files.

Tables that devices write to need a `uuid` primary key. `menu_items` uses a numeric ID and has no write policy, so treat it as read-only on devices.

## 11. Automatic commit messages

The hook in `.githooks/prepare-commit-msg` writes a message from the staged files. Enable it once after each clone, from the repository root:

```powershell
git config core.hooksPath .githooks
```

Then commit without writing a message:

```powershell
git commit --no-edit
```

Plain `git commit` opens the editor with the message filled in, so you can change it. `git commit -m "..."` keeps your own message. The hook runs locally and sends nothing anywhere.

## References

- [PowerSync with Supabase](https://docs.powersync.com/integrations/supabase/guide)
- [Expo: create a project](https://docs.expo.dev/more/create-expo/)
- [Supabase Expo quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/expo-react-native)
- [Vite guide](https://vite.dev/guide/)
- [Tailwind CSS with Vite](https://tailwindcss.com/docs/installation/using-vite)
- [Supabase React quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/reactjs)
- [Supabase local development](https://supabase.com/docs/guides/local-development)
