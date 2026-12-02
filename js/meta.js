// Meta del día (rediseño 2026): los tres anillos de la tarjeta “Vendido hoy”.
// Meta = lo vendido contra lo que quieres vender hoy · Ganancia = lo que te queda de lo vendido · Cobrado = lo que ya entró (sin el fiado).
// Solo se muestra: no cambia ningún cálculo de ventas, caja ni ganancia.
import { html, useState } from './lib/preact-htm.js';
import { useApp } from './ctx.js';
import { cambiarNegocio, serieDias } from './datos.js';
import { Hoja, Interruptor, avisar } from './ui.js';
import { numero } from './pantallas/pagos.js';

const DIA = 86400000;
export const DIAS_SEMANA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
// Lunes = 0 … domingo = 6
export const diaSemana = t => (new Date(t).getDay() + 6) % 7;

export function ajustesMeta(S) {
  const m = (S.negocio && S.negocio.metaVenta) || {};
  return { apagada: !!m.apagada, modo: m.modo || 'prom', v: m.v > 0 ? m.v : 0, dias: Array.isArray(m.dias) && m.dias.length === 7 ? m.dias : [0, 0, 0, 0, 0, 0, 0] };
}

// Promedio de lo vendido ese día de la semana en las últimas 8 semanas (solo los días que hubo ventas).
export function promedioDia(dia, suc) {
  const serie = serieDias(57, suc).slice(0, -1).filter(d => diaSemana(d.t) === dia && d.total > 0);
  return serie.length ? serie.reduce((a, d) => a + d.total, 0) / serie.length : 0;
}

// Cuánto quieres vender hoy. 0 = sin meta (no hay con qué compararla todavía, o el día está “cerrado”).
export function metaDeHoy(S, suc) {
  const m = ajustesMeta(S), hoy = diaSemana(Date.now());
  if (m.apagada) return 0;
  if (m.modo === 'igual') return m.v;
  if (m.modo === 'dias') return m.dias[hoy] || 0;
  const p = promedioDia(hoy, suc);
  if (p) return p;
  // Negocio nuevo: el promedio de los días con ventas de la última semana.
  const sem = serieDias(7, suc).slice(0, 6).filter(d => d.total > 0);
  return sem.length ? sem.reduce((a, d) => a + d.total, 0) / sem.length : 0;
}

// Tres anillos entrelazados como el logo. v: [meta, ganancia, cobrado] en % (null = sin anillo de color).
const CENTROS = [[35, 39.7], [57, 39.7], [46, 58.7]], GIRO = [-150, -30, 90];
export const COLORES_ANILLOS = ['#ffffff', '#2fd3a0', '#f2a93b'];
export function Anillos({ v, t = 80, colores = COLORES_ANILLOS, fondo = 'rgba(255,255,255,.2)' }) {
  return html`<svg class="anis" width=${t} height=${t} style=${{ width: t + 'px', height: t + 'px', flex: 'none' }} viewBox="8 12 76 72" aria-hidden="true">
    ${(() => { // Los anillos de fondo van en un solo grupo transparente: donde se cruzan no se ven más oscuros.
      const m = /rgba?\(([^,]+),([^,]+),([^,)]+)(?:,([^)]+))?\)/.exec(fondo || ''), trazo = m ? 'rgb(' + m[1] + ',' + m[2] + ',' + m[3] + ')' : fondo, op = m && m[4] != null ? m[4].trim() : '1';
      return html`<g opacity=${op}>${CENTROS.map(c => html`<circle cx=${c[0]} cy=${c[1]} r="21" fill="none" stroke=${trazo} stroke-width="6"></circle>`)}</g>`; })()}
    ${CENTROS.map((c, i) => v[i] == null ? null : html`<circle cx=${c[0]} cy=${c[1]} r="21" fill="none" stroke=${colores[i]} stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray=${Math.max(0.5, Math.min(100, v[i])) + ' 100'} transform=${'rotate(' + GIRO[i] + ' ' + c[0] + ' ' + c[1] + ')'} style=${{ '--d': i * 0.12 + 's' }}></circle>`)}
  </svg>`;
}

const SIGNIFICADO = [['Meta', 'Cuánto quieres vender hoy'], ['Ganancia', 'Lo que te queda de lo vendido'], ['Cobrado', 'Lo que ya entró, sin el fiado']];

