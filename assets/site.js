(function () {
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NB = ' ';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const G = window.GLYPHS || {};

function inView(el, margin = 0) {
  const r = el.getBoundingClientRect();
  return r.bottom > margin && r.top < innerHeight - margin;
}
function glyph(name, cls = 'picon') {
  const d = G[name];
  return d ? `<svg class="${cls}" viewBox="0 0 8 8" aria-hidden="true"><path d="${d}"/></svg>` : '';
}
$$('path[id^="g-"]').forEach((p) => { const k = p.id.slice(2); const d = G[k] || G[k.replace(/\d+$/, '')]; if (d) p.setAttribute('d', d); });
(function links() {
  const cfg = window.WRITE_SITE || {};
  let repo = cfg.repo || null;
  if (!repo && /\.github\.io$/.test(location.hostname)) {
    const owner = location.hostname.split('.')[0];
    const seg = location.pathname.split('/').filter(Boolean)[0];
    repo = owner + '/' + (seg && !/\.html?$/.test(seg) ? seg : location.hostname);
  }
  if (!repo) return;
  const base = 'https://github.com/' + repo;
  const set = (sel, href) => $$(sel).forEach((a) => { a.href = href; a.target = '_blank'; a.rel = 'noopener'; });
  set('[data-release]', cfg.download || base + '/releases/latest');
  set('[data-releases]', base + '/releases');
  set('[data-repo]', base);
})();
const revObs = new IntersectionObserver((es) => {
  for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); revObs.unobserve(e.target); }
}, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
$$('[data-r]').forEach((el) => revObs.observe(el));
const WD = ['ВС', 'ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ'];
function tick() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  $('#clock-d').textContent = `${p(d.getDate())}.${p(d.getMonth() + 1)} ${WD[d.getDay()]}`;
  $('#clock-t').textContent = `${p(d.getHours())}:${p(d.getMinutes())}`;
  const mc = $('#mini-clock'); if (mc) mc.textContent = $('#clock-d').textContent + ' ' + $('#clock-t').textContent;
}
tick(); setInterval(tick, 10000);

const ringBar = $('#ring-bar');
const tip = $('#tip');
let scrollP = 0;
function onScroll() {
  const h = document.documentElement.scrollHeight - innerHeight;
  scrollP = h > 0 ? clamp(scrollY / h, 0, 1) : 0;
  ringBar.style.strokeDasharray = `${(scrollP * 47.12).toFixed(2)} 47.12`;
  const links = $$('#ribbon .nav-links a');
  let cur = null;
  for (const a of links) { const t = $(a.getAttribute('href')); if (t && t.getBoundingClientRect().top < innerHeight * 0.45) cur = a; }
  links.forEach((a) => a.classList.toggle('on', a === cur));
}
addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });
onScroll();
const ring = $('#ring');
function showTip(e, html) {
  tip.innerHTML = html; tip.hidden = false;
  tip.style.left = Math.max(8, Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8)) + 'px';
  tip.style.top = e.clientY + 24 + 'px';
}
ring.addEventListener('pointermove', (e) => showTip(e, `<b>${Math.round(scrollP * 100)}%</b><span>страницы · двойной щелчок — в начало</span>`));
ring.addEventListener('pointerleave', () => { tip.hidden = true; });
ring.addEventListener('dblclick', () => scrollTo({ top: 0, behavior: 'smooth' }));

const themeBtn = $('#theme-btn');
function setTheme(t, save = true) {
  root.classList.add('theme-anim');
  root.dataset.theme = t;
  themeBtn.setAttribute('aria-pressed', String(t === 'light'));
  if (save) try { localStorage.setItem('write.site.theme', t); } catch (e) { }
  $('meta[name=theme-color]').content = t === 'light' ? '#e5dece' : '#121110';
  setTimeout(() => root.classList.remove('theme-anim'), 420);
}
themeBtn.addEventListener('click', () => setTheme(root.dataset.theme === 'light' ? 'dark' : 'light'));
themeBtn.setAttribute('aria-pressed', String(root.dataset.theme === 'light'));

$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href');
  const t = id.length > 1 && $(id);
  if (!t) return;
  e.preventDefault();
  if (id === '#top') scrollTo({ top: 0, behavior: 'smooth' });
  else t.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
}));


