// Ventas del día: el desglose completo (cuánto, cómo pagaron, quién vendió, qué se vendió y cada venta).
// Lo ve cualquiera que vea “Últimos movimientos”; la ganancia, solo quien tiene permiso de ver ganancias.
// Días anteriores: quien puede ver reportes, hacer el cierre o registrar días anteriores elige cualquier día
// (Hoy, Ayer, la tira de 2 semanas con punto en los días que tienen algo, u “Otro día”) y ve lo de ese día:
// ventas, gastos, abonos, cómo le pagaron, lo que se vendió y el cierre Z si lo hubo. Solo se mira: no mueve dinero.
import { html, useState } from '../lib/preact-htm.js';
import { useApp } from '../ctx.js';
import { leer, resumen, inicioDia, diaClave } from '../datos.js';
import { Hoja, Chips, Icono, simbolo } from '../ui.js';
import { color, Barras } from '../graficos.js';
import { CampoFecha } from '../elegir.js';
import { FilaVenta } from './hojas.js';

const DIA = 86400000;
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
const SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const largo = t => { const d = new Date(t); return SEMANA[d.getDay()] + ' ' + d.getDate() + ' de ' + MES[d.getMonth()] + '.'; };
const mayus = s => s.charAt(0).toUpperCase() + s.slice(1);

// Quién puede mirar otros días (no solo hoy).
export const puedeVerDias = puede => puede('ganancias') || puede('cierre') || puede('anteriores');

