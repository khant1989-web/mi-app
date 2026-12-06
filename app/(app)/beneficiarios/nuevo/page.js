'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { InputText } from 'primereact/inputtext'
import { Dropdown } from 'primereact/dropdown'
import { SelectButton } from 'primereact/selectbutton'
import { Calendar } from 'primereact/calendar'
import { Button } from 'primereact/button'
import { Tag } from 'primereact/tag'
import { useApp } from '../../contexto'
import { ESTADOS, SEXOS, TIPOS_BENEFICIARIO, TIPOS_DOCUMENTO, nombreTipo } from '@/lib/llegate/catalogos'
import { aTexto } from '@/lib/llegate/util'

const VACIO = { tipo: 'pcd', tipo_documento: 'CC', nombres: '', apellidos: '', fecha_nacimiento: null,
  sexo: null, telefono: '', direccion: '', barrio: '' }

export default function Nuevo() {
  const { supabase, perfil, sedes, esSuper, nombreSede, ok, error } = useApp()
  const router = useRouter()
  const [documento, setDocumento] = useState('')
  const [encontrado, setEncontrado] = useState(undefined) // undefined: sin buscar · null: no existe
  const [f, setF] = useState(VACIO)
  const [sede, setSede] = useState(perfil.sede_id)
  const [rel, setRel] = useState({ documento: '', parentesco: '', persona: null })
  const [guardando, setGuardando] = useState(false)
  const cambiar = (k, v) => setF((x) => ({ ...x, [k]: v }))

  async function buscar(e) {
    e.preventDefault()
    const { data, error: err } = await supabase.rpc('buscar_documento', { p_documento: documento.trim() })
    if (err) return error(err)
    setEncontrado(data?.[0] ?? null)
  }

  async function buscarRelacion() {
    const { data } = await supabase.rpc('buscar_documento', { p_documento: rel.documento.trim() })
    const p = data?.[0]
    if (!p) return error('No hay nadie registrado con ese documento.')
    if (p.tipo === f.tipo) return error(`Debe ser ${f.tipo === 'pcd' ? 'un cuidador' : 'una persona con discapacidad'}.`)
    setRel((r) => ({ ...r, persona: p }))
  }

  async function guardar(e) {
    e.preventDefault()
    setGuardando(true)
    const { data, error: err } = await supabase.from('beneficiarios').insert({
      ...f, documento: documento.trim(), fecha_nacimiento: aTexto(f.fecha_nacimiento), sede_id: sede,
    }).select('id').single()
    if (err) { setGuardando(false); return error(err) }
    if (rel.persona) {
      const par = f.tipo === 'cuidador'
        ? { cuidador_id: data.id, pcd_id: rel.persona.id }
        : { cuidador_id: rel.persona.id, pcd_id: data.id }
      const { error: e2 } = await supabase.from('cuidador_pcd').insert({ ...par, parentesco: rel.parentesco })
      if (e2) error(e2)
    }
    ok('Persona registrada')
    router.push(`/beneficiarios/${data.id}?paso=caracterizacion`)
  }

  return (
    <div className="pila" style={{ maxWidth: 820 }}>
      <h1>Registrar persona</h1>

      <form onSubmit={buscar} className="tarjeta pila">
        <h3>Paso 1 · Buscar por documento</h3>
        <p className="suave" style={{ margin: 0 }}>Así evitamos registrar dos veces a la misma persona en cualquier sede.</p>
        <div className="fila">
          <InputText value={documento} onChange={(e) => { setDocumento(e.target.value); setEncontrado(undefined) }}
            placeholder="Número de documento" keyfilter="alphanum" required style={{ flex: 1, minWidth: 200 }} />
          <Button label="Buscar" icon="pi pi-search" />
        </div>
      </form>

      {encontrado && (
        <div className="aviso pila">
          <div>
            <b>{encontrado.nombre}</b> ya está registrado como {nombreTipo(encontrado.tipo)} en la sede{' '}
            <b>{encontrado.sede}</b> <Tag value={ESTADOS[encontrado.estado].label} severity={ESTADOS[encontrado.estado].severity} />
          </div>
          {esSuper || encontrado.sede === nombreSede(perfil.sede_id)
            ? <Link href={`/beneficiarios/${encontrado.id}`}><Button label="Abrir ficha" icon="pi pi-folder-open" /></Link>
            : <span>Pide al administrador de esa sede que lo <b>remita</b> a la tuya.</span>}
        </div>
      )}

      {encontrado === null && (
        <form onSubmit={guardar} className="tarjeta pila">
          <h3>Paso 2 · Datos de registro</h3>
          <div className="campo">
            <label>¿A quién vas a registrar?</label>
            <SelectButton value={f.tipo} onChange={(e) => e.value && (cambiar('tipo', e.value), setRel({ documento: '', parentesco: '', persona: null }))}
              options={TIPOS_BENEFICIARIO} />
          </div>
          <div className="campos">
            <div className="campo"><label>Tipo de documento</label>
              <Dropdown value={f.tipo_documento} options={TIPOS_DOCUMENTO} onChange={(e) => cambiar('tipo_documento', e.value)} /></div>
            <div className="campo"><label>Número de documento</label><InputText value={documento} disabled /></div>
            <div className="campo"><label>Nombres *</label>
              <InputText value={f.nombres} onChange={(e) => cambiar('nombres', e.target.value)} required /></div>
            <div className="campo"><label>Apellidos *</label>
              <InputText value={f.apellidos} onChange={(e) => cambiar('apellidos', e.target.value)} required /></div>
            <div className="campo"><label>Fecha de nacimiento</label>
              <Calendar value={f.fecha_nacimiento} onChange={(e) => cambiar('fecha_nacimiento', e.value)}
                dateFormat="dd/mm/yy" maxDate={new Date()} showIcon /></div>
            <div className="campo"><label>Sexo</label>
              <Dropdown value={f.sexo} options={SEXOS} onChange={(e) => cambiar('sexo', e.value)} placeholder="Seleccione" /></div>
            <div className="campo"><label>Teléfono</label>
              <InputText value={f.telefono} onChange={(e) => cambiar('telefono', e.target.value)} keyfilter="num" /></div>
            <div className="campo"><label>Barrio</label>
              <InputText value={f.barrio} onChange={(e) => cambiar('barrio', e.target.value)} /></div>
            <div className="campo" style={{ gridColumn: '1 / -1' }}><label>Dirección</label>
              <InputText value={f.direccion} onChange={(e) => cambiar('direccion', e.target.value)} /></div>
            {esSuper && (
              <div className="campo"><label>Sede</label>
                <Dropdown value={sede} options={sedes} optionLabel="nombre" optionValue="id"
                  onChange={(e) => setSede(e.value)} placeholder="Seleccione" required /></div>
            )}
          </div>

          <div className="pila" style={{ borderTop: '1px solid var(--olive-900)', paddingTop: '1rem' }}>
            <b>{f.tipo === 'cuidador' ? '¿A quién cuida? (opcional)' : '¿Quién es su cuidador? (opcional)'}</b>
            <div className="fila">
              <InputText value={rel.documento} placeholder="Documento" keyfilter="alphanum"
                onChange={(e) => setRel({ ...rel, documento: e.target.value, persona: null })} />
              <InputText value={rel.parentesco} placeholder="Parentesco (ej. Madre)"
                onChange={(e) => setRel({ ...rel, parentesco: e.target.value })} />
              <Button type="button" label="Verificar" outlined onClick={buscarRelacion} disabled={!rel.documento} />
            </div>
            {rel.persona && <span><i className="pi pi-check" style={{ color: 'var(--olive)' }} /> {rel.persona.nombre} ({rel.persona.sede})</span>}
          </div>

          <div className="fila">
            <Button label="Guardar y seguir a caracterización" icon="pi pi-arrow-right" iconPos="right"
              loading={guardando} disabled={esSuper && !sede} />
          </div>
        </form>
      )}
    </div>
  )
}
