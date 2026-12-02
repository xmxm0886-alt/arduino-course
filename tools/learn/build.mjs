// Builds the Chinese tutorials from content/learn into the selected output directory.
//   node tools/learn/build.mjs [outDir=dist]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml, frontMatter, inline, readingMinutes, render } from './markdown.mjs';

const owner = process.env.PAGES_OWNER;
const repo = process.env.PAGES_REPO;
const sitePath = repo?.toLowerCase() === `${owner?.toLowerCase()}.github.io` ? '' : `/${repo}`;
export const SITE = owner && repo ? `https://${owner}.github.io${sitePath}` : 'https://learnarduino.tech';
const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const CONTENT = path.join(ROOT, 'content/learn');
const levelName = (level) => level === 'Intermediate' ? '进阶' : '入门';
const KINDS = { project: '实验项目', component: '电子元件', guide: '基础指南' };

// Every card and share card shows ONE component on its own (its clean 3D render from src/assets/components), never the whole
// bench: a project shows its main part, a component itself, a guide the part it is about.
export const MAIN = { board: 'uno', blink: 'led', button: 'button', knob: 'pot', rgb: 'rgb', 'night-light': 'ldr', distance: 'hcsr04', tune: 'buzzer', piano: 'button', motor: 'motor', thermostat: 'tmp36', servo: 'servo', wheel: 'stepper', plant: 'soil', strength: 'fsr', parking: 'traffic' };
const GUIDE_PART = {
  'what-is-arduino': 'uno', 'what-is-a-breadboard': 'breadboard', 'arduino-code-basics-setup-loop': 'uno', 'voltage-current-resistance-ohms-law': 'resistor',
  'digital-vs-analog-arduino': 'pot', 'pwm-explained-analogwrite': 'led', 'arduino-serial-monitor-explained': 'uno', 'pull-up-pull-down-resistors': 'button',
  'resistor-color-code': 'resistor', 'how-to-read-a-schematic': 'diode', 'short-circuits-how-not-to-burn-your-arduino': 'led',
  'millis-vs-delay-arduino': 'led', 'arduino-map-constrain-function': 'pot', 'arduino-variables-data-types': 'uno',
};
// the component an article's card shows (a file in src/assets/components, copied to /learn/parts/)
export const thumbOf = (a) => (a.kind === 'project' ? MAIN[a.project] : a.kind === 'component' ? a.image?.replace(/-3d\.jpg$/, '') : GUIDE_PART[a.slug] ?? 'uno');

// What a project needs (the "所需器材" box). Pictures are the components' own 3D renders. Buy links come from
// content/learn/affiliate.json (part id → URL) when there are any: they are marked as sponsored, with a note saying so.
export const PARTS = {
  uno: { name: 'Arduino UNO R3 或兼容开发板', img: 'uno' },
  usb: { name: 'USB A 转 B 数据线' },
  breadboard: { name: '半尺寸面包板', img: 'breadboard' },
  jumpers: { name: '公对公跳线' },
  led: { name: '5 mm 发光二极管', img: 'led' },
  'resistor-220': { name: '220 Ω 电阻', img: 'resistor' },
  'resistor-1k': { name: '1 kΩ 电阻', img: 'resistor' },
  'resistor-10k': { name: '10 kΩ 电阻', img: 'resistor' },
  button: { name: '6 mm 轻触按钮', img: 'button' },
  pot: { name: '10 kΩ 电位器', img: 'pot' },
  rgb: { name: 'RGB 共阴极发光二极管', img: 'rgb' },
  ldr: { name: '光敏电阻（LDR）', img: 'ldr' },
  hcsr04: { name: 'HC-SR04 超声波测距模块', img: 'hcsr04' },
  buzzer: { name: '无源压电蜂鸣器', img: 'buzzer' },
  servo: { name: 'SG90 微型舵机', img: 'servo' },
  motor: { name: '小型直流电机', img: 'motor' },
  npn: { name: 'TIP120 三极管', img: 'npn' },
  diode: { name: '1N4001 二极管', img: 'diode' },
  tmp36: { name: 'TMP36 温度传感器', img: 'tmp36' },
  stepper: { name: '28BYJ-48 步进电机与 ULN2003 驱动板', img: 'stepper' },
  oled: { name: '0.96 英寸 I²C OLED 显示屏', img: 'oled' },
  soil: { name: '电容式土壤湿度传感器', img: 'soil' },
  fsr: { name: '薄膜压力传感器（FSR）', img: 'fsr' },
  traffic: { name: 'LED 交通灯模块', img: 'traffic' },
};

