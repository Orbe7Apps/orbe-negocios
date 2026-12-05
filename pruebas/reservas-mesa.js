// Reservas de mesa: la mesa reservada en la sala, nueva reserva con anticipo, Llegó con el anticipo descontado al cobrar,
// No vino con devolución y lo generado del día. Uso: node pruebas/reservas-mesa.js (PC=1 computadora). Capturas en pruebas/capturas/reservas/.
const { chromium, devices } = require('playwright');
const PC = !!process.env.PC, out = __dirname + '/capturas/reservas/' + (PC ? 'pc-' : 'tel-'); require('fs').mkdirSync(__dirname + '/capturas/reservas', { recursive: true });
(async () => {
  const b = await chromium.launch(), problemas = [];
  const ctx = await b.newContext(PC ? { viewport: { width: 1366, height: 860 } } : devices['iPhone 13']); const p = await ctx.newPage();
  p.on('pageerror', e => problemas.push('ERROR: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_|dolarapi|pydolar|Failed to load|net::|status of/.test(m.text())) problemas.push('consola: ' + m.text().slice(0, 200)); });
  const t = async (x, o) => { await p.getByText(x, o).first().click(); await p.waitForTimeout(450); };
  const foto = async n => p.screenshot({ path: out + n + '.png' });
  const esperar = async (cond, txt) => { if (!(await cond())) problemas.push('falla: ' + txt); };
  const datos = f => p.evaluate(f);
  await p.goto('http://localhost:8765/?demo=elegir&prueba' + (PC ? '&vista=pc' : '')); await p.waitForTimeout(1300);
  await t('Empezar'); await t('Venezuela'); await t('Continuar'); await p.locator('.rubro-op', { hasText: 'Restaurante' }).first().click(); await p.waitForTimeout(300); await t('Continuar'); await t('Continuar'); await t('Continuar');
  await p.locator('button', { hasText: /Abrir mi/ }).click(); await p.waitForTimeout(1800);
  // La reserva de ejemplo es en menos de una hora: la mesa 3 ya sale reservada.
  await p.evaluate(() => { location.hash = 'mesas'; }); await p.waitForTimeout(800); await foto('1-sala');
  await esperar(async () => (await p.locator('.mesa-f.res[data-mesa="3"]').count()) === 1, 'la mesa 3 sale reservada');
  const gen0 = await datos(async () => { const d = await import('/js/datos.js'); const h = d.inicioDia(Date.now()); return d.resumen(h, h + 86400000).total; });
  // Lista de reservas.
  await p.locator('[data-guia=reservas]').first().click(); await p.waitForTimeout(700); await foto('2-reservas');
  await esperar(async () => (await p.locator('.res-f').count()) >= 1, 'la lista muestra las reservas de hoy');
  // Nueva reserva con anticipo.
  await p.locator('[data-guia=nueva-reserva]').click(); await p.waitForTimeout(700);
  await p.locator('.hoja input[type=text]').first().fill('Carla Méndez');
  await p.locator('.hoja input[type=tel]').fill('0414-555-7788');
  await p.locator('.hoja [aria-label="Más"]').click(); await p.locator('.hoja [aria-label="Más"]').click(); await p.waitForTimeout(200);
  await p.locator('.hoja .chip', { hasText: /^6$/ }).first().click(); await p.waitForTimeout(200);
  await foto('3-nueva');
  await p.locator('.hoja-pie .btn', { hasText: 'Cobrar anticipo' }).click(); await p.waitForTimeout(800);
  await p.locator('.hoja .chip.num').nth(2).click(); await p.waitForTimeout(400);
  await foto('4-anticipo');
  await p.locator('.hoja-pie .btn').first().click(); await p.waitForTimeout(900);
  const r1 = await datos(async () => { const d = await import('/js/datos.js'); const S = d.leer(); const r = S.reservasMesa.find(x => x.nom === 'Carla Méndez'); const h = d.inicioDia(Date.now()); return { r, ab: S.abonos.filter(a => a.res === (r && r.id)).reduce((a, x) => a + x.v, 0), gen: d.resumen(h, h + 86400000).total }; });
  if (!r1.r) problemas.push('no se guardó la reserva'); else { if (r1.r.pers !== 4 || r1.r.mesa !== '6') problemas.push('personas o mesa mal: ' + r1.r.pers + ' ' + r1.r.mesa); }
  if (!(Math.abs(r1.ab - 20) < 0.01)) problemas.push('anticipo guardado: ' + r1.ab);
  if (!(Math.abs(r1.gen - gen0 - 20) < 0.01)) problemas.push('el anticipo no sumó en lo generado de hoy: ' + gen0 + ' → ' + r1.gen);
  // Llegó: desde la sala, tocando la mesa reservada.
  await p.evaluate(() => { location.hash = 'hoy'; }); await p.waitForTimeout(400); await p.evaluate(() => { location.hash = 'mesas'; }); await p.waitForTimeout(700);
  if (await p.locator('.volver-tel').count()) { await p.locator('.volver-tel').first().click(); await p.waitForTimeout(500); }
  await p.locator('.mesa-f.res[data-mesa="3"]').click(); await p.waitForTimeout(700); await foto('5-reserva');
  await p.locator('[data-guia=llego]').click(); await p.waitForTimeout(800);
  const prods = p.locator('.prod:not(.agotado)[data-directo]');
  await p.locator('[data-guia=mesa-agregar]').click(); await p.waitForTimeout(600);
  for (const i of [0, 0, 0, 2, 2]) { await prods.nth(i).click(); await p.waitForTimeout(200); }
  await p.locator('.btn', { hasText: /Listo · volver/ }).first().click(); await p.waitForTimeout(600);
  await foto('6-mesa-anticipo');
  await esperar(async () => (await p.getByText('Anticipo de la reserva').count()) > 0, 'la mesa muestra el anticipo');
  await p.locator('.btn', { hasText: /^Cobrar$/ }).click(); await p.waitForTimeout(800); await foto('7-cobrar');
  await p.locator('.hoja-pie .btn').first().click(); await p.waitForTimeout(900);
  const v = await datos(async () => { const d = await import('/js/datos.js'); const S = d.leer(); const r = S.reservasMesa.find(x => x.nom === 'Familia Pérez'); return { v: S.ventas[S.ventas.length - 1], r }; });
  const antV = v.v.pagos.filter(x => x.m === 'Anticipo').reduce((a, x) => a + x.v, 0);
  if (!(Math.abs(antV - 15) < 0.01)) problemas.push('la venta no usó el anticipo de 15: ' + antV);
  if (v.r.est !== 'llego' || !(Math.abs(v.r.usado - 15) < 0.01)) problemas.push('la reserva no quedó llegó/usada: ' + v.r.est + ' ' + v.r.usado);
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  // No vino, devolviendo el anticipo: resta hoy.
  const gen1 = await datos(async () => { const d = await import('/js/datos.js'); const h = d.inicioDia(Date.now()); return d.resumen(h, h + 86400000).total; });
  await p.evaluate(() => { location.hash = 'hoy'; }); await p.waitForTimeout(400); await p.evaluate(() => { location.hash = 'mesas'; }); await p.waitForTimeout(700);
  await p.locator('[data-guia=reservas]').first().click(); await p.waitForTimeout(600);
  await p.locator('.res-f', { hasText: 'Carla' }).click(); await p.waitForTimeout(600);
  await p.locator('.hoja .chip', { hasText: 'No vino' }).click(); await p.waitForTimeout(500); await p.locator('.hoja .chip', { hasText: 'Se le devuelve' }).click(); await p.waitForTimeout(300); await foto('8-no-vino');
  await p.locator('.hoja-pie .btn').first().click(); await p.waitForTimeout(800);
  const gen2 = await datos(async () => { const d = await import('/js/datos.js'); const h = d.inicioDia(Date.now()); const S = d.leer(); return { g: d.resumen(h, h + 86400000).total, est: S.reservasMesa.find(x => x.nom === 'Carla Méndez').est }; });
  if (gen2.est !== 'novino') problemas.push('la reserva no quedó como no vino');
  if (!(Math.abs(gen1 - gen2.g - 20) < 0.01)) problemas.push('la devolución no restó de lo generado: ' + gen1 + ' → ' + gen2.g);
  await foto('9-lista-final');
  // Mesa nueva desde la sala.
  if (await p.locator('.volver-tel').count()) { await p.locator('.volver-tel').first().click(); await p.waitForTimeout(500); }
  await p.locator('[data-guia=anadir-mesa]').click(); await p.waitForTimeout(600); await foto('10-mesa-nueva');
  await esperar(async () => (await p.locator('[data-mesa="11"]').count()) === 1, 'el botón Mesa nueva añade la mesa 11');
  await b.close();
  console.log(problemas.length ? problemas.join('\n') : 'Sin problemas');
})();
