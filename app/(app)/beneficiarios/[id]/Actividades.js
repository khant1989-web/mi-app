'use client'
import { useCallback, useEffect, useState } from 'react'
import { DataTable } from 'primereact/datatable'
import { Column } from 'primereact/column'
import { SelectButton } from 'primereact/selectbutton'
import { Dropdown } from 'primereact/dropdown'
import { Calendar } from 'primereact/calendar'
import { InputTextarea } from 'primereact/inputtextarea'
import { Button } from 'primereact/button'
import { Dialog } from 'primereact/dialog'
import { Tag } from 'primereact/tag'
import { useApp } from '../../contexto'
import { COMPONENTES, nombreComponente } from '@/lib/llegate/catalogos'
import { aTexto, verFecha } from '@/lib/llegate/util'

// Registro de actividades: independiente del plan; opcionalmente aporta a un compromiso
export default function Actividades({ b, puedeEscribir, alCambiar }) {
  const { supabase, nombreSede, ok, error } = useApp()
  const [filas, setFilas] = useState(null)
  const [catalogo, setCatalogo] = useState([])
  const [compromisos, setCompromisos] = useState([])
  const [abierto, setAbierto] = useState(false)
  const [f, setF] = useState({})
  const poner = (k, v) => setF((x) => ({ ...x, [k]: v }))

  const cargar = useCallback(async () => {
    const { data } = await supabase.from('atenciones')
      .select('*, actividad:actividades(nombre, componente, tipo), compromiso:compromisos(descripcion)')
      .eq('beneficiario_id', b.id).order('fecha', { ascending: false }).order('id', { ascending: false })
    setFilas(data ?? [])
  }, [supabase, b.id])

  useEffect(() => { cargar() }, [cargar])

  async function nueva() {
    const [{ data: act }, { data: com }] = await Promise.all([
      supabase.from('actividades').select('*').eq('activa', true).in('dirigido_a', [b.tipo, 'ambos'])
        .or(`sede_id.is.null,sede_id.eq.${b.sede_id}`).order('nombre'),
      supabase.from('compromisos').select('id, descripcion, estado, plan:planes!inner(beneficiario_id, estado)')
        .eq('plan.beneficiario_id', b.id).eq('plan.estado', 'abierto').in('estado', ['pendiente', 'en_proceso']),
    ])
    setCatalogo(act ?? [])
    setCompromisos((com ?? []).map((c) => ({ value: c.id, label: c.descripcion })))
    setF({ componente: 'autonomia', fecha: new Date() })
    setAbierto(true)
  }

  async function guardar() {
    const { error: err } = await supabase.from('atenciones').insert({
      beneficiario_id: b.id, actividad_id: f.actividad, fecha: aTexto(f.fecha),
      compromiso_id: f.compromiso ?? null, observaciones: f.observaciones ?? null,
    })
    if (err) return error(err)
    ok('Actividad registrada')
    setAbierto(false)
    cargar()
    alCambiar()
  }

  const opciones = catalogo.filter((a) => a.componente === f.componente)
    .map((a) => ({ value: a.id, label: `${a.nombre}${a.tipo === 'servicio' ? ' (servicio)' : ''}` }))

  return (
    <div className="pila">
      {puedeEscribir && <div><Button label="Registrar actividad" icon="pi pi-plus" onClick={nueva} /></div>}

      <DataTable value={filas ?? []} loading={!filas} emptyMessage="Aún no hay actividades registradas" paginator rows={10} stripedRows>
        <Column header="Fecha" body={(a) => verFecha(a.fecha)} />
        <Column header="Componente" body={(a) => <Tag value={nombreComponente(a.actividad?.componente)} severity="info" />} />
        <Column header="Actividad" body={(a) => a.actividad?.nombre} />
        <Column header="Aporta al compromiso" body={(a) => a.compromiso?.descripcion ?? '—'} />
        <Column header="Sede" body={(a) => nombreSede(a.sede_id)} />
        <Column field="observaciones" header="Observaciones" />
      </DataTable>

      <Dialog visible={abierto} onHide={() => setAbierto(false)} header="Registrar actividad" style={{ width: 'min(560px, 95vw)' }}
        footer={<Button label="Guardar" icon="pi pi-check" onClick={guardar} disabled={!f.actividad || !f.fecha} />}>
        <div className="campo"><label>Componente</label>
          <SelectButton value={f.componente} onChange={(e) => e.value && setF({ ...f, componente: e.value, actividad: null })}
            options={COMPONENTES} /></div>
        <div className="campo"><label>Actividad o servicio</label>
          <Dropdown value={f.actividad} options={opciones} onChange={(e) => poner('actividad', e.value)} filter
            placeholder={opciones.length ? 'Seleccione' : 'No hay actividades para este componente'} /></div>
        <div className="campo"><label>Fecha</label>
          <Calendar value={f.fecha} onChange={(e) => poner('fecha', e.value)} dateFormat="dd/mm/yy" maxDate={new Date()} showIcon /></div>
        <div className="campo"><label>¿Aporta a un compromiso del plan? (opcional)</label>
          <Dropdown value={f.compromiso} options={compromisos} onChange={(e) => poner('compromiso', e.value)} showClear
            placeholder={compromisos.length ? 'No, es una actividad independiente' : 'No hay compromisos abiertos'} /></div>
        <div className="campo"><label>Observaciones</label>
          <InputTextarea value={f.observaciones ?? ''} onChange={(e) => poner('observaciones', e.target.value)} rows={3} autoResize /></div>
      </Dialog>
    </div>
  )
}
