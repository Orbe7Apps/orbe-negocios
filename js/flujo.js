// “Tu dinero” · fase 1: lo que entra y lo que sale en los próximos 7 días (desde hoy).
// Te entra = probable (cuotas, saldos de órdenes por entregar, apartados que vencen): todavía no es dinero que tienes.
// Te sale = seguro (gastos por pagar, también los que se repiten): son compromisos.
// Lo atrasado se cuenta hoy. El fiado no tiene fecha: va aparte y nunca se suma a la semana.
// Solo lee: no cambia nada.
import { leer, inicioDia, cuentaPlan, numeroPlan, ordenAbierta, totalOrden, anticipoDe, numeroOrden, porPagar, deudores, serieDias } from './datos.js';

const DIA = 86400000;
export const DIAS_SEMANA_DINERO = 7;

// mods: { cuotas, ordenes, fiado, gastos } (qué funciones tiene el negocio y qué puede ver la persona).
export function semanaDinero({ ahora = Date.now(), suc = '', mods = {} } = {}) {
  const S = leer(), hoy0 = inicioDia(ahora), fin = hoy0 + DIAS_SEMANA_DINERO * DIA;
  const dia = t => Math.min(DIAS_SEMANA_DINERO - 1, Math.max(0, Math.round((inicioDia(t) - hoy0) / DIA)));
  const cli = id => ((S.clientes || []).find(c => c.id === id) || {}).n || '';
  const deSuc = x => !suc || !x.suc || x.suc === suc;
  const mov = [], sinFecha = [];
  if (mods.cuotas !== false) (S.planes || []).filter(p => p.estado === 'abierto' && deSuc(p)).forEach(p => {
    const c = cuentaPlan(p, ahora);
    if (p.tipo === 'apartado') {
      if (c.falta > 0.004 && p.vence < fin) mov.push({ id: p.id, k: 'plan', d: dia(p.vence), t: 'in', n: cli(p.cli) || 'Cliente', s: (p.vence < hoy0 ? 'Apartado vencido' : 'Vence el apartado') + ' · ' + numeroPlan(p), v: c.falta, atr: p.vence < hoy0 });
      return;
    }
    c.cuotas.filter(q => q.queda > 0.004 && q.f < fin).forEach(q => mov.push({ id: p.id, k: 'plan', d: dia(q.f), t: 'in', n: cli(p.cli) || 'Cliente', s: (q.estado === 'atrasada' ? 'Cuota atrasada' : 'Cuota ' + (q.i + 1) + ' de ' + c.cuotas.length) + ' · ' + numeroPlan(p), v: q.queda, atr: q.estado === 'atrasada' }));
  });
  if (mods.ordenes !== false) (S.ordenes || []).filter(o => ordenAbierta(o) && deSuc(o)).forEach(o => {
    const saldo = Math.round((totalOrden(o) - anticipoDe(o.id)) * 100) / 100; if (saldo <= 0.004) return;
    const x = { id: o.id, k: 'orden', t: 'in', n: cli(o.cli) || o.que || numeroOrden(o), v: saldo };
    if (!(o.entrega > 0)) sinFecha.push(Object.assign(x, { s: 'Saldo de ' + numeroOrden(o) }));
    else if (o.entrega < fin) { const atr = o.entrega < hoy0; mov.push(Object.assign(x, { d: dia(o.entrega), atr, s: (atr ? 'Orden atrasada' : 'Se entrega') + ' · ' + numeroOrden(o) })); }
  });
  if (mods.gastos !== false) porPagar().filter(g => deSuc(g) && (g.vence || 0) < fin).forEach(g => {
    const atr = (g.vence || 0) < hoy0;
    mov.push({ id: g.id, k: 'gasto', d: dia(g.vence || hoy0), t: 'out', n: g.n, s: (atr ? 'Vencido · ' : '') + (g.cat || 'Gasto') + (g.rep ? ' · se repite' : ''), v: g.v, atr });
  });
  const fiado = mods.fiado === false ? [] : deudores().filter(c => c.deuda > 0.004);
  mov.sort((a, b) => a.d - b.d || (a.t === b.t ? 0 : a.t === 'in' ? -1 : 1));
  const suma = l => Math.round(l.reduce((a, x) => a + x.v, 0) * 100) / 100;
  const entra = mov.filter(x => x.t === 'in'), sale = mov.filter(x => x.t === 'out');
  const dias = Array.from({ length: DIAS_SEMANA_DINERO }, (_, i) => { const t = hoy0 + i * DIA + 12 * 3600000, l = mov.filter(x => x.d === i); return { i, t, mov: l, entra: l.some(x => x.t === 'in'), sale: l.some(x => x.t === 'out') }; });
  const base = serieDias(29, suc).slice(0, -1), conVentas = base.filter(d => d.total > 0).length;
  const estimado = conVentas >= 7 ? Math.round(base.reduce((a, d) => a + d.total, 0) / base.length * DIAS_SEMANA_DINERO * 100) / 100 : 0;
  return {
    hoy0, fin, dias, mov, estimado, diasBase: base.length,
    atrasado: suma(entra.filter(x => x.atr)), nAtrasado: entra.filter(x => x.atr).length,
    entra: suma(entra), nEntra: entra.length,
    sale: suma(sale), nSale: sale.length,
    fiado: suma(fiado.map(c => ({ v: c.deuda }))), nFiado: fiado.length,
    sinFecha, sinFechaTot: suma(sinFecha)
  };
}
