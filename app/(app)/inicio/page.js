'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useApp } from '../contexto'
import { aTexto } from '@/lib/llegate/util'

export default function Inicio() {
  const { supabase, perfil, esAdmin, esSuper } = useApp()
  const [cifras, setCifras] = useState({})

  useEffect(() => {
    ;(async () => {
      const hoy = new Date()
      const inicioMes = aTexto(new Date(hoy.getFullYear(), hoy.getMonth(), 1))
      let ben = supabase.from('beneficiarios').select('id', { count: 'exact', head: true }).eq('estado', 'activo')
      if (!esSuper) ben = ben.eq('sede_id', perfil.sede_id)
      const [a, b, c] = await Promise.all([
        ben,
        supabase.from('atenciones').select('id', { count: 'exact', head: true }).gte('fecha', inicioMes),
        supabase.from('remisiones').select('id', { count: 'exact', head: true }).eq('estado', 'pendiente')
          .match(esSuper ? {} : { sede_destino: perfil.sede_id }),
      ])
      setCifras({ activos: a.count ?? 0, atencionesMes: b.count ?? 0, remisiones: c.count ?? 0 })
    })()
  }, [supabase, perfil, esSuper])

  return (
    <div className="pila">
      <h1>Hola, {perfil.nombre?.split(' ')[0] || 'bienvenido'}</h1>
      <p className="suave" style={{ marginTop: -8 }}>¿Qué quieres hacer hoy?</p>

      <div className="rejilla">
        <Link href="/beneficiarios/nuevo" className="atajo">
          <i className="pi pi-user-plus" />
          <span><b>Registrar persona</b><span className="suave">Busca primero por documento</span></span>
        </Link>
        <Link href="/beneficiarios" className="atajo">
          <i className="pi pi-search" />
          <span><b>Buscar beneficiario</b><span className="suave">Ver ficha y registrar atención</span></span>
        </Link>
        {esAdmin && (
          <Link href="/remisiones" className="atajo">
            <i className="pi pi-arrow-right-arrow-left" />
            <span><b>Remisiones</b><span className="suave">{cifras.remisiones ?? '…'} por responder</span></span>
          </Link>
        )}
      </div>

      <div className="rejilla">
        <div className="tarjeta"><div className="cifra">{cifras.activos ?? '…'}</div>Beneficiarios activos</div>
        <div className="tarjeta"><div className="cifra">{cifras.atencionesMes ?? '…'}</div>Atenciones este mes</div>
      </div>
    </div>
  )
}