const SHORT = 'в|во|к|ко|с|со|у|о|об|обо|и|а|но|да|на|по|за|из|от|до|не|ни|что|как|для|при|без|над|под|про|или|же|бы|ли|это|то';
const RE_SHORT = new RegExp(`(?:^|[\\s\\u00A0(«„—])(?:${SHORT})\\s$`, 'i');
const RE_INIT = /(?:^|[\s ])[А-ЯЁA-Z]\.\s$/;
const OPEN_BEFORE = /[\s (\[{—–«„\-]$/;
function quoteStack(t) {
  const st = [];
  for (const ch of t) {
    if (ch === '«' || ch === '„') st.push(ch);
    else if ((ch === '»' || ch === '“') && st.length) st.pop();
  }
  return st;
}
function typoRule(b) {
  const n = b.length;
  if (b.endsWith('"')) {
    const pre = b.slice(0, -1);
    const opening = pre === '' || OPEN_BEFORE.test(pre);
    const st = quoteStack(pre);
    const q = opening ? (st.length === 0 ? '«' : '„') : (st.length && st[st.length - 1] === '„' ? '“' : '»');
    return [n - 1, n, q];
  }
  if (b.endsWith('<<')) return [n - 2, n, '«'];
  if (b.endsWith('>>')) return [n - 2, n, '»'];
  if (b.endsWith('...')) return [n - 3, n, '…'];
  if (/^-\s$/.test(b)) return [0, n, '—' + NB];
  if (/[\s ]--\s$/.test(b)) return [n - 4, n, NB + '— '];
  if (/[\s ]-\s$/.test(b)) return [n - 3, n, NB + '— '];
  if (/[^\s\-]--$/.test(b)) return [n - 3, n, b[n - 3] + '—'];
  if (b.slice(-1) !== NB && RE_SHORT.test(b)) return [n - 1, n, NB];
  if (b.slice(-1) !== NB && RE_INIT.test(b)) return [n - 1, n, NB];
  return null;
}
function typoAppend(text, ch) {
  let t = text + ch;
  const ps = t.lastIndexOf('\n') + 1;
  const r = typoRule(t.slice(ps));
  if (r) t = t.slice(0, ps + r[0]) + r[2] + t.slice(ps + r[1]);
  return t;
}
function getOff(el) {
  const s = getSelection();
  if (!s.rangeCount || !el.contains(s.anchorNode)) return null;
  const r = s.getRangeAt(0);
  const pre = document.createRange();
  pre.selectNodeContents(el);
  pre.setEnd(r.endContainer, r.endOffset);
  return pre.toString().length;
}
function setOff(el, off) {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let n, acc = 0;
  const r = document.createRange();
  while ((n = w.nextNode())) {
    if (acc + n.length >= off) { r.setStart(n, off - acc); r.collapse(true); break; }
    acc += n.length;
  }
  if (!n) { r.selectNodeContents(el); r.collapse(false); }
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
}
function offIn(el, node, off) {
  const r = document.createRange();
  r.selectNodeContents(el);
  r.setEnd(node, off);
  return r.toString().length;
}
const DICT = {
  'превет': ['привет'], 'ашибка': ['ошибка'], 'ашибки': ['ошибки'], 'ашибок': ['ошибок'], 'малако': ['молоко'], 'карова': ['корова'], 'сабака': ['собака'],
  'пожалуста': ['пожалуйста'], 'канешно': ['конечно'], 'сдесь': ['здесь'], 'жызнь': ['жизнь'], 'извените': ['извините'], 'програма': ['программа'],
  'агенство': ['агентство'], 'интерестно': ['интересно'], 'щас': ['сейчас', 'час'], 'вобщем': ['в общем'], 'здраствуйте': ['здравствуйте'], 'карандош': ['карандаш'],
  'тоисть': ['то есть'], 'приветсвую': ['приветствую'], 'ученик': [], 'будующее': ['будущее'], 'растояние': ['расстояние'], 'коректор': ['корректор'],
  'ошипка': ['ошибка'], 'тихо': [], 'рукапись': ['рукопись'], 'редактар': ['редактор'], 'типаграфия': ['типография'], 'абзатс': ['абзац'],
};
function spellWords(text, ignored) {
  const out = [];
  const re = /[А-Яа-яЁё]+/g;
  let m;
  while ((m = re.exec(text))) {
    const lw = m[0].toLowerCase();
    if (DICT[lw] && DICT[lw].length && !ignored.has(lw)) out.push({ from: m.index, to: m.index + m[0].length, word: m[0], lw });
  }
  return out;
}
function makeEditor(el, o = {}) {
  const st = { typo: o.typo ?? (() => false), spell: o.spell ?? (() => false), nb: o.nb ?? (() => false), ignored: new Set(), user: new Set(), timer: 0, el };
  let menu = null;
  function render(text, off, withSpell) {
    let html = '';
    const marks = withSpell ? spellWords(text, new Set([...st.ignored, ...st.user])) : [];
    let pos = 0;
    const plain = (s) => {
      let h = esc(s);
      if (st.nb()) h = h.replace(/ /g, '<span class="nb"> </span>');
      return h;
    };
    for (const m of marks) { html += plain(text.slice(pos, m.from)) + `<span class="sp" data-w="${esc(m.lw)}">${esc(m.word)}</span>`; pos = m.to; }
    html += plain(text.slice(pos));
    el.innerHTML = html;
    if (off != null) setOff(el, off);
  }
  st.render = (off) => render(el.textContent, off, !!el.querySelector('.sp') || false);
  st.paint = () => { const off = document.activeElement === el ? getOff(el) : null; render(el.textContent, off, st.spell()); };
  st.set = (text) => { render(text, null, false); schedule(); };
  function schedule() {
    clearTimeout(st.timer);
    if (!st.spell()) { if (el.querySelector('.sp')) st.paint(); return; }
    st.timer = setTimeout(() => st.paint(), 700);
  }
  el.addEventListener('input', (e) => {
    closeMenu();
    let text = el.textContent;
    let off = getOff(el);
    let changed = false;
    if (st.typo() && e.inputType === 'insertText' && off != null) {
      const ps = text.lastIndexOf('\n', off - 1) + 1;
      const r = typoRule(text.slice(ps, off));
      if (r) { text = text.slice(0, ps + r[0]) + r[2] + text.slice(ps + r[1]); off = ps + r[0] + r[2].length; changed = true; }
    }
    if (changed || el.querySelector('.sp') || st.nb()) render(text, off, false);
    o.onChange && o.onChange(text);
    schedule();
  });
  el.addEventListener('paste', (e) => {
    e.preventDefault();
    const t = (e.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertText', false, t);
  });
  function closeMenu() { if (menu) { menu.remove(); menu = null; } }
  function openMenu(span, x, y) {
    closeMenu();
    const lw = span.dataset.w;
    menu = document.createElement('div');
    menu.className = 'ctxmenu scope';
    menu.dataset.theme = root.dataset.theme || 'dark';
    const sug = (DICT[lw] || []).map((s) => `<button class="sug" data-s="${esc(s)}">${esc(s)}</button>`).join('');
    menu.innerHTML = `${sug}<hr><button data-a="ign">Отставить</button><button data-a="add">В словарь</button>`;
    document.body.appendChild(menu);
    const r = span.getBoundingClientRect();
    const mh = menu.offsetHeight;
    let top = r.bottom + 6; if (top + mh > innerHeight - 8) top = r.top - mh - 6;
    menu.style.left = clamp(r.left, 8, innerWidth - menu.offsetWidth - 8) + 'px';
    menu.style.top = top + 'px';
    menu.addEventListener('mousedown', (e) => e.preventDefault());
    menu.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const text = el.textContent;
      if (b.dataset.s) {
        const start = offIn(el, span.firstChild, 0), end = start + span.textContent.length;
        const w = span.textContent;
        const rep = w[0] === w[0].toUpperCase() ? b.dataset.s[0].toUpperCase() + b.dataset.s.slice(1) : b.dataset.s;
        const nt = text.slice(0, start) + rep + text.slice(end);
        render(nt, start + rep.length, true);
        o.onChange && o.onChange(nt);
      } else {
        (b.dataset.a === 'ign' ? st.ignored : st.user).add(lw);
        render(text, null, true);
      }
      closeMenu();
    });
  }
  el.addEventListener('contextmenu', (e) => {
    const sp = e.target.closest && e.target.closest('.sp');
    if (!sp) return;
    e.preventDefault();
    openMenu(sp, e.clientX, e.clientY);
  });
  el.addEventListener('click', (e) => {
    const sp = e.target.closest && e.target.closest('.sp');
    if (sp && matchMedia('(hover: none)').matches) openMenu(sp);
  });
  addEventListener('pointerdown', (e) => { if (menu && !menu.contains(e.target)) closeMenu(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  addEventListener('scroll', closeMenu, { passive: true });
  return st;
}


(function hero() {
  const pm = $('#hero-pm');
  const title = 'Письмо домой';
  const body = 'Бригадир сказал: "план -- закон..." и ушёл в цех. В красном уголке остался свет лампы — и я дописал письмо: превет родным, мы строим новую жизнь.';
  const rnd = (a, b) => a + Math.random() * (b - a);
  function view(t, b, o = {}) {
    const bodyHtml = (() => {
      let h = esc(b);
      if (o.sp) h = h.replace('превет', '<span class="sp">превет</span>');
      if (o.red) h = h.replace('свет лампы', '<span class="acc">свет лампы</span>');
      return h;
    })();
    const caret = `<span class="caret${o.typing ? ' typing' : ''}"></span>`;
    pm.innerHTML = `<div class="h h1" style="font-size:1.9em;line-height:1.18;margin-bottom:.7em">${esc(t)}${o.line === 0 ? caret : ''}</div>` + (b || o.line === 1 ? `<p>${bodyHtml}${o.line === 1 ? caret : ''}</p>` : '');
  }
  if (REDUCED) {
    const final = body.replace('"план -- закон..."', '«план — закон…»');
    view(title, final, { sp: true, red: true });
    return;
  }
  view('', '', { line: 0 });
  (async () => {
    await sleep(2100);
    let t = '';
    for (const ch of title) { t += ch; view(t, '', { line: 0, typing: true }); await sleep(rnd(45, 95)); }
    await sleep(500);
    let b = '';
    view(t, b, { line: 1 });
    for (const ch of body) {
      b = typoAppend(b, ch);
      view(t, b, { line: 1, typing: true });
      await sleep(/[—,.:]/.test(ch) ? rnd(160, 260) : rnd(22, 58));
    }
    view(t, b, { line: 1 });
    await sleep(800);
    view(t, b, { line: 1, sp: true });
    await sleep(900);
    view(t, b, { line: 1, sp: true, red: true });
  })();
})();
(function nbspPass() {
  const re = new RegExp('(^|[\\s(«„])(' + SHORT + ')\\s', 'gi');
  const w = document.createTreeWalker($('main'), NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest('[contenteditable],script,style,textarea,.pm,.paper') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  const nodes = []; let n; while ((n = w.nextNode())) nodes.push(n);
  nodes.forEach((t) => {
    let s = t.nodeValue.replace(/\s+—/g, NB + '—');
    s = s.replace(re, '$1$2' + NB).replace(re, '$1$2' + NB);
    s = s.replace(/(\d)\s+(%|мс|МБ|зн\.)/g, '$1' + NB + '$2');
    if (s !== t.nodeValue) t.nodeValue = s;
  });
})();
(function manifest() {
  const box = $('#manifest'), t = $('#manifest-t');
  const words = [];
  (function wrap(node) {
    [...node.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) frag.append(p);
          else { const s = document.createElement('span'); s.className = 'w'; s.textContent = p; words.push(s); frag.append(s); }
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1) wrap(c);
    });
  })(t);
  function upd() {
    const r = box.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - innerHeight), 0, 1);
    const n = Math.round(clamp((p - 0.04) / 0.8, 0, 1) * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  }
  addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true });
  addEventListener('resize', upd);
  upd();
})();


(function vault() {
  const pass = $('#v-pass'), txt = $('#v-text');
  const bSeal = $('#v-seal'), bOpen = $('#v-open'), bWrong = $('#v-wrong');
  const load = $('#v-load'), file = $('#v-file'), hex = $('#v-hex'), nameEl = $('#v-name');
  const note = $('#v-note'), meter = $('#v-meter');
  const enc = new TextEncoder(), dec = new TextDecoder();
  const ITER = 600000;
  let rec = null;
  const toHex = (u8) => [...u8].map((b) => b.toString(16).padStart(2, '0')).join('');
  const say = (t, c = '') => { note.className = 'vault-note ' + c; note.textContent = t; };
  async function derive(p, salt) {
    const base = await crypto.subtle.importKey('raw', enc.encode(p), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  const ok = !!(window.crypto && crypto.subtle);
  if (!ok) say('Шифрование в браузере недоступно: откройте сайт по https или с localhost.', 'err');
  function busy(on) { load.classList.toggle('on', on); [bSeal, bOpen, bWrong].forEach((b) => { b.style.pointerEvents = on ? 'none' : ''; b.style.opacity = on ? .5 : ''; }); }
  bSeal.addEventListener('click', async () => {
    if (!ok) return;
    if (!pass.value) { say('Придумайте пароль — любой.', 'err'); pass.focus(); return; }
    busy(true); say('Пароль превращается в ключ…');
    await sleep(60);
    const t0 = performance.now();
    try {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await derive(pass.value, salt);
      const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(txt.value))));
      const ms = Math.round(performance.now() - t0);
      rec = { salt, iv, ct };
      file.dataset.state = 'full';
      nameEl.textContent = toHex(salt).slice(0, 8) + '.body.a';
      hex.innerHTML = `<i>salt</i> ${toHex(salt)}\n<i>iv</i>   ${toHex(iv)}\n<i>data</i>  ${toHex(ct)}`;
      meter.hidden = false;
      meter.innerHTML = `<span><b>${ms} мс</b>на ключ и шифрование</span><span><b>${ITER.toLocaleString('ru-RU')}</b>итераций</span><span><b>${ct.length} байт</b>шифртекст + метка</span><span><b>AES-GCM</b>256 бит</span>`;
      say('Запечатано. Теперь это просто байты — без пароля из них не достать ни слова.', 'ok');
      bOpen.disabled = bWrong.disabled = false;
    } catch (e) { say('Не получилось: ' + e.message, 'err'); }
    busy(false);
  });
  async function tryOpen(p, label) {
    if (!rec) return;
    busy(true); say(label);
    await sleep(60);
    try {
      const key = await derive(p, rec.salt);
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: rec.iv }, key, rec.ct);
      const text = JSON.parse(dec.decode(pt));
      note.className = 'vault-note';
      note.innerHTML = '<div class="unsealed"></div>';
      note.firstChild.textContent = text;
    } catch (e) {
      say('Неверный пароль. AES-GCM отвергает запись целиком — подсказок и частичного чтения нет. Восстановить нельзя.', 'err');
    }
    busy(false);
  }
  bOpen.addEventListener('click', () => tryOpen(pass.value, 'Проверяем пароль…'));
  bWrong.addEventListener('click', () => tryOpen(pass.value + '1', 'Пробуем чужой пароль…'));
})();


