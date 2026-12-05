// Mesas y comandas (restaurante, cafetería, comida rápida). Función “mesas” en Ajustes › Funciones.
// Cada mesa abierta es una “cuenta” (S.cuentas) con el mismo carrito de Pedido. “A cocina” manda solo lo nuevo
// como una comanda (S.comandas): sale por la impresora de tickets o en la pantalla Cocina de otro aparato.
// Al cobrar se usa la hoja Cobrar de siempre (con propina y “Dividir cuenta”) y la cuenta se cierra.
import { html, useState, useEffect } from '../lib/preact-htm.js';
import { useApp } from '../ctx.js';
import { leer, cambiar, listaProductos, cambiarNegocio, nuevoId } from '../datos.js';
import { Icono, Interruptor, Chips, Hoja, avisar, hora, iniciales, TONOS } from '../ui.js';
import { BotonAyuda } from '../ayuda.js';
import { Frase } from '../guias.js';
import { nuevoCarrito, lineasDe, verQ } from '../carrito.js';
import { Vender, totales } from './vender.js';
import { imprimir, ajustesImpresora } from '../impresora.js';
import { numero } from './pagos.js';
import { normal } from '../buscar.js';
import { ROL_MESONERO } from '../permisos.js';
import { ReservasMesa, reservaEnMesa, pendientesHoy, disponibleRes, usarAnticipo } from './reservasmesa.js';

const MIN = 60000;
// ---------- configuración y datos ----------
export const confMesas = S => Object.assign({ zonas: [{ id: 'z1', n: 'Salón', de: 1, a: 10 }], propina: false, pct: 10, imprimir: false, barra: false }, (S.negocio && S.negocio.mesas) || {});
export const mesasDe = z => { const out = []; for (let i = Math.max(1, z.de | 0); i <= (z.a | 0) && out.length < 80; i++) out.push(String(i)); return out; };
export const cuentasAbiertas = S => S.cuentas || [];
export const cuentaDe = id => (leer().cuentas || []).find(x => x.id === id) || null;
export const nombreCuenta = cu => cu ? (cu.mesa ? 'Mesa ' + cu.mesa : 'Llevar #' + (cu.ln || 1) + (cu.llevar ? ' · ' + cu.llevar : '')) : '';
const quien = (S, id) => { const p = (S.perfiles || []).find(x => x.id === id); return p ? p.n.split(' ')[0] : ''; };
const nota = (s, que) => ({ registro: (s.registro || []).concat([{ t: Date.now(), por: s.ajustes.perfil || '', que }]).slice(-500) });
const ponCuenta = (id, o) => cambiar(s => ({ cuentas: (s.cuentas || []).map(x => x.id === id ? Object.assign({}, x, typeof o === 'function' ? o(x) : o) : x) }));
export const guardarCarritoMesa = (id, cart) => ponCuenta(id, { cart });
export const marcarCuenta = (id, o) => ponCuenta(id, o);
// Nota para cocina de una línea: fichas rápidas, texto libre y “va de segundo”.
export const textoNota = m => { const n = (m && m.nota) || {}; return (n.f || []).concat(n.txt ? [n.txt] : []).join(' · '); };

export function abrirCuenta({ mesa, llevar }) {
  const S = leer(), hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const ln = llevar != null ? (S.cuentas || []).concat(S.ventas.slice(-200)).filter(x => x.ln && x.t >= hoy.getTime()).reduce((a, x) => Math.max(a, x.ln), 0) + 1 : 0;
  const cu = { id: 'c' + nuevoId(), t: Date.now(), por: S.ajustes.perfil || '', cart: nuevoCarrito(), env: {}, envN: {}, pers: 0 };
  if (mesa) cu.mesa = String(mesa); else { cu.ln = ln; cu.llevar = (llevar || '').trim(); }
  cambiar(s => ({ cuentas: (s.cuentas || []).concat([cu]) }));
  return cu.id;
}
export function cerrarCuenta(id) { cambiar(s => ({ cuentas: (s.cuentas || []).filter(x => x.id !== id) })); }
// Después de cobrar una parte (“por lo que comió cada uno”): se quita lo cobrado; si no queda nada, la mesa se libera.
export function quitarDeCuenta(id, qs) {
  const cu = cuentaDe(id); if (!cu) return;
  const q = Object.assign({}, cu.cart.q), env = Object.assign({}, cu.env), meta = Object.assign({}, cu.cart.meta);
  Object.keys(qs).forEach(k => { const x = Math.round(((q[k] || 0) - qs[k]) * 1000) / 1000; if (x > 0) q[k] = x; else { delete q[k]; delete meta[k]; } if (env[k]) { const e = Math.round((env[k] - qs[k]) * 1000) / 1000; if (e > 0) env[k] = e; else delete env[k]; } });
  if (!Object.keys(q).length) { cerrarCuenta(id); return; }
  ponCuenta(id, { cart: Object.assign({}, cu.cart, { q, meta }), env });
}
export function moverCuenta(id, mesa) {
  const cu = cuentaDe(id); if (!cu) return;
  cambiar(s => Object.assign({ cuentas: (s.cuentas || []).map(x => x.id === id ? Object.assign({}, x, { mesa: String(mesa), llevar: undefined, ln: undefined }) : x) }, nota(s, 'Pasó ' + nombreCuenta(cu) + ' a la mesa ' + mesa)));
}
// Juntar dos mesas: todo lo de la otra pasa a esta y la otra queda libre.
export function juntarCuentas(id, otraId) {
  const a = cuentaDe(id), b = cuentaDe(otraId); if (!a || !b || a.id === b.id) return;
  const q = Object.assign({}, a.cart.q), env = Object.assign({}, a.env), envN = Object.assign({}, a.envN || {});
  Object.keys(b.cart.q).forEach(k => { q[k] = Math.round(((q[k] || 0) + b.cart.q[k]) * 1000) / 1000; });
  Object.keys(b.env || {}).forEach(k => { env[k] = (env[k] || 0) + b.env[k]; if ((b.envN || {})[k]) envN[k] = b.envN[k]; });
  const cart = Object.assign({}, a.cart, { q, meta: Object.assign({}, b.cart.meta, a.cart.meta), libres: Object.assign({}, b.cart.libres, a.cart.libres) });
  cambiar(s => Object.assign({ cuentas: (s.cuentas || []).filter(x => x.id !== b.id).map(x => x.id === a.id ? Object.assign({}, x, { cart, env, envN, pers: (a.pers || 0) + (b.pers || 0) }) : x) }, nota(s, 'Juntó ' + nombreCuenta(b) + ' con ' + nombreCuenta(a))));
}

