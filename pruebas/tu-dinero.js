// Prueba: “Tu dinero” fase 1. La semana (próximos 7 días) separa lo que entra (probable) de lo que sale (seguro),
// lo atrasado cuenta hoy, el fiado va aparte, y los gastos que se repiten anotan el siguiente sin duplicarse.
// Uso: node pruebas/tu-dinero.js   (con python3 -m http.server 8765 abierto)
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); const problemas = [];
  p.on('pageerror', e => problemas.push('ERROR ' + e.message));
  await p.goto('http://localhost:8765/?demo&prueba'); await p.waitForTimeout(2500);
  const res = await p.evaluate(async () => {
    const d = await import('/js/datos.js'), f = await import('/js/flujo.js'), DIA = 86400000, hoy0 = d.inicioDia(Date.now());
    const out = [], ok = (c, t) => out.push((c ? '✓ ' : '✗ ') + t), cerca = (a, b) => Math.abs(a - b) < 0.01;
    const S = () => d.leer(), m = S().negocio.pays[0];
    const w0 = f.semanaDinero();
    ok(w0.dias.length === 7 && w0.dias[0].t >= hoy0 && w0.dias[6].t < hoy0 + 7 * DIA, '7 días desde hoy');
    ok(cerca(w0.entra, w0.mov.filter(x => x.t === 'in').reduce((a, x) => a + x.v, 0)), 'te entra = suma de los cobros');
    ok(w0.mov.every(x => x.d >= 0 && x.d < 7), 'todo cae en uno de los 7 días');
    ok(w0.mov.filter(x => x.atr).every(x => x.d === 0), 'lo atrasado cuenta hoy');
    ok(cerca(w0.atrasado, w0.mov.filter(x => x.t === 'in' && x.atr).reduce((a, x) => a + x.v, 0)), 'lo atrasado se cuenta aparte dentro de te entra');
    ok(w0.estimado >= 0 && w0.mov.every(x => x.k !== 'estimado'), 'lo estimado va aparte: no está en ningún día ni en te entra');
    ok(w0.estimado === 0 || cerca(w0.estimado, d.serieDias(29).slice(0, -1).reduce((a, x) => a + x.total, 0) / 28 * 7), 'estimado = lo que sueles vender en 7 días (28 días)');
    // Gasto por pagar dentro y fuera de la semana.
    d.anotarGasto({ n: 'Luz', cat: 'Servicios', v: 40, m, pagos: null, pagado: false, vence: hoy0 + 3 * DIA + 3600000 });
    d.anotarGasto({ n: 'Lejos', cat: 'Otro', v: 99, m, pagos: null, pagado: false, vence: hoy0 + 9 * DIA });
    d.anotarGasto({ n: 'Viejo', cat: 'Otro', v: 5, m, pagos: null, pagado: false, vence: hoy0 - 2 * DIA });
    const w1 = f.semanaDinero();
    ok(cerca(w1.sale - w0.sale, 45), 'te sale suma lo de la semana y lo vencido (+45): ' + (w1.sale - w0.sale));
    ok(w1.mov.find(x => x.n === 'Luz').d === 3, 'la luz cae en el día 3');
    ok(w1.mov.find(x => x.n === 'Viejo').d === 0 && w1.mov.find(x => x.n === 'Viejo').atr, 'lo vencido cuenta hoy, en rojo');
    ok(!w1.mov.find(x => x.n === 'Lejos'), 'lo de dentro de 9 días no entra');
    ok(cerca(w1.entra, w0.entra), 'los gastos no tocan lo que entra');
    const wf = f.semanaDinero({ mods: { fiado: false } });
    ok(wf.fiado === 0 && cerca(wf.entra, w0.entra), 'el fiado nunca se suma a la semana');
    ok(w0.fiado >= 0 && w0.mov.every(x => x.k !== 'fiado'), 'el fiado va aparte');
    // Se repite cada mes: al pagar, se anota el siguiente.
    const v0 = hoy0 + 2 * DIA + 12 * 3600000;
    d.anotarGasto({ n: 'Alquiler prueba', cat: 'Alquiler', v: 250, m, pagos: null, pagado: false, vence: v0, rep: 'mes' });
    const g = S().gastos.find(x => x.n === 'Alquiler prueba');
    ok(S().gastos.filter(x => x.n === 'Alquiler prueba').length === 1, 'sin pagar, no se anota el siguiente');
    d.pagarGasto(g.id);
    const l = S().gastos.filter(x => x.n === 'Alquiler prueba');
    const sig = l.find(x => !x.pagado), esp = new Date(v0); esp.setMonth(esp.getMonth() + 1);
    ok(l.length === 2 && sig && sig.rep === 'mes' && sig.de === g.id, 'al pagar se anota el siguiente por pagar');
    ok(sig && d.inicioDia(sig.vence) === d.inicioDia(esp.getTime()), 'el siguiente vence el mismo día del mes que viene');
    ok(S().gastos.find(x => x.id === g.id).sig === sig.id, 'el pagado recuerda cuál es el siguiente');
    d.cambiar(s => ({ gastos: d.repetirGastos(s.gastos) }));
    ok(S().gastos.filter(x => x.n === 'Alquiler prueba').length === 2, 'no se duplica al repasar');
    // Otro aparato (versión vieja) pagó: llega sin “sig”. Se anota el siguiente con el mismo id que habría puesto otro aparato.
    d.anotarGasto({ n: 'Semanal', cat: 'Sueldos', v: 30, m, pagos: null, pagado: false, vence: v0, rep: 'sem' });
    const s0 = S().gastos.find(x => x.n === 'Semanal');
    d.aplicarRemoto(s => ({ gastos: s.gastos.map(x => x.id === s0.id ? Object.assign({}, x, { pagado: true, t: Date.now() }) : x) }));
    const ls = S().gastos.filter(x => x.n === 'Semanal');
    ok(ls.length === 2 && d.inicioDia(ls.find(x => !x.pagado).vence) === d.inicioDia(v0 + 7 * DIA), 'lo pagado en otro aparato anota el siguiente (+7 días)');
    const otro = d.repetirGastos([Object.assign({}, s0, { pagado: true, sig: undefined })]).find(x => !x.pagado);
    ok(otro.id === ls.find(x => !x.pagado).id, 'dos aparatos crean el mismo id (no se duplica)');
    // Si se borra el siguiente, no vuelve a salir.
    d.borrarGasto(ls.find(x => !x.pagado).id); d.cambiar(s => ({ gastos: d.repetirGastos(s.gastos) }));
    ok(S().gastos.filter(x => x.n === 'Semanal').length === 1, 'borrar el siguiente no lo vuelve a crear');
    // Pagado de una vez y se repite: el siguiente vence en un período desde hoy.
    d.anotarGasto({ n: 'Quincena', cat: 'Sueldos', v: 60, m, pagos: [{ m, v: 60 }], pagado: true, vence: 0, rep: 'quin' });
    const q = S().gastos.find(x => x.n === 'Quincena' && !x.pagado);
    ok(q && d.inicioDia(q.vence) === d.inicioDia(Date.now() + 15 * DIA), 'pagado hoy y se repite: el siguiente en 15 días');
    // Sin “Se repite”: nada cambia.
    d.anotarGasto({ n: 'Una vez', cat: 'Otro', v: 9, m, pagos: [{ m, v: 9 }], pagado: true, vence: 0 });
    ok(S().gastos.filter(x => x.n === 'Una vez').length === 1, 'un gasto que no se repite no anota otro');
    return out;
  });
  res.forEach(x => console.log(x)); problemas.forEach(x => console.log(x));
  const mal = res.filter(x => x.startsWith('✗')).length + problemas.length;
  console.log(mal ? mal + ' problema(s)' : 'Todo bien'); await b.close(); process.exit(mal ? 1 : 0);
})();
