'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { InputText } from 'primereact/inputtext'
import { Password } from 'primereact/password'
import { Button } from 'primereact/button'
import { Message } from 'primereact/message'
import { createClient } from '@/lib/supabase/client'

export default function Login() {
  const router = useRouter()
  const [modo, setModo] = useState('entrar')
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [mensaje, setMensaje] = useState(null)
  const [cargando, setCargando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setCargando(true)
    setMensaje(null)
    const supabase = createClient()
    const { error } =
      modo === 'entrar'
        ? await supabase.auth.signInWithPassword({ email, password: clave })
        : await supabase.auth.signUp({
            email,
            password: clave,
            options: { data: { nombre }, emailRedirectTo: `${window.location.origin}/auth/callback` },
          })
    setCargando(false)
    if (error) {
      const texto = error.message === 'Invalid login credentials' ? 'Correo o contraseña incorrectos.' : error.message
      return setMensaje({ tipo: 'error', texto })
    }
    if (modo === 'registro') {
      return setMensaje({ tipo: 'success', texto: 'Revisa tu correo y confirma la cuenta. Luego el administrador de tu sede te asigna.' })
    }
    router.push('/inicio')
    router.refresh()
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 16, background: 'var(--forest)' }}>
      <form onSubmit={enviar} className="tarjeta pila" style={{ width: 'min(400px, 100%)' }}>
        <div style={{ textAlign: 'center' }}>
          <i className="pi pi-home" style={{ fontSize: '2rem', color: 'var(--olive)' }} />
          <h1>Centro Llégate</h1>
          <span className="suave">{modo === 'entrar' ? 'Inicia sesión para continuar' : 'Crea tu cuenta de profesional'}</span>
        </div>
        {modo === 'registro' && (
          <div className="campo"><label htmlFor="nombre">Nombre completo</label>
            <InputText id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required /></div>
        )}
        <div className="campo"><label htmlFor="correo">Correo</label>
          <InputText id="correo" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div className="campo"><label htmlFor="clave">Contraseña</label>
          <Password inputId="clave" value={clave} onChange={(e) => setClave(e.target.value)} required minLength={6}
            feedback={modo === 'registro'} toggleMask inputClassName="w-full" className="w-full"
            promptLabel="Mínimo 6 caracteres" weakLabel="Débil" mediumLabel="Media" strongLabel="Fuerte" /></div>
        <Button label={modo === 'entrar' ? 'Entrar' : 'Crear cuenta'} icon="pi pi-sign-in" loading={cargando} />
        <Button type="button" link label={modo === 'entrar' ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión'}
          onClick={() => { setModo(modo === 'entrar' ? 'registro' : 'entrar'); setMensaje(null) }} />
        {mensaje && <Message severity={mensaje.tipo} text={mensaje.texto} />}
      </form>
    </div>
  )
}