// Lo que falta mandar a cocina: lo nuevo (más de lo enviado) y lo quitado después de enviarlo (anulado).
export function pendientesCocina(cu, prods) {
  if (!cu) return [];
  const { items } = lineasDe(cu.cart, prods || listaProductos()), out = [];
  const ks = Object.keys(cu.cart.q).concat(Object.keys(cu.env || {})).filter((k, i, a) => a.indexOf(k) === i);
  ks.forEach(k => {
    const q = cu.cart.q[k] || 0, e = (cu.env || {})[k] || 0, d = Math.round((q - e) * 1000) / 1000;
    if (!d) return;
    const it = items.find(x => x.k === k), m = cu.cart.meta[k] || {};
    out.push({ k, n: it ? it.n : (cu.envN || {})[k] || 'Plato', q: Math.abs(d), u: it && it.u, nota: textoNota(m), seg: !!(m.nota && m.nota.seg), anul: d < 0, pid: it ? it.pid : '' });
  });
  return out;
}
// Va en el ticket de la barra: productos de un grupo de bebidas.
const esBebida = (S, pid) => { const p = (S.productos || []).find(x => x.id === pid), g = p && (S.grupos || []).find(x => x.id === p.g); return !!(g && /bebida|bar|trago|jugo|refresco/.test(normal(g.n))); };

export function aCocina(id) {
  const S = leer(), cu = cuentaDe(id); if (!cu) return [];
  const prods = listaProductos(), pend = pendientesCocina(cu, prods); if (!pend.length) return [];
  const conf = confMesas(S), dest = it => conf.barra && esBebida(S, it.pid) ? 'barra' : 'cocina';
  const t = Date.now(), base = (S.comandas || []).reduce((a, c) => Math.max(a, c.n || 0), 0);
  const coms = ['cocina', 'barra'].map(dd => pend.filter(it => dest(it) === dd)).filter(l => l.length).map((l, i) => ({ id: 'k' + nuevoId(), n: base + i + 1, cu: id, que: nombreCuenta(cu), pers: cu.pers || 0, t, por: S.ajustes.perfil || '', dest: dest(l[0]), it: l.map(({ k, pid, ...x }) => x), listo: 0 }));
  const { items } = lineasDe(cu.cart, prods), envN = Object.assign({}, cu.envN || {});
  items.forEach(it => { envN[it.k] = it.n; });
  const limite = t - 2 * 86400000;
  cambiar(s => Object.assign({ comandas: (s.comandas || []).filter(c => c.t > limite).concat(coms), cuentas: (s.cuentas || []).map(x => x.id === id ? Object.assign({}, x, { env: Object.assign({}, x.cart.q), envN }) : x) },
    pend.some(x => x.anul) ? nota(s, 'Quitó de ' + nombreCuenta(cu) + ' lo ya enviado a cocina: ' + pend.filter(x => x.anul).map(x => verQ(x.q) + ' ' + x.n).join(', ')) : {}));
  if (conf.imprimir) coms.forEach(c => imprimir(lineasComanda(c, S)).catch(er => avisar(er && er.message === 'sin-bluetooth' ? 'Este aparato no permite Bluetooth: usa la impresión del sistema' : 'No se pudo imprimir la comanda: revisa la impresora')));
  return coms;
}
// El ticket de cocina: sin precios, letra grande, solo lo nuevo.
export function lineasComanda(c, S) {
  const L = [{ t: c.dest === 'barra' ? 'BARRA' : 'COCINA', c: 1, g: 1, n: 1 }, { t: c.que + ' · ' + (quien(S, c.por) || '') + ' · ' + hora(c.t), c: 1 }, { t: 'Comanda #' + c.n + (c.pers ? ' · ' + c.pers + (c.pers === 1 ? ' persona' : ' personas') : ''), c: 1 }, { sep: '-' }];
  const linea = x => { L.push({ t: (x.anul ? 'ANULADO ' : '') + verQ(x.q, x.u) + '  ' + x.n.toUpperCase(), n: 1 }); if (x.nota) L.push({ t: '   > ' + x.nota }); };
  const primero = c.it.filter(x => !x.seg), segundo = c.it.filter(x => x.seg);
  primero.forEach(linea);
  if (segundo.length) { L.push({ sep: '-' }, { t: 'VA DE SEGUNDO', c: 1, n: 1 }); segundo.forEach(linea); }
  L.push({ sep: '-' });
  return L;
}
export function comandaLista(cid, listo) { cambiar(s => ({ comandas: (s.comandas || []).map(c => c.id === cid ? Object.assign({}, c, { listo: listo ? Date.now() : 0 }) : c) })); }
// Una mesa tiene algo listo en cocina que el mesonero todavía no vio.
const listoSinVer = (S, cu) => (S.comandas || []).some(c => c.cu === cu.id && c.listo && c.listo > (cu.visto || 0));
const minutos = t => Math.max(0, Math.floor((Date.now() - t) / MIN));
const textoMin = t => { const m = minutos(t); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; };
function useReloj(cada) { const [, f] = useState(0); useEffect(() => { const i = setInterval(() => f(x => x + 1), cada || 30000); return () => clearInterval(i); }, []); }

// La mesa abierta y si se está agregando: viven fuera de la pantalla para no perderse al cambiar de sección.
let abierta = { id: null, agregar: false };
const ponAbierta = o => { abierta = Object.assign({}, abierta, o); window.dispatchEvent(new Event('orbe-mesa')); };
export const abrirMesa = id => ponAbierta({ id, agregar: false, reservas: false });
export const verReservas = () => ponAbierta({ id: null, agregar: false, reservas: true });
function useAbierta() { const [x, f] = useState(abierta); useEffect(() => { const g = () => f(abierta); window.addEventListener('orbe-mesa', g); return () => window.removeEventListener('orbe-mesa', g); }, []); return x; }

// ---------- pantalla Mesas ----------
export function Mesas() {
  const a = useAbierta(), { S } = useApp();
  const cu = a.id && (S.cuentas || []).find(x => x.id === a.id);
  useEffect(() => { if (a.id && !cu) ponAbierta({ id: null, agregar: false }); }, [a.id, !!cu]);
  if (cu && a.agregar) return html`<${Vender} mesa=${cu} onListo=${() => ponAbierta({ agregar: false })} />`;
  if (cu) return html`<${MesaAbierta} cu=${cu} />`;
  if (a.reservas) return html`<${ReservasMesa} volver=${() => ponAbierta({ reservas: false })} />`;
  return html`<${Sala} />`;
}

