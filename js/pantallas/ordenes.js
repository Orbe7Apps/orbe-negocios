// Órdenes de trabajo y pedidos: se reciben, se les hace seguimiento por estados y notas,
// se cobran con anticipo y saldo, y se mandan en PDF por WhatsApp o se imprimen.
import { html, useState, useEffect, useRef } from '../lib/preact-htm.js';
import { useApp } from '../ctx.js';
import { BotonAyuda, Volver } from '../ayuda.js';
import { Frase } from '../guias.js';
import { Escena } from './empezar.js';
import { ESTADOS_ORDEN, numeroOrden, anticipoDe, ordenAbierta, ordenAtrasada, nuevaOrden, editarOrden, estadoOrden, notaOrden, avisadoOrden, anticipoOrden, entregarOrden, cancelarOrden, listaProductos, listaClientes, nuevoCliente, vender } from '../datos.js';
import { Hoja, Icono, Chips, avisar, iniciales, TONOS, hora, fechaCorta, hace, FotoDiseno } from '../ui.js';
import { buscar } from '../buscar.js';
import { textosProducto } from './grupos.js';
import { usePagos, useMonto, numero } from './pagos.js';
import { totales } from './vender.js';
import { nuevoCarrito, verQ } from '../carrito.js';
import { CampoFecha } from '../elegir.js';
import { pdfOrden, compartirPDF, imprimirOrden, mensajeOrden, enlaceWA, cargarPDF } from '../ordenpdf.js';

const DIA = 86400000;
export const estadoDe = k => ESTADOS_ORDEN.find(e => e.k === k) || { k, n: k === 'cancelada' ? 'Cancelada' : k, tono: 't-ros', c: 'var(--out)' };
const avance = o => o.estado === 'cancelada' ? 0 : (ESTADOS_ORDEN.findIndex(e => e.k === o.estado) + 1) / ESTADOS_ORDEN.length;
// Cuándo se entrega, dicho como lo diría una persona.
export function cuando(t, ahora = Date.now()) {
  if (!t) return 'sin fecha';
  const d0 = new Date(ahora); d0.setHours(0, 0, 0, 0);
  const dias = Math.floor((t - d0.getTime()) / DIA), h = hora(t);
  if (dias === 0) return 'hoy ' + h; if (dias === 1) return 'mañana ' + h; if (dias === -1) return 'ayer ' + h;
  if (dias > 1 && dias < 7) return new Date(t).toLocaleDateString('es', { weekday: 'short' }).replace('.', '') + ' ' + h;
  return fechaCorta(t) + ' ' + h;
}
const atrasoTxt = (o, ahora = Date.now()) => { const d = Math.floor((ahora - o.entrega) / DIA); return d >= 1 ? 'Atrasada ' + d + (d === 1 ? ' día' : ' días') : 'Atrasada'; };
export function useOrden() {
  const { S, P } = useApp();
  return { total: o => totales(o.items, S.negocio, P).total, saldo: o => Math.max(0, totales(o.items, S.negocio, P).total - anticipoDe(o.id)) };
}
const nombreCli = (S, o) => (S.clientes.find(c => c.id === o.cli) || {}).n || 'Sin cliente';

// ---------- tarjeta de una orden ----------
function TarjetaOrden({ o, i, compacta, arrastrable, tablero }) {
  const { S, D, abrir } = useApp();
  const { total, saldo } = useOrden();
  const e = estadoDe(o.estado), tarde = ordenAtrasada(o), ant = anticipoDe(o.id), resp = (S.perfiles.find(p => p.id === o.resp) || {}).n;
  // Celular: como en la maqueta (número, estado y total arriba; abono y lo que debe; avance en tramos).
  if (!tablero && !compacta) { const paso = o.estado === 'cancelada' ? 0 : ESTADOS_ORDEN.findIndex(x => x.k === o.estado) + 1;
    return html`<button type="button" class=${'orden-tarjeta o2 toca entra' + (tarde ? ' tarde' : '') + (o.estado === 'entregada' || o.estado === 'cancelada' ? ' cerrada' : '')} style=${{ '--i': i || 0 }} onClick=${() => abrir('orden', { oid: o.id })}>
      <span class="fila" style="gap:6px"><b class="num o2-num">${numeroOrden(o)}</b>${tarde && html`<span class="pildora t-ros chica">${atrasoTxt(o)}</span>`}<span class=${'pildora chica ' + e.tono}>${o.estado === 'lista' && o.avisado ? 'Lista · avisado' : o.estado === 'cancelada' ? 'Cancelada' : e.n}</span><span class="crece"></span><b class="num o2-tot">${D.m(total(o))}</b></span>
      <b class="orden-que">${o.que}</b>
      <span class="sub corta">${nombreCli(S, o)} · entrega ${cuando(o.entrega)}${resp ? ' · ' + resp.split(' ')[0] : ''}</span>
      ${o.estado !== 'cancelada' && html`<span class="fila sub num" style="gap:6px"><span class="crece">${ant > 0 ? 'Abonó ' + D.m(ant) : 'Sin anticipo'}</span>${o.estado === 'entregada' ? html`<span class="pildora t-ver chica">Cobrada</span>` : saldo(o) > 0 ? html`<b class="o2-debe">Debe ${D.m(saldo(o))}</b>` : html`<b class="in">Pagada</b>`}</span>`}
      ${o.estado !== 'cancelada' && html`<span class="o2-pasos">${ESTADOS_ORDEN.map((x, j) => html`<i key=${x.k} class=${j < paso ? 'on' : ''} style=${j < paso ? { background: e.c } : null}></i>`)}</span>`}
    </button>`; }
  return html`<button type="button" class=${'orden-tarjeta toca entra' + (tarde ? ' tarde' : '') + (o.estado === 'entregada' || o.estado === 'cancelada' ? ' cerrada' : '')} style=${{ '--i': i || 0 }}
    draggable=${arrastrable ? 'true' : 'false'} onDragStart=${ev => { ev.dataTransfer.setData('text/plain', o.id); ev.dataTransfer.effectAllowed = 'move'; }}
    onClick=${() => abrir('orden', { oid: o.id })}>
    <span class="fila" style="gap:8px"><b class="num orden-num">${numeroOrden(o)}</b>${tarde && html`<span class="pildora t-ros"><span class="punto"></span>${atrasoTxt(o)}</span>`}<span class="crece"></span>
      ${compacta ? html`<span class="sub">${o.estado === 'entregada' ? fechaCorta(o.entregada || o.t) : cuando(o.entrega).split(' ')[0]}</span>`
        : tablero ? (o.estado === 'lista' && o.avisado && !tarde ? html`<span class="pildora t-ver">Avisado</span>` : null)
        : html`<span class=${'pildora ' + e.tono}>${o.estado === 'lista' && o.avisado ? 'Lista · avisado' : e.n}</span>`}</span>
    <b class="orden-que">${o.que}</b>
    <span class="sub corta">${nombreCli(S, o)}${compacta ? '' : ' · entrega ' + cuando(o.entrega) + (resp ? ' · ' + resp.split(' ')[0] : '')}</span>
    ${!compacta && !tablero && o.estado !== 'cancelada' && html`<span class="barra-prog"><i style=${{ width: Math.round(avance(o) * 100) + '%', background: e.c }}></i></span>`}
    ${o.estado === 'cancelada' ? html`<span class="sub">Cancelada</span>`
      : tablero && !compacta ? (saldo(o) > 0 ? html`<b class="o2-debe num" style="font-size:13px">Debe ${D.m(saldo(o))}</b>` : html`<span class="pildora t-ver chica" style="align-self:flex-start">Pagada</span>`)
      : html`<span class="fila sub num" style="gap:6px"><span class="crece corta">${compacta ? D.m(total(o)) : 'Total ' + D.m(total(o)) + (ant > 0 ? ' · abonó ' + D.m(ant) : '')}</span>${o.estado !== 'entregada' && saldo(o) > 0 && html`<b style="color:var(--ink)">Debe ${D.m(saldo(o))}</b>`}${o.estado === 'entregada' && html`<span class="pildora t-ver">Cobrada</span>`}</span>`}
  </button>`;
}

