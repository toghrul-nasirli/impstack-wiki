// Films play only while they are on screen. Everything else here is a small extra: the pages read fine without it.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const eye = 'IntersectionObserver' in window && new IntersectionObserver(list => list.forEach(e => {
  const v = e.target; v.seen = e.isIntersecting;
  if (v.seen && !v.halted) v.play().catch(() => {}); else v.pause();
}), { threshold: 0.25 });
function film(f) {
  const v = $('video', f), b = $('button', f);
  if (!v) return;
  v.halted = calm; f.classList.toggle('off', v.halted);
  const flip = () => { v.halted = !v.halted; f.classList.toggle('off', v.halted); b.setAttribute('aria-label', v.halted ? 'Play film' : 'Pause film'); v.halted ? v.pause() : v.play().catch(() => {}); };
  b.onclick = flip; v.onclick = flip; b.setAttribute('aria-label', calm ? 'Play film' : 'Pause film');
  if (eye) eye.observe(v); else v.controls = true;
}
$$('.film').forEach(film);

// ---- the shaft on a small screen
const root = document.documentElement;
$('#menu')?.addEventListener('click', () => $('#menu').setAttribute('aria-expanded', root.classList.toggle('open')));
document.addEventListener('click', e => { if (root.classList.contains('open') && !e.target.closest('.side') && !e.target.closest('#menu')) shut(); if (e.target.closest('.side a')) shut(); });
function shut() { root.classList.remove('open'); $('#menu')?.setAttribute('aria-expanded', 'false'); }

// ---- search
const box = $('#search'), field = $('#q'), hits = $('#hits'); let all = null, at = 0;
async function open_() { shut(); box.showModal(); field.select(); all ??= await (await fetch('search.json')).json(); list(); }
function list() {
  const q = field.value.trim().toLowerCase(), words = q.split(/\s+/);
  const score = e => { const n = e.n.toLowerCase(), t = (e.n + ' ' + e.k + ' ' + e.d).toLowerCase(); return !words.every(w => t.includes(w)) ? 0 : n.startsWith(q) ? 3 : n.includes(q) ? 2 : 1; };
  const got = q ? all.map(e => [score(e), e]).filter(e => e[0]).sort((a, b) => b[0] - a[0]).slice(0, 12).map(e => e[1]) : all.filter(e => e.top);
  at = 0; hits.replaceChildren(...got.map((e, i) => {
    const li = document.createElement('li'), a = document.createElement('a'); li.setAttribute('aria-selected', i === 0);
    a.href = e.u; const im = new Image(); im.src = e.i; im.alt = ''; const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small');
    b.textContent = e.n; s.textContent = e.k + ' · ' + e.d; d.append(b, s); a.append(im, d); a.onclick = () => box.close(); li.append(a); return li; }));
  if (!got.length) { const p = document.createElement('p'); p.textContent = 'Nothing down here by that name. Try “guard”, “coins” or “stone”.'; hits.append(p); }
}
$$('.find').forEach(b => b.addEventListener('click', open_));
field?.addEventListener('input', () => all && list());
box?.addEventListener('click', e => { if (e.target === box) box.close(); });
document.addEventListener('keydown', e => {
  if (box.open) {
    const li = $$('li', hits);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); li[at]?.setAttribute('aria-selected', false); at = (at + (e.key === 'ArrowDown' ? 1 : li.length - 1)) % (li.length || 1); li[at]?.setAttribute('aria-selected', true); li[at]?.scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter' && li[at]) { e.preventDefault(); $('a', li[at]).click(); }
  } else if (e.key === 'Escape') shut();
  else if ((e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); open_(); }
});

// ---- the forge: pick two, see what they become
const forge = $('#forge');
if (forge) {
  const made = JSON.parse($('#fusions').textContent); let picked = ['bomb', 'frost'];
  const show = () => {
    $$('[data-rune]', forge).forEach(b => b.setAttribute('aria-pressed', picked.includes(b.dataset.rune)));
    // Not every two go together: what does not fit the first one steps back.
    $$('[data-rune]', forge).forEach(b => b.classList.toggle('no', picked.length === 1 && b.dataset.rune !== picked[0] && !made.some(m => m.of.includes(b.dataset.rune) && m.of.includes(picked[0]))));
    if (picked.length < 2) { $('.sum', forge).textContent = 'Pick one more'; $('.what', forge).textContent = ''; $('.more', forge).hidden = true; return; }
    const f = made.find(m => m.of.every(p => picked.includes(p)));
    $('.more', forge).hidden = false;
    $('.sum', forge).innerHTML = `<img src="img/power-${f.of[0]}.webp" alt=""> + <img src="img/power-${f.of[1]}.webp" alt=""> = <img src="img/power-${f.img}.webp" alt=""> <b>${f.n}</b>`;
    $('.what', forge).textContent = f.d; $('.more', forge).href = '#' + f.id;
    const v = $('video', forge); v.poster = `media/${f.film}.jpg`; v.src = `media/${f.film}.mp4`; if (v.seen && !v.halted) v.play().catch(() => {});
  };
  $$('[data-rune]', forge).forEach(b => b.onclick = () => { const r = b.dataset.rune; picked = picked.includes(r) ? picked.filter(p => p !== r) : [...picked, r].slice(-2); if (picked.length === 2 && !made.some(m => picked.every(p => m.of.includes(p)))) picked = [r]; show(); });
  show();
}

// ---- the combinations of one power; a link to one of them opens its numbers
const duos = $('#duos');
if (duos) {
  const only = f => { $$('.filter button').forEach(o => o.setAttribute('aria-pressed', o.dataset.f === f)); $$('article', duos).forEach(a => a.hidden = f !== 'all' && !a.dataset.t.split(' ').includes(f)); };
  $$('.filter button').forEach(b => b.onclick = () => only(b.dataset.f));
  const open = () => { const a = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (a && duos.contains(a)) { if (a.hidden) only('all'); $('details', a).open = true; a.scrollIntoView({ block: 'start' }); } };
  addEventListener('hashchange', open); open();
}

// ---- cards by kind
const deck = $('#deck');
if (deck) $$('.filter button').forEach(b => b.onclick = () => {
  $$('.filter button').forEach(o => o.setAttribute('aria-pressed', o === b)); const f = b.dataset.f;
  $$('li', deck).forEach(li => li.hidden = f !== 'all' && !li.dataset.t.split(' ').includes(f));
});

// ---- the lift: the numbers of any floor, already worked out by build.py from the rules
const lift = $('#lift');
if (lift) {
  const floors = JSON.parse($('#floors').textContent), out = $('dl', lift), r = $('input', lift);
  const show = () => { const f = floors[r.value - 1]; $('#fl').textContent = 'Floor ' + r.value; $('#fk').textContent = f.k; out.replaceChildren(...f.v.map(([k, v]) => { const d = document.createElement('div'), t = document.createElement('dt'), x = document.createElement('dd'); t.textContent = k; x.textContent = v; d.append(t, x); return d; })); };
  r.oninput = show; show();
}
