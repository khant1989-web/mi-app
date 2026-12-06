import { redirect } from 'next/navigation'

// proxy.js ya redirige; esto es un respaldo
export default function Inicio() {
  redirect('/inicio')
}