// --- pictures ----------------------------------------------------------------------------------------------------------
// width × height of a PNG or JPEG (so the page saves the room before the picture arrives)
export function imageSize(buf) {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    for (let i = 2; i < buf.length - 9;) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1], len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
      i += 2 + len;
    }
  }
  return null;
}

// --- articles ----------------------------------------------------------------------------------------------------------
export function loadArticles(dir = CONTENT) {
  return fs.readdirSync(dir).filter((f) => f.endsWith('.md') && !/^[A-Z]/.test(f)).map((f) => { // (STYLE.md and other notes are not articles)
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    const { data, body } = frontMatter(src);
    const slug = data.slug ?? f.replace(/\.md$/, '');
    for (const k of ['title', 'description', 'kind']) if (!data[k]) throw new Error(`${f}: front matter needs "${k}"`);
    if (!KINDS[data.kind]) throw new Error(`${f}: kind must be one of ${Object.keys(KINDS).join(', ')}`);
    if (data.description.length > 165) throw new Error(`${f}: description is ${data.description.length} characters (search shows about 155)`);
    for (const p of data.parts ?? []) if (!PARTS[p]) throw new Error(`${f}: unknown part "${p}"`);
    return { ...data, slug, body, minutes: readingMinutes(body), order: data.order ?? 99 };
  }).sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

const url = (slug) => `/learn/${slug}/`;
const imgUrl = (file) => `/learn/img/${file}`;
const sizeOf = (file) => { try { return imageSize(fs.readFileSync(path.join(CONTENT, 'img', file))); } catch { return null; } };
const sizeAttrs = (file) => { const s = sizeOf(file); return s ? ` width="${s.w}" height="${s.h}"` : ''; };
const partImg = (id) => (PARTS[id]?.img ? `/learn/parts/${PARTS[id].img}.png` : null);

function figure(src, alt, caption) {
  const file = src.replace(/^img\//, '');
  return `<figure><img src="${imgUrl(file)}" alt="${escapeHtml(alt)}"${sizeAttrs(file)} loading="lazy" decoding="async" />${caption ? `<figcaption>${inline(caption)}</figcaption>` : ''}</figure>`;
}

// The project, live in 3D inside the page. Until it is tapped it is only a picture (the page stays fast, nothing heavy loads);
// tapping it loads the 3D lab's own view of the project in a frame (?embed): run the code, press the parts, turn it around.
function lab(project, caption, poster = posterOf(project), alt = '') {
  const src = `/?embed#/projects/${encodeURIComponent(project)}`;
  const img = poster ? `<img src="${imgUrl(poster)}" alt="${escapeHtml(alt || caption || '3D 实验')}"${sizeAttrs(poster)} decoding="async" />` : '';
  const cap = caption ? `<figcaption>${inline(caption)} · <a href="/#/projects/${encodeURIComponent(project)}">全屏打开</a></figcaption>` : '';
  return `<figure class="lab3d"><div class="lab3d__frame" data-src="${src}" data-title="${escapeHtml(caption || '3D 实验')}">${img}<button type="button" class="lab3d__play" aria-label="在 3D 实验台打开此项目"><span class="lab3d__icon" aria-hidden="true">${ICON.play}</span><span><b>打开 3D 实验</b><small>运行代码、操作元件、旋转视角</small></span></button></div>${cap}</figure>`;
}
const posterOf = (project) => [`${project}-3d.jpg`, `${project}-hero.jpg`].find((f) => fs.existsSync(path.join(CONTENT, 'img', f)));

const ICON = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  cube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
};

function shareBar(a) {
  const link = encodeURIComponent(SITE + url(a.slug)), text = encodeURIComponent(`${a.title} — 免费 3D 实验，无需硬件`);
  return `<div class="share" aria-label="分享此教程">
  <button type="button" class="share__btn share__native" data-share hidden>${ICON.share}<span>分享</span></button>
  <a class="share__btn" href="https://wa.me/?text=${text}%20${link}" rel="noopener" target="_blank">WhatsApp</a>
  <a class="share__btn" href="https://x.com/intent/post?text=${text}&amp;url=${link}" rel="noopener" target="_blank">X</a>
  <a class="share__btn" href="https://www.linkedin.com/sharing/share-offsite/?url=${link}" rel="noopener" target="_blank">LinkedIn</a>
  <a class="share__btn" href="https://www.facebook.com/sharer/sharer.php?u=${link}" rel="noopener" target="_blank">Facebook</a>
  <button type="button" class="share__btn" data-copy="${SITE + url(a.slug)}">${ICON.link}<span>复制链接</span></button>
</div>`;
}

function tryBox(a) {
  if (!a.project) return `<a class="try" href="/#/build"><span class="try__icon">${ICON.cube}</span><span><b>在 3D 实验台自由搭建</b><small>在浏览器中免费搭建，无需购买开发板或导线。</small></span><span class="try__go">打开 3D 实验台 →</span></a>`;
  return `<a class="try" href="/#/projects/${encodeURIComponent(a.project)}"><span class="try__icon">${ICON.cube}</span><span><b>在 3D 实验台试做</b><small>在浏览器中免费运行代码、操作元件，安全地尝试各种接法。</small></span><span class="try__go">打开 3D 实验 →</span></a>`;
}

function partsBox(a, affiliate) {
  if (!a.parts?.length) return '';
  const any = a.parts.some((p) => affiliate[p]);
  return `<section class="parts" aria-labelledby="parts-title">
  <h2 id="parts-title">所需器材</h2>
  <ul>${a.parts.map((p) => {
    const img = partImg(p), buy = affiliate[p];
    return `<li>${img ? `<img src="${img}" alt="" width="56" height="56" loading="lazy" />` : '<span class="parts__dot" aria-hidden="true"></span>'}<span>${escapeHtml(PARTS[p].name)}</span>${buy ? `<a class="parts__buy" href="${escapeHtml(buy)}" rel="sponsored nofollow noopener" target="_blank">购买</a>` : ''}</li>`;
  }).join('')}</ul>
  <p class="parts__note">${any ? '部分链接是推广链接。通过这些链接购买时，我们可能获得少量佣金，你无需额外付费。' : ''}手边没有元件？ <a href="${a.project ? `/#/projects/${a.project}` : '/#/build'}">在 3D 实验台搭建</a>。</p>
</section>`;
}

// data-slug: the page marks the tutorials you have finished (kept on your device only); data-find: what the search box looks in
function card(a) {
  const part = thumbOf(a);
  return `<a class="card" href="${url(a.slug)}" data-slug="${a.slug}" data-level="${escapeHtml(levelName(a.level))}" data-find="${escapeHtml(`${a.title} ${a.description} ${(a.parts ?? []).join(' ')}`.toLowerCase())}"><span class="card__art"><img src="/learn/parts/${part}.png" alt="" loading="lazy" decoding="async" /></span><span class="card__done" aria-hidden="true">✓ 已完成</span><span class="card__body"><small>${a.kind === 'project' && a.number ? `实验 ${a.number} · ` : `${KINDS[a.kind]} · `}${escapeHtml(levelName(a.level))} · 阅读约 ${a.minutes} 分钟</small><b>${escapeHtml(a.title)}</b><span>${escapeHtml(a.description)}</span></span></a>`;
}

// "Questions people ask": each ### question and the paragraph after it, for Google's FAQ results
export function faqOf(md) {
  const at = md.search(/^## (?:常见问题|Questions people ask)\s*$/m);
  if (at < 0) return [];
  const part = md.slice(at).split(/\n## /)[0];
  const plain = (s) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*`]/g, '').replace(/\s+/g, ' ').trim();
  return [...part.matchAll(/\n###\s+(.+)\n+([\s\S]*?)(?=\n###\s|$)/g)].map((m) => ({ q: plain(m[1]), a: plain(m[2]) })).filter((x) => x.q && x.a);
}

// Teachers and bloggers can put the live project on their own page (it links back here).
function embedBox(a) {
  if (!a.project) return '';
  const code = `<iframe src="${SITE}/?embed#/projects/${a.project}" title="${escapeHtml(a.title)} · 3D 实验" width="100%" height="480" style="border:0;border-radius:12px" allow="fullscreen" loading="lazy"></iframe>`;
  return `<section class="embed" aria-labelledby="embed-title"><h2 id="embed-title">将此实验用于教学</h2><p>将互动 3D 实验免费嵌入课程网页或博客。复制下方代码即可使用。</p><pre class="embed__code"><code>${escapeHtml(code)}</code></pre><button type="button" class="share__btn" data-copy="${escapeHtml(code)}">${ICON.link}<span>复制嵌入代码</span></button></section>`;
}

function doneBox(a, next) {
  return `<section class="done" data-done-box="${a.slug}"><button type="button" class="done__btn" data-mark="${a.slug}"><span class="done__tick" aria-hidden="true">✓</span><span data-label>标记此教程为已完成</span></button>${next ? `<a class="done__next" href="${url(next.slug)}">下一篇 · ${escapeHtml(next.title)} →</a>` : '<a class="done__next" href="/learn/">查看所有教程 →</a>'}<p class="done__note">学习进度仅保存在当前设备，无需账号。</p></section>`;
}

function page({ title, description, canonical, ogImage, body, jsonLd, type = 'article' }) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}" />
<link rel="canonical" href="${canonical}" />
<meta name="theme-color" content="#087957" />
<meta property="og:type" content="${type}" />
<meta property="og:site_name" content="开源硬件与创意编程 · 3D 实验台" />
<meta property="og:title" content="${escapeHtml(title)}" />
<meta property="og:description" content="${escapeHtml(description)}" />
<meta property="og:url" content="${canonical}" />
${ogImage ? `<meta property="og:image" content="${ogImage}" />\n<meta property="og:image:width" content="1200" />\n<meta property="og:image:height" content="630" />\n<meta name="twitter:image" content="${ogImage}" />` : ''}
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="preload" href="/learn/fonts/nunito.woff2" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="/learn/learn.css" />
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
</head>
<body>
<a class="skip" href="#main">跳到教程正文</a>
<div class="readbar" aria-hidden="true"><span data-readbar></span></div>
<header class="top">
  <a class="brand" href="/learn/"><img src="/favicon.svg" alt="" width="28" height="28" /><span>3D 实验台 <small>教程</small></span></a>
  <nav aria-label="教程">${Object.entries(KINDS).map(([k, v]) => `<a href="/learn/#${k}">${v}</a>`).join('')}</nav>
  <a class="top__lab" href="/">打开 3D 实验台</a>
