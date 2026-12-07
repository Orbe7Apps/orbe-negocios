// Auditoría de cuentas: escenarios reales de negocio sobre los datos (sin tocar la nube).
// Ferretería con tasa BCV, fiado y abonos, devoluciones, anulaciones, cuotas (atrasadas), apartados, órdenes con anticipo,
// cotizaciones, gastos que se repiten, caja y turnos, cierre Z, IVA, tallas×colores, personalizados, permisos, PIN e integridad.
// Revisa que los números cuadren: totales, caja, deuda, inventario, lo generado por día y la conversión a Bs.
// Uso: node pruebas/negocio.js   (con python3 -m http.server 8765 abierto)
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); const errores = [];
  p.on('pageerror', e => errores.push('ERROR ' + e.message));
  await p.goto('http://localhost:8765/?demo&prueba'); await p.waitForTimeout(2500);
  const res = await p.evaluate(async () => {
    const d = await import('/js/datos.js'), V = await import('/js/pantallas/vender.js'), PM = await import('/js/permisos.js'), PA = await import('/js/paises.js');
    const out = [], ok = (c, t) => out.push((c ? '✓ ' : '✗ ') + t), cerca = (a, b, e = 0.011) => Math.abs(a - b) < e;
    const S = () => d.leer(), DIA = 86400000, hoy0 = d.inicioDia(Date.now()), fin = hoy0 + DIA;
    const prod = id => S().productos.find(x => x.id === id);
    const r0 = () => d.resumen(hoy0, fin);
    // Tasa BCV del día.
    d.guardarTasa({ valor: 400, fuente: 'oficial' });
    ok(d.tasaDe() === 400, 'la tasa BCV queda en 400');
    // Producto de prueba con inventario.
    const pid = d.guardarProducto({ n: 'Martillo de prueba', p: 12.5, c: 7, q: 20, min: 3, cod: '' }) || S().productos.slice(-1)[0].id;
    const P0 = prod(pid); ok(P0 && P0.q === 20, 'producto creado con 20 en existencia');
    const it = q => ({ pid, n: P0.n, q, p: 12.5, c: 7 });

    // 1. Venta de contado mixta: Pago Móvil + efectivo $.
    const a0 = r0(), caja0 = d.cajaEntre(hoy0, fin).esperado;
    const v1 = d.vender({ items: [it(3)], pagos: [{ m: 'Pago Móvil', v: 20 }, { m: 'Efectivo $', v: 17.5 }] });
    const a1 = r0(), caja1 = d.cajaEntre(hoy0, fin).esperado;
    ok(cerca(v1.total, 37.5), 'venta 3 × 12,50 = 37,50');
    ok(prod(pid).q === 17, 'baja el inventario a 17');
    ok(cerca(a1.total - a0.total, 37.5) && a1.n === a0.n + 1, 'lo vendido hoy sube 37,50 y una venta');
    ok(cerca(a1.ganancia - a0.ganancia, 37.5 - 21), 'la ganancia sube 16,50 (37,50 − 3 × 7)');
    ok(cerca((caja1['Pago Móvil'] || 0) - (caja0['Pago Móvil'] || 0), 20) && cerca((caja1['Efectivo $'] || 0) - (caja0['Efectivo $'] || 0), 17.5), 'la caja espera 20 en Pago Móvil y 17,50 en efectivo');
    ok(cerca(a1.totalAlt - a0.totalAlt, 37.5 * 400, 0.5), 'en Bs: 37,50 × 400 = 15.000');

    // 2. Fiado completo, abono parcial, devolución de una parte y anulación.
    const cli = d.nuevoCliente({ n: 'Cliente Prueba Fiado', tel: '04145551234' }) || S().clientes.slice(-1)[0];
    const cid = cli.id || S().clientes.slice(-1)[0].id;
    const v2 = d.vender({ items: [it(2)], pagos: [{ m: 'Fiado', v: 25 }], cli: cid, fiado: true });
    ok(cerca(d.deudaDe(cid), 25), 'el fiado deja la deuda en 25');
    const cajaF = d.cajaEntre(hoy0, fin).esperado;
    ok(!('Fiado' in cajaF), 'el fiado no entra a la caja');
    d.abonar(cid, [{ m: 'Efectivo $', v: 10 }]);
    ok(cerca(d.deudaDe(cid), 15), 'abona 10: debe 15');
    const a2 = r0();
    ok(cerca(a2.total, r0().total), 'el abono de fiado no se cuenta dos veces como venta');
    const dv = d.devolver(v2.id, { [pid]: 1 }, [], 'no le sirvió');
    ok(dv && cerca(d.deudaDe(cid), 2.5), 'devuelve 1 martillo de lo fiado: debe 2,50');
    ok(prod(pid).q === 16, 'lo devuelto vuelve al inventario (16)');
    const v3 = d.vender({ items: [it(1)], pagos: [{ m: 'Fiado', v: 12.5 }], cli: cid, fiado: true });
    ok(cerca(d.deudaDe(cid), 15) && prod(pid).q === 15, 'otro fiado de 12,50: debe 15, quedan 15');
    d.anularVenta(v3.id, 'error');
    ok(cerca(d.deudaDe(cid), 2.5) && prod(pid).q === 16, 'anular esa venta quita la deuda y devuelve el inventario');
    d.abonar(cid, [{ m: 'Pago Móvil', v: 5 }]);
    const deu = d.deudores().find(x => x.id === cid);
    ok(deu && cerca(deu.deuda, 0) && cerca(deu.saldo, 2.5), 'si abona de más queda saldo a favor de 2,50');

    // 3. Venta a cuotas con inicial; cuotas atrasadas; pagos de cuotas cuentan el día que se cobran.
    const a3 = r0();
    const v4 = d.vender({ items: [it(8)], pagos: [{ m: 'Efectivo $', v: 20 }, { m: 'Cuotas', v: 80 }], cli: cid });
    const plan = d.crearPlanCuotas(v4, { inicial: 20, financiado: 80, n: 4, cada: 'quin' });
    ok(plan.cuotas.length === 4 && cerca(plan.cuotas.reduce((a, c) => a + c.v, 0), 80), '4 cuotas que suman 80');
    const a4 = r0();
    ok(cerca(a4.total - a3.total, 20), 'hoy solo cuenta la inicial (20)');
    ok(cerca(a4.vendido - a3.vendido, 100), 'pero lo vendido (para la ganancia) es la venta entera (100)');
    ok(cerca(d.deudaDe(cid), -2.5), 'las cuotas no se mezclan con el fiado');
    const dentro40 = Date.now() + 40 * DIA, c40 = d.cuentaPlan(S().planes.find(x => x.id === plan.id), dentro40);
    ok(c40.cuotas.filter(c => c.estado === 'atrasada').length === 2 && cerca(c40.atrasado, 40), 'a los 40 días: 2 cuotas atrasadas (40)');
    d.abonarPlan(plan.id, [{ m: 'Pago Móvil', v: 30 }]);
    const c30 = d.cuentaPlan(S().planes.find(x => x.id === plan.id), dentro40);
    ok(cerca(c30.pagado, 50) && cerca(c30.falta, 50), 'abona 30: pagado 50, falta 50');
    ok(c30.cuotas[0].estado === 'pagada' && c30.cuotas[1].estado === 'atrasada' && cerca(c30.cuotas[1].queda, 10), 'la 1.ª pagada, la 2.ª con 10 por pagar');
    ok(cerca(r0().total - a4.total, 30), 'el pago de la cuota cuenta hoy (30)');
    d.abonarPlan(plan.id, [{ m: 'Efectivo $', v: 50 }]);
    ok(S().planes.find(x => x.id === plan.id).estado === 'pagado', 'al pagar todo el plan queda “pagado”');

    // 4. Apartado: separa inventario, abono inicial, liberar con devolución.
    const q0 = prod(pid).q;
    const ap = d.crearApartado({ items: [it(2)], cli: cid, total: 25, pagos: [{ m: 'Efectivo $', v: 5 }], dias: 30 });
    ok(prod(pid).q === q0 - 2, 'apartar separa 2 del inventario');
    ok(cerca(d.cuentaPlan(S().planes.find(x => x.id === ap.id)).falta, 20), 'apartado: falta 20');
    const a5 = r0();
    d.liberarApartado(ap.id, 'devolver');
    ok(prod(pid).q === q0, 'liberar devuelve el inventario');
    ok(cerca(r0().total - a5.total, -5), 'devolver lo abonado resta 5 hoy');
    // Apartado que se paga y se entrega: no cuenta dos veces.
    const ap2 = d.crearApartado({ items: [it(1)], cli: cid, total: 12.5, pagos: [{ m: 'Efectivo $', v: 2.5 }], dias: 15 });
    d.abonarPlan(ap2.id, [{ m: 'Efectivo $', v: 10 }]);
    const a6 = r0(), qAntes = prod(pid).q;
    const ve = d.entregarApartado(ap2.id);
    const a7 = r0();
    ok(ve && cerca(a7.total, a6.total), 'entregar el apartado pagado no suma otra vez lo generado');
    ok(prod(pid).q === qAntes, 'entregar no vuelve a bajar el inventario');

    // 5. Orden de trabajo con anticipo y entrega con “Anticipo”.
    const a8 = r0();
    const o = d.nuevaOrden({ cli: cid, items: [{ pid: 'libre:rep', n: 'Reparación', q: 1, p: 60, c: 0 }], det: 'prueba' }, [{ m: 'Pago Móvil', v: 20 }]);
    ok(cerca(d.anticipoDe(o.id), 20), 'la orden guarda el anticipo de 20');
    ok(cerca(r0().total - a8.total, 20), 'el anticipo cuenta hoy');
    const vo = d.vender({ items: o.items, pagos: [{ m: 'Anticipo', v: 20 }, { m: 'Efectivo $', v: 40 }], cli: cid, total: 60, orden: o.id });
    d.entregarOrden(o.id, vo.id);
    ok(cerca(r0().total - a8.total, 60), 'al entregar, lo generado suma 60 en total (no 80)');
    const cajaO = d.cajaEntre(hoy0, fin).esperado;
    ok(!('Anticipo' in cajaO), 'el anticipo no entra dos veces a la caja');
    // Cancelar con saldo a favor.
    const o2 = d.nuevaOrden({ cli: cid, items: [{ pid: 'libre:otra', n: 'Otra', q: 1, p: 30, c: 0 }] }, [{ m: 'Efectivo $', v: 10 }]);
    const a9 = r0(); const saldo0 = d.deudores().find(x => x.id === cid).saldo;
    d.cancelarOrden(o2.id, 'no vino', 'saldo');
    ok(cerca(r0().total - a9.total, -10), 'cancelar con saldo a favor resta 10 de lo generado');
    ok(cerca(d.deudores().find(x => x.id === cid).saldo - saldo0, 10), 'y el cliente queda con 10 más a favor');

    // 6. Cotización: vence a los días pedidos.
    const cot = d.nuevaCotizacion({ items: [it(1)], cliN: 'Juan', dias: 7 });
    ok(!d.cotVencida(cot) && d.cotVencida(cot, Date.now() + 8 * DIA), 'la cotización vence a los 7 días');

    // 7. Gastos: por pagar, pagar y el que se repite cada mes.
    const m0 = S().gastos.length;
    d.anotarGasto({ n: 'Alquiler prueba', cat: 'Alquiler', v: 300, m: 'Pago Móvil', pagos: null, pagado: false, vence: hoy0 + 12 * 3600000, rep: 'mes' });
    const g = S().gastos.slice(-1)[0];
    ok(d.porPagar().some(x => x.id === g.id), 'el alquiler queda por pagar');
    const cajaG0 = d.cajaEntre(hoy0, fin).esperado['Pago Móvil'] || 0;
    d.pagarGasto(g.id);
    ok(cerca((d.cajaEntre(hoy0, fin).esperado['Pago Móvil'] || 0) - cajaG0, -300), 'pagarlo saca 300 de Pago Móvil');
    const sig = S().gastos.filter(x => x.n === 'Alquiler prueba' && !x.pagado);
    ok(sig.length === 1 && new Date(sig[0].vence).getMonth() === (new Date(hoy0).getMonth() + 1) % 12, 'se anota el del mes que viene, una sola vez');
    d.pagarGasto(g.id);
    ok(S().gastos.filter(x => x.n === 'Alquiler prueba').length === 2, 'pagarlo otra vez no duplica el siguiente');

    // 8. Caja: fondo, retiro, cierre de turno con faltante y cierre del día (Z).
    d.movCaja('fondo', [{ m: 'Efectivo $', v: 50 }]);
    d.movCaja('retiro', [{ m: 'Efectivo $', v: 30 }], 'banco');
    const espera = () => new Promise(r => setTimeout(r, 15)); await espera();
    const esp = d.cajaEntre(d.turnoActual().desde, Date.now() + 1, d.turnoActual().base).esperado;
    const contado = Object.assign({}, esp, { 'Efectivo $': (esp['Efectivo $'] || 0) - 2 });
    const tu = d.cerrarTurno(contado, { 'Efectivo $': 50 }, esp);
    ok(cerca(tu.dif['Efectivo $'], -2), 'el turno anota un faltante de 2');
    await espera(); const nuevo = d.turnoActual();
    ok(cerca(nuevo.base['Efectivo $'], 50), 'el turno siguiente empieza con los 50 que se dejaron');
    const esp2 = d.cajaEntre(nuevo.desde, Date.now() + 1, nuevo.base).esperado;
    ok(cerca(esp2['Efectivo $'], 50), 'y la caja espera exactamente esos 50: ' + JSON.stringify(esp2) + ' desde ' + nuevo.desde + ' ahora ' + Date.now());
    const z = d.cerrarDia({ 'Efectivo $': 50 }, r0());
    ok(z && z.dia === d.diaClave(Date.now()) && d.cierreDeHoy(), 'cierre Z de hoy guardado');

    // 9. IVA 16 %: aparte e incluido, con un producto exento.
    const n0 = { taxOn: true, taxIncl: false, taxGen: 16 }, Pv = PA.pais('VE');
    const ti = V.totales([{ q: 2, p: 10 }, { q: 1, p: 5, imp: 0 }], n0, Pv);
    ok(cerca(ti.imp, 3.2) && cerca(ti.total, 28.2), 'IVA aparte: 20 + 5 exento → IVA 3,20, total 28,20');
    const tj = V.totales([{ q: 1, p: 11.6 }], Object.assign({}, n0, { taxIncl: true }), Pv);
    ok(cerca(tj.imp, 1.6) && cerca(tj.total, 11.6), 'IVA incluido: 11,60 lleva 1,60 de IVA');
    // La ganancia no debe contar el IVA (es del fisco).
    const a10 = r0();
    const vI = d.vender({ items: [it(2)], pagos: [{ m: 'Efectivo $', v: 29 }], total: 29 });
    vI.imp = 4; d.cambiar(s => ({ ventas: s.ventas.map(x => x.id === vI.id ? Object.assign({}, x, { imp: 4 }) : x) }));
    const a11 = r0();
    ok(cerca(a11.ganancia - a10.ganancia, 25 - 14), 'con IVA aparte, la ganancia es 25 − 14 = 11 (sin los 4 de IVA): ' + (a11.ganancia - a10.ganancia).toFixed(2));

    // 10. Tallas × colores: baja la existencia de la variante.
    const pidV = d.guardarProducto({ n: 'Franela prueba', p: 8, c: 4, q: 10, vars: [{ id: 'v1', n: 'M · Negro', q: 6 }, { id: 'v2', n: 'L · Blanco', q: 4 }] }) || S().productos.slice(-1)[0].id;
    d.vender({ items: [{ pid: pidV, vid: 'v2', n: 'Franela prueba · L · Blanco', nb: 'Franela prueba', q: 3, p: 8, c: 4 }], pagos: [{ m: 'Efectivo $', v: 24 }] });
    const fv = prod(pidV);
    ok(fv.q === 7 && fv.vars.find(x => x.id === 'v2').q === 1 && fv.vars.find(x => x.id === 'v1').q === 6, 'vende 3 L·Blanco: quedan 1 de esa y 7 en total');

    // 11. Personalizado: baja las piezas que lleva, no la torta.
    const piso = d.guardarProducto({ n: 'Piso de bizcocho prueba', p: 10, c: 3, q: 10 }) || S().productos.slice(-1)[0].id;
    d.vender({ items: [{ pid: 'torta-x', n: 'Torta 2 pisos', q: 1, p: 35, c: 6, pz: [{ pid: piso, q: 2 }] }], pagos: [{ m: 'Efectivo $', v: 35 }] });
    ok(prod(piso).q === 8, 'la torta de 2 pisos baja 2 pisos del inventario');

    // 12. Ventas de días anteriores: van a su día, no a hoy.
    const ayer = hoy0 - DIA + 15 * 3600000, aAy = d.resumen(hoy0 - DIA, hoy0), aHoy = r0();
    d.ventaAnterior({ dia: ayer, items: [it(1)], pagos: [{ m: 'Efectivo $', v: 12.5 }], tasa: 390 });
    ok(cerca(d.resumen(hoy0 - DIA, hoy0).total - aAy.total, 12.5) && cerca(r0().total, aHoy.total), 'la venta de ayer cuenta ayer y no hoy');
    ok(cerca(d.resumen(hoy0 - DIA, hoy0).totalAlt - aAy.totalAlt, 12.5 * 390, 0.5), 'y en Bs con la tasa de ese día (390)');

    // 13. Permisos y PIN.
    const roles = PM.ROLES_BASE(), Sx = { roles };
    ok(!PM.puede(Sx, { rol: 'cajero' }, 'ganancias') && PM.puede(Sx, { rol: 'cajero' }, 'vender'), 'el cajero vende pero no ve ganancias');
    ok(!PM.puede(Sx, { rol: 'cajero' }, 'anular') && PM.puede(Sx, { rol: 'encargado' }, 'anular'), 'el cajero no anula; el encargado sí');
    ok(!PM.puede(Sx, null, 'vender'), 'sin perfil no se puede nada');
    const pin = d.cifrarPin('pX', '4821');
    ok(d.pinValido({ id: 'pX', pin }, '4821') && !d.pinValido({ id: 'pX', pin }, '4822') && !pin.includes('4821'), 'el PIN se guarda cifrado y solo vale el correcto');

    
    // 15. Integridad de todo lo anterior.
    const ri = d.revisarIntegridad();
    ok(!ri.ventas && !ri.cierres && !ri.registro, 'la cadena de firmas sigue intacta' + (ri.ventas || ri.cierres || ri.registro ? ': ' + JSON.stringify([ri.ventas, ri.cierres, ri.registro].map(x => x && x.motivo)) : ''));
    const txt = JSON.stringify(S());
    const malT = txt.match(/.{0,80}(NaN|"undefined").{0,40}/); ok(!malT, "ningún NaN ni undefined guardado" + (malT ? ": " + malT[0] : ""));
    return out;
  });
  res.forEach(x => console.log('  ' + x));
  const malos = res.filter(x => x.startsWith('✗')).concat(errores);
  errores.forEach(x => console.log('  ✗ ' + x));
  console.log(malos.length ? malos.length + ' problema(s)' : 'Todo bien');
  await b.close(); process.exit(malos.length ? 1 : 0);
})();