// ---------- la sección ----------
export function Ordenes() {
  const { S, D, tel, abrir, puede } = useApp();
  const { saldo } = useOrden();
  const [filtro, setFiltro] = useState('abiertas');
  const [q, setQ] = useState('');
  const [sobre, setSobre] = useState('');
  const pp = puede('ordenes'), ahora = Date.now();
  const todas = S.ordenes.slice().reverse();
  const abiertas = todas.filter(ordenAbierta), atrasadas = abiertas.filter(o => ordenAtrasada(o, ahora));
  const porCobrar = abiertas.reduce((a, o) => a + saldo(o), 0), anticipos = abiertas.reduce((a, o) => a + anticipoDe(o.id), 0);
  const textos = o => { const c = S.clientes.find(x => x.id === o.cli) || {}; return [numeroOrden(o), o.que, c.n, c.tel, o.det, o.items.map(it => it.n).join(' ')]; };
  const buscadas = q.trim() ? buscar(todas, q, textos, true) : todas;
  // Primero las atrasadas, después por fecha de entrega (las sin fecha al final).
  const orden = lista => lista.slice().sort((a, b) => (ordenAtrasada(b, ahora) - ordenAtrasada(a, ahora)) || ((a.entrega || 9e15) - (b.entrega || 9e15)));
  const nueva = () => pp ? abrir('nuevaOrden', {}) : avisar('Tu perfil no puede crear órdenes');
  const cuenta = k => abiertas.filter(o => o.estado === k).length;
  const opciones = [{ v: 'abiertas', n: 'Abiertas ' + abiertas.length }].concat(atrasadas.length ? [{ v: 'atrasadas', n: 'Atrasadas ' + atrasadas.length }] : [],
    ESTADOS_ORDEN.slice(0, 3).map(e => ({ v: e.k, n: e.n + (e.k === 'lista' ? 's' : e.k === 'recibida' ? 's' : '') + ' ' + cuenta(e.k), c: cuenta(e.k) })), [{ v: 'entregada', n: 'Entregadas', c: todas.filter(o => o.estado === 'entregada').length }, { v: 'cancelada', n: 'Canceladas', c: todas.filter(o => o.estado === 'cancelada').length }])
    // Solo los filtros que tienen algo (o el que está elegido).
    .filter(o => o.c == null || o.c > 0 || o.v === filtro);
  const filtrada = orden(buscadas.filter(o => filtro === 'abiertas' ? ordenAbierta(o) : filtro === 'atrasadas' ? ordenAtrasada(o, ahora) : o.estado === filtro));
  const Cifras = html`<div class="rejilla-2" style="gap:10px">
    <div class="tarjeta cifra entra"><span class="sub">Abiertas</span><span class="v num" style="font-size:22px">${abiertas.length}</span><span class=${'sub' + (atrasadas.length ? ' out' : ' faint')}>${atrasadas.length ? atrasadas.length + (atrasadas.length === 1 ? ' atrasada' : ' atrasadas') : 'ninguna atrasada'}</span></div>
    <div class="tarjeta cifra entra" style="--i:1"><span class="sub">Por cobrar</span><span class=${'v num' + (porCobrar > 0 ? ' amber' : '')} style="font-size:22px">${D.m(porCobrar)}</span><span class="sub faint">${anticipos > 0 ? 'anticipos ' + D.m(anticipos) : 'sin anticipos'}</span></div>
  </div>`;
  const Buscador = html`<label class="buscador entra" style=${{ width: '100%', background: 'var(--surface)', maxWidth: tel ? 'none' : '380px' }}><${Icono} n="buscar" t=${16} c="var(--muted)" /><input type="search" value=${q} onInput=${e => setQ(e.target.value)} placeholder="Buscar por cliente, número o equipo" aria-label="Buscar órdenes" /></label>`;
  const Vacio = html`<div class="tarjeta pila entra" style="align-items:center;text-align:center;padding:26px 18px">
    ${S.ordenes.length ? html`<span class="ic t-vio" style="width:52px;height:52px;border-radius:16px"><${Icono} n="orden" t=${24} /></span>` : html`<${Escena} e="ordenes" />`}
    <b style="font-size:16px">${S.ordenes.length ? 'No hay órdenes aquí' : 'Todavía no tienes órdenes'}</b>
    <span class="sub" style="line-height:1.45;max-width:320px">Anota lo que te dejan para reparar o lo que te encargan, con fecha de entrega, anticipo y seguimiento.</span>
    ${pp && !S.ordenes.length && html`<button type="button" class="btn2 lleno toca" onClick=${nueva}>+ Crear la primera orden</button>`}</div>`;

  // La frase: lo atrasado primero, después lo listo para entregar y lo que falta cobrar.
  const listas = abiertas.filter(o => o.estado === 'lista');
  const vieja = orden(atrasadas)[0];
  const FraseOrdenes = !S.ordenes.length ? null : html`<${Frase} accion=${vieja ? { t: 'Ver la orden', fn: () => abrir('orden', { oid: vieja.id }) } : null}>${!S.ordenes.length ? 'Aquí anotas lo que te dejan o te encargan, y sigues cada orden hasta entregarla.'
    : atrasadas.length ? html`<b class="r">${atrasadas.length === 1 ? '1 orden atrasada' : atrasadas.length + ' órdenes atrasadas'}</b>${vieja ? html`: <b>${numeroOrden(vieja)}</b>, ${vieja.que}` : ''}.${listas.length ? html` Y <b class="v">${listas.length} ${listas.length === 1 ? 'lista' : 'listas'}</b> para entregar.` : ''}`
    : abiertas.length ? html`Tienes <b>${abiertas.length} ${abiertas.length === 1 ? 'orden abierta' : 'órdenes abiertas'}</b>${listas.length ? html`; <b class="v">${listas.length} ${listas.length === 1 ? 'está lista' : 'están listas'}</b> para entregar` : ''}.${porCobrar > 0 ? html` Falta cobrar <b class="num">${D.m(porCobrar)}</b>.` : ''}`
    : 'No hay órdenes abiertas. Todo entregado.'}</${Frase}>`;
  if (tel) return html`
    <div class="fila entra cab-tel"><${Volver} /><h1 class="titulo crece">Órdenes</h1>${pp && html`<button type="button" class="btn-cab toca" data-tour="nueva-orden" onClick=${nueva}><${Icono} n="mas1" t=${16} g=${2.4} />Orden</button>`}<${BotonAyuda} /></div>
    ${S.ordenes.length > 0 && html`${FraseOrdenes}${Cifras}${Buscador}
    <div data-guia="filtros"><${Chips} opciones=${opciones} valor=${filtro} onCambio=${setFiltro} desliza chico /></div>`}
    <div class="pila" data-tour="ordenes">${filtrada.length ? filtrada.map((o, i) => html`<${TarjetaOrden} key=${o.id} o=${o} i=${i} />`) : Vacio}</div>`;

  // Computadora: tablero por estado; las tarjetas se arrastran de una columna a otra. Sin órdenes todavía, la escena que enseña.
  if (!S.ordenes.length) return html`<div style="max-width:560px;margin:24px auto 0">${Vacio}</div>`;
  const semana = ahora - 7 * DIA;
  const columnas = ESTADOS_ORDEN.map(e => ({ e, lista: e.k === 'entregada' ? buscadas.filter(o => o.estado === 'entregada' && (o.entregada || o.t) >= semana) : orden(buscadas.filter(o => o.estado === e.k)) }));
  const soltar = (ev, k) => {
    ev.preventDefault(); setSobre('');
    const o = S.ordenes.find(x => x.id === ev.dataTransfer.getData('text/plain'));
    if (!o || o.estado === k || !ordenAbierta(o)) return;
    if (!pp) { avisar('Tu perfil no puede cambiar órdenes'); return; }
    if (k === 'entregada') { abrir('orden', { oid: o.id, entregar: true }); return; }
    estadoOrden(o.id, k); avisar(numeroOrden(o) + ': ' + estadoDe(k).n.toLowerCase());
  };
  const canceladas = buscadas.filter(o => o.estado === 'cancelada');
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const hoyE = abiertas.filter(o => o.entrega >= d0.getTime() && o.entrega < d0.getTime() + DIA);
  return html`
    <div class="cifras tres-k">
      <div class="tarjeta cifra entra"><span class="sub">Abiertas</span><span class="v num">${abiertas.length}</span><span class=${'sub' + (atrasadas.length ? ' out' : ' faint')}>${atrasadas.length ? atrasadas.length + (atrasadas.length === 1 ? ' atrasada' : ' atrasadas') : 'ninguna atrasada'}</span></div>
      <div class="tarjeta cifra entra" style="--i:1"><span class="sub">Por cobrar</span><span class=${'v num' + (porCobrar > 0 ? ' amber' : '')}>${D.m(porCobrar)}</span><span class="sub faint">${anticipos > 0 ? 'anticipos ' + D.m(anticipos) : 'sin anticipos'}</span></div>
      <div class="tarjeta cifra entra" style="--i:2"><span class="sub">Para entregar hoy</span><span class="v num">${hoyE.length}</span><span class="sub faint corta">${hoyE.length ? hoyE.map(numeroOrden).join(', ') : 'nada para hoy'}</span></div>
    </div>
    <div class="fila entra" style="gap:12px;flex-wrap:wrap">${Buscador}<span class="crece"></span>
      ${pp && html`<button type="button" class="btn2 chico acento toca" data-tour="nueva-orden" onClick=${nueva}>+ Orden</button>`}</div>
    <div class="tablero-ordenes" data-tour="ordenes">${columnas.map(({ e, lista }) => html`
      <section key=${e.k} class=${'orden-col' + (sobre === e.k ? ' sobre' : '')} onDragOver=${ev => { ev.preventDefault(); if (sobre !== e.k) setSobre(e.k); }} onDragLeave=${ev => { if (!ev.currentTarget.contains(ev.relatedTarget)) setSobre(''); }} onDrop=${ev => soltar(ev, e.k)}>
        <h3 class="fila"><span class="crece">${e.n}</span><span class="sub num">${lista.length}</span></h3>
        ${lista.map((o, i) => html`<${TarjetaOrden} key=${o.id} o=${o} i=${i} compacta=${e.k === 'entregada'} tablero arrastrable=${pp && ordenAbierta(o)} />`)}
        ${!lista.length && html`<p class="sub faint" style="text-align:center;padding:14px 6px">${e.k === 'recibida' ? 'Las órdenes nuevas llegan aquí' : 'Arrastra una orden aquí'}</p>`}
      </section>`)}</div>
    ${canceladas.length > 0 && html`<details class="tarjeta entra"><summary class="sub" style="cursor:pointer">Canceladas (${canceladas.length})</summary><div class="lista" style="margin-top:8px">${canceladas.map(o => html`<button type="button" class="item toca" style="color:var(--ink)" onClick=${() => abrir('orden', { oid: o.id })}><b class="num orden-num">${numeroOrden(o)}</b><span class="crece corta">${o.que} · ${nombreCli(S, o)}</span><span class="sub">${fechaCorta(o.cancelada || o.t)}</span></button>`)}</div></details>`}`;
}

