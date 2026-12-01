import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

export default defineConfig({
  site: process.env.SITE_URL ?? process.env.URL ?? 'https://bhargav-v-portfolio.windymural8.chatgpt.site',
  integrations: [svelte()],
  output: 'static',
  trailingSlash: 'always'
});
