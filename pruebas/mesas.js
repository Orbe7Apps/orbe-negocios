// Mesas y comandas: sala, mesa, agregar, nota, a cocina, pantalla Cocina, cobrar con propina, dividir cuenta.
// Uso: node pruebas/mesas.js   (PC=1 para computadora). Capturas en pruebas/capturas/mesas/.
const { chromium, devices } = require('playwright');
const PC = !!process.env.PC, out = __dirname + '/capturas/mesas/' + (PC ? 'pc-' : 'tel-'); require('fs').mkdirSync(__dirname + '/capturas/mesas', { recursive: true });
(async () => {
  const b = await chromium.launch(), problemas = [];
  const ctx = await b.newContext(PC ? { viewport: { width: 1366, height: 860 } } : devices['iPhone 13']); const p = await ctx.newPage();
  p.on('pageerror', e => problemas.push('ERROR: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_|dolarapi|pydolar|Failed to load|net::|status of/.test(m.text())) problemas.push('consola: ' + m.text().slice(0, 200)); });
  const t = async (x, o) => { await p.getByText(x, o).first().click(); await p.waitForTimeout(450); };
  const foto = async n => p.screenshot({ path: out + n + '.png' });
  const esperar = async (cond, txt) => { if (!(await cond())) problemas.push('falla: ' + txt); };
  await p.goto('http://localhost:8765/?demo=elegir&prueba' + (PC ? '&vista=pc' : '')); await p.waitForTimeout(1300);
  await t('Empezar'); await t('Venezuela'); await t('Continuar'); await p.locator('.rubro-op', { hasText: 'Restaurante' }).first().click(); await p.waitForTimeout(300); await t('Continuar'); await t('Continuar'); await t('Continuar');
  await p.locator('button', { hasText: /Abrir mi/ }).click(); await p.waitForTimeout(1800);
  if (!PC) await esperar(async () => (await p.locator('nav.nav-tel [data-nav=mesas]').count()) > 0, 'Mesas en la barra de abajo');
  await p.evaluate(() => { location.hash = 'mesas'; }); await p.waitForTimeout(800); await foto('1-sala');
  await p.locator('[data-mesa="4"]').click(); await p.waitForTimeout(700);
  await esperar(async () => (await p.locator('.prod').count()) > 0, 'al abrir una mesa libre sale Agregar con productos');
  await foto('2-agregar');
  const prods = p.locator('.prod:not(.agotado)[data-directo]');
  await prods.nth(0).click(); await p.waitForTimeout(250); await prods.nth(0).click(); await p.waitForTimeout(250); await prods.nth(2).click(); await p.waitForTimeout(400);
  await p.locator('.btn', { hasText: /Listo · volver/ }).first().click(); await p.waitForTimeout(600);
  await foto('3-mesa');
  await esperar(async () => (await p.getByText('Nuevo').count()) > 0, 'la mesa muestra lo nuevo');
  await p.locator('.mesa-linea').first().click(); await p.waitForTimeout(600);
  await t('Sin cebolla'); await foto('4-nota'); await p.locator('.hoja-pie .btn').first().click(); await p.waitForTimeout(600);
  await p.locator('.btn', { hasText: /A cocina/ }).click(); await p.waitForTimeout(600);
  await esperar(async () => (await p.getByText('Ya en cocina').count()) > 0, 'después de A cocina sale Ya en cocina');
  await foto('5-enviado');
  await p.locator('.volver-tel').first().click(); await p.waitForTimeout(500);
  await p.evaluate(() => { location.hash = 'cocina'; }); await p.waitForTimeout(800); await foto('6-cocina');
  await esperar(async () => (await p.locator('.k-com').count()) === 1, 'la comanda llega a Cocina');
  const nota = await p.locator('.k-com').first().innerText(); if (!/Sin cebolla/.test(nota)) problemas.push('la comanda no lleva la nota');
  await p.locator('.k-listo').first().click(); await p.waitForTimeout(500);
  await p.evaluate(() => { location.hash = 'mesas'; }); await p.waitForTimeout(800);
  await foto('7-sala-listo');
  await esperar(async () => (await p.locator('.mesa-f.listo').count()) === 1, 'la mesa se pone verde con plato listo');
  // Propina encendida desde Ajustes (datos).
  await p.evaluate(async () => { const d = await import('/js/datos.js'); d.cambiarNegocio({ mesas: Object.assign({}, d.leer().negocio.mesas || {}, { propina: true, pct: 10 }) }); });
  await p.locator('[data-mesa="4"]').click(); await p.waitForTimeout(700);
  await p.locator('.btn', { hasText: /^Cobrar$/ }).click(); await p.waitForTimeout(700);
  await foto('8-cobrar-propina');
  await esperar(async () => (await p.locator('.hoja', { hasText: 'Propina' }).count()) > 0, 'Cobrar ofrece propina');
  await p.locator('.hoja-pie .btn').first().click(); await p.waitForTimeout(900); await foto('9-recibo');
  const v = await p.evaluate(async () => { const d = await import('/js/datos.js'); const S = d.leer(); return { v: S.ventas[S.ventas.length - 1], cuentas: S.cuentas.length }; });
  if (!(v.v.prop > 0)) problemas.push('la venta no guardó la propina');
  if (Math.abs(v.v.pagos.reduce((a, x) => a + x.v, 0) - v.v.total - v.v.prop - (v.v.igtf || 0)) > 0.02) problemas.push('pagos no suman venta + propina');
  if (v.cuentas !== 0) problemas.push('la mesa no se liberó al cobrar');
  if (v.v.mesa !== 'Mesa 4') problemas.push('la venta no dice la mesa');
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  // Dividir: por lo que comió.
  await p.locator('[data-mesa="2"]').click(); await p.waitForTimeout(700);
  await prods.nth(0).click(); await p.waitForTimeout(250); await prods.nth(1).click(); await p.waitForTimeout(250);
  await p.locator('.btn', { hasText: /Listo · volver/ }).first().click(); await p.waitForTimeout(600);
  await p.locator('.btn', { hasText: /^Cobrar$/ }).click(); await p.waitForTimeout(700);
  await t('Dividir cuenta'); await p.waitForTimeout(400); await foto('10-dividir');
  await p.locator('.hoja [aria-label="Uno más"]').first().click(); await p.waitForTimeout(300);
  await p.locator('.hoja-pie .btn').first().click(); await p.waitForTimeout(700);
  await p.locator('.hoja-pie .btn').first().click(); await p.waitForTimeout(900);
  const r2 = await p.evaluate(async () => { const d = await import('/js/datos.js'); const S = d.leer(); return { n: S.ventas[S.ventas.length - 1].items.length, quedan: S.cuentas.length ? Object.keys(S.cuentas[0].cart.q).length : 0 }; });
  if (r2.n !== 1 || r2.quedan !== 1) problemas.push('dividir por platos: ' + JSON.stringify(r2));
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  // Partes iguales con lo que queda (la mesa sigue abierta con lo que falta).
  if (await p.locator('[data-mesa="2"]').count()) { await p.locator('[data-mesa="2"]').click(); await p.waitForTimeout(700); }
  await p.locator('.btn', { hasText: /^Cobrar$/ }).click(); await p.waitForTimeout(700);
  await t('Dividir cuenta'); await t('Partes iguales'); await t('3', { exact: true }); await foto('11-iguales');
  await p.locator('.hoja-pie .btn').first().click(); await p.waitForTimeout(700); await foto('12-cobrar-partes');
  await p.locator('.hoja-pie .btn').first().click(); await p.waitForTimeout(900);
  const r3 = await p.evaluate(async () => { const d = await import('/js/datos.js'); const S = d.leer(); return { pagos: S.ventas[S.ventas.length - 1].pagos.length, cuentas: S.cuentas.length }; });
  if (r3.cuentas !== 0) problemas.push('partes iguales: la mesa no se liberó ' + JSON.stringify(r3));
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  // Para llevar.
  await t('Para llevar'); await p.locator('.hoja-pie .btn').first().click(); await p.waitForTimeout(700);
  await prods.nth(0).click(); await p.waitForTimeout(250); await p.locator('.btn', { hasText: /Listo · volver/ }).first().click(); await p.waitForTimeout(600); await foto('13-llevar');
  await p.locator('.volver-tel').first().click(); await p.waitForTimeout(500); await foto('14-sala-llevar');
  // Ajustes › Mesas.
  await p.evaluate(() => { location.hash = 'mas'; }); await p.waitForTimeout(700);
  await p.locator('[data-tema=mesas]').first().click().catch(e => problemas.push('no está Ajustes › Mesas')); await p.waitForTimeout(700); await foto('15-ajustes');
  const txt = await p.locator('body').innerText(); if (/undefined|NaN|\[object Object\]/.test(txt)) problemas.push('texto raro: ' + (txt.match(/.{0,30}(undefined|NaN|\[object Object\]).{0,30}/) || [''])[0]);
  console.log(problemas.length ? problemas.join('\n') : 'Sin problemas');
  await b.close();
})();