function Sala() {
  const { S, D, P, tel, abrir, ir, ver, puede } = useApp();
  useReloj();
  const conf = confMesas(S), prods = listaProductos(), cuentas = cuentasAbiertas(S);
  const [zona, setZona] = useState(conf.zonas[0] ? conf.zonas[0].id : '');
  const z = conf.zonas.find(x => x.id === zona) || conf.zonas[0];
  const deMesa = m => cuentas.find(x => x.mesa === m);
  const llevar = cuentas.filter(x => !x.mesa).sort((a, b) => a.t - b.t);
  const totalDe = cu => D.redondo(totales(lineasDe(cu.cart, prods).items, S.negocio, P).total);
  const ocupadas = cuentas.filter(x => x.mesa), piden = ocupadas.filter(x => x.pide), listas = cuentas.filter(x => listoSinVer(S, x));
  const resHoy = pendientesHoy(S), resDe = m => !deMesa(m) && reservaEnMesa(S, m);
  const tocar = m => { const cu = deMesa(m); if (cu) { abrirMesa(cu.id); return; } const r = resDe(m); if (r) { abrir('reservaMesa', { rid: r.id, desdeMesa: true }); return; } const id = abrirCuenta({ mesa: m }); ponAbierta({ id, agregar: true }); };
  const nuevaLlevar = () => abrir('paraLlevar');
  const FraseSala = html`<${Frase} accion=${piden.length ? { t: 'Ver la ' + piden[0].mesa, fn: () => abrirMesa(piden[0].id) } : listas.length ? { t: 'Ver la ' + (listas[0].mesa || '#' + listas[0].ln), fn: () => abrirMesa(listas[0].id) } : null}>${!cuentas.length ? 'Todas las mesas libres. Toca una para tomar el pedido.'
    : html`<b>${ocupadas.length} ${ocupadas.length === 1 ? 'mesa ocupada' : 'mesas ocupadas'}</b>${llevar.length ? html` y <b>${llevar.length} para llevar</b>` : ''}${piden.length ? html` · <b class="amber">${piden.length === 1 ? 'la ' + piden[0].mesa + ' pidió la cuenta' : piden.length + ' piden la cuenta'}</b>` : ''}${listas.length ? html` · <b class="v">${listas.length === 1 ? '1 plato listo' : listas.length + ' platos listos'}</b>` : ''}.`}</${Frase}>`;
  const Ficha = (m, i) => { const cu = deMesa(m), sinVer = cu && listoSinVer(S, cu), r = resDe(m);
    return html`<button type="button" key=${m} data-mesa=${m} class=${'mesa-f toca entra' + (cu ? ' ocu' : '') + (cu && cu.pide ? ' cta' : '') + (sinVer ? ' listo' : '') + (r ? ' res' : '')} style=${{ '--i': i }} onClick=${() => tocar(m)} aria-label=${'Mesa ' + m + (cu ? ', ocupada' : r ? ', reservada' : ', libre')}>
      <b>${m}</b>${r ? html`<span class="mesa-res corta">${r.nom.split(' ')[0]}${r.pers ? ' · ' + r.pers : ''}</span><small>Reservada ${hora(r.t)}</small>` : cu ? html`<span class="num mesa-tot">${D.m(totalDe(cu))}</span><small>${cu.pide ? 'Pide la cuenta' : sinVer ? html`<i class="punto-v"></i>Listo` : textoMin(cu.t)}</small>` : html`<small>Libre</small>`}
    </button>`; };
  const Llevar = llevar.length ? html`<div class="pila" style="gap:8px">${llevar.map((cu, i) => html`<button type="button" key=${cu.id} class="tarjeta fila toca entra llevar-f" style=${{ '--i': i }} onClick=${() => abrirMesa(cu.id)}>
      <span class="ic t-gris-suave" style="width:36px;height:36px;border-radius:50%"><${Icono} n="bolsa" t=${17} /></span>
      <span class="crece" style="display:flex;flex-direction:column;min-width:0"><b class="corta" style="font-size:14px">${nombreCuenta(cu)}</b><span class="sub">${D.m(totalDe(cu))}${listoSinVer(S, cu) ? ' · listo' : ''}</span></span>
      <span class=${'pildora ' + (minutos(cu.t) >= 15 ? 'ambar' : 'gris')}>${textoMin(cu.t)}</span></button>`)}</div>` : null;
  const Zonas = conf.zonas.length > 1 ? html`<div class="chips centro-chips"><${Chips} opciones=${conf.zonas.map(x => ({ v: x.id, n: x.n + ((n => n ? ' · ' + n : '')(cuentas.filter(c => mesasDe(x).includes(c.mesa)).length)) }))} valor=${z.id} onCambio=${setZona} /></div>` : null;
  // Añadir una mesa: va al final de la zona que se ve (si el número siguiente no lo usa otra zona).
  const sig = z ? (z.a | 0) + 1 : 1, choca = conf.zonas.some(x => x.id !== (z && z.id) && sig >= (x.de | 0) && sig <= (x.a | 0));
  const anadirMesa = () => { if (!z) return; if (choca) { avisar('El ' + sig + ' ya es de otra zona: cámbialo en Ajustes › Mesas'); return; } cambiarNegocio({ mesas: Object.assign({}, conf, { zonas: conf.zonas.map(x => x.id === z.id ? Object.assign({}, x, { a: sig }) : x) }) }); avisar('Mesa ' + sig + ' añadida'); };
  const FichaMas = puede('ajustes') && z && mesasDe(z).length < 80 ? html`<button type="button" class="mesa-f mesa-mas toca entra" data-guia="anadir-mesa" onClick=${anadirMesa} aria-label="Añadir una mesa"><${Icono} n="mas1" t=${20} g=${2.4} /><small>Mesa nueva</small></button>` : null;
  const Rejilla = html`<div class="sala" data-tour="sala">${z ? mesasDe(z).map(Ficha) : null}${FichaMas}</div>`;
  const hayRes = z && mesasDe(z).some(resDe);
  const Leyenda = cuentas.length || hayRes ? html`<div class="leyenda-sala"><span><i style="background:var(--primary)"></i>Ocupada</span>${hayRes ? html`<span><i class="res"></i>Reservada</span>` : null}<span><i style="background:var(--amber)"></i>Pide la cuenta</span><span><i style="background:var(--in)"></i>Plato listo</span></div>` : null;
  const BotonRes = html`<button type="button" class="chip toca" data-guia="reservas" onClick=${verReservas}><${Icono} n="calendario" t=${15} />Reservas${resHoy.length ? html`<span class="pildora acento" style="margin-left:4px;padding:1px 7px">${resHoy.length}</span>` : null}</button>`;
  const BotonCocina = ver('cocina') ? html`<button type="button" class="enlace-tasa toca" style="align-self:center;min-height:44px" onClick=${() => ir('cocina')}><${Icono} n="cocina" t=${15} /> Pantalla Cocina</button>` : null;
  if (tel) return html`
    <div class="fila entra cab-tel"><h1 class="titulo crece">Mesas</h1><button type="button" class="btn-cab toca" onClick=${nuevaLlevar}><${Icono} n="mas1" t=${16} g=${2.4} />Para llevar</button><${BotonAyuda} /></div>
    ${FraseSala}<div class="chips centro-chips">${BotonRes}</div>${Zonas}${Rejilla}${Leyenda}${Llevar}${BotonCocina}`;
  return html`<div class="pila" style="gap:16px">
    <div class="fila" style="gap:10px;flex-wrap:wrap">${FraseSala ? html`<div class="crece">${FraseSala}</div>` : null}${BotonRes}<button type="button" class="btn2 chico acento toca" onClick=${nuevaLlevar}><${Icono} n="mas1" t=${14} g=${2.4} />Para llevar</button>${BotonCocina}</div>
    <div class="mitades sala-pc"><section class="tarjeta pila entra" style="gap:14px"><div class="tarjeta-tit" style="margin:0">${conf.zonas.length > 1 ? 'Sala' : z ? z.n : 'Sala'}<span class="sub">${ocupadas.length} de ${conf.zonas.reduce((a, x) => a + mesasDe(x).length, 0)} ocupadas</span></div>${Zonas}${Rejilla}${Leyenda}</section>
      <section class="tarjeta pila entra" style="gap:10px;--i:1"><div class="tarjeta-tit" style="margin:0">Para llevar<span class="sub">${llevar.length || 'ninguno'}</span></div>${Llevar || html`<p class="vacio" style="padding:12px">Nadie esperando.</p>`}</section></div>
  </div>`;
}

