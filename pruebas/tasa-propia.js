// Prueba de la tasa propia: Pago Móvil, Punto y Efectivo Bs cobran con una tasa propia (500) y entonces
// TODOS los Bs de la app salen solo con esa tasa (Vender, Cobrar, recibo); la BCV queda solo como dato.
// Uso: node pruebas/tasa-propia.js   (PC=1 para computadora; capturas en pruebas/capturas/tasa-propia/)
const { chromium, devices } = require('playwright');
const out = __dirname + '/capturas/tasa-propia/'; require('fs').mkdirSync(out, { recursive: true });
const PC = process.env.PC === '1';
(async () => { const b = await chromium.launch(); const problemas = [];
  const ctx = await b.newContext(PC ? { viewport: { width: 1366, height: 860 } } : Object.assign({}, devices['iPhone 13']));
  const p = await ctx.newPage(); const tag = PC ? 'pc' : 'tel';
  const mal = x => { problemas.push(tag + ': ' + x); console.log('  ✗ ' + x); };
  p.on('pageerror', e => mal('ERROR ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_|dolarapi|pydolar|Failed to load|net::|status of 4|status of 5/.test(m.text())) mal('consola: ' + m.text().slice(0, 160)); });
  let n = 0; const foto = async nom => p.screenshot({ path: out + tag + '-' + String(++n).padStart(2, '0') + '-' + nom + '.png' });
  await p.goto('http://localhost:8765/?demo&prueba' + (PC ? '&vista=pc' : '')); await p.waitForTimeout(2500);
  const bcv = await p.evaluate(() => window.__S ? window.__S().tasa.valor : null);
  await p.evaluate(() => window.__abrir('tasa', {})); await p.waitForTimeout(900);
  const hoja = p.locator('.hoja').first();
  if (await hoja.getByText('¿Qué Bs ves debajo de tus precios?').count()) mal('sigue la pregunta de “Las dos / Solo…”');
  for (const m of ['Pago Móvil', 'Punto de venta', 'Efectivo Bs']) {
    const otra = hoja.locator('button[aria-label="Otra para ' + m + '"]'); if (!(await otra.count())) continue;
    await otra.click(); await p.waitForTimeout(300);
    const forma = hoja.locator('.tasa-forma', { hasText: m }).first();
    await forma.locator('.tasa-otra button', { hasText: 'Propia' }).first().click(); await p.waitForTimeout(300);
  }
  const campo = hoja.locator('input[aria-label="Tasa Propia"]').first();
  if (!(await campo.count())) { mal('no sale el campo de la tasa propia'); await foto('sin-campo'); await b.close(); process.exit(1); }
  await campo.fill('500'); await p.waitForTimeout(300);
  const txtT = await hoja.innerText();
  if (!/Tus precios en bolívares/i.test(txtT) || !/\$10 = Bs 5\.000,00/.test(txtT)) mal('la hoja Tasas no explica “Tus precios en bolívares” con $10 = Bs 5.000,00');
  if (/Las dos|Solo BCV/.test(txtT)) mal('siguen las opciones Las dos / Solo BCV');
  await foto('hoja-tasas');
  await p.locator('.hoja-pie button', { hasText: 'Guardar' }).click(); await p.waitForTimeout(1200);
  // Vender: un producto y su total en Bs solo con 500.
  await p.evaluate(() => { location.hash = 'vender'; }); await p.waitForTimeout(900);
  await p.locator('.prod:not(.agotado)').first().click(); await p.waitForTimeout(600);
  if (await p.locator('.hoja').count()) { const inp = p.locator('.hoja input[inputmode=decimal], .hoja input.num').first(); if (await inp.count()) { await inp.fill('1'); await p.locator('.hoja button', { hasText: 'Agregar' }).first().click(); } else await p.locator('.hoja .hoja-cuerpo button').first().click(); await p.waitForTimeout(500); }
  const total = await p.evaluate(() => { const v = window.__carrito ? window.__carrito() : null; return v; });
  const txtV = await p.locator('.principal, main, #app').first().innerText();
  await foto('vender');
  const bsDe = (v, t) => 'Bs ' + new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v * t);
  const montos = (txtV.match(/\$\s?[\d.]+,\d{2}/g) || []).map(x => +x.replace(/[^\d,]/g, '').replace(',', '.'));
  const t0 = montos.length ? montos[montos.length - 1] : 0;
  if (t0 && !txtV.includes(bsDe(t0, 500))) mal('Vender no muestra ' + bsDe(t0, 500) + ' (total $' + t0 + ' a 500)');
  if (t0 && bcv && txtV.includes(bsDe(t0, bcv))) mal('Vender sigue mostrando el monto a BCV ' + bsDe(t0, bcv));
  if (/con tasa propia ·|BCV\b.*Bs [\d.]+,\d{2} BCV/.test(txtV)) mal('Vender muestra dos montos en Bs');
  // Cobrar.
  await p.locator('.btn', { hasText: /^Cobrar/ }).first().click(); await p.waitForTimeout(900);
  const txtC = await p.locator('.hoja').first().innerText().catch(() => '');
  await foto('cobrar');
  // La tasa va como la primera forma de pago: “Tus precios” con Bs 500,00.
  const primera = await p.locator('.hoja [data-guia="formas"] .chips .chip').first().innerText().catch(() => '');
  if (!/Tus precios/.test(primera) || !/Bs 500,00/.test(primera)) mal('Cobrar no trae “Tus precios · Bs 500,00” como primera opción (' + primera.replace(/\n/g, ' ') + ')');
  if (/BCV/.test(txtC)) mal('Cobrar muestra la BCV con tasa propia (no debe: el dueño la quitó el 1 dic)');
  if (t0 && bcv && txtC.includes(bsDe(t0, bcv))) mal('Cobrar muestra el total a BCV');
  if (/undefined|NaN/.test(txtC)) mal('texto raro al cobrar');
  await p.keyboard.press('Escape'); await p.waitForTimeout(600);
  // Hoy: la píldora de la tasa dice primero la propia.
  await p.evaluate(() => { location.hash = 'hoy'; }); await p.waitForTimeout(900);
  const ht = await p.locator('.hero-tasa').first().innerText().catch(() => '');
  await foto('hoy');
  if (!/^Tus precios\s+Bs 500,00/.test(ht.trim())) mal('Hoy: la tasa no dice primero la propia (' + ht + ')');
  // Ayuda de la tasa.
  await p.evaluate(() => window.__abrir('tasa', {})); await p.waitForTimeout(800);
  await p.locator('.hoja .boton-ayuda').first().click(); await p.waitForTimeout(700);
  const txtA = await p.locator('.hoja-ayuda').innerText().catch(() => '');
  await foto('ayuda-tasa');
  if (!/propia/.test(txtA)) mal('la ayuda de Tasas no habla de la tasa propia');
  console.log(problemas.length ? problemas.length + ' problemas' : 'Sin problemas');
  await b.close(); process.exit(problemas.length ? 1 : 0);
})();