const SAMPLE = 'В тихой комнате за окном шёл мелкий дождь, и никто не спешил нарушить это спокойствие: каждый занимался своим делом. Старый дом помнил многое — шаги на лестнице, смех за обедом, долгие разговоры допоздна. Утром, когда свет ложился на стол, становилось ясно, что день будет длинным.';
const emCache = new Map();
function emPerChar(px) {
  const k = Math.max(8, Math.round(px * 4) / 4);
  if (emCache.has(k)) return emCache.get(k);
  const c = (emPerChar.ctx ||= document.createElement('canvas').getContext('2d'));
  c.font = `460 ${k}px Literata, Georgia, serif`;
  let v = c.measureText(SAMPLE).width / [...SAMPLE].length / k;
  if (!(v > 0.2 && v < 1)) v = 0.55;
  emCache.set(k, v);
  return v;
}

(function typeDemo() {
  const paper = $('#type-paper'), pm = $('#type-pm'), meas = $('#measure');
  const state = { typo: true, nb: false, fs: 18, lh: 155 };
  const first = 'Родина' + NB + '— это наш общий дом, а труд — дело чести. Всё, что нужно строителю, —' + NB + 'план, свет и час, когда никто не' + NB + 'мешает.';
  const ed = makeEditor(pm, { typo: () => state.typo, nb: () => state.nb });
  ed.set(first);
  function apply() {
    paper.style.setProperty('--fs', state.fs);
    paper.style.setProperty('--lhk', state.lh / 100);
    $('#t-fs-o').textContent = state.fs + ' px';
    const em = emPerChar(state.fs);
    meas.style.maxWidth = (em * 64).toFixed(2) + 'em';
    $('#t-lh').style.setProperty('--fill', ((state.lh - 120) / 40 * 100) + '%');
  }
  document.fonts.load('460 18px Literata', SAMPLE).then(() => { emCache.clear(); apply(); }).catch(() => {});
  apply();
  const tog = (id, key, after) => $(id).addEventListener('click', (e) => {
    state[key] = !state[key];
    e.currentTarget.setAttribute('aria-pressed', String(state[key]));
    after && after();
  });
  tog('#t-typo', 'typo');
  tog('#t-nb', 'nb', () => ed.set(pm.textContent));
  tog('#t-measure', 'measure', () => meas.classList.toggle('show', state.measure));
  $('#t-fs-').addEventListener('click', () => { state.fs = Math.max(16, state.fs - 1); apply(); });
  $('#t-fs\\+').addEventListener('click', () => { state.fs = Math.min(30, state.fs + 1); apply(); });
  $('#t-lh').addEventListener('input', (e) => { state.lh = +e.target.value; apply(); });
  $('#t-reset').addEventListener('click', () => { ed.set(''); pm.focus(); });
  let typing = false;
  $$('[data-type]').forEach((b) => b.addEventListener('click', async () => {
    if (typing) return;
    typing = true;
    if (!state.typo) { state.typo = true; $('#t-typo').setAttribute('aria-pressed', 'true'); }
    let t = '';
    ed.set('');
    for (const ch of b.dataset.type) {
      t = typoAppend(t, ch);
      ed.set(t);
      await sleep(/[.,—]/.test(ch) ? 150 : 48);
    }
    typing = false;
  }));
  $('#t-lh').style.setProperty('--fill', '87%');
})();


(function sheets() {
  const box = $('#sheets'), twin = $('#twin'), main = $('#sh-main'), aux = $('#sh-aux');
  const caps = $$('#sheets-cap > div'), bar = $('#sheets-bar'), btn = $('#sheet-btn');
  let step = -1;
  function upd() {
    const r = box.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - innerHeight), 0, 1);
    const W = twin.clientWidth;
    const seam = 14;
    const narrow = W < 760;
    const w = narrow ? W * 0.86 : (W - seam * 2) / 2;
    twin.style.setProperty('--w', w + 'px');
    const t = ease(clamp((p - 0.2) / 0.3, 0, 1));
    if (narrow) {
      const l = (W - w) / 2;
      main.style.left = l + 'px'; aux.style.left = l + w + seam + 'px';
      const dx = -(w + seam) * t;
      main.style.transform = `translateX(${dx}px)`;
      aux.style.transform = `translateX(${dx}px)`;
    } else {
      main.style.left = (W - w) / 2 + 'px';
      aux.style.left = seam / 2 + seam + w + 'px';
      main.style.transform = `translateX(${t * (seam / 2 - (W - w) / 2)}px)`;
      aux.style.transform = `translateX(${(1 - t) * (W - (seam * 1.5 + w))}px)`;
    }
    aux.style.opacity = clamp(t * 1.6, 0, 1);
    bar.style.width = p * 100 + '%';
    const s = p < 0.16 ? 0 : p < 0.6 ? 1 : 2;
    if (s !== step) { step = s; caps.forEach((c, i) => c.classList.toggle('on', i === s)); }
    btn.setAttribute('aria-pressed', String(t > 0.5));
  }
  addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true });
  addEventListener('resize', upd);
  upd();
  btn.addEventListener('click', () => {
    const r = box.getBoundingClientRect();
    const range = r.height - innerHeight;
    const target = scrollY + r.top + range * (btn.getAttribute('aria-pressed') === 'true' ? 0.05 : 0.7);
    scrollTo({ top: target, behavior: 'smooth' });
  });
})();


