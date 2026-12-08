// Cotizaciones y productos elaborados (7 dic 2026):
// “Cambiar productos” en una cotización que espera respuesta, lo armado a la medida en el recibo y en el PDF,
// foto del diseño en los encargos y aviso cuando la ganancia baja de la meta.
// Uso: node pruebas/elaborados.js   (PC=1 para computadora). Capturas en pruebas/capturas/elaborados/.
const { chromium, devices } = require('playwright');
const PC = !!process.env.PC, dir = __dirname + '/capturas/elaborados/', out = dir + (PC ? 'pc-' : 'tel-'); require('fs').mkdirSync(dir, { recursive: true });
(async () => {
  const b = await chromium.launch(), problemas = [];
  const ctx = await b.newContext(PC ? { viewport: { width: 1366, height: 860 } } : devices['iPhone 13']); const p = await ctx.newPage();
  p.on('pageerror', e => problemas.push('ERROR: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_|dolarapi|pydolar|Failed to load|net::|status of/.test(m.text())) problemas.push('consola: ' + m.text().slice(0, 200)); });
  const w = ms => p.waitForTimeout(ms), foto = n => p.screenshot({ path: out + n + '.png' });
  const esperar = async (cond, txt) => { if (!(await cond())) problemas.push('falla: ' + txt); };
  const leer = () => p.evaluate(async () => (await import('/js/datos.js')).leer());
  await p.goto('http://localhost:8765/?demo&prueba' + (PC ? '&vista=pc' : '&vista=telefono')); await w(4000);
  // Panadería con todo encendido: materiales, un producto elaborado, bases y extras para armar a la medida.
  await p.evaluate(async () => {
    const D = await import('/js/datos.js'), R = await import('/js/rubros.js');
    D.crearNegocio({ pais: 'VE', tipo: 'comida', rubro: 'panaderia', escala: 'negocio', mods: Object.fromEntries(R.MODULOS.map(m => [m.k, m.k !== 'mesas'])) }, true);
    const g = D.guardarGrupo({ n: 'Materiales' });
    D.guardarProducto({ ab: 'HA', n: 'Harina de trigo', p: 1.5, c: 0.84, q: 8.5, min: 2, u: 'kg', g });
    D.guardarProducto({ ab: 'HU', n: 'Huevos', p: 0.3, c: 0.15, q: 60, min: 30, g });
    D.guardarProducto({ ab: 'BC', n: 'Base de chocolate 1 kg', p: 12, c: 6, q: 6, min: 1, pz: 1 });
    D.guardarProducto({ ab: 'BV', n: 'Base de vainilla 1 kg', p: 11, c: 5.5, q: 6, min: 1, pz: 1 });
    D.guardarProducto({ ab: 'RF', n: 'Relleno de fresa', p: 3, c: 1, q: null, ex: 1 });
    D.guardarProducto({ ab: 'TP', n: 'Torta personalizada', p: 0, c: 0, q: null, per: 1 });
  });
  await w(2500);
  // Un dibujo de torta como foto del diseño.
  const PNG = Buffer.from(await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 480; c.height = 360; const x = c.getContext('2d');
    x.fillStyle = '#fdf2f6'; x.fillRect(0, 0, 480, 360); x.fillStyle = '#7a4a2b'; x.fillRect(120, 200, 240, 110); x.fillStyle = '#f3a6c0'; x.fillRect(160, 120, 160, 80); x.fillRect(120, 190, 240, 14);
    x.fillStyle = '#fff'; x.font = 'bold 26px sans-serif'; x.fillText('Feliz 7', 190, 265); x.fillStyle = '#f0a020'; [200, 240, 280].forEach(v => x.fillRect(v, 90, 8, 30));
    return c.toDataURL('image/png').split(',')[1]; }), 'base64');
  const ids = await p.evaluate(async () => { const S = (await import('/js/datos.js')).leer(); const id = n => S.productos.find(x => x.n === n).id; return { ha: id('Harina de trigo'), hu: id('Huevos'), tp: id('Torta personalizada') }; });

  // ---- 1. Aviso de la meta en un producto elaborado
  const pid = await p.evaluate(async ({ ha, hu }) => { const D = await import('/js/datos.js'); return D.guardarProducto({ ab: 'BZ', n: 'Bizcocho', p: 1, c: 0.72, q: null, ll: [{ k: ha, q: 0.5 }, { k: hu, q: 2 }] }); }, ids);
  await p.evaluate(id => window.__abrir('producto', { pid: id }), pid); await w(1000);
  await esperar(async () => (await p.locator('[data-guia=aviso-meta]').count()) === 1, 'el elaborado que gana poco muestra el aviso');
  const txtAviso = await p.locator('[data-guia=aviso-meta]').innerText().catch(() => '');
  console.log('aviso:', txtAviso.replace(/\s+/g, ' '));
  await esperar(async () => /meta del 30 %/.test(txtAviso), 'el aviso dice la meta del 30 %');
  await p.locator('[data-guia=aviso-meta]').scrollIntoViewIfNeeded(); await foto('1-aviso-meta');
  await p.locator('[data-guia=aviso-meta] .chip').click(); await w(500);
  await esperar(async () => (await p.locator('[data-guia=aviso-meta]').count()) === 0, 'con “Usar” el aviso se va');
  const precioNuevo = await p.locator('[data-guia=precio] input').first().inputValue();
  console.log('precio para la meta:', precioNuevo);
  await esperar(async () => parseFloat(precioNuevo.replace(',', '.')) >= 1.02, 'el precio sugerido llega a la meta');
  await foto('2-aviso-resuelto');
  await p.locator('[data-guia=guardar]').click(); await w(900);
  // Si sube la harina, el elaborado entra en “ganan menos de tu meta” (usa lo que cuestan hoy sus cosas).
  const flojo = await p.evaluate(async ({ ha }) => { const D = await import('/js/datos.js'); const h = D.leer().productos.find(x => x.id === ha); D.guardarProducto(Object.assign({}, h, { c: 1.6 })); await new Promise(r => setTimeout(r, 300)); return D.bajoMeta().map(x => x.n); }, ids);
  console.log('bajo la meta:', flojo.join(', '));
  await esperar(async () => flojo.includes('Bizcocho'), 'al subir la harina el bizcocho queda bajo la meta');
  await p.evaluate(() => window.__cerrarHojas && window.__cerrarHojas());

  // ---- 2. Armar a la medida: aviso, encargo con foto del diseño
  await p.evaluate(async () => { location.hash = 'vender'; }); await w(900);
  await p.evaluate(id => window.__abrir('armar', { pid: id, onAgregar: () => {} }), ids.tp); await w(900);
  await p.locator('.armar-pieza [aria-label^="Agregar una Base de chocolate"]').click(); await w(200);
  await p.locator('.armar-pieza [aria-label^="Agregar una Base de chocolate"]').click(); await w(200);
  await p.locator('.hoja-pie .btn').click(); await w(500);
  await p.locator('.armar-extra', { hasText: 'Relleno de fresa' }).click(); await w(200);
  await p.locator('.hoja-pie .btn').last().click(); await w(600);
  // precio final bajo: sale el aviso
  await p.locator('input[aria-label="Precio final"]').fill('14'); await w(300);
  await esperar(async () => (await p.locator('[data-guia=aviso-meta]').count()) === 1, 'armar: precio bajo muestra el aviso');
  await p.locator('[data-guia=aviso-meta]').scrollIntoViewIfNeeded(); await foto('3-armar-aviso');
  await p.locator('[data-guia=aviso-meta] .chip').click(); await w(300);
  await esperar(async () => (await p.locator('[data-guia=aviso-meta]').count()) === 0, 'armar: con “Usar” se va el aviso');
  await p.locator('.hoja textarea').fill('Letrero “Feliz 7, Sofía”'); await w(100);
  await p.locator('.segmento button', { hasText: 'Es un encargo' }).click(); await w(500);
  await esperar(async () => (await p.locator('[data-guia=foto-diseno]').count()) === 1, 'encargo pide la foto del diseño');
  await p.locator('[data-guia=foto-diseno] input[type=file]').setInputFiles({ name: 'diseno.png', mimeType: 'image/png', buffer: PNG }); await w(900);
  await esperar(async () => (await p.locator('[data-guia=foto-diseno] img').count()) === 1, 'se ve la foto elegida');
  await p.locator('[data-guia=foto-diseno]').scrollIntoViewIfNeeded(); await foto('4-armar-foto');
  await p.locator('.hoja-pie .btn').last().click(); await w(1000);
  // Hoja de la orden nueva con la foto
  await esperar(async () => (await p.locator('.hoja [data-guia=foto-diseno] img').count()) === 1, 'la orden nueva trae la foto');
  await p.locator('input[aria-label="Cliente"]').fill('Sofía Ruiz'); await w(300);
  await p.locator('.hoja-pie .btn').first().click(); await w(1200);
  const S1 = await leer(); const o = S1.ordenes[S1.ordenes.length - 1];
  await esperar(async () => o && /^data:image\//.test(o.foto || ''), 'la orden guarda la foto');
  await esperar(async () => (await p.locator('.orden-foto img').count()) === 1, 'la orden muestra la foto');
  await p.locator('.orden-foto').scrollIntoViewIfNeeded(); await foto('5-orden-foto');
  // PDF con la foto y lo armado
  const pdf = await p.evaluate(async oid => { const d = await import('/js/datos.js'), { pais, dinero } = await import('/js/paises.js'); const S = d.leer(), P = pais(S.negocio.pais), D = dinero(P, S.tasa.valor);
    const o = S.ordenes.find(x => x.id === oid); const { pdfOrden } = await import('/js/ordenpdf.js');
    try { const bl = await pdfOrden(o, { S, P, D }); const u = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); } catch (e) { return 'error ' + e.message; } }, o && o.id);
  if (/^error/.test(pdf)) problemas.push('pdf: ' + pdf); else require('fs').writeFileSync(out + 'orden.pdf', Buffer.from(pdf, 'base64'));

  // ---- 3. Lo armado en el recibo (venta “ahora mismo”)
  const venta = await p.evaluate(async () => {
    const D = await import('/js/datos.js'); const S = D.leer(); const b = S.productos.find(x => x.n === 'Base de vainilla 1 kg');
    const it = { pid: 'libre:t1', n: 'Torta personalizada · 1 piso', q: 1, p: 20, c: 5.5, libre: true, per: S.productos.find(x => x.n === 'Torta personalizada').id, pz: [{ pid: b.id, n: b.n, q: 1 }], det: '1× Base de vainilla 1 kg. Relleno de fresa. Letrero “Ana”' };
    return D.vender({ items: [it], pagos: [{ m: 'Efectivo $', v: 20 }], total: 20 });
  });
  await p.evaluate(v => window.__abrir('recibo', { venta: v, nueva: true }), venta); await w(900);
  await esperar(async () => (await p.locator('.recibo-tarj').getByText('1× Base de vainilla 1 kg', { exact: false }).count()) === 1, 'el recibo muestra lo armado');
  await foto('6-recibo');
  const ticket = await p.evaluate(async v => { const d = await import('/js/datos.js'), { pais, dinero } = await import('/js/paises.js'), I = await import('/js/impresora.js'), H = await import('/js/pantallas/hojas.js');
    const S = d.leer(), P = pais(S.negocio.pais), D = dinero(P, S.tasa.valor); return JSON.stringify(I.lineasRecibo(v, { S, P, D })) + H.textoRecibo(v, S, D, P); }, venta).catch(e => 'x ' + e.message);
  await esperar(async () => (ticket.match(/Base de vainilla/g) || []).length >= 2, 'ticket y WhatsApp llevan lo armado');

  // ---- 4. Cambiar productos de una cotización
  await p.evaluate(() => window.__cerrarHojas && window.__cerrarHojas());
  const cid = await p.evaluate(async () => {
    const D = await import('/js/datos.js'), C = await import('/js/carrito.js'); const S = D.leer(); const h = S.productos.find(x => x.n === 'Huevos');
    const cart = C.nuevoCarrito(); cart.q[h.id] = 12; cart.meta[h.id] = { pm: 0.25 };
    return D.nuevaCotizacion({ items: [{ pid: h.id, n: h.n, q: 12, p: 0.25, c: h.c, k: h.id }], cart, cliN: 'Luis', dias: 7 }).id;
  });
  await p.evaluate(() => { location.hash = 'cotizaciones'; }); await w(800);
  await p.evaluate(id => window.__abrir('cotizacion', { cid: id }), cid); await w(900);
  await esperar(async () => (await p.locator('[data-guia=cambiar-cot]').count()) === 1, 'la cotización pendiente tiene “Cambiar productos”');
  await foto('7-cotizacion');
  await p.locator('[data-guia=cambiar-cot]').click(); await w(1100);
  await esperar(async () => (await p.locator('.prod.on').count()) === 1, 'cambiar: sale marcado lo que tenía');
  await foto('8-cambiar');
  const otro = await p.locator('.prod:not(.on)[data-directo]').first(); console.log('agrega:', (await otro.innerText()).split('\n')[0]); await otro.click(); await w(500);
  if (PC) await p.locator('.ticket .btn', { hasText: 'Listo · volver a la cotización' }).click(); else await p.locator('.carro-cobrar').click();
  await w(1100);
  await esperar(async () => (await p.locator('[data-guia=cambiar-cot]').count()) === 1, 'Listo vuelve a la cotización');
  const ct = (await leer()).cotizaciones.find(x => x.id === cid);
  console.log('cotización:', ct.items.map(it => it.q + '× ' + it.n + ' ' + it.p).join(' | '));
  await esperar(async () => ct.items.length === 2 && ct.items.some(it => it.n === 'Huevos' && it.p === 0.25 && it.q === 12), 'guarda lo nuevo y respeta el precio que tenía');
  await esperar(async () => (await p.locator('.prod').count()) === 0, 'la cuadrícula se cerró');
  await foto('9-cotizacion-cambiada');
  console.log(problemas.length ? problemas.join('\n') : 'Todo bien (' + (PC ? 'pc' : 'tel') + ')');
  await b.close();
})();
