// Run from a checkout with node scripts/check-site-tags.cjs
// Check the static tags, not consent, blockers or delivery to Analytics.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

function audit(xml, read) {
  const origin = 'https://chukguchanggo.com/';
  const id = 'G-TKC505GRGB';
  const errors = [];
  const urls = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(m => m[1]);
  if (!urls.length) errors.push('No sitemap URLs');
  if (new Set(urls).size !== urls.length) errors.push('Duplicate sitemap URLs');
  for (const url of urls) {
    if (!url.startsWith(origin) || /(?:\.\.|[\\?#])/.test(url)) {
      errors.push('Unexpected sitemap URL ' + url);
      continue;
    }
    const slug = url.slice(origin.length);
    const file = url.endsWith('/') ? slug + 'index.html' : slug.endsWith('.html') ? slug : slug + '.html';
    const html = read(file);
    if (!html) {
      errors.push(file + ' missing');
      continue;
    }
    const scripts = (html.replace(/<!--[\s\S]*?-->/g, '').match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) || []).join('\n');
    const source = scripts.replace(/\bGA_ID\b/g, '"' + (scripts.match(/\bGA_ID\s*=\s*['"]([^'"]+)['"]/) || [])[1] + '"')
      .replace(/['"]\s*\+\s*['"]/g, '');
    const loaders = [...source.matchAll(/googletagmanager\.com\/gtag\/js\?id=([A-Z0-9-]+)/g)];
    const configs = [...source.matchAll(/\bgtag\(\s*['"]config['"]\s*,\s*['"]([^'"]+)['"]/g)];
    for (const [name, entries] of [['loader', loaders], ['config', configs]]) {
      if (entries.length !== 1 || entries[0][1] !== id) {
        errors.push(file + ' ' + name + ' expected one ' + id + ', got ' + JSON.stringify(entries.map(m => m[1])));
      }
    }
  }
  return { count: urls.length, errors };
}

function read(file) {
  const full = path.join(root, file);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
}
const report = audit(read('sitemap.xml'), read);
console.log(report.count + ' sitemap URLs checked');
if (report.errors.length) {
  console.error(report.errors.join('\n'));
  process.exitCode = 1;
}