// ---------- detalle y seguimiento ----------
export function Orden({ d, cerrar }) {
  const { S, P, D, T, abrir, puede } = useApp();
  const { total, saldo } = useOrden();
  const o = S.ordenes.find(x => x.id === d.oid);
  const [txt, setTxt] = useState('');
  const [anotar, setAnotar] = useState(false), [verTodo, setVerTodo] = useState(false), [mas, setMas] = useState(false), [verFoto, setVerFoto] = useState(false);
  const pdf = useRef(null), pdfDe = useRef(''), cierra = useRef(null);
  const ctx = { S, P, D };
  const pp = puede('ordenes');
  // El PDF se prepara apenas se abre la orden: así el teléfono deja compartirlo al tocar el botón.
  const firma = o ? JSON.stringify([o.estado, o.items, o.que, o.det, o.entrega, o.resp, anticipoDe(o.id), S.negocio.logo ? S.negocio.logo.length : 0, S.negocio.condOrden, o.foto ? o.foto.length : 0]) : '';
  useEffect(() => { if (!o || pdfDe.current === firma) return; pdfDe.current = firma; pdf.current = null; pdfOrden(o, ctx).then(b => { if (pdfDe.current === firma) pdf.current = b; }).catch(() => {}); }, [firma]);
  useEffect(() => { if (o && d.entregar) avisar('Toca “Entregar” para cobrar y cerrar la orden'); }, []);
  if (!o) return null;
  const e = estadoDe(o.estado), abierta = ordenAbierta(o), ant = anticipoDe(o.id), tot = total(o), deb = saldo(o);
  const cli = S.clientes.find(c => c.id === o.cli) || {};
  const quien = id => ((S.perfiles.find(p => p.id === id) || {}).n || '').split(' ')[0];
  const idx = ESTADOS_ORDEN.findIndex(x => x.k === o.estado);

  const avisar2 = () => { if (!cli.tel) { avisar('El cliente no tiene teléfono: agrégalo en Editar orden'); return false; } window.open(enlaceWA(cli.tel, mensajeOrden(Object.assign({}, o, { estado: 'lista' }), ctx), P.id), '_blank', 'noopener'); avisadoOrden(o.id); return true; };
  const pasar = k => {
    if (!pp) { avisar('Tu perfil no puede cambiar órdenes'); return; }
    if (k === 'entregada') { entregar(); return; }
    estadoOrden(o.id, k); avisar(numeroOrden(o) + ': ' + estadoDe(k).n.toLowerCase());
  };
  // Entregar: se cobra lo que falta (si falta algo) y la orden queda unida a esa venta.
  function entregar() {
    const c = cierra.current;
    if (!pp) { avisar('Tu perfil no puede entregar órdenes'); return; }
    if (!puede('vender')) { avisar('Tu perfil no puede cobrar'); return; }
    const items = o.items.map(it => Object.assign({}, it)), tt = totales(items, S.negocio, P);
    if (!items.length) { avisar('Agrega los trabajos o productos antes de entregar'); return; }
    if (D.redondo(tt.total - ant) <= 0.004) {
      const venta = vender({ items, pagos: [{ m: 'Anticipo', v: D.redondo(tt.total) }], cli: o.cli, suc: o.suc, total: tt.total, orden: o.id });
      venta.imp = tt.imp; venta.impTxt = tt.txt;
      entregarOrden(o.id, venta.id);
      c(() => { avisar(numeroOrden(o) + ' entregada: ya estaba pagada'); abrir('recibo', { venta, nueva: true }); });
      return;
    }
    c(() => abrir('cobrar', { items, tt, cli: o.cli, anticipo: ant, orden: o.id, titulo: 'Entregar ' + numeroOrden(o), onListo: venta => entregarOrden(o.id, venta.id) }));
  }
  const enviar = async () => {
    try {
      const b = pdf.current || await pdfOrden(o, ctx);
      const r = await compartirPDF(b, o, ctx);
      if (r !== 'cancelado') notaOrden(o.id, r === 'compartido' ? 'Se envió el PDF' : 'Se descargó el PDF' + (cli.tel ? ' y se abrió WhatsApp' : ''));
    } catch (er) { avisar('No pude preparar el PDF. Prueba otra vez.'); }
  };
  const agregarNota = () => { const t = txt.trim(); if (!t) return; notaOrden(o.id, t); setTxt(''); setAnotar(false); if (document.activeElement) document.activeElement.blur(); avisar('Nota agregada'); };
  // WhatsApp del cliente: si está lista, el aviso de “lista para retirar”; si no, la orden con su total y saldo.
  const escribir = () => { if (o.estado === 'lista' && abierta) { avisar2(); return; } window.open(enlaceWA(cli.tel, mensajeOrden(o, ctx), P.id), '_blank', 'noopener'); };
  const tarde = ordenAtrasada(o), hist = o.hist.slice().reverse();
  const pct = tot > 0 ? Math.min(100, Math.round(ant / tot * 100)) : 0;
  const Paso = ({ h, i }) => { const ex = h.e ? estadoDe(h.e) : null; return html`<div key=${h.t + '-' + i} class="entra" style=${{ '--c': ex ? ex.c : h.ant ? 'var(--in)' : 'var(--faint)', '--i': i }}>
    <b>${ex ? (h.e === 'recibida' ? 'Recibida' : 'Pasó a ' + ex.n) : h.ant ? h.tipo + ' ' + D.m(h.ant) : h.txt || 'Nota'}</b>${h.ant && h.m ? html`<span class="sub"> · ${h.m}</span>` : null}
    <span class="sub faint" style="display:block">${[quien(h.por), Date.now() - h.t < 2 * DIA ? cuando(h.t) : hace(h.t)].filter(Boolean).join(' · ')}</span></div>`; };
  const Accion = ({ ic, t, fn, rojo }) => html`<button type="button" class=${'orden-acc toca' + (rojo ? ' rojo' : '')} onClick=${fn}><i><${Icono} n=${ic} t=${20} /></i><span>${t}</span></button>`;

  return html`<${Hoja} titulo=${o.que || numeroOrden(o)} onCerrar=${cerrar} contenido=${c => (cierra.current = c, {
    cuerpo: html`
      <div class="orden-chips">
        <span class="pildora t-vio">${numeroOrden(o)}</span>
        ${o.estado === 'cancelada' ? null : o.estado === 'entregada' ? html`<span class="pildora t-ver">Entregada</span>`
          : tarde ? html`<span class="pildora t-ros"><${Icono} n="reloj" t=${13} />${atrasoTxt(o)} · era ${cuando(o.entrega)}</span>`
          : html`<span class="pildora orden-gris"><${Icono} n="reloj" t=${13} />Entrega ${o.entrega ? cuando(o.entrega) : 'sin fecha'}</span>`}
        ${o.resp && quien(o.resp) ? html`<span class="pildora orden-gris">${quien(o.resp)}</span>` : null}
      </div>
      ${o.estado === 'cancelada' ? html`<div class="tarjeta fila" style="background:var(--out-soft);box-shadow:none;gap:10px"><${Icono} n="alerta" t=${18} c="var(--out)" /><span class="sub" style="color:var(--ink)">Cancelada ${fechaCorta(o.cancelada || o.t)}${(hist.find(h => h.e === 'cancelada') || {}).txt ? ': ' + hist.find(h => h.e === 'cancelada').txt : ''}</span></div>`
        : html`<div class="orden-tramos" role="group" aria-label="Estado de la orden">${ESTADOS_ORDEN.map((x, i) => html`<button type="button" key=${x.k} class=${'toca' + (i <= idx ? ' hecho' : '')} disabled=${!abierta || !pp} aria-current=${i === idx ? 'step' : 'false'} onClick=${() => i !== idx && pasar(x.k)}><i></i><span>${x.n}</span></button>`)}</div>`}
      ${o.estado !== 'cancelada' && html`<div class="tarjeta orden-dinero">
        ${o.estado === 'entregada' ? html`<span class="sub">Cobrada</span><b class="num">${D.m(tot)}</b>`
          : deb > 0 ? html`<span class="sub">Falta cobrar</span><b class="num amber">${D.m(deb)}</b>${D.dual ? html`<span class="sub faint num">${D.st(deb)}</span>` : null}`
          : html`<span class="sub">${tot > 0 ? 'Ya está pagada' : 'Sin precio todavía'}</span><b class="num">${D.m(tot)}</b>`}
        ${o.estado !== 'entregada' && tot > 0 && html`<div class="orden-barra" aria-hidden="true"><i style=${{ width: pct + '%' }}></i></div>
          <div class="orden-ley"><span>Abonó <b class="num">${D.m(ant)}</b></span><span>Total <b class="num">${D.m(tot)}</b></span></div>`}
      </div>`}
      <div class="tarjeta pila orden-cli">
        <div class="fila" style="gap:12px">
          <span class="ic t-vio" style="width:42px;height:42px;border-radius:14px;font-weight:700;font-size:14px">${cli.n ? iniciales(cli.n) : '?'}</span>
          <span class="crece" style="display:flex;flex-direction:column;gap:1px;min-width:0"><b class="corta" style="font-size:15px">${cli.n || 'Sin cliente'}</b>${cli.tel ? html`<span class="sub">${cli.tel}</span>` : null}</span>
          ${cli.tel && html`<button type="button" class="icono-btn toca orden-wa" aria-label=${'Escribirle a ' + (cli.n || 'el cliente') + ' por WhatsApp'} title="WhatsApp" onClick=${escribir}><${Icono} n="whatsapp" t=${20} /></button>`}
        </div>
        ${o.items.map(it => html`<div class="pila" style="gap:2px"><div class="fila num" style="gap:8px;font-size:14px;font-weight:600"><span class="crece corta">${it.q > 1 ? it.q + ' × ' : ''}${it.n}</span><span>${D.m(it.q * it.p)}</span></div>${it.pz && it.pz.length ? html`<span class="sub faint" style="font-size:12px;line-height:1.4">Lleva ${it.pz.map(z => String(Math.round(z.q * it.q * 1000) / 1000).replace('.', ',') + '× ' + z.n).join(' + ')}</span>` : null}</div>`)}
        ${!o.items.length && html`<span class="sub">Todavía no tiene qué cobrar: tócala en “Más” → “Editar orden”.</span>`}
        ${o.det && html`<div class="orden-nota">${o.det}</div>`}
        ${o.foto && html`<button type="button" class=${'orden-foto toca' + (verFoto ? ' grande' : '')} aria-label=${verFoto ? 'Achicar la foto del diseño' : 'Ver la foto del diseño'} onClick=${() => setVerFoto(!verFoto)}><img src=${o.foto} alt="Diseño" draggable="false" /><span>Diseño</span></button>`}
      </div>
      <div class="orden-accs">
        <${Accion} ic="doc" t="PDF" fn=${enviar} />
        <${Accion} ic="imprimir" t="Imprimir" fn=${() => { imprimirOrden(o, ctx); notaOrden(o.id, 'Se imprimió'); }} />
        ${abierta && pp && deb > 0 && html`<${Accion} ic="billete" t="Abonar" fn=${() => c(() => abrir('abonoOrden', { oid: o.id }))} />`}
        ${abierta && pp && html`<${Accion} ic="mas" t=${mas ? 'Menos' : 'Más'} fn=${() => setMas(!mas)} />`}
      </div>
      ${mas && abierta && pp && html`<div class="rejilla-2 entra" style="gap:10px"><button type="button" class="btn2 toca" style="min-height:48px;border-radius:24px" onClick=${() => c(() => abrir('nuevaOrden', { oid: o.id }))}><${Icono} n="lapiz" t=${15} />Editar orden</button><button type="button" class="btn2 rojo toca" style="min-height:48px;border-radius:24px" onClick=${() => c(() => abrir('cancelarOrden', { oid: o.id }))}>Cancelar orden</button></div>`}
      <b class="orden-sec">Seguimiento</b>
      <div class="tarjeta orden-seg">
        <div class="orden-linea">${(verTodo ? hist : hist.slice(0, 1)).map((h, i) => html`<${Paso} h=${h} i=${i} />`)}</div>
        ${hist.length > 1 && html`<button type="button" class="ver-mas toca" style="padding-bottom:0" onClick=${() => setVerTodo(!verTodo)}>${verTodo ? 'Ver menos' : 'Ver todo (' + hist.length + ')'}</button>`}
      </div>
      ${abierta && pp && (anotar ? html`<div class="fila entra" style="gap:8px"><label class="buscador crece" style="background:var(--fill2)"><input type="text" value=${txt} placeholder="Escribe la nota…" aria-label="Nota para el seguimiento" autocomplete="off" onInput=${ev => setTxt(ev.target.value)} onKeyDown=${ev => { if (ev.key === 'Enter') agregarNota(); }} /></label><button type="button" class="btn2 chico acento toca" onClick=${agregarNota}>Anotar</button></div>`
        : html`<div style="text-align:center"><button type="button" class="btn2 chico suave-acc toca" onClick=${() => setAnotar(true)}>+ Anotar algo</button></div>`)}`,
    pie: abierta && pp ? html`<button type="button" class="btn toca" onClick=${() => o.estado === 'recibida' ? pasar('proceso') : o.estado === 'proceso' ? (pasar('lista'), cli.tel && avisar2()) : entregar()}>${o.estado === 'recibida' ? 'Pasar a En proceso' : o.estado === 'proceso' ? 'Pasar a Lista' + (cli.tel ? ' y avisar' : '') : deb > 0 ? 'Entregar y cobrar ' + D.m(deb) : 'Entregar'}</button>`
      : o.venta && S.ventas.find(v => v.id === o.venta) ? html`<button type="button" class="btn2 toca" style="min-height:50px;border-radius:25px" onClick=${() => c(() => abrir('recibo', { venta: S.ventas.find(v => v.id === o.venta) }))}>Ver el recibo de la venta</button>` : null
  })} />`;
}

