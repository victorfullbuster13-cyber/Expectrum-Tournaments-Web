// Describe cómo debe ser cada archivo de la carpeta contenido/.
// Si un archivo no cumple estas reglas, la web no se genera y Astro dice qué archivo y qué campo fallan.
import fs from 'node:fs';
import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';
import YAML from 'yaml';
import { rondaKO } from './calculos/fases';

const existeImagen = (carpeta: string) => (nombre: string) => fs.existsSync(`public/imagenes/${carpeta}/${nombre}`);

// Las fechas se escriben AAAA-MM-DD
const fecha = z.preprocess(
  (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe ser AAAA-MM-DD, por ejemplo 2025-01-18'),
);
const texto = z.preprocess((v) => (v == null ? '' : typeof v === 'number' ? String(v) : v), z.string());
const listaTextos = z.array(texto).default([]);

const partida = z
  .object({
    ronda: texto.default(''),
    a: texto,
    b: texto,
    res: z.enum(['a', 'b', 'empate', 'pendiente'], { error: 'res debe ser a, b, empate o pendiente' }),
  })
  .refine((p) => p.a.trim() && p.b.trim() && p.a.trim().toLowerCase() !== p.b.trim().toLowerCase(), {
    message: 'Cada combate necesita dos jugadores distintos',
  })
  .refine((p) => p.res !== 'pendiente' || rondaKO(p.ronda) >= 0, {
    message: 'Solo los cruces del cuadro eliminatorio pueden estar pendientes (Cuartos de final, Semifinal, Final…)',
  });

const torneos = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './contenido/torneos' }),
  schema: z.object({
    nombre: z.string().min(1, 'Falta el nombre del torneo'),
    fecha: fecha.optional(),
    categoria: z.enum(['', 'Veladas', 'Expectrum: Festival of Champions']).default(''),
    estado: z.enum(['Planificado', 'En curso', 'Finalizado', 'Cancelado']),
    formato: texto.default(''),
    modalidad: texto.default(''),
    parejas: z.boolean().default(false),
    puntos: z.record(z.string(), z.number()).optional(),
    desempateGrupos: z.enum(['diferencia']).optional(),
    desempateSuizo: z.enum(['directo']).optional(),
    portada: z.string().refine(existeImagen('portadas'), 'No existe esa imagen en public/imagenes/portadas/').optional(),
    sinopsis: texto.default(''),
    campeon: texto.default(''),
    subcampeon: texto.default(''),
    participantes: listaTextos,
    grupos: listaTextos,
    partidas: z.array(partida).default([]),
    equipos: z
      .array(z.object({ jugador: texto, enlace: texto.default(''), equipo: texto.default('') }))
      .default([]),
    videos: z
      .record(z.string(), z.object({ url: texto.default(''), repeticiones: listaTextos }))
      .default({}),
    notas: texto.default(''),
  }),
});

const entrenadores = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './contenido/entrenadores' }),
  schema: z.object({
    nombre: z.string().min(1),
    x: texto.default(''),
    foto: z.string().refine(existeImagen('entrenadores'), 'No existe esa imagen en public/imagenes/entrenadores/').optional(),
    fondo: z.string().refine(existeImagen('entrenadores'), 'No existe esa imagen en public/imagenes/entrenadores/').optional(),
    bio: texto.default(''),
  }),
});

const temporadas = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './contenido/temporadas' }),
  schema: z.object({
    nombre: z.string().min(1),
    anio: texto.default(''),
    tabla: listaTextos,
  }),
});

const historia = defineCollection({
  loader: glob({ pattern: '*.md', base: './contenido/historia' }),
  schema: z.object({
    titulo: z.string().min(1),
    orden: z.number().default(100),
    /** Cargo que se muestra en cada ficha (Administrador, Creador…) */
    rol: texto.default(''),
    /** Entrenadores que se presentan con su foto, encabezado y biografía */
    entrenadores: listaTextos,
  }),
});

const redes = defineCollection({
  loader: file('./contenido/redes.yaml', {
    parser: (t) => (YAML.parse(t) || []).map((r: Record<string, unknown>, i: number) => ({ id: String(i), orden: i, ...r })),
  }),
  schema: z.object({ nombre: z.string().min(1), x: z.string().min(1), imagen: z.string().optional(), orden: z.number() }),
});

export const collections = { torneos, entrenadores, temporadas, historia, redes };
