import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export default function pwa() {
  return {
    name: 'portfolio-pwa',
    hooks: {
      'astro:build:done': async ({ dir, pages }) => {
        const worker = await readFile(new URL('../src/service-worker.js', import.meta.url), 'utf8');
        const files = new Map([
          ['/offline.html', 'offline.html'],
          ['/manifest.webmanifest', 'manifest.webmanifest']
        ]);

        for (const { pathname } of pages) {
          const directory = pathname.replace(/^\/+|\/+$/g, '');
          const route = directory ? `/${directory}/` : '/';
          files.set(route, `${route.slice(1)}index.html`);
        }

        for (const folder of ['_astro', 'assets']) {
          const entries = await readdir(new URL(`${folder}/`, dir), { recursive: true, withFileTypes: true });
          const root = fileURLToPath(dir);
          for (const entry of entries) {
            if (!entry.isFile()) continue;
            const path = relative(root, join(entry.parentPath, entry.name))
              .split(sep).map(encodeURIComponent).join('/');
            files.set(`/${path}`, path);
          }
        }

        const hash = createHash('sha256').update(worker);
        const urls = [...files.keys()].sort();
        for (const url of urls) {
          const content = await readFile(new URL(files.get(url), dir));
          hash.update(JSON.stringify([url, content.length])).update(content);
        }

        const version = hash.digest('hex').slice(0, 16);
        const config = `const VERSION = ${JSON.stringify(version)};\nconst PRECACHE = ${JSON.stringify(urls, null, 2)};\n`;
        await writeFile(new URL('sw.js', dir), config + worker);
      }
    }
  };
}
