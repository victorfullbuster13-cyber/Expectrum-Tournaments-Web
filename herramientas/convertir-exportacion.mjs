// Programa de un solo uso: convierte la exportación de Claude (carpeta datos/)
// al formato nuevo: un archivo YAML por torneo, entrenador y temporada,
// y las imágenes como archivos de imagen normales en public/imagenes/.
// Ya se usó una vez. Solo hace falta si se vuelve a exportar la web desde Claude.
//
// Uso:  copia la exportación en datos/ y ejecuta  npm run convertir -- --sobrescribir
// ¡Cuidado! Borra y vuelve a crear contenido/ y public/imagenes/: se pierden los cambios hechos a mano.

import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const RAIZ = path.resolve(import.meta.dirname, '..');
const DATOS = path.join(RAIZ, 'datos');
const CONTENIDO = path.join(RAIZ, 'contenido');
const IMAGENES = path.join(RAIZ, 'public', 'imagenes');

const leer = (nombre) => JSON.parse(fs.readFileSync(path.join(DATOS, nombre + '.json'), 'utf8'));
const texto = (v) => (typeof v === 'string' ? v : '');

// "Hoenn Cup" -> "hoenn-cup"
const nombreArchivo = (n) =>
  texto(n).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'sin-nombre';

// Evita que dos registros acaben con el mismo nombre de archivo
const unico = (usados, base) => {
  let n = base, i = 2;
  while (usados.has(n)) n = base + '-' + i++;
  usados.add(n);
  return n;
};

const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg' };
// Guarda una imagen "data:image/...;base64,..." como archivo y devuelve su nombre
function guardarImagen(dataUrl, carpeta, base) {
  const m = texto(dataUrl).match(/^data:([^;]+);base64,(.*)$/s);
  if (!m) return '';
  const ext = EXT[m[1]] || 'bin';
  const archivo = base + '.' + ext;
  fs.mkdirSync(path.join(IMAGENES, carpeta), { recursive: true });
  fs.writeFileSync(path.join(IMAGENES, carpeta, archivo), Buffer.from(m[2], 'base64'));
  return archivo;
}

// Quita espacios al final de cada línea (los equipos de Showdown traen "  " de sobra)
const limpiarLineas = (t) => texto(t).replace(/\r\n/g, '\n').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').trim();
const lineas = (t) => texto(t).split('\n').map((x) => x.trim()).filter(Boolean);

function escribirYaml(carpeta, nombre, datos) {
  const dir = path.join(CONTENIDO, carpeta);
  fs.mkdirSync(dir, { recursive: true });
  const doc = new YAML.Document(datos);
  // Cada combate en una sola línea: - { ronda: Final (2-1), a: Ana, b: Luis, res: a }
  YAML.visit(doc, {
    Pair(_, par) {
      if (YAML.isScalar(par.key) && par.key.value === 'partidas' && YAML.isSeq(par.value)) par.value.items.forEach((m) => (m.flow = true));
    },
  });
  fs.writeFileSync(path.join(dir, nombre + '.yaml'), doc.toString({ lineWidth: 0, blockQuote: 'literal' }));
}

// Quita campos vacíos para que los archivos sean más cortos
const sinVacios = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== undefined && v !== null && !(Array.isArray(v) && !v.length)));

// ---------- Seguro y limpieza previa ----------
if (!fs.existsSync(DATOS)) {
  console.error('No existe la carpeta datos/ con la exportación de Claude. No se ha hecho nada.');
  process.exit(1);
}
if (fs.existsSync(CONTENIDO) && !process.argv.includes('--sobrescribir')) {
  console.error('Ya existe contenido/. Este programa lo borraría entero. Si de verdad quieres sustituirlo, ejecuta:  npm run convertir -- --sobrescribir');
  process.exit(1);
}
const historiaManual = path.join(CONTENIDO, 'historia');
const historiaGuardada = fs.existsSync(historiaManual) ? fs.readdirSync(historiaManual).map((f) => [f, fs.readFileSync(path.join(historiaManual, f))]) : [];
for (const d of [CONTENIDO, IMAGENES]) fs.rmSync(d, { recursive: true, force: true });

// ---------- Torneos (con sus portadas y vídeos) ----------
const torneos = leer('torneos');
const portadas = leer('portadas');
const videos = leer('videos');
const usadosT = new Set();
const idATorneo = new Map();

const ordenados = Object.entries(torneos).sort((a, b) => texto(a[1].fecha).localeCompare(texto(b[1].fecha)));
for (const [id, t] of ordenados) {
  const nombre = unico(usadosT, nombreArchivo(t.nombre));
  idATorneo.set(id, nombre);
}

