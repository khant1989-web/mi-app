'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

// Server Actions: corren en el servidor, nunca en el navegador
export async function agregarNota(formData) {
  const texto = String(formData.get('texto') || '').trim()
  if (!texto) return
  const supabase = await createClient()
  const { error } = await supabase.from('notas').insert({ texto })
  if (error) throw new Error(error.message)
  revalidatePath('/notas')
}

export async function editarNota(formData) {
  const id = formData.get('id')
  const texto = String(formData.get('texto') || '').trim()
  if (!texto) return
  const supabase = await createClient()
  const { error } = await supabase.from('notas').update({ texto }).eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/notas')
}

export async function borrarNota(formData) {
  const supabase = await createClient()
  const { error } = await supabase.from('notas').delete().eq('id', formData.get('id'))
  if (error) throw new Error(error.message)
  revalidatePath('/notas')
}

export async function cerrarSesion() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
