'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { DataTable } from 'primereact/datatable'
import { Column } from 'primereact/column'
import { InputText } from 'primereact/inputtext'
import { IconField } from 'primereact/iconfield'
import { InputIcon } from 'primereact/inputicon'
import { SelectButton } from 'primereact/selectbutton'
import { Tag } from 'primereact/tag'
import { Button } from 'primereact/button'
import { useApp } from '../contexto'
import { ESTADOS, nombreTipo } from '@/lib/llegate/catalogos'

export default function Beneficiarios() {
  const { supabase, perfil, esAdmin, esSuper, nombreSede } = useApp()
  const router = useRouter()
  const [filas, setFilas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [buscar, setBuscar] = useState('')
  const [alcance, setAlcance] = useState('sede')
  const [estado, setEstado] = useState('activo')

  useEffect(() => {
    ;(async () => {
      setCargando(true)
      let q = supabase.from('beneficiarios')
        .select('id, tipo, documento, nombres, apellidos, sede_id, estado').order('apellidos').limit(1000)
      if (estado !== 'todos') q = q.eq('estado', estado)
      if (alcance === 'sede' && !esSuper) q = q.eq('sede_id', perfil.sede_id)
      const { data } = await q
      setFilas(data ?? [])
      setCargando(false)
    })()
  }, [supabase, perfil, esSuper, alcance, estado])

  const propios = (b) => esSuper || b.sede_id === perfil.sede_id

  return (
    <div className="pila">
      <div className="fila entre">
        <h1>Beneficiarios</h1>
        <Link href="/beneficiarios/nuevo"><Button label="Registrar persona" icon="pi pi-user-plus" /></Link>
      </div>

      <div className="fila">
        <IconField iconPosition="left" style={{ flex: 1, minWidth: 240 }}>
          <InputIcon className="pi pi-search" />
          <InputText value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Nombre o documento" className="w-full" />
        </IconField>
        <SelectButton value={estado} onChange={(e) => e.value && setEstado(e.value)} options={[
          { label: 'Activos', value: 'activo' }, { label: 'En tránsito', value: 'transito' },
          { label: 'Inactivos', value: 'inactivo' }, { label: 'Todos', value: 'todos' }]} />
        {esAdmin && !esSuper && (
          <SelectButton value={alcance} onChange={(e) => e.value && setAlcance(e.value)} options={[
            { label: 'Mi sede', value: 'sede' }, { label: 'Todas las sedes', value: 'todas' }]} />
        )}
      </div>
      {alcance === 'todas' && (
        <p className="suave">En otras sedes solo ves la vinculación (sede y estado), no el detalle de la atención.</p>
      )}

      <DataTable value={filas} loading={cargando} globalFilter={buscar} globalFilterFields={['documento', 'nombres', 'apellidos']}
        paginator rows={15} stripedRows emptyMessage="No hay beneficiarios" selectionMode="single" dataKey="id"
        onRowClick={(e) => propios(e.data) && router.push(`/beneficiarios/${e.data.id}`)}
        rowClassName={(b) => (propios(b) ? 'cursor-pointer' : '')}>
        <Column field="documento" header="Documento" />
        <Column header="Nombre" body={(b) => `${b.nombres} ${b.apellidos}`} sortable sortField="apellidos" />
        <Column header="Tipo" body={(b) => nombreTipo(b.tipo)} />
        <Column header="Sede" body={(b) => nombreSede(b.sede_id)} />
        <Column header="Estado" body={(b) => <Tag value={ESTADOS[b.estado].label} severity={ESTADOS[b.estado].severity} />} />
        <Column body={(b) => propios(b) && <i className="pi pi-angle-right" />} style={{ width: 40 }} />
      </DataTable>
    </div>
  )
}
