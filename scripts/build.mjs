import {cp, mkdir, readdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

const base = '/LightX2V-Website/';
const pages = new Set(['index.html', 'en.html', 'weights.html', 'weights-en.html', 'history.html', 'history-en.html']);
const entry = await readFile('scripts/site-entry.js', 'utf8');
await mkdir('dist', {recursive:true});
await cp('public', 'dist', {recursive:true});

// The moving rows can expose a logo before a lazy image request finishes.
// Embed the small originals once per homepage. The loop clones them in memory.
async function inlineEcosystemLogos(html) {
  const logo = /<img\b[^>]*\bsrc="(assets\/ecosystem\/[\w.-]+\.(png|svg))"[^>]*>/g;
  const sources = new Map();
  for (const [, src, ext] of html.matchAll(logo)) {
    if (sources.has(src)) continue;
    const bytes = await readFile(path.join('public', src));
    const mime = ext === 'svg' ? 'image/svg+xml' : 'image/png';
    sources.set(src, 'data:'+mime+';base64,'+bytes.toString('base64'));
  }
  return html.replace(logo, (tag, src) =>
    tag.replace(src, sources.get(src)).replace(/\sloading="lazy"/, ''));
}

// Keep fragment links on the current page and resolve assets relative to its URL.
for (const page of pages) {
  const file = path.join('dist', page);
  let html = await readFile(file, 'utf8');
  if (page === 'index.html' || page === 'en.html') html = await inlineEcosystemLogos(html);
  const head = '<meta charset="UTF-8">';
  if (!html.includes(head)) throw new Error('Missing charset in '+page);
  await writeFile(file, html.replace(head, () => head+'\n <script>'+entry+'</script>'));
}

// Existing directory, QR links and legacy media still use root-relative paths.
async function adaptLegacyFiles(dir) {
  for (const item of await readdir(dir, {withFileTypes:true})) {
    const file = path.join(dir, item.name);
    const route = path.relative('dist', file);
    if (item.isDirectory()) {
      if (!['assets', 'archive'].includes(route)) await adaptLegacyFiles(file);
      continue;
    }
    if (pages.has(route) || !/\.(html|css|js)$/.test(route)) continue;
    if (['site.js', 'site.css', 'news.js', 'news-art.js', 'light.js', 'stats.js'].includes(route)) continue;
    let text = await readFile(file, 'utf8');
    if (route.endsWith('.html')) {
      text = text.replace(/<base\b[^>]*>/gi,'').replace(/(<head\b[^>]*>)/i,`$1<base href="${base}">`);
      if (/^(?:en\/)?community\.html$/.test(route)) {
        text = text.replace(/(<base\b[^>]*>)/i,`$1<script src="${base}language-preference.js?v=2"></script>`);
      }
      if (!/rel=["']icon/.test(text)) {
        text = text.replace(/(<base\b[^>]*>)/i,`$1<link rel="icon" href="${base}mark.svg">`);
      }
    }
    text = text.replace(/((?:href|src|poster)=["'])\/(?!\/|LightX2V-Website\/)/g,`$1${base}`)
      .replace(/(["'`])\/(?=(?:en\/|showcase-|milestones\.en\.json))/g,`$1${base}`)
      .replace(/location\.origin\s*\+\s*['"]\/['"]/g,`location.origin+'${base}'`)
      .replace(/url\((["']?)\/(?!\/|LightX2V-Website\/)/g,`url($1${base}`)
      .replace(/href="\/LightX2V-Website\/(en\/)?(community|sparks)"/g,'href="/LightX2V-Website/$1$2.html"');
    await writeFile(file, text);
  }
}
await adaptLegacyFiles('dist');

// Old links, including bookmarks and QR codes, retain their search and hash.
const redirects = {
  'en/index.html':'en.html',
  'sparks.html':'history.html', 'sparks/index.html':'history.html',
  'en/sparks.html':'history-en.html', 'en/sparks/index.html':'history-en.html',
  'community/index.html':'community.html', 'en/community/index.html':'en/community.html'
};
for (const [route, target] of Object.entries(redirects)) {
  const dest = base + target;
  const file = path.join('dist', route);
  await mkdir(path.dirname(file), {recursive:true});
  await writeFile(file, `<!doctype html><html><head><meta charset="utf-8"><title>LightX2V</title>
<script>location.replace(${JSON.stringify(dest)}+location.search+location.hash)</script>
<noscript><meta http-equiv="refresh" content="0;url=${dest}"></noscript></head>
<body><a href="${dest}">LightX2V</a></body></html>`);
}

await writeFile('dist/.nojekyll','');
await mkdir('_site', {recursive:true});
await cp('dist', '_site'+base, {recursive:true});
console.log('Built dist for https://light-ai.top'+base);
