import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import pwa from './scripts/build-pwa.mjs';

export default defineConfig({
  site: process.env.SITE_URL ?? process.env.URL ?? 'https://bhargav-v-portfolio.windymural8.chatgpt.site',
  integrations: [svelte(), pwa()],
  output: 'static',
  trailingSlash: 'always'
});
