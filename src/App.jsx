import { useEffect, useState } from 'react'
import { supabase, faltantes } from './supabaseClient'
import Login from './Login'

const caja = { maxWidth: 480, margin: '40px auto', fontFamily: 'sans-serif' }

function Notas({ session }) {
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

  useEffect(() => { cargar() }, [])

  return (
    <>
      <p>
        Conectado como <b>{session.user.email}</b>{' '}
        <button onClick={() => supabase.auth.signOut()}>Cerrar sesión</button>
      </p>
      <form onSubmit={agregar}>
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Nueva nota" />
        <button>Agregar</button>
      </form>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <ul>{notas.map((n) => <li key={n.id}>{n.texto}</li>)}</ul>
    </>
  )
}

export default function App() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!supabase) {
    return (
      <main style={caja}>
        <h1>Falta configuración</h1>
        <p>Variables no encontradas: <b>{faltantes.join(', ')}</b></p>
      </main>
    )
  }

  return (
    <main style={caja}>
      <h1 style={{ fontSize: 32, lineHeight: 1.2 }}>Prueba React + Supabase</h1>
      {session === undefined ? <p>Cargando…</p> : session ? <Notas key={session.user.id} session={session} /> : <Login />}
    </main>
  )
}
