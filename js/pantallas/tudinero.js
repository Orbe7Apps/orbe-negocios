// “Tu dinero” · fase 1: tarjeta “Esta semana” en Hoy y su detalle (hoja “Esta semana”).
// Usa las mismas piezas de la app: tarjeta, cifras, píldoras, selector de pestañas, filas e íconos.
// Lo probable (te entra) y lo seguro (te sale) van siempre separados, con su etiqueta. El fiado sin fecha va aparte.
import { html, useState } from '../lib/preact-htm.js';
import { useApp } from '../ctx.js';
import { semanaDinero, DIAS_SEMANA_DINERO } from '../flujo.js';
import { Icono, Hoja, explica } from '../ui.js';

const DIA = 86400000;
// Qué entra en la cuenta según las funciones del negocio y lo que puede ver la persona.
export const modsSemana = (T, puede) => ({ cuotas: T.mod('cuotas') && puede('fiado'), ordenes: T.mod('ordenes') && puede('ordenes'), fiado: T.mod('fiado') && puede('fiado'), gastos: puede('gastos') });
// La ven quienes pueden ver gastos y también ganancias y reportes (“ver estadísticas”).
export const veSemana = puede => puede('gastos') && puede('ganancias');
const corto = t => new Date(t).toLocaleDateString('es', { weekday: 'short' }).replace('.', '');
const largo = (t, i) => (i === 0 ? 'Hoy · ' : i === 1 ? 'Mañana · ' : '') + new Date(t).toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').replace(',', '');

// Las dos cifras: lo que entra (probable) y lo que sale (seguro).
function Lados({ w }) {
  const { D, S } = useApp(), ex = explica(S);
  const lado = (eti, v, cls, pil, pilTxt, n, txt, extra) => html`<div class="cifra sem-lado"><span class="sub">${eti}</span><b class=${'v num ' + cls}>${D.m(v)}</b>${D.dual && html`<span class="sub faint num sem-bs">${D.s(v)}</span>`}<span><span class=${'pildora ' + pil}>${pilTxt}</span></span><span class="sub faint sem-n">${n} ${txt}</span>${extra || null}</div>`;
  return html`<div class="sem-lados">
    ${lado('Te entra', w.entra, 'in', 't-amb', 'Probable', w.nEntra, w.nEntra === 1 ? (ex ? 'cobro previsto' : 'cobro') : (ex ? 'cobros previstos' : 'cobros'), w.atrasado > 0.004 && html`<span class="sub sem-atr">Incluye <b class="num">${D.m(w.atrasado)}</b> atrasado</span>`)}
    ${lado('Te sale', w.sale, 'out', 't-vio', 'Seguro', w.nSale, w.nSale === 1 ? (ex ? 'pago comprometido' : 'pago') : (ex ? 'pagos comprometidos' : 'pagos'))}
  </div>`;
}

// Tercer nivel: lo estimado. Va aparte, con su etiqueta, y no se suma.
function Estimado({ w, detalle }) {
  const { D, S } = useApp(), ex = detalle || explica(S);
  if (!(w.estimado > 0)) return null;
  return html`<div class=${'sem-est' + (detalle ? ' sem-est-det' : '')}>
    <span class="ic t-azu" style="width:34px;height:34px;border-radius:11px;flex:none"><${Icono} n="grafico" t=${17} /></span>
    <span style=${'display:flex;flex-direction:column;gap:1px;min-width:0;' + (detalle ? 'flex:1;text-align:left' : 'align-items:center;text-align:center')}><b style="font-size:14px;font-weight:600">${detalle ? 'Ventas que podrías hacer' : 'Podrías vender'}</b>${ex && html`<span class="sub">${detalle ? 'Lo que sueles vender en 7 días, según tus últimos ' + w.diasBase + ' días. Es un cálculo: no se suma.' : 'Cálculo · no se suma'}</span>`}</span>
    <span style=${'display:flex;flex-direction:column;gap:3px;flex:none;' + (detalle ? 'align-items:flex-end' : 'align-items:center')}><b class="num" style="font-size:14px">~${D.m(w.estimado)}</b><span class="pildora sem-pil t-azu">Estimado</span></span>
  </div>`;
}

// Tarjeta de Hoy. En el celular va debajo de las fichas; en la computadora, a la derecha, debajo de “Para hacer hoy”.
export function EstaSemana({ i = 3 }) {
  const { D, S, T, abrir, puede, suc } = useApp();
  const w = semanaDinero({ suc, mods: modsSemana(T, puede) });
  const dif = Math.round((w.entra - w.sale) * 100) / 100, fin = w.dias[DIAS_SEMANA_DINERO - 1].t;
  const ver = () => abrir('semana');
  return html`<section class="tarjeta entra sem-tarjeta" style=${{ '--i': i }} data-guia="esta-semana">
    <div class="tarjeta-tit">Esta semana<button type="button" class="enlace-tasa toca" onClick=${ver}>Ver detalle →</button></div>
    <button type="button" class="sem-cuerpo toca" aria-label="Ver el detalle de esta semana" onClick=${ver}>
      ${explica(S) && html`<span class="sub faint sem-rango">Próximos 7 días · hasta el ${new Date(fin).toLocaleDateString('es', { weekday: 'short', day: 'numeric' }).replace('.', '')}</span>`}
      <${Lados} w=${w} />
      <${Estimado} w=${w} />
      <span class="sem-dias" aria-hidden="true">${w.dias.map(d => html`<span key=${d.i}><span class=${'sub' + (d.i ? '' : ' sem-hoy')}>${d.i ? corto(d.t) : 'Hoy'}</span><span class="sem-puntos">${d.entra && html`<i class="in"></i>`}${d.sale && html`<i class="out"></i>`}</span></span>`)}</span>
      <span class="sub faint sem-frase">${!w.mov.length ? 'Nada vence esta semana' : dif < 0 ? html`Sale <b class="num">${D.m(-dif)}</b> más de lo que entra` : dif > 0 ? html`Entra <b class="num">${D.m(dif)}</b> más de lo que sale` : 'Entra lo mismo que sale'}</span>
    </button>
  </section>`;
}

