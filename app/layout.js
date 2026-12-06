import 'primeicons/primeicons.css'
import './tema/tema.css'
import './globals.css'

export const metadata = { title: 'Centro Llégate', description: 'Gestión de beneficiarios y atenciones' }

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  )
}
