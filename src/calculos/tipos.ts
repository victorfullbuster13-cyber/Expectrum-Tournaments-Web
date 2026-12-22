// Forma de los datos con los que trabajan los cálculos.
// Coincide con los campos de los archivos de contenido/ (ver LEEME.md).

export type Resultado = 'a' | 'b' | 'empate';

export interface Partida {
  ronda: string;
  a: string;
  b: string;
  res: Resultado;
}

/** Un cruce del cuadro que aún no se ha jugado. Va aparte de las partidas para que no cuente en ninguna estadística. */
export interface Pendiente {
  ronda: string;
  a: string;
  b: string;
  /** Cuántas partidas jugadas hay escritas antes que él: conserva su sitio en el cuadro */
  tras: number;
}

export interface EquipoRegistrado {
  jugador: string;
  enlace: string;
  /** Texto del equipo: exportado de Showdown o un Pokémon por línea */
  equipo: string;
}

export interface Video {
  url: string;
  repeticiones: string[];
}

export interface Torneo {
  /** Nombre del archivo, sin .yaml. También es la dirección de su página. */
  id: string;
  nombre: string;
  fecha: string;
  categoria: string;
  estado: 'Planificado' | 'En curso' | 'Finalizado' | 'Cancelado';
  formato: string;
  modalidad: string;
  parejas: boolean;
  desempateGrupos?: 'diferencia';
  desempateSuizo?: 'directo';
  portada?: string;
  sinopsis: string;
  campeon: string;
  subcampeon: string;
  participantes: string[];
  grupos: string[];
  partidas: Partida[];
  pendientes: Pendiente[];
  equipos: EquipoRegistrado[];
  /** Clave: "fase__jugadora-jugadorb", como en la exportación original */
  videos: Record<string, Video>;
  notas: string;
}

export interface Perfil {
  id: string;
  nombre: string;
  x: string;
  foto?: string;
  fondo?: string;
  bio: string;
}

export interface Temporada {
  id: string;
  nombre: string;
  anio: string;
  tabla: string[];
}