// ---------- crear o editar ----------
const enDias = (dias, h = 17) => { const x = new Date(); x.setDate(x.getDate() + dias); x.setHours(h, 0, 0, 0); return x.getTime(); };

// Los productos de la orden pasan a la pantalla de Pedido como un carrito (con el precio que tenían) y vuelven como líneas.
// Los trabajos escritos a mano (libres) se quedan en la orden: no pasan por la cuadrícula.
function carritoDe(items, prods) {
  const cart = nuevoCarrito();
  items.filter(it => !it.libre).forEach(it => {
    const k = it.vid ? it.pid + '~' + it.vid : it.pid, p = prods.find(x => x.id === it.pid); if (!p) return;
    cart.q[k] = (cart.q[k] || 0) + it.q;
    const v = it.vid && Array.isArray(p.vars) ? p.vars.find(x => x.id === it.vid) : null, base = v && v.p > 0 ? v.p : p.p;
    if (Math.abs(base - it.p) > 1e-9) cart.meta[k] = { pm: it.p };
  });
  return cart;
}
const lineaOrden = it => { const x = Object.assign({}, it); delete x.k; delete x.pLista; delete x.promo; delete x.desc; return x; };

export function NuevaOrden({ d, cerrar }) {
  const { S, D, T, abrir, yo, tel, elegirPara } = useApp();
  const o0 = d.oid ? S.ordenes.find(x => x.id === d.oid) : null;
  const tipoBase = T.id === 'comida' || T.id === 'online' ? 'pedido' : 'trabajo';
  // Al volver de elegir los productos la orden sigue como se dejó (borrador).
  const B = d.borrador || null;
  const [f, setF] = useState(() => B ? B.f : o0 ? { tipo: o0.tipo, cli: o0.cli, que: o0.que, det: o0.det || '', foto: o0.foto || '', items: o0.items.map(it => Object.assign({}, it)), entrega: o0.entrega || 0, resp: o0.resp || '' }
    : { tipo: d.tipo || tipoBase, cli: d.cli || '', que: d.que || '', det: d.det || '', foto: d.foto || '', items: (d.items || []).map(it => Object.assign({}, it)), entrega: enDias(1), resp: yo ? yo.id : '' });
  const pon = x => setF(v => Object.assign({}, v, x));
  const [qc, setQc] = useState(B ? B.qc : '');
  const [telNuevo, setTelNuevo] = useState(B ? B.telNuevo : '');
  // El anticipo se escribe en la moneda de la forma de pago (Pago Móvil → Bs).
  const moAnt = useMonto(B ? B.ant : '');
  const fp = usePagos(m => o0 ? 0 : moAnt.total(m), S.negocio.pays, undefined, undefined, moAnt);
  const antV = fp.total;
  const cli = S.clientes.find(c => c.id === f.cli);
  const clientes = listaClientes(), sugeridos = qc.trim() ? buscar(clientes, qc, c => [c.n, c.tel], true).slice(0, 4) : [];
  const prods = listaProductos();
  const total = f.items.reduce((a, it) => a + it.q * it.p, 0);
  const ponItem = (i, x) => pon({ items: f.items.map((it, k) => k === i ? Object.assign({}, it, x) : it) });
  const libre = n => pon({ items: f.items.concat([{ pid: 'libre:' + Math.random().toString(36).slice(2, 8), n, q: 1, p: 0, c: 0, libre: true }]) });
  // − / + como en el carrito de Vender; en 0 se quita.
  const cambiarQ = (i, dq) => { const it = f.items[i], q = Math.round((it.q + dq * (it.fr || 1)) * 1000) / 1000; if (q <= 0) pon({ items: f.items.filter((_, k) => k !== i) }); else ponItem(i, { q }); };
  // “Elegir productos”: la cuadrícula de Vender ocupa la pantalla; “Listo” vuelve aquí con lo elegido.
  const elegir = c => {
    const borrador = { f, qc, telNuevo, ant: moAnt.txt };
    const volver = items => abrir('nuevaOrden', Object.assign({}, d, { borrador: Object.assign({}, borrador, { f: Object.assign({}, f, { items }) }) }));
    const libresYa = f.items.filter(it => it.libre);
    c(() => elegirPara({ modo: 'orden', titulo: o0 ? 'Editar ' + numeroOrden(o0) : f.tipo === 'pedido' ? 'Nuevo pedido' : 'Nueva orden', cart: carritoDe(f.items, prods),
      onListo: r => { const nuevas = r.items.map(lineaOrden); volver(nuevas.filter(it => !it.libre).concat(libresYa, nuevas.filter(it => it.libre))); },
      onVolver: () => volver(f.items) }));
  };
  const hayProds = f.items.some(it => !it.libre), cosas = T.inv ? 'productos' : 'servicios';
  // Textos de taller (equipo que se recibe, estado en que llega) solo en el rubro Taller; los demás, neutrales.
  const taller = S.negocio.rubro === 'taller', ped = f.tipo === 'pedido';
  const perfiles = S.perfiles.filter(p => !p.inactivo && !p.borrado);
  const guardar = c => {
    let cid = f.cli;
    if (!cid && !qc.trim()) { avisar('Elige o escribe el cliente'); return; }
    if (!f.que.trim()) { avisar(ped ? 'Escribe qué te piden' : taller ? 'Escribe qué te dejan o qué hay que hacer' : 'Escribe qué hay que hacer'); return; }
    if (f.items.some(it => !it.n.trim())) { avisar('Hay un trabajo sin nombre'); return; }
    if (antV > 0 && !fp.ok) { avisar('Reparte el anticipo entre las formas de pago'); return; }
    if (antV > total + 0.004 && total > 0) { avisar('El anticipo es más que el total'); return; }
    if (!cid) cid = nuevoCliente({ n: qc.trim(), tel: telNuevo.trim() }).id;
    const datos = { tipo: f.tipo, cli: cid, que: f.que.trim(), det: f.det.trim(), foto: f.foto || '', items: f.items.map(it => Object.assign({}, it, { n: it.n.trim() })), entrega: f.entrega || 0, resp: f.resp };
    if (o0) { editarOrden(o0.id, datos); c(() => { avisar('Orden guardada'); abrir('orden', { oid: o0.id }); }); return; }
    const o = nuevaOrden(datos, antV > 0 ? fp.pagos() : null);
    c(() => { avisar(numeroOrden(o) + ' creada'); abrir('orden', { oid: o.id }); });
  };
  const rapidas = [[0, 'Hoy'], [1, 'Mañana'], [3, 'En 3 días'], [7, 'En 1 semana']];
  return html`<${Hoja} titulo=${o0 ? 'Editar ' + numeroOrden(o0) : 'Nueva orden'} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`
      ${!o0 && html`<div class="segmento" style="width:100%">${[['trabajo', 'Orden de trabajo'], ['pedido', 'Pedido']].map(x => html`<button type="button" style="flex:1" class=${f.tipo === x[0] ? 'on' : ''} onClick=${() => pon({ tipo: x[0] })}>${x[1]}</button>`)}</div>`}
      <div class="campo"><span>Cliente</span>
        ${cli ? html`<div class="tarjeta fila entra" style="box-shadow:none;background:var(--fill2);padding:10px 12px;gap:10px"><span class=${'logo redondo ' + TONOS[Math.max(0, S.clientes.indexOf(cli)) % 5]} style="width:34px;height:34px;font-size:12px">${iniciales(cli.n)}</span><span class="crece" style="display:flex;flex-direction:column"><b style="font-size:14px">${cli.n}</b><span class="sub">${cli.tel || 'sin teléfono'}</span></span><button type="button" class="btn2 chico toca" onClick=${() => { pon({ cli: '' }); setQc(''); }}>Cambiar</button></div>`
        : html`<input type="text" value=${qc} placeholder="Nombre del cliente" autocomplete="off" aria-label="Cliente" onInput=${e => setQc(e.target.value)} />
          ${sugeridos.length > 0 && html`<div class="lista entra">${sugeridos.map(x => html`<button type="button" key=${x.id} class="item toca" style="color:var(--ink)" onClick=${() => { pon({ cli: x.id }); setQc(''); }}><span class="crece">${x.n}</span><span class="sub">${x.tel || ''}</span></button>`)}</div>`}
          ${qc.trim() && !sugeridos.some(x => x.n.toLowerCase() === qc.trim().toLowerCase()) && html`<div class="tarjeta pila entra" style="box-shadow:none;background:var(--accent-soft);padding:10px 12px;gap:8px"><span class="sub" style="color:var(--ink)">Cliente nuevo: <b>${qc.trim()}</b></span><input type="tel" inputmode="tel" value=${telNuevo} placeholder="Teléfono (para avisarle por WhatsApp)" autocomplete="off" aria-label="Teléfono del cliente nuevo" onInput=${e => setTelNuevo(e.target.value)} /></div>`}`}
      </div>
      <label class="campo"><span>${ped ? 'Qué te piden' : taller ? 'Qué se recibe y qué hay que hacer' : 'Qué hay que hacer'}</span><input type="text" value=${f.que} placeholder=${ped ? 'Ej.: 3 tortas de cumpleaños' : taller ? 'Ej.: Laptop HP 15 — no enciende' : 'Ej.: Limpieza de oficina'} autocomplete="off" onInput=${e => pon({ que: e.target.value })} /></label>
      <label class="campo"><span>${ped ? 'Detalles del pedido' : taller ? 'Detalles y estado en que llega' : 'Detalles'} (opcional)</span><textarea rows="2" value=${f.det} placeholder=${ped ? 'Sabor, tamaño, dirección de envío…' : taller ? 'Con cargador. Rayón en la tapa. Clave de desbloqueo…' : 'Dirección, medidas, lo que pidió el cliente…'} onInput=${e => pon({ det: e.target.value })}></textarea></label>
      ${(f.tipo === 'pedido' || f.foto) && html`<${FotoDiseno} foto=${f.foto} onCambio=${v => pon({ foto: v })} />`}
      <div class="campo"><span>${T.inv ? (taller ? 'Trabajos, repuestos y productos' : 'Trabajos y productos') : 'Trabajos y servicios'}</span>
        <div class="tarjeta pila" style="box-shadow:none;background:var(--fill2);padding:8px 12px;gap:0">
          ${hayProds && html`<div class="lista lineas">${f.items.map((it, i) => it.libre ? null : html`<div class="item entra" key=${it.pid + (it.vid || '') + i}>
            <span class="crece" style="display:flex;flex-direction:column;min-width:0"><b class="corta" style="font-size:14px;font-weight:600">${it.n}</b><span class="sub faint num">${D.m(it.p)}${it.u ? ' / ' + it.u : ' c/u'}</span></span>
            <span class="fila" style="gap:4px">
              <button type="button" class="icono-btn chico toca" style="width:30px;height:30px" aria-label=${'Quitar uno de ' + it.n} onClick=${() => cambiarQ(i, -1)}><${Icono} n="menos1" t=${14} g=${2.6} /></button>
              <b class="num" style="min-width:24px;text-align:center">${verQ(it.q, it.u)}</b>
              <button type="button" class="icono-btn chico toca" style="width:30px;height:30px" aria-label=${'Agregar uno de ' + it.n} onClick=${() => cambiarQ(i, 1)}><${Icono} n="mas1" t=${14} g=${2.6} /></button>
            </span>
            <b class="num" style="min-width:70px;text-align:right">${D.m(it.q * it.p)}</b>
          </div>`)}</div>`}
          ${f.items.map((it, i) => !it.libre ? null : html`<div class="orden-item entra" key=${it.pid + i}>
            <input type="text" class="crece" value=${it.n} placeholder="Trabajo" aria-label="Nombre del trabajo" onInput=${e => ponItem(i, { n: e.target.value })} />
            <input class="num orden-q" type="text" inputmode="numeric" value=${String(it.q)} aria-label="Cantidad" onInput=${e => ponItem(i, { q: Math.max(1, Math.round(numero(e.target.value)) || 1) })} />
            <input class="num orden-p" type="text" inputmode="decimal" value=${it.p ? String(it.p).replace('.', ',') : ''} placeholder="Precio" aria-label="Precio" onChange=${e => ponItem(i, { p: D.redondo(numero(e.target.value)) })} />
            <button type="button" class="icono-btn chico toca" style="width:30px;height:30px" aria-label="Quitar" onClick=${() => pon({ items: f.items.filter((_, k) => k !== i) })}><${Icono} n="cerrar" t=${12} g=${2.6} /></button>
          </div>`)}
          <div class="pila" style="gap:10px;padding:10px 0 6px">
            ${prods.length > 0 && html`<button type="button" class="btn2 acento toca" data-guia="elegir-productos" style="min-height:50px;border-radius:25px;justify-content:center;gap:8px" onClick=${() => elegir(c)}><${Icono} n="grilla" t=${17} />${hayProds ? 'Agregar más ' + cosas : 'Elegir ' + cosas}</button>`}
            <div class="chips" style="justify-content:center">${(taller ? ['Diagnóstico', 'Mano de obra', 'Revisión'] : ['Mano de obra', 'Envío']).map(n => html`<button type="button" class="chip chico toca" onClick=${() => libre(n)}>+ ${n}</button>`)}<button type="button" class="chip chico toca" onClick=${() => libre('')}>+ Otro trabajo</button></div>
          </div>
          ${f.items.length > 0 && html`<div class="fila" style="padding:9px 0 3px"><span class="crece sub">Total</span><b class="num">${D.m(total)}</b></div>`}
        </div>
        <span class="sub faint" style="font-size:12px">Puedes agregarlo después.</span>
      </div>
      <div class="campo"><span>Entrega</span>
        <div class="chips">${rapidas.map(r => { const v = enDias(r[0], r[0] === 0 ? Math.max(new Date().getHours() + 2, 17) % 24 : 17); const on = f.entrega && new Date(f.entrega).toDateString() === new Date(v).toDateString(); return html`<button type="button" class=${'chip chico toca' + (on ? ' on' : '')} onClick=${() => pon({ entrega: v })}>${r[1]}</button>`; })}<button type="button" class=${'chip chico toca' + (!f.entrega ? ' on' : '')} onClick=${() => pon({ entrega: 0 })}>Sin fecha</button></div>
        <${CampoFecha} valor=${f.entrega} conHora desde=${new Date().setHours(0, 0, 0, 0)} etiqueta="Día y hora de entrega" titulo="¿Cuándo se entrega?" vacio="Sin fecha de entrega" onCambio=${v => pon({ entrega: v })} guia="entrega" />
      </div>
      ${perfiles.length > 1 && html`<div class="campo"><span>Responsable</span><${Chips} opciones=${perfiles.map(p => ({ v: p.id, n: p.n.split(' ')[0] }))} valor=${f.resp} onCambio=${v => pon({ resp: v })} chico desliza=${tel} /></div>`}
      ${!o0 && html`${moAnt.campo(fp.m, { titulo: 'Anticipo (opcional)', grande: false })}
        ${antV > 0 && html`<div class="entra">${fp.vista({ titulo: '¿Cómo pagó el anticipo?', desliza: tel })}</div>`}`}`,
    pie: html`<button type="button" class="btn toca" onClick=${() => guardar(c)}>${o0 ? 'Guardar cambios' : 'Guardar orden' + (total > 0 ? ' · ' + D.m(total) : '')}</button>`
  })} />`;
}

