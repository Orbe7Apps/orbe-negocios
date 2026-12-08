// Reservas de la auditoría (7 dic 2026): 1) en Cobrar se puede escribir con cuánto paga en efectivo y sale el vuelto;
// 2) con tasa propia, los reportes en Bs usan la propia de cada día (no la BCV); 3) inventario entre dos aparatos sin
// internet: lo vendido en cada uno se suma en vez de pisarse.
// Uso: node pruebas/efectivo-tasa-inventario.js   (con python3 -m http.server 8765 abierto)
const { chromium, devices } = require('playwright');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext(devices['iPhone 13']); const p = await ctx.newPage(); const problemas = [];
  const mal = x => { problemas.push(x); console.log('  ✗ ' + x); }, bien = x => console.log('  ✓ ' + x), ver = (c, x) => c ? bien(x) : mal(x);
  p.on('pageerror', e => mal('ERROR ' + e.message));
  await p.goto('http://localhost:8765/?demo&prueba'); await p.waitForTimeout(2500);
  await p.evaluate(async () => { const d = await import('/js/datos.js'); d.guardarTasa({ valor: 400, fuente: 'oficial' }); d.cambiarNegocio({ igtf: false, taxOn: false, tasaPago: {} }); });
  const abrir = async () => { await p.evaluate(() => window.__abrir('cobrar', { items: [{ pid: 'pz-prueba', n: 'Pieza de prueba', q: 1, p: 12.5, c: 6 }], tt: { sub: 12.5, imp: 0, total: 12.5, txt: '', desglose: [] } })); await p.waitForTimeout(900); };
  const hoja = () => p.locator('.hoja').first(), texto = async () => (await hoja().innerText()).replace(/\s+/g, ' ');
  const forma = async m => { await hoja().locator('[data-guia="formas"] .chip', { hasText: m }).first().click(); await p.waitForTimeout(400); };
  const ultima = () => p.evaluate(async () => { const d = await import('/js/datos.js'); const v = d.leer().ventas.slice(-1)[0]; return { total: v.total, recibido: v.recibido, vueltoEn: v.vueltoEn, vueltoTasa: v.vueltoTasa }; });
  const cobrar = async () => { await hoja().locator('.hoja-pie .btn').first().click(); await p.waitForTimeout(1100); await p.keyboard.press('Escape'); await p.waitForTimeout(500); };

  console.log('1. Con cuánto paga, escrito a mano');
  await abrir(); await forma('Efectivo $');
  const campo = hoja().locator('input[data-guia="otro-monto"]');
  ver(await campo.count() === 1, 'sale el campo “Otro monto”');
  ver(await p.evaluate(() => !document.activeElement || document.activeElement.tagName !== 'INPUT'), 'no abre el teclado solo');
  await campo.fill('50'); await p.waitForTimeout(300);
  let t = await texto();
  ver(/Vuelto \$\s?37,50/.test(t), 'con $50 el vuelto es $37,50 (' + (t.match(/Vuelto[^D]{0,30}/) || [''])[0] + ')');
  await campo.fill('10'); await p.waitForTimeout(300); t = await texto();
  ver(/Falta \$\s?2,50 para el total/.test(t), 'con $10 avisa que faltan $2,50');
  await campo.fill('50'); await p.waitForTimeout(200);
  await cobrar(); let v = await ultima();
  ver(Math.abs(v.recibido - 50) < 0.01, 'la venta guarda recibido $50 (' + v.recibido + ')');
  await abrir(); await forma('Efectivo Bs');
  await hoja().locator('input[data-guia="otro-monto"]').fill('6000'); await p.waitForTimeout(300); t = await texto();
  ver(/Vuelto Bs\s?1\.000,00/.test(t), 'Efectivo Bs: con Bs 6.000 el vuelto es Bs 1.000,00 (' + (t.match(/Vuelto[^D]{0,30}/) || [''])[0] + ')');
  await cobrar(); v = await ultima();
  ver(v.vueltoEn === 's' && Math.abs(v.vueltoTasa - 400) < 0.01, 'guarda el vuelto en Bs con su tasa');

  console.log('2. Reportes en Bs con la tasa propia');
  const r = await p.evaluate(async () => {
    const d = await import('/js/datos.js'), DIA = 86400000, hoy0 = d.inicioDia(Date.now());
    d.cambiarNegocio({ tasaPago: {} });
    const it = { pid: 'x-rep', n: 'Prueba reporte', q: 1, p: 10, c: 4 };
    const antes = d.resumen(hoy0, hoy0 + DIA).totalAlt;
    d.vender({ items: [Object.assign({}, it)], pagos: [{ m: 'Pago Móvil', v: 10 }] });
    const conBcv = d.resumen(hoy0, hoy0 + DIA).totalAlt - antes;
    // Ahora cobra en Bs con tasa propia 500.
    d.guardarTasaExtra('propia', { valor: 500 });
    const tp = {}; d.leer().negocio.pays.filter(m => /Bs|Pago Móvil|Punto/.test(m)).forEach(m => { tp[m] = 'propia'; }); d.cambiarNegocio({ tasaPago: tp });
    const clave = d.claveTasaPropia();
    const base = d.resumen(hoy0, hoy0 + DIA).totalAlt;
    const v2 = d.vender({ items: [Object.assign({}, it)], pagos: [{ m: 'Pago Móvil', v: 10 }] });
    const conPropia = d.resumen(hoy0, hoy0 + DIA).totalAlt - base;
    d.anotarGasto({ n: 'Gasto prueba', cat: 'Otros', v: 2, m: 'Pago Móvil', pagos: [{ m: 'Pago Móvil', v: 2 }] });
    const g = d.leer().gastos.slice(-1)[0];
    return { conBcv, clave, conPropia, tb: v2.tb, venta400: d.tasaBsDe({ t: Date.now(), tasa: 400 }), gasto: d.gastoAlt(g) };
  });
  ver(Math.abs(r.conBcv - 4000) < 0.5, 'sin tasa propia: $10 = Bs 4.000 (BCV 400)');
  ver(r.clave === 'propia', 'el negocio cobra con tasa propia');
  ver(Math.abs(r.conPropia - 5000) < 0.5, 'con tasa propia: $10 = Bs 5.000 en el reporte (' + r.conPropia + ')');
  ver(r.tb === 500, 'la venta nueva guarda la tasa propia del momento');
  ver(Math.abs(r.venta400 - 500) < 0.01, 'una venta vieja de hoy (BCV 400) también sale con la propia del día');
  ver(Math.abs(r.gasto - 1000) < 0.5, 'el gasto de $2 sale Bs 1.000 con la propia');
  await p.evaluate(async () => { const d = await import('/js/datos.js'); d.cambiarNegocio({ tasaPago: {} }); });

  console.log('3. Inventario entre dos aparatos');
  const j = await p.evaluate(async () => {
    const n = await import('/js/nube.js');
    const base = n.existencias({ q: 10 });
    const a = n.juntarExistencias({ id: 'p1', n: 'Tornillo', q: 8 }, base, { id: 'p1', n: 'Tornillo', q: 7 });
    const vb = n.existencias({ q: 9, vars: [{ id: 'v0', q: 4 }, { id: 'v1', q: 5 }] });
    const c = n.juntarExistencias({ id: 'p2', q: 7, vars: [{ id: 'v0', q: 3 }, { id: 'v1', q: 4 }] }, vb, { id: 'p2', q: 6, vars: [{ id: 'v0', q: 4 }, { id: 'v1', q: 2 }] });
    const sinBase = n.juntarExistencias({ id: 'p3', q: 8 }, null, { id: 'p3', q: 7 });
    const sinInv = n.juntarExistencias({ id: 'p4', q: null }, base, { id: 'p4', q: 3 });
    return { a: a.q, n: a.n, c: c.q, cv: c.vars.map(x => x.q), sinBase: sinBase.q, sinInv: sinInv.q };
  });
  ver(j.a === 5 && j.n === 'Tornillo', '10 en la nube, aquí se vendieron 2 y en el otro 3: quedan 5');
  ver(j.c === 4 && j.cv.join() === '3,1', 'con tallas: cada variante suma lo de los dos aparatos (' + j.cv.join() + ')');
  ver(j.sinBase === 8, 'sin base conocida queda como aquí (como antes)');
  ver(j.sinInv === null, 'producto sin inventario no se toca');

  await b.close();
  console.log(problemas.length ? '\n' + problemas.length + ' problema(s)' : '\nTodo bien');
  process.exit(problemas.length ? 1 : 0);
})();
