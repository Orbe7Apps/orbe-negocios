// Sincronización entre aparatos sin tocar la nube real: el servidor de Supabase se simula aquí (tabla registros).
// Revisa los tres casos en que antes se podían perder cambios:
//  1. el reloj del aparato no coincide con el del servidor (aquí el servidor va 10 minutos atrás);
//  2. una subida larga que empezó antes pero terminó después de la última bajada de otro aparato;
//  3. muchas filas con la misma hora (una subida de 300) que caen entre dos páginas de 500.
// Uso: node pruebas/nube-cursor.js   (con python3 -m http.server 8765 abierto)
const { chromium } = require('playwright');
const out = [], ok = (c, t) => { out.push((c ? '✓ ' : '✗ ') + t); console.log((c ? '✓ ' : '✗ ') + t); };

// ---------- servidor simulado ----------
const DESFASE = process.env.DESFASE != null ? +process.env.DESFASE : -10 * 60000; // el servidor va 10 min atrás del aparato
let tic = 0;
const ahoraServidor = (ms = Date.now() + DESFASE) => { tic = (tic + 1) % 1000; return new Date(ms).toISOString().replace('Z', String(tic).padStart(3, '0') + '+00:00'); };
const micros = s => { const m = /\.(\d+)/.exec(s); const frac = m ? (m[1] + '000000').slice(0, 6) : '000000'; return Date.parse(s) * 1000 - (Date.parse(s) % 1000) * 1000 + parseInt(frac, 10); };
const filas = new Map(); // clave negocio|col|id → fila
const ocultas = new Set(); // filas cuya subida todavía no terminó (no se ven)
const poner = (f, ts, oculta) => { const k = f.negocio_id + '|' + f.col + '|' + f.id; filas.set(k, Object.assign({ borrado: false, dispositivo: null }, f, { actualizado: ts })); if (oculta) ocultas.add(k); else ocultas.delete(k); return k; };
function consultar(u) {
  const q = u.searchParams; let r = [...filas.entries()].filter(([k]) => !ocultas.has(k)).map(([, f]) => f);
  for (const [campo, v] of q.entries()) {
    if (['select', 'order', 'limit', 'offset', 'on_conflict'].includes(campo)) continue;
    const [op, ...resto] = v.split('.'); const val = resto.join('.');
    if (campo === 'actualizado') r = r.filter(f => op === 'gt' ? micros(f.actualizado) > micros(val) : op === 'gte' ? micros(f.actualizado) >= micros(val) : true);
    else if (op === 'eq') r = r.filter(f => String(f[campo]) === val);
  }
  const ord = (q.get('order') || '').split(',').filter(Boolean).map(x => x.split('.')[0]);
  r.sort((a, b) => { for (const c of ord) { const x = c === 'actualizado' ? micros(a[c]) - micros(b[c]) : String(a[c]) < String(b[c]) ? -1 : String(a[c]) > String(b[c]) ? 1 : 0; if (x) return x; } return 0; });
  const off = +(q.get('offset') || 0), lim = q.get('limit') ? +q.get('limit') : r.length;
  return r.slice(off, off + lim);
}
const jwt = () => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return b({ alg: 'HS256', typ: 'JWT' }) + '.' + b({ sub: 'u1', exp: Math.floor(Date.now() / 1000) + 3600, role: 'authenticated' }) + '.' + Buffer.from('firma').toString('base64url'); };
const usuario = { id: 'u1', aud: 'authenticated', email: 'dueno@orbeprueba.dev', app_metadata: {}, user_metadata: { terminos_version: '2026-11-25b' } };