// ---------- abono a una orden ----------
export function AbonoOrden({ d, cerrar }) {
  const { S, D, tel, abrir } = useApp();
  const { saldo } = useOrden();
  const o = S.ordenes.find(x => x.id === d.oid);
  const deb = o ? saldo(o) : 0;
  // Lo sugerido es lo que debe; si la forma de pago es en Bs, se escribe en Bs.
  const mo = useMonto(deb > 0 ? String(D.redondo(deb)).replace('.', ',') : '', 'p', S.negocio.pays[0]);
  const fp = usePagos(m => Math.min(mo.total(m), deb), S.negocio.pays, undefined, undefined, mo);
  const v = fp.total;
  if (!o) return null;
  const listo = c => {
    if (!(v > 0)) { avisar('Escribe cuánto abona'); return; }
    if (!fp.ok) { avisar('Falta repartir ' + D.m(fp.falta)); return; }
    anticipoOrden(o.id, fp.pagos());
    c(() => { avisar('Abono de ' + D.m(v) + ' a ' + numeroOrden(o)); abrir('orden', { oid: o.id }); });
  };
  return html`<${Hoja} titulo=${'Abono a ' + numeroOrden(o)} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<div class="fila"><b class="crece" style="font-size:16px">${o.que}</b><span class="amber num" style="font-weight:600">Debe ${D.m(deb)}</span></div>
      ${mo.campo(fp.m, { titulo: '¿Cuánto abona?' })}
      ${fp.vista({ titulo: '¿Cómo pagó?', desliza: tel })}`,
    pie: html`<button type="button" class=${'btn toca' + (v > 0 && fp.ok ? '' : ' apagado')} onClick=${() => listo(c)}>Anotar abono de ${D.m(v)}</button>`
  })} />`;
}

// ---------- cancelar ----------
export function CancelarOrden({ d, cerrar }) {
  const { S, D, abrir } = useApp();
  const o = S.ordenes.find(x => x.id === d.oid);
  const [motivo, setMotivo] = useState('');
  const [como, setComo] = useState('devolver');
  if (!o) return null;
  const ant = anticipoDe(o.id), cli = S.clientes.find(c => c.id === o.cli) || { n: 'el cliente' };
  const listo = c => { cancelarOrden(o.id, motivo.trim(), como); c(() => avisar(numeroOrden(o) + ' cancelada' + (ant > 0 ? como === 'devolver' ? ' · anticipo devuelto' : ' · anticipo como saldo a favor' : ''))); };
  return html`<${Hoja} titulo=${'¿Cancelar ' + numeroOrden(o) + '?'} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<span class="sub" style="line-height:1.45">${o.que}. La orden queda guardada como cancelada, con su historial.</span>
      <div class="campo"><span>Motivo</span><${Chips} opciones=${['El cliente desistió', 'No tiene reparación', 'Sin repuesto', 'Otro'].map(x => ({ v: x, n: x }))} valor=${motivo} onCambio=${setMotivo} chico /></div>
      ${ant > 0 && html`<div class="campo"><span>El anticipo de ${D.m(ant)}</span>
        <${Chips} opciones=${[{ v: 'devolver', n: 'Se le devuelve' }, { v: 'saldo', n: 'Queda a favor de ' + cli.n.split(' ')[0] }]} valor=${como} onCambio=${setComo} />
        <span class="sub faint">${como === 'devolver' ? 'Sale hoy de la caja, por las mismas formas en que lo pagó.' : 'Lo puede usar en su próxima compra como “Saldo a favor”.'}</span></div>`}`,
    pie: html`<button type="button" class="btn toca" style="background:var(--out)" onClick=${() => listo(c)}>Sí, cancelar la orden</button><button type="button" class="btn2 toca" style="min-height:50px;border-radius:25px" onClick=${() => c(() => abrir('orden', { oid: o.id }))}>No, volver</button>`
  })} />`;
}