(function marks() {
  const pm = $('#marks-pm');
  const N = NB;
  const paras = [
    { h: true, t: 'Заметки агитатора', m: [] },
    { t: 'Хорошая беседа с' + N + 'людьми рождается не' + N + 'сразу. Сначала' + N + '— черновик, потом' + N + '— правка, а' + N + 'потом долгие вечера в' + N + 'красном уголке, когда вычёркиваешь лишнее и' + N + 'радуешься, что' + N + 'стало яснее.', m: [], b: null },
    { t: 'Алая линия напоминает: здесь надо вернуться к' + N + 'цифрам. Маркер говорит: это главное. А' + N + 'закладка помнит, когда вы' + N + 'здесь были.', m: [] },
  ];
  const bms = [];
  let armed = false;
  function addInt(list, type, from, to) {
    const same = list.filter((x) => x.type === type);
    const others = list.filter((x) => x.type !== type);
    const cov = same.some((x) => x.from <= from && x.to >= to);
    let out = [];
    if (cov) {
      for (const x of same) {
        if (x.to <= from || x.from >= to) out.push(x);
        else { if (x.from < from) out.push({ ...x, to: from }); if (x.to > to) out.push({ ...x, from: to }); }
      }
    } else {
      let a = from, b = to;
      for (const x of same) { if (x.to >= a && x.from <= b) { a = Math.min(a, x.from); b = Math.max(b, x.to); } else out.push(x); }
      out.push({ type, from: a, to: b, fresh: true });
    }
    return [...others, ...out];
  }
  function segHtml(p) {
    const t = p.t;
    const cuts = new Set([0, t.length]);
    p.m.forEach((m) => { cuts.add(m.from); cuts.add(m.to); });
    const pts = [...cuts].sort((a, b) => a - b);
    let html = '';
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      let s = esc(t.slice(a, b));
      const act = p.m.filter((m) => m.from <= a && m.to >= b);
      for (const m of act) {
        const f = m.fresh ? ' fresh' : '';
        if (m.type === 'b') s = `<strong>${s}</strong>`;
        else if (m.type === 'i') s = `<em>${s}</em>`;
        else if (m.type === 'mk') s = `<span class="mk-sw${f}">${s}</span>`;
        else if (m.type === 'acc') s = `<span class="acc${f}">${s}</span>`;
      }
      html += s;
    }
    return html;
  }
  const fmt = (d) => `${d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}, ${d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
  function render() {
    pm.innerHTML = paras.map((p, i) => {
      const bm = bms.find((b) => b.p === i);
      const mark = bm ? `<svg class="bm" viewBox="0 0 8 9" aria-hidden="true"><path d="M0 0h8v8.4l-4-3.5-4 3.5z"/></svg><i class="bm-hit" data-i="${i}"></i>` : '';
      if (p.h) return `<h1 data-i="${i}" style="position:relative">${mark}${segHtml(p)}</h1>`;
      return `<p data-i="${i}">${mark}${segHtml(p)}</p>`;
    }).join('');
    paras.forEach((p) => p.m.forEach((m) => { m.fresh = false; }));
  }
  function selParas() {
    const s = getSelection();
    if (!s.rangeCount || s.isCollapsed) return [];
    const r = s.getRangeAt(0);
    if (!pm.contains(r.commonAncestorContainer)) return [];
    const out = [];
    $$('[data-i]', pm).forEach((el) => {
      if (!r.intersectsNode(el)) return;
      const i = +el.dataset.i;
      const bmHit = $$('.bm, .bm-hit', el); // не входят в текст: они пустые
      const len = paras[i].t.length;
      let from = 0, to = len;
      const textStart = (n, o) => { const rr = document.createRange(); rr.selectNodeContents(el); rr.setEnd(n, o); return rr.toString().length; };
      if (el.contains(r.startContainer)) from = textStart(r.startContainer, r.startOffset);
      if (el.contains(r.endContainer)) to = textStart(r.endContainer, r.endOffset);
      if (to > from) out.push({ i, from, to });
    });
    return out;
  }
  function apply(type) {
    const sel = selParas();
    if (!sel.length) { flashHint(); return; }
    sel.forEach(({ i, from, to }) => { paras[i].m = addInt(paras[i].m, type, from, to); });
    getSelection().removeAllRanges();
    render();
  }
  function flashHint() {
    const h = $('#marks-paper').parentElement.querySelector('.hint');
    h.style.transition = 'color 200ms linear'; h.style.color = 'var(--accent)';
    setTimeout(() => { h.style.color = ''; }, 900);
  }
  function bookmark() {
    const s = getSelection();
    let i = 1;
    if (s.rangeCount && pm.contains(s.anchorNode)) { const el = (s.anchorNode.nodeType === 3 ? s.anchorNode.parentElement : s.anchorNode).closest('[data-i]'); if (el) i = +el.dataset.i; }
    const k = bms.findIndex((b) => b.p === i);
    if (k >= 0) bms.splice(k, 1); else bms.push({ p: i, t: new Date() });
    render();
  }
  function clearAcc() { paras.forEach((p) => { p.m = p.m.filter((m) => m.type !== 'acc'); }); render(); }
  const rib = $('#mini-rib');
  rib.addEventListener('mousedown', (e) => e.preventDefault());
  rib.addEventListener('click', (e) => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    if (b.dataset.m === 'bm') bookmark(); else apply(b.dataset.m);
  });
  pm.addEventListener('pointermove', (e) => {
    const h = e.target.closest && e.target.closest('.bm-hit');
    if (!h) { if (!tip.hidden && tip.dataset.who === 'bm') tip.hidden = true; return; }
    const b = bms.find((x) => x.p === +h.dataset.i);
    tip.dataset.who = 'bm';
    showTip(e, `<b>Закладка</b><span>${fmt(b.t)}</span>`);
  });
  pm.addEventListener('pointerleave', () => { if (tip.dataset.who === 'bm') tip.hidden = true; });
  pm.addEventListener('click', (e) => {
    const h = e.target.closest && e.target.closest('.bm-hit');
    if (!h || bms.length < 2) return;
    const order = bms.map((b) => b.p).sort((a, b) => a - b);
    const next = order.find((x) => x > +h.dataset.i) ?? order[0];
    $(`[data-i="${next}"]`, pm).scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  addEventListener('keydown', (e) => {
    if (!inView($('#marks-paper'), 80)) return;
    if (e.key === 'F1') { e.preventDefault(); apply('acc'); }
    else if (e.key === 'F2') { e.preventDefault(); clearAcc(); }
  });
  render();
  const io = new IntersectionObserver((es) => {
    if (!es[0].isIntersecting || armed) return;
    armed = true; io.disconnect();
    setTimeout(() => {
      const p1 = paras[1].t, p2 = paras[2].t;
      const a = p1.indexOf('долгие вечера');
      paras[1].m.push({ type: 'mk', from: a, to: a + 'долгие вечера'.length, fresh: true });
      paras[2].m.push({ type: 'acc', from: 0, to: 'Алая линия напоминает'.length, fresh: true });
      bms.push({ p: 2, t: new Date() });
      render();
    }, 500);
  }, { threshold: 0.5 });
  io.observe($('#marks-paper'));
})();


(function quiet() {
  const sp = $('#spell-pm');
  const ed = makeEditor(sp, { spell: () => true });
  ed.set('Здраствуйте, товарищи! Это сводка за смену. Пишем без ашибок, но малако для столовой привезли поздно.');
  setTimeout(() => ed.paint(), 600);
  const tone = $('#sp-tone');
  const setTone = () => { $('#spell-paper').style.setProperty('--spell-tone', (0.12 + tone.value / 100 * 0.78).toFixed(2)); tone.style.setProperty('--fill', tone.value + '%'); };
  tone.addEventListener('input', setTone); setTone();
  const paper = $('#lock-paper'), lp = $('#lock-pm'), bars = $('#lock-bars');
  const btn = $('#lock-btn'), st = $('#stealth-btn'), stT = $('#stealth-t');
  let locked = false, stealth = false, idle = 0;
  function barsImg() {
    const fs = 18, lh = fs * 1.55;
    const h = lp.offsetHeight;
    const rows = Math.max(3, Math.floor(h / lh));
    let seed = 7;
    const r = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const bh = Math.round(lh * 0.74), y0 = Math.round((lh - bh) / 2);
    let rects = '', line = 0, para = 3 + Math.floor(r() * 4);
    for (let i = 0; i < rows; i++) {
      line++;
      const last = line >= para;
      const w = last ? 22 + r() * 48 : 100;
      if (last) { line = 0; para = 2 + Math.floor(r() * 4); }
      rects += `<rect x="0" y="${i * lh + y0}" width="${w.toFixed(1)}" height="${bh}" fill="#000"/>`;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ${rows * lh}" preserveAspectRatio="none">${rects}</svg>`;
    bars.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    bars.style.backgroundSize = `100% ${rows * lh}px`;
  }
  function setLock(v) {
    if (v === locked) return;
    locked = v;
    if (v) barsImg();
    paper.classList.toggle('locked', v);
    btn.textContent = v ? 'Открыть · F10' : 'Запереть · F10';
    idle = 0; stT.textContent = '';
  }
  btn.addEventListener('click', () => setLock(!locked));
  st.addEventListener('click', () => { stealth = !stealth; st.setAttribute('aria-pressed', String(stealth)); idle = 0; stT.textContent = ''; });
  const act = () => { idle = 0; };
  ['pointermove', 'keydown', 'wheel', 'pointerdown', 'scroll'].forEach((ev) => addEventListener(ev, act, { passive: true }));
  setInterval(() => {
    if (!stealth || locked || !inView(paper)) return;
    idle += 0.25;
    const left = Math.ceil(6 - idle);
    stT.textContent = left > 0 ? left + ' с' : '';
    if (idle >= 6) setLock(true);
  }, 250);
  addEventListener('keydown', (e) => {
    if (e.key === 'F10' && inView($('#quiet'), 80)) { e.preventDefault(); setLock(!locked); }
  });
})();



