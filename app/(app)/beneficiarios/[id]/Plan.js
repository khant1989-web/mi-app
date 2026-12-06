'use client'
import { useCallback, useEffect, useState } from 'react'
import { DataTable } from 'primereact/datatable'
import { Column } from 'primereact/column'
import { Dropdown } from 'primereact/dropdown'
import { InputTextarea } from 'primereact/inputtextarea'
import { Calendar } from 'primereact/calendar'
import { Button } from 'primereact/button'
import { Dialog } from 'primereact/dialog'
import { Tag } from 'primereact/tag'
import { Accordion, AccordionTab } from 'primereact/accordion'
import { useApp } from '../../contexto'
import { DOMINIOS, ESTADOS_COMPROMISO, NIVELES, nombreDominio } from '@/lib/llegate/catalogos'
import { aTexto, verFecha } from '@/lib/llegate/util'

const SELECT = `*, valoraciones:plan_valoraciones(*),
  compromisos(*, responsable:talento_humano(nombre, profesion), seguimientos:compromiso_seguimientos(*))`

// Último nivel registrado por dominio
function nivelesActuales(valoraciones) {
  const m = {}
  ;[...valoraciones].sort((a, z) => a.id - z.id).forEach((v) => { m[v.dominio] = v })
  return m
}

const tagEstado = (e) => <Tag value={ESTADOS_COMPROMISO[e].label} severity={ESTADOS_COMPROMISO[e].severity} />
const nivelTexto = (n) => NIVELES.find((x) => x.value === n)?.label ?? '—'