// Panel de la computadora: las órdenes abiertas, primero las atrasadas y luego por fecha de entrega.
export function OrdenesHoy() {
  const { S, ir, abrir } = useApp();
  const ahora = Date.now();
  const abiertas = S.ordenes.filter(ordenAbierta).sort((a, b) => (ordenAtrasada(b, ahora) - ordenAtrasada(a, ahora)) || ((a.entrega || 9e15) - (b.entrega || 9e15)));
  const pill = o => ordenAtrasada(o, ahora) ? [atrasoTxt(o, ahora), 't-ros'] : o.estado === 'lista' ? ['Lista', 't-ver'] : [o.entrega ? cuando(o.entrega) : estadoDe(o.estado).n, estadoDe(o.estado).tono];
  return html`<section class="tarjeta" data-tour="ordenes-hoy" style="padding-bottom:6px">
    <div class="tarjeta-tit">Órdenes abiertas<button type="button" class="enlace-tasa toca" onClick=${() => ir('ordenes')}>Ver tablero →</button></div>
    ${abiertas.length ? html`<div class="lista">${abiertas.slice(0, 5).map(o => { const pl = pill(o), cli = (S.clientes.find(c => c.id === o.cli) || {}).n; return html`<button type="button" key=${o.id} class="item toca" style="color:var(--ink)" onClick=${() => abrir('orden', { oid: o.id })}>
      <span class="crece" style="display:flex;flex-direction:column;gap:1px;min-width:0"><b class="corta" style="font-size:14px;font-weight:600"><span class="orden-num">${numeroOrden(o)}</span> · ${o.que}</b><span class="sub faint corta">${cli || 'Sin cliente'}</span></span>
      <span class=${'pildora ' + pl[1]}>${pl[0]}</span></button>`; })}</div>`
      : html`<p class="vacio" style="padding:10px 0">No hay órdenes abiertas.</p>`}
  </section>`;
}
