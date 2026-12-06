import { useEffect, useState } from 'react'
import { supabase, faltantes } from './supabaseClient'

export default function App() {
  const [notas, setNotas] = useState([])
  const [texto, setTexto] = useState('')
  const [error, setError] = useState(null)

  async function cargar() {
    const { data, error } = await supabase.from('notas').select('*').order('id')
    if (error) setError(error.message)
    else setNotas(data)
  }

  async function agregar(e) {
    e.preventDefault()
    if (!texto.trim()) return
    const { error } = await supabase.from('notas').insert({ texto })
    if (error) setError(error.message)
    else { setTexto(''); cargar() }
  }

  useEffect(() => { if (supabase) cargar() }, [])

  if (!supabase) {
    return (
      <main style={{ maxWidth: 480, margin: '40px auto', fontFamily: 'sans-serif' }}>
        <h1>Falta configuración</h1>
        <p>Variables no encontradas en Vercel: <b>{faltantes.join(', ')}</b></p>
        <p>Agrégalas en Settings → Environment Variables y haz Redeploy.</p>
      </main>
    )
  }

  return (
    <main style={{ maxWidth: 480, margin: '40px auto', fontFamily: 'sans-serif' }}>
      <h1 style={{ fontSize: 32, lineHeight: 1.2 }}>Prueba React + Supabase</h1>
      <form onSubmit={agregar}>
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Nueva nota" />
        <button>Agregar</button>
      </form>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <ul>{notas.map((n) => <li key={n.id}>{n.texto}</li>)}</ul>
    </main>
  )
}
