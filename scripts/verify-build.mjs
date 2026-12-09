import assert from 'node:assert/strict';
import { access, readdir, readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const dist = new URL('../dist/', import.meta.url);
const read = (path) => readFile(new URL(path, dist), 'utf8');
const pages = {
  '/': 'index.html',
  '/work/': 'work/index.html',
  '/contact/': 'contact/index.html',
  '/gallery/': 'gallery/index.html',
  '/game/': 'game/index.html'
};
const publicCards = { '/': 'about', '/work/': 'work', '/contact/': 'contact' };
const configuredSite = process.env.SITE_URL ?? process.env.URL;
const projectDirectory = new URL('../src/content/projects/', import.meta.url);
const projectFiles = (await readdir(projectDirectory)).filter(name => name.endsWith('.md'));
const gallery = JSON.parse(await readFile(new URL('../src/data/gallery.json', import.meta.url), 'utf8'));
const game = JSON.parse(await readFile(new URL('../src/data/game.json', import.meta.url), 'utf8'));
const contact = JSON.parse(await readFile(new URL('../src/data/contact.json', import.meta.url), 'utf8'));
const site = JSON.parse(await readFile(new URL('../src/data/site.json', import.meta.url), 'utf8'));

function attribute(markup, name, value, key = 'content') {
  const tag = markup.match(new RegExp(`<[^>]*\\b${name}="${value}"[^>]*>`))?.[0];
  return tag?.match(new RegExp(`\\b${key}="([^"]*)"`))?.[1];
}

async function verifyLocalReferences(html, route) {
  const urls = [...html.matchAll(/<(?:a|img|link|script)\b[^>]*?\b(?:href|src)="(\/(?!\/)[^"]*)"[^>]*>/g)];
  for (const [, target] of urls) {
    const pathname = new URL(target, 'https://example.invalid').pathname;
    const file = pathname.slice(1);
    try {
      await access(new URL(extname(pathname) ? file : `${file.replace(/\/$/, '') || '.'}/index.html`, dist));
    } catch {
      assert.fail(`${route}: missing build output for ${target}`);
    }
  }
}

for (const [route, file] of Object.entries(pages)) {
  const html = await read(file);
  assert.ok(html.startsWith('<!DOCTYPE html>'), `${route}: expected static HTML`);
  assert.ok(attribute(html, 'name', 'description'), `${route}: missing description`);
  assert.equal(attribute(html, 'rel', 'manifest', 'href'), '/manifest.webmanifest');
  assert.equal(attribute(html, 'rel', 'apple-touch-icon', 'sizes'), '180x180');
  const canonical = new URL(attribute(html, 'rel', 'canonical', 'href'));
  assert.equal(canonical.pathname, route, `${route}: wrong canonical path`);
  if (configuredSite) assert.equal(canonical.origin, new URL(configuredSite).origin);
  if (publicCards[route]) {
    const image = new URL(attribute(html, 'property', 'og:image'));
    const card = site.pages[publicCards[route]].social;
    assert.equal(image.href, new URL(card.image, canonical.origin).href);
    assert.equal(attribute(html, 'name', 'twitter:card'), 'summary_large_image');
    if (image.origin === canonical.origin) await access(new URL(image.pathname.slice(1), dist));
    assert.match(html, /data-portrait-game hidden/);
  }
  await verifyLocalReferences(html, route);
}

const about = await read(pages['/']);
assert.match(about, /<scratch-portrait\b/);

const work = await read(pages['/work/']);
for (const project of projectFiles) {
  assert.ok(work.includes(`id="${project.slice(0, -3)}"`), `Missing project ${project}`);
}
assert.equal((work.match(/class="project" id=/g) ?? []).length, projectFiles.length);

const contacts = await read(pages['/contact/']);
assert.equal((contacts.match(/class="contact-card"/g) ?? []).length, contact.links.length);
assert.ok(contacts.includes(`mailto:${contact.email.address}`));

const galleryHtml = await read(pages['/gallery/']);
assert.equal(attribute(galleryHtml, 'name', 'robots'), 'noindex');
assert.match(galleryHtml, /location\.replace\(/);
assert.equal((galleryHtml.match(/class="gallery-image"/g) ?? []).length, gallery.images.length);

const gameHtml = await read(pages['/game/']);
assert.ok(gameHtml.includes(`<title>${site.name} · ${game.label}</title>`));
assert.ok(gameHtml.includes(`class="lanternline-home" href="/" aria-label="Portfolio home"`));
assert.ok(gameHtml.includes(`class="lanternline-avatar" src="${site.navigationAvatar}" alt=""`));
assert.doesNotMatch(gameHtml, /Back to portfolio/);
for (const control of ['left', 'right', 'jump', 'attack']) {
  assert.ok(gameHtml.includes(`data-control="${control}"`));
}

const headers = await read('_headers');
assert.match(headers, /\/_astro\/\*\n\s+Cache-Control: public, max-age=31536000, immutable/);
assert.match(headers, /\/sw\.js\n\s+Cache-Control: no-cache/);

const manifest = JSON.parse(await read('manifest.webmanifest'));
assert.equal(manifest.start_url, '/');
assert.equal(manifest.scope, '/');
assert.equal(manifest.display, 'standalone');
const worker = await read('sw.js');
const precache = JSON.parse(worker.match(/^const PRECACHE = (\[[\s\S]*?\]);/m)?.[1] ?? 'null');
for (const route of [...Object.keys(pages), '/offline.html', '/manifest.webmanifest']) {
  assert.ok(precache.includes(route), `Missing offline route ${route}`);
}
for (const [size, purpose] of [[192, 'any'], [512, 'any'], [512, 'maskable']]) {
  const icon = manifest.icons.find((entry) => entry.sizes === `${size}x${size}` && entry.purpose === purpose);
  assert.ok(icon && precache.includes(icon.src), `Missing ${size}px ${purpose} app icon`);
  const png = await readFile(new URL(icon.src.slice(1), dist));
  assert.equal(png.readUInt32BE(16), size);
  assert.equal(png.readUInt32BE(20), size);
}

console.log(`Verified ${Object.keys(pages).length} static routes, local links and assets, ${projectFiles.length} projects, social previews, Netlify caching, and PWA output.`);
