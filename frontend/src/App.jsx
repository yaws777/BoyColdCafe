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
