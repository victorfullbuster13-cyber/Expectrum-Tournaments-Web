// Lectura de equipos (texto de Showdown o un Pokémon por línea), tipos y megaevoluciones.
import { MEGAS, MEGA_TYPES, SPECIES_TYPES, TYPES } from './pokedex';
import { key, paste, s, slug } from './texto';
import type { EquipoRegistrado, Torneo } from './tipos';

export interface Ficha {
  name: string;
  item: string;
  ability: string;
  moves: string[];
}

/** Si el texto del equipo es en realidad un enlace de PokéPaste, se trata como enlace */
export const clean = (x: Partial<EquipoRegistrado>): EquipoRegistrado => {
  const base = { jugador: s(x.jugador), enlace: s(x.enlace), equipo: s(x.equipo) };
  const inText = paste(base.equipo);
  return inText ? { ...base, equipo: '', enlace: paste(base.enlace) || inText } : base;
};

export const teamOf = (t: Torneo, name: string): EquipoRegistrado =>
  clean(t.equipos.find((x) => key(x.jugador) === key(name)) || {});

/** Nombres de los Pokémon de un equipo */
export function species(text: string): string[] {
  text = s(text).replace(/\r/g, '').trim();
  if (!text) return [];
  const isPaste = /(^|\n)\s*(Ability:|EVs:|IVs:|Level:|Tera Type:|- )|\s@\s|\sNature(\n|$)/.test(text);
  const heads = isPaste ? text.split(/\n\s*\n/).map((b) => b.split('\n')[0]) : text.split('\n');
  return heads
    .map((l) => {
      l = l.split(' @ ')[0].replace(/\s*\((M|F)\)\s*$/, '').trim();
      const m = l.match(/\(([^()]+)\)$/);
      return isPaste && m ? m[1] : l;
    })
    .filter(Boolean);
}

/** Cada Pokémon con su objeto, habilidad y movimientos (si el texto los trae) */
export function sets(text: string): Ficha[] {
  const names = species(text), blocks = s(text).replace(/\r/g, '').trim().split(/\n\s*\n/);
  const full = blocks.length === names.length && /(^|\n)\s*(Ability:|- )|\s@\s/.test(s(text));
  return names.map((name, i) => {
    const lines = full ? blocks[i].split('\n').map((l) => l.trim()) : [];
    return {
      name,
      item: ((lines[0] || '').split(' @ ')[1] || '').trim(),
      ability: (lines.find((l) => l.startsWith('Ability:')) || '').slice(8).trim(),
      moves: lines.filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim()),
    };
  });
}

// ---------- Megaevoluciones ----------

export function canMega(name: string) {
  const n = s(name).trim().toLowerCase();
  if (/-mega(-[xyz])?$/.test(n) || n === 'floette-eternal') return true;
  return MEGAS.has(n.replace(/-(f|m|male|female|curly|droopy|stretchy)$/, ''));
}

/** Con objetos conocidos, el aro necesita su megapiedra; sin objetos en todo el equipo basta la especie */
export function showsMega(m: Ficha, itemsKnown: boolean) {
  if (!canMega(m.name)) return false;
  if (!itemsKnown || /-mega(-[xyz])?$/i.test(m.name.trim())) return true;
  if (slug(m.name) === 'rayquaza') return m.moves.some((x) => slug(x) === 'dragonascent');
  const item = slug(m.item);
  return item !== 'eviolite' && /ite[xyz]?$/.test(item) && item.slice(0, 4) === slug(m.name).slice(0, 4);
}

/** Especies con una segunda megaevolución, la Z */
export const Z_MEGAS = ['Absol', 'Garchomp', 'Lucario'];

/** Las formas Mega a las que puede cambiar una ficha */
export function megaForms(m: Ficha, itemsKnown: boolean): string[] {
  const n = s(m.name).trim();
  if (/-mega(-[xyz])?$/i.test(n) || !showsMega(m, itemsKnown)) return [];
  const base = n.replace(/-(f|m|male|female|curly|droopy|stretchy|eternal)$/i, ''), stone = slug(m.item).match(/ite([xyz])$/);
  if (stone) return [base + '-Mega-' + stone[1].toUpperCase()];
  if (Z_MEGAS.some((x) => slug(x) === slug(base))) return slug(m.item).endsWith('ite') ? [base + '-Mega'] : [base + '-Mega', base + '-Mega-Z'];
  return ['charizard', 'mewtwo', 'raichu'].includes(slug(base)) ? [base + '-Mega-X', base + '-Mega-Y'] : [base + '-Mega'];
}

// ---------- Tipos ----------

export function typesOf(name: string): string[] {
  const n = s(name).trim().toLowerCase().replace(/['’.]/g, '').replace(/\s+/g, '-').replace(/-(f|m)$/, ''),
    m = n.match(/^(.+)-mega(-[xyz])?$/);
  if (!m) return SPECIES_TYPES.get(n) || [];
  if (MEGA_TYPES.has(n)) return MEGA_TYPES.get(n)!;
  // una forma Z sin tipos propios, o un Charizard/Mewtwo Mega sin letra, se queda sin tipos
  if (m[2] === '-z' || m[1] === 'charizard' || m[1] === 'mewtwo') return [];
  return MEGA_TYPES.get(m[1]) || SPECIES_TYPES.get(m[1]) || [];
}

/** ¿Este color de fondo necesita texto oscuro? */
export const darkText = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2;
};

export const typeLabel = (k: string) => TYPES[k][0];
export const typeColor = (k: string) => TYPES[k][1];

/** Las formas Mega cuentan como su especie (para el uso por entrenador) */
export const baseName = (n: string) => n.replace(/-mega(-[xyz])?$/i, '');

/** Las formas Mega y estéticas cuentan como su especie (para las estadísticas de Pokémon) */
export const speciesName = (n: string) => {
  const base = s(n).trim().replace(/-(f|m)$/i, '').replace(/-mega(-[xyz])?$/i, '').replace(/-masterpiece$/i, '');
  return slug(base) === 'floette' ? 'Floette-Eternal' : base;
};
