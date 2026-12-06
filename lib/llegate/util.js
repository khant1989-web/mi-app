// Fechas: la base guarda 'AAAA-MM-DD'; PrimeReact trabaja con objetos Date
export const aTexto = (d) =>
  d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : null
export const aFecha = (t) => (t ? new Date(`${t.slice(0, 10)}T00:00:00`) : null)
export const verFecha = (t) => (t ? new Date(t.length <= 10 ? `${t}T00:00:00` : t).toLocaleDateString('es-CO') : '—')

export const nombreCompleto = (b) => (b ? `${b.nombres} ${b.apellidos}` : '')

// Traduce errores frecuentes de la base de datos a mensajes sencillos
export function mensajeError(error) {
  const m = error?.message ?? String(error)
  if (m.includes('beneficiarios_documento_key')) return 'Ese documento ya está registrado.'
  if (m.includes('un_plan_abierto')) return 'Ya hay un plan abierto. Ciérrelo antes de crear otro.'
  if (m.includes('row-level security')) return 'No tiene permiso para esta acción.'
  if (m.includes('caracterizaciones_pkey')) return 'La caracterización ya existe.'
  return m
}
