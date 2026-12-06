// Genera app/tema/tema.css a partir del tema Lara Light Green de PrimeReact,
// reemplazando los verdes por la paleta del Centro Llégate.
// Uso: node scripts/generar-tema.mjs
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs'

const origen = 'node_modules/primereact/resources/themes/lara-light-green'
const cambios = [
  ['#10b981', '#606c38'], // primario  -> olive_leaf
  ['#059669', '#4c562c'], // hover     -> olive_leaf 400
  ['#047857', '#394121'], // activo    -> olive_leaf 300
  ['#a7f3d0', '#c5d0a3'], // foco      -> olive_leaf 800
  ['#f0fdfa', '#e2e7d1'], // resaltado -> olive_leaf 900
  ['rgba(16, 185, 129,', 'rgba(96, 108, 56,'],
]
let css = readFileSync(`${origen}/theme.css`, 'utf8')
for (const [a, b] of cambios) css = css.split(a).join(b)
mkdirSync('app/tema', { recursive: true })
writeFileSync('app/tema/tema.css', css)
cpSync(`${origen}/fonts`, 'app/tema/fonts', { recursive: true })
console.log('Tema generado en app/tema/tema.css')
