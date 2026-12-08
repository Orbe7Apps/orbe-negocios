// Vender (teléfono) y Caja (computadora). En la computadora: lector de códigos, F12 cobra, Esc vacía.
import { html, useState, useEffect, useRef } from '../lib/preact-htm.js';
import { useApp } from '../ctx.js';
import { BotonAyuda } from '../ayuda.js';
import { Frase } from '../guias.js';
import { Icono, avisar, TONOS, hora, FotoProd, DibujoProd, CabezaPegada, volarAlCarro } from '../ui.js';
import { CatalogoVacio } from './empezar.js';
import { estadoNube, estadoPlan } from '../nube.js';
import { leer, resumen, inicioDia, listaProductos, sigNumero, porCodigo, promosVigentes, promoAplica, guardarProducto, marcarCotizacion, numeroCot, apartadas } from '../datos.js';
import { nuevoCarrito, lineasDe, cuantos, porPeso, fraccion, verQ, existencia, llevaDe } from '../carrito.js';
import { guardarCarritoMesa, nombreCuenta } from './mesas.js';
import { FilaMov, ventasYAbonos } from './hojas.js';
import { ChipTasa } from './tasas.js';
import { FiltroGrupos, filtrarGrupo, textosProducto, grupoDe, colorGrupo, suaveGrupo, iniciales2, tonoProd } from './grupos.js';
import { buscar as buscarEn, parecidos } from '../buscar.js';
import { Reparto, Monto, color } from '../graficos.js';

// Impuestos: cada producto puede tener su tasa (general, reducida o exento). Se suman por tasa.
export const tasaGeneral = (neg, P) => neg.taxGen != null ? neg.taxGen : P.tax[1];
export function totales(items, neg, P) {
  const sub = items.reduce((a, it) => a + it.q * it.p, 0), gen = tasaGeneral(neg, P);
  if (!neg.taxOn) return { sub, imp: 0, total: sub, txt: '', desglose: [] };
  const grupos = {}; items.forEach(it => { const r = it.imp != null ? it.imp : gen; grupos[r] = (grupos[r] || 0) + it.q * it.p; });
  const tasas = Object.keys(grupos).map(Number).sort((a, b) => b - a);
  if (tasas.every(r => !r)) return { sub, imp: 0, total: sub, txt: '', desglose: [] };
  let imp = 0;
  const desglose = tasas.map(r => { const base = grupos[r], i = r ? (neg.taxIncl ? base - base / (1 + r / 100) : base * r / 100) : 0; imp += i; return { r, base, imp: i }; });
  const lista = tasas.map(r => r ? r + ' %' : 'exento').join(', ');
  return { sub, imp, total: neg.taxIncl ? sub : sub + imp, txt: (neg.taxIncl ? 'Incluye ' : '+ ') + P.tax[0] + ' ' + lista, desglose };
}

let carritoGuardado = nuevoCarrito();
// Cotización que se está convirtiendo en venta: al cobrar queda “aceptada”.
let cotEnVenta = null;
// Tutoriales: se guarda la venta que había y, al terminar la práctica, se deja tal cual estaba.
export const tomarCarrito = () => ({ cart: carritoGuardado, cot: cotEnVenta });
export function ponerCarrito(x) { carritoGuardado = x && x.cart ? x.cart : nuevoCarrito(); cotEnVenta = x ? x.cot || null : null; window.dispatchEvent(new Event('orbe-carrito')); }
export function cargarCotizacion(c) { carritoGuardado = JSON.parse(JSON.stringify(c.cart || nuevoCarrito())); cotEnVenta = c.id; }
// Precios de hoy fijos en la lista (así la cotización respeta lo que se le dijo al cliente aunque el precio cambie).
export function carritoConPrecios(cart, prods) {
  const meta = Object.assign({}, cart.meta);
  Object.keys(cart.q).forEach(k => {
    if ((cart.libres || {})[k] || (meta[k] && meta[k].pm != null)) return;
    const [pid, vid] = k.split('~'), p = prods.find(x => x.id === pid); if (!p) return;
    const v = vid && Array.isArray(p.vars) ? p.vars.find(x => x.id === vid) : null;
    meta[k] = Object.assign({}, meta[k], { pm: v && v.p > 0 ? v.p : p.p });
  });
  return JSON.parse(JSON.stringify(Object.assign({}, cart, { meta })));
}

