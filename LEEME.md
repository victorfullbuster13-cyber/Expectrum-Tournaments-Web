# Torneos Expectrum

Web estática de los torneos de Expectrum. Los datos son archivos de texto en `contenido/`.
Una herramienta llamada **Astro** lee esos archivos y fabrica todas las páginas de la web,
que luego se suben a un alojamiento gratuito. No hay base de datos ni servidor propio.

## Qué hay en cada carpeta

```
expectrum-web/
├── LEEME.md            Este documento
├── contenido/          LO QUE SE EDITA PARA AÑADIR O CAMBIAR INFORMACIÓN
│   ├── torneos/        Un archivo .yaml por torneo
│   ├── entrenadores/   Un archivo .yaml por entrenador (foto, fondo, cuenta de X, curiosidades)
│   ├── temporadas/     Una clasificación por temporada
│   ├── historia/       Los apartados de la pestaña Historia (texto normal, .md)
│   └── redes.yaml      Las cuentas de X que salen arriba
├── public/imagenes/    Imágenes: sprites/ (Pokémon), portadas/ (torneos), entrenadores/
├── plantillas/         Plantilla de torneo para copiar y rellenar
├── src/                El código de la web
│   ├── pages/          Una plantilla por sección (Astro exige este nombre)
│   ├── componentes/    Piezas reutilizables: ficha de Pokémon, cuadro, tarjeta de torneo…
│   ├── calculos/       Clasificaciones, desempates y estadísticas, sin nada visual
│   ├── scripts/        El poco JavaScript que necesita el navegador
│   ├── estilos/        Colores y aspecto (global.css es el de la web original)
│   └── content.config.ts   Reglas que debe cumplir cada archivo de contenido/
├── pruebas/            Comprobaciones automáticas de los cálculos
└── herramientas/       Conversión de la exportación de Claude (ya usada; no hace falta)
```

## Preparar el ordenador (una sola vez)

1. Instala **Node.js** (versión LTS) desde nodejs.org y **Git** desde git-scm.com.
2. Abre una terminal en esta carpeta y ejecuta `npm install`.

## Tareas habituales

### Ver la web en tu ordenador mientras editas
```
npm run dev
```
Abre http://localhost:4321. Cada vez que guardas un archivo, la página se actualiza sola.

### Añadir un torneo
1. Copia `plantillas/torneo.yaml` en `contenido/torneos/` y cámbiale el nombre (por ejemplo `copa-de-invierno.yaml`).
   Ese nombre será su dirección: `/torneos/copa-de-invierno/`.
2. Rellena los campos. La plantilla explica cada uno.
3. Si tiene portada, guarda la imagen en `public/imagenes/portadas/` y escribe su nombre en `portada:`.

### Añadir un combate a un torneo
Añade una línea en `partidas:` del torneo:
```yaml
  - { ronda: "Semifinal (2-1)", a: Ana, b: Luis, res: a }
```
`res` es `a` si gana el primero, `b` si gana el segundo, o `empate`. El marcador va con la cifra del ganador primero.

Para anunciar un cruce del cuadro que aún no se ha jugado, escríbelo sin marcador y con `res: pendiente`. No cuenta en las estadísticas.
Cuando se juegue, añade el marcador y cambia `pendiente` por `a` o `b` en esa misma línea.

### Añadir o cambiar la foto de un entrenador
1. Guarda la imagen (cuadrada queda mejor) en `public/imagenes/entrenadores/`.
2. En `contenido/entrenadores/` abre (o crea) su archivo y escribe `foto: nombre-de-la-imagen.jpg`.
   El campo `fondo:` es la imagen apaisada de su cabecera.

### Añadir la imagen de un Pokémon
Guarda un PNG en `public/imagenes/sprites/` con el nombre del Pokémon en minúsculas, sin espacios ni guiones:
`garchomp.png`, `charizardmegax.png`, `rotomwash.png`.

### Añadir una temporada
Crea un archivo en `contenido/temporadas/`:
```yaml
nombre: EXPECTRUM 2027
anio: "2027"
tabla:
  - "Ana: 30"
  - "Luis: 25"
```

### Escribir en la pestaña Historia
Edita los archivos de `contenido/historia/`. Debajo de la segunda línea `---` va el texto normal.
Para un apartado nuevo, crea otro archivo `.md` con `titulo:` y `orden:`.

## Comprobaciones

- **Al generar la web**, cada archivo de `contenido/` se revisa. Si algo está mal (una fecha mal escrita,
  un resultado que no es `a`, `b` o `empate`, una imagen que no existe…), la web no se publica y se indica
  qué archivo y qué campo fallan.
- **`npm test`** ejecuta las pruebas:
  - `pruebas/equivalencia.test.ts` confirma que las clasificaciones, finales y estadísticas dan lo mismo que
    la web original (con una copia congelada de los torneos de diciembre de 2026).
  - `pruebas/reglas.test.ts` tiene ejemplos pequeños de cada regla (liga, suizo, grupos, equipos).
  - `pruebas/contenido.test.ts` avisa si un vídeo no corresponde a ningún combate (clave mal escrita).
- **`npm run build`** revisa el código y genera la web en `dist/`.

## Publicar la web (Cloudflare Pages, gratis)

1. Crea un repositorio **privado** en GitHub y sube este proyecto.
2. En Cloudflare, entra en *Workers & Pages → Crear → Pages → Conectar con Git* y elige el repositorio.
3. Configuración de compilación:
   - Comando de compilación: `npm run build`
   - Carpeta de salida: `dist`
4. A partir de ahí, cada cambio que guardes en GitHub (también desde su editor web) vuelve a publicar la web sola en un minuto.

Se recomienda Cloudflare Pages porque permite publicar desde un repositorio privado sin pagar.
GitHub Pages también sirve, pero con repositorio privado necesita un plan de pago.

## Lo que cambió respecto a la versión de Claude

- Ya no se edita desde la propia web: se editan los archivos de `contenido/` y se publica.
- Las imágenes son archivos normales, no texto dentro de los datos.
- Cada torneo, fase, combate y entrenador tiene su propia dirección web, que se puede compartir.
- La web original (un único `index.html`) y la exportación en JSON siguen guardadas en el historial de Git
  (primer cambio, «Estado inicial»).

## Antes de compartirlo o publicarlo

El proyecto contiene datos de otras personas (nombres, fotos de perfil, cuentas de X y textos de perfil).
Antes, solo veía la web quien tenía acceso a la página de Claude. **Una web publicada la puede ver cualquiera**:
conviene tener el visto bueno de los entrenadores o quitar lo que no quieran mostrar.