// ---------- una mesa abierta ----------
function MesaAbierta({ cu }) {
  const { S, D, P, tel, abrir, puede } = useApp();
  useReloj();
  useEffect(() => { if (listoSinVer(S, cu)) marcarCuenta(cu.id, { visto: Date.now() }); }, [cu.id]);
  const prods = listaProductos(), { items } = lineasDe(cu.cart, prods), tt = totales(items, S.negocio, P), total = D.redondo(tt.total);
  const pend = pendientesCocina(cu, prods), nPend = pend.reduce((a, x) => a + (x.u ? 1 : Math.ceil(x.q)), 0);
  const enviada = it => Math.min(it.q, (cu.env || {})[it.k] || 0);
  const yaCocina = items.filter(it => enviada(it) > 0), nuevos = items.filter(it => it.q - enviada(it) > 1e-9), anulados = pend.filter(x => x.anul);
  const volver = () => ponAbierta({ id: null, agregar: false });
  const ant = cu.res ? Math.min(disponibleRes(cu.res), total) : 0;
  const mandar = () => { const cs = aCocina(cu.id); if (cs.length) avisar(cs.length > 1 ? 'Enviado a cocina y barra' : 'Enviado a ' + cs[0].dest); };
  const cobrar = () => {
    if (!items.length) return;
    abrir('cobrar', { items, tt, mesa: cu.id, anticipo: ant, titulo: 'Cobrar · ' + nombreCuenta(cu), onListo: venta => { usarAnticipo(cu.res, venta); cerrarCuenta(cu.id); volver(); } });
  };
  const Linea = (it, q, cls) => { const m = cu.cart.meta[it.k] || {}, nt = textoNota(m);
    return html`<button type="button" key=${it.k + cls} class="mesa-linea toca entra" onClick=${() => abrir('mesaNota', { id: cu.id, k: it.k })}>
      <span class=${'mesa-c ' + cls}>${verQ(q)}</span>
      <span class="crece" style="display:flex;flex-direction:column;min-width:0;text-align:left"><b class="corta">${it.n}</b>${(nt || (m.nota && m.nota.seg)) ? html`<span class="mesa-nota">${[nt, m.nota && m.nota.seg ? 'De segundo' : ''].filter(Boolean).join(' · ')}</span>` : null}</span>
      <b class="num" style="font-size:14px">${D.m(q * it.p)}</b></button>`; };
  const Chip = (t, cls) => html`<span class=${'pildora ' + (cls || 'gris')}>${t}</span>`;
  const Cuerpo = html`
    <div class="fila mesa-chips entra">
      <button type="button" class="pildora toca acento" onClick=${() => abrir('mesaMas', { id: cu.id })}>${cu.pers ? cu.pers + (cu.pers === 1 ? ' persona' : ' personas') : 'Personas'}</button>
      ${cu.nomRes && Chip(cu.nomRes)}${quien(S, cu.por) && Chip(quien(S, cu.por))}${cu.pide && Chip('Pide la cuenta', 'ambar')}<span class="crece"></span>${cu.res ? Chip('Reserva', 'acento') : Chip(textoMin(cu.t))}</div>
    <div class="tarjeta pila entra mesa-lista" data-guia="mesa-lista">
      ${!items.length && !anulados.length ? html`<p class="vacio" style="padding:18px 8px">Toca “Agregar” para tomar el pedido.</p>` : null}
      ${yaCocina.length ? html`<span class="mesa-sub">Ya en cocina</span>${yaCocina.map(it => Linea(it, enviada(it), ''))}` : null}
      ${anulados.length ? html`<span class="mesa-sub out">Se quitó (sale como anulado)</span>${anulados.map(x => html`<div class="mesa-linea anul" key=${'a' + x.k}><span class="mesa-c">${verQ(x.q)}</span><s class="crece">${x.n}</s></div>`)}` : null}
      ${nuevos.length ? html`<span class="mesa-sub">Nuevo</span>${nuevos.map(it => Linea(it, Math.round((it.q - enviada(it)) * 1000) / 1000, 'n'))}` : null}
      ${items.length && ant > 0 ? html`<div class="pila mesa-ant"><div class="fila"><span class="sub crece">Consumo</span><span class="num">${D.m(total)}</span></div><div class="fila v"><span class="crece">Anticipo de la reserva</span><span class="num">− ${D.m(ant)}</span></div></div>` : null}
      ${items.length ? html`<div class="fila mesa-tot-f"><span class="sub crece">${ant > 0 ? 'Falta por cobrar' : 'Cuenta de la mesa'}</span><span style="display:flex;flex-direction:column;align-items:flex-end"><b class="num" style="font-size:24px;letter-spacing:-0.02em">${D.m(total - ant)}</b>${D.dual && html`<span class="sub num">${D.st(total - ant)}</span>`}</span></div>` : null}
    </div>
    <div class="chips centro-chips">
      <button type="button" class="chip on toca" data-guia="mesa-agregar" onClick=${() => ponAbierta({ agregar: true })}><${Icono} n="mas1" t=${15} g=${2.4} />Agregar</button>
      <button type="button" class="chip toca" onClick=${() => abrir('mesaMover', { id: cu.id })}>${cu.mesa ? 'Mover de mesa' : 'Pasar a una mesa'}</button>
      ${cuentasAbiertas(S).length > 1 && html`<button type="button" class="chip toca" onClick=${() => abrir('mesaMover', { id: cu.id, juntar: true })}>Juntar</button>`}
    </div>
    ${!items.length && !anulados.length ? html`<button type="button" class="enlace-tasa toca" style="align-self:center;min-height:44px" onClick=${() => { cerrarCuenta(cu.id); volver(); avisar((cu.mesa ? 'Mesa ' + cu.mesa : 'Pedido') + ' libre'); }}>${cu.mesa ? 'Liberar la mesa' : 'Quitar este pedido'}</button>` : null}
    <div class="fila mesa-botones" style="gap:8px">
      <button type="button" data-guia="a-cocina" class=${'btn btn-osc toca crece' + (nPend ? '' : ' apagado')} onClick=${mandar}>${nPend ? 'A cocina (' + nPend + ')' : 'En cocina ✓'}</button>
      ${puede('vender') ? html`<button type="button" data-guia="mesa-cobrar" class=${'btn toca crece' + (items.length ? '' : ' apagado')} onClick=${cobrar}>Cobrar</button>`
        : html`<button type="button" class=${'btn toca crece' + (cu.pide ? ' ambar' : '')} onClick=${() => { marcarCuenta(cu.id, { pide: !cu.pide }); avisar(cu.pide ? 'Listo' : 'Avisado: pide la cuenta'); }}>${cu.pide ? 'Ya no pide' : 'Pide la cuenta'}</button>`}
    </div>`;
  const Cab = html`<div class="fila entra cab-tel"><button type="button" class="volver-tel toca" aria-label="Volver a las mesas" onClick=${volver}><${Icono} n="atras" t=${20} /></button><h1 class="titulo crece corta">${nombreCuenta(cu)}</h1><button type="button" class="icono-btn chico toca" aria-label="Más opciones de la mesa" onClick=${() => abrir('mesaMas', { id: cu.id })}><${Icono} n="puntos" t=${20} g=${3.4} /></button></div>`;
  if (tel) return html`${Cab}${Cuerpo}`;
  return html`<div class="pila mesa-pc" style="gap:14px;max-width:620px;margin:0 auto;width:100%">${Cab}${Cuerpo}</div>`;
}

