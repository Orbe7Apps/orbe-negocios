// Prueba: los abonos y anticipos de órdenes cuentan en lo vendido el día que se cobran, y al entregar solo cuenta
// lo que faltaba (sin contar doble). Cancelar con saldo a favor o devolver deja el día en cero.
// Uso: node pruebas/abonos-orden.js   (con python3 -m http.server 8765 abierto)
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); const problemas = [];
  p.on('pageerror', e => problemas.push('ERROR ' + e.message));
  await p.goto('http://localhost:8765/?demo&prueba'); await p.waitForTimeout(2500);
  const res = await p.evaluate(async () => {
    const d = await import('/js/datos.js'), DIA = 86400000, hoy0 = d.inicioDia(Date.now()), ayer0 = hoy0 - DIA;
    const S = () => d.leer(), m = S().negocio.pays[0], m2 = S().negocio.pays[1] || m, cli = S().clientes[0].id;
    const hoy = () => d.resumen(hoy0, hoy0 + DIA, ''), ayer = () => d.resumen(ayer0, hoy0, '');
    const it = p => [{ pid: 'libre:x' + p, n: 'Trabajo ' + p, q: 1, p, c: p * 0.4, libre: true }];
    const out = [], ok = (c, t) => out.push((c ? '✓ ' : '✗ ') + t), cerca = (a, b) => Math.abs(a - b) < 0.01;
    const r0 = hoy(), a0 = ayer();
    // 1) Anticipo y abono hoy: suben lo vendido de hoy.
    const o = d.nuevaOrden({ cli, items: it(100) }, [{ m, v: 30 }]);
    ok(cerca(hoy().total - r0.total, 30), 'el anticipo cuenta hoy (+30): ' + (hoy().total - r0.total));
    d.anticipoOrden(o.id, [{ m: m2, v: 20 }]);
    ok(cerca(hoy().total - r0.total, 50), 'el abono cuenta hoy (+50): ' + (hoy().total - r0.total));
    ok(cerca(hoy().abonosOrden - r0.abonosOrden, 50), 'abonosOrden +50');
    // 2) Entregar: solo cuenta lo que faltaba (50), la ganancia es de la venta completa.
    const v = d.vender({ items: it(100), pagos: [{ m: 'Anticipo', v: 50 }, { m, v: 50 }], cli, total: 100, orden: o.id, sinStock: true });
    d.entregarOrden(o.id, v.id);
    ok(cerca(hoy().total - r0.total, 100), 'al entregar no cuenta doble (+100 en total): ' + (hoy().total - r0.total));
    ok(cerca(hoy().ganancia - r0.ganancia, 60), 'la ganancia es la de la venta (+60): ' + (hoy().ganancia - r0.ganancia));
    ok(cerca((hoy().porPago.Anticipo || 0), (r0.porPago.Anticipo || 0)), '“Anticipo” no sale como forma de pago');
    ok(hoy().n === r0.n + 1, 'cuenta 1 venta más');
    ok(!!S().ventas.find(x => x.id === v.id).orden, 'la venta guarda la orden');
    // 3) Abono de ayer: cuenta ayer; hoy solo lo que faltaba.
    const r1 = hoy(), o2 = d.nuevaOrden({ cli, items: it(80) }, [{ m, v: 35 }]);
    d.cambiar(s => ({ abonos: s.abonos.map(a => a.ord === o2.id ? Object.assign({}, a, { t: ayer0 + 15 * 3600000 }) : a) }));
    ok(cerca(ayer().total - a0.total, 35), 'el abono de ayer cuenta ayer (+35): ' + (ayer().total - a0.total));
    const v2 = d.vender({ items: it(80), pagos: [{ m: 'Anticipo', v: 35 }, { m, v: 45 }], cli, total: 80, orden: o2.id, sinStock: true });
    d.entregarOrden(o2.id, v2.id);
    ok(cerca(hoy().total - r1.total, 45), 'hoy solo cuenta lo que faltaba (+45): ' + (hoy().total - r1.total));
    // 4) Anular la venta de entrega: el abono sigue contando, la venta no.
    const r2 = hoy(); d.anularVenta(v2.id, 'prueba');
    ok(cerca(r2.total - hoy().total, 45), 'anular la entrega solo quita lo que faltaba (−45): ' + (r2.total - hoy().total));
    // 5) Cancelar con saldo a favor y devolver: el día queda igual.
    const r3 = hoy(), o3 = d.nuevaOrden({ cli, items: it(60) }, [{ m, v: 25 }]); d.cancelarOrden(o3.id, '', 'saldo');
    ok(cerca(hoy().total, r3.total), 'cancelar con saldo a favor deja el día igual: ' + (hoy().total - r3.total));
    const o4 = d.nuevaOrden({ cli, items: it(60) }, [{ m, v: 15 }]); d.cancelarOrden(o4.id, '', 'devolver');
    ok(cerca(hoy().total, r3.total), 'cancelar y devolver deja el día igual: ' + (hoy().total - r3.total));
    // 6) Cancelar con saldo a favor un anticipo de ayer: ayer sigue con él, hoy se resta.
    const a1 = ayer(), r4 = hoy(), o5 = d.nuevaOrden({ cli, items: it(60) }, [{ m, v: 10 }]);
    d.cambiar(s => ({ abonos: s.abonos.map(a => a.ord === o5.id ? Object.assign({}, a, { t: ayer0 + 16 * 3600000 }) : a) }));
    d.cancelarOrden(o5.id, '', 'saldo');
    ok(cerca(ayer().total - a1.total, 10) && cerca(hoy().total - r4.total, -10), 'saldo a favor: ayer +10, hoy −10');
    return out;
  });
  res.forEach(x => console.log('  ' + x)); res.filter(x => x[0] === '✗').forEach(x => problemas.push(x));
  // La hoja del día y el cierre se abren sin errores y dicen cuánto fue de abonos a órdenes.
  await p.evaluate(async () => { const d = await import('/js/datos.js'); const cli = d.leer().clientes[0].id; d.nuevaOrden({ cli, items: [{ pid: 'libre:z', n: 'Z', q: 1, p: 40, c: 0, libre: true }] }, [{ m: d.leer().negocio.pays[0], v: 12 }]); });
  const btn = p.locator('button', { hasText: /Ver (todas las ventas|días anteriores)/ }).first();
  if (await btn.count()) { await btn.scrollIntoViewIfNeeded(); await btn.click(); await p.waitForTimeout(900);
    const t = await p.locator('.hoja').last().innerText().catch(() => '');
    if (/Ayer, /.test(t)) { await p.locator('.chip', { hasText: 'Hoy' }).first().click(); await p.waitForTimeout(500); }
    const t2 = await p.locator('.hoja').last().innerText().catch(() => '');
    if (!/abonos a órdenes/.test(t2)) problemas.push('la hoja del día no dice “abonos a órdenes”'); else console.log('  ✓ la hoja del día dice “Incluye … de abonos a órdenes”');
  } else problemas.push('no encontré el botón de ventas del día');
  console.log(problemas.length ? '\n' + problemas.length + ' problema(s):\n' + problemas.join('\n') : '\nTodo bien');
  await b.close(); process.exit(problemas.length ? 1 : 0);
})();
