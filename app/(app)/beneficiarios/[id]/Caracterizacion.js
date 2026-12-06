'use client'
import { useEffect, useState } from 'react'
import { SelectButton } from 'primereact/selectbutton'
import { MultiSelect } from 'primereact/multiselect'
import { InputNumber } from 'primereact/inputnumber'
import { InputTextarea } from 'primereact/inputtextarea'
import { Button } from 'primereact/button'
import { useApp } from '../../contexto'
import { CARACTERIZACION } from '@/lib/llegate/catalogos'
import { verFecha } from '@/lib/llegate/util'

// Módulo de caracterización: se llena una vez; puede actualizarse si cambia algo
export default function Caracterizacion({ b, puedeEscribir, alGuardar }) {
  const { supabase, ok, error } = useApp()
  const preguntas = CARACTERIZACION[b.tipo]
  const [existe, setExiste] = useState(null)
  const [r, setR] = useState({})
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    supabase.from('caracterizaciones').select('*').eq('beneficiario_id', b.id).maybeSingle()
      .then(({ data }) => { setExiste(data); setR(data?.respuestas ?? {}) })
  }, [supabase, b.id])

  async function guardar(e) {
    e.preventDefault()
    setGuardando(true)
    const { error: err } = await supabase.from('caracterizaciones')
      .upsert({ beneficiario_id: b.id, respuestas: r, actualizado: new Date().toISOString() })
    setGuardando(false)
    if (err) return error(err)
    ok('Caracterización guardada')
    alGuardar()
  }

  const campo = (p) => {
    const v = r[p.id]
    const poner = (x) => setR({ ...r, [p.id]: x })
    const des = !puedeEscribir
    if (p.tipo === 'opciones')
      return <SelectButton value={v} onChange={(e) => poner(e.value)} options={p.opciones} disabled={des} />
    if (p.tipo === 'varias')
      return <MultiSelect value={v ?? []} onChange={(e) => poner(e.value)} options={p.opciones} display="chip"
        placeholder="Seleccione" disabled={des} className="w-full" />
    if (p.tipo === 'numero')
      return <InputNumber value={v ?? null} onValueChange={(e) => poner(e.value)} min={0} disabled={des} />
    return <InputTextarea value={v ?? ''} onChange={(e) => poner(e.target.value)} rows={3} autoResize disabled={des} />
  }

  return (
    <form onSubmit={guardar} className="tarjeta pila">
      <p className="suave" style={{ margin: 0 }}>
        {existe ? `Última actualización: ${verFecha(existe.actualizado)}` : 'Aún no se ha caracterizado. Se llena una sola vez.'}
      </p>
      {preguntas.map((p) => (
        <div key={p.id} className="campo"><label>{p.texto}</label>{campo(p)}</div>
      ))}
      {puedeEscribir && (
        <div><Button label={existe ? 'Actualizar caracterización' : 'Guardar y seguir al plan'} icon="pi pi-save" loading={guardando} /></div>
      )}
    </form>
  )
}
