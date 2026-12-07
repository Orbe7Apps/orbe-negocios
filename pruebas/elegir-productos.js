// Elegir productos en órdenes y cotizaciones con la cuadrícula de Vender (sin lupa).
// Uso: node pruebas/elegir-productos.js   (PC=1 para computadora). Capturas en pruebas/capturas/elegir/.
const { chromium, devices } = require('playwright');
const PC = !!process.env.PC, dir = __dirname + '/capturas/elegir/', out = dir + (PC ? 'pc-' : 'tel-'); require('fs').mkdirSync(dir, { recursive: true });
(async () => {
  const b = await chromium.launch(), problemas = [];
  const ctx = await b.newContext(PC ? { viewport: { width: 1366, height: 860 } } : devices['iPhone 13']); const p = await ctx.newPage();
  p.on('pageerror', e => problemas.push('ERROR: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_|dolarapi|pydolar|Failed to load|net::|status of/.test(m.text())) problemas.push('consola: ' + m.text().slice(0, 200)); });
  const w = ms => p.waitForTimeout(ms), foto = n => p.screenshot({ path: out + n + '.png' });
  const esperar = async (cond, txt) => { if (!(await cond())) problemas.push('falla: ' + txt); };
  const ordenes = () => p.evaluate(async () => (await import('/js/datos.js')).leer().ordenes);
  await p.goto('http://localhost:8765/?demo&prueba' + (PC ? '&vista=pc' : '')); await w(2500);
  // ---- Orden nueva
  await p.evaluate(() => { location.hash = 'ordenes'; }); await w(800);
  const antes = (await ordenes()).length;
  await p.getByText(/^\+? ?Orden$/).first().click(); await w(800);
  await p.locator('input[aria-label="Cliente"]').fill('Carmen'); await w(300); await p.locator('.hoja .lista .item').first().click(); await w(300);
  await p.locator('.hoja input[placeholder^="Ej.: Laptop"]').fill('Remodelación de baño');
  await esperar(async () => (await p.locator('.hoja [aria-label="Agregar trabajo o producto"]').count()) === 0, 'ya no está la lupa');
  await p.locator('.hoja button', { hasText: 'Mano de obra' }).click(); await w(300);
  await p.locator('.orden-p').first().fill('15'); await p.locator('.orden-p').first().blur(); await w(200);
  await foto('1-orden');
  await p.locator('[data-guia="elegir-productos"]').click(); await w(900);
  await esperar(async () => (await p.locator('.prod').count()) > 0, 'Elegir productos abre la cuadrícula');
  await esperar(async () => (await p.getByText('Nueva orden').count()) > 0, 'la cuadrícula dice Nueva orden');
  const prods = p.locator('.prod:not(.agotado)[data-directo]');
  await prods.nth(0).click(); await w(250); await prods.nth(1).click(); await w(250); await prods.nth(1).click(); await w(700);
  await foto('2-elegir');
  if (PC) await p.locator('.ticket .btn', { hasText: 'Listo · volver a la orden' }).click(); else await p.locator('.carro-cobrar').click();
  await w(1000);
  await esperar(async () => (await p.locator('.hoja').count()) === 1, 'Listo vuelve a la orden');
  await esperar(async () => (await p.locator('.hoja input[placeholder^="Ej.: Laptop"]').inputValue()) === 'Remodelación de baño', 'la orden conserva lo escrito');
  await esperar(async () => (await p.locator('.hoja .lista.lineas .item').count()) === 2, 'dos productos en la orden');
  await esperar(async () => (await p.locator('.hoja .orden-item').count()) === 1, 'el trabajo escrito sigue');
  await p.locator('.hoja .lista.lineas .item').nth(1).locator('[aria-label^="Agregar uno"]').click(); await w(300);
  await p.locator('.hoja .lista.lineas .item').nth(0).scrollIntoViewIfNeeded(); await foto('3-orden-con-productos');
  // volver a elegir: mantiene lo que había y la flecha no cambia nada
  await p.locator('[data-guia="elegir-productos"]').click(); await w(900);
  await esperar(async () => (await p.locator('.prod.on').count()) === 2, 'al volver a elegir salen marcados');
  await p.locator('.volver-tel').first().click(); await w(900);
  await esperar(async () => (await p.locator('.hoja .lista.lineas .item').count()) === 2, 'la flecha vuelve sin cambios');
  await p.locator('.hoja-pie .btn').first().click(); await w(1000);
  const os = await ordenes(); const o = os[os.length - 1];
  await esperar(async () => os.length === antes + 1, 'se guardó la orden');
  if (o) { const t = o.items.reduce((a, it) => a + it.q * it.p, 0); console.log('orden', o.items.map(it => it.q + '× ' + it.n + ' ' + it.p).join(' | '), 'total', t);
    await esperar(async () => o.items.length === 3 && o.items.some(it => it.libre && it.n === 'Mano de obra' && it.p === 15) && o.items.some(it => it.q === 3), 'items de la orden correctos'); }
  // ---- Editar la orden: abre la cuadrícula con lo que tenía
  if (o) { await p.evaluate(id => window.__abrir('nuevaOrden', { oid: id }), o.id); await w(900);
    await p.locator('[data-guia="elegir-productos"]').click(); await w(900);
    await esperar(async () => (await p.locator('.prod.on').count()) === 2, 'editar: salen marcados');
    await prods.nth(2).click(); await w(300);
    if (PC) await p.locator('.ticket .btn').first().click(); else await p.locator('.carro-cobrar').click(); await w(900);
    await esperar(async () => (await p.locator('.hoja .lista.lineas .item').count()) === 3, 'editar: suma el tercero');
    await p.locator('.hoja-pie .btn').first().click(); await w(900);
    const o2 = (await ordenes()).find(x => x.id === o.id); await esperar(async () => o2 && o2.items.length === 4, 'editar guarda 4 líneas'); }
  // ---- Cotización
  await p.evaluate(() => { location.hash = 'cotizaciones'; }); await w(900);
  const nCot = await p.evaluate(async () => ((await import('/js/datos.js')).leer().cotizaciones || []).length);
  await p.locator('[data-guia="nueva-cot"]').first().click(); await w(900);
  await esperar(async () => (await p.getByText('Nueva cotización').count()) > 0, 'cotización abre la cuadrícula');
  await esperar(async () => (await p.locator('[data-tour="cobrar"]').count()) === 0, 'sin Cobrar en cotización');
  await prods.nth(0).click(); await w(250); await prods.nth(3).click(); await w(600);
  await foto('4-cotizacion');
  if (PC) await p.locator('.ticket .btn', { hasText: 'Siguiente' }).click(); else await p.locator('.carro-cobrar').click(); await w(900);
  await esperar(async () => (await p.locator('.hoja').getByText('Guardar cotización').count()) === 1, 'Siguiente abre la hoja de cliente');
  await foto('5-cliente');
  await p.locator('.hoja input[placeholder="Nombre del cliente"]').fill('Pedro Pérez'); await w(200);
  await p.locator('.hoja-pie .btn').first().click(); await w(1200);
  const nCot2 = await p.evaluate(async () => ((await import('/js/datos.js')).leer().cotizaciones || []).length);
  await esperar(async () => nCot2 === nCot + 1, 'se guardó la cotización');
  await esperar(async () => (await p.locator('.prod').count()) === 0, 'al guardar se cierra la cuadrícula');
  await foto('6-guardada');
  // La venta normal no quedó tocada
  await p.evaluate(() => { location.hash = 'vender'; }); await w(800);
  await esperar(async () => (await p.locator('.prod.on').count()) === 0, 'Vender sigue vacío');
  console.log(problemas.length ? problemas.join('\n') : 'Todo bien (' + (PC ? 'pc' : 'tel') + ')');
  await b.close();
})();