</header>
${body}
<footer class="foot">
  <p>3D 电子实验台，免费使用。教程译自 Ajeet Jain 的 <a href="https://learnarduino.tech/learn/">Learn Arduino</a>，经翻译改编，按 <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans">CC BY-NC-SA 4.0</a> 发布。</p>
  <p class="foot__small">本项目与 Arduino 无关联，也未获其背书。「Arduino」是 Arduino SA 的商标。主板布局基于 Arduino UNO Rev3 设计文件（CC BY-SA 4.0）。</p>
  <p class="foot__small"><a href="/learn/">所有教程</a> · <a href="/">3D 实验台</a> · <a href="/about.html">关于</a> · <a href="/contact.html">联系</a> · <a href="/privacy.html">隐私政策</a> · <a href="/terms.html">使用条款</a> · <a href="/disclaimer.html">免责声明</a></p>
</footer>
<script>
document.querySelectorAll('[data-copy]').forEach(function (b) { b.addEventListener('click', function () { navigator.clipboard && navigator.clipboard.writeText(b.dataset.copy).then(function () { var s = b.querySelector('span'); if (s) { var label = s.textContent; s.textContent = '已复制！'; setTimeout(function () { s.textContent = label; }, 1600); } }); }); });
document.querySelectorAll('.lab3d__frame').forEach(function (f) { f.addEventListener('click', function () {
  if (f.classList.contains('is-live')) return;
  var i = document.createElement('iframe'); i.src = f.dataset.src; i.title = f.dataset.title || '3D 实验'; i.allow = 'fullscreen';
  f.classList.add('is-live'); f.textContent = ''; f.appendChild(i); i.focus();
}); });
document.querySelectorAll('[data-quiz]').forEach(function (z) {
  var score = z.querySelector('.quiz__score'), total = z.querySelectorAll('.quiz__q').length, done = 0, right = 0;
  z.querySelectorAll('.quiz__answers').forEach(function (g) { g.addEventListener('click', function (e) {
    var b = e.target.closest('.quiz__a'); if (!b || g.dataset.done) return;
    g.dataset.done = '1'; done++; if (b.hasAttribute('data-ok')) right++;
    g.querySelectorAll('.quiz__a').forEach(function (x) { x.disabled = true; if (x.hasAttribute('data-ok')) x.classList.add('is-right'); });
    if (!b.hasAttribute('data-ok')) b.classList.add('is-wrong');
    var why = g.parentNode.querySelector('.quiz__why'); if (why) why.hidden = false;
    if (done === total) score.textContent = right === total ? '全部 ' + total + ' 题回答正确！🎉' : '答对 ' + right + ' 题，共 ' + total + ' 题。可以回顾错题并在 3D 实验台试一试。';
  }); });
});
// how far through the article you are
var bar = document.querySelector('[data-readbar]'), prose = document.querySelector('.prose');
if (bar && prose) addEventListener('scroll', function () { var r = prose.getBoundingClientRect(); bar.style.width = Math.max(0, Math.min(100, (innerHeight - r.top) / r.height * 100)) + '%'; }, { passive: true });
// a Copy button on every code block
document.querySelectorAll('pre.code').forEach(function (p) { var b = document.createElement('button'); b.type = 'button'; b.className = 'code__copy'; b.textContent = '复制代码';
  b.addEventListener('click', function () { navigator.clipboard && navigator.clipboard.writeText(p.querySelector('code').innerText).then(function () { b.textContent = '已复制！'; setTimeout(function () { b.textContent = '复制代码'; }, 1600); }); }); p.appendChild(b); });
