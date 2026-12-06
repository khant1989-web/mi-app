// Catálogos y formularios del Centro Llégate.
// Se editan aquí (no en la base de datos) para ajustar rápido durante la validación.

export const ROLES = {
  profesional: 'Profesional',
  admin_sede: 'Administrador de sede',
  superadmin: 'Superadministrador',
}

export const TIPOS_BENEFICIARIO = [
  { value: 'pcd', label: 'Persona con discapacidad' },
  { value: 'cuidador', label: 'Cuidador' },
]
export const nombreTipo = (t) => TIPOS_BENEFICIARIO.find((x) => x.value === t)?.label ?? t

export const ESTADOS = {
  activo: { label: 'Activo', severity: 'success' },
  transito: { label: 'En tránsito', severity: 'warning' },
  inactivo: { label: 'Inactivo', severity: 'secondary' },
}

export const COMPONENTES = [
  { value: 'autonomia', label: 'Autonomía', icon: 'pi pi-compass' },
  { value: 'cuidado', label: 'Cuidado', icon: 'pi pi-heart' },
  { value: 'gestion_comunitaria', label: 'Gestión comunitaria', icon: 'pi pi-users' },
]
export const nombreComponente = (c) => COMPONENTES.find((x) => x.value === c)?.label ?? c

export const TIPOS_DOCUMENTO = ['CC', 'TI', 'RC', 'CE', 'PPT', 'Pasaporte']
export const SEXOS = ['Femenino', 'Masculino', 'Intersexual']

// Plan de intervención: dominios con escala tipo Grupo de Washington (1 a 4)
export const NIVELES = [
  { value: 1, label: 'Sin dificultad' },
  { value: 2, label: 'Alguna dificultad' },
  { value: 3, label: 'Mucha dificultad' },
  { value: 4, label: 'No puede hacerlo' },
]
export const DOMINIOS = {
  pcd: [
    { value: 'ver', label: 'Ver' },
    { value: 'oir', label: 'Oír' },
    { value: 'caminar', label: 'Caminar o subir escaleras' },
    { value: 'cognicion', label: 'Recordar o concentrarse' },
    { value: 'autocuidado', label: 'Autocuidado (bañarse, vestirse)' },
    { value: 'comunicacion', label: 'Comunicarse' },
  ],
  cuidador: [
    { value: 'salud_fisica', label: 'Salud física' },
    { value: 'salud_emocional', label: 'Salud emocional' },
    { value: 'descanso', label: 'Tiempo propio y descanso' },
    { value: 'red_apoyo', label: 'Red de apoyo' },
    { value: 'ingresos', label: 'Ingresos y empleo' },
    { value: 'saberes_cuidado', label: 'Conocimientos sobre el cuidado' },
  ],
}
export const nombreDominio = (tipo, d) => DOMINIOS[tipo]?.find((x) => x.value === d)?.label ?? d

export const ESTADOS_COMPROMISO = {
  pendiente: { label: 'Pendiente', severity: 'secondary' },
  en_proceso: { label: 'En proceso', severity: 'info' },
  cumplido: { label: 'Cumplido', severity: 'success' },
  no_cumplido: { label: 'No cumplido', severity: 'danger' },
}

// Caracterización: preguntas por tipo de beneficiario
// tipo: 'opciones' (elige una), 'varias' (elige varias), 'numero', 'texto'
const COMUNES = [
  { id: 'escolaridad', texto: 'Nivel de escolaridad', tipo: 'opciones',
    opciones: ['Ninguno', 'Primaria', 'Secundaria', 'Técnico/Tecnólogo', 'Universitario'] },
  { id: 'salud', texto: 'Afiliación a salud', tipo: 'opciones',
    opciones: ['Contributivo', 'Subsidiado', 'Especial', 'Ninguna'] },
  { id: 'estrato', texto: 'Estrato de la vivienda', tipo: 'opciones', opciones: ['1', '2', '3', '4', '5', '6'] },
  { id: 'personas_hogar', texto: '¿Cuántas personas viven en el hogar?', tipo: 'numero' },
  { id: 'subsidio', texto: '¿Recibe algún subsidio o apoyo del Estado?', tipo: 'opciones', opciones: ['Sí', 'No'] },
]
export const CARACTERIZACION = {
  pcd: [
    { id: 'discapacidad', texto: 'Tipo de discapacidad', tipo: 'varias',
      opciones: ['Física', 'Visual', 'Auditiva', 'Intelectual', 'Psicosocial', 'Sordoceguera', 'Múltiple'] },
    { id: 'certificado', texto: '¿Tiene certificado de discapacidad?', tipo: 'opciones', opciones: ['Sí', 'No', 'En trámite'] },
    { id: 'requiere_cuidador', texto: '¿Requiere cuidador para actividades diarias?', tipo: 'opciones', opciones: ['Sí', 'No', 'A veces'] },
    { id: 'ayudas', texto: 'Ayudas técnicas que usa', tipo: 'varias',
      opciones: ['Silla de ruedas', 'Bastón', 'Caminador', 'Audífonos', 'Prótesis', 'Ninguna'] },
    ...COMUNES,
    { id: 'observaciones', texto: 'Observaciones', tipo: 'texto' },
  ],
  cuidador: [
    { id: 'personas_cuida', texto: '¿A cuántas personas cuida?', tipo: 'numero' },
    { id: 'horas_cuidado', texto: 'Horas diarias dedicadas al cuidado', tipo: 'numero' },
    { id: 'remunerado', texto: '¿Recibe pago por cuidar?', tipo: 'opciones', opciones: ['Sí', 'No'] },
    { id: 'ocupacion', texto: 'Otra ocupación además del cuidado', tipo: 'opciones',
      opciones: ['Ninguna', 'Empleo formal', 'Trabajo informal', 'Estudia', 'Hogar'] },
    { id: 'red_apoyo', texto: '¿Alguien le ayuda con el cuidado?', tipo: 'opciones', opciones: ['Sí', 'No', 'A veces'] },
    ...COMUNES,
    { id: 'observaciones', texto: 'Observaciones', tipo: 'texto' },
  ],
}
