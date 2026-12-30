// Página de Last Way Out: una partida en clips, mapa de ruido, tipos de partida, controles y pasos para sumarse. Sin librerías.
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;

// momentos que se marcan en Clarity, una vez por visita
const marcados = new Set();
function momento(n) { if (window.clarity && !marcados.has(n)) { marcados.add(n); clarity('event', n); } }

// ---- video de portada y tráiler
const video = $('#demo'), pausa = $('.vid'), cine = $('dialog');
const rotulo = () => pausa.textContent = video.paused ? 'Play video' : 'Pause video';
let parado = quieto;                             // lo frenó la persona: no vuelve solo
pausa.onclick = () => { parado = !video.paused; parado ? video.pause() : video.play(); };
video.onplay = video.onpause = rotulo;
if (quieto) { video.removeAttribute('autoplay'); video.pause(); }
rotulo();
$('#trailer').onclick = () => { video.pause(); cine.showModal(); $('video', cine).play().catch(() => {}); momento('lwo-trailer'); };
$('button', cine).onclick = () => cine.close();
cine.onclose = () => { $('video', cine).pause(); if (!parado) video.play(); };
cine.onclick = e => { if (e.target === cine) cine.close(); };

// ---- una partida: cada etapa con su clip; al terminar pasa sola a la siguiente hasta que alguien elige
const tabs = $$('[role=tab]'), tomas = $$('#screen>*');
let etapa = 0, solo = !quieto, enVista = false, reloj = 0;
const pasar = () => solo && enVista && ver((etapa + 1) % tabs.length);
function ver(i, foco) {
  etapa = i; clearInterval(reloj);
  tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; t.style.setProperty('--p', solo ? '0%' : '100%'); });
  tomas.forEach((f, k) => { f.classList.toggle('on', k === i); f.setAttribute('aria-hidden', k !== i); if (f.pause) { f.pause(); f.loop = !solo; } });
  $('#screen').setAttribute('aria-labelledby', 't' + i);
  $('.cap').textContent = $('small', tabs[i]).textContent;
  if (foco) tabs[i].focus();
  correr();
}
function correr() {
  const f = tomas[etapa]; clearInterval(reloj);
  if (!enVista || quieto) { f.pause && f.pause(); return; }
  if (f.play) { if (f.ended || !f.currentTime) f.currentTime = 0; f.play().catch(() => {}); }
  let t = 0;
  if (solo) reloj = setInterval(() => {
    const u = f.play ? f.currentTime / (f.duration || 1e9) : (t += .1) / 4.5;
    tabs[etapa].style.setProperty('--p', Math.min(100, u * 100) + '%');
    if (!f.play && u >= 1) pasar();
  }, 100);
}
tomas.forEach(f => f.play && (f.onended = pasar));
tabs.forEach((t, i) => {
  t.onclick = () => { solo = false; ver(i); momento('lwo-run'); };
  t.onkeydown = e => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); solo = false; ver((i + d + tabs.length) % tabs.length, true); }
  };
});
ver(0);
new IntersectionObserver(([e]) => { enVista = e.isIntersecting; correr(); }, { threshold: .4 }).observe($('#screen'));

// ---- los clips sueltos corren solo mientras se ven
const cines = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: s }) => {
  if (v === video ? parado || cine.open : quieto) return;
  s ? v.play().catch(() => {}) : v.pause();
}), { threshold: .3 });
[video, ...$$('[data-solo]')].forEach(v => cines.observe(v));

// ---- tipos de partida
const dias = $$('.pick button'), vistas = $$('.days .stage img');
dias.forEach((b, i) => b.onclick = () => {
  dias.forEach((x, k) => x.setAttribute('aria-pressed', k === i));
  vistas.forEach((x, k) => x.classList.toggle('on', k === i));
  momento('lwo-city');
});

