// Sincronización con Supabase de punta a punta, en la nube de verdad, con una cuenta de prueba (nunca con datos de clientes).
// Tres aparatos: A (teléfono del dueño), B (computadora del dueño) y C (caja del equipo, entra con código).
// Revisa: subir el negocio, bajarlo en otro aparato, ventas/clientes/borrados de ida y vuelta, cola sin internet,
// lo que el equipo no puede hacer (borrar ventas) y qué pasa con el inventario si dos aparatos venden sin internet.
// Al final borra la cuenta y el negocio de prueba (borrar_mi_cuenta).
// Uso: ORBE_CORREO=…@orbeprueba.dev ORBE_CLAVE=… node pruebas/nube.js   (con python3 -m http.server 8765 abierto)
// La cuenta de prueba debe existir y tener el correo confirmado.
const { chromium } = require('playwright');
const CORREO = process.env.ORBE_CORREO, CLAVE = process.env.ORBE_CLAVE;
if (!CORREO || !/@orbeprueba\.dev$/.test(CORREO) || !CLAVE) { console.error('Falta ORBE_CORREO (@orbeprueba.dev) y ORBE_CLAVE'); process.exit(1); }
const URL = 'http://localhost:8765/?prueba';
const out = [], ok = (c, t) => { out.push((c ? '✓ ' : '✗ ') + t); console.log((c ? '✓ ' : '✗ ') + t); };
const espera = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined;
  const b = await chromium.launch({ proxy });
  const errores = [];
  const aparato = async nombre => {
    const ctx = await b.newContext({ bypassCSP: true }); // solo para poder llamar los módulos desde la prueba
    const p = await ctx.newPage();
    p.on('pageerror', e => errores.push(nombre + ': ' + e.message));
    await p.goto(URL); await p.waitForTimeout(1500);
    p.ctx = ctx; return p;
  };
  // Ejecuta en el aparato con los módulos de la app a mano.
  const en = (p, fn, arg) => p.evaluate(async ([src, arg]) => {
    const d = await import('/js/datos.js'), n = await import('/js/nube.js');
    return (0, eval)('(' + src + ')')(d, n, arg);
  }, [fn.toString(), arg]);
  // Sincroniza hasta que no quede nada pendiente.
  const sync = p => en(p, async (d, n) => {
    for (let i = 0; i < 20; i++) { await n.sincronizar(); const E = n.estadoNube(); if (E.estado === 'al día' && !E.pendientes) return E; if (E.estado === 'error') return E; await new Promise(r => setTimeout(r, 500)); }
    return n.estadoNube();
  });
  let A, B, C;
  try {
    // ---------- A: negocio nuevo, entra y lo sube ----------
    A = await aparato('A');
    await en(A, async (d) => { d.crearNegocio({ nombre: 'Prueba Sync', pais: 'VE', tipo: 'tienda', escala: 'negocio', dueno: 'Dueño Prueba', pin: '1234' }, false); });
    await en(A, async (d, n, x) => { await n.entrarCuenta(x.c, x.k); }, { c: CORREO, k: CLAVE });
    await en(A, async (d) => d.entrarPerfil ? d.entrarPerfil('u0') : null).catch(() => {});
    const res0 = await en(A, async (d, n) => {
      d.guardarTasa({ valor: 400, fuente: 'oficial' });
      d.guardarProducto({ n: 'Tornillo prueba', p: 2, c: 1, q: 50, min: 5, cod: '' });
      d.guardarProducto({ n: 'Martillo prueba', p: 10, c: 6, q: 10, min: 2, cod: '' });
      d.nuevoCliente({ n: 'Cliente Sync', tel: '04140000000' });
      const nid = await n.subirNegocio();
      return { nid };
    });
    ok(!!res0.nid, 'A crea el negocio en la nube');
    const eA = await sync(A);
    ok(eA.estado === 'al día' && eA.pendientes === 0, 'A sube todo (estado: ' + eA.estado + (eA.error ? ', ' + eA.error : '') + ')');
    const pid = await en(A, async d => d.leer().productos.find(x => x.n === 'Tornillo prueba').id);
    const pidM = await en(A, async d => d.leer().productos.find(x => x.n === 'Martillo prueba').id);

    // ---------- B: otro aparato del dueño baja el negocio ----------
    B = await aparato('B');
    const resB = await en(B, async (d, n, x) => {
      await n.entrarCuenta(x.c, x.k);
      const l = await n.misNegocios();
      await n.bajarNegocio(l[0].id);
      const S = d.leer();
      return { negocios: l.length, nombre: S.negocio.nombre, prods: S.productos.map(p => p.n).sort(), clis: S.clientes.map(c => c.n), tasa: S.tasa.valor };
    }, { c: CORREO, k: CLAVE });
    ok(resB.negocios === 1 && resB.nombre === 'Prueba Sync', 'B ve un solo negocio y lo baja');
    ok(resB.prods.includes('Tornillo prueba') && resB.prods.includes('Martillo prueba') && resB.clis.includes('Cliente Sync'), 'B tiene los productos y el cliente de A');
    ok(resB.tasa === 400, 'B tiene la tasa de A (400)');

    // ---------- Venta en A llega a B ----------
    const vA = await en(A, async (d, n, x) => { const v = d.vender({ items: [{ pid: x.pid, n: 'Tornillo prueba', q: 3, p: 2, c: 1 }], pagos: [{ m: 'Efectivo $', v: 6 }] }); return { id: v.id, n: v.n }; }, { pid });
    await sync(A); await sync(B);
    const enB = await en(B, async (d, n, x) => { const S = d.leer(); const v = S.ventas.find(y => y.id === x.id); return { hay: !!v, total: v && v.total, q: S.productos.find(p => p.id === x.pid).q }; }, { id: vA.id, pid });
    ok(enB.hay && enB.total === 6, 'la venta de A aparece en B con su total (6)');
    ok(enB.q === 47, 'el inventario en B baja a 47');

    // ---------- Cambio en B llega a A (cliente editado, cliente nuevo y uno borrado) ----------
    await en(B, async d => { const S = d.leer(); const c = S.clientes.find(x => x.n === 'Cliente Sync'); d.editarCliente(c.id, { tel: '04241112233' }); d.nuevoCliente({ n: 'Cliente Borrar', tel: '' }); });
    await sync(B); await sync(A);
    const enA1 = await en(A, async d => { const S = d.leer(); return { tel: (S.clientes.find(x => x.n === 'Cliente Sync') || {}).tel, nuevo: S.clientes.some(x => x.n === 'Cliente Borrar') }; });
    ok(enA1.tel === '04241112233' && enA1.nuevo, 'lo que cambia B (teléfono y cliente nuevo) llega a A');
    await en(A, async d => { const c = d.leer().clientes.find(x => x.n === 'Cliente Borrar'); d.borrarCliente(c.id); });
    await sync(A); await sync(B);
    ok(!(await en(B, async d => d.leer().clientes.some(x => x.n === 'Cliente Borrar'))), 'borrar un cliente en A lo quita en B');

    // ---------- Sin internet: A vende, queda en la cola y sube al volver ----------
    await A.ctx.setOffline(true);
    const off = await en(A, async (d, n, x) => {
      const v = d.vender({ items: [{ pid: x.pid, n: 'Martillo prueba', q: 1, p: 10, c: 6 }], pagos: [{ m: 'Pago Móvil', v: 10 }] });
      await n.sincronizar();
      return { id: v.id, estado: n.estadoNube().estado, pend: n.estadoNube().pendientes };
    }, { pid: pidM });
    ok(off.pend > 0 && off.estado === 'sin internet', 'sin internet la venta queda pendiente (' + off.pend + ' cambios, “' + off.estado + '”)');
    // Recarga sin internet: la cola sigue guardada.
    await A.reload().catch(() => {}); await A.waitForTimeout(1500);
    const trasRecargar = await en(A, async (d, n, x) => ({ hay: d.leer().ventas.some(v => v.id === x.id), pend: n.estadoNube().pendientes }), off).catch(e => ({ err: e.message }));
    ok(trasRecargar.hay && trasRecargar.pend > 0, 'cerrar y abrir la app sin internet no pierde la venta ni la cola');
    await A.ctx.setOffline(false);
    const eOn = await sync(A); await sync(B);
    ok(eOn.estado === 'al día' && eOn.pendientes === 0, 'al volver el internet A sube la cola');
    ok(await en(B, async (d, n, x) => d.leer().ventas.some(v => v.id === x.id), off), 'la venta hecha sin internet llega a B');

    // ---------- C: aparato del equipo con código ----------
    const codigo = await en(A, async (d, n) => n.codigoAparato());
    ok(/^[A-Z2-9]{8}$/.test(codigo || ''), 'el dueño saca un código para un aparato del equipo');
    C = await aparato('C');
    const resC = await en(C, async (d, n, x) => {
      try { const nid = await n.entrarConCodigo(x, 'Caja prueba'); await n.bajarNegocio(nid); return { ok: true, aparato: n.estadoNube().aparato, ventas: d.leer().ventas.length }; } catch (e) { return { ok: false, e: e.message }; }
    }, codigo);
    ok(resC.ok && resC.aparato, 'C entra con el código como aparato del equipo' + (resC.e ? ' (' + resC.e + ')' : ''));
    if (resC.ok) {
      ok(resC.ventas === 2, 'C baja las 2 ventas del negocio');
      const vC = await en(C, async (d, n, x) => { const v = d.vender({ items: [{ pid: x.pid, n: 'Tornillo prueba', q: 5, p: 2, c: 1 }], pagos: [{ m: 'Efectivo $', v: 10 }] }); return v.id; }, { pid });
      const eC = await sync(C); await sync(A);
      ok(eC.estado === 'al día', 'C sube su venta');
      ok(await en(A, async (d, n, x) => d.leer().ventas.some(v => v.id === x), vC), 'la venta de la caja llega al teléfono del dueño');
      // El equipo no puede borrar ventas: el servidor lo rechaza y C vuelve a tenerla.
      await en(C, async (d, n, x) => { d.cambiar(s => ({ ventas: s.ventas.filter(v => v.id !== x) })); }, vA.id);
      await sync(C); await espera(500);
      const sigue = await en(C, async (d, n, x) => d.leer().ventas.some(v => v.id === x), vA.id);
      const enNube = await en(A, async (d, n, x) => { await n.sincronizar(); return d.leer().ventas.some(v => v.id === x); }, vA.id);
      ok(sigue && enNube, 'si la caja intenta borrar una venta, el servidor no deja y la venta vuelve');
    }

    // ---------- Inventario: A y B venden el mismo producto sin internet ----------
    await sync(A); await sync(B);
    const q0 = await en(A, async (d, n, x) => d.leer().productos.find(p => p.id === x).q, pid);
    await A.ctx.setOffline(true); await B.ctx.setOffline(true);
    await en(A, async (d, n, x) => { d.vender({ items: [{ pid: x, n: 'Tornillo prueba', q: 2, p: 2, c: 1 }], pagos: [{ m: 'Efectivo $', v: 4 }] }); }, pid);
    await en(B, async (d, n, x) => { d.vender({ items: [{ pid: x, n: 'Tornillo prueba', q: 4, p: 2, c: 1 }], pagos: [{ m: 'Efectivo $', v: 8 }] }); }, pid);
    await A.ctx.setOffline(false); await B.ctx.setOffline(false);
    await sync(A); await sync(B); await sync(A);
    const qA = await en(A, async (d, n, x) => d.leer().productos.find(p => p.id === x).q, pid);
    const qB = await en(B, async (d, n, x) => d.leer().productos.find(p => p.id === x).q, pid);
    const nV = await en(A, async d => d.leer().ventas.length);
    ok(nV === (resC.ok ? 5 : 4), 'las dos ventas sin internet llegan las dos (' + nV + ' ventas)');
    ok(qA === qB, 'A y B quedan con el mismo inventario (' + qA + ')');
    ok(qA === q0 - 6, 'el inventario resta las dos ventas: ' + q0 + ' − 2 − 4 = ' + (q0 - 6) + ' (quedó ' + qA + ')');
  } catch (e) {
    ok(false, 'la prueba se cortó: ' + e.message);
  } finally {
    // ---------- Limpieza: se borra la cuenta del aparato y la del dueño con su negocio ----------
    if (C) await en(C, async (d, n) => { try { await n.cerrarSesion(); } catch (e) { /* ya no estaba */ } }).catch(() => {});
    if (A) {
      const r = await en(A, async (d, n, k) => { try { await n.borrarMiCuenta(k); return 'ok'; } catch (e) { return e.message; } }, CLAVE).catch(e => e.message);
      ok(r === 'ok', 'se borra la cuenta y el negocio de prueba (' + r + ')');
    }
    if (errores.length) console.log('Errores de página:\n' + errores.join('\n'));
    await b.close();
    const mal = out.filter(x => x.startsWith('✗')).length;
    console.log(mal ? mal + ' de ' + out.length + ' fallaron' : 'Todo bien (' + out.length + ')');
    process.exit(mal ? 1 : 0);
  }
})();
