'use client'
import { useCallback, useEffect, useState } from 'react'
import { TabView, TabPanel } from 'primereact/tabview'
import { DataTable } from 'primereact/datatable'
import { Column } from 'primereact/column'
import { Button } from 'primereact/button'
import { Dialog } from 'primereact/dialog'
import { InputText } from 'primereact/inputtext'
import { Dropdown } from 'primereact/dropdown'
import { InputSwitch } from 'primereact/inputswitch'
import { Tag } from 'primereact/tag'
import { useApp } from '../contexto'
import { COMPONENTES, ROLES, nombreComponente } from '@/lib/llegate/catalogos'

const siNo = (v) => <Tag value={v ? 'Sí' : 'No'} severity={v ? 'success' : 'secondary'} />

// Tabla editable genérica: lista + diálogo de edición
function Tabla({ titulo, tabla, select, orden, columnas, campos, nuevo, puedeEditar, filtrar }) {
  const { supabase, ok, error } = useApp()
  const [filas, setFilas] = useState([])
  const [edit, setEdit] = useState(null)

  const cargar = useCallback(async () => {
    const { data } = await supabase.from(tabla).select(select ?? '*').order(orden ?? 'id')
    setFilas(data ?? [])
  }, [supabase, tabla, select, orden])
  useEffect(() => { cargar() }, [cargar])

  const abrir = (f) => {
    const x = { ...f }
    campos.forEach((c) => { if (c.cero && x[c.k] == null) x[c.k] = 0 })
    return x
  }

  async function guardar() {
    const { id, ...datos } = edit
    // En los desplegables, 0 representa "vacío" (ej. actividad para todas las sedes)
    const permitidos = Object.fromEntries(campos.map((c) => [c.k, datos[c.k] === 0 && c.cero ? null : datos[c.k] ?? null]))
    const { error: err } = id
      ? await supabase.from(tabla).update(permitidos).eq('id', id)
      : await supabase.from(tabla).insert(permitidos)
    if (err) return error(err)
    ok('Guardado')
    setEdit(null)
    cargar()
  }

  return (
    <div className="pila">
      {nuevo && <div><Button label={`Agregar ${titulo}`} icon="pi pi-plus" onClick={() => setEdit(abrir(nuevo()))} /></div>}
      <DataTable value={filtrar ? filas.filter(filtrar) : filas} paginator rows={15} stripedRows emptyMessage="Sin registros">
        {columnas.map((c) => <Column key={c.h} header={c.h} body={c.b} />)}
        <Column body={(f) => (!puedeEditar || puedeEditar(f)) && (
          <Button icon="pi pi-pencil" text aria-label="Editar" onClick={() => setEdit(abrir(f))} />
        )} style={{ width: 60 }} />
      </DataTable>
      <Dialog visible={!!edit} onHide={() => setEdit(null)} header={edit?.id ? 'Editar' : `Agregar ${titulo}`}
        style={{ width: 'min(480px, 95vw)' }} footer={<Button label="Guardar" icon="pi pi-check" onClick={guardar} />}>
        {edit && campos.map((c) => (
          <div key={c.k} className="campo">
            <label>{c.l}</label>
            {c.opciones ? (
              <Dropdown value={edit[c.k]} options={c.opciones} onChange={(e) => setEdit({ ...edit, [c.k]: e.value })} placeholder="Seleccione" />
            ) : c.si ? (
              <InputSwitch checked={!!edit[c.k]} onChange={(e) => setEdit({ ...edit, [c.k]: e.value })} />
            ) : (
              <InputText value={edit[c.k] ?? ''} onChange={(e) => setEdit({ ...edit, [c.k]: e.target.value })} disabled={c.soloLeer} />
            )}
          </div>
        ))}
      </Dialog>
    </div>
  )
}

