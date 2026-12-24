import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import D from './data.json'
import { day, score, NAMES } from './model.js'

const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, SEED = 1
const S = { vol: 720, pat: D.config.patience.half, rider: 0, griddle: 0, sync: false }
let clock = 1192, playing = !calm, logs = []
const setup = () => { const c = { ...D.config, orders_a_day: S.vol, patience: { ...D.config.patience, half: S.pat } }, k = { riders: c.riders + S.rider, slots: NAMES.map(n => c.stations[n].slots + (n === 'Griddle' ? S.griddle : 0)), sync: S.sync }; return [c, k, { ...k, mode: 'live', coef: D.coef }] }

let gl = null; try { gl = new T.WebGLRenderer({ canvas: $('gl'), antialias: true }); gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap } catch { $('gl').hidden = $('over').hidden = $('heads').hidden = true; $('flat').hidden = false; $('flat').querySelector('img').src = 'kitchens.jpg' }
const scene = new T.Scene(); scene.background = new T.Color('#ecdfc8'); scene.fog = new T.Fog('#ecdfc8', 75, 130)
const cam = new T.PerspectiveCamera(30, 1, 1, 240), orb = new OrbitControls(cam, $('gl')); orb.enableDamping = !calm; orb.enablePan = false; orb.minDistance = 22; orb.maxDistance = 100; orb.maxPolarAngle = 1.35
scene.add(new T.HemisphereLight('#fff6e6', '#b99f7c', 1.7)); const sun = new T.DirectionalLight('#fff1d6', 2.3); sun.position.set(-16, 30, 18); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 26, bottom: -26 }); sun.shadow.bias = -.0005; scene.add(sun)

const mats = {}, M = (c, o = {}) => o.own ? new T.MeshStandardMaterial({ color: c, roughness: .8, ...o, own: undefined }) : mats[c] ??= new T.MeshStandardMaterial({ color: c, roughness: .8 })
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o }
const box = (w, h, d, c, x, y, z, r = .06) => mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), M(c), x, y, z)
const cyl = (r, h, c, x, y, z, r2 = r) => mesh(new T.CylinderGeometry(r2, r, h, 24), M(c), x, y, z)
const ground = mesh(new T.PlaneGeometry(260, 260), M('#e4d4b7')); ground.rotation.x = -Math.PI / 2; ground.position.y = -.02; scene.add(ground)

