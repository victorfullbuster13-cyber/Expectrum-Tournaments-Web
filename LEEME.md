# Expectrum Web: estructura del proyecto

Exportación del 1 de diciembre de 2026. Los cambios que se hagan en la web después no están incluidos.

## Carpetas

```
expectrum-web/
├── LEEME.md                         Este documento
├── codigo/
│   ├── index.html                   La web publicada: HTML, CSS y JavaScript en un archivo
│   └── copias/
│       └── diseno-anterior-v44.txt  Copia guardada de un diseño anterior (la web no la usa)
└── datos/                           Un archivo JSON por colección de la base de datos
    ├── torneos.json                 25 torneos
    ├── entrenadores.json            53 fichas de entrenador
    ├── sprites.json                 418 imágenes de Pokémon subidas a la web
    ├── portadas.json                25 portadas de torneo
    ├── videos.json                  64 registros de vídeos y repeticiones
    ├── temporadas.json              4 clasificaciones por temporada
    ├── historia.json                0 apartados guardados
    └── redes.json                   2 enlaces de X
```

## Cómo están organizados los datos

Cada JSON es un objeto `{ "identificador": { campos } }`.
Las imágenes van dentro del JSON como texto (`data:image/...;base64,...`).
No todos los registros tienen todos los campos.

| Colección | Identificador | Campos |
|---|---|---|
| torneos | automático | nombre, categoria, fecha (AAAA-MM-DD), estado, formato, modalidad, participantes, grupos, campeon, subcampeon, notas, equipos, partidas; opcionales: parejas, puntos, desempateSuizo, desempateGrupos, sinopsis |
| entrenadores | automático | nombre, foto, x; opcionales: bio, fondo |
| sprites | nombre del Pokémon simplificado | nombre, img |
| portadas | el mismo que su torneo | img |
| videos | torneo__fase__rival1-rival2 | url, repeticiones (lista) |
| temporadas | automático | nombre, tabla; opcional: anio |
| historia | automático | apartados de la pestaña Historia |
| redes | automático | nombre, x, orden |

Dentro de cada torneo:

- `participantes`: un nombre por línea. En torneos por parejas (`parejas: true`), cada línea es `A & B`.
- `grupos`: una línea por grupo, con el formato `A: nombre1, nombre2`.
- `equipos`: lista de `{ jugador, equipo, enlace }`. `equipo` es el texto del equipo (formato Showdown o un Pokémon por línea).
- `partidas`: lista de `{ ronda, a, b, res }`. `res` es `a`, `b` o `empate`. `ronda` incluye fase y marcador, por ejemplo `Grupo A, ronda 1 (2-0)` o `Final (2-1)`; el marcador se escribe con la cifra del ganador primero.

Las estadísticas (entrenadores, finales, Hall de la Fama, uso de Pokémon) se calculan a partir de estos datos.
La clasificación por temporada se escribe aparte, en `temporadas`.

## Dependencias y alojamiento

- No usa librerías ni necesita compilación. Carga las fuentes desde Google Fonts.
- Usa funciones de las páginas publicadas en Claude: `window.claude.use('db')` para los datos y `window.claude.use('user')` para saber quién puede editar.
- En la web actual, leer requiere acceso a la página y escribir requiere permiso de edición.
- Fuera de Claude, este paquete no funciona tal cual. Hay que:
  1. Sustituir esas dos funciones por una base de datos y un sistema de usuarios propios, con reglas de escritura en el servidor.
  2. Importar los archivos de `datos/` en esa base de datos.
  3. Añadir a `index.html` la estructura básica: doctype, codificación UTF-8, etiqueta viewport y estilos base.
- No se incluye un programa de importación.

## Antes de compartirlo

El paquete contiene datos de otras personas (nombres, fotos de perfil, cuentas de X y textos de perfil). Compártelo solo con quien deba tenerlos.