// finished tutorials, kept on this device only
var KEY = 'la-done', done = {}; try { done = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {} }
function paint() {
  document.querySelectorAll('[data-slug]').forEach(function (c) { c.classList.toggle('is-done', !!done[c.dataset.slug]); });
  document.querySelectorAll('[data-mark]').forEach(function (b) { var on = !!done[b.dataset.mark]; b.classList.toggle('is-on', on); b.querySelector('[data-label]').textContent = on ? '已完成！' : '标记此教程为已完成'; });
  document.querySelectorAll('[data-progress]').forEach(function (p) { var n = Object.keys(done).length; p.textContent = n ? '已完成 ' + n + ' 篇教程，共 ' + p.dataset.total + ' 篇。' : ''; });
}
document.querySelectorAll('[data-mark]').forEach(function (b) { b.addEventListener('click', function () { if (done[b.dataset.mark]) delete done[b.dataset.mark]; else done[b.dataset.mark] = 1; save(); paint(); }); });
paint();
// the hub's search box and level chips
var input = document.querySelector('[data-find-input]'), level = 'All';
function filter() {
  var q = input ? input.value.trim().toLowerCase() : '', shown = 0;
  document.querySelectorAll('[data-group]').forEach(function (g) { var any = 0;
    g.querySelectorAll('.card').forEach(function (c) { var ok = (!q || c.dataset.find.indexOf(q) >= 0) && (level === 'All' || c.dataset.level === level); c.hidden = !ok; if (ok) any++; });
    g.hidden = !any; shown += any; });
  var none = document.querySelector('[data-none]'); if (none) none.hidden = shown > 0;
}
if (input) input.addEventListener('input', filter);
document.querySelectorAll('[data-level-chip]').forEach(function (c) { c.addEventListener('click', function () { level = c.dataset.levelChip; document.querySelectorAll('[data-level-chip]').forEach(function (x) { x.classList.toggle('is-on', x === c); }); filter(); }); });
if (navigator.share) document.querySelectorAll('[data-share]').forEach(function (b) { b.hidden = false; b.addEventListener('click', function () { navigator.share({ title: document.title, url: location.href }).catch(function () {}); }); });
</script>
</body>
</html>
`;
}

function articlePage(a, all, affiliate) {
  const { html, toc } = render(a.body.replace(/^#\s+.*\n/, ''), { figure, lab: (p, c) => lab(p, c) });
  const same = all.filter((x) => x.kind === a.kind), i = same.indexOf(a);
  const prev = same[i - 1], next = same[i + 1];
  const related = (a.related ?? []).map((s) => all.find((x) => x.slug === s)).filter(Boolean);
  const canonical = SITE + url(a.slug);
  const ogImage = a.og ? SITE + imgUrl(a.og) : a.image ? SITE + imgUrl(a.image) : undefined;
  const jsonLd = [
    {
      '@context': 'https://schema.org', '@type': 'TechArticle', headline: a.title, description: a.description, url: canonical,
      image: ogImage, datePublished: a.date, dateModified: a.updated ?? a.date, inLanguage: 'zh-CN', proficiencyLevel: levelName(a.level),
      author: { '@type': 'Person', name: 'Ajeet Jain' }, publisher: { '@type': 'Organization', name: 'Learn Arduino', url: SITE },
      isAccessibleForFree: true, timeRequired: `PT${a.minutes}M`,
    },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '教程', item: `${SITE}/learn/` },
      { '@type': 'ListItem', position: 2, name: KINDS[a.kind], item: `${SITE}/learn/#${a.kind}` },
      { '@type': 'ListItem', position: 3, name: a.title, item: canonical },
    ] },
  ];
  const faq = faqOf(a.body);
  if (faq.length) jsonLd.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  const body = `<main id="main" class="article">
  <nav class="crumbs" aria-label="当前位置"><a href="/learn/">教程</a> › <a href="/learn/#${a.kind}">${KINDS[a.kind]}</a> › <span>${escapeHtml(a.title)}</span></nav>
  <header class="hero">
    <p class="kicker">${a.kind === 'project' && a.number ? `实验 ${a.number} · ` : ''}${escapeHtml(levelName(a.level))} · 阅读约 ${a.minutes} 分钟${a.build ? ` · 搭建约 ${escapeHtml(String(a.build))}` : ''}</p>
    <h1>${escapeHtml(a.title)}</h1>
    <p class="lead">${inline(a.lead ?? a.description)}</p>
    ${a.project ? `<div class="hero__img">${lab(a.project, '', a.image, a.imageAlt ?? a.title)}</div>` : a.kind === 'component' ? `<figure class="hero__img hero__part"><img src="/learn/parts/${thumbOf(a)}.png" alt="${escapeHtml(a.imageAlt ?? a.title)}" fetchpriority="high" decoding="async" /></figure>` : a.image ? `<figure class="hero__img"><img src="${imgUrl(a.image)}" alt="${escapeHtml(a.imageAlt ?? a.title)}"${sizeAttrs(a.image)} fetchpriority="high" decoding="async" /></figure>` : ''}
    ${tryBox(a)}
    ${shareBar(a)}
  </header>
  <div class="layout">
    ${toc.length > 2 ? `<nav class="toc" aria-label="本页目录"><b>本页目录</b><ol>${toc.filter((t) => t.level === 2).map((t) => `<li><a href="#${t.id}">${escapeHtml(t.text)}</a></li>`).join('')}</ol></nav>` : ''}
    <article class="prose">
      ${partsBox(a, affiliate)}
      ${html}
      ${tryBox(a)}
      ${doneBox(a, next)}
      ${embedBox(a)}
      <p class="updated">更新日期 ${escapeHtml(a.updated ?? a.date ?? '')}</p>
    </article>
  </div>
  ${shareBar(a)}
  ${related.length ? `<section class="more"><h2>延伸阅读</h2><div class="cards">${related.map(card).join('')}</div></section>` : ''}
  <nav class="pager" aria-label="更多${KINDS[a.kind]}">${prev ? `<a href="${url(prev.slug)}"><small>← 上一篇</small>${escapeHtml(prev.title)}</a>` : '<span></span>'}${next ? `<a class="pager__next" href="${url(next.slug)}"><small>下一篇 →</small>${escapeHtml(next.title)}</a>` : ''}</nav>
</main>`;
  return page({ title: `${a.title} · Arduino 教程`, description: a.description, canonical, ogImage, body, jsonLd });
}

