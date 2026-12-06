'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Toast } from 'primereact/toast'
import { Button } from 'primereact/button'
import { ProgressSpinner } from 'primereact/progressspinner'
import { addLocale, locale } from 'primereact/api'
import { createClient } from '@/lib/supabase/client'
import { ROLES } from '@/lib/llegate/catalogos'
import { mensajeError } from '@/lib/llegate/util'
import { Contexto } from './contexto'

addLocale('es', {
  firstDayOfWeek: 1,
  dayNames: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  dayNamesShort: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
  dayNamesMin: ['D', 'L', 'M', 'X', 'J', 'V', 'S'],
  monthNames: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  monthNamesShort: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  today: 'Hoy', clear: 'Limpiar', accept: 'Sí', reject: 'No',
  emptyMessage: 'Sin resultados', emptyFilterMessage: 'Sin resultados',
})
locale('es')

export default function LayoutApp({ children }) {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const ruta = usePathname()
  const toast = useRef(null)
  const [perfil, setPerfil] = useState(null)
  const [sedes, setSedes] = useState([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return router.replace('/login')
      const [{ data: p }, { data: s }] = await Promise.all([
        supabase.from('usuarios').select('*').eq('id', user.id).maybeSingle(),
        supabase.from('sedes').select('*').order('id'),
      ])
      setPerfil(p)
      setSedes(s ?? [])
      setCargando(false)
    })()
  }, [supabase, router])

  async function salir() {
    await supabase.auth.signOut()
    router.replace('/login')
  }

  const valor = useMemo(() => {
    const ok = (texto) => toast.current?.show({ severity: 'success', summary: texto, life: 3000 })
    const error = (e) => toast.current?.show({ severity: 'error', summary: 'No se pudo', detail: mensajeError(e), life: 6000 })
    const nombreSede = (id) => sedes.find((s) => s.id === id)?.nombre ?? '—'
    const esSuper = perfil?.rol === 'superadmin'
    const esAdmin = perfil?.rol === 'admin_sede' || esSuper
    return { supabase, perfil, sedes, nombreSede, esSuper, esAdmin, ok, error }
  }, [supabase, perfil, sedes])

  if (cargando) {
    return <div style={{ display: 'grid', placeItems: 'center', height: '100vh' }}><ProgressSpinner /></div>
  }

  const pendiente = !perfil || !perfil.activo || (!perfil.sede_id && perfil.rol !== 'superadmin')
  const menu = [
    { href: '/inicio', texto: 'Inicio' },
    { href: '/beneficiarios', texto: 'Beneficiarios' },
    ...(valor.esAdmin ? [{ href: '/remisiones', texto: 'Remisiones' }, { href: '/admin', texto: 'Administración' }] : []),
  ]

  return (
    <Contexto.Provider value={valor}>
      <Toast ref={toast} position="top-center" />
      <header className="barra">
        <Link href="/inicio" className="marca"><i className="pi pi-home" /> Centro Llégate</Link>
        <nav>
          {!pendiente && menu.map((m) => (
            <Link key={m.href} href={m.href} className={ruta.startsWith(m.href) ? 'activo' : ''}>{m.texto}</Link>
          ))}
        </nav>
        <div className="quien">
          {perfil?.nombre}<br />
          {ROLES[perfil?.rol]} · {perfil?.rol === 'superadmin' ? 'Todas las sedes' : valor.nombreSede(perfil?.sede_id)}
        </div>
        <Button icon="pi pi-sign-out" rounded text severity="secondary" aria-label="Cerrar sesión" title="Cerrar sesión"
          onClick={salir} style={{ color: '#fefae0' }} />
      </header>
      <main className="contenido">
        {pendiente ? (
          <div className="tarjeta pila" style={{ maxWidth: 560, margin: '2rem auto', textAlign: 'center' }}>
            <i className="pi pi-clock" style={{ fontSize: '2.5rem', color: 'var(--copper)' }} />
            <h2>Tu cuenta está en espera</h2>
            <p>El administrador de tu sede debe asignarte antes de que puedas registrar atenciones.
              Avísale que ya creaste tu cuenta con el correo <b>{perfil?.correo}</b>.</p>
          </div>
        ) : children}
      </main>
    </Contexto.Provider>
  )
}