// ---------- pantalla Cocina (otro aparato: tablet en la cocina) ----------
export function Cocina() {
  const { S, tel, ir } = useApp();
  useReloj(15000);
  // Mientras se ve, se sincroniza más seguido para que las comandas lleguen rápido.
  useEffect(() => { let i = 0; import('../nube.js').then(n => { if (n.sincronizar) i = setInterval(() => { if (document.visibilityState === 'visible') n.sincronizar(); }, 10000); }).catch(() => {}); return () => clearInterval(i); }, []);
  const conf = confMesas(S);
  const [dest, setDest] = useState('todo');
  const todas = (S.comandas || []).filter(c => dest === 'todo' || c.dest === dest);
  const porHacer = todas.filter(c => !c.listo).sort((a, b) => a.t - b.t);
  const hechas = todas.filter(c => c.listo && c.listo > Date.now() - 45 * MIN).sort((a, b) => b.listo - a.listo).slice(0, 6);
  const Item = x => html`<div class=${'k-it' + (x.anul ? ' anul' : '')}><b class="num">${verQ(x.q, x.u)}</b><span class="crece">${x.anul ? html`<em class="out">ANULADO </em>` : ''}${x.n}${x.nota && html`<em>${x.nota}</em>`}</span></div>`;
  const Tarjeta = (c, i) => { const m = minutos(c.t), seg = c.it.filter(x => x.seg);
    return html`<div key=${c.id} class=${'tarjeta k-com entra' + (m >= 20 ? ' tarde' : '')} style=${{ '--i': i }}>
      <div class="fila"><b class="crece corta" style="font-size:16px">${c.que}</b><span class=${'pildora ' + (m >= 20 ? 'rojo' : m >= 10 ? 'ambar' : 'gris')}>${m} min</span></div>
      <span class="sub">#${c.n}${conf.barra ? ' · ' + (c.dest === 'barra' ? 'Barra' : 'Cocina') : ''}${quien(S, c.por) ? ' · ' + quien(S, c.por) : ''} · ${hora(c.t)}</span>
      ${c.it.filter(x => !x.seg).map(Item)}
      ${seg.length ? html`<span class="mesa-sub">Va de segundo</span>${seg.map(Item)}` : null}
      <button type="button" class="btn toca k-listo" onClick=${() => { comandaLista(c.id, true); avisar(c.que + ': listo'); }}><${Icono} n="check" t=${18} g=${2.6} />Listo</button>
    </div>`; };
  return html`
    <div class="fila entra cab-tel"><button type="button" class="volver-tel toca" aria-label="Volver a las mesas" onClick=${() => ir('mesas')}><${Icono} n="atras" t=${20} /></button><h1 class="titulo crece">Cocina</h1><span class="pildora acento">${porHacer.length} por hacer</span><${BotonAyuda} /></div>
    ${conf.barra && html`<div class="chips centro-chips"><${Chips} opciones=${[{ v: 'todo', n: 'Todo' }, { v: 'cocina', n: 'Cocina' }, { v: 'barra', n: 'Barra' }]} valor=${dest} onCambio=${setDest} /></div>`}
    ${porHacer.length ? html`<div class=${'k-rejilla' + (tel ? '' : ' pc')}>${porHacer.map(Tarjeta)}</div>` : html`<p class="vacio entra">Nada por hacer. Las comandas llegan aquí cuando el mesonero toca “A cocina”.${S.negocio.nubeId ? '' : ' Para verlas en otro aparato hace falta la nube.'}</p>`}
    ${hechas.length ? html`<div class="tarjeta pila entra" style="gap:4px"><div class="tarjeta-tit" style="margin:0">Listas hace poco</div>${hechas.map(c => html`<div class="fila" key=${c.id} style="min-height:44px"><span class="crece sub" style="color:var(--ink)">${c.que} · ${c.it.length} ${c.it.length === 1 ? 'plato' : 'platos'}</span><button type="button" class="btn2 chico toca" onClick=${() => comandaLista(c.id, false)}>Volver a abrir</button></div>`)}</div>` : null}`;
}

