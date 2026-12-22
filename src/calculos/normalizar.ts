// Convierte lo leído de un archivo de contenido/torneos/ en un Torneo completo, con valores por defecto.
import type { Torneo } from './tipos';

const txt = (v: unknown) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
const lista = (v: unknown) => (Array.isArray(v) ? v.map(txt) : []);

export function aTorneo(id: string, d: Record<string, any>): Torneo {
  const partidas: Torneo['partidas'] = [], pendientes: Torneo['pendientes'] = [];
  (d.partidas || []).forEach((p: any) => {
    const x = { ronda: txt(p.ronda), a: txt(p.a), b: txt(p.b) };
    if (p.res === 'pendiente') pendientes.push({ ...x, tras: partidas.length });
    else partidas.push({ ...x, res: p.res });
  });
  return {
    id,
    nombre: txt(d.nombre),
    fecha: d.fecha instanceof Date ? d.fecha.toISOString().slice(0, 10) : txt(d.fecha),
    categoria: txt(d.categoria),
    estado: d.estado,
    formato: txt(d.formato),
    modalidad: txt(d.modalidad),
    parejas: d.parejas === true,
    desempateGrupos: d.desempateGrupos,
    desempateSuizo: d.desempateSuizo,
    portada: d.portada || undefined,
    sinopsis: txt(d.sinopsis),
    campeon: txt(d.campeon),
    subcampeon: txt(d.subcampeon),
    participantes: lista(d.participantes),
    grupos: lista(d.grupos),
    partidas,
    pendientes,
    equipos: (d.equipos || []).map((e: any) => ({ jugador: txt(e.jugador), enlace: txt(e.enlace), equipo: txt(e.equipo) })),
    videos: Object.fromEntries(Object.entries(d.videos || {}).map(([k, v]: [string, any]) => [k, { url: txt(v?.url), repeticiones: lista(v?.repeticiones) }])),
    notas: txt(d.notas),
  };
}
