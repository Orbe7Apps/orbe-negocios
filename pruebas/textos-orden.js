// Textos de “Nueva orden”: neutrales en todos los rubros; los de taller (qué se recibe, estado en que llega) solo en Taller.
// Uso: node pruebas/textos-orden.js   Capturas en pruebas/capturas/textos-orden/.
const { chromium, devices } = require('playwright');
const dir = __dirname + '/capturas/textos-orden/'; require('fs').mkdirSync(dir, { recursive: true });
(async () => {
  const b = await chromium.launch(), problemas = [];
  for (const [tipo, rubro] of [['citas', 'servicio'], ['tienda', 'ferreteria'], ['citas', 'taller']]) {
    const ctx = await b.newContext(Object.assign({}, devices['iPhone 13'], { deviceScaleFactor: 2 })); const p = await ctx.newPage();
    p.on('pageerror', e => problemas.push(rubro + ' ERROR: ' + e.message));
    const w = ms => p.waitForTimeout(ms);
    await p.goto('http://localhost:8765/?demo&prueba&vista=telefono'); await w(3500);
    await p.evaluate(async ([tipo, rubro]) => { const D = await import('/js/datos.js'), R = await import('/js/rubros.js');
      D.crearNegocio({ pais: 'VE', tipo, rubro, escala: 'negocio', mods: Object.fromEntries(R.MODULOS.map(m => [m.k, m.k !== 'mesas'])) }, true); }, [tipo, rubro]);
    await w(2000);
    await p.evaluate(() => window.__abrir('nuevaOrden', { tipo: 'trabajo' })); await w(1200);
    const txt = await p.locator('.hoja').innerText();
    const taller = rubro === 'taller';
    for (const t of ['Qué se recibe', 'estado en que llega', 'Diagnóstico']) if (txt.includes(t) !== taller) problemas.push(rubro + ': “' + t + '” ' + (taller ? 'falta' : 'sobra'));
    if (!taller && !txt.includes('Qué hay que hacer')) problemas.push(rubro + ': falta “Qué hay que hacer”');
    await p.screenshot({ path: dir + rubro + '.png' });
    await p.locator('.hoja textarea').first().scrollIntoViewIfNeeded(); await w(300);
    await p.locator('.hoja .chips').first().scrollIntoViewIfNeeded(); await w(400);
    await p.screenshot({ path: dir + rubro + '-2.png' });
    await ctx.close();
  }
  await b.close();
  console.log(problemas.length ? problemas.join('\n') : 'Sin problemas');
})();
