import { useEffect, useState } from 'react'
import data from './data.json'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import Intake from './components/Intake'

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [dark, setDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false)
  const [queue, setQueue] = useState(data.queue)

  useEffect(() => { document.documentElement.classList.toggle('dark', dark) }, [dark])

  const addToQueue = (p) => { setQueue((q) => [p, ...q]); }

  return (
    <div className="flex h-full flex-col md:flex-row">
      <Sidebar page={page} setPage={setPage} dark={dark} setDark={setDark} />
      <main className="min-w-0 flex-1 overflow-y-auto">
        {page === 'dashboard' ? <Dashboard queue={queue} /> : <Intake addToQueue={addToQueue} examples={data.queue} />}
      </main>
    </div>
  )
}