// ---------- hojas ----------
// Nota para cocina de un plato: cantidad, fichas rápidas (las que más se usan), extras con precio, nota y “va de segundo”.
const NOTAS_BASE = ['Sin cebolla', 'Sin salsa', 'Bien cocido', 'Término medio', 'Sin hielo', 'Para llevar'];
export function MesaNota({ d, cerrar }) {
  const { S, D, puede } = useApp();
  const cu = cuentaDe(d.id), prods = listaProductos();
  const it = cu && lineasDe(cu.cart, prods).items.find(x => x.k === d.k);
  const m0 = (cu && cu.cart.meta[d.k]) || {}, n0 = m0.nota || {};
  const [q, setQ] = useState(it ? it.q : 1);
  const [f, setF] = useState(n0.f || []);
  const [txt, setTxt] = useState(n0.txt || '');
  const [seg, setSeg] = useState(!!n0.seg);
  const [extras, setExtras] = useState([]);
  if (!cu || !it) return null;
  const env = (cu.env || {})[d.k] || 0, paso = it.fr || 1;
  // Las notas que más se usan en este negocio van primero.
  const cuenta = {}; (S.comandas || []).forEach(c => c.it.forEach(x => (x.nota || '').split(' · ').forEach(n => { if (n) cuenta[n] = (cuenta[n] || 0) + 1; })));
  const fichas = Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a]).concat(NOTAS_BASE).filter((x, i, a) => a.indexOf(x) === i).slice(0, 8);
  const listaEx = prods.filter(p => p.ex);
  const cambiaQ = x => { if (x < env - 1e-9 && !puede('anular')) { avisar('Ya se mandó a cocina. Quitarlo necesita el permiso de anular'); return; } setQ(Math.max(0, Math.round(x * 1000) / 1000)); };
  const listo = c => {
    const cu1 = cuentaDe(d.id); if (!cu1) { c(); return; }
    const qs = Object.assign({}, cu1.cart.q), meta = Object.assign({}, cu1.cart.meta);
    if (q > 0) { qs[d.k] = q; meta[d.k] = Object.assign({}, meta[d.k], { nota: f.length || txt.trim() || seg ? { f, txt: txt.trim(), seg } : undefined }); } else { delete qs[d.k]; delete meta[d.k]; }
    extras.forEach(pid => { qs[pid] = (qs[pid] || 0) + 1; });
    guardarCarritoMesa(d.id, Object.assign({}, cu1.cart, { q: qs, meta }));
    c(() => { if (extras.length) avisar('Extra agregado a la cuenta'); });
  };
  return html`<${Hoja} titulo=${it.n} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`
      <div class="fila mesa-cant"><button type="button" class="icono-btn toca" aria-label="Quitar uno" onClick=${() => cambiaQ(q - paso)}><${Icono} n="menos1" t=${18} g=${2.6} /></button><b class="num">${verQ(q, it.u)}</b><button type="button" class="icono-btn toca" aria-label="Agregar uno" onClick=${() => cambiaQ(q + paso)}><${Icono} n="mas1" t=${18} g=${2.6} /></button></div>
      ${env > 0 && html`<span class="sub" style="text-align:center;margin-top:-6px">${verQ(env)} ya ${env === 1 ? 'está' : 'están'} en cocina</span>`}
      <div class="campo"><span>Toque rápido</span><div class="chips centro-chips">${fichas.map(x => html`<button type="button" key=${x} class=${'chip toca' + (f.includes(x) ? ' on' : '')} aria-pressed=${f.includes(x) ? 'true' : 'false'} onClick=${() => setF(f.includes(x) ? f.filter(y => y !== x) : f.concat([x]))}>${x}</button>`)}
        ${listaEx.map(p => html`<button type="button" key=${p.id} class=${'chip toca' + (extras.includes(p.id) ? ' on' : '')} onClick=${() => setExtras(extras.includes(p.id) ? extras.filter(y => y !== p.id) : extras.concat([p.id]))}>${p.n} + ${D.m(p.p)}</button>`)}</div></div>
      <label class="campo"><span>Otra nota</span><input type="text" autocomplete="off" value=${txt} placeholder="Escribe otra nota…" maxlength="80" aria-label="Nota para cocina" onInput=${e => setTxt(e.target.value)} /></label>
      <${Interruptor} on=${seg} onCambio=${setSeg} titulo="Va de segundo" sub="Cocina lo prepara después" />`,
    pie: html`<button type="button" class="btn toca" onClick=${() => listo(c)}>${q > 0 ? 'Listo' : 'Quitar de la cuenta'}</button>`
  })} />`;
}

// Opciones de la mesa: personas, pide la cuenta, nombre (para llevar), liberar.
export function MesaMas({ d, cerrar }) {
  const { abrir } = useApp();
  const cu = cuentaDe(d.id);
  const [pers, setPers] = useState(cu ? cu.pers || 0 : 0);
  const [nom, setNom] = useState(cu ? cu.llevar || '' : '');
  if (!cu) return null;
  const vacia = !Object.keys(cu.cart.q).length && !Object.keys(cu.env || {}).length;
  return html`<${Hoja} titulo=${nombreCuenta(cu)} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`
      <div class="campo"><span>¿Cuántas personas?</span><${Chips} opciones=${[1, 2, 3, 4, 5, 6, 8, 10].map(v => ({ v, n: String(v) }))} valor=${pers} onCambio=${setPers} /></div>
      ${!cu.mesa && html`<label class="campo"><span>Nombre de quien espera</span><input type="text" autocomplete="off" value=${nom} placeholder="Opcional" maxlength="30" aria-label="Nombre" onInput=${e => setNom(e.target.value)} /></label>`}
      <${Interruptor} on=${!!cu.pide} onCambio=${v => { marcarCuenta(cu.id, { pide: v }); }} titulo="Pide la cuenta" sub="La mesa sale en ámbar en la sala" />
      <div class="chips centro-chips">
        <button type="button" class="chip toca" onClick=${() => c(() => abrir('mesaMover', { id: cu.id }))}>${cu.mesa ? 'Mover de mesa' : 'Pasar a una mesa'}</button>
        <button type="button" class="chip toca" onClick=${() => c(() => abrir('mesaMover', { id: cu.id, juntar: true }))}>Juntar con otra</button>
        ${vacia && html`<button type="button" class="chip toca" onClick=${() => c(() => { cerrarCuenta(cu.id); ponAbierta({ id: null, agregar: false }); avisar('Listo'); })}>${cu.mesa ? 'Liberar la mesa' : 'Quitar el pedido'}</button>`}
      </div>`,
    pie: html`<button type="button" class="btn toca" onClick=${() => { marcarCuenta(cu.id, { pers, llevar: cu.mesa ? cu.llevar : nom.trim() }); c(); }}>Guardar</button>`
  })} />`;
}