export default function Admin() {
  const { supabase, perfil, sedes, esAdmin, esSuper, nombreSede } = useApp()
  const [bitacora, setBitacora] = useState([])
  const miSede = perfil.sede_id
  const opSedes = sedes.filter((s) => esSuper || s.id === miSede).map((s) => ({ value: s.id, label: s.nombre }))

  useEffect(() => {
    if (esSuper) supabase.from('bitacora').select('*').order('id', { ascending: false }).limit(300).then(({ data }) => setBitacora(data ?? []))
  }, [supabase, esSuper])

  if (!esAdmin) return <p>Solo para administradores.</p>

  return (
    <div className="pila">
      <h1>Administración {esSuper ? '· todas las sedes' : `· ${nombreSede(miSede)}`}</h1>
      <TabView>
        <TabPanel header="Usuarios del sistema" leftIcon="pi pi-user mr-2">
          <p className="suave">Las personas crean su cuenta en la pantalla de inicio de sesión. Aquí les asignas la sede{esSuper && ' y el rol'}. Las que aparecen “sin sede” están en espera.</p>
          <Tabla titulo="usuario" tabla="usuarios" orden="nombre"
            columnas={[
              { h: 'Nombre', b: (u) => u.nombre }, { h: 'Correo', b: (u) => u.correo },
              { h: 'Rol', b: (u) => ROLES[u.rol] },
              { h: 'Sede', b: (u) => (u.sede_id ? nombreSede(u.sede_id) : <Tag value="Sin sede" severity="warning" />) },
              { h: 'Activo', b: (u) => siNo(u.activo) },
            ]}
            campos={[
              { k: 'nombre', l: 'Nombre' },
              { k: 'sede_id', l: 'Sede', opciones: opSedes },
              ...(esSuper ? [{ k: 'rol', l: 'Rol', opciones: Object.entries(ROLES).map(([value, label]) => ({ value, label })) }] : []),
              { k: 'activo', l: 'Activo', si: true },
            ]}
            puedeEditar={(u) => esSuper || u.id !== perfil.id} />
        </TabPanel>

        <TabPanel header="Talento humano" leftIcon="pi pi-id-card mr-2">
          <p className="suave">Profesionales de la sede. Son los responsables de los compromisos del plan de intervención.</p>
          <Tabla titulo="profesional" tabla="talento_humano" orden="nombre"
            filtrar={esSuper ? null : (t) => t.sede_id === miSede}
            nuevo={() => ({ sede_id: esSuper ? null : miSede, activo: true })}
            columnas={[
              { h: 'Nombre', b: (t) => t.nombre }, { h: 'Profesión', b: (t) => t.profesion },
              { h: 'Sede', b: (t) => nombreSede(t.sede_id) }, { h: 'Correo', b: (t) => t.correo }, { h: 'Activo', b: (t) => siNo(t.activo) },
            ]}
            campos={[
              { k: 'nombre', l: 'Nombre completo' }, { k: 'profesion', l: 'Profesión o cargo' },
              { k: 'documento', l: 'Documento' }, { k: 'correo', l: 'Correo' },
              { k: 'sede_id', l: 'Sede', opciones: opSedes }, { k: 'activo', l: 'Activo', si: true },
            ]} />
        </TabPanel>

        <TabPanel header="Actividades y servicios" leftIcon="pi pi-th-large mr-2">
          <p className="suave">Catálogo que aparece al registrar actividades. Las marcadas “Todas las sedes” solo las edita el superadministrador.</p>
          <Tabla titulo="actividad o servicio" tabla="actividades" orden="nombre"
            nuevo={() => ({ sede_id: esSuper ? null : miSede, tipo: 'actividad', componente: 'autonomia', dirigido_a: 'ambos', activa: true })}
            puedeEditar={(a) => esSuper || a.sede_id === miSede}
            columnas={[
              { h: 'Nombre', b: (a) => a.nombre }, { h: 'Tipo', b: (a) => a.tipo },
              { h: 'Componente', b: (a) => nombreComponente(a.componente) },
              { h: 'Dirigido a', b: (a) => ({ pcd: 'PcD', cuidador: 'Cuidador', ambos: 'Ambos' })[a.dirigido_a] },
              { h: 'Sede', b: (a) => (a.sede_id ? nombreSede(a.sede_id) : 'Todas las sedes') },
              { h: 'Activa', b: (a) => siNo(a.activa) },
            ]}
            campos={[
              { k: 'nombre', l: 'Nombre' },
              { k: 'tipo', l: 'Tipo', opciones: [{ value: 'actividad', label: 'Actividad' }, { value: 'servicio', label: 'Servicio' }] },
              { k: 'componente', l: 'Componente', opciones: COMPONENTES.map(({ value, label }) => ({ value, label })) },
              { k: 'dirigido_a', l: 'Dirigido a', opciones: [
                { value: 'ambos', label: 'Ambos' }, { value: 'pcd', label: 'Persona con discapacidad' }, { value: 'cuidador', label: 'Cuidador' }] },
              { k: 'sede_id', l: 'Sede', cero: true, opciones: esSuper ? [{ value: 0, label: 'Todas las sedes' }, ...opSedes] : opSedes },
              { k: 'activa', l: 'Activa', si: true },
            ]} />
        </TabPanel>

        {esSuper && (
          <TabPanel header="Bitácora" leftIcon="pi pi-history mr-2">
            <p className="suave">Últimos 300 cambios en el sistema (auditoría).</p>
            <DataTable value={bitacora} paginator rows={20} stripedRows size="small">
              <Column header="Fecha" body={(r) => new Date(r.creado).toLocaleString('es-CO')} />
              <Column field="tabla" header="Tabla" />
              <Column field="accion" header="Acción" />
              <Column field="registro" header="Registro" />
              <Column header="Usuario" body={(r) => r.usuario?.slice(0, 8) ?? 'sistema'} />
            </DataTable>
          </TabPanel>
        )}
      </TabView>
    </div>
  )
}
