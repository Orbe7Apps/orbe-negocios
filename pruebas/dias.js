// Prueba: “Ver días anteriores”. Desde Hoy, Caja, Más y Reportes se abre la hoja del día; se elige ayer, otro día de la tira,
// se va con las flechas y se ve lo de ese día (ventas, gastos, abonos, cierre). La cajera solo ve hoy. PC=1 para computadora.
// Uso: node pruebas/dias.js   (capturas en pruebas/capturas/dias/)
const { chromium, devices } = require('playwright');
const out = __dirname + '/capturas/dias/'; require('fs').mkdirSync(out, { recursive: true });
const PC = process.env.PC === '1';
(async () => { const b = await chromium.launch(); const problemas = [];
  const ctx = await b.newContext(PC ? { viewport: { width: 1366, height: 860 } } : Object.assign({}, devices['iPhone 13']));
  const p = await ctx.newPage(); const tag = PC ? 'pc' : 'tel';
  const mal = x => { problemas.push(tag + ': ' + x); console.log('  ✗ ' + x); };
  const bien = x => console.log('  ✓ ' + x);
  p.on('pageerror', e => mal('ERROR ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_|dolarapi|pydolar|Failed to load|net::|status of 4|status of 5/.test(m.text())) mal('consola: ' + m.text().slice(0, 160)); });
  let n = 0; const foto = async nom => p.screenshot({ path: out + tag + '-' + String(++n).padStart(2, '0') + '-' + nom + '.png' });
  await p.goto('http://localhost:8765/?demo&prueba' + (PC ? '&vista=pc' : '')); await p.waitForTimeout(2500);
  const hoja = () => p.locator('.hoja').last();
  const texto = async () => (await hoja().innerText().catch(() => ''));
  const cerrarHoja = async () => { await p.keyboard.press('Escape'); await p.waitForTimeout(600); };
  const teclado = async () => p.evaluate(() => document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName));

  // ---- Desde Hoy ----
  const vd = p.locator('button', { hasText: 'Ver días anteriores' }).first();
  if (!(await vd.count())) mal('Hoy no tiene “Ver días anteriores”'); else {
    await vd.scrollIntoViewIfNeeded(); await vd.click(); await p.waitForTimeout(900); bien('entrada en Hoy');
    if (await teclado()) mal('se abrió el teclado solo');
    const t = await texto();
    if (!/Ayer, /.test(t)) mal('no abre en ayer: ' + t.slice(0, 80)); else bien('abre en ayer');
    if (!/Días con algo anotado/.test(t)) mal('no muestra la tira de días'); else bien('muestra la tira');
    await foto('ayer-elegir');
    // Un día de la tira (hace 5 días)
    await hoja().locator('.dias-ant-d').nth(8).click(); await p.waitForTimeout(700);
    const t2 = await texto();
    if (/Días con algo anotado/.test(t2)) mal('la tira no se cierra al elegir'); else bien('elige un día y cierra la tira');
    if (!/Cada venta/.test(t2)) mal('no muestra las ventas del día');
    await foto('dia-elegido');
    await hoja().evaluate(h => { const c = h.querySelector('.hoja-cuerpo') || h; c.scrollTop = 9999; }); await p.waitForTimeout(400); await foto('dia-abajo');
    await hoja().evaluate(h => { const c = h.querySelector('.hoja-cuerpo') || h; c.scrollTop = 0; }); await p.waitForTimeout(200);
    // Flechas
    const antes = await p.locator('.dia-ver b').first().innerText();
    await hoja().locator('[aria-label="Día anterior"]').click(); await p.waitForTimeout(500);
    const desp = await p.locator('.dia-ver b').first().innerText();
    if (antes === desp) mal('la flecha no cambia el día'); else bien('flecha: ' + antes + ' → ' + desp);
    await hoja().locator('[aria-label="Día siguiente"]').click(); await p.waitForTimeout(500);
    // Hoy por chip
    await p.locator('.dia-ver').click(); await p.waitForTimeout(400);
    await hoja().locator('.chip', { hasText: 'Hoy' }).first().click(); await p.waitForTimeout(500);
    if (!/Ventas de hoy/.test(await texto())) mal('el chip Hoy no vuelve a hoy'); else bien('chip Hoy');
    if (!(await hoja().locator('[aria-label="Día siguiente"]').isDisabled())) mal('en hoy se puede ir al día siguiente');
    // Otro día con calendario
    await hoja().locator('.chip', { hasText: 'Otro día' }).first().click(); await p.waitForTimeout(400);
    await hoja().locator('.elegido').first().click(); await p.waitForTimeout(700);
    await foto('calendario');
    const futuro = await p.locator('.capa .cal-dia:not(:disabled)').count();
    if (!futuro) mal('el calendario no deja elegir días'); else bien('calendario abierto');
    await cerrarHoja(); await cerrarHoja();
  }

  // Datos: el resumen del día coincide con datos.js
  const cuadra = await p.evaluate(async () => {
    const d = await import('/js/datos.js'), DIA = 86400000, a = d.inicioDia(Date.now()) - 3 * DIA, r = d.resumen(a, a + DIA, '');
    const vs = d.leer().ventas.filter(v => v.t >= a && v.t < a + DIA && !v.anulada).reduce((s, v) => s + v.total, 0);
    return Math.abs(r.vendido - vs) < 0.01;
  });
  if (!cuadra) mal('el total del día no cuadra con las ventas'); else bien('total del día cuadra');

  // ---- Desde Caja ----
  await p.evaluate(() => window.__abrir('caja', {})); await p.waitForTimeout(900);
  if (!/Ver días anteriores/.test(await texto())) mal('Caja no muestra “Ver días anteriores”'); else {
    await hoja().locator('button', { hasText: 'Ver días anteriores' }).first().click(); await p.waitForTimeout(900);
    if (!/Ayer, /.test(await texto())) mal('desde Caja no abre el día'); else bien('entrada en Caja');
    await cerrarHoja();
  }

  // ---- Un día con gasto, abono y cierre registrados después ----
  await p.evaluate(async () => {
    const d = await import('/js/datos.js'), dia = d.inicioDia(Date.now()) - 4 * 86400000;
    d.gastoAnterior(dia, { n: 'Prueba gasto', cat: 'Otro', v: 7, m: 'Efectivo $', pagos: [{ m: 'Efectivo $', v: 7 }] }, 0);
    window.__abrir('ventasDia', { dia });
  }); await p.waitForTimeout(900);
  const t3 = await texto();
  if (!/Prueba gasto/.test(t3) || !/registrado después/.test(t3)) mal('no muestra el gasto registrado después'); else bien('gasto del día visible');
  await foto('con-gasto');
  await cerrarHoja();

  // ---- La cajera solo ve hoy ----
  await p.evaluate(async () => {
    const d = await import('/js/datos.js'), S = d.leer();
    const caj = S.perfiles.find(x => x.rol === 'cajero');
    if (caj) d.cambiarAjustes({ perfil: caj.id });
  }); await p.waitForTimeout(900);
  const cajera = await p.evaluate(async () => { const d = await import('/js/datos.js'), S = d.leer(); return (S.perfiles.find(x => x.id === S.ajustes.perfil) || {}).rol; });
  if (cajera === 'cajero') {
    await p.evaluate(() => window.__abrir('ventasDia', { dia: Date.now() - 3 * 86400000, elegir: true })); await p.waitForTimeout(900);
    const tc = await texto();
    if (!/Ventas de hoy/.test(tc) || /Cambiar/.test(tc)) mal('la cajera puede ver otros días'); else bien('cajera: solo hoy');
    await foto('cajera');
  } else console.log('  · sin perfil de cajera en la demo');

  console.log(problemas.length ? '\n' + problemas.length + ' problema(s)' : '\nTodo bien'); await b.close(); process.exit(problemas.length ? 1 : 0);
})();