const CORPUS = {
  'Классики': {
    'В. И. Ленин.txt': '# Об электрификации\nКоммунизм — это есть Советская власть плюс электрификация всей страны. — VIII Всероссийский съезд Советов, декабрь 1920 года.\n# О теории\nБез революционной теории не может быть и революционного движения. — «Что делать?», 1902 год.',
    'И. В. Сталин.txt': '# О кадрах\nКадры решают всё. — Речь перед выпускниками военных академий, 4 мая 1935 года.\n# О жизни\nЖить стало лучше, товарищи. Жить стало веселее. А когда весело живётся, работа спорится. — Первое Всесоюзное совещание стахановцев, 17 ноября 1935 года.',
    'Маркс и Энгельс.txt': '# Манифест Коммунистической партии\nПризрак бродит по Европе — призрак коммунизма.\nПролетарии всех стран, соединяйтесь! — завершающие слова Манифеста, 1848 год.',
  },
  'Энциклопедия': {
    'Справочник.txt': '# Днепрогэс\nДнепровская гидроэлектростанция имени В. И. Ленина на реке Днепр. Строилась с 1927 года, пущена в 1932 году. Мощность первоначально — 558 МВт.\n# Магнитогорск\nМагнитогорский металлургический комбинат. Первая доменная печь задута 31 января 1932 года.\n# Московский метрополитен\nОткрыт 15 мая 1935 года. Первая очередь — 11,2 км и 13 станций.\n# Первая пятилетка\nПлан развития народного хозяйства на 1928–1932 годы. Объявлена выполненной досрочно — за четыре года и три месяца.\n# Образование СССР\nСоюз Советских Социалистических Республик образован 30 декабря 1922 года.\n# Московский университет\nОснован в 1755 году.',
    'Хронология.txt': '# 1941\n22 июня — начало Великой Отечественной войны. 5 декабря — начало контрнаступления под Москвой.\n# 1942–1943\nСталинградская битва: 17 июля 1942 года — 2 февраля 1943 года.\n# 1944\n27 января — полностью снята блокада Ленинграда.\n# 1945\n9 мая — День Победы. 24 июня — Парад Победы на Красной площади.\n# 1946\nНачало четвёртой пятилетки — пятилетки восстановления и развития народного хозяйства.',
  },
  'Мои статьи': {
    'Итоги года.md': '# Итоги года\nПлан по цеху выполнен на 112 %. Брака нет. Лучшая бригада — бригада товарища Орлова.\n# Выводы\nПродолжать работать так же — и ещё лучше.',
    'Выписки к докладу.md': '# Радиообращение\nНаше дело правое. Враг будет разбит. Победа будет за нами. — В. М. Молотов, 22 июня 1941 года.',
    'Письма домой.txt': '# Письмо маме\nДорогая мама! Пишу из Магнитогорска. Работаем в три смены, но настроение у всех бодрое: строим новую жизнь. Скоро приеду.',
  },
};

function Library(host, o = {}) {
  const tabs = Object.keys(CORPUS);
  const S = { tab: tabs[0], file: null, q: '', scope: 'file', read: null, cur: 0 };
  const rxq = (q) => new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig');
  const hl = (s, q) => {
    if (!q) return esc(s);
    const re = rxq(q); let out = '', last = 0, m;
    while ((m = re.exec(s))) { out += esc(s.slice(last, m.index)) + '<mark>' + esc(m[0]) + '</mark>'; last = m.index + m[0].length; if (!m[0]) re.lastIndex++; }
    return out + esc(s.slice(last));
  };
  host.innerHTML = `<div class="pw-bar lb-bar" style="cursor:default"><button class="chip lb-back" hidden style="height:34px;padding:0 12px" aria-label="Назад">←</button>
      <label class="arch-search" style="height:34px"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="m10.6 10.6 3.2 3.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg><input class="src-find" placeholder="Поиск" autocomplete="off" spellcheck="false" aria-label="Поиск по библиотеке"></label>
      <button class="chip lb-scope" style="height:34px;gap:8px;display:inline-flex;align-items:center" title="Искать по открытому файлу или по всей вкладке"></button></div>
    <div class="src-tabs"></div><div class="src-files"></div><div class="lb-meta"></div><div class="src-list"></div>
    <div class="lb-acts"><span class="kbd">Ctrl</span><span class="kbd">C</span><span>— скопировать выделенное</span></div>`;
  const $in = $('.src-find', host), $tabs = $('.src-tabs', host), $files = $('.src-files', host), $meta = $('.lb-meta', host);
  const $list = $('.src-list', host), $back = $('.lb-back', host), $scope = $('.lb-scope', host), $acts = $('.lb-acts', host);
  const files = () => Object.keys(CORPUS[S.tab]);
  function render() {
    const fl = files();
    if (!fl.includes(S.file)) S.file = fl[0];
    const q = S.q.trim();
    $back.hidden = !S.read;
    $scope.innerHTML = (S.scope === 'file' ? glyph('file', 'picon') + 'Файл' : glyph('folder', 'picon') + 'Вкладка');
    $in.placeholder = 'Поиск по ' + (S.scope === 'file' ? 'файлу' : 'вкладке «' + S.tab + '»');
    $tabs.innerHTML = tabs.map((t) => `<button class="${t === S.tab ? 'on' : ''}" data-tab="${esc(t)}">${esc(t)}</button>`).join('');
    $files.innerHTML = fl.map((f) => `<button class="${f === S.file ? 'on' : ''}" data-file="${esc(f)}">${esc(f.replace(/\.(txt|md)$/, ''))}<small>${f.slice(f.lastIndexOf('.'))}</small></button>`).join('');
    $acts.classList.toggle('on', !!S.read);
    $files.hidden = !!S.read;
    $tabs.hidden = !!S.read;
    if (S.read) {
      const text = CORPUS[S.read.tab][S.read.file];
      $list.innerHTML = '<div class="src-read">' + text.split('\n').map((l) => l.startsWith('# ') ? `<h3>${esc(l.slice(2))}</h3>` : `<p>${hl(l, q)}</p>`).join('') + '</div>';
      const ms = $$('mark', $list);
      if (ms.length) {
        S.cur = ((S.cur % ms.length) + ms.length) % ms.length;
        ms[S.cur].classList.add('cur');
        $list.scrollTop = Math.max(0, ms[S.cur].offsetTop - $list.clientHeight / 2);
        $meta.innerHTML = `<span>${esc(S.read.file)}</span><span class="nav"><button data-nav="-1" aria-label="Предыдущее">↑</button><b>${S.cur + 1} / ${ms.length}</b><button data-nav="1" aria-label="Следующее">↓</button></span>`;
      } else {
        $meta.innerHTML = `<span>${esc(S.read.file)}</span>`;
        const h3 = S.read.h && $$('h3', $list).find((x) => x.textContent === S.read.h);
        if (h3) $list.scrollTop = Math.max(0, h3.offsetTop - 12);
      }
      return;
    }
    if (!q) {
      const text = CORPUS[S.tab][S.file];
      const toc = text.split('\n').filter((l) => l.startsWith('# ')).map((l) => l.slice(2));
      $list.innerHTML = toc.map((h) => `<button class="src-hit" data-read="${esc(S.file)}" data-at="0" data-h="${esc(h)}"><span class="t">Оглавление</span><span class="s big">${esc(h)}</span></button>`).join('') || '<div class="src-empty">Пустой файл.</div>';
      $meta.innerHTML = `<span>${toc.length} ${toc.length === 1 ? 'раздел' : 'разделов'} · заголовки со знаком #</span>`;
      return;
    }
    const t0 = performance.now();
    const scope = S.scope === 'file' ? [[S.file, CORPUS[S.tab][S.file]]] : Object.entries(CORPUS[S.tab]);
    const hits = []; let total = 0;
    for (const [f, text] of scope) {
      const re = rxq(q); let m, k = 0;
      while ((m = re.exec(text))) {
        total++;
        if (!m[0]) { re.lastIndex++; continue; }
        if (hits.length < 40) {
          const a = Math.max(0, m.index - 56), b = Math.min(text.length, m.index + q.length + 90);
          hits.push({ f, k, s: (a ? '…' : '') + text.slice(a, b).replace(/\n#? ?/g, ' ¶ ') + (b < text.length ? '…' : '') });
        }
        k++;
      }
    }
    const ms = Math.max(0.1, performance.now() - t0);
    $list.innerHTML = hits.map((h) => `<button class="src-hit" data-read="${esc(h.f)}" data-at="${h.k}"><span class="t">${esc(h.f)}</span><span class="s">${hl(h.s, q)}</span></button>`).join('') || '<div class="src-empty">Ничего не найдено.</div>';
    $meta.innerHTML = `<span>найдено <b>${total}</b> · ${ms < 1 ? '< 1' : ms.toFixed(1).replace('.', ',')} мс</span><span>${S.scope === 'file' ? 'в файле' : 'во всей вкладке'}</span>`;
  }
  $in.addEventListener('input', () => { S.q = $in.value; S.read = null; S.cur = 0; render(); });
  host.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t || !host.contains(t)) return;
    if (t.dataset.tab) { S.tab = t.dataset.tab; S.file = null; S.read = null; render(); }
    else if (t.dataset.file) { S.file = t.dataset.file; S.read = null; render(); }
    else if (t === $scope) { S.scope = S.scope === 'file' ? 'tab' : 'file'; S.read = null; render(); }
    else if (t === $back) { S.read = null; render(); }
    else if (t.dataset.nav) { S.cur += +t.dataset.nav; render(); }
    else if (t.dataset.read) { S.file = t.dataset.read; S.read = { tab: S.tab, file: t.dataset.read, h: t.dataset.h || '' }; S.cur = +t.dataset.at || 0; render(); }
  });
  render();
  const api = {
    S, render,
    setTab(t) { S.tab = t; S.file = null; S.read = null; render(); },
    setScope(s) { S.scope = s; S.read = null; render(); },
    reset() { S.q = ''; $in.value = ''; S.read = null; S.cur = 0; S.tab = tabs[0]; S.file = null; S.scope = 'file'; render(); },
    async type(q, step = 85) { S.read = null; S.cur = 0; $in.value = ''; S.q = ''; for (const ch of q) { $in.value += ch; S.q = $in.value; render(); await sleep(step); } },
    open(n = 0) { const b = $$('.src-hit', host)[n]; if (b) b.click(); },
    flash(sel) { const el = $(sel, host); if (el) { el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 700); } },
    select(sub) {
      const ps = $$('.src-read p', host);
      for (const p of ps) {
        const i = p.textContent.indexOf(sub);
        if (i < 0) continue;
        const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        let n, acc = 0; const r = document.createRange(); let started = false;
        while ((n = w.nextNode())) {
          const L = n.length;
          if (!started && acc + L > i) { r.setStart(n, i - acc); started = true; }
          if (started && acc + L >= i + sub.length) { r.setEnd(n, i + sub.length - acc); break; }
          acc += L;
        }
        const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        return sub;
      }
      return '';
    },
    selection() { const s = getSelection(); return s.rangeCount && !s.isCollapsed && host.contains(s.anchorNode) ? s.toString() : ''; },
    flashCopy() { const ks = $$('.lb-acts .kbd', host); ks.forEach((k) => k.classList.add('hit')); setTimeout(() => ks.forEach((k) => k.classList.remove('hit')), 900); },
    focus() { $in.focus({ preventScroll: true }); },
  };
  return api;
}