for (const [id, t] of ordenados) {
  const nombre = idATorneo.get(id);
  const portada = portadas[id] ? guardarImagen(portadas[id].img, 'portadas', nombre) : '';

  const susVideos = {};
  for (const [clave, v] of Object.entries(videos)) {
    if (!clave.startsWith(id + '__')) continue;
    const resto = clave.slice(id.length + 2);
    const entrada = sinVacios({ url: texto(v.url).trim(), repeticiones: (v.repeticiones || []).filter(Boolean) });
    if (Object.keys(entrada).length) susVideos[resto] = entrada;
  }

  const datos = sinVacios({
    nombre: texto(t.nombre).trim(),
    fecha: texto(t.fecha),
    categoria: texto(t.categoria),
    estado: texto(t.estado),
    formato: texto(t.formato),
    modalidad: texto(t.modalidad),
    parejas: t.parejas === true ? true : undefined,
    puntos: t.puntos,
    desempateGrupos: t.desempateGrupos,
    desempateSuizo: t.desempateSuizo,
    portada,
    sinopsis: limpiarLineas(t.sinopsis),
    campeon: texto(t.campeon).trim(),
    subcampeon: texto(t.subcampeon).trim(),
    participantes: lineas(t.participantes),
    grupos: lineas(t.grupos),
    partidas: (t.partidas || []).map((p) => ({ ronda: texto(p.ronda).trim(), a: texto(p.a).trim(), b: texto(p.b).trim(), res: texto(p.res) })),
    equipos: (t.equipos || []).map((e) => sinVacios({ jugador: texto(e.jugador).trim(), enlace: texto(e.enlace).trim(), equipo: limpiarLineas(e.equipo) })),
    videos: Object.keys(susVideos).length ? susVideos : undefined,
    notas: limpiarLineas(t.notas),
  });
  escribirYaml('torneos', nombre, datos);
}

// Vídeos cuyo torneo ya no existe
const huerfanos = Object.keys(videos).filter((k) => !idATorneo.has(k.split('__')[0]));
if (huerfanos.length) console.warn('Vídeos sin torneo (no se convierten):', huerfanos);
const portadasSueltas = Object.keys(portadas).filter((k) => !idATorneo.has(k));
if (portadasSueltas.length) console.warn('Portadas sin torneo (no se convierten):', portadasSueltas);

// ---------- Entrenadores ----------
const usadosE = new Set();
for (const e of Object.values(leer('entrenadores')).sort((a, b) => texto(a.nombre).localeCompare(texto(b.nombre), 'es'))) {
  const nombre = unico(usadosE, nombreArchivo(e.nombre));
  escribirYaml('entrenadores', nombre, sinVacios({
    nombre: texto(e.nombre).trim(),
    x: texto(e.x).trim(),
    foto: guardarImagen(e.foto, 'entrenadores', nombre),
    fondo: guardarImagen(e.fondo, 'entrenadores', nombre + '-fondo'),
    bio: limpiarLineas(e.bio),
  }));
}

// ---------- Sprites: solo imágenes; el nombre del archivo es la clave del Pokémon ----------
const sprites = leer('sprites');
const nombresSprites = {};
for (const [clave, sp] of Object.entries(sprites)) {
  guardarImagen(sp.img, 'sprites', clave);
  nombresSprites[clave] = texto(sp.nombre);
}

// ---------- Temporadas ----------
const usadosS = new Set();
for (const t of Object.values(leer('temporadas'))) {
  escribirYaml('temporadas', unico(usadosS, nombreArchivo(t.nombre)), sinVacios({
    nombre: texto(t.nombre).trim(),
    anio: texto(t.anio),
    tabla: lineas(t.tabla),
  }));
}

// ---------- Redes ----------
const redes = Object.values(leer('redes')).sort((a, b) => (a.orden || 0) - (b.orden || 0)).map((r) => ({ nombre: texto(r.nombre).trim(), x: texto(r.x).trim() }));
escribirYaml('.', 'redes', redes);

// ---------- Historia ----------
const historia = Object.entries(leer('historia'));
// Los apartados de historia son archivos .md (texto normal con un encabezado)
fs.mkdirSync(historiaManual, { recursive: true });
for (const [f, buf] of historiaGuardada) fs.writeFileSync(path.join(historiaManual, f), buf);
// los tres apartados fijos de la web original van siempre primero
const FIJOS = { historia: ['Historia del servidor', 1], administradores: ['Administradores', 2], creadores: ['Creadores', 3] };
for (const [id, h] of historia) {
  const titulo = texto(h.titulo).trim() || FIJOS[id]?.[0] || id;
  const orden = FIJOS[id]?.[1] ?? (Number(h.orden) || 100);
  fs.writeFileSync(path.join(historiaManual, id + '.md'), `---\ntitulo: ${JSON.stringify(titulo)}\norden: ${orden}\n---\n${limpiarLineas(h.texto)}\n`);
}

console.log(`Convertidos: ${idATorneo.size} torneos, ${usadosE.size} entrenadores, ${Object.keys(sprites).length} sprites, ${usadosS.size} temporadas, ${redes.length} redes, ${historia.length} apartados de historia.`);
