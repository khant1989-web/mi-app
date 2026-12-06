'use client'
import { useCallback, useEffect, useState } from 'react'
import { DataTable } from 'primereact/datatable'
import { Column } from 'primereact/column'
import { Button } from 'primereact/button'
import { Dialog } from 'primereact/dialog'
import { InputTextarea } from 'primereact/inputtextarea'
import { Tag } from 'primereact/tag'
import { SelectButton } from 'primereact/selectbutton'
import { useApp } from '../contexto'
import { nombreTipo } from '@/lib/llegate/catalogos'
import { nombreCompleto, verFecha } from '@/lib/llegate/util'

const SEV = { pendiente: 'warning', aceptada: 'success', rechazada: 'danger' }

export default function Remisiones() {
  const { supabase, perfil, esAdmin, esSuper, nombreSede, ok, error } = useApp()
  const [filas, setFilas] = useState([])
  const [vista, setVista] = useState('recibir')
  const [resp, setResp] = useState(null) // { remision, aceptar }
  const [nota, setNota] = useState('')

  const cargar = useCallback(async () => {
    const { data } = await supabase.from('remisiones')
      .select('*, b:beneficiarios(nombres, apellidos, documento, tipo)').order('creado', { ascending: false })
    setFilas(data ?? [])
  }, [supabase])
  useEffect(() => { cargar() }, [cargar])

  if (!esAdmin) return <p>Solo los administradores gestionan remisiones.</p>

  const mia = (s) => esSuper || s === perfil.sede_id
  const lista = filas.filter((r) =>
    vista === 'recibir' ? r.estado === 'pendiente' && mia(r.sede_destino)
      : vista === 'enviadas' ? r.estado === 'pendiente' && mia(r.sede_origen)
        : r.estado !== 'pendiente')

  async function responder() {
    const { error: err } = await supabase.rpc('responder_remision',
      { p_remision: resp.remision.id, p_aceptar: resp.aceptar, p_nota: nota })
    if (err) return error(err)
    ok(resp.aceptar ? 'Remisión aceptada: ya es beneficiario de tu sede' : 'Remisión rechazada: vuelve a su sede')
    setResp(null); setNota(''); cargar()
  }

  return (
    <div className="pila">
      <h1>Remisiones entre sedes</h1>
      <SelectButton value={vista} onChange={(e) => e.value && setVista(e.value)} options={[
        { label: 'Por responder', value: 'recibir' }, { label: 'Enviadas en espera', value: 'enviadas' },
        { label: 'Historial', value: 'historial' }]} />

      <DataTable value={lista} emptyMessage="No hay remisiones" paginator rows={15} stripedRows>
        <Column header="Fecha" body={(r) => verFecha(r.creado)} />
        <Column header="Persona" body={(r) => <>{nombreCompleto(r.b)}<br /><span className="suave">{r.b?.documento} · {nombreTipo(r.b?.tipo)}</span></>} />
        <Column header="De" body={(r) => nombreSede(r.sede_origen)} />
        <Column header="A" body={(r) => nombreSede(r.sede_destino)} />
        <Column field="motivo" header="Motivo" />
        <Column header="Estado" body={(r) => <Tag value={r.estado} severity={SEV[r.estado]} />} />
        {vista === 'historial' && <Column field="nota_respuesta" header="Respuesta" />}
        {vista === 'recibir' && <Column body={(r) => (
          <div className="fila">
            <Button label="Aceptar" icon="pi pi-check" size="small" onClick={() => setResp({ remision: r, aceptar: true })} />
            <Button label="Rechazar" icon="pi pi-times" size="small" outlined severity="danger" onClick={() => setResp({ remision: r, aceptar: false })} />
          </div>
        )} />}
      </DataTable>

      <Dialog visible={!!resp} onHide={() => setResp(null)} style={{ width: 'min(460px, 95vw)' }}
        header={resp?.aceptar ? 'Aceptar remisión' : 'Rechazar remisión'}
        footer={<Button label="Confirmar" icon="pi pi-check" onClick={responder} disabled={!resp?.aceptar && !nota.trim()} />}>
        <p>{resp?.aceptar
          ? 'La persona pasará a tu sede, quedará activa y tu equipo verá todo su historial.'
          : 'La persona volverá activa a su sede de origen.'}</p>
        <div className="campo"><label>Nota {resp?.aceptar ? '(opcional)' : '(obligatoria)'}</label>
          <InputTextarea value={nota} onChange={(e) => setNota(e.target.value)} rows={3} autoResize /></div>
      </Dialog>
    </div>
  )
}
