import { useState } from 'react'
import { supabase } from './supabaseClient'

export default function Login() {
  const [modo, setModo] = useState('entrar') // 'entrar' | 'registro'
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [mensaje, setMensaje] = useState(null)
  const [cargando, setCargando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setCargando(true)
    setMensaje(null)
    const { error } =
      modo === 'entrar'
        ? await supabase.auth.signInWithPassword({ email, password: clave })
        : await supabase.auth.signUp({
            email,
            password: clave,
            options: { emailRedirectTo: window.location.origin },
          })
    setCargando(false)
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    else if (modo === 'registro')
      setMensaje({ tipo: 'ok', texto: 'Revisa tu correo y confirma la cuenta. Luego inicia sesión.' })
  }

  return (
    <form onSubmit={enviar} style={{ display: 'grid', gap: 8 }}>
      <h2>{modo === 'entrar' ? 'Iniciar sesión' : 'Crear cuenta'}</h2>
      <input type="email" required placeholder="Correo" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="password" required minLength={6} placeholder="Contraseña (mín. 6)" value={clave} onChange={(e) => setClave(e.target.value)} />
      <button disabled={cargando}>{cargando ? 'Enviando…' : modo === 'entrar' ? 'Entrar' : 'Registrarme'}</button>
      <button type="button" onClick={() => { setModo(modo === 'entrar' ? 'registro' : 'entrar'); setMensaje(null) }}>
        {modo === 'entrar' ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión'}
      </button>
      {mensaje && <p style={{ color: mensaje.tipo === 'error' ? 'red' : 'limegreen' }}>{mensaje.texto}</p>}
    </form>
  )
}
