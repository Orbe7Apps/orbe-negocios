// Inventario (tienda, comida, venta en línea) o Servicios (citas, independientes).
import { html, useState } from '../lib/preact-htm.js';
import { useApp } from '../ctx.js';
import { BotonAyuda } from '../ayuda.js';
import { Frase } from '../guias.js';
import { bajoMinimo, bajoMeta, resumen, inicioDia, listaProductos, promosVigentes, apartadas } from '../datos.js';
import { verQ, FRACCIONES } from '../carrito.js';
import { BarrasH, Reparto, color } from '../graficos.js';
import { Chips, Icono, TONOS, avisar, FotoProd, DibujoProd, CabezaPegada, explica } from '../ui.js';
import { CatalogoVacio } from './empezar.js';
import { FiltroGrupos, filtrarGrupo, textosProducto, grupoDe, colorGrupo, suaveGrupo, tonoProd } from './grupos.js';
import { buscar, parecidos } from '../buscar.js';

export function Inventario() {
  const { S, T, D, tel, abrir, puede } = useApp();
  // Permisos: cambiar productos, reponer y ver costos o ganancias.
  const pp = puede('productos'), vg = puede('ganancias');
  const editarP = d => pp ? abrir('producto', d) : avisar('Tu perfil no puede cambiar productos');
  // Personalizados: qué papel tiene cada producto (se arma, pieza o extra) y lo apartado para encargos.
  const conPer = T.mod('personalizados'), ap = conPer ? apartadas() : {};
  const PillPer = p => !conPer ? null : p.per ? html`<span class="pildora mini t-vio">Se arma</span>` : p.pz ? html`<span class="pildora mini t-vio" style="margin-left:0">Pieza</span>` : p.ex ? html`<span class="pildora mini t-vio">Extra</span>` : null;
  const [filtro, setFiltro] = useState('Todo');
  const [q, setQ] = useState('');
  const [grupo, setGrupo] = useState('');
  // Buscar (tolerante) y filtrar por grupo; con “nuevo” el producto creado entra en el grupo que se está viendo.
  const elegir = lista => { const g = filtrarGrupo(lista, S, grupo); return q.trim() ? buscar(g, q, textosProducto(S)) : g; };
  // Los grupos del filtro salen según lo que se ve: solo los que tienen algo en esa pestaña.
  const Buscador = lst => html`<div class="pila" style="gap:10px">
    <label class="buscador entra" style=${{ width: '100%', background: 'var(--surface)', maxWidth: tel ? 'none' : '420px' }}><${Icono} n="buscar" t=${16} c="var(--muted)" /><input type="search" value=${q} onInput=${e => setQ(e.target.value)} placeholder=${'Buscar entre ' + listaProductos().length} aria-label="Buscar en el inventario" /></label>
    <${FiltroGrupos} valor=${grupo} onCambio=${setGrupo} lista=${lst} />
  </div>`;
  const NoHay = (lista, base) => q.trim() && !lista.length ? html`<p class="vacio">No encontré “${q}”. ${(() => { const s = parecidos(base, q, textosProducto(S)); return s.length ? '¿Quisiste decir ' + s.map(p => p.n).join(', ') + '?' : ''; })()}</p>` : null;
  const PillGrupo = p => { const g = grupoDe(S, p); return g ? html`<span class="pildora" style=${{ background: suaveGrupo(g, 16), color: 'var(--ink)' }}><i class="punto-grupo" style=${{ background: colorGrupo(g) }}></i>${g.n}</span>` : html`<span class="faint">—</span>`; };
  const mes = resumen(inicioDia(Date.now()) - 29 * 86400000, Date.now() + 1, '');
  const top = Object.keys(mes.porProd).map(k => Object.assign({ id: k }, mes.porProd[k])).sort((a, b) => b.v - a.v);

  if (!T.inv) {
    const servicios = elegir(listaProductos());
    const Lista = html`<div class="pila" data-tour="productos">${NoHay(servicios, listaProductos())}${servicios.map((p, i) => { const x = mes.porProd[p.id] || { q: 0, v: 0 }; return html`
      <button type="button" key=${p.id} data-guia="producto" class="tarjeta fila toca entra" style=${{ '--i': i, border: 0, color: 'var(--ink)', textAlign: 'left' }} onClick=${() => editarP({ pid: p.id })}>
        ${FotoProd(p, 0, html`<span class="ic" style=${Object.assign({ fontSize: '12px', fontWeight: 700 }, tonoProd(S, p))}>${DibujoProd(p, 20, false, grupoDe(S, p))}</span>`)}
        <span class="crece" style="display:flex;flex-direction:column;gap:2px"><b style="font-size:14px;font-weight:600">${p.n}</b><span class="sub">${p.dur >= 60 ? p.dur / 60 + ' h' : p.dur + ' min'}${x.q ? ' · ' + x.q + ' este mes' : ''}</span></span>
        <b class="num">${D.m(p.p)}</b>
      </button>`; })}</div>`;
    const Graf = html`<section class="tarjeta entra"><div class="tarjeta-tit">Lo que más te dejan<span class="sub">30 días</span></div>
      <${BarrasH} total=${top.reduce((a, t) => a + t.v, 0)} datos=${top.slice(0, 6).map(t => ({ n: t.n, v: t.v, txt: D.m(t.v), sub: t.q + ' veces' }))} /></section>`;
    const Graf2 = top.length ? Graf : null;
    if (!listaProductos().length) return html`${tel ? html`<div class="fila entra"><h1 class="titulo crece">Servicios</h1><${BotonAyuda} /></div>` : null}<${CatalogoVacio} />`;
    // La frase: cuántos servicios y cuál piden más.
    const masPedido = top[0];
    const FraseSvc = html`<${Frase}>Ofreces <b>${listaProductos().length} ${listaProductos().length === 1 ? 'servicio' : 'servicios'}</b>.${masPedido ? html` El que más te piden: <b>${masPedido.n}</b>, ${masPedido.q} ${masPedido.q === 1 ? 'vez' : 'veces'} en 30 días.` : ' Cada uno con su precio y lo que dura.'}</${Frase}>`;
    if (tel) return html`<div class="fila entra"><h1 class="titulo crece">Servicios</h1>${pp && html`<button type="button" class="btn-cab toca" data-guia="agregar" onClick=${() => editarP({})}><${Icono} n="mas1" t=${16} g=${2.4} />Servicio</button>`}<${BotonAyuda} /></div>
      ${FraseSvc}${Buscador()}${Lista}${Graf2}`;
    return html`${FraseSvc}<div class="dos-uno"><div class="pila"><div class="fila"><span class="sub crece">Con su precio y lo que dura.</span>${pp && html`<button type="button" class="btn2 chico acento toca" data-guia="agregar" onClick=${() => editarP({ g: grupo && grupo !== 'sin' ? grupo : '' })}>+ Servicio</button>`}</div>${Buscador()}${Lista}</div>${Graf2}</div>`;
  }

  // Cuenta nueva: sin productos todavía.
  if (!listaProductos().length) return html`${tel ? html`<div class="fila entra"><h1 class="titulo crece">Inventario</h1><${BotonAyuda} /></div>` : null}<${CatalogoVacio} />`;
  const conStock = listaProductos().filter(p => p.q != null);
  // Servicios dentro de una tienda (mano de obra, instalación…): no llevan existencia.
  const servicios = elegir(listaProductos().filter(p => p.q == null));
  const bajos = bajoMinimo();
  // Lo que lleva otras cosas (harina, huevos…) no tiene existencia propia: lo que hay son sus cosas.
  const nLl = p => (Array.isArray(p.ll) && p.ll.length) || 0, lleva = p => 'Lleva ' + nLl(p) + (nLl(p) === 1 ? ' cosa' : ' cosas');
  const valor = conStock.reduce((a, p) => a + (nLl(p) ? 0 : p.q * p.c), 0);
  const margen = conStock.length ? conStock.reduce((a, p) => a + (p.p > 0 ? (p.p - p.c) / p.p : 0), 0) / conStock.length : 0;
  const base = filtro === 'Por reponer' ? bajos : conStock;
  const lista = q.trim() ? elegir(base) : elegir(base).slice().sort((a, b) => (a.q < a.min ? 0 : 1) - (b.q < b.min ? 0 : 1));
  const estado = p => p.q === 0 ? ['Agotado', 't-ros', 'var(--out)'] : p.q < p.min ? ['Bajo', 't-amb', 'var(--amber)'] : ['Bien', 't-ver', 'var(--in)'];

  // La frase: lo que se está acabando primero; si no, lo que tienes en estantes.
  const agotados = bajos.filter(p => p.q === 0).length;
  const nombres = bajos.slice(0, 2).map(p => p.n).join(' y ');
  const FraseInv = html`<${Frase} accion=${bajos.length && filtro !== 'Por reponer' ? { t: 'Ver por reponer', fn: () => { setFiltro('Por reponer'); setGrupo(''); } } : null}>${bajos.length
    ? html`${bajos.length === 1 ? html`<b class="a">${nombres}</b> se está acabando.` : html`<b class="a">${bajos.length} productos</b> se están acabando${bajos.length === 2 ? html`: ${nombres}` : html`, como ${nombres}`}.`}${agotados ? html` <b class="r">${agotados === 1 ? '1 ya está agotado' : agotados + ' ya están agotados'}</b>.` : ''}`
    : html`Todo tiene existencia.`}${vg && conStock.length ? html` Tienes <b class="num">${D.m(valor)}</b> en estantes.` : ''}</${Frase}>`;
  // Celular: “+” al lado de cada producto para anotar lo que llegó sin abrir todo el formulario.
  const pr = puede('reponer');
  const Tarjetas = html`<div class="pila" data-tour="productos">${lista.map((p, i) => { const e = estado(p); return html`
    <div key=${p.id} class=${'inv-fila entra' + (tel && pr ? ' con-llegaron' : '')} style=${{ '--i': i }}>
    <button type="button" data-guia="producto" class="tarjeta fila toca" style=${{ border: 0, color: 'var(--ink)', textAlign: 'left', width: '100%' }} onClick=${() => editarP({ pid: p.id })}>
      ${FotoProd(p, 0, html`<span class="ic" style=${Object.assign({ fontSize: '12px', fontWeight: 700 }, tonoProd(S, p))}>${DibujoProd(p, 20, false, grupoDe(S, p))}</span>`)}
      <span class="crece" style="display:flex;flex-direction:column;gap:6px">
        <span class="fila" style="gap:8px"><b class="crece corta" style="font-size:14px;font-weight:600">${p.n}</b>${vg && p.c > 0 && p.p < p.c * 1.05 ? html`<span class="pildora t-ros">Sin ganancia</span>` : null}<b class="num" style=${{ fontSize: '13px', color: e[2] }}>${verQ(p.q, p.u && !FRACCIONES[p.u] ? p.u : 'und')}</b></span>
        <span class="barra-prog"><i style=${{ width: Math.min(100, Math.round(p.q / Math.max(1, p.min * 2) * 100)) + '%', background: e[2] }}></i></span>
        ${conPer && (p.pz || p.ex || ap[p.id]) ? html`<span class="fila" style="gap:6px">${PillPer(p)}${ap[p.id] ? html`<span class="pildora mini t-amb" style="margin-left:0">${ap[p.id]} apartada${ap[p.id] > 1 ? 's' : ''} para encargos</span>` : null}</span>` : null}
        ${p.vars && p.vars.length ? html`<span class="sub num" style="font-size:11px">${p.vars.map(v => v.n + ' ' + verQ(v.q || 0)).join(' · ')}</span>` : null}
        <span class="sub faint num" style="font-size:11px">${vg ? 'Costo ' + D.m(p.c) + ' · ' : ''}Precio ${D.m(p.p)}${p.u && !FRACCIONES[p.u] ? ' / ' + p.u : p.u ? ' · por ' + p.u : ''}${vg ? ' · Ganas ' + (p.p ? Math.round((p.p - p.c) / p.p * 100) : 0) + ' %' : ''}</span>
      </span>
    </button>
    ${tel && pr && html`<button type="button" class="llegaron toca" data-guia="llegaron" aria-label=${'Llegaron más de ' + p.n} onClick=${() => abrir('reponer', { pid: p.id })}><${Icono} n="mas1" t=${16} g=${2.6} /><small>Llegó</small></button>`}
    </div>`; })}</div>`;

  // Herramientas en una fila: escanear, factura del proveedor, promociones y precios.
  // Solo las que el negocio tiene encendidas (Ajustes → Funciones).
  const herr = [(pp || puede('reponer')) && T.mod('escaner') && ['escanear', 'Escanear', () => abrir('escaner', { para: 'inventario' }), 0, '#6a5cf2'], (pp || puede('reponer')) && T.mod('compras') && ['doc', 'Factura', () => abrir('factura'), 0, '#3d9be9'],
    pp && T.mod('promos') && ['porciento', 'Promos', () => abrir('promos'), promosVigentes().length, '#e8436a'], pp && T.mod('precios') && ['etiqueta', 'Precios', () => abrir('precios'), bajoMeta().length ? -1 : 0, '#e8961a']].filter(Boolean);
  const Herramientas = herr.length ? html`<div class="herramientas entra" data-tour="escanear">${herr.map(h => html`<button type="button" key=${h[1]} class="toca" onClick=${h[2]}><span style=${{ background: h[4] }}><${Icono} n=${h[0]} t=${18} c="#fff" /></span><b>${h[1]}</b>${h[3] > 0 ? html`<em>${h[3]}</em>` : h[3] < 0 ? html`<i class="punto-aviso" style="top:8px;right:14px"></i>` : null}</button>`)}</div>` : null;
  const servs = listaProductos().filter(p => p.q == null);
  // Lo que tiene la pestaña abierta (para que los grupos y sus números cuadren con ella).
  const deTab = filtro === 'Servicios' ? servs : filtro === 'Por reponer' ? bajos : conStock;
  const Pestañas = html`<div class="segmento ancho entra" data-guia="pestanas" role="tablist" aria-label="Qué ver">${[['Todo', 'Productos ' + conStock.length], ['Por reponer', 'Por reponer ' + bajos.length]].concat([['Servicios', 'Servicios ' + servs.length]]).map(o => html`<button type="button" role="tab" aria-selected=${filtro === o[0] ? 'true' : 'false'} class=${filtro === o[0] ? 'on' : ''} onClick=${() => { setFiltro(o[0]); setGrupo(''); }}>${o[1]}</button>`)}</div>`;
  const Resumen = vg && conStock.length ? html`<div class="resumen-inv entra"><span><b class="num">${D.m(valor)}</b> en estantes</span><span><b class="num in">${Math.round(margen * 100)} %</b> de ganancia</span>${bajos.length ? html`<span><b class="num amber">${bajos.length}</b> por reponer</span>` : null}</div>` : null;
  const ListaServicios = html`<div class="pila" data-tour="productos">${servicios.length ? html`<section class="tarjeta" style="padding:4px 14px"><div class="lista">${servicios.map(p => html`<button type="button" key=${p.id} class="item toca" style="color:var(--ink)" onClick=${() => editarP({ pid: p.id })}>${FotoProd(p, 34, html`<span class="ic" style=${Object.assign({ width: '34px', height: '34px', fontSize: '11px', fontWeight: 700 }, tonoProd(S, p))}>${DibujoProd(p, 20, false, grupoDe(S, p))}</span>`)}<span class="crece corta" style="font-size:14px;font-weight:600">${p.n}${PillPer(p)}</span><b class="num">${p.per && conPer ? 'Variable' : D.m(p.p)}</b></button>`)}</div></section>`
    : html`<p class="vacio">Agrega lo que cobras sin ser un producto: instalación, revisión, envío… También al vender, con “+ Servicio o cargo”.</p>`}
    ${pp && (tel ? html`<button type="button" class="btn2 toca inv-accion" onClick=${() => editarP({ svc: true })}><${Icono} n="mas1" t=${16} g=${2.4} />Nuevo servicio</button>`
      : html`<button type="button" class="btn2 acento toca" style="align-self:center" onClick=${() => editarP({ svc: true })}>+ Servicio</button>`)}</div>`;

  // Celular (rediseño): arriba Promos; buscador con escáner y precios; pestañas y grupos pegados; dos cifras; la lista en una
  // tarjeta (cuánto queda con su barra, costo, precio y ganancia) con “Llegó” al lado; abajo Nuevo producto y la factura.
  const herrBusca = [(pp || puede('reponer')) && T.mod('escaner') && ['escanear', 'Escanear código de barras', () => abrir('escaner', { para: 'inventario' })], pp && T.mod('precios') && ['porciento', 'Cambiar precios', () => abrir('precios'), bajoMeta().length > 0], pp && T.mod('promos') && ['etiqueta', 'Promos', () => abrir('promos'), promosVigentes().length > 0, 'promos']].filter(Boolean);
  const nuevo = () => filtro === 'Servicios' ? editarP({ svc: true }) : editarP({ g: grupo && grupo !== 'sin' ? grupo : '' });
  const Cifras = vg && conStock.length ? html`<div class="inv-cifras resumen-inv entra">
    <div class="kpi-inv"><span>En estantes, a costo</span><b class="num">${D.m(valor)}</b>${explica(S) && html`<small>Lo que pagaste. No es dinero en caja.</small>`}</div>
    <div class="kpi-inv"><span>Ganas en promedio</span><b class="num in">${Math.round(margen * 100)} %</b><small>${bajos.length ? html`<b class="amber">${bajos.length}</b> por reponer` : explica(S) ? 'por cada venta' : ''}</small></div>
  </div>` : null;
  const queda = p => { const e = estado(p); return nLl(p) ? null : p.q === 0 ? html`<span class="pildora mini t-ros">Agotado</span>` : p.q < p.min ? html`<span class="pildora mini t-amb">Queda poco</span>` : null; };
  const Filas = lista.length ? html`<section class="tarjeta inv-lista" data-tour="productos">${lista.map((p, i) => { const e = estado(p), g = grupoDe(S, p), u = p.u && !FRACCIONES[p.u] ? p.u : 'und'; return html`
    <div key=${p.id} class="inv2 entra" style=${{ '--i': i }}>
      <button type="button" data-guia="producto" class="inv2-btn toca" onClick=${() => editarP({ pid: p.id })}>
        ${FotoProd(p, 44, html`<span class="ic inv2-ic" style=${g ? { background: suaveGrupo(g, 16), color: colorGrupo(g) } : tonoProd(S, p)}>${DibujoProd(p, 22, false, g)}</span>`)}
        <span class="crece inv2-txt">
          <span class="inv2-n"><b>${p.n}</b>${queda(p)}${vg && p.c > 0 && p.p < p.c * 1.05 ? html`<span class="pildora mini t-ros">Sin ganancia</span>` : null}${PillPer(p)}${conPer && ap[p.id] ? html`<span class="pildora mini t-azu">${ap[p.id]} apartada${ap[p.id] > 1 ? 's' : ''}</span>` : null}</span>
          ${nLl(p) ? html`<span class="sub num"><b class="num" style="color:var(--ink)">${lleva(p)}</b> · baja al venderlo</span>` : html`<span class="sub num"><b class="num" style="color:var(--ink)">${verQ(p.q, u)}</b>${p.min > 0 && (p.q < p.min || explica(S)) ? ' · avisa con menos de ' + verQ(p.min) : ''}</span>
          <span class="barra-prog inv2-barra"><i style=${{ width: Math.max(4, Math.min(100, Math.round(p.q / Math.max(1, p.min * 2) * 100))) + '%', background: e[2] }}></i></span>`}
          ${p.vars && p.vars.length ? html`<span class="sub num" style="font-size:11px">${p.vars.map(v => v.n + ' ' + verQ(v.q || 0)).join(' · ')}</span>` : null}
          <span class="inv2-meta">${vg ? html`<span>Costo<b class="num">${D.m(p.c)}</b></span>` : null}<span>Precio<b class="num">${D.m(p.p)}${p.u && !FRACCIONES[p.u] ? html`<small> / ${p.u}</small>` : ''}</b></span>${vg ? html`<span>Ganas<b class="num in">${p.p ? Math.round((p.p - p.c) / p.p * 100) : 0} %</b></span>` : null}</span>
        </span>
      </button>
      ${pr && !nLl(p) && html`<button type="button" class="llego2 toca" data-guia="llegaron" aria-label=${'Llegaron más de ' + p.n} onClick=${() => abrir('reponer', { pid: p.id })}><${Icono} n="mas1" t=${16} g=${2.6} />Llegó</button>`}
    </div>`; })}</section>` : null;
  if (tel) return html`
    <div class="fila entra" style="gap:8px"><h1 class="titulo crece">Inventario</h1>${pp && html`<button type="button" data-guia="agregar" class="btn-cab toca" aria-label=${filtro === 'Servicios' ? 'Agregar servicio' : 'Agregar producto'} onClick=${nuevo}><${Icono} n="mas1" t=${16} g=${2.4} />${filtro === 'Servicios' ? 'Servicio' : 'Producto'}</button>`}<${BotonAyuda} /></div>
    <${CabezaPegada}>
    <div class="pedido-cabeza">
    <div class="fila entra" style="gap:8px"><label class="buscador crece" style="background:var(--surface)"><${Icono} n="buscar" t=${16} c="var(--muted)" /><input type="search" value=${q} onInput=${e => setQ(e.target.value)} placeholder="Buscar" aria-label="Buscar en el inventario" /></label>
      ${herrBusca.length ? html`<span class="fila" style="gap:8px" data-tour="escanear">${herrBusca.map(h => html`<button type="button" key=${h[0]} class="icono-btn toca herr-busca" aria-label=${h[1]} title=${h[1]} data-tour=${h[4]} onClick=${h[2]}><${Icono} n=${h[0]} t=${19} />${h[3] ? html`<i class="punto-aviso" style="top:6px;right:6px"></i>` : null}</button>`)}</span>` : null}</div>
    ${Pestañas}
    ${(filtro !== 'Servicios' || servs.some(p => p.g)) && html`<${FiltroGrupos} valor=${grupo} onCambio=${setGrupo} lista=${deTab} />`}
    </div>
    </${CabezaPegada}>
    ${filtro !== 'Servicios' && Cifras}
    ${filtro === 'Servicios' ? ListaServicios : html`${NoHay(lista, base)}${Filas}${!lista.length && !q.trim() ? html`<p class="vacio">${filtro === 'Por reponer' ? 'Nada por reponer. Todo tiene más que su aviso.' : grupo ? 'No hay nada en este grupo.' : 'Todavía no tienes productos.'}</p>` : null}`}
    ${filtro !== 'Servicios' && (pp || ((pp || puede('reponer')) && T.mod('compras'))) && html`<div class="pila entra" style="gap:8px">
      ${pp && html`<button type="button" class="btn2 toca inv-accion" onClick=${nuevo}><${Icono} n="mas1" t=${16} g=${2.4} />Nuevo producto</button>`}
      ${(pp || puede('reponer')) && T.mod('compras') && html`<button type="button" class="btn2 toca inv-accion suave" data-tour="factura" onClick=${() => abrir('factura')}><${Icono} n="camara" t=${16} />Cargar factura con foto</button>`}
    </div>`}`;

  // Computadora (maqueta): pestañas y herramientas en píldoras arriba; cuatro cifras; tabla con cuánto hay (y su barra),
  // costo, precio, ganancia, estado y “+ Llegó”. Al tocar una fila se edita el producto.
  const totAp = Object.keys(ap).reduce((a, k) => a + ap[k], 0);
  const HerrPc = herr.length ? html`<span class="fila entra" data-tour="escanear" style="gap:8px;flex-wrap:wrap">${herr.slice().reverse().map(h => html`<button type="button" key=${h[1]} class="btn2 chico suave-acc toca" onClick=${h[2]}><${Icono} n=${h[0]} t=${15} />${h[1] === 'Factura' ? 'Factura con foto' : h[1] === 'Precios' ? 'Cambiar precios' : h[1]}${h[3] > 0 ? html` <b class="num">${h[3]}</b>` : null}</button>`)}</span>` : null;
  return html`
    <div class="fila" style="flex-wrap:wrap;gap:10px">${Pestañas}<span style="flex:1"></span>${HerrPc}${pp && html`<button type="button" class="btn2 chico acento toca" data-guia="agregar" onClick=${nuevo}>${filtro === 'Servicios' ? '+ Servicio' : '+ Producto'}</button>`}</div>
    ${filtro !== 'Servicios' && html`<div class="cifras">
      <div class="tarjeta cifra entra"><span class="sub">En estantes, a costo</span><span class="v num">${vg ? D.m(valor) : '—'}</span>${explica(S) && html`<span class="sub faint">Lo que pagaste. No es dinero en caja.</span>`}</div>
      <div class="tarjeta cifra entra" style="--i:1"><span class="sub">Te deja al venderlo</span><span class="v num in">${vg ? Math.round(margen * 100) + ' %' : '—'}</span><span class="sub faint">${vg ? D.m(conStock.reduce((a, p) => a + (nLl(p) ? 0 : p.q * (p.p - p.c)), 0)) + ' si vendes todo' : 'por cada venta'}</span></div>
      <div class="tarjeta cifra entra" style="--i:2"><span class="sub">Por reponer</span><span class="v num amber">${bajos.length}</span><span class="sub faint">les queda poco</span></div>
      ${conPer ? html`<div class="tarjeta cifra entra" style="--i:3"><span class="sub">Apartadas</span><span class="v num" style="color:var(--blue-text, var(--c2))">${totAp}</span><span class="sub faint">para encargos</span></div>`
        : html`<div class="tarjeta cifra entra" style="--i:3"><span class="sub">Productos</span><span class="v num">${conStock.length}</span><span class="sub faint">que tienes</span></div>`}
    </div>`}
    <div class="pila">
        ${Buscador(deTab)}
        ${filtro === 'Servicios' ? ListaServicios : html`<div class="tabla-caja"><table class="tabla">
          <thead><tr><th>Producto</th><th>Hay</th>${vg ? html`<th class="der">Costo</th>` : null}<th class="der">Precio</th>${vg ? html`<th class="der">Ganas</th>` : null}<th>Estado</th><th></th></tr></thead>
          <tbody>${lista.map((p, i) => { const e = estado(p), g = grupoDe(S, p), u = p.u && !FRACCIONES[p.u] ? p.u : 'und'; return html`<tr key=${p.id} data-guia="producto" class=${pp ? 'toca' : ''} style=${{ animationDelay: i * 25 + 'ms', cursor: pp ? 'pointer' : 'default' }} onClick=${() => pp && editarP({ pid: p.id })}>
            <td><span class="fila" style="gap:10px;display:inline-flex;vertical-align:middle">${FotoProd(p, 32, html`<span class="ic" style=${Object.assign({ width: '32px', height: '32px', borderRadius: '10px', fontSize: '11px', fontWeight: 700 }, g ? { background: suaveGrupo(g, 16), color: colorGrupo(g) } : tonoProd(S, p))}>${DibujoProd(p, 20, false, grupoDe(S, p))}</span>`)}<b style="font-weight:600">${p.n}</b>${PillPer(p)}${p.usd > 0 ? html`<span class="pildora t-ver" title="Precio atado al dólar">US$ ${p.usd}</span>` : null}${vg && p.c > 0 && p.p < p.c * 1.05 ? html`<span class="pildora t-ros">Sin ganancia</span>` : null}</span></td>
            <td style="min-width:130px">${nLl(p) ? html`<b class="num">${lleva(p)}</b>` : html`<b class="num">${verQ(p.q, u)}</b><span class="barra-prog" style="display:block;margin-top:5px;max-width:120px"><i style=${{ width: Math.max(4, Math.min(100, Math.round(p.q / Math.max(1, p.min * 2) * 100))) + '%', background: e[2] }}></i></span>`}</td>
            ${vg ? html`<td class="der num muted">${D.m(p.c)}</td>` : null}<td class="der num">${D.m(p.p)}</td>
            ${vg ? html`<td class="der num in">${p.p ? Math.round((p.p - p.c) / p.p * 100) : 0} %</td>` : null}
            <td>${nLl(p) ? null : p.q === 0 ? html`<span class="pildora t-ros">Agotado</span>` : p.q < p.min ? html`<span class="pildora t-amb">Queda poco</span>` : null}${conPer && ap[p.id] ? html` <span class="pildora t-azu">${ap[p.id]} apartada${ap[p.id] > 1 ? 's' : ''}</span>` : null}</td>
            <td class="der">${pr && !nLl(p) && html`<button type="button" class="btn2 chico suave-acc toca" data-guia="llegaron" aria-label=${'Llegaron más de ' + p.n} onClick=${ev => { ev.stopPropagation(); abrir('reponer', { pid: p.id }); }}><${Icono} n="mas1" t=${14} g=${2.6} />Llegó</button>`}</td>
          </tr>`; })}</tbody>
        </table>${lista.length ? null : q.trim() ? NoHay(lista, base) : html`<p class="vacio">${grupo ? 'No hay nada en este grupo.' : 'Nada por reponer.'}</p>`}</div>`}
    </div>`;
}