// mesa: la cuenta de una mesa (restaurante). Se usa la misma pantalla de Pedido para agregar a la mesa:
// el carrito es el de la mesa (se guarda en ella), sin cotizar ni vaciar; “Listo” vuelve a la mesa.
// lleva: elegir “Lo que lleva” un producto (harina, huevos…) con esta misma pantalla. Cada ficha muestra su costo,
// la barra dice cuánto te cuesta y “Listo” vuelve al producto. { pid, n, ll, onListo(ll), onVolver }.
// para: elegir los productos de una orden o una cotización con esta misma pantalla (sin la lupa).
// { modo: 'orden' | 'cot', titulo, cart, onListo({ cart, items, tt }), onVolver }. “Listo” vuelve a la orden;
// en la cotización “Siguiente” abre la hoja de cliente y vigencia. editar: cambiar los productos de una cotización ya hecha
// (“Listo · volver a la cotización”).
export function Vender({ mesa, onListo, lleva, para } = {}) {
  const { S, P, T, D, tel, abrir, ir, suc, puede } = useApp();
  const [cartNormal, setCartRaw] = useState(carritoGuardado);
  const llRef = useRef(null);
  if (lleva && !llRef.current) llRef.current = Object.assign(nuevoCarrito(), { q: (lleva.ll || []).reduce((o, z) => Object.assign(o, { [z.k]: z.q }), {}) });
  if (para && !llRef.current) llRef.current = JSON.parse(JSON.stringify(Object.assign(nuevoCarrito(), para.cart || {})));
  const [cartLl, setCartLl] = useState(llRef.current);
  const deMesa = () => { const cu = mesa && (leer().cuentas || []).find(x => x.id === mesa.id); return (cu && cu.cart) || nuevoCarrito(); };
  // El carrito más reciente (el escáner suma entre lecturas; en la mesa puede cambiar desde la hoja de notas).
  const actual = () => lleva || para ? llRef.current : mesa ? deMesa() : carritoGuardado;
  const cart = lleva || para ? cartLl : mesa ? deMesa() : cartNormal;
  const setCart = c => { if (lleva || para) { llRef.current = c; setCartLl(c); return; } if (mesa) { guardarCarritoMesa(mesa.id, c); return; } carritoGuardado = c; setCartRaw(c); };
  const vaciar = () => { if (mesa || lleva || para) return; cotEnVenta = null; setCart(nuevoCarrito()); };
  useEffect(() => { const f = () => setCartRaw(carritoGuardado); window.addEventListener('orbe-carrito', f); return () => window.removeEventListener('orbe-carrito', f); }, []);
  const [q, setQ] = useState('');
  const [grupo, setGrupo] = useState('');
  // Si solo hay servicios (p. ej. “Otro servicio” con inventario encendido), abre en Servicios.
  const [clase, setClase] = useState(() => { const ps = listaProductos(), serv = p => p.q == null && !(p.per && T.mod('personalizados')); return ps.length && ps.every(serv) ? 'serv' : 'prod'; });
  const lector = useRef(null);
  // Celular: la tarjeta del carrito queda debajo del catálogo; mientras no se ve, una barra flotante lleva el total y “Cobrar”.
  const tarjetaCarro = useRef(null);
  const [carroVisto, setCarroVisto] = useState(false);
  useEffect(() => {
    if (!tel || !tarjetaCarro.current || !window.IntersectionObserver) return;
    const io = new IntersectionObserver(([e]) => setCarroVisto(e.isIntersecting), { rootMargin: '0px 0px -90px 0px' });
    io.observe(tarjetaCarro.current); return () => io.disconnect();
  }, [tel]);
  // Para “Lo que lleva” no sale el mismo producto, ni lo que se arma ni lo que ya lleva otras cosas.
  const prods = lleva ? listaProductos().filter(p => p.id !== lleva.pid && !p.per && !llevaDe(p)) : listaProductos();
  // Líneas con variante, peso, promociones y descuentos ya aplicados.
  const lin = lineasDe(cart, prods), { ahorro, descGlobal, descTxt } = lin;
  // Eligiendo lo que lleva: cada línea vale su costo (lo que te cuesta), sin promociones ni descuentos.
  const items = lleva ? lin.items.map(it => { const p0 = prods.find(p => p.id === it.pid), x = Object.assign({}, it, { p: (p0 && p0.c) || 0 }); delete x.pLista; delete x.promo; delete x.desc; return x; }) : lin.items;
  // Lo que lleva cuenta cosas distintas (4 huevos y harina son 2 cosas).
  const n = lleva ? items.length : cuantos(items);
  const tt = lleva ? { total: items.reduce((a, it) => a + it.q * it.p, 0), txt: '', imp: 0 } : totales(items, S.negocio, P);
  const total = lleva ? Math.round(tt.total * 100) / 100 : D.redondo(tt.total);
  const cantEn = (c, k) => (c.q[k] || 0);
  // Cambiar la cantidad de una línea (siempre sobre el carrito más reciente: el escáner suma entre lecturas).
  const ponCant = (k, x) => {
    const c0 = actual(), qs = Object.assign({}, c0.q), meta = Object.assign({}, c0.meta);
    // En la mesa: lo que ya se mandó a cocina solo lo quita quien puede anular (sale como anulado en la próxima comanda).
    if (mesa) { const cu = (leer().cuentas || []).find(y => y.id === mesa.id), e = cu && cu.env ? cu.env[k] || 0 : 0; if (x < e - 1e-9 && !puede('anular')) { avisar('Ya se mandó a cocina. Quitarlo necesita el permiso de anular'); return; } }
    if (x > 0) qs[k] = Math.round(x * 1000) / 1000; else { delete qs[k]; delete meta[k]; }
    setCart(Object.assign({}, c0, { q: qs, meta }));
  };
  // Sumar: si tiene variantes se elige cuál; si se vende por peso se pide cuánto.
  // Personalizado (torta de varios pisos, arreglo…): se arma en su hoja y entra como una línea con sus piezas.
  const armar = p => abrir('armar', { pid: p.id, onAgregar: linea => {
    const k = 'libre:' + Date.now().toString(36), c0 = actual();
    setCart(Object.assign({}, c0, { q: Object.assign({}, c0.q, { [k]: 1 }), libres: Object.assign({}, c0.libres || {}, { [k]: linea }) }));
  } });
  const esArmable = p => p && p.per && T.mod('personalizados');
  const sumar = (p, d = 1, vid, cant) => {
    if (!p) return false;
    if (d > 0 && esArmable(p)) { armar(p); return false; }
    if (d > 0 && Array.isArray(p.vars) && p.vars.length && !vid) { abrir('variante', { pid: p.id, onElegir: v => sumar(p, 1, v) }); return false; }
    const k = vid ? p.id + '~' + vid : p.id, ya = cantEn(actual(), k);
    if (d > 0 && porPeso(p) && cant == null) { abrir('cantidad', { pid: p.id, vid, q: ya, costo: !!lleva, onListo: x => ponCant(k, x) }); return false; }
    // Sin inventario (servicios, independientes): la existencia no frena la venta.
    // Lo que lleva un producto no frena por existencia (todavía no se vende).
    const suma = cant != null ? cant : fraccion(p) ? d * fraccion(p) : d, hay0 = T.inv && T.mod('inventario') && !lleva && !para && !llevaDe(p) ? existencia(p, vid) : null;
    // Lo apartado para encargos (piezas de personalizados) no se vende por error.
    const hay = hay0 != null && !vid && p.pz ? Math.max(0, hay0 - (apartadas()[p.id] || 0)) : hay0;
    if (suma > 0 && hay != null && ya + suma > hay + 1e-9) { avisar(hay <= 0 ? p.n + ': agotado' : 'Solo quedan ' + verQ(hay, p.u) + ' de ' + p.n); return false; }
    ponCant(k, ya + suma);
    return true;
  };
  // Desde el escáner: con variante o con el peso de la etiqueta de la balanza.
  const sumarEscaneado = (p, vid, peso) => sumar(p, 1, vid, peso != null ? peso : (porPeso(p) ? undefined : 1));
  // Servicio o cargo: uno guardado, uno nuevo que se guarda en la lista o uno solo para esta venta.
  const cargo = () => abrir('cargo', {
    onProducto: (p, precio) => { const ok = sumar(p, 1); if (ok && precio != null) { const c0 = actual(); setCart(Object.assign({}, c0, { meta: Object.assign({}, c0.meta, { [p.id]: { pm: precio } }) })); } },
    onNuevo: (nombre, precio, guardar) => {
      if (guardar) { const pid = guardarProducto({ n: nombre, ab: iniciales2(nombre), p: precio, c: 0, q: null, min: 0, dur: 0 }); const c0 = actual(); setCart(Object.assign({}, c0, { q: Object.assign({}, c0.q, { [pid]: 1 }) })); avisar(nombre + ' guardado y agregado'); return; }
      const k = 'libre:' + Date.now().toString(36), c0 = actual();
      setCart(Object.assign({}, c0, { q: Object.assign({}, c0.q, { [k]: 1 }), libres: Object.assign({}, c0.libres || {}, { [k]: { n: nombre, p: precio } }) }));
    }
  });
  const cobrar = () => {
    if (lleva) { const c0 = actual(); lleva.onListo(Object.keys(c0.q).filter(k => c0.q[k] > 0).map(k => ({ k, q: c0.q[k] }))); return; }
    if (mesa) { onListo && onListo(); return; }
    if (para) { if (para.modo === 'cot' && !n) { avisar('Toca lo que quiere el cliente'); return; } para.onListo({ cart: actual(), items, tt }); return; }
    if (!n) return;
    // Suscripción vencida: la venta no se guardaría en la nube. Se manda a pagar.
    const ep = S.negocio.nubeId ? estadoPlan(estadoNube().plan) : null;
    if (ep && (ep.k === 'vencida' || ep.k === 'suspendida')) { avisar('Tu suscripción venció: renuévala en Más → Mi suscripción'); ir('mas'); return; }
    const cot = cotEnVenta;
    abrir('cobrar', { items, tt, onListo: () => { if (cot) { marcarCotizacion(cot, 'aceptada'); avisar('Cotización vendida'); } vaciar(); } });
  };
  const cotizar = () => { if (n) abrir('cotizar', { items, tt, cart: carritoConPrecios(cart, prods), onListo: () => vaciar() }); };
  const cotActual = cotEnVenta && (S.cotizaciones || []).find(c => c.id === cotEnVenta);
  useEffect(() => {
    if (tel) return;
    const tecla = e => {
      if (document.querySelector('.hoja')) return;
      if (e.key === 'F12') { e.preventDefault(); cobrar(); }
      if (e.key === 'F1') { e.preventDefault(); lector.current && lector.current.focus(); }
      if (e.key === 'Escape' && para) { e.preventDefault(); para.onVolver(); }
      if (e.key === 'Escape' && n && !mesa && !lleva && !para) { vaciar(); avisar('Venta vaciada'); }
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });
  // Búsqueda tolerante (acentos, errores de tipeo, plurales) dentro del grupo elegido.
  // Tienda con servicios (mano de obra, instalación…): productos y servicios van separados; al buscar se encuentra todo.
  // Un personalizado (se arma a la medida) va con los productos aunque no lleve existencia.
  const esServ = p => p.q == null && !esArmable(p);
  // Con inventario, las pestañas Productos / Servicios salen siempre (aunque una esté en 0), como la maqueta.
  const nServ = T.inv ? prods.filter(esServ).length : 0, conServ = T.inv && prods.length > 0;
  const deClase = conServ && !q.trim() ? prods.filter(p => clase === 'serv' ? esServ(p) : !esServ(p)) : prods;
  const Clases = conServ ? html`<div class="segmento ancho entra" role="tablist" aria-label="Productos o servicios">${[['prod', 'Productos', prods.length - nServ], ['serv', 'Servicios', nServ]].map(c => html`<button type="button" role="tab" aria-selected=${clase === c[0] ? 'true' : 'false'} class=${'toca' + (clase === c[0] ? ' on' : '')} onClick=${() => { setClase(c[0]); setGrupo(''); }}>${c[1]} <span class="faint num">${c[2]}</span></button>`)}</div>` : null;
  const enGrupo = filtrarGrupo(deClase, S, grupo);
  const visibles = q.trim() ? buscarEn(enGrupo, q, textosProducto(S)) : enGrupo;
  const sugeridos = q.trim() && !visibles.length ? parecidos(prods, q, textosProducto(S)) : [];
  // Enter (o el lector de códigos): primero el código exacto, si no lo más parecido.
  const buscar = e => {
    if (e.key !== 'Enter') return;
    const t = q.trim(); if (!t) return;
    const hit = porCodigo(t);
    if (hit) { if (sumar(hit.p, 1, hit.vid, hit.q != null ? hit.q : undefined) !== false) avisar('Leído: ' + hit.p.n + (hit.q != null ? ' · ' + verQ(hit.q, hit.p.u) : '')); setQ(''); return; }
    const p = visibles[0];
    if (p) { sumar(p); avisar('Leído: ' + p.n); setQ(''); } else avisar('No encontré “' + q + '”');
  };

  const Sugerencias = q.trim() && !visibles.length ? html`<div class="pila entra" style="gap:8px"><span class="sub">No encontré “${q}”${grupo ? ' en este grupo' : ''}. ${sugeridos.length ? '¿Quisiste decir…?' : ''}</span>
    <div class="chips">${sugeridos.map(p => html`<button type="button" class="chip toca" onClick=${() => { sumar(p); setQ(''); avisar('Agregado: ' + p.n); }}>${p.n}</button>`)}${grupo ? html`<button type="button" class="chip chico toca" onClick=${() => setGrupo('')}>Buscar en todo</button>` : null}</div></div>` : null;
  const enCarrito = p => Object.keys(cart.q).filter(k => k === p.id || k.startsWith(p.id + '~')).reduce((a, k) => a + (porPeso(p) ? 1 : cart.q[k]), 0);
  // Sin productos todavía: la guía para agregarlos (o cobrar un cargo suelto con “+ Servicio o cargo”).
  // Celular (rediseño): tarjeta con un cuadro arriba (la foto o las iniciales en el color suave de su grupo), nombre y precio.
  const cuadro = p => { const g = grupoDe(S, p); return p.foto ? html`<span class="prod-img foto"><img src=${p.foto} alt="" draggable="false" loading="lazy" /></span>`
    : html`<span class="prod-img" style=${g ? { background: suaveGrupo(g, 16), color: colorGrupo(g) } : null}>${DibujoProd(p, 34, true, g)}</span>`; };
  const detalle = p => [p.dur ? (p.dur >= 60 ? p.dur / 60 + ' h' : p.dur + ' min') : '', p.vars && p.vars.length ? p.vars.length + ' opciones' : '', fraccion(p) && !porPeso(p) ? 'por ' + p.u : ''].filter(Boolean).join(' · ');
  const Grilla = !prods.length ? html`<${CatalogoVacio} donde="vender" />` : html`<div class=${'productos' + (tel ? ' dos' : '')}>${visibles.map((p, i) => { const c = enCarrito(p), ag = T.inv && p.q === 0 && !lleva && !llevaDe(p), det = detalle(p); return html`
    <button type="button" key=${p.id} data-pid=${p.id} data-directo=${!esArmable(p) && !(Array.isArray(p.vars) && p.vars.length) && !porPeso(p) ? '1' : undefined} class=${'prod tarj toca entra' + (c ? ' on' : '') + (ag ? ' agotado' : '')} style=${{ '--i': i, color: 'var(--ink)' }} onClick=${e => { const ok = sumar(p); if (ok && tel) volarAlCarro(e.currentTarget); }} aria-label=${'Agregar ' + p.n + (ag ? ' (agotado)' : '')}>
      ${cuadro(p)}
      ${c ? html`<span class="cant" key=${c}>${verQ(c)}</span>` : esArmable(p) ? html`<span class="armar-chip">Armar</span>` : ag ? html`<span class="tg-agot">Agotado</span>` : null}
      ${promosVigentes().some(x => promoAplica(x, p)) && html`<span class="promo-chip">Promo</span>`}
      <b class="prod-n">${p.n}</b>
      ${det || (T.inv && p.q == null && !esArmable(p) && (!conServ || q.trim())) ? html`<small class="prod-det">${T.inv && p.q == null && !esArmable(p) && (!conServ || q.trim()) ? html`<span class="servicio-chip">Servicio</span> ` : ''}${det}</small>` : null}
      <span class="prod-pr num">${lleva ? D.m(p.c || 0) : esArmable(p) ? html`<small>Precio variable</small>` : D.m(p.p)}${porPeso(p) ? html` <small>/ ${p.u}</small>` : lleva ? html` <small>c/u</small>` : ''}</span>
    </button>`; })}</div>`;

  const editar = it => lleva ? (it.u && abrir('cantidad', { pid: it.pid, vid: it.vid, q: it.q, costo: true, onListo: x => ponCant(it.k, x) })) : mesa ? abrir('mesaNota', { id: mesa.id, k: it.k }) : abrir('linea', { k: it.k, it, onCant: x => ponCant(it.k, x), onMeta: m => { const c0 = actual(); setCart(Object.assign({}, c0, { meta: Object.assign({}, c0.meta, { [it.k]: m }) })); } });
  const Lineas = html`<div class="lista lineas" style="min-height:${tel ? 0 : 120}px">${items.length ? items.map(it => { const p0 = prods.find(p => p.id === it.pid); return html`<div class="item entra" key=${it.k}>
    <button type="button" class="crece linea-btn" onClick=${() => editar(it)} aria-label=${'Cambiar ' + it.n}><b class="corta" style="font-size:14px;font-weight:600">${it.n}</b>
      <span class="sub faint num">${it.pLista != null ? html`<s>${D.m(it.pLista)}</s> ` : ''}${D.m(it.p)}${it.u ? ' / ' + it.u : ' c/u'}${it.promo ? html` · <span class="promo-txt">${it.promo}</span>` : it.desc ? html` · <span class="promo-txt">-${it.desc} %</span>` : ''}</span></button>
    <span class="fila" style="gap:4px">
      ${it.u ? html`<button type="button" class="btn2 chico toca num" onClick=${() => abrir('cantidad', { pid: it.pid, vid: it.vid, q: it.q, onListo: x => ponCant(it.k, x) })}>${verQ(it.q, it.u)}</button>`
        : html`<button type="button" class="icono-btn chico toca" style="width:30px;height:30px" aria-label=${'Quitar uno de ' + it.n} onClick=${() => ponCant(it.k, it.q - (it.fr || 1))}><${Icono} n="menos1" t=${14} g=${2.6} /></button>
      <b class="num" style="min-width:24px;text-align:center">${verQ(it.q)}</b>
      <button type="button" class="icono-btn chico toca" style="width:30px;height:30px" aria-label=${'Agregar uno de ' + it.n} onClick=${() => p0 ? sumar(p0, 1, it.vid, it.fr || 1) : ponCant(it.k, it.q + 1)}><${Icono} n="mas1" t=${14} g=${2.6} /></button>`}
    </span>
    <b class="num" style="min-width:76px;text-align:right">${D.m(it.q * it.p)}</b>
  </div>`; }) : html`<p class="vacio">${tel ? 'Toca lo que vas a ' + (T.inv ? 'vender' : 'cobrar') + '.' : 'Pasa el lector o toca un producto. Cada lectura suma uno.'}</p>`}</div>`;

  const BotonCargo = puede('vender') && !lleva ? html`<button type="button" class="enlace-tasa toca" style="align-self:center" onClick=${cargo}>+ Servicio o cargo</button>` : null;
  const Total = html`<div class="fila" style="align-items:flex-end">
    <span class="crece" style="display:flex;flex-direction:column;gap:1px"><span class="sub">${lleva ? 'Te cuesta · ' + n + (n === 1 ? ' cosa' : ' cosas') : html`Total · ${n} ${n === 1 ? (T.inv ? 'producto' : 'servicio') : (T.inv ? 'productos' : 'servicios')}`}</span><b class="num" style="font-size:28px;letter-spacing:-0.02em">${D.m(total)}</b>
      ${D.dual && n ? D.bs(total).map((x, i, a) => html`<span class=${'sub num' + (i ? ' faint' : '')} key=${x.n}>${x.t}${a.length > 1 ? html` <span class="bs-n">${i ? x.n : 'con ' + x.n}</span>` : ''}</span>`) : null}${tt.txt && n ? html`<span class="sub faint num">${tt.txt}: ${D.m(tt.imp)}</span>` : null}
      ${ahorro > 0.004 && n ? html`<span class="sub num in entra" style="font-weight:600">Ahorra ${D.m(ahorro)}${descGlobal > 0 ? ' · descuento ' + (descTxt || D.m(descGlobal)) : ''}</span>` : null}</span>
    ${n && !lleva && !(para && para.modo === 'orden') ? html`<span class="fila" style="gap:6px">${puede('descuentos') && html`<button type="button" class=${'btn2 chico toca' + (cart.desc ? ' acento' : '')} onClick=${() => abrir('descuento', { desc: cart.desc, sub: items.reduce((a, it) => a + it.q * it.p, 0) + descGlobal, onListo: dd => setCart(Object.assign({}, actual(), { desc: dd })) })}><${Icono} n="porciento" t=${13} />Descuento</button>`}${!mesa && !para && html`<button type="button" class="btn2 chico toca" onClick=${vaciar}>Vaciar${tel ? '' : html` <span class="tecla">Esc</span>`}</button>`}</span>` : null}
  </div>`;

  const esCot = para && para.modo === 'cot';
  const BotonCobrar = para ? html`<button type="button" class=${'btn toca crece' + (esCot && !n ? ' apagado' : '')} onClick=${cobrar}><${Icono} n=${esCot ? 'doc' : 'check'} t=${18} g=${2.6} />${esCot ? (!n ? 'Toca lo que quiere el cliente' : para.editar ? 'Listo · volver a la cotización' : 'Siguiente · cliente y vigencia') : 'Listo · volver a la orden'}</button>`
    : lleva ? html`<button type="button" class="btn toca crece" onClick=${cobrar}><${Icono} n="check" t=${18} g=${2.6} />Listo · volver a ${lleva.n || 'el producto'}</button>` : mesa ? html`<button type="button" class="btn toca crece" onClick=${cobrar}><${Icono} n="check" t=${18} g=${2.6} />Listo · volver a ${nombreCuenta(mesa)}</button>` : html`<button type="button" data-tour="cobrar" class=${'btn toca crece' + (n ? '' : ' apagado')} onClick=${cobrar}>${n ? 'Cobrar ' + D.m(total) : 'Agrega ' + (T.inv ? 'productos' : 'servicios')}${!tel && n ? html` <span class="tecla" style="color:#fff;border-color:rgba(255,255,255,.4)">F12</span>` : null}</button>`;
  // Con cotizaciones: “Cotizar” al lado de cobrar (guarda la lista con precios para mandarla al cliente).
  const Boton = html`${cotActual && html`<div class="aviso-plan ambar entra"><${Icono} n="doc" t=${16} /><span class="crece">Vendiendo la cotización ${numeroCot(cotActual)}</span><button type="button" class="btn2 chico toca" onClick=${vaciar}>Quitar</button></div>`}
    ${T.mod('cotizaciones') && n > 0 && !cotActual && !mesa && !lleva && !para ? html`<div class="fila" style="gap:8px"><button type="button" data-guia="cotizar" class="btn2 toca" style="min-height:56px;border-radius:28px;padding:0 18px;flex:none" onClick=${cotizar}><${Icono} n="doc" t=${16} />Cotizar</button>${BotonCobrar}</div>` : BotonCobrar}`;

  // La frase de arriba: cuánto llevas hoy o, con algo en la venta, cuánto va esta.
  const hoyR = resumen(inicioDia(Date.now()), Date.now() + 1, suc), cosa = T.inv ? 'producto' : 'servicio';
  const FraseVender = !prods.length ? null : html`<${Frase}><span>${!prods.length ? html`Agrega tu primer ${cosa} y aquí lo ${T.inv ? 'vendes' : 'cobras'} con un toque.`
    : n ? html`En esta venta: <b>${items.length} ${items.length === 1 ? cosa : cosa + 's'}</b> por <b class="v num">${D.m(total)}</b>${D.dual ? html` <span class="num">(${D.st(total)})</span>` : ''}.`
    : hoyR.n ? html`Hoy llevas <b class="v num">${D.m(hoyR.total)}</b> en ${hoyR.n} ${hoyR.n === 1 ? 'venta' : 'ventas'}. Toca lo que se lleva para empezar otra.`
    : html`Aún no hay ventas hoy. Toca lo que se lleva para empezar.`}</span>${tel && D.dual ? html` <${ChipTasa} chico />` : null}</${Frase}>`;

  // Celular: buscador, Productos/Servicios y grupos arriba (quedan pegados); debajo “Toca lo que se lleva” con la tasa de tus precios.
  const nf2 = x => new Intl.NumberFormat(P.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(x);
  const nombreLl = lleva && (lleva.n || 'Este producto');
  const queEs = para ? (para.modo === 'cot' ? 'esta cotización' : 'esta orden') : T.vender === 'Pedido' ? 'este pedido' : 'esta venta';
  const Pista = !prods.length ? null : lleva ? html`<p class="pedido-pista entra">${n ? html`<span><b>${nombreLl}</b> lleva <b>${n} ${n === 1 ? 'cosa' : 'cosas'}</b> · te cuesta <b class="num">${D.m(total)}</b></span>` : html`<span>Toca lo que lleva <b>${nombreLl}</b>.</span>`}</p>`
    : html`<p class="pedido-pista entra">${n ? html`<span>En ${queEs}: <b>${n} ${n === 1 ? cosa : cosa + 's'}</b> por <b class="num">${D.m(total)}</b>.</span>` : html`<span>${para ? (para.modo === 'cot' ? 'Toca lo que quiere el cliente.' : 'Toca lo que lleva la orden.') : 'Toca lo que se lleva.'}</span>`}
    ${D.dual && html`<button type="button" class="pedido-tasa toca" aria-label="Ver y cambiar las tasas" onClick=${() => abrir('tasa')}>Tus precios · <span class="num">${(P.id === 'VE' ? 'Bs ' : P.s + ' ') + nf2(D.seg ? D.seg.v : D.tasa)}</span></button>`}</p>`;
  if (tel) return html`
    ${lleva ? html`<div class="fila entra cab-tel"><button type="button" class="volver-tel toca" aria-label="Volver al producto" onClick=${lleva.onVolver}><${Icono} n="atras" t=${20} /></button><h1 class="titulo crece corta">Lo que lleva</h1></div>`
: para ? html`<div class="fila entra cab-tel"><button type="button" class="volver-tel toca" aria-label=${para.modo === 'cot' ? 'Volver a Cotizaciones' : 'Volver a la orden'} onClick=${para.onVolver}><${Icono} n="atras" t=${20} /></button><h1 class="titulo crece corta">${para.titulo}</h1><span class="pildora acento">${para.modo === 'cot' && !para.editar ? 'Cotizar' : para.editar ? 'Cambiar' : 'Agregar'}</span></div>`
      : mesa ? html`<div class="fila entra cab-tel"><button type="button" class="volver-tel toca" aria-label="Volver a la mesa" onClick=${onListo}><${Icono} n="atras" t=${20} /></button><h1 class="titulo crece corta">${nombreCuenta(mesa)}</h1><span class="pildora acento">Agregar</span></div>`
      : html`<div class="fila entra"><h1 class="titulo crece">${T.vender === 'Pedido' ? 'Nuevo pedido' : T.vender === 'Cobrar' ? 'Cobrar' : 'Nueva venta'}</h1><${BotonAyuda} /></div>`}
    <${CarroFlotante} n=${n} total=${total} visible=${!carroVisto} onVer=${() => tarjetaCarro.current && tarjetaCarro.current.scrollIntoView({ behavior: 'smooth', block: 'center' })} onCobrar=${cobrar} boton=${esCot && !para.editar ? 'Siguiente' : mesa || lleva || para ? 'Listo' : 'Cobrar'} pre=${lleva ? 'Te cuesta · ' : ''} cosa=${lleva ? 'cosa' : T.inv ? 'producto' : 'servicio'} />
    <${CabezaPegada}>
    <div class="pedido-cabeza">
    <div class="fila entra" style="gap:8px"><label class="buscador crece" style="background:var(--surface)"><${Icono} n="buscar" t=${16} c="var(--muted)" /><input type="search" value=${q} onInput=${e => setQ(e.target.value)} placeholder=${prods.length ? (T.mod('escaner') ? 'Buscar producto o código' : 'Buscar entre ' + prods.length) : 'Buscar'} aria-label="Buscar producto" /></label>
      ${T.mod('escaner') && html`<button type="button" class="icono-btn toca herr-busca" aria-label="Escanear código de barras" onClick=${() => abrir('escaner', { para: 'vender', onAgregar: sumarEscaneado })}><${Icono} n="escanear" t=${19} /></button>`}</div>
    ${Clases}
    ${(!conServ || deClase.some(p => p.g)) && html`<${FiltroGrupos} valor=${grupo} onCambio=${setGrupo} lista=${deClase} />`}
    </div>
    </${CabezaPegada}>
    ${Pista}
    ${Sugerencias}
    ${conServ && !q.trim() && !deClase.length ? html`<div class="pila entra" style="align-items:center;gap:12px;padding:18px 0"><p class="vacio" style="margin:0">${clase === 'serv' ? 'Todavía no tienes servicios: instalación, envío, mano de obra…' : 'Todavía no tienes productos con existencia.'}</p>${puede('productos') && !lleva && !para && html`<button type="button" class="btn2 toca inv-accion" style="align-self:stretch" onClick=${() => abrir('producto', clase === 'serv' ? { svc: true } : {})}><${Icono} n="mas1" t=${16} g=${2.4} />${clase === 'serv' ? 'Nuevo servicio' : 'Nuevo producto'}</button>`}</div>` : Grilla}
    <div class="tarjeta pila entra carro-en-pagina" ref=${tarjetaCarro}>${n ? html`<div class="tarjeta-tit" style="margin:0">${lleva ? 'Lo que lleva' : para ? para.titulo : mesa ? nombreCuenta(mesa) : 'Tu ' + (T.vender === 'Pedido' ? 'pedido' : 'venta')}<span class="sub">${lleva ? 'cantidad para uno' : mesa ? 'toca una línea para la nota de cocina' : 'toca una línea para cambiarla'}</span></div>` : null}${n ? Lineas : null}${BotonCargo}${Total}</div>
    ${Boton}`;

  // Panel “Hoy en esta caja”: aprovecha el espacio debajo de los productos con lo que el cajero necesita a mano.
  function HoyCaja() {
    const hoy0 = inicioDia(Date.now()), r = resumen(hoy0, Date.now() + 1, suc);
    const ultimas = ventasYAbonos(S, suc, hoy0, 6);
    const pagos = Object.keys(r.porPago).map((k, i) => ({ n: k, v: r.porPago[k], c: k === 'Fiado' ? 'var(--c3)' : color(i) }));
    return html`<div class="mitades">
      <section class="tarjeta entra" style="--i:3"><div class="tarjeta-tit">Hoy${suc ? ' en ' + suc : ' en la caja'}<span class="fila" style="gap:8px"><span class="sub">${r.n} ${r.n === 1 ? "venta" : "ventas"}</span>${T.mod('caja') && html`<button type="button" class="btn2 chico acento toca" onClick=${() => abrir('caja')}><${Icono} n="billete" t=${14} />Caja</button>`}</span></div>
        <div class="rejilla-3" style="margin-bottom:14px">
          <div class="cifra"><span class="sub">Vendido</span><${Monto} v=${r.total} f=${D.m} clase="v" /></div>
          <div class="cifra"><span class="sub">Venta promedio</span><${Monto} v=${r.ticket} f=${D.m} clase="v" /></div>
          <div class="cifra"><span class="sub">Fiado</span><${Monto} v=${r.fiado} f=${D.m} clase="v amber" /></div>
        </div>
        ${pagos.length ? html`<${Reparto} segs=${pagos} f=${D.m} titulo="Cómo te pagaron" tam=${104} grosor=${9} hueco=${3} />` : html`<p class="vacio">Todavía no hay ventas hoy.</p>`}
      </section>
      <section class="tarjeta entra" style="--i:4;padding-bottom:6px"><div class="tarjeta-tit">Últimos movimientos<span class="sub">toca para ver el detalle</span></div>
        <div class="lista">${ultimas.length ? ultimas.map((x, i) => html`<${FilaMov} key=${(x.v || x.a).id} x=${x} i=${i} />`) : html`<p class="vacio">Aquí aparecen las ventas y abonos de hoy.</p>`}</div>
        ${r.n > 0 && html`<button type="button" class="ver-mas toca" onClick=${() => abrir('ventasDia')}>Ver todas las ventas de hoy</button>`}
      </section>
    </div>`;
  }

  return html`<div class="caja-pc">
    <div class="pila" style="gap:14px;min-width:0">
      ${lleva || para ? html`<div class="fila entra cab-tel"><button type="button" class="volver-tel toca" aria-label=${lleva ? 'Volver al producto' : para.modo === 'cot' ? 'Volver a Cotizaciones' : 'Volver a la orden'} onClick=${(lleva || para).onVolver}><${Icono} n="atras" t=${20} /></button><span class="crece">${Pista}</span></div>` : FraseVender}
      <label class="buscador" data-tour="lector" style="width:100%;min-height:54px;border-radius:18px;background:var(--surface);border:1.5px solid var(--line)">
        <${Icono} n="codigo" t=${22} c="var(--accent)" />
        <input ref=${lector} type="text" value=${q} onInput=${e => setQ(e.target.value)} onKeyDown=${buscar} placeholder="Pasa el lector de códigos o escribe el nombre y pulsa Enter" aria-label="Código o nombre" style="font-size:16px" />
        <span class="tecla">F1</span>
      </label>
      ${Clases}${(!conServ || deClase.some(p => p.g)) && html`<${FiltroGrupos} valor=${grupo} onCambio=${setGrupo} lista=${deClase} />`}
      ${Sugerencias}
      ${Grilla}
      ${mesa || lleva || para ? null : HoyCaja()}
      <div class="chips sub">${(para ? [['F1', 'Buscar'], ['Enter', 'Agregar'], ['F12', esCot ? 'Siguiente' : 'Listo'], ['Esc', 'Volver']] : lleva ? [['F1', 'Buscar'], ['Enter', 'Agregar'], ['F12', 'Listo']] : [['F1', 'Buscar'], ['Enter', 'Agregar'], ['F12', 'Cobrar'], ['Esc', 'Vaciar']]).map(k => html`<span class="fila" style="gap:6px"><span class="tecla">${k[0]}</span>${k[1]}</span>`)}</div>
    </div>
    <div class="tarjeta pila ticket">
      <div class="tarjeta-tit" style="margin:0">${lleva ? 'Lo que lleva ' + nombreLl : para ? para.titulo : mesa ? nombreCuenta(mesa) : 'Venta #' + sigNumero()}<span class="sub">${lleva ? 'cantidad para uno' : mesa || para ? 'agregando' : S.negocio.escala === 'empresa' ? 'Caja 1' : ''}</span></div>
      ${Lineas}
      ${BotonCargo}
      <div style="padding-top:12px">${Total}</div>
      ${Boton}
    </div>
  </div>`;
}

// Celular: barra del carrito encima de la barra de abajo. Lleva cuántos, el total (que salta al cambiar) y “Cobrar”.
// Tocar la parte izquierda baja hasta el carrito para cambiar cantidades.
function CarroFlotante({ n, total, cosa, visible, onVer, onCobrar, boton = 'Cobrar', pre = '' }) {
  const { D } = useApp();
  const on = n > 0 && visible;
  return html`<div class=${'carro-flota' + (on ? ' on' : '')} aria-hidden=${on ? 'false' : 'true'}>
    <button type="button" class="carro-ver toca" tabindex=${on ? 0 : -1} onClick=${onVer} aria-label=${'Ver la venta: ' + n + ' ' + (n === 1 ? cosa : cosa + 's')}>
      <span class="carro-tot"><b class="num" key=${'t' + total}>${D.m(total)}</b><small class="num" key=${'n' + n}>${pre}${n} ${n === 1 ? cosa : cosa + 's'}${D.dual ? D.bs(total).map(x => ' · ' + x.t).join('') : ''} · ver</small></span>
    </button>
    <button type="button" class="carro-cobrar toca" tabindex=${on ? 0 : -1} onClick=${onCobrar}>${boton}</button>
  </div>`;
}
