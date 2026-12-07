// Prueba: en “Últimos movimientos” (Hoy y Caja) salen también los abonos (anticipos, cuotas, reservas, fiado),
// con su fila y la pastilla “Abono”, sin cambiar lo vendido. Al tocar un anticipo se abre su orden.
// Uso: node pruebas/ultimas-ventas.js   (con python3 -m http.server 8765 abierto)
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const problemas = [], out = [], ok = (c, t) => out.push((c ? '✓ ' : '✗ ') + t);
  for (const [nombre, vista] of [['celular', { width: 390, height: 844 }], ['pc', { width: 1366, height: 900 }]]) {
    const p = await b.newPage({ viewport: vista, deviceScaleFactor: 2 }); p.on('pageerror', e => problemas.push(nombre + ' ERROR ' + e.message));
    await p.goto('http://localhost:8765/?demo&prueba'); await p.waitForTimeout(2500);
    const antes = await p.evaluate(async () => { const d = await import('/js/datos.js'), h0 = d.inicioDia(Date.now());
      const total = d.resumen(h0, Date.now() + 1, '').total, cli = d.leer().clientes[0].id, m = d.leer().negocio.pays[0];
      d.nuevaOrden({ cli, que: 'Prueba', items: [{ pid: 'libre:x', n: 'Trabajo', q: 1, p: 40, c: 10, libre: true }] }, [{ m, v: 15 }]);
      return { total, despues: d.resumen(h0, Date.now() + 1, '').total }; });
    ok(Math.abs(antes.despues - antes.total - 15) < 0.01, nombre + ': el anticipo suma 15 una sola vez (' + (antes.despues - antes.total) + ')');
    if (nombre === 'pc') { await p.evaluate(() => { location.hash = '#vender'; }); await p.waitForTimeout(1200); }
    const tarjeta = p.locator('.tarjeta', { hasText: 'Últimos movimientos' }).first();
    await tarjeta.scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
    const txt = await tarjeta.innerText();
    ok(/Anticipo/.test(txt) && /Abono/.test(txt), nombre + ': el anticipo sale en Últimos movimientos');
    await tarjeta.screenshot({ path: '/tmp/ultimas-' + nombre + '.png' });
    await tarjeta.locator('button.item', { hasText: 'Anticipo' }).first().click(); await p.waitForTimeout(900);
    ok(await p.getByText('Falta cobrar').first().isVisible().catch(() => false), nombre + ': tocarlo abre la orden');
    await p.screenshot({ path: '/tmp/ultimas-' + nombre + '-abre.png' });
    await p.close();
  }
  console.log(out.join('\n')); if (problemas.length) console.log(problemas.join('\n'));
  await b.close(); process.exit(out.some(x => x[0] === '✗') || problemas.length ? 1 : 0);
})();
