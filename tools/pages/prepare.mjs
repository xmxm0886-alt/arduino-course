// Prefix root-relative references for GitHub Pages project sites.
import fs from 'node:fs';
import path from 'node:path';

const repo = process.env.PAGES_REPO;
const owner = process.env.PAGES_OWNER;
if (!repo || !owner) throw new Error('PAGES_REPO and PAGES_OWNER are required');
const base = repo.toLowerCase() === `${owner.toLowerCase()}.github.io` ? '/' : `/${repo}/`;

function rewrite(file) {
  const html = fs.readFileSync(file, 'utf8');
  const page = html.replace(/(?<![\w-])(href|src|data-src|action)=(['"])(\/(?!\/)[^'"]*)\2/g, (match, attr, quote, url) =>
    url.startsWith(base) ? match : `${attr}=${quote}${base}${url.slice(1)}${quote}`);
  fs.writeFileSync(file, page);
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.isFile() && entry.name.endsWith('.html')) rewrite(file);
  }
}

for (const entry of fs.readdirSync('dist', { withFileTypes: true })) {
  const file = path.join('dist', entry.name);
  if (entry.isDirectory() && ['learn', 'showcase'].includes(entry.name)) walk(file);
  else if (entry.isFile() && entry.name.endsWith('.html')) rewrite(file);
}
