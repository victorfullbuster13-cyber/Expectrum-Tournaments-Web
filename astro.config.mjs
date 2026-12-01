// Configuración de Astro: la web se genera como páginas estáticas en la carpeta dist/.
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Cuando tengas la dirección definitiva, ponla aquí (por ejemplo https://expectrum.pages.dev)
  // site: 'https://expectrum.pages.dev',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
