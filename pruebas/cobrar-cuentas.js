// Auditoría de Cobrar en pantalla: total en Bs con la tasa del día, vuelto en $ y en Bs, efectivo en Bs, IGTF 3 %
// y que lo guardado (total, pagos, lo recibido) sea lo que se vio. Celular.
// Uso: node pruebas/cobrar-cuentas.js   (con python3 -m http.server 8765 abierto)
const { chromium, devices } = require('playwright');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext(devices['iPhone 13']); const p = await ctx.newPage(); const problemas = [];
  const mal = x => { problemas.push(x); console.log('  ✗ ' + x); }, bien = x => console.log('  ✓ ' + x), ver = (c, x) => c ? bien(x) : mal(x);
  p.on('pageerror', e => mal('ERROR ' + e.message));
  await p.goto('http://localhost:8765/?demo&prueba'); await p.waitForTimeout(2500);
  const prep = async (igtf) => p.evaluate(async igtf => {
    const d = await import('/js/datos.js');
    d.guardarTasa({ valor: 400, fuente: 'oficial' });
    d.cambiarNegocio({ igtf: !!igtf, taxOn: false, tasaPago: {} });
  }, igtf);
  const abrir = async () => { await p.evaluate(() => window.__abrir('cobrar', { items: [{ pid: 'pz-prueba', n: 'Pieza de prueba', q: 1, p: 12.5, c: 6 }], tt: { sub: 12.5, imp: 0, total: 12.5, txt: '', desglose: [] } })); await p.waitForTimeout(900); };
  const hoja = () => p.locator('.hoja').first(), texto = async () => (await hoja().innerText()).replace(/\s+/g, ' ');
  const forma = async m => { await hoja().locator('[data-guia="formas"] .chip', { hasText: m }).first().click(); await p.waitForTimeout(400); };
  const ultima = () => p.evaluate(async () => { const d = await import('/js/datos.js'); const v = d.leer().ventas.slice(-1)[0]; return { total: v.total, pagos: v.pagos, recibido: v.recibido, igtf: v.igtf || 0, tasa: v.tasa, vueltoEn: v.vueltoEn }; });
  const cobrar = async () => { await hoja().locator('.hoja-pie .btn').first().click(); await p.waitForTimeout(1100); await p.keyboard.press('Escape'); await p.waitForTimeout(500); };

  // 1. $12,50 a 400 → Bs 5.000,00. Efectivo $ con $20 → vuelto $7,50 (o Bs 3.000,00).
  await prep(false); await abrir();
  let t = await texto();
  ver(/\$12,50/.test(t) && /Bs 5\.000,00/.test(t), 'Cobrar muestra $12,50 = Bs 5.000,00');
  await forma('Efectivo $');
  const ops = (await hoja().locator('.campo', { hasText: '¿Con cuánto te paga?' }).locator('.chip').allInnerTexts()).map(x => x.trim());
  ver(ops.includes('$20,00'), 'ofrece pagar con un billete de $20 (' + ops.join(' / ') + ')');
  await hoja().locator('.chip', { hasText: /^\$15/ }).first().click(); await p.waitForTimeout(400);
  t = await texto();
  ver(/Vuelto \$2,50/.test(t), 'con $15 el vuelto es $2,50');
  const vbs = hoja().locator('.chip', { hasText: 'Vuelto en Bs' });
  if (await vbs.count()) { await vbs.click(); await p.waitForTimeout(1800); t = await texto(); ver(/Bs 1\.000,00/.test(t), 'el vuelto en Bs es Bs 1.000,00'); }
  await cobrar();
  let v = await ultima();
  ver(v.total === 12.5 && v.pagos.length === 1 && v.pagos[0].m === 'Efectivo $' && v.pagos[0].v === 12.5, 'se guarda la venta de $12,50 en Efectivo $ (' + JSON.stringify(v.pagos) + ')');
  ver(v.recibido === 15 && v.tasa === 400 && v.vueltoEn === 's', 'guarda lo recibido ($15), la tasa (400) y que el vuelto fue en Bs ' + JSON.stringify(v));

  // 2. Efectivo Bs: paga Bs 6.000 → vuelto Bs 1.000,00.
  await abrir(); await forma('Efectivo Bs');
  t = await texto();
  ver(/Bs 5\.000,00/.test(t), 'en Efectivo Bs el exacto es Bs 5.000,00');
  const b6 = hoja().locator('.chip', { hasText: /^Bs 6\.000/ });
  if (await b6.count()) { await b6.first().click(); await p.waitForTimeout(1800); t = await texto(); ver(/Vuelto Bs 1\.000,00/.test(t), 'con Bs 6.000 el vuelto es Bs 1.000,00'); }
  else console.log('  · en Bs no ofrece billetes mayores (el billete más grande es Bs 500): ' + (t.match(/Exacto.{0,40}/) || [''])[0]);
  await cobrar(); v = await ultima();
  ver(v.pagos[0].m === 'Efectivo Bs' && Math.abs(v.pagos[0].v - 12.5) < 0.001, 'se guarda $12,50 en Efectivo Bs');

  // 3. IGTF 3 % en divisas: $12,50 → $12,88; en Pago Móvil no hay IGTF.
  await prep(true); await abrir(); await forma('Efectivo $');
  t = await texto();
  ver(/\$12,88/.test(t) && /IGTF/.test(t), 'con IGTF, en efectivo $ cobra $12,88');
  await cobrar(); v = await ultima();
  ver(v.total === 12.5 && Math.abs(v.igtf - 0.38) < 0.001 && Math.abs(v.pagos[0].v - 12.88) < 0.001, 'guarda venta 12,50 + IGTF 0,38 = pagado 12,88');
  await abrir(); await forma('Pago Móvil'); t = await texto();
  ver(!/IGTF/.test(t) && /Bs 5\.000,00/.test(t), 'en Pago Móvil no hay IGTF');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await prep(false);

  // 4. Caja: lo de hoy por forma cuadra con las ventas de hoy.
  const cuadra = await p.evaluate(async () => {
    const d = await import('/js/datos.js'), h0 = d.inicioDia(Date.now()), r = d.resumen(h0, h0 + 86400000);
    const pagos = {}; d.ventasEntre(h0, h0 + 86400000).forEach(v => v.pagos.forEach(x => { pagos[x.m] = (pagos[x.m] || 0) + x.v; }));
    return Object.keys(pagos).filter(m => !['Anticipo', 'Cuotas'].includes(m)).every(m => Math.abs((r.porPago[m] || 0) - pagos[m]) < 0.01);
  });
  ver(cuadra, 'lo cobrado por forma de pago en el resumen cuadra con las ventas');
  console.log(problemas.length ? problemas.length + ' problema(s)' : 'Sin problemas');
  await b.close(); process.exit(problemas.length ? 1 : 0);
})();
