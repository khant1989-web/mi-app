'use client'
import { createContext, useContext } from 'react'

// Datos compartidos por todas las pantallas: perfil, sedes, cliente de Supabase y avisos
export const Contexto = createContext(null)
export const useApp = () => useContext(Contexto)