// a title without its hook: "What is Arduino? A beginner's guide…" → "What is Arduino?"
export const shortTitle = (t) => (t.match(/^[^—:：?(？（]+[?？]?/)?.[0] ?? t).trim();
// the first steps for a beginner, in order
const START = ['what-is-arduino', 'what-is-a-breadboard', 'blink-an-led', 'push-button-arduino', 'potentiometer-arduino', 'arduino-code-basics-setup-loop'];

function indexPage(all) {
  const description = '免费的 Arduino 入门教程，分步讲解 LED 闪烁、读取传感器和驱动电机，并提供可在浏览器中搭建的 3D 实验。';
  const body = `<main id="main" class="hub">
  <header class="hub__hero">
    <p class="kicker">免费 · 适合初学者 · 支持 3D 实验</p>
    <h1>可动手实践的 Arduino 教程</h1>
    <p class="lead">每个实验都分步讲解工作原理、接线方法和代码。购买元件前，可以先在免费的 3D 实验台试做。</p>
    <a class="top__lab big" href="/">打开 3D 实验台 →</a>
  </header>
  <div class="hub__live">${lab('blink', '先试做一个实验：打开 3D 实验后点击「运行」，即可在浏览器中看到 LED 闪烁。')}</div>
  <section class="start" aria-labelledby="start-title">
    <h2 id="start-title">Arduino 初学者从这里开始</h2>
    <ol class="start__path">${START.map((s, n) => { const a = all.find((x) => x.slug === s); return a ? `<li><a href="${url(a.slug)}" data-slug="${a.slug}"><span class="start__n">${n + 1}</span><span><b>${escapeHtml(shortTitle(a.title))}</b><small>${a.minutes} 分钟</small></span></a></li>` : ''; }).join('')}</ol>
    <p class="start__progress" data-progress data-total="${all.length}"></p>
  </section>
  <div class="finder">
    <label class="finder__search"><span class="visually-hidden">搜索教程</span><input type="search" placeholder="搜索 LED、舵机、传感器、PWM…" data-find-input /></label>
    <div class="finder__chips" role="group" aria-label="难度">${['All', 'Beginner', 'Intermediate'].map((l, n) => `<button type="button" class="chip${n ? '' : ' is-on'}" data-level-chip="${l}">${l === 'All' ? '全部' : levelName(l)}</button>`).join('')}</div>
  </div>
  <p class="finder__none" data-none hidden>没有找到匹配的教程，请换个关键词。</p>
  ${Object.entries(KINDS).map(([k, v]) => {
    const list = all.filter((a) => a.kind === k);
    return list.length ? `<section class="more" id="${k}" data-group><h2>${v} <small>${list.length}</small></h2><div class="cards">${list.map(card).join('')}</div></section>` : '';
  }).join('\n')}
</main>`;
  const jsonLd = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Arduino 教程', description, url: `${SITE}/learn/`,
    hasPart: all.map((a) => ({ '@type': 'TechArticle', headline: a.title, url: SITE + url(a.slug) })) };
  return page({ title: '免费 Arduino 3D 入门教程', description, canonical: `${SITE}/learn/`, ogImage: all[0]?.og ? SITE + imgUrl(all[0].og) : undefined, body, jsonLd, type: 'website' });
}