const PAPERS = [
  ['Фотобумага', '#fbfbf7'], ['Лазурная', '#edf2f7'], ['Калька', '#edeeef'], ['Гознак', '#eef1e6'], ['Тетрадный лист', '#faf8f0'],
  ['Ватман', '#fcf7ea'], ['Винная', '#f6ecee'], ['Газета', '#ebe8de'], ['Общая тетрадь', '#f6efdb'], ['Миллиметровка', '#f3e8d3'],
  ['Обёрточная', '#e8dcc2'],
];
(function appwin() {
  const win = $('#appwin'), body = $('.body', win);
  const paper = $('#aw-paper'), pm = $('#aw-pm');
  const drawer = $('#aw-drawer'), arch = $('#aw-arch');
  const srcW = $('#aw-src'), plW = $('#aw-plans');
  const S = { fs: 18, lh: 155, typo: true, spell: true, paper: 0, theme: 'dark' };
  let open = null;
  const ed = makeEditor(pm, { typo: () => S.typo, spell: () => S.spell, onChange: stats });
  const initial = pm.textContent;
  ed.set(initial);
  function stats() {
    const t = pm.textContent;
    const words = (t.match(/[A-Za-zА-Яа-яЁё0-9]+(?:[-’'][A-Za-zА-Яа-яЁё0-9]+)*/g) || []);
    const v = {
      chars: t.length, nos: t.replace(/\s/g, '').length, words: words.length,
      sent: (t.match(/[^.!?…]+[.!?…]+/g) || []).length || (t.trim() ? 1 : 0),
      par: t.split(/\n+/).filter((x) => x.trim()).length,
      pages: (t.length / 1800).toFixed(1).replace('.', ','),
      read: words.length < 180 ? '< 1 мин' : Math.round(words.length / 180) + ' мин',
    };
    $$('#aw-stats dd').forEach((d) => { d.textContent = v[d.dataset.s]; });
  }
  stats();
  function toast(t) {
    $$('.aw-toast', body).forEach((x) => x.remove());
    const d = document.createElement('div');
    d.className = 'aw-toast';
    d.textContent = t;
    body.appendChild(d);
    setTimeout(() => { d.style.opacity = '0'; setTimeout(() => d.remove(), 300); }, 2600);
  }
  function show(name) {
    open = open === name ? null : name;
    drawer.classList.toggle('open', open === 'more');
    arch.classList.toggle('open', open === 'arch');
    srcW.hidden = open !== 'src';
    plW.hidden = open !== 'plans';
    drawer.setAttribute('aria-hidden', String(open !== 'more'));
    $$('.rib [data-w]', win).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.w === open)));
    if (open === 'src') libApp.render();
    if (open === 'plans') renderPlans();
    if (open === 'arch') renderArch();
    $('#aw-pop').hidden = true;
  }
  $$('.rib [data-w]', win).forEach((b) => b.addEventListener('click', () => show(b.dataset.w)));
  function setTheme2(t) {
    S.theme = t; win.dataset.theme = t;
    $('#aw-theme').setAttribute('aria-pressed', String(t === 'light'));
    $('[data-aw=theme]').setAttribute('aria-pressed', String(t === 'light'));
  }
  function applyType() {
    paper.style.setProperty('--fs', S.fs); paper.style.setProperty('--lhk', S.lh / 100);
    $('#aw-fs').textContent = S.fs + ' px';
    $('#aw-lh').style.setProperty('--fill', ((S.lh - 120) / 40 * 100) + '%');
  }
  applyType();
  $('#aw-theme').addEventListener('click', () => setTheme2(S.theme === 'light' ? 'dark' : 'light'));
  const pop = $('#aw-pop');
  function setPaper(i) {
    S.paper = i;
    paper.style.setProperty('--paper', PAPERS[i][1]);
    $('#aw-paper-name').textContent = PAPERS[i][0];
  }
  pop.innerHTML = PAPERS.map((p, i) => `<button data-i="${i}"><i style="background:${p[1]}"></i>${p[0]}</button>`).join('');
  pop.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    setPaper(+b.dataset.i); pop.hidden = true;
    $$('button', pop).forEach((x, i) => x.classList.toggle('on', i === S.paper));
  });
  drawer.addEventListener('click', (e) => {
    const b = e.target.closest('[data-aw]'); if (!b) return;
    const a = b.dataset.aw;
    if (a === 'fs-') { S.fs = Math.max(16, S.fs - 1); applyType(); }
    else if (a === 'fs+') { S.fs = Math.min(30, S.fs + 1); applyType(); }
    else if (a === 'theme') setTheme2(S.theme === 'light' ? 'dark' : 'light');
    else if (a === 'paper') { pop.hidden = !pop.hidden; $$('button', pop).forEach((x, i) => x.classList.toggle('on', i === S.paper)); }
    else if (a === 'spell' || a === 'typo') { S[a] = !S[a]; b.setAttribute('aria-pressed', String(S[a])); if (a === 'spell') ed.paint(); }
    else if (a === 'proverbs') { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); toast('Присказки показываются под приветствием на экране входа.'); }
    else if (a === 'stealth') { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); toast('«Скрытно»: автозамок по таймеру — 5 минут, 10, 30 или час.'); }
    else if (a === 'note') toast('В приложении здесь открывается своё окно. В модели показано главное.');
  });
  $('#aw-lh').addEventListener('input', (e) => { S.lh = +e.target.value; applyType(); });
  win.addEventListener('click', (e) => { const n = e.target.closest('[data-aw=note]'); if (n && !drawer.contains(n)) toast('В приложении здесь открывается своё окно. В модели показано главное.'); });
  setPaper(0);
  const ARCH = [
    { n: 'Письмо домой', tags: ['личное'], d: '12.12', t: 'Дорогая мама! Пишу из Магнитогорска. Работаем в три смены, но настроение у всех бодрое: строим новую жизнь.' },
    { n: 'Доклад о четвёртой пятилетке', tags: ['доклад', 'черновик'], d: '10.12', t: 'Четвёртая пятилетка — пятилетка восстановления и развития народного хозяйства. Наш долг — выполнить план досрочно.' },
    { n: 'Сводка по цеху № 3', tags: ['работа'], d: '08.12', t: 'План месяца выполнен на 112 %. Брака нет. Лучшая бригада — бригада товарища Орлова.' },
    { n: 'Беседа в красном уголке', tags: ['работа', 'речь'], d: '04.12', t: 'Начать с главного: Родина и Партия ведут нас вперёд. Потом — один пример из жизни цеха. Не больше десяти минут.' },
    { n: 'Заметки о стенгазете', tags: ['заметки'], d: '29.11', t: 'Заголовок — крупно, заметка — коротко. Каждая строка должна работать на общее дело.' },
    { n: 'Рассказ «Возвращение»', tags: ['рассказ', 'черновик'], d: '21.11', t: 'Солдат вернулся в родную деревню весной сорок шестого. Над избой вился дым, а у калитки его ждала мать.' },
  ];
  let tagFilter = '', archQ = '';
  const allTags = [...new Set(ARCH.flatMap((a) => a.tags))];
  function renderArch() {
    const q = archQ.trim().toLowerCase();
    const rows = ARCH.filter((a) => (!tagFilter || a.tags.includes(tagFilter)) && (!q || a.n.toLowerCase().includes(q) || a.tags.some((t) => t.includes(q))));
    $('#aw-arch-count').textContent = rows.length + ' из ' + ARCH.length;
    $('#aw-arch-list').innerHTML = rows.length ? rows.map((a, i) => `<div class="frow" style="animation-delay:${i * 40}ms"><span class="frow__no">${i + 1}</span><span class="frow__main"><span class="frow__tags">${a.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</span><span class="frow__name">${esc(a.n)}</span></span><span class="frow__meta">${a.d} · ${a.t.length} зн.</span><span class="frow__acts"><button data-open="${ARCH.indexOf(a)}">Открыть</button></span></div>`).join('')
      : '<div class="arch-empty">Ничего не найдено.</div>';
    $('#aw-arch-tag').textContent = tagFilter || 'Все тэги';
    $('#aw-arch-tag').setAttribute('aria-pressed', tagFilter ? 'true' : 'false');
  }
  $('#aw-arch-q').addEventListener('input', (e) => { archQ = e.target.value; renderArch(); });
  $('#aw-arch-tag').addEventListener('click', () => { const i = allTags.indexOf(tagFilter); tagFilter = i + 1 >= allTags.length ? '' : allTags[i + 1]; renderArch(); });
  $('#aw-arch-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]'); if (!b) return;
    const a = ARCH[+b.dataset.open];
    ed.set(a.n + '\n\n' + a.t); stats(); show('arch');
    toast('Открыто: ' + a.n);
  });
  $('#aw-arch-add').addEventListener('click', () => {
    const t = pm.textContent.trim();
    if (!t) { toast('Лист пуст — сохранять нечего.'); return; }
    const first = t.split('\n')[0].slice(0, 48) || 'Без названия';
    const d = new Date();
    ARCH.unshift({ n: first, tags: ['новое'], d: String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0'), t });
    if (!allTags.includes('новое')) allTags.push('новое');
    renderArch(); toast('Сохранено в архив.');
  });
  const libApp = Library(srcW);
  const day = 86400000;
  const PLANS = [
    { n: 'Работа', ps: [['book', 'Сдать доклад к съезду', -2], ['briefcase', 'Отчёт о выполнении плана', 5], ['spellcheck', 'Вычитка стенгазеты', 12]] },
    { n: 'Общественная работа', ps: [['broadcast', 'Беседа в красном уголке', 3], ['group', 'Собрание бригады', -1]] },
    { n: 'Личная жизнь', ps: [['house', 'Ремонт дома: смета', 30], ['envelope', 'Письма родным', 1], ['coffee', 'Выходной с семьёй', 6]] },
  ];
  const dstr = (off) => { const d = new Date(Date.now() + off * day); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0'); };
  let planSel = null;
  function renderPlans() {
    plW.innerHTML = `<div class="pw-bar" style="cursor:default"><span class="pw-title">Планирование и контроль исполнения</span></div><div class="pw-body">${PLANS.map((s, si) => {
      const late = s.ps.filter((p) => p[2] < 0).length;
      return `<div class="sphere"><div class="sphere-head"><span class="sphere-name">${esc(s.n)}</span>${late ? `<span class="late-c">${late}</span>` : ''}</div><div class="pgrid">${s.ps.map((p, pi) => `<button class="pcell${p[2] < 0 ? ' late' : ''}${planSel === si + '-' + pi ? ' sel' : ''}" data-p="${si}-${pi}">${glyph(p[0])}<span class="pn">${esc(p[1])}</span><span class="pd">${dstr(p[2])}</span></button>`).join('')}</div></div>`;
    }).join('')}${planSel ? (() => { const [si, pi] = planSel.split('-').map(Number); const p = PLANS[si].ps[pi]; return `<div class="sphere"><div class="sphere-head"><span class="sphere-name" style="${p[2] < 0 ? 'color:var(--bordeaux)' : ''}">${esc(p[1])}</span></div><div class="lbl" style="margin-bottom:12px">срок ${dstr(p[2])} ${p[2] < 0 ? '· просрочено' : ''}</div><button class="btn btn--sm" data-aux>На дополнительный лист</button></div>`; })() : ''}</div>`;
  }
  plW.addEventListener('click', (e) => {
    const c = e.target.closest('[data-p]');
    if (c) { planSel = planSel === c.dataset.p ? null : c.dataset.p; renderPlans(); return; }
    if (e.target.closest('[data-aux]')) {
      const [si, pi] = planSel.split('-').map(Number);
      ed.set(pm.textContent + '\n\n' + PLANS[si].ps[pi][1]); stats();
      toast('Проект дописан в конец листа — шапкой встало его название.');
    }
  });
})();


(function library() {
  const panel = $('#lib-panel'), pm = $('#lib-pm'), status = $('#lib-status');
  const lib = Library(panel);
  const ed = makeEditor(pm, { typo: () => true });
  const BASE = {
    quote: 'Беседа в красном уголке\n\nТоварищи! Чтобы выполнить план досрочно, нужны прежде всего люди. Вспомним слова, сказанные ещё в тридцать пятом году:',
    fact: 'Выступление на собрании\n\nНаша станция на Днепре — гордость страны. Её мощность при пуске в 1932 году составляла ',
  };
  ed.set(BASE.quote);
  let tok = 0, ran = false;
  const say = (t) => { status.textContent = t; status.classList.toggle('on', !!t); };
  const cases = $$('.case[data-case]');
  async function run(kind) {
    const my = ++tok;
    const alive = () => my === tok;
    cases.forEach((c) => c.classList.toggle('on', c.dataset.case === kind));
    lib.reset(); ed.set(BASE[kind]); getSelection().removeAllRanges();
    say('F3 — и панель поверх листа.');
    await sleep(900); if (!alive()) return;
    if (kind === 'quote') {
      lib.setTab('Классики'); lib.setScope('tab');
      say('Вкладка «Классики», поиск по всей вкладке.');
      await sleep(700); if (!alive()) return;
      await lib.type('кадры решают'); if (!alive()) return;
      say('Найдено мгновенно — открываем место.');
      await sleep(900); if (!alive()) return;
      lib.open(0);
      await sleep(900); if (!alive()) return;
      const q = lib.select('Кадры решают всё.'); say('Выделили цитату.');
      await sleep(1000); if (!alive()) return;
      lib.flashCopy(); say('Ctrl+C.');
      await sleep(900); if (!alive()) return;
      say('Ctrl+V — цитата в листе, можно писать дальше.');
      ed.set(BASE.quote + ' «' + q + '» — И. В. Сталин.\n\n');
      pm.scrollTop = pm.scrollHeight;
    } else {
      lib.setTab('Энциклопедия'); lib.setScope('file');
      say('Вкладка «Энциклопедия». Интернет не нужен.');
      await sleep(700); if (!alive()) return;
      await lib.type('днепрогэс'); if (!alive()) return;
      say('Нашли справку.');
      await sleep(900); if (!alive()) return;
      lib.open(0);
      await sleep(900); if (!alive()) return;
      const q = lib.select('558 МВт'); say('Выделили нужную цифру.');
      await sleep(1000); if (!alive()) return;
      lib.flashCopy(); say('Ctrl+C.');
      await sleep(900); if (!alive()) return;
      say('Ctrl+V — цифра в тексте.');
      ed.set(BASE.fact + q + '.');
    }
    await sleep(1800); if (!alive()) return;
    say('');
  }
  cases.forEach((c) => c.addEventListener('click', () => run(c.dataset.case)));
  const io = new IntersectionObserver((es) => {
    if (!es[0].isIntersecting || ran) return;
    ran = true; io.disconnect();
    if (!REDUCED) setTimeout(() => { if (tok === 0) run('quote'); }, 700);
  }, { threshold: 0.3 });
  io.observe($('#libwin'));
  addEventListener('keydown', (e) => { if (e.key === 'F3' && inView($('#libwin'), 80)) { e.preventDefault(); tok++; lib.focus(); } });
  panel.addEventListener('pointerdown', () => { tok++; say(''); });
})();


(function portable() {
  const box = $('#port');
  const M = {
    usb: { lbl: 'Флешка', pkt: 'Write/', s: ['Скопируйте папку Write на флешку.', 'Вставьте флешку в другой компьютер.', 'Запустите Write.exe — всё на месте.'] },
    mail: { lbl: 'Письмо', pkt: 'Write.zip', s: ['Упакуйте папку в ZIP и приложите к письму.', 'Откройте письмо на другом компьютере и скачайте вложение.', 'Распакуйте и запустите Write.exe — всё на месте.'] },
    cloud: { lbl: 'Облако', pkt: 'Write/', s: ['Выгрузите папку в любое облако.', 'Скачайте её на другом компьютере.', 'Запустите Write.exe — всё на месте.'] },
  };
  $$('.tr.b', box).forEach((r, i) => r.style.setProperty('--i', i));
  let tok = 0, started = false;
  function setMedium(k) {
    box.dataset.medium = k;
    $('#m-lbl').textContent = M[k].lbl; $('#pkt-t').textContent = M[k].pkt;
    M[k].s.forEach((t, i) => { $('#ps' + (i + 1)).textContent = t; });
    $$('.port-tabs [data-m]', box).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.m === k)));
  }
  async function play() {
    const my = ++tok;
    box.dataset.step = '0';
    if (REDUCED) { box.dataset.step = '3'; return; }
    for (const [s, w] of [[1, 900], [2, 1700], [3, 1500]]) { await sleep(w); if (my !== tok) return; box.dataset.step = String(s); }
  }
  $$('.port-tabs [data-m]', box).forEach((b) => b.addEventListener('click', () => { setMedium(b.dataset.m); play(); }));
  $('#port-replay').addEventListener('click', play);
  setMedium('usb');
  const io = new IntersectionObserver((es) => {
    if (!es[0].isIntersecting || started) return;
    started = true; io.disconnect(); play();
  }, { threshold: 0.45 });
  io.observe(box);
})();


