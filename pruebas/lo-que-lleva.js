// “Lo que lleva”: en el producto se eligen sus cosas con la pantalla de Pedido; el costo se calcula solo
// y al venderlo baja del inventario lo que lleva (y vuelve al anular).
// Uso: node pruebas/lo-que-lleva.js   (PC=1 para computadora). Capturas en pruebas/capturas/lo-que-lleva/.
const { chromium, devices } = require('playwright');
const PC = !!process.env.PC, dir = __dirname + '/capturas/lo-que-lleva/', out = dir + (PC ? 'pc-' : 'tel-'); require('fs').mkdirSync(dir, { recursive: true });
(async () => {
  const b = await chromium.launch(), problemas = [];
  const ctx = await b.newContext(PC ? { viewport: { width: 1366, height: 860 } } : devices['iPhone 13']); const p = await ctx.newPage();
  p.on('pageerror', e => problemas.push('ERROR: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_|dolarapi|pydolar|Failed to load|net::|status of/.test(m.text())) problemas.push('consola: ' + m.text().slice(0, 200)); });
  const foto = async n => p.screenshot({ path: out + n + '.png' });
  const esperar = async (cond, txt) => { if (!(await cond())) problemas.push('falla: ' + txt); };
  const datos = () => p.evaluate(async () => { const d = await import('/js/datos.js'); return d.leer(); });
  await p.goto('http://localhost:8765/?demo&prueba' + (PC ? '&vista=pc' : '&vista=telefono')); await p.waitForTimeout(4000);
  // Panadería con materiales (harina por kilo, huevos por unidad) y un producto nuevo para armar.
  const pid = await p.evaluate(async () => {
    const D = await import('/js/datos.js'), R = await import('/js/rubros.js');
    D.crearNegocio({ pais: 'VE', tipo: 'comida', rubro: 'panaderia', escala: 'negocio', mods: Object.fromEntries(R.MODULOS.map(m => [m.k, m.k !== 'mesas'])) }, true);
    const g = D.guardarGrupo({ n: 'Materiales' });
    D.guardarProducto({ ab: 'HA', n: 'Harina de trigo', p: 1.5, c: 0.84, q: 8.5, min: 2, u: 'kg', g });
    D.guardarProducto({ ab: 'HU', n: 'Huevos', p: 0.3, c: 0.15, q: 60, min: 30, g });
    return D.guardarProducto({ ab: 'BZ', n: 'Bizcocho', p: 6, c: 0, q: 3, min: 0 });
  });
  await p.waitForTimeout(2500);
  await p.evaluate(pid => window.__abrir('producto', { pid }), pid); await p.waitForTimeout(900);
  await p.locator('.mas-opciones').click(); await p.waitForTimeout(400);
  await esperar(async () => (await p.locator('.op-cab', { hasText: 'Lo que lleva' }).count()) === 1, 'el producto tiene la fila “Lo que lleva”');
  await p.locator('.op-cab', { hasText: 'Lo que lleva' }).click(); await p.waitForTimeout(400);
  await foto('1-fila-vacia');
  await p.locator('.op-cuerpo .chip', { hasText: '+ Agregar' }).click(); await p.waitForTimeout(1200);
  // La pantalla de Pedido para elegir.
  await esperar(async () => (await p.getByText('Lo que lleva', { exact: true }).count()) > 0 || PC, 'abre la pantalla “Lo que lleva”');
  await esperar(async () => (await p.locator('.prod', { hasText: 'Bizcocho' }).count()) === 0, 'el mismo producto no sale para elegir');
  await foto('2-elegir');
  const huevos = p.locator('.prod', { hasText: 'Huevos' }).first();
  await esperar(async () => /0,15/.test(await huevos.innerText()), 'la ficha muestra el costo (0,15)');
  for (let i = 0; i < 4; i++) { await huevos.click(); await p.waitForTimeout(200); }
  await p.locator('.prod', { hasText: 'Harina de trigo' }).first().click(); await p.waitForTimeout(800);
  await esperar(async () => (await p.locator('.hoja', { hasText: 'Te cuesta' }).count()) > 0, 'la hoja de cantidad dice lo que cuesta');
  await p.locator('.hoja .chip', { hasText: /^0,25 kg$/ }).click(); await p.waitForTimeout(300);
  await foto('3-cantidad');
  await p.locator('.hoja-pie .btn').click(); await p.waitForTimeout(800);
  await foto('4-elegido');
  await esperar(async () => /te cuesta/i.test(await p.locator('.pedido-pista').first().innerText()), 'arriba dice cuánto te cuesta');
  await p.locator('.btn', { hasText: /Listo · volver/ }).first().click(); await p.waitForTimeout(1200);
  // De vuelta en el producto, con lo elegido y el costo calculado.
  await esperar(async () => (await p.locator('.op-cab', { hasText: '2 cosas' }).count()) === 1, 'vuelve al producto con “2 cosas”');
  await esperar(async () => /0,81/.test(await p.locator('.armar-desglose').innerText()), 'te cuesta 0,81 (4 × 0,15 + 0,25 × 0,84)');
  await foto('5-producto');
  await p.locator('[data-guia=guardar]').click(); await p.waitForTimeout(900);
  let S = await datos(), bz = S.productos.find(x => x.id === pid);
  if (!bz.ll || bz.ll.length !== 2) problemas.push('no guardó lo que lleva: ' + JSON.stringify(bz.ll));
  if (Math.abs(bz.c - 0.81) > 0.001) problemas.push('costo guardado ' + bz.c + ' (esperado 0,81)');
  // Vender dos: baja lo que lleva, no el bizcocho.
  await p.evaluate(() => { location.hash = 'vender'; }); await p.waitForTimeout(1000);
  const fb = p.locator('.prod', { hasText: 'Bizcocho' }).first();
  await fb.click(); await p.waitForTimeout(250); await fb.click(); await p.waitForTimeout(400);
  await p.locator('.btn', { hasText: /^Cobrar/ }).last().click(); await p.waitForTimeout(900);
  await p.locator('.hoja-pie .btn').first().click(); await p.waitForTimeout(1200);
  S = await datos();
  const q = n => S.productos.find(x => x.n === n).q, v = S.ventas[S.ventas.length - 1], it = v.items.find(x => x.pid === pid);
  if (q('Huevos') !== 52) problemas.push('huevos después de vender 2: ' + q('Huevos') + ' (esperado 52)');
  if (Math.abs(q('Harina de trigo') - 8) > 1e-9) problemas.push('harina después de vender 2: ' + q('Harina de trigo') + ' (esperado 8)');
  if (q('Bizcocho') !== 3) problemas.push('el bizcocho no debe moverse: ' + q('Bizcocho'));
  if (!it || !it.pz || Math.abs(it.c - 0.81) > 0.001) problemas.push('la línea vendida no lleva sus cosas o su costo: ' + JSON.stringify(it));
  // Anular: lo que lleva vuelve.
  await p.evaluate(async vid => { const d = await import('/js/datos.js'); d.anularVenta(vid, 'prueba'); }, v.id); await p.waitForTimeout(500);
  S = await datos();
  if (q('Huevos') !== 60 || Math.abs(q('Harina de trigo') - 8.5) > 1e-9) problemas.push('al anular no volvió lo que lleva: huevos ' + q('Huevos') + ', harina ' + q('Harina de trigo'));
  // Inventario: sin existencia propia, dice lo que lleva.
  await p.evaluate(() => { location.hash = 'inventario'; }); await p.waitForTimeout(1000);
  await esperar(async () => (await p.getByText('Lleva 2 cosas').count()) > 0, 'Inventario dice “Lleva 2 cosas”');
  await foto('6-inventario');
  // Volver sin elegir: la ficha queda como estaba.
  await p.evaluate(pid => window.__abrir('producto', { pid }), pid); await p.waitForTimeout(900);
  await esperar(async () => (await p.locator('.mas-opciones.abierto').count()) === 1, 'con lo que lleva, Más opciones abre solo');
  await p.locator('.op-cab', { hasText: 'Lo que lleva' }).click(); await p.waitForTimeout(300);
  await p.locator('.op-cuerpo .chip', { hasText: 'Cambiar' }).click(); await p.waitForTimeout(1200);
  await p.locator('.volver-tel').first().click(); await p.waitForTimeout(1200);
  await esperar(async () => (await p.locator('.op-cab', { hasText: '2 cosas' }).count()) === 1, 'al volver sin cambiar sigue con “2 cosas”');
  console.log(problemas.length ? problemas.join('\n') : 'Todo bien');
  await b.close();
})();
