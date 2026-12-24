// Packs the whole game into one HTML file that needs no server and no internet.
// node tools/make-single-file.mjs   ->   share/Krampus-Christmas-Stronghold.html
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const { buildSync } = createRequire(new URL('../tests/', import.meta.url))('esbuild');
const root = new URL('../', import.meta.url).pathname, read = f => readFileSync(`${root}game/${f}`), data = (f, type) => `data:${type};base64,${read(f).toString('base64')}`;
const js = buildSync({ entryPoints: [`${root}game/js/game.js`], bundle: true, minify: true, format: 'iife', target: 'es2021', write: false }).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = read('style.css').toString().replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(${data(f, 'font/woff2')})`);
const licences = ['lib/three.LICENSE', 'fonts/Fredoka-OFL.txt', 'fonts/MountainsOfChristmas-LICENSE.txt'].map(f => `${f}\n\n${read(f)}`).join('\n\n');
if (/--!?>|<!--/.test(licences)) throw new Error('a licence text would break the HTML comment');
const html = read('index.html').toString()
  .replace(/<!DOCTYPE html>/i, m => `${m}\n<!--\nThis file includes three.js and two fonts. Their licences:\n\n${licences}\n-->`)
  .replace(/href="icon\.png"/g, () => `href="${data('icon.png', 'image/png')}"`)
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`)
  .replace('<script type="module" src="js/game.js"></script>', () => `<script>${js}</script>`);
if (/(src|href)="(?!data:)/.test(html.replace(/<script>[\s\S]*<\/script>/, ''))) throw new Error('something still points at another file');
mkdirSync(`${root}share`, { recursive: true }); writeFileSync(`${root}share/Krampus-Christmas-Stronghold.html`, html); console.log(`game: ${(html.length / 1e6).toFixed(1)} MB`);
