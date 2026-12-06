'use client'
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { TabView, TabPanel } from 'primereact/tabview'
import { Tag } from 'primereact/tag'
import { Button } from 'primereact/button'
import { Dialog } from 'primereact/dialog'
import { Dropdown } from 'primereact/dropdown'
import { InputTextarea } from 'primereact/inputtextarea'
import { ProgressSpinner } from 'primereact/progressspinner'
import { useApp } from '../../contexto'
import { ESTADOS, nombreTipo } from '@/lib/llegate/catalogos'
import { nombreCompleto, verFecha } from '@/lib/llegate/util'
import Caracterizacion from './Caracterizacion'
import Plan from './Plan'
import Actividades from './Actividades'

const PESTANAS = ['resumen', 'caracterizacion', 'plan', 'actividades']

export default function Ficha() {
  const { id } = useParams()
  const { supabase, perfil, sedes, esSuper, esAdmin, nombreSede, ok, error } = useApp()
  const [b, setB] = useState(null)
  const [rel, setRel] = useState([])
  const [avance, setAvance] = useState({})
  const [tab, setTab] = useState(0)
  const [dialogo, setDialogo] = useState(null) // 'remitir' | 'inactivo' | 'activo'
  const [destino, setDestino] = useState(null)
  const [motivo, setMotivo] = useState('')

  const cargar = useCallback(async () => {
    const [{ data: ben }, { data: r1 }, { data: r2 }, { count: car }, { count: plan }, { count: act }] = await Promise.all([
      supabase.from('beneficiarios').select('*').eq('id', id).maybeSingle(),
      supabase.from('cuidador_pcd').select('parentesco, persona:beneficiarios!cuidador_pcd_pcd_id_fkey(id, nombres, apellidos, tipo, documento)').eq('cuidador_id', id),
      supabase.from('cuidador_pcd').select('parentesco, persona:beneficiarios!cuidador_pcd_cuidador_id_fkey(id, nombres, apellidos, tipo, documento)').eq('pcd_id', id),
      supabase.from('caracterizaciones').select('beneficiario_id', { count: 'exact', head: true }).eq('beneficiario_id', id),
      supabase.from('planes').select('id', { count: 'exact', head: true }).eq('beneficiario_id', id),
      supabase.from('atenciones').select('id', { count: 'exact', head: true }).eq('beneficiario_id', id),
    ])
    setB(ben)
    setRel([...(r1 ?? []), ...(r2 ?? [])])
    setAvance({ car: car > 0, plan: plan > 0, act: act > 0 })
  }, [supabase, id])

  useEffect(() => {
    cargar()
    const paso = new URLSearchParams(window.location.search).get('paso')
    if (PESTANAS.includes(paso)) setTab(PESTANAS.indexOf(paso))
  }, [cargar])

  if (b === null) return <ProgressSpinner />
  if (!b) return <p>No encontrado o sin permiso.</p>

  const deMiSede = esSuper || b.sede_id === perfil.sede_id
  if (!deMiSede) return <div className="aviso">Esta persona está vinculada a la sede {nombreSede(b.sede_id)}. No puedes ver el detalle de su atención.</div>
  const puedeEscribir = b.estado === 'activo'
  const puedeAdministrar = esAdmin && deMiSede

  async function confirmar() {
    const r = dialogo === 'remitir'
      ? await supabase.rpc('remitir', { p_beneficiario: b.id, p_destino: destino, p_motivo: motivo })
      : await supabase.rpc('cambiar_estado', { p_beneficiario: b.id, p_estado: dialogo, p_motivo: motivo })
    if (r.error) return error(r.error)
    ok(dialogo === 'remitir' ? 'Remisión enviada. Queda en tránsito.' : 'Estado actualizado')
    setDialogo(null); setMotivo(''); setDestino(null)
    cargar()
  }

  const pasos = [
    { t: 'Registro', hecho: true },
    { t: 'Caracterización', hecho: avance.car },
    { t: 'Plan de intervención', hecho: avance.plan },
    { t: 'Actividades', hecho: avance.act },
  ]

  return (
    <div className="pila">
      <div className="tarjeta pila">
        <div className="fila entre">
          <div>
            <h1 style={{ marginBottom: 4 }}>{nombreCompleto(b)}</h1>
            <span className="suave">{b.tipo_documento} {b.documento} · {nombreTipo(b.tipo)} · Sede {nombreSede(b.sede_id)}</span>
          </div>
          <Tag value={ESTADOS[b.estado].label} severity={ESTADOS[b.estado].severity} style={{ fontSize: '1rem' }} />
        </div>
        <div className="pasos">
          {pasos.map((p, i) => (
            <span key={p.t} className={`paso ${p.hecho ? 'hecho' : ''}`}>
              <i className={`pi ${p.hecho ? 'pi-check-circle' : 'pi-circle'}`} /> {i + 1}. {p.t}
            </span>
          ))}
        </div>
        {b.estado !== 'activo' && (
          <div className="aviso">
            {b.estado === 'transito' ? 'En tránsito: espera que la sede destino acepte la remisión. Mientras tanto no se registra atención.'
              : 'Inactivo: no se registra atención.'} Motivo: {b.motivo_estado}
          </div>
        )}
        {puedeAdministrar && (
          <div className="fila">
            {b.estado === 'activo' && <>
              <Button label="Remitir a otra sede" icon="pi pi-send" outlined onClick={() => setDialogo('remitir')} />
              <Button label="Inactivar" icon="pi pi-ban" outlined severity="secondary" onClick={() => setDialogo('inactivo')} />
            </>}
            {b.estado === 'inactivo' && <Button label="Reactivar" icon="pi pi-refresh" outlined onClick={() => setDialogo('activo')} />}
          </div>
        )}
      </div>

      <TabView activeIndex={tab} onTabChange={(e) => setTab(e.index)}>
        <TabPanel header="Resumen" leftIcon="pi pi-id-card mr-2">
          <div className="tarjeta campos">
            <div><b>Fecha de nacimiento</b><br />{verFecha(b.fecha_nacimiento)}</div>
            <div><b>Sexo</b><br />{b.sexo || '—'}</div>
            <div><b>Teléfono</b><br />{b.telefono || '—'}</div>
            <div><b>Dirección</b><br />{[b.direccion, b.barrio].filter(Boolean).join(', ') || '—'}</div>
            <div><b>Registrado</b><br />{verFecha(b.creado)}</div>
            <div style={{ gridColumn: '1 / -1' }}>
              <b>{b.tipo === 'cuidador' ? 'Personas que cuida' : 'Cuidadores'}</b><br />
              {rel.length ? rel.map((r) => (
                <div key={r.persona.id}>
                  <a href={`/beneficiarios/${r.persona.id}`}>{nombreCompleto(r.persona)}</a> · {r.persona.documento}{r.parentesco && ` · ${r.parentesco}`}
                </div>
              )) : 'Sin relación registrada'}
            </div>
          </div>
        </TabPanel>
        <TabPanel header="Caracterización" leftIcon="pi pi-list-check mr-2">
          <Caracterizacion b={b} puedeEscribir={puedeEscribir} alGuardar={() => { cargar(); setTab(2) }} />
        </TabPanel>
        <TabPanel header="Plan de intervención" leftIcon="pi pi-sitemap mr-2">
          <Plan b={b} puedeEscribir={puedeEscribir} alCambiar={cargar} />
        </TabPanel>
        <TabPanel header="Actividades" leftIcon="pi pi-calendar-plus mr-2">
          <Actividades b={b} puedeEscribir={puedeEscribir} alCambiar={cargar} />
        </TabPanel>
      </TabView>

      <Dialog visible={!!dialogo} onHide={() => setDialogo(null)} style={{ width: 'min(480px, 95vw)' }}
        header={dialogo === 'remitir' ? 'Remitir a otra sede' : dialogo === 'inactivo' ? 'Inactivar beneficiario' : 'Reactivar beneficiario'}
        footer={<Button label="Confirmar" icon="pi pi-check" onClick={confirmar}
          disabled={!motivo.trim() || (dialogo === 'remitir' && !destino)} />}>
        {dialogo === 'remitir' && (
          <div className="campo"><label>Sede destino</label>
            <Dropdown value={destino} onChange={(e) => setDestino(e.value)} placeholder="Seleccione"
              options={sedes.filter((s) => s.id !== b.sede_id)} optionLabel="nombre" optionValue="id" /></div>
        )}
        <div className="campo"><label>Motivo</label>
          <InputTextarea value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={3} autoResize /></div>
        {dialogo === 'remitir' && <p className="suave">Quedará en tránsito hasta que la sede destino acepte. Su historial viaja con la persona.</p>}
      </Dialog>
    </div>
  )
}