// Detalle: día por día, con Todo / Te entra / Te sale. El fiado sin fecha, aparte al final.
export function HojaSemana({ cerrar }) {
  const { D, T, abrir, puede, suc, ir: ir_ } = useApp();
  const [f, setF] = useState('todo');
  const w = semanaDinero({ suc, mods: modsSemana(T, puede) });
  const l = w.mov.filter(x => f === 'todo' || x.t === f);
  const ir = (x, c) => c(() => x.k === 'gasto' ? abrir('gasto', { gid: x.id }) : x.k === 'plan' ? abrir('plan', { pid: x.id }) : abrir('orden', { oid: x.id }));
  const fila = (x, c, k) => html`<button type="button" key=${x.k + x.id + k} class="item toca entra" style=${{ '--i': Math.min(k, 8), color: 'var(--ink)' }} onClick=${() => ir(x, c)}>
    <span class=${'ic ' + (x.t === 'in' ? 't-ver' : 't-ros')} style="width:34px;height:34px;border-radius:11px;flex:none"><${Icono} n=${x.t === 'in' ? 'dinero' : 'billete'} t=${17} /></span>
    <span class="crece" style="display:flex;flex-direction:column;gap:1px;min-width:0;text-align:left"><b class="corta" style="font-size:14px;font-weight:600">${x.n}</b><span class="sub corta" style=${x.atr ? { color: 'var(--out-text)' } : null}>${x.s}</span></span>
    <span style="display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex:none"><b class=${'num ' + (x.t === 'in' ? 'in' : 'out')} style="font-size:14px">${x.t === 'in' ? '+' : '−'}${D.m(x.v)}</b><span class=${'pildora sem-pil ' + (x.atr ? 't-ros' : x.t === 'in' ? 't-amb' : 't-vio')}>${x.atr ? (x.t === 'in' ? 'Atrasada' : 'Vencida') : x.t === 'in' ? 'Probable' : 'Seguro'}</span></span>
  </button>`;
  const sinFechaTot = w.fiado + w.sinFechaTot, nOrd = w.sinFecha.length;
  return html`<${Hoja} titulo="Esta semana" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<div class="pila" style="gap:12px">
        <span class="sub">Próximos 7 días, del ${largo(w.dias[0].t, 9)} al ${largo(w.dias[DIAS_SEMANA_DINERO - 1].t, 9)}</span>
        <${Lados} w=${w} />
        <div style="display:flex;justify-content:center"><div class="segmento">${[['todo', 'Todo'], ['in', 'Te entra'], ['out', 'Te sale']].map(o => html`<button type="button" key=${o[0]} class=${f === o[0] ? 'on' : ''} onClick=${() => setF(o[0])}>${o[1]}</button>`)}</div></div>
      </div>
      ${w.dias.map(d => { const fl = l.filter(x => x.d === d.i); return fl.length ? html`<div key=${d.i}><span class="sub sem-dia">${largo(d.t, d.i)}</span><div class="lista">${fl.map((x, k) => fila(x, c, k))}</div></div>` : null; })}
      ${!l.length && html`<p class="vacio">${f === 'in' ? 'Esta semana no se espera ningún cobro.' : f === 'out' ? 'Esta semana no vence ningún pago.' : 'Nada vence esta semana.'}</p>`}
      ${f !== 'out' && html`<${Estimado} w=${w} detalle />`}
      ${f !== 'out' && sinFechaTot > 0.004 && html`<div role="button" tabindex="0" class="tarjeta sem-sinfecha toca" onClick=${() => c(() => w.nFiado ? ir_('clientes') : ir_('ordenes'))}><div class="fila" style="gap:10px">
        <span class="ic t-amb" style="width:34px;height:34px;border-radius:11px;flex:none"><${Icono} n="calendario" t=${17} /></span>
        <span class="crece" style="display:flex;flex-direction:column;gap:1px"><b style="font-size:14px;font-weight:600">Sin fecha</b><span class="sub">${w.nFiado ? 'Fiado de ' + w.nFiado + (w.nFiado === 1 ? ' cliente' : ' clientes') : ''}${w.nFiado && nOrd ? ' y ' : ''}${nOrd ? nOrd + (nOrd === 1 ? ' orden sin fecha de entrega' : ' órdenes sin fecha de entrega') : ''}. No entra en ningún día.</span></span>
        <b class="num" style="font-size:14px">${D.m(sinFechaTot)}</b><${Icono} n="sig" t=${16} c="var(--faint)" />
      </div></div>`}`,
    pie: null
  })} />`;
}
