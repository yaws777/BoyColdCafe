import { useQuery, useStatus } from '@powersync/react'
import { isSyncConfigured } from './lib/powersync'

export default function App() {
  // Reads the local database, so it works without a connection.
  const { data: items, error } = useQuery('SELECT * FROM menu_items ORDER BY name')
  const status = useStatus()

  let syncLabel = status.connected ? 'Online' : 'Offline'
  if (!isSyncConfigured) syncLabel = 'Sync not configured'

  return (
    <main className="mx-auto max-w-md p-8">
      <h1 className="text-3xl font-bold">BoyColdCafe</h1>
      <p className="mt-1 text-sm text-gray-500">{syncLabel}</p>
      {error && <p className="mt-4 text-red-600">{error.message}</p>}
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
