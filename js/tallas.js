// Tallas y colores en cuadrícula (como la maqueta). No cambia cómo se guardan las variantes: cada combinación
// sigue siendo una variante con su nombre “Talla · Color”, su cantidad, precio y código. Aquí solo se leen esos
// nombres para mostrarlos en filas (colores) y columnas (tallas), y se arman las combinaciones nuevas.
import { html, useState } from './lib/preact-htm.js';
import { Icono } from './ui.js';

const ES_TALLA = /^(xxs|xs|s|m|l|xl|xxl|xxxl|\d{1,2}([.,]5)?|chico|chica|mediano|mediana|grande|única|unica|talla \S+)$/i;
const ORDEN_T = ['xxs', 'xs', 's', 'm', 'l', 'xl', 'xxl', 'xxxl', 'chico', 'chica', 'mediano', 'mediana', 'grande'];
export const TALLAS_COMUNES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
export const COLORES_COMUNES = ['Negro', 'Blanco', 'Azul', 'Rojo', 'Gris', 'Verde', 'Beige', 'Rosado'];
const HEX = { negro: '#1d1b26', negra: '#1d1b26', blanco: '#ffffff', blanca: '#ffffff', azul: '#3986d8', rojo: '#ef496c', roja: '#ef496c', gris: '#9a97b0', verde: '#12a982', amarillo: '#f2c94c', amarilla: '#f2c94c', beige: '#e8d9b8', rosado: '#f59ab5', rosada: '#f59ab5', rosa: '#f59ab5', morado: '#6857f5', morada: '#6857f5', lila: '#b9a8f5', marrón: '#8b5e3c', marron: '#8b5e3c', naranja: '#f2994a', celeste: '#7cc4f2', vinotinto: '#7a1f3d', dorado: '#d4a72c', plateado: '#c9c9d4', crema: '#f3ead3', caqui: '#c3b091', turquesa: '#2ec4c4', fucsia: '#e83e8c' };
export const hexColor = c => HEX[String(c || '').trim().toLowerCase()] || '';
export const Punto = ({ c }) => html`<i class="punto-color" style=${{ background: hexColor(c) || 'var(--fill)' }}></i>`;

const partes = n => String(n || '').split(/\s*[·\/|]\s*/).map(x => x.trim()).filter(Boolean);
export const nombreVar = (t, c) => t + ' · ' + c;
const ordenTallas = ts => ts.slice().sort((a, b) => { const ia = ORDEN_T.indexOf(a.toLowerCase()), ib = ORDEN_T.indexOf(b.toLowerCase()), na = parseFloat(a.replace(',', '.')), nb = parseFloat(b.replace(',', '.'));
  if (ia >= 0 && ib >= 0) return ia - ib; if (!isNaN(na) && !isNaN(nb)) return na - nb; return 0; });

// Si todas las variantes tienen dos partes (talla y color), devuelve la cuadrícula; si no, null.
export function rejilla(vars) {
  if (!Array.isArray(vars) || vars.length < 2) return null;
  const ps = vars.map(v => partes(v.n));
  if (ps.some(x => x.length !== 2)) return null;
  // Qué lado es la talla: el que más se parece a una talla.
  const a = ps.filter(x => ES_TALLA.test(x[0])).length, b = ps.filter(x => ES_TALLA.test(x[1])).length;
  const it = a >= b ? 0 : 1, ic = 1 - it;
  const tallas = ordenTallas([...new Set(ps.map(x => x[it]))]), colores = [...new Set(ps.map(x => x[ic]))];
  if (tallas.length < 1 || colores.length < 1 || tallas.length * colores.length < 2) return null;
  const mapa = {}; vars.forEach((v, i) => { mapa[ps[i][ic] + '\u0000' + ps[i][it]] = v; });
  return { tallas, colores, de: (c, t) => mapa[c + '\u0000' + t] || null };
}