export default function Plan({ b, puedeEscribir, alCambiar }) {
  const { supabase, ok, error } = useApp()
  const dominios = DOMINIOS[b.tipo]
  const [planes, setPlanes] = useState(null)
  const [responsables, setResponsables] = useState([])
  const [dlg, setDlg] = useState(null) // 'abrir' | 'valorar' | 'compromiso' | 'seguimiento' | 'cerrar'
  const [form, setForm] = useState({})
  const poner = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const cargar = useCallback(async () => {
    const { data } = await supabase.from('planes').select(SELECT).eq('beneficiario_id', b.id).order('id', { ascending: false })
    setPlanes(data ?? [])
  }, [supabase, b.id])

  useEffect(() => {
    cargar()
    supabase.from('talento_humano').select('id, nombre, profesion').eq('sede_id', b.sede_id).eq('activo', true).order('nombre')
      .then(({ data }) => setResponsables((data ?? []).map((t) => ({ value: t.id, label: `${t.nombre} · ${t.profesion}` }))))
  }, [supabase, b.sede_id, cargar])

  if (!planes) return null
  const abierto = planes.find((p) => p.estado === 'abierto')
  const cerrados = planes.filter((p) => p.estado === 'cerrado')
  const cerrar = () => { setDlg(null); setForm({}) }
  const hecho = (t) => { ok(t); cerrar(); cargar(); alCambiar() }

  async function guardarValoraciones(planId) {
    const filas = dominios.filter((d) => form[`n_${d.value}`])
      .map((d) => ({ plan_id: planId, dominio: d.value, nivel: form[`n_${d.value}`] }))
    if (!filas.length) return null
    const { error: err } = await supabase.from('plan_valoraciones').insert(filas)
    return err
  }

  async function abrirPlan() {
    const { data, error: err } = await supabase.from('planes').insert({ beneficiario_id: b.id, objetivo: form.objetivo }).select('id').single()
    if (err) return error(err)
    const e2 = await guardarValoraciones(data.id)
    if (e2) return error(e2)
    hecho('Plan abierto. Ahora agrega los compromisos.')
  }

  async function valorar() {
    const err = await guardarValoraciones(abierto.id)
    if (err) return error(err)
    hecho('Valoración registrada')
  }

  async function agregarCompromiso() {
    const { error: err } = await supabase.from('compromisos').insert({
      plan_id: abierto.id, dominio: form.dominio, descripcion: form.descripcion,
      responsable_id: form.responsable, fecha_meta: aTexto(form.fecha_meta),
    })
    if (err) return error(err)
    hecho('Compromiso agregado')
  }

  async function seguimiento() {
    const { error: err } = await supabase.from('compromiso_seguimientos')
      .insert({ compromiso_id: form.compromiso.id, nota: form.nota, estado: form.estado ?? null })
    if (err) return error(err)
    hecho('Seguimiento registrado')
  }

  async function cerrarPlan() {
    const { error: err } = await supabase.from('planes')
      .update({ estado: 'cerrado', fecha_cierre: aTexto(new Date()), motivo_cierre: form.motivo }).eq('id', abierto.id)
    if (err) return error(err)
    hecho('Plan cerrado')
  }

  const selectorNiveles = dominios.map((d) => (
    <div key={d.value} className="campo">
      <label>{d.label}</label>
      <Dropdown value={form[`n_${d.value}`]} options={NIVELES} onChange={(e) => poner(`n_${d.value}`, e.value)} placeholder="Nivel" showClear />
    </div>
  ))

  const tablaCompromisos = (plan, editable) => (
    <DataTable value={plan.compromisos} emptyMessage="Sin compromisos" dataKey="id" stripedRows>
      <Column header="Dominio" body={(c) => nombreDominio(b.tipo, c.dominio)} />
      <Column field="descripcion" header="Compromiso" />
      <Column header="Responsable" body={(c) => c.responsable?.nombre ?? '—'} />
      <Column header="Meta" body={(c) => verFecha(c.fecha_meta)} />
      <Column header="Estado" body={(c) => tagEstado(c.estado)} />
      <Column header="Seguimientos" body={(c) => (
        <Button label={String(c.seguimientos.length)} icon="pi pi-comments" text
          onClick={() => { setForm({ compromiso: c, estado: null, soloVer: !editable }); setDlg('seguimiento') }} />
      )} />
    </DataTable>
  )

  return (
    <div className="pila">
      {!abierto && (
        <div className="tarjeta pila">
          <p style={{ margin: 0 }}>No hay un plan de intervención abierto.</p>
          {puedeEscribir && <div><Button label="Abrir plan de intervención" icon="pi pi-plus" onClick={() => setDlg('abrir')} /></div>}
        </div>
      )}

      {abierto && (() => {
        const actuales = nivelesActuales(abierto.valoraciones)
        return (
          <>
            <div className="tarjeta pila">
              <div className="fila entre">
                <div><h3>Plan abierto desde {verFecha(abierto.fecha_inicio)}</h3><span>{abierto.objetivo}</span></div>
                {puedeEscribir && <Button label="Cerrar plan" icon="pi pi-lock" outlined severity="secondary" onClick={() => setDlg('cerrar')} />}
              </div>
              <div className="fila entre">
                <b>Valoración por dominio (escala Washington)</b>
                {puedeEscribir && <Button label="Nueva valoración" icon="pi pi-chart-bar" text onClick={() => setDlg('valorar')} />}
              </div>
              <div className="campos">
                {dominios.map((d) => (
                  <div key={d.value}>
                    <span className="suave">{d.label}</span><br />
                    <b>{nivelTexto(actuales[d.value]?.nivel)}</b>
                    {actuales[d.value] && <span className="suave"> · {verFecha(actuales[d.value].fecha)}</span>}
                  </div>
                ))}
              </div>
            </div>
            <div className="tarjeta pila">
              <div className="fila entre">
                <h3>Compromisos</h3>
                {puedeEscribir && <Button label="Agregar compromiso" icon="pi pi-plus" onClick={() => setDlg('compromiso')} />}
              </div>
              {tablaCompromisos(abierto, puedeEscribir)}
            </div>
          </>
        )
      })()}

      {cerrados.length > 0 && (
        <Accordion>
          {cerrados.map((p) => (
            <AccordionTab key={p.id} header={`Plan cerrado · ${verFecha(p.fecha_inicio)} a ${verFecha(p.fecha_cierre)}`}>
              <p><b>Objetivo:</b> {p.objetivo}<br /><b>Motivo de cierre:</b> {p.motivo_cierre || '—'}</p>
              {tablaCompromisos(p, false)}
            </AccordionTab>
          ))}
        </Accordion>
      )}

      <Dialog visible={dlg === 'abrir'} onHide={cerrar} header="Abrir plan de intervención" style={{ width: 'min(640px, 95vw)' }}
        footer={<Button label="Abrir plan" icon="pi pi-check" onClick={abrirPlan} disabled={!form.objetivo?.trim()} />}>
        <div className="campo"><label>Objetivo general *</label>
          <InputTextarea value={form.objetivo ?? ''} onChange={(e) => poner('objetivo', e.target.value)} rows={2} autoResize /></div>
        <p><b>Valoración inicial</b> <span className="suave">(¿qué tanta dificultad tiene en cada dominio?)</span></p>
        <div className="campos">{selectorNiveles}</div>
      </Dialog>

      <Dialog visible={dlg === 'valorar'} onHide={cerrar} header="Nueva valoración" style={{ width: 'min(640px, 95vw)' }}
        footer={<Button label="Guardar" icon="pi pi-check" onClick={valorar} />}>
        <p className="suave">Solo llena los dominios que cambiaron.</p>
        <div className="campos">{selectorNiveles}</div>
      </Dialog>

      <Dialog visible={dlg === 'compromiso'} onHide={cerrar} header="Agregar compromiso" style={{ width: 'min(520px, 95vw)' }}
        footer={<Button label="Agregar" icon="pi pi-check" onClick={agregarCompromiso}
          disabled={!form.dominio || !form.descripcion?.trim() || !form.responsable} />}>
        <div className="campo"><label>Dominio</label>
          <Dropdown value={form.dominio} options={dominios} onChange={(e) => poner('dominio', e.value)} placeholder="Seleccione" /></div>
        <div className="campo"><label>¿Qué se compromete a lograr?</label>
          <InputTextarea value={form.descripcion ?? ''} onChange={(e) => poner('descripcion', e.target.value)} rows={2} autoResize /></div>
        <div className="campo"><label>Profesional responsable</label>
          <Dropdown value={form.responsable} options={responsables} onChange={(e) => poner('responsable', e.value)}
            placeholder={responsables.length ? 'Seleccione' : 'La sede no tiene talento humano registrado'} filter /></div>
        <div className="campo"><label>Fecha meta</label>
          <Calendar value={form.fecha_meta} onChange={(e) => poner('fecha_meta', e.value)} dateFormat="dd/mm/yy" minDate={new Date()} showIcon /></div>
      </Dialog>

      <Dialog visible={dlg === 'seguimiento'} onHide={cerrar} header="Seguimiento del compromiso" style={{ width: 'min(560px, 95vw)' }}
        footer={!form.soloVer && <Button label="Registrar seguimiento" icon="pi pi-check" onClick={seguimiento} disabled={!form.nota?.trim()} />}>
        {form.compromiso && (
          <div className="pila">
            <div><b>{form.compromiso.descripcion}</b><br /><span className="suave">Responsable: {form.compromiso.responsable?.nombre ?? '—'}</span></div>
            {[...form.compromiso.seguimientos].sort((a, z) => a.id - z.id).map((s) => (
              <div key={s.id} style={{ borderLeft: '3px solid var(--olive-800)', paddingLeft: '.75rem' }}>
                <span className="suave">{verFecha(s.creado)}</span> {s.estado && tagEstado(s.estado)}<br />{s.nota}
              </div>
            ))}
            {!form.soloVer && <>
              <div className="campo"><label>Nota de avance</label>
                <InputTextarea value={form.nota ?? ''} onChange={(e) => poner('nota', e.target.value)} rows={3} autoResize /></div>
              <div className="campo"><label>Cambiar estado (opcional)</label>
                <Dropdown value={form.estado} onChange={(e) => poner('estado', e.value)} showClear placeholder="Sin cambio"
                  options={Object.entries(ESTADOS_COMPROMISO).map(([value, x]) => ({ value, label: x.label }))} /></div>
            </>}
          </div>
        )}
      </Dialog>

      <Dialog visible={dlg === 'cerrar'} onHide={cerrar} header="Cerrar plan" style={{ width: 'min(480px, 95vw)' }}
        footer={<Button label="Cerrar plan" icon="pi pi-lock" onClick={cerrarPlan} disabled={!form.motivo?.trim()} />}>
        <div className="campo"><label>Motivo de cierre</label>
          <InputTextarea value={form.motivo ?? ''} onChange={(e) => poner('motivo', e.target.value)} rows={3} autoResize /></div>
      </Dialog>
    </div>
  )
}