const SKIN = '#a9714b', FOOD = ['#7a4a2b', '#e0a63a', '#c9552f', '#f0c35a'], GOOD = '#176b50', BAD = '#b83f24', HX = i => -6.65 + i * 1.9
const person = (shirt, hat) => { const g = new T.Group(), b = mesh(new T.CapsuleGeometry(.3, .62, 6, 14), M(shirt), 0, .82, 0), h = mesh(new T.SphereGeometry(.24, 18, 14), M(SKIN), 0, 1.6, 0); g.add(b, h, hat ? cyl(.2, .3, '#fff', 0, 1.92, 0, .27) : mesh(new T.SphereGeometry(.28, 18, 10, 0, 7, 0, 1.6), M(shirt), 0, 1.64, 0)); return g }
const scooter = col => { const g = new T.Group(), dark = '#2c2a29'; for (const z of [-.62, .62]) { const w = cyl(.27, .16, dark, 0, .27, z); w.rotation.z = Math.PI / 2; g.add(w) } g.add(box(.34, .16, 1.1, col, 0, .42, 0), box(.36, .42, .5, col, 0, .62, -.42), box(.3, .8, .12, col, 0, .72, .52), box(.75, .08, .08, dark, 0, 1.14, .5)); const p = person(col); p.scale.setScalar(.8); p.position.set(0, .4, -.18); g.add(p); const bag = box(.62, .58, .56, '#fffdf8', 0, 1.02, -.72); g.add(bag); g.userData.bag = bag; return g }
const word = () => { const c = document.createElement('canvas'); c.width = 320; c.height = 120; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(2.5, .94, 1); s.renderOrder = 9; s.visible = false; s.userData.set = (txt, bg) => { if (s.userData.k === txt + bg) return; s.userData.k = txt + bg; const q = c.getContext('2d'); q.clearRect(0, 0, 320, 120); q.fillStyle = bg; q.beginPath(); q.roundRect(8, 14, 304, 92, 20); q.fill(); q.fillStyle = '#fff'; q.font = '700 54px "Trebuchet MS",Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, 160, 62, 290); t.needsUpdate = true }; return s }

function kitchen(cx, col) {
  const g = new T.Group(); g.position.x = cx; scene.add(g)
  g.add(box(18.4, .2, 9.4, '#fbf4e4', 0, .1, -2.4)); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.add(box(2, .03, 2, '#eadbc0', -8 + i * 2, .21, -5.8 + j * 2, .01))
  g.add(box(18.4, 3.4, .3, '#fffaf0', 0, 1.8, -7), box(.3, 1.3, 9.2, '#fffaf0', -9.05, .75, -2.4), box(.3, 1.3, 9.2, '#fffaf0', 9.05, .75, -2.4))
  for (let i = 0; i < 16; i++) { const a = box(1.16, .1, 1.9, i % 2 ? '#fffdf8' : col, -8.7 + i * 1.16, 3.55, -6.15, .03); a.rotation.x = .32; g.add(a) }
  const at = [-6.7, -2.3, 2.5, 6.9], slot = [], cooks = [], q0 = []
  { const x = at[0]; g.add(box(3, 1, 1.5, '#d8c6a5', x, .7, -4.7)); slot.push([-.7, .7].map(d => { g.add(box(.8, 1.15, .7, '#b9c2c6', x + d, 1.75, -5), cyl(.07, .25, '#2c2a29', x + d, 1.5, -4.55)); return [x + d, 1.38, -4.4] })) }
  const griddle = new T.Group(); { const x = at[1]; g.add(box(4.1, 1, 1.5, '#8e979b', x, .7, -4.7), box(3.9, .12, 1.3, '#2f3335', x, 1.26, -4.7)); slot.push([-1.35, -.45, .45, 1.35].map(d => [x + d, 1.38, -4.5])); griddle.add(box(.05, .2, 1.3, '#8e979b', x + .9, 1.3, -4.7)); g.add(griddle) }
  const doors = []; { const x = at[2]; g.add(box(3.7, 2.4, 1.4, '#737c82', x, 1.4, -4.9)); slot.push([[-.85, 1.95], [.85, 1.95], [-.85, .95], [.85, .95]].map(([d, y]) => { const m = M('#3a2a20', { own: 1, emissive: '#ff8a2a', emissiveIntensity: 0 }); doors.push(m); g.add(mesh(new RoundedBoxGeometry(1.45, .72, .1, 2, .05), m, x + d, y, -4.18)); return [x + d, y - .16, -4.02] })) }
  { const x = at[3]; g.add(box(2.9, 1, 1.5, '#8e979b', x, .7, -4.7)); slot.push([-.65, .65].map(d => { g.add(box(1, .1, 1, '#d9962e', x + d, 1.24, -4.7), box(.1, .1, .8, '#2c2a29', x + d, 1.5, -3.95)); return [x + d, 1.4, -4.7] })) }
  at.forEach((x, i) => { const p = person('#fffdf8', true); p.position.set(x + (i === 2 ? 1.9 : 0), .2, i === 2 ? -2.9 : -3.3); p.rotation.y = Math.PI; g.add(p); cooks.push(p); q0.push(x - 1.1) })
  g.add(box(16.4, .95, .9, '#d8c6a5', 0, .67, .9), box(16.6, .1, 1.1, col, 0, 1.18, .9))
  const road = (w, d, x, z) => { const r = mesh(new T.PlaneGeometry(w, d), M('#8b857c'), x, .005, z); r.rotation.x = -Math.PI / 2; g.add(r) }; road(19.6, 3.4, 0, 5.2); road(19.6, 3, 0, 11.2); road(3, 6, -8.3, 8.2); road(3, 6, 8.3, 8.2); for (let i = 0; i < 9; i++) { const l = mesh(new T.PlaneGeometry(1, .13), M('#fff6e0'), -8 + i * 2, .012, 11.2); l.rotation.x = -Math.PI / 2; g.add(l) }
  const homes = [], tone = ['#d98e63', '#e3b866', '#8fae9a', '#c97b6b', '#a9b7c4', '#dca57a', '#b7a4c0', '#93b0b8']
  for (let i = 0; i < 8; i++) { const x = HX(i), h = 1.7 + (i * 7 % 4) * .28, lamp = M('#fff3c9', { own: 1, emissive: '#000', emissiveIntensity: 1 }), roof = mesh(new T.ConeGeometry(1.2, .95, 4), M('#7d4635'), x, h + .47, 14.4); roof.rotation.y = Math.PI / 4; g.add(box(1.55, h, 1.6, tone[i], x, h / 2, 14.4), roof, mesh(new T.BoxGeometry(.5, .95, .06), M('#5a3a2a'), x - .35, .48, 13.52), mesh(new T.BoxGeometry(.5, .5, .06), lamp, x + .4, 1.1, 13.52)); const w = word(); w.position.set(x, h + 1.75, 14.4); g.add(w); homes.push({ lamp, w }) }
  for (const [x, z] of [[-4, 8.2], [0, 8.4], [4, 8.1], [-2, 7.8], [2.4, 8.7]]) g.add(cyl(.13, .9, '#7a5a3c', x, .45, z), mesh(new T.IcosahedronGeometry(.85, 1), M('#7d9a5b'), x, 1.45, z))
  const bikes = Array.from({ length: D.config.riders + 1 }, () => { const b = scooter(col); g.add(b); return b })
  const food = Array.from({ length: 60 }, () => { const m = mesh(new RoundedBoxGeometry(.62, .3, .5, 2, .08), M('#fff', { own: 1 })); g.add(m); m.visible = false; return m })
  const wait = Array.from({ length: 90 }, () => { const m = box(.62, .22, .5, '#fffdf8', 0, 0, 0); g.add(m); m.visible = false; return m })
  const bags = Array.from({ length: 40 }, () => { const m = box(.5, .62, .36, '#b88a56', 0, 0, 0); g.add(m); m.visible = false; return m })
  const shut = new T.Group(); { const c = document.createElement('canvas'); c.width = 900; c.height = 180; const q = c.getContext('2d'); q.fillStyle = '#26211c'; q.beginPath(); q.roundRect(0, 0, 900, 180, 24); q.fill(); q.fillStyle = '#fff'; q.font = '700 92px "Trebuchet MS",Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('Closed: too many orders', 450, 96, 840); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(10, 2, 1); s.position.set(0, 5.4, -4); s.renderOrder = 10; shut.add(s) } g.add(shut)
  const stop = word(); stop.scale.set(3.4, 1.27, 1); stop.position.set(0, 3, 1.4); g.add(stop)
  return { g, slot, cooks, q0, doors, griddle, homes, bikes, food, wait, bags, shut, stop }
}
const K = [kitchen(-11, '#c4472b'), kitchen(11, '#1f7a5c')]

const path = (from, h) => { const side = h < 4 ? -8.3 : 8.3; return [[from, 5.2], [side, 5.2], [side, 11.2], [HX(h) - .35, 11.2], [HX(h) - .35, 12.7]] }
const along = (p, f) => { const L = p.slice(1).map((b, i) => Math.hypot(b[0] - p[i][0], b[1] - p[i][1])); let d = f * L.reduce((a, b) => a + b); for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const u = L[i] ? Math.min(1, d / L[i]) : 0; return [p[i][0] + (p[i + 1][0] - p[i][0]) * u, p[i][1] + (p[i + 1][1] - p[i][1]) * u, Math.atan2(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1])] } d -= L[i] } }