// ---------- al vender: primero el color, después la talla ----------
export function ElegirTallaColor({ p, g, precio, verQ, onElegir }) {
  const conInv = p.q != null, hay = v => !conInv || (v && (v.q || 0) > 0);
  const primero = g.colores.find(c => g.tallas.some(t => hay(g.de(c, t)))) || g.colores[0];
  const [c, setC] = useState(primero);
  const [t, setT] = useState(() => g.tallas.find(t => hay(g.de(primero, t))) || '');
  const v = t ? g.de(c, t) : null, ok = v && hay(v);
  return html`<div class="pila" style="gap:8px">
    <b style="font-size:14px">Color</b>
    <div class="chips">${g.colores.map(x => { const alguna = g.tallas.some(tt => hay(g.de(x, tt))); return html`<button type="button" key=${x} class=${'chip toca' + (c === x ? ' on' : '') + (alguna ? '' : ' off')} onClick=${() => { setC(x); if (!hay(g.de(x, t))) setT(g.tallas.find(tt => hay(g.de(x, tt))) || ''); }}><${Punto} c=${x} />${x}</button>`; })}</div>
    <b style="font-size:14px;margin-top:6px">Talla</b>
    <div class="chips">${g.tallas.map(x => { const vv = g.de(c, x), si = vv && hay(vv); return html`<button type="button" key=${x} class=${'chip toca' + (t === x ? ' on' : '') + (si ? '' : ' off')} disabled=${!vv} onClick=${() => setT(x)}>${x}</button>`; })}</div>
    <div class="tarjeta fila" style="box-shadow:none;background:var(--fill2);margin-top:6px;gap:8px"><span class="sub crece">${c}${t ? ' · ' + t : ''} · ${!v ? 'elige la talla' : !conInv ? 'disponible' : ok ? 'quedan ' + verQ(v.q || 0) : 'agotada'}</span><b class="num">${precio(v)}</b></div>
    <button type="button" class=${'btn toca' + (ok ? '' : ' apagado')} disabled=${!ok} onClick=${() => ok && onElegir(v.id)}>${ok ? 'Agregar al pedido' : v ? 'Agotada' : 'Elige la talla'}</button>
  </div>`;
}

// ---------- en el producto: “Hay por color y talla” y armar las combinaciones ----------
// vars: las variantes del formulario ({ id, n, q, p, cod } con q como texto). nueva(n): una variante vacía con ese nombre.
export function RejillaEditor({ vars, setVars, nueva, inv }) {
  const g = rejilla(vars);
  const [agregar, setAgregar] = useState('');
  const [txt, setTxt] = useState('');
  if (!g) return null;
  const idx = v => vars.findIndex(x => x.id === v.id);
  const ponQ = (v, q) => setVars(vs => vs.map(x => x.id === v.id ? Object.assign({}, x, { q }) : x));
  const listo = () => {
    const n = txt.trim(); if (!n) { setAgregar(''); return; }
    const nuevas = agregar === 't' ? (g.tallas.includes(n) ? [] : g.colores.map(c => nueva(nombreVar(n, c)))) : (g.colores.includes(n) ? [] : g.tallas.map(t => nueva(nombreVar(t, n))));
    setVars(vs => vs.concat(nuevas)); setTxt(''); setAgregar('');
  };
  const num = s => parseFloat(String(s || '').replace(',', '.')) || 0;
  return html`<div class="tarjeta pila rejilla-tallas" style="box-shadow:none;background:var(--fill2);gap:10px">
    <div class="fila" style="gap:8px"><b class="crece" style="font-size:14px">Hay por color y talla</b>
      <button type="button" class="btn2 chico acento toca" onClick=${() => { setAgregar(agregar ? '' : 't'); setTxt(''); }}><${Icono} n="mas1" t=${14} g=${2.4} />Agregar</button></div>
    ${agregar && html`<div class="pila entra" style="gap:8px">
      <div class="segmento" style="width:100%">${[['t', 'Otra talla'], ['c', 'Otro color']].map(o => html`<button type="button" style="flex:1" class=${agregar === o[0] ? 'on' : ''} onClick=${() => setAgregar(o[0])}>${o[1]}</button>`)}</div>
      <div class="fila" style="gap:8px"><input type="text" class="crece" value=${txt} placeholder=${agregar === 't' ? 'Ej.: XL o 36' : 'Ej.: Rojo'} aria-label=${agregar === 't' ? 'Talla nueva' : 'Color nuevo'} autocomplete="off" onInput=${e => setTxt(e.target.value)} onKeyDown=${e => { if (e.key === 'Enter') { e.preventDefault(); listo(); } }} />
        <button type="button" class="btn2 chico lleno toca" onClick=${listo}>Listo</button></div></div>`}
    <div class="mat-tallas" style=${{ gridTemplateColumns: '78px repeat(' + g.tallas.length + ', minmax(44px, 1fr))' }}>
      <span></span>${g.tallas.map(t => html`<span key=${'t' + t} class="mt-t">${t}</span>`)}
      ${g.colores.map(c => html`<span key=${'c' + c} class="mt-c"><${Punto} c=${c} /><span class="corta">${c}</span></span>${g.tallas.map(t => { const v = g.de(c, t);
        if (!v) return html`<button type="button" key=${c + t} class="mt-falta toca" aria-label=${'Agregar ' + t + ' ' + c} onClick=${() => setVars(vs => vs.concat([nueva(nombreVar(t, c))]))}>+</button>`;
        const q = num(v.q);
        return inv ? html`<input key=${c + t} class=${'num mt-q' + (q <= 0 ? ' cero' : q < 2 ? ' bajo' : '')} type="text" inputmode="numeric" value=${v.q} placeholder="0" aria-label=${'Cantidad ' + t + ' ' + c} onInput=${e => ponQ(v, e.target.value)} />`
          : html`<span key=${c + t} class="mt-q si"><${Icono} n="check" t=${14} g=${2.6} /></span>`; })}`)}
    </div>
    <span class="sub faint" style="font-size:12px;line-height:1.4">${inv ? 'Escribe cuántas hay de cada una. En coral lo agotado, en ámbar lo que queda poco.' : 'Cada combinación se elige al vender.'} El precio y el código de cada una están en “Ver una por una”.</span>
  </div>`;
}