(function ringDemo() {
  const pm = $('#rd-pm'), paper = $('#rd-paper'), ringEl = $('#rd-ring'), bar = $('#rd-bar');
  const TEXT = [
    'Доклад о ходе четвёртой пятилетки',
    'Товарищи! Прошёл ещё один год мирного труда. Страна, прошедшая через величайшую из войн, поднимает из руин города и заводы, и каждый из нас вправе гордиться долей, внесённой в это общее дело.',
    'Партия поставила перед нами ясную задачу: восстановить и превзойти довоенный уровень промышленности. Под руководством товарища Сталина народ победил врага — и под его руководством мы вернём стране мирную, зажиточную жизнь.',
    'Наш цех выполнил годовой план за одиннадцать месяцев. Это результат работы всех трёх смен, наставников и молодых рабочих, пришедших к станкам из ремесленных училищ.',
    'Особо отмечу бригаду товарища Орлова: она вдвое сократила простои и не выпустила ни одной бракованной детали. Пусть её пример станет примером для всех.',
    'Мы помним, что у нас много нерешённых задач: не хватает жилья, нужны новые станки, нужно учить молодёжь. Но трудности нас не пугают — мы привыкли их преодолевать.',
    'В будущем году мы обязуемся повысить выработку на десять процентов, закончить строительство нового корпуса и открыть при цехе вечернюю школу.',
    'Слова приходят легче, когда за ними стоит дело. Спасибо за внимание, товарищи. Да здравствует наша Родина! Да здравствует Партия, ведущая нас к победе коммунизма!',
  ].join('\n\n');
  makeEditor(pm, { typo: () => true }).set(TEXT);
  function prog() {
    const h = paper.scrollHeight - paper.clientHeight;
    const p = h > 0 ? clamp(paper.scrollTop / h, 0, 1) : 0;
    bar.style.strokeDasharray = `${(p * 47.12).toFixed(2)} 47.12`;
    return p;
  }
  paper.addEventListener('scroll', () => requestAnimationFrame(prog), { passive: true });
  addEventListener('resize', prog);
  prog();
  const fmt = (n) => n.toLocaleString('ru-RU').replace(/ /g, NB);
  const words = (t) => (t.match(/[A-Za-zА-Яа-яЁё0-9]+(?:[-’'][A-Za-zА-Яа-яЁё0-9]+)*/g) || []).length;
  let hover = null;
  function count() {
    const s = getSelection();
    const sel = s.rangeCount && !s.isCollapsed && pm.contains(s.anchorNode) && pm.contains(s.focusNode) ? s.toString() : '';
    const t = (sel || pm.textContent).replace(/\n/g, '');
    return { sel: !!sel, c: t.length, w: words(t) };
  }
  function show(e) {
    hover = e;
    const r = count();
    tip.dataset.who = 'ring';
    showTip(e, `<b>${fmt(r.c)} зн. · ${fmt(r.w)} ${r.w % 10 === 1 && r.w % 100 !== 11 ? 'слово' : (r.w % 10 >= 2 && r.w % 10 <= 4 && (r.w % 100 < 12 || r.w % 100 > 14)) ? 'слова' : 'слов'}</b><span>${r.sel ? 'по выделенному фрагменту' : 'по всему тексту'} · двойной щелчок — в начало</span>`);
  }
  ringEl.addEventListener('pointermove', show);
  ringEl.addEventListener('pointerleave', () => { hover = null; if (tip.dataset.who === 'ring') tip.hidden = true; });
  document.addEventListener('selectionchange', () => { if (hover) show(hover); });
  ringEl.addEventListener('mousedown', (e) => e.preventDefault());
  ringEl.addEventListener('dblclick', () => paper.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }));
  const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { ringEl.classList.add('hint'); io.disconnect(); } }, { threshold: 0.6 });
  io.observe(ringEl);
  ringEl.addEventListener('pointerenter', () => ringEl.classList.remove('hint'), { once: true });
})();