function show(k, log, now) {
  const t = clock, n = { kept: 0, broken: 0, away: 0 }, q = [0, 0, 0, 0], busy = [0, 0, 0, 0], hot = [0, 0, 0, 0], home = {}, out = {}; let f = 0, w = 0, b = 0, shut = false, halt = null, lastPromise = null
  k.griddle.visible = !!S.griddle
  for (const o of log) {
    if (o.t > t) break
    if (o.status === 'closed') { n.away++; shut = t - o.t < 6; continue } if (o.status === 'left') { n.away++; lastPromise = o.promise; continue } if (t - o.t < 200) shut = shut && false; lastPromise = o.promise
    if (o.end <= t) { if (o.status === 'kept') n.kept++; else n.broken++ }
    if (t - o.t > 120) continue
    if (o.status === 'cancelled') { if (t >= o.end && t - o.end < 2.5) halt = o; }
    for (const [s, i, a, e] of o.cook || []) {
      if (t >= a && t < e && k.slot[s][i] && f < k.food.length) { const m = k.food[f++], p = k.slot[s][i]; m.visible = true; m.position.set(p[0], p[1] + .12, p[2]); m.material.color.set(FOOD[s]); m.scale.setScalar(s === 2 ? .8 : 1); busy[s]++; if (s === 2) hot[i] = 1 }
      else if (t < a && w < k.wait.length) { const m = k.wait[w++], j = q[s]++; m.visible = true; m.position.set(k.q0[s] + (j % 3) * .8, .34 + Math.floor(j / 6) * .26, -1.9 + Math.floor(j % 6 / 3) * .7) }
    }
    if (o.ready !== undefined) {
      if (t >= o.ready && t < o.go && b < k.bags.length) { const m = k.bags[b]; m.visible = true; m.position.set(-7.6 + (b % 20) * .8, 1.55 + Math.floor(b / 20) * .64, .9); b++ }
      if (t >= o.go && t < o.back) out[o.rider] = o
      if (t >= o.end && t - o.end < 3) home[Math.floor(o.t * 97) % 8] = o
    }
  }
  k.food.forEach((m, i) => { if (i >= f) m.visible = false }); k.wait.forEach((m, i) => { if (i >= w) m.visible = false }); k.bags.forEach((m, i) => { if (i >= b) m.visible = false })
  k.doors.forEach((m, i) => m.emissiveIntensity = hot[i] ? .85 : 0); k.cooks.forEach((p, i) => p.position.y = .2 + (busy[i] && playing && !calm ? Math.abs(Math.sin(now / 130 + i)) * .09 : 0))
  k.homes.forEach(({ lamp, w }, i) => { const o = home[i]; lamp.emissive.set(o ? (o.status === 'kept' ? '#1fae7c' : '#ff3b14') : '#000'); w.visible = !!o; if (o) w.userData.set(`${Math.round(o.end - o.t)} min`, o.status === 'kept' ? GOOD : BAD) })
  const total = D.config.riders + S.rider; k.bikes.forEach((m, i) => { m.visible = i < total; const px = -7.2 + i * 1.75, o = out[i]; if (!o) { m.position.set(px, 0, 3.1); m.rotation.y = 0; m.userData.bag.visible = false; return } const p = path(px, Math.floor(o.t * 97) % 8), door = o.go + o.ride; let a, turn = 0; if (t < door) a = along(p, (t - o.go) / o.ride); else if (t < o.end) a = along(p, 1); else { a = along(p, 1 - (t - o.end) / o.ride); turn = Math.PI } m.position.set(a[0] + (turn ? .5 : -.1), 0, a[1] + (turn ? .45 : -.3)); m.rotation.y = a[2] + turn; m.userData.bag.visible = t < o.end })
  k.shut.visible = shut; k.stop.visible = !!halt; if (halt) k.stop.userData.set('Cancelled', BAD)
  return { ...n, lastPromise, shut }
}