// Mover a una mesa libre, o juntar con otra mesa ocupada.
export function MesaMover({ d, cerrar }) {
  const { S, D, P } = useApp();
  const cu = cuentaDe(d.id);
  if (!cu) return null;
  const conf = confMesas(S), cuentas = cuentasAbiertas(S), prods = listaProductos();
  const libres = conf.zonas.map(z => ({ z, l: mesasDe(z).filter(m => !cuentas.some(x => x.mesa === m)) })).filter(x => x.l.length);
  const otras = cuentas.filter(x => x.id !== cu.id);
  return html`<${Hoja} titulo=${d.juntar ? 'Juntar ' + nombreCuenta(cu) + ' con…' : '¿A qué mesa pasa?'} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: d.juntar ? (otras.length ? html`<div class="pila" style="gap:8px">${otras.map(x => html`<button type="button" key=${x.id} class="opcion toca" onClick=${() => c(() => { juntarCuentas(x.id, cu.id); abrirMesa(x.id); avisar('Juntas en ' + nombreCuenta(x)); })}>
        <span class="crece" style="display:flex;flex-direction:column"><b style="font-size:14px">${nombreCuenta(x)}</b><span class="sub">${D.m(totales(lineasDe(x.cart, prods).items, S.negocio, P).total)}</span></span><${Icono} n="sig" t=${16} c="var(--faint)" /></button>`)}</div>
        <span class="sub" style="text-align:center">Todo lo de ${nombreCuenta(cu)} pasa a la mesa que elijas.</span>` : html`<p class="vacio">No hay otra mesa abierta.</p>`)
      : (libres.length ? libres.map(x => html`<div class="campo" key=${x.z.id}>${conf.zonas.length > 1 ? html`<span>${x.z.n}</span>` : null}<div class="sala chica">${x.l.map(m => html`<button type="button" key=${m} class="mesa-f toca" onClick=${() => c(() => { moverCuenta(cu.id, m); avisar('Pasó a la mesa ' + m); })}><b>${m}</b><small>Libre</small></button>`)}</div></div>`) : html`<p class="vacio">No hay mesas libres.</p>`)
  })} />`;
}

