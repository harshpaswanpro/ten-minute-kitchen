// The same kitchen as src/kitchen/model.py, line for line. A test checks that both give the same day.
export const NAMES = ['Drinks', 'Griddle', 'Oven', 'Fryer']
export const rng = a => () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const bell = r => { const a = Math.sqrt(-2 * Math.log(1 - r())); return a * Math.cos(2 * Math.PI * r()) }
const pick = (w, u) => { for (let i = 0; i < w.length; i++) { u -= w[i]; if (u < 0) return i } return w.length - 1 }
export function demand(c, seed) {
  const r = rng(seed), out = [], total = c.hours.reduce((a, b) => a + b), shares = NAMES.map(n => c.stations[n].share)
  c.hours.forEach((w, h) => { for (let s = 0; s < 3; s++) {
    const start = c.open + h * 60 + s * 20, rate = c.orders_a_day * w / total / 60 * Math.exp(c.bursts * bell(r) - c.bursts ** 2 / 2)
    let t = start - Math.log(1 - r()) / rate
    while (t < start + 20) {
      const n = 1 + pick(c.items, r()), items = []; for (let i = 0; i < n; i++) items.push([pick(shares, r()), .6 - .4 * Math.log(1 - r()), r()])
      out.push({ t, items, ride: Math.max(1.2, c.ride.mean + c.ride.sd * bell(r)), mind: r(), swap: r(), other: r() }); t -= Math.log(1 - r()) / rate
    } } })
  return out
}
const accepts = (c, p, u) => { const f = m => 1 / (1 + Math.exp((m - c.patience.half) / c.patience.spread)); return u < Math.min(1, f(p) / f(10)) }
function features(c, st, items, t) {
  let wait = 0; for (const s of new Set(items.map(i => i[0]))) { const k = c.stations[NAMES[s]], n = st.ends[s].filter(e => e > t).length + items.filter(i => i[0] === s).length; wait = Math.max(wait, Math.max(0, n - k.slots) * k.mean / k.slots + k.mean) }
  return [wait, Math.max(0, st.back.filter(e => e > t).length + 1 - st.riders) * (2 * c.ride.mean + c.door) / st.riders, items.length]
}
export function day(c, seed, { mode = 'fixed', sync = false, coef, riders = c.riders, slots = NAMES.map(n => c.stations[n].slots), ask } = {}) {
  const free = slots.map(s => Array(s).fill(0)), bikes = Array(riders).fill(0), st = { ends: slots.map(() => []), back: [], riders }, log = []
  let live = [], shut = false
  for (const o of demand(c, seed)) {
    const { t, items } = o, row = { t, items, status: null, promise: null, end: null }; log.push(row)
    st.ends = st.ends.map(q => q.filter(e => e > t)); st.back = st.back.filter(e => e > t); live = live.filter(e => e > t)
    if (mode === 'fixed') { shut = live.length >= c.surge.stop || shut && live.length > c.surge.start; if (shut) { row.status = 'closed'; continue } }
    const x = row.x = features(c, st, items, t); let p = ask?.(log.length - 1, x) // the web page can let a person choose
    if (p === null) break
    p = row.promise = p ?? (mode === 'live' ? Math.max(c.live.floor, Math.ceil(coef[0] + (coef[1] * x[0] + coef[2] * x[1] + coef[3] * x[2]))) : c.fixed_promise)
    if (p > c.live.most || !accepts(c, p, o.mind)) { row.status = 'left'; continue }
    row.cook = []; let stopped = null
    for (const i of items) { const q = free[i[0]], k = q.indexOf(Math.min(...q)), start = Math.max(t, q[k]); if (i[2] < (sync ? c.sold_out_synced : c.sold_out)) { stopped = Math.max(stopped || 0, start + c.call); continue } q[k] = start + i[1] * c.stations[NAMES[i[0]]].mean; st.ends[i[0]].push(q[k]); row.cook.push([i[0], k, start, q[k]]) }
    if (stopped) { row.status = 'cancelled'; row.end = stopped; live.push(stopped); continue }
    const ready = Math.max(...row.cook.map(e => e[3])) + c.pack, k = bikes.indexOf(Math.min(...bikes)), go = Math.max(ready, bikes[k]), end = go + o.ride + c.door
    bikes[k] = end + o.ride; st.back.push(bikes[k]); live.push(end); Object.assign(row, { ready, rider: k, go, end, ride: o.ride, back: bikes[k], status: end - t <= p ? 'kept' : 'late' })
  }
  return log
}
export const score = log => { const n = { kept: 0, late: 0, cancelled: 0, closed: 0, left: 0 }; for (const o of log) n[o.status]++; return n }