const NT = { kept: 'Promise kept', broken: 'Broken promises', late: 'Arrived late', cancelled: 'Cancelled', away: 'Went elsewhere' }
function table() {
  const [c, a, b] = setup(), N = 100, sum = o => { const t = { kept: 0, late: 0, cancelled: 0, closed: 0, left: 0 }; for (let s = 1; s <= N; s++) { const r = score(day(c, s, o)); for (const k in t) t[k] += r[k] / N } return { ...t, broken: t.late + t.cancelled, away: t.closed + t.left } }
  const A = sum(a), B = sum(b), r = Math.round; $('tb').innerHTML = ['broken', 'late', 'cancelled', 'away', 'kept'].map(k => `<tr class="${k === 'broken' ? 'big' : ''}"><td>${NT[k]}</td><td class="a">${r(A[k])}</td><td class="b">${r(B[k])}</td></tr>`).join('')
  const more = r(B.kept + B.late) - r(A.kept + A.late), cut = r(A.broken) - r(B.broken); $('say').textContent = `Following the queue ${cut > 0 ? `breaks ${cut} fewer promises` : 'does not break fewer promises'} a day. It delivers ${Math.abs(more) < 1 ? 'the same number of orders' : `${Math.abs(more)} ${more < 0 ? 'fewer' : 'more'} order${Math.abs(more) > 1 ? 's' : ''}`}.`
  logs = [day(c, SEED, a), day(c, SEED, b)]; $('vv').textContent = S.vol; $('pv').textContent = `${S.pat} minutes`
}
let wait; const later = () => { $('vv').textContent = S.vol; $('pv').textContent = `${S.pat} minutes`; clearTimeout(wait); wait = setTimeout(table, 120) }
$('vol').value = S.vol; $('pat').value = S.pat; $('vol').oninput = e => { S.vol = +e.target.value; later() }; $('pat').oninput = e => { S.pat = +e.target.value; later() }
$('rid').onchange = e => { S.rider = +e.target.checked; table() }; $('gri').onchange = e => { S.griddle = +e.target.checked; table() }; $('syn').onchange = e => { S.sync = e.target.checked; table() }
const press = p => { playing = p; $('play').textContent = p ? 'Pause' : 'Play' }; $('play').onclick = () => { if (!playing && clock >= 1530) clock = 420; press(!playing) }; $('clock').oninput = e => { clock = +e.target.value }; press(playing)
const hm = m => { const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(Math.floor(m % 60)).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}` }

let set = false; new ResizeObserver(() => { const b = $('stage').getBoundingClientRect(); gl?.setSize(b.width, b.height, false); cam.aspect = b.width / b.height; cam.updateProjectionMatrix(); if (!set) { set = true; const d = Math.max(.9, 1.32 / cam.aspect); orb.target.set(0, 0, 3.4); cam.position.set(0, 40 * d, 3.4 + 50 * d); orb.maxDistance = 130 * d; scene.fog.near = 90 * d; scene.fog.far = 190 * d; cam.far = 400; cam.updateProjectionMatrix() } }).observe($('stage'))
table(); let last = performance.now()
gl?.setAnimationLoop(now => {
  const dt = Math.min(.05, (now - last) / 1000); last = now; if (playing) { clock += dt * 2.2; if (clock >= 1530) { clock = 1530; press(false) } }
  const r = K.map((k, i) => show(k, logs[i], now)); $('sa').textContent = `${r[0].kept} kept, ${r[0].broken} broken${r[0].shut ? '. Closed now' : ''}`; $('sb').textContent = `${r[1].kept} kept, ${r[1].broken} broken. Now says ${r[1].lastPromise ?? 12} min`
  $('now').textContent = hm(clock); $('clock').value = clock; orb.update(); gl.render(scene, cam)
})
