// Prueba: los abonos de órdenes, apartados y cuotas cuentan en lo vendido el día que se cobran, y al entregar solo cuenta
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
    // 7) Apartados: igual que las órdenes.
    const r5 = hoy(), ap = d.crearApartado({ items: it(90), cli, total: 90, pagos: [{ m, v: 20 }], dias: 30 });
    ok(cerca(hoy().total - r5.total, 20), 'el abono inicial del apartado cuenta hoy (+20): ' + (hoy().total - r5.total));
    d.abonarPlan(ap.id, [{ m: m2, v: 30 }]);
    ok(cerca(hoy().total - r5.total, 50), 'el abono del apartado cuenta hoy (+50)');
    d.cambiar(s => ({ abonos: s.abonos.map(a => a.plan === ap.id && a.v === 20 ? Object.assign({}, a, { t: ayer0 + 10 * 3600000 }) : a) }));
    const a2 = ayer(), r6 = hoy(); d.abonarPlan(ap.id, [{ m, v: 40 }]); d.entregarApartado(ap.id);
    ok(cerca(hoy().total - r6.total, 40), 'al entregar el apartado no cuenta doble (+40 del último abono): ' + (hoy().total - r6.total));
    ok(cerca(hoy().ganancia - r6.ganancia, 54), 'la ganancia del apartado es de la venta (+54): ' + (hoy().ganancia - r6.ganancia));
    // Apartado que pasa a cuotas: lo abonado antes cuenta su día; la venta cuenta lo que se financia; las cuotas después no.
    const r7 = hoy(), ap2 = d.crearApartado({ items: it(100), cli, total: 100, pagos: [{ m, v: 25 }], dias: 30 });
    d.apartadoACuotas(ap2.id, { n: 3, cada: 'mes', recargoPct: 0 });
    ok(cerca(hoy().total - r7.total, 25), 'apartado a cuotas: solo cuenta lo abonado (+25), lo financiado no: ' + (hoy().total - r7.total));
    const r8 = hoy(); d.abonarPlan(ap2.id, [{ m, v: 25 }]);
    ok(cerca(hoy().total - r8.total, 25), 'la cuota después de pasar a cuotas cuenta el día que se paga (+25)');
    // 8) Venta a cuotas: cuenta la inicial; cada cuota el día que se paga; la ganancia es de la venta.
    const r10 = hoy(), vc = d.vender({ items: it(200), pagos: [{ m, v: 50 }, { m: 'Cuotas', v: 150 }], cli, total: 200, sinStock: true });
    const pc = d.crearPlanCuotas(vc, { inicial: 50, financiado: 150, n: 3, cada: 'mes', recargo: 0, recargoPct: 0 });
    ok(cerca(hoy().total - r10.total, 50), 'venta a cuotas: cuenta solo la inicial (+50): ' + (hoy().total - r10.total));
    ok(cerca(hoy().ganancia - r10.ganancia, 120), 'la ganancia es la de la venta completa (+120)');
    ok(!hoy().porPago.Cuotas || cerca(hoy().porPago.Cuotas, r10.porPago.Cuotas || 0), '“Cuotas” no sale como forma de pago');
    const r11 = hoy(); d.abonarPlan(pc.id, [{ m: m2, v: 50 }]);
    ok(cerca(hoy().total - r11.total, 50), 'el pago de una cuota cuenta hoy (+50)');
    d.cambiar(s => ({ abonos: s.abonos.map(a => a.plan === pc.id ? Object.assign({}, a, { t: ayer0 + 11 * 3600000 }) : a) }));
    ok(cerca(hoy().total - r11.total, 0), 'si la cuota se pagó ayer, cuenta ayer y no hoy');
    // Liberar: devolver o saldo a favor dejan el día igual.
    const r9 = hoy(), ap3 = d.crearApartado({ items: it(50), cli, total: 50, pagos: [{ m, v: 15 }], dias: 30 }); d.liberarApartado(ap3.id, 'devolver');
    const ap4 = d.crearApartado({ items: it(50), cli, total: 50, pagos: [{ m, v: 12 }], dias: 30 }); d.liberarApartado(ap4.id, 'saldo');
    ok(cerca(hoy().total, r9.total), 'liberar devolviendo o con saldo a favor deja el día igual: ' + (hoy().total - r9.total));
    const ap5 = d.crearApartado({ items: it(50), cli, total: 50, pagos: [{ m, v: 8 }], dias: 30 }); d.liberarApartado(ap5.id, 'retener');
    ok(cerca(hoy().total - r9.total, 8), 'liberar quedándose con lo abonado: sigue contando (+8)');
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
    if (!/abonos \(órdenes/.test(t2)) problemas.push('la hoja del día no dice cuánto fue de abonos'); else console.log('  ✓ la hoja del día dice “Incluye … de abonos (órdenes, apartados y cuotas)”');
  } else problemas.push('no encontré el botón de ventas del día');
  console.log(problemas.length ? '\n' + problemas.length + ' problema(s):\n' + problemas.join('\n') : '\nTodo bien');
  await b.close(); process.exit(problemas.length ? 1 : 0);
})();
