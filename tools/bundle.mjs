// Stamps index.html with a version, so browsers never mix old and new files, then builds wildkin.html, the whole game in one file. Needs esbuild: npm i --no-save esbuild
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const files = readdirSync(root + 'js').filter((f) => f.endsWith('.js')).sort(), sum = createHash('sha256').update(readFileSync(root + 'style.css'));
for (const f of files) sum.update(readFileSync(root + 'js/' + f));
const v = sum.digest('hex').slice(0, 8), imports = { three: './vendor/three.module.min.js', 'three/addons/': './vendor/addons/' };
for (const f of files) imports[`./js/${f}`] = `./js/${f}?v=${v}`;
writeFileSync(root + 'index.html', readFileSync(root + 'index.html', 'utf8')
  .replace(/<meta name="version"[^>]*>/, `<meta name="version" content="${v}">`)
  .replace(/href="style\.css[^"]*"/, `href="style.css?v=${v}"`)
  .replace(/<script type="importmap">.*?<\/script>/s, `<script type="importmap">${JSON.stringify({ imports })}</script>`)
  .replace(/src="\.\/js\/main\.js[^"]*"/, `src="./js/main.js?v=${v}"`));
const vendor = { name: 'vendor', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: root + 'vendor/three.module.min.js' }));
  b.onResolve({ filter: /^three\/addons\// }, (a) => ({ path: root + 'vendor/addons/' + a.path.slice(13) }));
} };
const out = await build({ entryPoints: [root + 'js/main.js'], bundle: true, minify: true, format: 'iife', write: false, plugins: [vendor], target: 'es2022', legalComments: 'inline' });
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync(root + 'index.html', 'utf8')
  .replace(/<link rel="stylesheet" href="style\.css[^"]*">/, () => `<style>\n${readFileSync(root + 'style.css', 'utf8')}\n</style>`)
  .replace(/<script type="importmap">.*?<\/script>\n?/s, '')
  .replace(/<script type="module" src="\.\/js\/main\.js[^"]*"><\/script>/, () => `<script>${js}</script>`);
writeFileSync(root + 'wildkin.html', html);
console.log(`wildkin.html ${(html.length / 1e6).toFixed(2)} MB`);