(function live() {
  const box = $('#live-box');
  const posterHtml = $('#live-poster').outerHTML;
  const frame = () => box.querySelector('iframe');
  function restore() {
    frame()?.remove();
    box.innerHTML = posterHtml;
    $('#live-go').addEventListener('click', start);
  }
  function start() {
    const poster = $('#live-poster');
    const f = document.createElement('iframe');
    f.src = 'demo/?auto&embed';
    f.title = 'Пиши — демо';
    f.allow = 'fullscreen; clipboard-read; clipboard-write';
    box.appendChild(f);
    poster.style.transition = 'opacity 600ms linear';
    poster.style.opacity = '0';
    setTimeout(() => poster.remove(), 700);
  }
  addEventListener('message', (e) => {
    if (e.data !== 'write-demo-exit' || e.source !== frame()?.contentWindow) return;
    restore();
  });
  $('#live-go').addEventListener('click', start);
})();
(function counts() {
  const els = $$('[data-count]');
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, to = +el.dataset.count;
      if (REDUCED || to === 0) { el.textContent = to.toLocaleString('ru-RU'); return; }
      const t0 = performance.now(), dur = to > 1000 ? 1800 : 1100;
      (function f(now) {
        const k = clamp((now - t0) / dur, 0, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - k, 4))).toLocaleString('ru-RU');
        if (k < 1) requestAnimationFrame(f);
      })(t0);
    });
  }, { threshold: 0.6 });
  els.forEach((el) => { el.textContent = '0'; io.observe(el); });
})();
(function absent() {
  const its = $$('#absent-list .it');
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.9 });
  its.forEach((i) => io.observe(i));
})();
(function keys() {
  const cards = $$('#keys-grid .key');
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['control', 'shift', 'alt', 'meta'].includes(k)) return;
    const parts = [];
    if (e.ctrlKey || e.metaKey) parts.push('ctrl');
    if (e.shiftKey) parts.push('shift');
    parts.push(k);
    const combo = parts.join('+');
    const c = cards.find((x) => x.dataset.k === combo);
    if (!c) return;
    if (inView($('#keys'), 80) && /^f\d+$/.test(k)) e.preventDefault();
    c.classList.add('hit');
    setTimeout(() => c.classList.remove('hit'), 700);
  });
})();


(function voice() {
  const W = window.WEEK_PHRASES || [];
  const hello = $('#gate-hello'), phrase = $('#gate-phrase');
  const form = $('#gate-demo'), pass = $('#gate-pass'), field = $('#gate-field'), loader = $('#gate-loader');
  const mini = $('#mini-app'), replay = $('#gate-replay');
  let byTime = true, last = '';
  const PARTS = [['morning', 'Доброе утро!'], ['day', 'Добрый день!'], ['evening', 'Добрый вечер!'], ['night', 'Доброй ночи!']];
  function partOf(d) {
    const m = d.getHours() * 60 + d.getMinutes();
    if (m >= 240 && m < 690) return PARTS[0];
    if (m >= 690 && m < 1050) return PARTS[1];
    if (m >= 1050 && m < 1410) return PARTS[2];
    return PARTS[3];
  }
  function pick() {
    const d = new Date();
    let part, day;
    if (byTime) { part = partOf(d); day = (d.getDay() + 6) % 7; }
    else { part = PARTS[Math.floor(Math.random() * 4)]; day = Math.floor(Math.random() * 7); }
    const list = (W[day] && W[day][part[0]]) || [];
    let p; let n = 0;
    do { p = list[Math.floor(Math.random() * list.length)] || ''; n++; } while (p === last && n < 6);
    last = p;
    return { h: part[1], p };
  }
  function show(first) {
    const r = pick();
    if (first) { hello.textContent = r.h; phrase.textContent = r.p; return; }
    phrase.classList.add('swap');
    setTimeout(() => { hello.textContent = r.h; phrase.textContent = r.p; phrase.classList.remove('swap'); }, 260);
  }
  show(true);
  $('#gate-more').addEventListener('click', () => show(false));
  $('#gate-time').addEventListener('click', (e) => { byTime = !byTime; e.currentTarget.setAttribute('aria-pressed', String(byTime)); show(false); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    field.classList.add('off'); loader.classList.add('on');
    pass.blur();
    await sleep(REDUCED ? 100 : 1300);
    loader.classList.remove('on');
    form.classList.add('bye');
    mini.classList.add('go');
    replay.hidden = false;
  });
  replay.addEventListener('click', () => {
    mini.classList.remove('go'); form.classList.remove('bye'); field.classList.remove('off'); pass.value = ''; replay.hidden = true;
    show(false);
    void mini.offsetWidth;
  });
})();
$$('.qa').forEach((q) => $('button', q).addEventListener('click', () => {
  const o = q.getAttribute('aria-expanded') === 'true';
  q.setAttribute('aria-expanded', String(!o));
}));

})();
