// Configuración de Astro: la web se genera como páginas estáticas en la carpeta dist/.
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Publicada en GitHub Pages: https://victorfullbuster13-cyber.github.io/Expectrum-Tournaments-Web/
  site: 'https://victorfullbuster13-cyber.github.io',
  base: '/Expectrum-Tournaments-Web/',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