// The home page is the 3D lab (an app drawn by script), so on its own it has no words for a reader or a search engine until
// the app has loaded. Put a real page in its place: what the lab is, what you can do in it, and every tutorial with a line
// about it. The app replaces it as soon as it starts (inside a tutorial's 3D frame it is not shown at all).
function homeText(out, all) {
  const file = path.join(out, 'index.html');
  if (!fs.existsSync(file)) return;
  const html = fs.readFileSync(file, 'utf8');
  if (!html.includes('<div id="root"></div>')) return;
  const group = (kind) => all.filter((a) => a.kind === kind).map((a) => `<li><a href="${url(a.slug)}">${escapeHtml(a.title)}</a><br /><span>${escapeHtml(a.description)}</span></li>`).join('');
  const section = (kind, intro) => `<h2>${KINDS[kind]}</h2><p>${intro}</p><ul>${group(kind)}</ul>`;
  const text = `<div id="root"><main id="home-text">
<h1>开源硬件与创意编程 · 3D 实验台</h1>
<p>在浏览器中免费使用 3D 电子实验台。你可以用跳线连接 UNO 兼容开发板、面包板、LED、电阻、按键、传感器和电机等元件，编写并运行 Arduino 代码。程序通过 AVR 编译器编译，并在模拟的 ATmega328P 上运行。</p>
<p>实验台会模拟 LED 因未接限流电阻而烧毁，也会展示 5 V 和 GND 直接相连时发生的短路。你可以先在浏览器中尝试各种接法，再决定是否购买实体元件。</p>
<h2>在实验台上可以做什么</h2>
<ul class="plain">
<li>在 3D 视图中探索开发板。点击元件可了解用途及引脚功能。</li>
<li>在面包板上搭建电路，观察导线中的电流。</li>
<li>编写并运行 Arduino 代码，在串口监视器中查看输出。</li>
<li>查看并编辑电路原理图。</li>
<li>按教程完成 LED 闪烁、倒车雷达、植物监测等实验。</li>
</ul>
<p><a href="/learn/">阅读全部 ${all.length} 篇教程</a>. 每篇实验教程都可在页面内打开对应的 3D 电路。</p>
${section('project', '逐步讲解所需元件、接线、每行代码以及后续练习。')}
${section('component', '认识元件的工作原理、引脚和常见接线错误。')}
${section('guide', '学习实验涉及的电压、电流、数字信号、模拟信号、PWM 和电路原理图。')}
<p class="small">原项目由 Ajeet Jain 制作。 本项目与 Arduino 无关联，也未获其背书。「Arduino」是 Arduino SA 的商标。主板布局基于 Arduino UNO Rev3 设计文件（CC BY-SA 4.0）。</p>
<p class="small"><a href="/about.html">关于</a> · <a href="/contact.html">联系</a> · <a href="/privacy.html">隐私政策</a> · <a href="/terms.html">使用条款</a> · <a href="/disclaimer.html">免责声明</a></p>
</main></div>`;
  const style = `<style>#home-text{max-width:760px;margin:0 auto;padding:32px 16px 64px;font:16px/1.6 system-ui,sans-serif;color:#12261E;background:#E9F5EF}
#home-text h1{font-size:30px;line-height:1.2}#home-text h2{margin-top:32px;font-size:22px}#home-text a{color:#087957}
#home-text ul{padding-left:20px}#home-text li{margin:10px 0}#home-text li span{color:#425F54;font-size:15px}#home-text .small{color:#425F54;font-size:14px}
html,body{background:#E9F5EF}</style>
<script>if(/[?&]embed/.test(location.search))document.documentElement.className+=' embed';</script>
<style>html.embed #home-text{display:none}</style>`;
  fs.writeFileSync(file, html.replace('<div id="root"></div>', text).replace('</head>', `${style}\n</head>`));
}

