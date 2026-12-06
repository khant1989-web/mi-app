import './globals.css'

export const metadata = { title: 'Mi App', description: 'Prueba Next.js + Supabase' }

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>
        <main>
          <h1>Prueba Next.js + Supabase</h1>
          {children}
        </main>
      </body>
    </html>
  )
}
