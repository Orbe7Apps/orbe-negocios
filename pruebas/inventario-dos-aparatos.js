// Inventario entre dos aparatos sin internet (reserva de la auditoría, 7 dic 2026), de punta a punta con una nube
// de mentira (en memoria, sin tocar Supabase): A y B bajan un producto con 10, cada uno vende sin internet (A 2, B 3),
// vuelven a tener internet y sincronizan: en los dos deben quedar 5 (antes quedaba el último que subía: 7 u 8).
// Uso: node pruebas/inventario-dos-aparatos.js   (con python3 -m http.server 8765 abierto)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), problemas = [];
  const mal = x => { problemas.push(x); console.log('  ✗ ' + x); }, bien = x => console.log('  ✓ ' + x), ver = (c, x) => c ? bien(x) : mal(x);
  // La nube de mentira: una tabla “registros” compartida por los dos aparatos.
  const filas = new Map(); let reloj = 0;
  const nube = q => {
    if (q.tabla !== 'registros') return { data: q.uno ? null : [], error: null };
    if (q.op === 'upsert') { q.filas.forEach(f => { reloj++; filas.set(f.col + '|' + f.id, Object.assign({}, JSON.parse(JSON.stringify(f)), { actualizado: new Date(1e12 + reloj * 1000).toISOString() })); }); return { data: null, error: null }; }
    let xs = [...filas.values()];
    q.filtros.forEach(([op, k, v]) => { xs = xs.filter(x => op === 'eq' ? x[k] === v : op === 'in' ? v.includes(x[k]) : op === 'gt' ? x[k] > v : op === 'gte' ? x[k] >= v : true); });
    xs.sort((a, c) => a.actualizado < c.actualizado ? -1 : 1);
    if (q.limite) xs = xs.slice(0, q.limite);
    return { data: q.uno ? xs[0] || null : JSON.parse(JSON.stringify(xs)), error: null };
  };
  const falso = () => {
    const consulta = tabla => { const q = { tabla, filtros: [], op: 'select' }; const yo = {
      select() { return yo; }, eq(k, v) { q.filtros.push(['eq', k, v]); return yo; }, in(k, v) { q.filtros.push(['in', k, v]); return yo; }, gt(k, v) { q.filtros.push(['gt', k, v]); return yo; }, gte(k, v) { q.filtros.push(['gte', k, v]); return yo; },
      order() { return yo; }, limit(n) { q.limite = n; return yo; }, range() { return yo; }, maybeSingle() { q.uno = true; return yo; },
      upsert(f) { q.op = 'upsert'; q.filas = f; return yo; }, delete() { q.op = 'delete'; return yo; },
      then(ok, no) { return window.__nube(q).then(ok, no); } }; return yo; };
    const sesion = { user: { id: 'u1', email: 'prueba@ejemplo.com', app_metadata: {}, user_metadata: {} } };
    window.supabase = { createClient: () => ({ from: consulta, rpc: async () => ({ data: null, error: null }), auth: { getSession: async () => ({ data: { session: sesion } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}) } }) };
  };
  const aparato = async nombre => {
    const ctx = await b.newContext(); const p = await ctx.newPage();
    p.on('pageerror', e => mal(nombre + ' ERROR ' + e.message));
    await p.exposeFunction('__nube', nube); await p.addInitScript(falso);
    await p.goto('http://localhost:8765/?demo&prueba'); await p.waitForTimeout(2500);
    return { ctx, p };
  };
  const A = await aparato('A'), B = await aparato('B');
  const sync = x => x.p.evaluate(async () => { const n = await import('/js/nube.js'); await n.sincronizar(); await new Promise(r => setTimeout(r, 300)); await n.sincronizar(); return n.estadoNube(); });
  const q = x => x.p.evaluate(async () => { const d = await import('/js/datos.js'); const p = d.leer().productos.find(y => y.id === 'p-dos'); return p ? p.q : null; });
  const vende = (x, n) => x.p.evaluate(async n => { const d = await import('/js/datos.js'); d.vender({ items: [{ pid: 'p-dos', n: 'Tornillo dos aparatos', q: n, p: 1, c: 0.5 }], pagos: [{ m: 'Efectivo $', v: n }] }); }, n);

  // A crea el producto con 10 y lo sube; B lo baja.
  await A.p.evaluate(async () => { const d = await import('/js/datos.js'); d.cambiarNegocio({ nubeId: 'n-prueba' }); d.cambiar(s => ({ productos: s.productos.concat([{ id: 'p-dos', n: 'Tornillo dos aparatos', p: 1, c: 0.5, q: 10, min: 0 }]) })); });
  let e = await sync(A); ver(e.estado === 'al día', 'A sube el producto (' + e.estado + (e.error ? ': ' + e.error : '') + ')');
  await B.p.evaluate(async () => { const d = await import('/js/datos.js'); d.cambiarNegocio({ nubeId: 'n-prueba' }); });
  e = await sync(B); ver(await q(B) === 10, 'B baja el producto con 10 (' + await q(B) + ')');

  // Los dos sin internet: A vende 2, B vende 3.
  await A.ctx.setOffline(true); await B.ctx.setOffline(true);
  await vende(A, 2); await vende(B, 3);
  ver(await q(A) === 8 && await q(B) === 7, 'sin internet: A queda en 8 y B en 7');
  await A.p.waitForTimeout(2000);
  // Vuelve internet: sube A, luego B, luego A otra vez.
  await A.ctx.setOffline(false); await sync(A);
  await B.ctx.setOffline(false); await sync(B);
  await sync(A);
  const qa = await q(A), qb = await q(B), qn = (filas.get('productos|p-dos') || {}).datos.q;
  ver(qn === 5, 'en la nube quedan 5 (' + qn + ')');
  ver(qa === 5, 'en A quedan 5 (' + qa + ')');
  ver(qb === 5, 'en B quedan 5 (' + qb + ')');

  // Una segunda vuelta: B vende 1 con internet, A lo ve.
  await vende(B, 1); await sync(B); await sync(A);
  ver(await q(A) === 4 && await q(B) === 4, 'después, B vende 1 con internet y los dos quedan en 4 (' + await q(A) + ', ' + await q(B) + ')');

  await b.close();
  console.log(problemas.length ? '\n' + problemas.length + ' problema(s)' : '\nTodo bien');
  process.exit(problemas.length ? 1 : 0);
})();
