# BoyColdCafe development setup

Stack: React + Vite, Tailwind CSS v4, Supabase.

```
BoyColdCafe/
  frontend/   React app (Vite + Tailwind)
  backend/    Supabase CLI project (database migrations)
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

## References

- [Vite guide](https://vite.dev/guide/)
- [Tailwind CSS with Vite](https://tailwindcss.com/docs/installation/using-vite)
- [Supabase React quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/reactjs)
- [Supabase local development](https://supabase.com/docs/guides/local-development)