// Para llevar: un nombre opcional y listo.
export function ParaLlevar({ d, cerrar }) {
  const [nom, setNom] = useState('');
  return html`<${Hoja} titulo="Para llevar" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<label class="campo"><span>Nombre de quien espera</span><input type="text" autocomplete="off" value=${nom} placeholder="Opcional" maxlength="30" aria-label="Nombre" onInput=${e => setNom(e.target.value)} /></label>`,
    pie: html`<button type="button" class="btn toca" onClick=${() => c(() => { const id = abrirCuenta({ llevar: nom }); ponAbierta({ id, agregar: true }); })}>Tomar el pedido</button>`
  })} />`;
}

// Dividir la cuenta: por lo que comió cada uno (se cobra una parte y el resto sigue en la mesa) o en partes iguales.
export function DividirCuenta({ d, cerrar }) {
  const { S, D, P, abrir } = useApp();
  const cu = cuentaDe(d.id), prods = listaProductos();
  const [modo, setModo] = useState('platos');
  const [sel, setSel] = useState({});
  const [n, setN] = useState(2);
  if (!cu) return null;
  const { items } = lineasDe(cu.cart, prods), tt = totales(items, S.negocio, P), total = D.redondo(tt.total);
  const elegidos = items.filter(it => sel[it.k] > 0).map(it => Object.assign({}, it, { q: sel[it.k] }));
  const ttSel = totales(elegidos, S.negocio, P), totSel = D.redondo(ttSel.total);
  const pon = (it, x) => setSel(Object.assign({}, sel, { [it.k]: Math.max(0, Math.min(it.q, Math.round(x * 1000) / 1000)) }));
  const cobrarParte = c => {
    if (!elegidos.length) { avisar('Marca lo que paga esta persona'); return; }
    const qs = {}; elegidos.forEach(it => { qs[it.k] = it.q; });
    const todo = elegidos.length === items.length && elegidos.every(it => Math.abs(it.q - items.find(x => x.k === it.k).q) < 1e-9);
    const ant = cu.res ? Math.min(disponibleRes(cu.res), totSel) : 0;
    c(() => abrir('cobrar', { items: elegidos, tt: ttSel, mesa: cu.id, parte: !todo, anticipo: ant, titulo: 'Cobrar · ' + nombreCuenta(cu), onListo: venta => { usarAnticipo(cu.res, venta); if (todo) { cerrarCuenta(cu.id); ponAbierta({ id: null, agregar: false }); } else quitarDeCuenta(cu.id, qs); } }));
  };
  const cobrarIguales = c => c(() => abrir('cobrar', { items, tt, mesa: cu.id, partes: n, anticipo: cu.res ? Math.min(disponibleRes(cu.res), total) : 0, titulo: 'Cobrar · ' + nombreCuenta(cu), onListo: venta => { usarAnticipo(cu.res, venta); cerrarCuenta(cu.id); ponAbierta({ id: null, agregar: false }); } }));
  return html`<${Hoja} titulo="Dividir la cuenta" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`
      <div class="segmento" style="width:100%" role="tablist">${[['platos', 'Por lo que comió'], ['iguales', 'Partes iguales']].map(o => html`<button type="button" key=${o[0]} role="tab" aria-selected=${modo === o[0] ? 'true' : 'false'} style="flex:1" class=${modo === o[0] ? 'on' : ''} onClick=${() => setModo(o[0])}>${o[1]}</button>`)}</div>
      ${modo === 'platos' ? html`<span class="sub" style="text-align:center">Marca lo que paga esta persona. Lo demás sigue en la mesa.</span>
        <div class="pila" style="gap:4px">${items.map(it => { const x = sel[it.k] || 0, paso = it.u ? it.q : it.fr || 1; return html`<div class="fila" key=${it.k} style="min-height:48px;gap:8px">
          <span class="crece" style="display:flex;flex-direction:column;min-width:0"><b class="corta" style="font-size:14px">${it.n}</b><span class="sub num">${verQ(it.q, it.u)} en la mesa · ${D.m(it.p)}${it.u ? ' / ' + it.u : ' c/u'}</span></span>
          <button type="button" class="icono-btn chico toca" aria-label="Uno menos" onClick=${() => pon(it, x - paso)}><${Icono} n="menos1" t=${14} g=${2.6} /></button><b class="num" style="min-width:26px;text-align:center">${verQ(x)}</b><button type="button" class="icono-btn chico toca" aria-label="Uno más" onClick=${() => pon(it, x + paso)}><${Icono} n="mas1" t=${14} g=${2.6} /></button></div>`; })}</div>
        <div class="fila" style="justify-content:space-between"><span class="sub">Paga esta persona</span><b class="num" style="font-size:22px">${D.m(totSel)}</b></div>`
      : html`<div class="campo"><span>¿Entre cuántos?</span><${Chips} opciones=${[2, 3, 4, 5, 6, 8].map(v => ({ v, n: String(v) }))} valor=${n} onCambio=${setN} /></div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:2px"><span class="sub">Cada uno paga</span><b class="num" style="font-size:32px;letter-spacing:-0.02em">${D.m(D.redondo(total / n))}</b>${D.dual && html`<span class="sub num">${D.st(D.redondo(total / n))}</span>`}<span class="sub faint">Total ${D.m(total)} · cada parte con su forma de pago</span></div>`}`,
    pie: modo === 'platos' ? html`<button type="button" class=${'btn toca' + (elegidos.length ? '' : ' apagado')} onClick=${() => cobrarParte(c)}>${elegidos.length ? 'Cobrar ' + D.m(totSel) : 'Marca lo que paga'}</button>`
      : html`<button type="button" class="btn toca" onClick=${() => cobrarIguales(c)}>Cobrar en ${n} partes</button>`
  })} />`;
}

// ---------- Ajustes › Mesas ----------
export function AjustesMesas() {
  const { S, abrir, ir, puede } = useApp();
  const conf = confMesas(S);
  const [editar, setEditar] = useState('');
  const [f, setF] = useState({ n: '', de: '', a: '' });
  const guardar = o => cambiarNegocio({ mesas: Object.assign({}, conf, o) });
  const empezar = z => { setEditar(z.id); setF({ n: z.n, de: String(z.de), a: String(z.a) }); };
  const listo = () => {
    const de = Math.max(1, Math.round(numero(f.de))), a = Math.round(numero(f.a));
    if (!f.n.trim()) { avisar('Ponle nombre a la zona'); return; }
    if (!(a >= de)) { avisar('La última mesa debe ser igual o mayor que la primera'); return; }
    if (a - de >= 80) { avisar('Hasta 80 mesas por zona'); return; }
    const otras = conf.zonas.filter(z => z.id !== editar);
    if (otras.some(z => !(a < z.de || de > z.a))) { avisar('Esos números ya están en otra zona'); return; }
    const z = { id: editar === 'nueva' ? 'z' + Date.now().toString(36) : editar, n: f.n.trim(), de, a };
    guardar({ zonas: conf.zonas.map(x => x.id === editar ? z : x).concat(editar === 'nueva' ? [z] : []) }); setEditar('');
  };
  const quitar = z => {
    if (conf.zonas.length === 1) { avisar('Deja al menos una zona'); return; }
    if ((S.cuentas || []).some(c => mesasDe(z).includes(c.mesa))) { avisar('Tiene mesas abiertas: cóbralas primero'); return; }
    guardar({ zonas: conf.zonas.filter(x => x.id !== z.id) }); setEditar('');
  };
  const ultima = conf.zonas.reduce((m, z) => Math.max(m, z.a), 0);
  const Editor = html`<div class="pila entra mesa-zona-ed" style="gap:10px">
    <label class="campo"><span>Nombre de la zona</span><input type="text" autocomplete="off" value=${f.n} placeholder="Salón, Terraza…" maxlength="20" aria-label="Nombre de la zona" onInput=${e => setF(Object.assign({}, f, { n: e.target.value }))} /></label>
    <div class="fila" style="gap:10px"><label class="campo crece"><span>Desde la mesa</span><input class="num" type="text" inputmode="numeric" value=${f.de} aria-label="Primera mesa" onInput=${e => setF(Object.assign({}, f, { de: e.target.value }))} /></label><label class="campo crece"><span>Hasta la mesa</span><input class="num" type="text" inputmode="numeric" value=${f.a} aria-label="Última mesa" onInput=${e => setF(Object.assign({}, f, { a: e.target.value }))} /></label></div>
    <div class="chips centro-chips"><button type="button" class="btn2 chico acento toca" onClick=${listo}>Guardar</button><button type="button" class="btn2 chico toca" onClick=${() => setEditar('')}>Cancelar</button>${editar !== 'nueva' && html`<button type="button" class="btn2 chico toca" onClick=${() => quitar(conf.zonas.find(z => z.id === editar))}>Quitar la zona</button>`}</div></div>`;
  const hayMesonero = (S.roles || []).some(r => r.id === 'mesonero');
  return html`<div class="pila" style="gap:12px">
    <span class="tasa-grupo" style="padding-top:0;color:var(--ink)">Zonas y mesas</span>
    ${conf.zonas.map(z => editar === z.id ? Editor : html`<div class="fila" key=${z.id} style="min-height:48px"><span class="crece" style="display:flex;flex-direction:column"><b style="font-size:14px">${z.n}</b><span class="sub">Mesas ${z.de} a ${z.a}</span></span><button type="button" class="btn2 chico toca" onClick=${() => empezar(z)}>Cambiar</button></div>`)}
    ${editar === 'nueva' ? Editor : html`<div class="chips centro-chips"><button type="button" class="btn2 chico acento toca" onClick=${() => { setEditar('nueva'); setF({ n: '', de: String(ultima + 1), a: String(ultima + 5) }); }}><${Icono} n="mas1" t=${14} g=${2.4} />Zona</button></div>`}
    <span class="tasa-grupo" style="color:var(--ink)">Comandas</span>
    <${Interruptor} on=${!!conf.imprimir} onCambio=${v => guardar({ imprimir: v })} titulo="Imprimir en cocina" sub=${'Sale por la impresora de tickets (' + (ajustesImpresora().modo === 'bluetooth' ? 'Bluetooth' : 'del sistema') + ')'} />
    <${Interruptor} on=${!!conf.barra} onCambio=${v => guardar({ barra: v })} titulo="Bebidas a la barra" sub="Las bebidas salen en un ticket aparte" />
    <span class="tasa-grupo" style="color:var(--ink)">Cobrar</span>
    <${Interruptor} on=${!!conf.propina} onCambio=${v => guardar({ propina: v })} titulo="Ofrecer propina" sub=${'Sugerida ' + conf.pct + ' %. Queda aparte de la venta'} />
    ${conf.propina && html`<div class="campo entra"><span>Propina sugerida</span><${Chips} opciones=${[5, 10, 15].map(v => ({ v, n: v + ' %' }))} valor=${conf.pct} onCambio=${v => guardar({ pct: v })} /></div>`}
    <div class="chips centro-chips">
      <button type="button" class="btn2 chico toca" onClick=${() => ir('cocina')}><${Icono} n="cocina" t=${14} />Pantalla Cocina</button>
      ${puede('equipo') && !hayMesonero && html`<button type="button" class="btn2 chico toca" onClick=${() => { crearMesonero(); avisar('Rol Mesonero creado: dáselo en Equipo'); }}><${Icono} n="personas" t=${14} />Crear el rol Mesonero</button>`}
    </div>
  </div>`;
}
export function crearMesonero() {
  if ((leer().roles || []).some(r => r.id === 'mesonero')) return;
  cambiar(s => Object.assign({ roles: (s.roles || []).concat([ROL_MESONERO()]) }, nota(s, 'Creó el rol “Mesonero”')));
}
