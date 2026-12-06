import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { agregarNota, editarNota, borrarNota, cerrarSesion } from './actions'

// Server Component: los datos se leen en el servidor antes de enviar la página
export default async function Notas() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: notas, error } = await supabase.from('notas').select('id, texto').order('id')

  return (
    <>
      <form action={cerrarSesion} className="fila">
        <span>Conectado como <b>{user.email}</b></span>
        <button>Cerrar sesión</button>
      </form>

      <form action={agregarNota} className="fila" style={{ margin: '16px 0' }}>
        <input name="texto" placeholder="Nueva nota" required />
        <button>Agregar</button>
      </form>

      {error && <p className="error">{error.message}</p>}

      <ul style={{ paddingLeft: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
        {notas?.map((n) => (
          <li key={n.id} className="fila">
            <form action={editarNota} className="fila" style={{ flex: 1 }}>
              <input type="hidden" name="id" value={n.id} />
              <input name="texto" defaultValue={n.texto} style={{ flex: 1 }} />
              <button>Guardar</button>
            </form>
            <form action={borrarNota}>
              <input type="hidden" name="id" value={n.id} />
              <button>Borrar</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  )
}