(async () => {
  const b = await chromium.launch(); const errores = [];
  const aparato = async nombre => {
    const ctx = await b.newContext({ bypassCSP: true, serviceWorkers: 'block' });
    await ctx.addInitScript(([s]) => { localStorage.setItem('orbe-negocios-sesion', s); }, [JSON.stringify({ access_token: jwt(), refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: usuario })]);
    await ctx.route(/supabase\.co/, async r => {
      const u = new URL(r.request().url()), j = (s, body) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(body) });
      if (u.pathname.endsWith('/rpc/crear_negocio')) return j(200, 'N1');
      if (u.pathname.startsWith('/auth/v1/user')) return j(200, usuario);
      if (u.pathname.endsWith('/rest/v1/registros')) {
        if (r.request().method() === 'POST') { const ts = ahoraServidor(); JSON.parse(r.request().postData()).forEach(f => poner(f, ts)); return j(201, []); }
        return j(200, consultar(u));
      }
      if (/vnd\.pgrst\.object/.test(r.request().headers().accept || '')) return r.fulfill({ status: 406, contentType: 'application/json', body: '{"code":"PGRST116","message":"0 rows"}' });
      return j(200, []);
    });
    const p = await ctx.newPage();
    p.on('pageerror', e => errores.push(nombre + ': ' + e.message)); p.on('console', m => { if (/^cambió/.test(m.text())) errores.push(nombre + ': ' + m.text()); });
    await p.goto('http://localhost:8765/?prueba'); await p.waitForTimeout(1200);
    return p;
  };
  const en = (p, fn, arg) => p.evaluate(async ([src, arg]) => { const d = await import('/js/datos.js'), n = await import('/js/nube.js'); return (0, eval)('(' + src + ')')(d, n, arg); }, [fn.toString(), arg]);
  const sync = p => en(p, async (d, n) => { for (let i = 0; i < 10; i++) { await n.sincronizar(); const E = n.estadoNube(); if (E.estado !== 'sincronizando' && !E.pendientes) return E; await new Promise(r => setTimeout(r, 300)); } return n.estadoNube(); });
  try {
    const A = await aparato('A');
    await en(A, async (d, n) => { d.crearNegocio({ nombre: 'Prueba cursor', pais: 'VE', tipo: 'tienda', escala: 'negocio', dueno: 'Dueño', pin: '1234' }, false); d.guardarProducto({ n: 'Tornillo', p: 2, c: 1, q: 50, min: 5, cod: '' }); await n.subirNegocio(); });
    const eA = await sync(A);
    ok(eA.estado === 'al día', 'A sube el negocio (' + eA.estado + (eA.error ? ': ' + eA.error : '') + ')');
    ok([...filas.keys()].some(k => k.startsWith('N1|obj|negocio')), 'el negocio quedó en el servidor');

    const B = await aparato('B');
    await en(B, async (d, n) => { await n.bajarNegocio('N1'); });
    ok(await en(B, async d => d.leer().negocio.nombre === 'Prueba cursor'), 'B baja el negocio');

    // 1. Reloj distinto: el servidor va 10 min atrás; la venta de A tiene hora “vieja” para B.
    const pid = await en(A, async d => d.leer().productos[0].id);
    const v = await en(A, async (d, n, pid) => d.vender({ items: [{ pid, n: 'Tornillo', q: 3, p: 2, c: 1 }], pagos: [{ m: 'Efectivo $', v: 6 }] }).id, pid);
    await sync(A); await sync(B);
    ok(await en(B, async (d, n, v) => d.leer().ventas.some(x => x.id === v), v), 'con el reloj del servidor distinto al del aparato, la venta de A llega a B');

    // 2. Subida larga: X empieza antes (hora más vieja) y termina después de que B ya bajó Y.
    const tX = ahoraServidor(Date.now() + DESFASE - 3000);
    const kX = poner({ negocio_id: 'N1', col: 'clientes', id: 'cX', datos: { id: 'cX', n: 'Cliente lento', tipo: 'persona', limite: 0, tel: '' }, dispositivo: 'otro' }, tX, true);
    poner({ negocio_id: 'N1', col: 'clientes', id: 'cY', datos: { id: 'cY', n: 'Cliente rápido', tipo: 'persona', limite: 0, tel: '' }, dispositivo: 'otro' }, ahoraServidor());
    await sync(B);
    ok(await en(B, async d => d.leer().clientes.some(x => x.id === 'cY')), 'B recibe el cliente que subió rápido');
    ocultas.delete(kX); // la subida larga termina
    await sync(B);
    ok(await en(B, async d => d.leer().clientes.some(x => x.id === 'cX')), 'B también recibe el que terminó de subir después (hora más vieja)');

    // 3. Dos subidas de 300 filas cada una (misma hora dentro de cada subida): 600 filas, páginas de 500.
    const t1 = ahoraServidor(), t2 = ahoraServidor(Date.now() + DESFASE + 5);
    for (let i = 0; i < 300; i++) poner({ negocio_id: 'N1', col: 'clientes', id: 'm1-' + String(i).padStart(3, '0'), datos: { id: 'm1-' + i, n: 'Lote1 ' + i, tipo: 'persona', limite: 0, tel: '' }, dispositivo: 'otro' }, t1);
    for (let i = 0; i < 300; i++) poner({ negocio_id: 'N1', col: 'clientes', id: 'm2-' + String(i).padStart(3, '0'), datos: { id: 'm2-' + i, n: 'Lote2 ' + i, tipo: 'persona', limite: 0, tel: '' }, dispositivo: 'otro' }, t2);
    await sync(B);
    const nB = await en(B, async d => d.leer().clientes.filter(x => /^Lote/.test(x.n)).length);
    ok(nB === 600, 'B recibe las 600 filas de dos subidas grandes (' + nB + ')');

    // 4. Aparato nuevo con más de 1000 filas: bajarNegocio no se salta ninguna.
    const C = await aparato('C');
    await en(C, async (d, n) => { await n.bajarNegocio('N1'); });
    const total = [...filas.values()].filter(f => f.col === 'clientes' && !f.borrado).length;
    const nC = await en(C, async d => d.leer().clientes.length);
    ok(nC === total, 'un aparato nuevo baja todos los clientes (' + nC + ' de ' + total + ')');
    // Y después sigue recibiendo lo nuevo, aunque su reloj vaya adelante del servidor.
    poner({ negocio_id: 'N1', col: 'clientes', id: 'cZ', datos: { id: 'cZ', n: 'Cliente nuevo', tipo: 'persona', limite: 0, tel: '' }, dispositivo: 'otro' }, ahoraServidor());
    await sync(C);
    ok(await en(C, async d => d.leer().clientes.some(x => x.id === 'cZ')), 'el aparato nuevo recibe lo que se sube después de bajar el negocio');

    // 5. Sin cambios nuevos, la vuelta siguiente no vuelve a aplicar nada (no se reescriben los datos cada 25 s).
    await sync(B);
    const mismo = await en(B, async (d, n) => { const s0 = d.leer(); await n.sincronizar(); const s1 = d.leer(); const dif = Object.keys(s1).filter(k => s1[k] !== s0[k]); if (dif.length) console.log('cambió: ' + dif.join(',')); return !dif.length; });
    ok(mismo, 'una vuelta sin cambios nuevos no toca los datos del aparato');
  } catch (e) { ok(false, 'la prueba se cortó: ' + e.message); }
  if (errores.length) console.log('Errores de página:\n' + errores.join('\n'));
  await b.close();
  const mal = out.filter(x => x.startsWith('✗')).length;
  console.log(mal ? mal + ' de ' + out.length + ' fallaron' : 'Todo bien (' + out.length + ')');
  process.exit(mal ? 1 : 0);
})();
