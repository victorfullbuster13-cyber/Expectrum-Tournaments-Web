// Reglas de la tabla de Pokémon (orden y columnas). Está aparte porque también se usa en el navegador.
import { total } from './ranking';

export interface UsoPokemon { name: string; n: number; oro: number; plata: number; v: number; d: number; e: number }

export const share = (n: number, of: number) => (100 * n / of).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' %';
export const decimals = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' %';

/** id: [nombre, columna resaltada, valor por el que se ordena (null va al final)] */
export const MON_SORTS: Record<string, [string, string, (x: UsoPokemon) => number | null]> = {
  apariciones: ['Más apariciones', 'n', (x) => x.n],
  titulos: ['Más títulos', 'oro', (x) => x.oro],
  perdidas: ['Más finales perdidas', 'plata', (x) => x.plata],
  finales: ['Más finales jugadas', 'finales', (x) => x.oro + x.plata],
  victorias: ['Más victorias', 'v', (x) => x.v],
  derrotas: ['Más derrotas', 'd', (x) => x.d],
  pctv: ['Mayor % de victorias', 'pctv', (x) => (total(x) ? x.v / total(x) : null)],
  nombre: ['Nombre (A-Z)', '', () => 0],
};
export const MON_COLUMNS: Record<string, [string, ((x: UsoPokemon) => string | number) | null]> = {
  n: ['Equipos', (x) => x.n],
  uso: ['Aparición', null],
  oro: ['Títulos', (x) => x.oro],
  plata: ['Finales perdidas', (x) => x.plata],
  finales: ['Finales', (x) => x.oro + x.plata],
  v: ['Victorias', (x) => x.v],
  d: ['Derrotas', (x) => x.d],
  pctv: ['% victorias', (x) => (total(x) ? decimals(100 * x.v / total(x)) : '—')],
};