// ---- controles
const TECLAS = [
  ['Move', 'Drag your left thumb anywhere on this side. Push further to run.', 18, 72],
  ['Health and energy', 'Red is your life. Yellow runs down when you sprint, hit or dodge.', 17, 7],
  ['Compass', 'Points to the nearest ways out and how far they are.', 52, 12],
  ['Backpack', 'Open it to use, drop or equip things. The world does not pause.', 93, 16],
  ['Crouch', 'Your steps make no noise and zombies spot you much later.', 90, 44],
  ['Push', 'Buys you a second when they get too close.', 90, 58],
  ['Dodge', 'Slip away from a bite. It lights up when one is coming.', 81, 80],
  ['Attack', 'Tap to hit, up to three in a row. With a gun, hold to aim and release to fire.', 90.4, 76],
  ['Weight', 'More kilos, more loot. Over 8 kg you can’t leave through the sewer.', 9, 22],
];
const hud = $('#hud'), lista = $('#keys');
let tecla = 0;
function marcar(i) {
  tecla = (i + TECLAS.length) % TECLAS.length;
  $$('[data-k]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.k === tecla));
  acercar();
}
function acercar() {                            // en el teléfono la captura es más ancha que la pantalla: se corre hasta el botón elegido
  const v = hud.parentElement, [, , x, y] = TECLAS[tecla], w = v.clientWidth, h = v.clientHeight, z = 1.25, H = h * z, W = H * 20 / 9;
  if (!matchMedia('(max-width:620px)').matches) { hud.style.transform = ''; return; }
  const corre = (t, total, ve) => Math.min(0, Math.max(ve - total, ve / 2 - total * t / 100));
  hud.style.transformOrigin = '0 0';
  hud.style.transform = `translate(${corre(x, W, w)}px,${corre(y, H, h)}px) scale(${z})`;
}
addEventListener('resize', acercar);
$$('.walk>button').forEach((b, i) => b.onclick = () => marcar(tecla + (i ? 1 : -1)));
TECLAS.forEach(([n, que, x, y], i) => {
  hud.insertAdjacentHTML('beforeend', `<button class="spot" data-k="${i}" aria-label="${n}" style="left:${x}%;top:${y}%">${i + 1}</button>`);
  lista.insertAdjacentHTML('beforeend', `<li><button data-k="${i}"><i>${i + 1}</i><span class="t">${n}</span><span>${que}</span></button></li>`);
});
$$('[data-k]').forEach(b => b.onclick = () => marcar(+b.dataset.k));      // en el teléfono solo se ve el elegido, bajo la pantalla
marcar(0);

// ---- mapa de ruido: barrio de 144 x 82 m con 120 zombis, como en el juego; distancias de juego.gd y datos.gd
const ACCIONES = {
  crouch: [0, 'Crouched steps make no sound. Slow, but nobody turns around.'],
  walk: [2.5, 'Walking carries 2.5 m. Fine in the street, risky beside a door.'],
  run: [7, 'Running carries 7 m. Good for leaving, bad for arriving.'],
  glass: [12, 'Broken glass carries 12 m, and it can cut you on the way in.'],
  pistol: [30, 'A gunshot carries 30 m. It solves one problem and invites the rest.'],
  shotgun: [40, 'A shotgun carries 40 m. Have your way out ready before you fire.'],
  can: [10, 'It breaks up to 9 m away and they go there, not to you. Tap the map to throw another one.'],
};
const W = 144, H = 82, mapa = $('.map'), lienzo = $('.map canvas'), c = lienzo.getContext('2d');
let s = 7; const azar = () => (s = s * 16807 % 2147483647) / 2147483647;
const calle = [[0, 36, W, 11], [0, 1, W, 8], [0, 73, W, 8], [22, 0, 10, H], [104, 0, 10, H]];
const casas = [];
for (const [y0, y1] of [[12, 33], [50, 70]]) for (const [x0, x1] of [[2, 19], [35, 101], [117, 142]])
  for (let x = x0; x + 9 < x1;) {
    const w = Math.min(9 + azar() * 7, x1 - x), dos = azar() < .6, col = ['#8d4a34', '#7a3f31', '#6d6660', '#5d5a5e'][azar() * 4 | 0];
    casas.push([x, y0, w, dos ? 8.5 : y1 - y0 - 5 * azar(), col]);
    if (dos) casas.push([x, y1 - 8.5, w, 8.5, ['#8d4a34', '#6d6660', '#7a3f31'][azar() * 3 | 0]]);
    x += w + 2.5;
  }
const dentro = (x, y) => casas.some(([a, b, w, h]) => x > a - .6 && x < a + w + .6 && y > b - .6 && y < b + h + .6);
const libre = (x, y, m) => calle.every(([a, b, w, h]) => x < a - 2 - m || x > a + w + 2 + m || y < b - 2 - m || y > b + h + 2 + m);
const arboles = [], autos = [];
for (let i = 0; i < 900 && arboles.length < 70; i++) { const x = azar() * W, y = azar() * H; if (libre(x, y, 1) && !dentro(x, y)) arboles.push([x, y, 1.1 + azar() * .7]); }
const PINTURA = ['#b8473d', '#d8cfc0', '#5f7f95', '#7f8a5a', '#c08a3a'];
for (const [y, xs] of [[37.2, [40, 57, 84, 96]], [43.4, [48, 76, 91, 120]], [2.2, [30, 70]], [74, [55, 90]]]) for (const x of xs) autos.push([x, y, 4.4, 2.1, PINTURA[autos.length % 5]]);
for (const [x, y] of [[23, 18], [28.6, 60], [105, 24], [110.6, 55]]) autos.push([x, y, 2.1, 4.4, PINTURA[autos.length % 5]]);
const yo = { x: 68, y: 41.5 }, zombis = [];
while (zombis.length < 120) {
  const x = 1 + azar() * (W - 2), y = 1 + azar() * (H - 2);
  if (!dentro(x, y) && Math.hypot(x - yo.x, y - yo.y) > 4) zombis.push({ x, y, x0: x, y0: y, meta: null, v: 1.7 + azar() * 1.3 });
}
let esc = 1, cx = 0, cy = 0, onda = null, vuelve = 0, activo = null, corre = false, visto = false;
function medir() {
  const r = mapa.getBoundingClientRect(), ancho = r.width < 620 ? 64 : 84;      // metros que entran a lo ancho
  esc = 8; lienzo.width = ancho * esc; lienzo.height = Math.round(ancho * esc * r.height / r.width);
  cx = yo.x - ancho / 2; cy = yo.y - lienzo.height / esc / 2; pintar();
}
const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round((x - cx) * esc), Math.round((y - cy) * esc), Math.round(w * esc), Math.round(h * esc)); };
function figura(x, y, ropa, piel) { R(x - 1.15, y - .75, 2.3, 1.75, '#0c0a10'); R(x - .9, y - .5, 1.8, 1.25, ropa); R(x - .5, y - .75, 1, 1, piel); }   // hombros y cabeza, desde arriba
function pintar() {
  c.fillStyle = '#14101a'; c.fillRect(0, 0, lienzo.width, lienzo.height);
  R(0, 0, W, H, '#3d4a2c');
  for (const [x, y, w, h] of calle) R(x - 2, y - 2, w + 4, h + 4, '#7d6a5c');
  for (const [x, y, w, h] of calle) R(x, y, w, h, '#35313a');
  for (const y of [5, 41.4, 77]) for (let x = 1; x < W; x += 5) R(x, y, 2.4, .35, '#c98a35');
  for (const [x, y, w, h, col] of casas) { R(x + .9, y + .9, w, h, '#1c1a20'); R(x, y, w, h, col); R(x, y + h / 2 - .2, w, .35, '#00000040'); R(x, y, w, .5, '#ffffff20'); }
  for (const [x, y, w, h, col] of autos) { const l = w > h; R(x + .4, y + .4, w, h, '#17131c'); R(x, y, w, h, col); R(x + (l ? 1.1 : .25), y + (l ? .25 : 1.1), l ? 2.4 : w - .5, l ? h - .5 : 2.4, '#1d2430'); R(x + (l ? 1.6 : .25), y + (l ? .25 : 1.6), l ? 1.4 : w - .5, l ? h - .5 : 1.4, col); }
  for (const [x, y, r] of arboles) { R(x - r + .5, y - r + .5, 2 * r, 2 * r, '#1c2016'); R(x - r, y - r * .6, 2 * r, 1.2 * r, '#55682f'); R(x - r * .6, y - r, 1.2 * r, 2 * r, '#55682f'); R(x - r * .5, y - r * .6, r * .7, r * .6, '#74873f'); }
  if (onda) {
    const x = (onda.x - cx) * esc, y = (onda.y - cy) * esc;
    c.beginPath(); c.arc(x, y, Math.max(.1, onda.r * onda.u) * esc, 0, 7);
    c.fillStyle = '#c8301f33'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#e9c46a'; c.stroke();
    if (onda.u > .9) {                                                             // cuántos metros son
      const t = onda.r + ' m', yt = Math.max(24, y - onda.r * esc); c.font = '22px Title, Impact, sans-serif'; c.textAlign = 'center';
      const w = c.measureText(t).width + 16; c.fillStyle = '#100c14'; c.fillRect(x - w / 2, yt - 16, w, 32); c.fillStyle = '#e9c46a'; c.fillText(t, x, yt + 8);
    }
    if (activo === 'can') R(onda.x - .5, onda.y - .5, 1, 1, '#b8f0b0');
  }
  for (const z of zombis) { const o = !!z.meta; figura(z.x, z.y, o ? '#a5281f' : '#4f5a45', o ? '#ff8a5c' : '#b4c78c'); }
  c.beginPath(); c.arc((yo.x - cx) * esc, (yo.y - cy) * esc, 1.9 * esc, 0, 7); c.lineWidth = 3; c.strokeStyle = '#fff3cf'; c.stroke();
  figura(yo.x, yo.y, '#3f6f9a', '#fff3cf');
}
function andar(z, tx, ty, d) {
  const dx = tx - z.x, dy = ty - z.y, l = Math.hypot(dx, dy);
  if (l < 1.8) return;
  const p = z.v * 2.2 * d, mx = dx / l * p, my = dy / l * p;
  if (!dentro(z.x + mx, z.y + my)) { z.x += mx; z.y += my; }
  else if (!dentro(z.x + Math.sign(dx) * p, z.y)) z.x += Math.sign(dx) * p;       // bordea la casa
  else if (!dentro(z.x, z.y + Math.sign(dy) * p)) z.y += Math.sign(dy) * p;
}
let antes = 0;
function cuadro(t) {
  const d = Math.min(.05, (t - antes) / 1000); antes = t;
  if (!visto) { corre = false; return; }
  if (onda) onda.u = Math.min(1, onda.u + d * 2.6);
  if (vuelve > 0 && (vuelve -= d) <= 0) for (const z of zombis) z.meta = null;
  for (const z of zombis) z.meta ? andar(z, z.meta.x, z.meta.y, d) : vuelve <= 0 && andar(z, z.x0, z.y0, d);
  pintar(); requestAnimationFrame(cuadro);
}
function sonar(a, px, py) {
  const [radio, texto] = ACCIONES[a]; activo = a;
  $$('.acts button').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === a));
  for (const z of zombis) { z.meta = null; z.x = z.x0; z.y = z.y0; }                // cada acción se compara desde cero
  let x = yo.x, y = yo.y;
  if (a === 'can') {
    const dx = (px ?? yo.x + 9) - yo.x, dy = (py ?? yo.y - 2) - yo.y, l = Math.hypot(dx, dy) || 1, f = Math.min(1, 9 / l);
    x += dx * f; y += dy * f;
  }
  onda = radio ? { x, y, r: radio, u: quieto ? 1 : 0 } : null;
  let n = 0;
  for (const z of zombis) if (Math.hypot(z.x - x, z.y - y) < radio) { z.meta = { x, y }; n++; }
  vuelve = 7;
  $('.out b').textContent = n; 
  $('.out p').textContent = (n === 1 ? 'zombie heard it. ' : `${n ? '' : 'None of the '}zombies heard ${n ? 'it' : 'you'}. `).replace(/^None of the zombies/, 'zombies') + texto;
  if (quieto) pintar();
}
$$('.acts button').forEach(b => { b.setAttribute('aria-pressed', false); b.onclick = () => sonar(b.dataset.a); });
lienzo.onclick = e => { const r = lienzo.getBoundingClientRect(); sonar('can', cx + (e.clientX - r.left) / r.width * lienzo.width / esc, cy + (e.clientY - r.top) / r.height * lienzo.height / esc); };
new ResizeObserver(medir).observe(mapa); medir();
new IntersectionObserver(([e]) => {
  visto = e.isIntersecting;
  if (visto && !corre && !quieto) { corre = true; antes = performance.now(); requestAnimationFrame(cuadro); }
}).observe(mapa);