// Armar tallas × colores desde cero.
export function CrearTallasColores({ nueva, onListo }) {
  const [ts, setTs] = useState(['S', 'M', 'L']), [cs, setCs] = useState(['Negro', 'Blanco']);
  const [ot, setOt] = useState(''), [oc, setOc] = useState('');
  const alterna = (l, set, x) => set(l.includes(x) ? l.filter(y => y !== x) : l.concat([x]));
  const sumar = (l, set, x, limpiar) => { const n = x.trim(); if (n && !l.includes(n)) set(l.concat([n])); limpiar(''); };
  const tallas = TALLAS_COMUNES.concat(ts.filter(x => !TALLAS_COMUNES.includes(x))), colores = COLORES_COMUNES.concat(cs.filter(x => !COLORES_COMUNES.includes(x)));
  const n = ts.length * cs.length;
  return html`<div class="tarjeta pila entra" style="box-shadow:none;background:var(--fill2);gap:8px">
    <b style="font-size:14px">Tallas</b>
    <div class="chips">${tallas.map(x => html`<button type="button" key=${x} class=${'chip chico toca' + (ts.includes(x) ? ' on' : '')} onClick=${() => alterna(ts, setTs, x)}>${x}</button>`)}</div>
    <div class="fila" style="gap:8px"><input type="text" class="crece" value=${ot} placeholder="Otra talla (ej.: 36)" aria-label="Otra talla" autocomplete="off" onInput=${e => setOt(e.target.value)} onKeyDown=${e => { if (e.key === 'Enter') { e.preventDefault(); sumar(ts, setTs, ot, setOt); } }} /><button type="button" class="btn2 chico toca" onClick=${() => sumar(ts, setTs, ot, setOt)}>Sumar</button></div>
    <b style="font-size:14px;margin-top:4px">Colores</b>
    <div class="chips">${colores.map(x => html`<button type="button" key=${x} class=${'chip chico toca' + (cs.includes(x) ? ' on' : '')} onClick=${() => alterna(cs, setCs, x)}><${Punto} c=${x} />${x}</button>`)}</div>
    <div class="fila" style="gap:8px"><input type="text" class="crece" value=${oc} placeholder="Otro color" aria-label="Otro color" autocomplete="off" onInput=${e => setOc(e.target.value)} onKeyDown=${e => { if (e.key === 'Enter') { e.preventDefault(); sumar(cs, setCs, oc, setOc); } }} /><button type="button" class="btn2 chico toca" onClick=${() => sumar(cs, setCs, oc, setOc)}>Sumar</button></div>
    <button type="button" class=${'btn2 lleno toca' + (n ? '' : ' apagado')} style="min-height:46px;margin-top:4px" disabled=${!n} onClick=${() => onListo(cs.flatMap(c => ordenTallas(ts).map(t => nueva(nombreVar(t, c)))))}>Crear ${n} ${n === 1 ? 'combinación' : 'combinaciones'}</button>
  </div>`;
}