// Hoja “Meta del día”: qué es cada anillo y cómo se pone la meta.
export function MetaDia({ cerrar }) {
  const { S, D, suc, puede } = useApp();
  const m = ajustesMeta(S), hoy = diaSemana(Date.now()), aj = puede('ajustes');
  const [modo, setModo] = useState(m.modo);
  const [fija, setFija] = useState(m.v ? String(m.v).replace('.', ',') : '');
  const [dias, setDias] = useState(m.dias.map(x => x ? String(x).replace('.', ',') : ''));
  const prom = DIAS_SEMANA.map((_, i) => promedioDia(i, suc));
  const guardar = c => {
    if (!aj) { avisar('Solo quien puede cambiar los ajustes pone la meta'); return; }
    const leerN = x => { const n = numero(x); return n > 0 ? D.redondo(n) : 0; };
    const nuevo = { apagada: m.apagada, modo, v: modo === 'igual' ? leerN(fija) : m.v, dias: modo === 'dias' ? dias.map(leerN) : m.dias };
    if (modo === 'igual' && !nuevo.v) { avisar('Escribe cuánto quieres vender cada día'); return; }
    cambiarNegocio({ metaVenta: nuevo });
    c(() => avisar('Meta guardada'));
  };
  return html`<${Hoja} titulo="Meta del día" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<div class="mley">
        <${Anillos} v=${[80, 56, 92]} t=${84} />
        <div class="mley-l">${SIGNIFICADO.map((x, i) => html`<div><b><i style=${{ background: COLORES_ANILLOS[i] }}></i>${x[0]}</b><span>${x[1]}</span></div>`)}</div>
      </div>
      ${m.apagada ? html`<p class="sub" style="line-height:1.45;margin:0">La meta está apagada. Enciéndela en Más → Ajustes → Meta del día.</p>` : html`
      <div class="segmento" style="width:100%">${[['igual', 'Fija'], ['dias', 'Por día'], ['prom', 'Mi promedio']].map(x => html`<button type="button" style="flex:1" class=${modo === x[0] ? 'on' : ''} onClick=${() => setModo(x[0])}>${x[1]}</button>`)}</div>
      ${modo === 'igual' ? html`<label class="campo"><span>Quiero vender cada día</span><input class="num" type="text" inputmode="decimal" placeholder=${D.m(prom[hoy] || 0)} value=${fija} onInput=${e => setFija(e.target.value)} /></label>`
      : modo === 'dias' ? html`<div class="meta-dias">${DIAS_CORTOS.map((d, i) => html`<label class=${'campo' + (i === hoy ? ' hoy' : '')}><span>${d}</span><input class="num" type="text" inputmode="decimal" placeholder="Cerrado" aria-label=${'Meta del ' + DIAS_SEMANA[i]} value=${dias[i]} onInput=${e => { const l = dias.slice(); l[i] = e.target.value; setDias(l); }} /></label>`)}</div>
        <span class="sub faint" style="font-size:12px">Deja vacío el día que cierras: ese día no hay meta.</span>`
      : html`<div class="tarjeta pila" style="box-shadow:none;background:var(--fill2);gap:4px"><b class="num">${prom[hoy] ? D.m(prom[hoy]) + ' los ' + DIAS_SEMANA[hoy] : 'Todavía sin promedio'}</b>
          <span class="sub" style="line-height:1.45">Orbe usa lo que vendiste en promedio ese día de la semana en las últimas 8 semanas. Se ajusta solo.</span></div>`}
      <span class="sub faint" style="font-size:12px;line-height:1.45">También está en Más → Ajustes → Meta del día. La meta solo se muestra en Hoy: no cambia tus ventas ni tu caja.</span>`}`,
    pie: !m.apagada && aj ? html`<button type="button" class="btn toca" onClick=${() => guardar(c)}>Guardar</button>` : null
  })} />`;
}

// Interruptor para Ajustes: quitar o volver a poner los anillos.
export function AjusteMeta() {
  const { S, abrir } = useApp();
  const m = ajustesMeta(S);
  return html`<${Interruptor} on=${!m.apagada} onCambio=${v => cambiarNegocio({ metaVenta: Object.assign({}, m, { apagada: !v }) }, (v ? 'Encendió' : 'Apagó') + ' la meta del día')} titulo="Mostrar la meta en Hoy" sub="Los tres anillos de “Vendido hoy”: meta, ganancia y cobrado" />
    ${!m.apagada && html`<div class="fila" style="gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn2 chico acento toca" onClick=${() => abrir('meta')}>Cambiar la meta</button></div>`}`;
}

export const resumenMeta = (S, D) => { const m = ajustesMeta(S); return m.apagada ? 'Apagada' : m.modo === 'igual' ? D.m(m.v) + ' cada día' : m.modo === 'dias' ? 'Una por día de la semana' : 'Mi promedio de cada día'; };