export function build(out = path.join(ROOT, 'dist')) {
  const all = loadArticles();
  const affiliate = (() => { try { return JSON.parse(fs.readFileSync(path.join(CONTENT, 'affiliate.json'), 'utf8')); } catch { return {}; } })();
  const dir = path.join(out, 'learn');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const a of all) {
    fs.mkdirSync(path.join(dir, a.slug), { recursive: true });
    fs.writeFileSync(path.join(dir, a.slug, 'index.html'), articlePage(a, all, affiliate));
  }
  fs.writeFileSync(path.join(dir, 'index.html'), indexPage(all));
  homeText(out, all);
  fs.copyFileSync(path.join(ROOT, 'tools/learn/learn.css'), path.join(dir, 'learn.css'));
  fs.cpSync(path.join(CONTENT, 'img'), path.join(dir, 'img'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'parts'), { recursive: true });
  for (const p of new Set([...Object.values(PARTS).map((x) => x.img), ...all.map(thumbOf)].filter(Boolean))) fs.copyFileSync(path.join(ROOT, 'src/assets/components', `${p}.png`), path.join(dir, 'parts', `${p}.png`));
  fs.mkdirSync(path.join(dir, 'fonts'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2'), path.join(dir, 'fonts/nunito.woff2'));
  // search engines: every page, and where the list is
  const today = new Date().toISOString().slice(0, 10);
  const urls = [{ loc: `${SITE}/`, lastmod: today }, { loc: `${SITE}/learn/`, lastmod: today }, ...all.map((a) => ({ loc: SITE + url(a.slug), lastmod: a.updated ?? a.date ?? today })),
    { loc: `${SITE}/about.html` }, { loc: `${SITE}/contact.html` }, { loc: `${SITE}/privacy.html` }, { loc: `${SITE}/terms.html` }, { loc: `${SITE}/disclaimer.html` }];
  fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  return all;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const all = build(process.argv[2] ? path.resolve(process.argv[2]) : undefined);
  console.log(`learn: ${all.length} tutorials → dist/learn (sitemap.xml, robots.txt)`);
}