// ---- sumarse. Cuando Google apruebe la prueba: data-beta="open" en index.html
const caja = $('#join'), enlace = $('#optin');
if (caja.dataset.beta === 'review') {
  $('.state').hidden = false;
  enlace.removeAttribute('href'); enlace.removeAttribute('target'); enlace.setAttribute('role', 'link'); enlace.setAttribute('aria-disabled', 'true');
  enlace.textContent = 'Opens soon';
}
const ticks = $$('.tick'), CLAVE = 'lwo-pasos';
let hechos = []; try { hechos = JSON.parse(localStorage.getItem(CLAVE)) || []; } catch {}
function avance() {
  const n = ticks.filter(t => t.checked).length;
  $('.prog').textContent = ['Tick each step when you finish it.', 'One down, two to go.', 'Almost there. One step left.', 'You are in. Thank you! See you out there.'][n];
}
ticks.forEach((t, i) => {
  t.checked = !!hechos[i];
  t.onchange = () => { try { localStorage.setItem(CLAVE, JSON.stringify(ticks.map(x => x.checked))); } catch {} avance(); };
});
avance();
$('#copy').onclick = async e => {
  const url = 'https://berchj.github.io/last-way-out/', b = e.currentTarget;
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: 'Last Way Out: Zombie Escape', url }); } catch {} return; }
  try { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; } catch { b.textContent = 'berchj.github.io/last-way-out'; }
};
const tapan = new Set();                        // el botón fijo sobra si la portada o los pasos ya muestran el suyo
const vigia = new IntersectionObserver(es => { for (const e of es) tapan[e.isIntersecting ? 'add' : 'delete'](e.target); $('.dock').classList.toggle('off', tapan.size > 0); });
vigia.observe(caja); vigia.observe($('.hero .row'));

// ---- momentos que se marcan en Clarity (una vez por visita)
$$('[data-goatcounter-click]').forEach(b => b.addEventListener('click', () => momento(b.dataset.goatcounterClick)));
$$('.acts button').forEach(b => b.addEventListener('click', () => momento('lwo-noise-map')));
$$('[data-k],.walk>button').forEach(b => b.addEventListener('click', () => momento('lwo-controls')));
ticks.forEach((t, i) => t.addEventListener('change', () => t.checked && momento('lwo-step-' + (i + 1))));