export function VentasDia({ d, cerrar }) {
  d = d || {};
  const { S, P, D, E, suc, puede, abrir } = useApp();
  const hoy0 = inicioDia(Date.now()), ayer = hoy0 - DIA, antier = hoy0 - 2 * DIA;
  const otros = puedeVerDias(puede);
  const [dia, setDia] = useState(otros && d.dia ? inicioDia(d.dia) : hoy0);
  const [elegir, setElegir] = useState(otros && !!d.elegir);
  const [otro, setOtro] = useState(false);
  const [quien, setQuien] = useState('');
  const [verProds, setVerProds] = useState(false);
  const esHoy = dia === hoy0, fin = dia + DIA;
  const ir = x => { setDia(inicioDia(x)); setQuien(''); setVerProds(false); };

  const r = resumen(dia, fin, suc);
  const S0 = leer();
  const en = x => x.t >= dia && x.t < fin;
  const todas = S0.ventas.filter(v => en(v) && (!suc || v.suc === suc)).reverse();
  const gastos = S0.gastos.filter(g => g.pagado && en(g) && (!suc || !g.suc || g.suc === suc)).sort((a, b) => a.t - b.t);
  const abonos = S0.abonos.filter(en).sort((a, b) => a.t - b.t);
  const cierre = S0.cierres.find(z => z.dia === diaClave(dia)) || null;
  const sumaG = gastos.reduce((a, g) => a + g.v, 0), sumaA = abonos.reduce((a, x) => a + x.v, 0);
  const nombre = id => { const p = S.perfiles.find(x => x.id === id); return p ? p.n.split(' ')[0] : 'Sin perfil'; };
  const nombreCli = id => ((S.clientes.find(c => c.id === id) || {}).n || 'un cliente');
  const hora = t => new Date(t).toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit' });
  // Quién vendió: una píldora por persona (solo si vendió más de una).
  const personas = Object.keys(r.porPersona).filter(k => r.porPersona[k]).sort((a, b) => r.porPersona[b] - r.porPersona[a]);
  const cuantas = k => todas.filter(v => (v.por || '') === k && !v.anulada && !v.dev).length;
  const lista = quien ? todas.filter(v => (v.por || '') === quien) : todas;
  const pagos = Object.keys(r.porPago).sort((a, b) => r.porPago[b] - r.porPago[a]).map((k, i) => ({ n: k, v: r.porPago[k], c: k === 'Fiado' ? 'var(--c3)' : color(i === 2 ? 3 : i) }));
  const prods = Object.keys(r.porProd).map(k => r.porProd[k]).filter(x => x.q).sort((a, b) => b.v - a.v);
  const nProd = verProds ? prods.length : Math.min(prods.length, 5);
  const anuladas = todas.filter(v => v.anulada).length, devs = todas.filter(v => v.dev).length;
  const cifras = [['Ventas', String(r.n)], ['Promedio', D.m(r.ticket)], puede('ganancias') ? ['Ganancia', D.m(r.ganancia), 'var(--in-text)'] : r.fiado ? ['Fiado', D.m(r.fiado), 'var(--amber-text)'] : null].filter(Boolean);
  // Ventas por hora, de 7 a. m. a 9 p. m.
  const horas = []; for (let h = 7; h <= 21; h++) horas.push({ l: h % 2 ? '' : String(h > 12 ? h - 12 : h), v: r.porHora[h], tip: (h > 12 ? h - 12 : h) + (h >= 12 ? ' pm' : ' am') + ' · ' + D.m(r.porHora[h]) });
  const qty = q => String(Math.round(q * 1000) / 1000).replace('.', ',');
  const f2 = x => new Intl.NumberFormat(P.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(x);
  // En días pasados, la otra moneda va con la tasa que tenía cada venta ese día (no con la de hoy).
  const otraMoneda = esHoy ? D.dual && D.s(r.total) : D.dual && r.total ? (P.id === 'VE' ? 'Bs ' : 'US$ ') + f2(r.totalAlt) + ' con la ' + (D.seg ? D.seg.n : 'tasa') + ' de ese día' : '';

  // ---- elegir el día ----
  const tira = Array.from({ length: 14 }, (_, i) => hoy0 - (13 - i) * DIA);
  const conAlgo = (() => { const o = {}, desde = tira[0], pon = x => { if (x.t >= desde && x.t < hoy0 + DIA) o[diaClave(x.t)] = 1; }; S0.ventas.forEach(pon); S0.gastos.forEach(pon); S0.abonos.forEach(pon); return o; })();
  const cualChip = otro ? 'otro' : dia === hoy0 ? 'hoy' : dia === ayer ? 'ayer' : '';
  const titulo = esHoy ? 'Ventas de hoy' : 'Días anteriores';
  const Elegir = otros ? html`<div class="pila" style="gap:10px" data-guia="dia-elegir">
    <div class="fila" style="gap:6px">
      <button type="button" class="icono-btn chico toca" aria-label="Día anterior" data-guia="dia-anterior" onClick=${() => { setOtro(false); ir(dia - DIA); }}><${Icono} n="atras" t=${16} g=${2.4} /></button>
      <button type="button" class="crece toca dia-ver" aria-expanded=${elegir ? 'true' : 'false'} onClick=${() => setElegir(!elegir)}>
        <${Icono} n="calendario" t=${15} g=${2.2} /><b class="corta">${esHoy ? 'Hoy, ' + largo(dia) : dia === ayer ? 'Ayer, ' + largo(dia) : mayus(largo(dia))}</b><span class="sub">${elegir ? 'Listo' : 'Cambiar'}</span></button>
      <button type="button" class="icono-btn chico toca" aria-label="Día siguiente" disabled=${esHoy} onClick=${() => { setOtro(false); if (!esHoy) ir(dia + DIA); }}><${Icono} n="sig" t=${16} g=${2.4} /></button>
    </div>
    ${elegir && html`<div class="pila entra" style="gap:10px">
      <div class="chips-centro"><${Chips} opciones=${[{ v: 'hoy', n: 'Hoy' }, { v: 'ayer', n: 'Ayer' }, { v: 'otro', n: 'Otro día' }]} valor=${cualChip} onCambio=${v => { setOtro(v === 'otro'); if (v === 'hoy') ir(hoy0); if (v === 'ayer') ir(ayer); }} /></div>
      ${otro ? html`<div class="entra"><${CampoFecha} etiqueta="Fecha" titulo="¿Qué día quieres ver?" valor=${dia} hasta=${hoy0} vacio="Elegir el día" onCambio=${x => { if (x) { ir(x); setElegir(false); } }} /></div>`
        : html`<div class="dias-ant">${tira.slice(0, 7).map(x => html`<span key=${'s' + x} class="dias-ant-s">${'DLMMJVS'[new Date(x).getDay()]}</span>`)}
          ${tira.map(x => html`<button type="button" key=${x} class=${'dias-ant-d toca' + (dia === x ? ' on' : '') + (x === hoy0 ? ' hoy-dia' : '')} aria-label=${(x === hoy0 ? 'Hoy, ' : '') + largo(x)} onClick=${() => { setOtro(false); ir(x); setElegir(false); }}>${x === hoy0 ? 'hoy' : new Date(x).getDate()}${conAlgo[diaClave(x)] ? html`<i></i>` : null}</button>`)}</div>
          <span class="sub faint fila" style="gap:6px"><i class="dias-punto"></i>Días con algo anotado</span>`}
    </div>`}
  </div>` : null;

  const nada = !todas.length && !gastos.length && !abonos.length;
  const Filas = (xs, f) => html`<div class="cierre-digital">${xs.map(f)}</div>`;

  return html`<${Hoja} titulo=${titulo} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`
      ${Elegir}
      <section class="vend centro entra" key=${'r' + dia} data-guia="dia-total">
        <span class="vend-eti">${otros ? (esHoy ? 'Vendido hoy' : 'Vendido el ' + largo(dia).replace(/\.$/, '')) : 'Vendido hoy'}${E ? ' · ' + (suc || 'Todos los locales') : ''} · ${r.n} ${r.n === 1 ? 'venta' : 'ventas'}</span>
        <b class="num vend-big">${D.m(r.total)}</b>
        ${otraMoneda && html`<span class="vend-bs num">${otraMoneda}</span>`}
        ${Math.abs(r.abonosOrden) > 0.004 && html`<span class="vend-bs num">Incluye ${D.m(r.abonosOrden)} de abonos (órdenes, apartados y cuotas)</span>`}
      </section>
      <div class="kpis-hoy" key=${'k' + dia} data-guia="dia-cifras">${cifras.map((k, i) => html`<div class="kpi-hoy entra" style=${{ '--i': i + 1, cursor: 'default' }}><span class="kpi-eti">${k[0]}</span><b class="num" style=${{ color: k[2] || 'var(--ink)' }}>${k[1]}</b></div>`)}</div>
      <section class="tarjeta entra" style="--i:4;box-shadow:none;border:1px solid var(--line)" key=${'g' + dia} data-guia="dia-grafico">
        <div class="tarjeta-tit">Ventas por hora</div>
        ${r.n > 0 ? html`<${Barras} datos=${horas} alto=${100} resaltar=${esHoy ? new Date().getHours() - 7 : -1} hueco=${5} colorBase="var(--accent)" colorRes="var(--primary)" />` : html`<p class="vacio">${esHoy ? 'Las ventas de hoy salen aquí hora por hora.' : 'Ese día no hubo ventas.'}</p>`}
      </section>

      ${(gastos.length > 0 || abonos.length > 0) && html`<div class="rejilla-2 ant-res entra" data-guia="dia-resumen"><div><span class="sub">Gastos</span><b class=${'num' + (sumaG ? ' out' : '')}>${sumaG ? '−' + D.m(sumaG) : D.m(0)}</b></div><div><span class="sub">Abonos</span><b class="num">${D.m(sumaA)}</b></div></div>`}

      ${cierre && html`<button type="button" class="opcion-menu toca" style="border-radius:18px;background:var(--fill);padding:10px 14px" onClick=${() => c(() => abrir('cierreZ', { id: cierre.id }))}>
        <span class="ic t-vio" style="width:36px;height:36px;border-radius:11px"><${Icono} n="candado" t=${17} g=${2.2} /></span>
        <span class="crece" style="display:flex;flex-direction:column;gap:1px;min-width:0;text-align:left"><b>Cierre Z #${cierre.n || S0.cierres.indexOf(cierre) + 1}</b><span class="sub corta">${'Cerrado a las ' + hora(cierre.t)}${cierre.resumen && cierre.resumen.dif ? ' · ' + (cierre.resumen.dif < 0 ? 'faltaron ' : 'sobraron ') + D.m(Math.abs(cierre.resumen.dif)) : ' · cuadró'}</span></span>
        <${Icono} n="sig" t=${16} c="var(--faint)" /></button>`}

      ${pagos.length > 0 && html`<div class="cierre-seccion"><span class="cierre-tit">Cómo te pagaron</span>
        <ul class="lista-orbe">${pagos.map((s, k) => html`<li key=${s.n} class="entra" style=${{ '--i': k, '--c': s.c }}>
          <span class="simbolo"><${Icono} n=${simbolo(s.n)} t=${16} g=${2} /></span>
          <b class="crece corta">${s.n}</b>
          <span class="faint num pct">${r.total ? Math.round(s.v / r.total * 100) : 0} %</span>
          <b class="num">${D.m(s.v)}</b>
        </li>`)}</ul>
      </div>`}

      ${personas.length > 0 && html`<div class="cierre-seccion"><span class="cierre-tit">Quién vendió</span>
        ${Filas(personas, k => html`<div class="fila" key=${'p' + k}><span class="crece corta">${nombre(k)}</span><span class="sub faint">${cuantas(k)} ${cuantas(k) === 1 ? 'venta' : 'ventas'}</span><b class="num">${D.m(r.porPersona[k])}</b></div>`)}
      </div>`}

      ${prods.length > 0 && html`<div class="cierre-seccion"><span class="cierre-tit">Lo que se vendió</span>
        ${Filas(prods.slice(0, nProd), x => html`<div class="fila" key=${'x' + x.n}><span class="crece corta">${qty(x.q)} × ${x.n}</span><b class="num">${D.m(x.v)}</b></div>`)}
        ${prods.length > 5 && html`<button type="button" class="ver-mas toca" onClick=${() => setVerProds(!verProds)}>${verProds ? 'Ver menos' : 'Ver ' + (prods.length - 5) + ' más'}</button>`}
      </div>`}

      ${otros && gastos.length > 0 && html`<div class="cierre-seccion"><span class="cierre-tit">Gastos<b class="num out" style="margin-left:auto;font-size:13px">−${D.m(sumaG)}</b></span>
        ${Filas(gastos, g => html`<div class="fila" key=${g.id}><span class="crece corta">${g.n}</span><span class="sub faint corta">${g.m || ''}${g.ant ? ' · registrado después' : ''}</span><b class="num">${D.m(g.v)}</b></div>`)}
      </div>`}

      ${otros && abonos.length > 0 && html`<div class="cierre-seccion"><span class="cierre-tit">Abonos<b class="num" style="margin-left:auto;font-size:13px">${D.m(sumaA)}</b></span>
        ${Filas(abonos, a => html`<div class="fila" key=${a.id}><span class="crece corta">${nombreCli(a.cli)}</span><span class="sub faint corta">${a.m || ''}${a.ant ? ' · registrado después' : ''}</span><b class="num">${D.m(a.v)}</b></div>`)}
      </div>`}

      <div class="cierre-seccion" style="padding-bottom:4px"><span class="cierre-tit">Cada venta<span class="sub faint" style="margin-left:auto;font-weight:400">${anuladas ? anuladas + (anuladas === 1 ? ' anulada' : ' anuladas') : ''}${anuladas && devs ? ' · ' : ''}${devs ? devs + (devs === 1 ? ' devolución' : ' devoluciones') : ''}</span></span>
        ${personas.length > 1 && html`<${Chips} desliza chico valor=${quien} onCambio=${setQuien} opciones=${[{ v: '', n: 'Todas' }].concat(personas.map(k => ({ v: k, n: nombre(k) })))} />`}
        <div class="lista">${lista.map((v, k) => html`<${FilaVenta} key=${v.id} v=${v} i=${Math.min(k, 12)} quien=${personas.length > 1 && !quien ? nombre(v.por || '') : ''} />`)}</div>
        ${!todas.length && html`<p class="vacio">${esHoy ? 'Todavía no hay ventas hoy.' : nada ? 'Ese día no tiene nada anotado.' : 'Ese día no hubo ventas.'}</p>`}
      </div>
      ${!esHoy && puede('anteriores') && html`<button type="button" class="btn2 chico acento toca" style="align-self:center" onClick=${() => c(() => abrir('anteriores', { dia }))}><${Icono} n="calendario" t=${14} />Registrar algo en este día</button>`}`,
    pie: null
  })} />`;
}
