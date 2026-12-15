// Clientes: quién te debe, recordatorios por WhatsApp, abonos e historial.
import { html, useState } from '../lib/preact-htm.js';
import { useApp } from '../ctx.js';
import { BotonAyuda, Volver } from '../ayuda.js';
import { Frase } from '../guias.js';
import { deudores } from '../datos.js';
import { BarrasH, Monto, color } from '../graficos.js';
import { Icono, Chips, iniciales, TONOS, hace } from '../ui.js';
import { Vacio } from './empezar.js';

export function Clientes() {
  const { S, D, P, T, tel, abrir, puede } = useApp();
  const pc = puede('clientes');
  // Sin fiado (barbería, salón…) no se habla de deudas: solo la lista de clientes.
  const fiado = T.mod('fiado');
  const todos = deudores();
  const [filtro, setFiltro] = useState(tel && fiado && todos.some(c => c.deuda > 0) ? 'Deben' : 'Todos');
  const deben = todos.filter(c => c.deuda > 0), tot = deben.reduce((a, c) => a + c.deuda, 0);
  const lista = filtro === 'Deben' ? deben : filtro === 'Empresas' ? todos.filter(c => c.tipo === 'empresa') : todos;
  const opciones = (fiado ? (tel ? ['Deben', 'Todos'] : ['Todos', 'Deben']) : ['Todos']).concat(S.negocio.escala === 'empresa' && (filtro === 'Empresas' || todos.some(c => c.tipo === 'empresa')) ? ['Empresas'] : []);
  const viejo = c => c.desde && Date.now() - c.desde > 15 * 86400000;
  // Celular: la tarjeta solo dice el total; la lista de abajo ya va del que más debe al que menos (sin repetirlos).
  const vencidoTel = deben.filter(viejo).reduce((a, c) => a + c.deuda, 0);

  const Resumen = html`<section class=${'tarjeta entra' + (tel ? ' resumen-deben tel-centro' : '')} data-tour="deben" style=${tel ? null : 'background:var(--amber-soft);box-shadow:none'}>
    ${tel ? html`<div class="pila" style="align-items:center;gap:4px">
        <span class="sub">Te deben</span>
        <b class="num amber" style="font-size:26px;letter-spacing:-0.02em"><${Monto} v=${tot} f=${D.m} /></b>
        ${D.dual && html`<span class="sub num">${D.st(tot)}</span>`}
        <span class="pildora t-amb" style="margin-top:2px">${deben.length} ${deben.length === 1 ? 'cliente' : 'clientes'}</span>
      </div>`
      : html`<div class="fila" style="align-items:flex-start">
        <span class="crece" style="display:flex;flex-direction:column;gap:2px"><span class="sub">Te deben</span><b class="num amber" style="font-size:24px;letter-spacing:-0.02em"><${Monto} v=${tot} f=${D.m} /></b>${D.dual && html`<span class="sub num">${D.st(tot)}</span>`}</span>
        <span class="pildora t-amb" style="flex-shrink:0">${deben.length} ${deben.length === 1 ? 'cliente' : 'clientes'}</span>
      </div>`}
    ${tel && vencidoTel > 0.004 && html`<span class="sub" style="display:block;margin-top:8px">De eso, <b class="out num">${D.m(vencidoTel)}</b> lleva más de 15 días.</span>`}
    ${tel && fiado && deben.filter(c => c.tel).length > 1 && html`<button type="button" class="btn2 chico verde toca" data-guia="recordar-todos" style="margin-top:12px" onClick=${() => abrir('recordarTodos')}><${Icono} n="movil" t=${14} />Recordar a todos</button>`}
    ${deben.length > 0 && !tel && html`<div style="margin-top:14px"><${BarrasH} total=${tot} datos=${deben.slice(0, 5).map((c, i) => ({ n: c.n, v: c.deuda, txt: D.m(c.deuda), c: viejo(c) ? 'var(--out)' : 'var(--amber)', sub: viejo(c) ? 'Desde ' + hace(c.desde) + ' · vencido' : 'Desde ' + hace(c.desde) }))} /></div>`}
  </section>`;

  const Fila = (c, i) => html`<div class="tarjeta entra" key=${c.id} style=${{ '--i': i, display: 'flex', flexDirection: 'column', gap: '12px' }}>
    <button type="button" class="fila toca" data-guia="cliente" style="border:0;background:none;padding:0;text-align:left;color:var(--ink)" onClick=${() => abrir('cliente', { cid: c.id })}>
      <span class=${'logo redondo ' + TONOS[i % 5]}>${iniciales(c.n)}</span>
      <span class="crece" style="display:flex;flex-direction:column;gap:2px"><b style="font-size:15px">${c.n}</b><span class="sub" style=${{ color: viejo(c) && c.deuda > 0 ? 'var(--out)' : '' }}>${c.deuda > 0 ? 'Debe desde ' + hace(c.desde) + (viejo(c) ? ' · vencido' : '') : c.compras ? c.compras + (c.compras === 1 ? ' compra' : ' compras') + ' · última ' + hace(c.ultima) : (c.tel || 'Sin compras todavía')}</span></span>
      ${fiado && html`<b class=${'num' + (c.deuda > 0 ? (viejo(c) ? ' out' : '') : ' faint')} style="font-size:17px">${D.m(c.deuda)}</b>`}
    </button>
    ${c.deuda > 0 && html`<div class="rejilla-2">
      <button type="button" class="btn2 verde toca" data-guia="recordar" onClick=${() => abrir('recordar', { cid: c.id })}><${Icono} n="movil" t=${16} />Recordar</button>
      ${pc && html`<button type="button" class="btn2 toca" data-guia="abono" onClick=${() => abrir('abono', { cid: c.id })}>Anotar abono</button>`}
    </div>`}
  </div>`;

  // Celular (rediseño): una sola tarjeta con todos; lo que debe a la derecha y Recordar / Anotar abono debajo.
  const FilaTel = (c, i) => html`<div class="cli2" key=${c.id}>
    <button type="button" class="cli2-btn toca" data-guia="cliente" onClick=${() => abrir('cliente', { cid: c.id })}>
      <span class="ic cli2-av">${iniciales(c.n)}</span>
      <span class="crece cli2-txt"><b>${c.n}</b><span class="sub" style=${{ color: viejo(c) && c.deuda > 0 ? 'var(--out-text)' : '' }}>${c.deuda > 0 ? 'Debe desde ' + hace(c.desde) + (viejo(c) ? ' · vencido' : '') : c.compras ? c.compras + (c.compras === 1 ? ' compra' : ' compras') + ' · última ' + hace(c.ultima) : (c.tel || 'Sin compras todavía')}</span></span>
      ${fiado && c.deuda > 0 ? html`<b class=${'num cli2-debe' + (viejo(c) ? ' out' : '')}>${D.m(c.deuda)}</b>` : html`<${Icono} n="sig" t=${16} c="var(--faint)" />`}
    </button>
    ${c.deuda > 0 && html`<div class="fila cli2-acc">
      <button type="button" class="btn2 chico verde toca" data-guia="recordar" onClick=${() => abrir('recordar', { cid: c.id })}><${Icono} n="movil" t=${14} />Recordar</button>
      ${pc && html`<button type="button" class="btn2 chico toca" data-guia="abono" onClick=${() => abrir('abono', { cid: c.id })}>Anotar abono</button>`}
    </div>`}
  </div>`;
  // La frase de arriba: quién debe y desde cuándo, o cuántos clientes compran.
  const masViejo = deben.filter(c => c.desde).sort((a, b) => a.desde - b.desde)[0];
  const diasDe = c => Math.max(1, Math.floor((Date.now() - c.desde) / 86400000));
  const mesCompran = todos.filter(c => c.ultima > Date.now() - 30 * 86400000).length;
  const FraseClientes = html`<${Frase} accion=${fiado && deben.length ? { t: masViejo && viejo(masViejo) ? 'Ver a ' + masViejo.n.split(' ')[0] : 'Recordarles', fn: () => masViejo && viejo(masViejo) ? abrir('cliente', { cid: masViejo.id }) : abrir('recordatorios') } : null}>${fiado && deben.length
    ? html`${deben.length === 1 ? '1 cliente te debe' : deben.length + ' clientes te deben'} <b class="a num">${D.m(tot)}</b>.${masViejo && viejo(masViejo) ? html` <b>${masViejo.n.split(' ')[0]}</b> ya lleva <b class="r">${diasDe(masViejo)} días</b>.` : ' Nadie lleva más de 15 días.'}`
    : html`Tienes <b>${todos.length} ${todos.length === 1 ? 'cliente' : 'clientes'}</b>${mesCompran ? html`; ${mesCompran} ${mesCompran === 1 ? 'compró' : 'compraron'} este mes` : ''}.${fiado ? ' Nadie te debe.' : ''}`}</${Frase}>`;
  const Ninguno = html`<${Vacio} i="personas" e="clientes" t="Todavía no tienes clientes" s=${'Anótalos aquí o al cobrar, con su teléfono para mandarles el recibo' + (fiado ? ', recordarles lo que deben' : '') + ' y avisarles por WhatsApp.'}>${pc && html`<button type="button" class="btn2 lleno toca" data-guia="nuevo-cliente" onClick=${() => abrir('nuevoCliente')}>+ Cliente</button>`}</${Vacio}>`;
  if (!todos.length) return html`${tel ? html`<div class="fila entra cab-tel"><${Volver} /><h1 class="titulo crece">Clientes</h1><${BotonAyuda} /></div>` : null}${Ninguno}`;
  if (tel) return html`
    <div class="fila entra cab-tel"><${Volver} /><h1 class="titulo crece">Clientes</h1>${pc && html`<button type="button" class="btn-cab toca" data-guia="nuevo-cliente" onClick=${() => abrir('nuevoCliente')}><${Icono} n="mas1" t=${16} g=${2.4} />Cliente</button>`}<${BotonAyuda} /></div>
    ${!fiado && FraseClientes}
    ${fiado && Resumen}
    ${opciones.length > 1 && html`<${Chips} opciones=${opciones.map(o => ({ v: o, n: html`${o === 'Deben' ? 'Te deben' : o} <span class="faint num">${o === 'Deben' ? deben.length : o === 'Todos' ? todos.length : todos.filter(c => c.tipo === 'empresa').length}</span>` }))} valor=${filtro} onCambio=${setFiltro} chico />`}
    ${lista.length ? html`<section class="tarjeta cli-lista entra">${lista.map(FilaTel)}</section>` : html`<p class="vacio">${filtro === 'Deben' ? 'Nadie te debe. Así da gusto.' : 'Todavía no tienes clientes.'}</p>`}`;

  // Computadora: como la maqueta. Arriba filtros y botón; tres cifras; tabla con cédula, compras, última y lo que debe.
  const vencido = deben.filter(viejo).reduce((a, c) => a + c.deuda, 0);
  const mejor = todos.slice().sort((a, b) => b.compras - a.compras)[0];
  const k3 = [
    fiado ? ['Te deben', html`<${Monto} v=${tot} f=${D.m} clase="v amber" />`, deben.length + (deben.length === 1 ? ' cliente' : ' clientes') + ' · ' + (vencido > 0.004 ? D.m(vencido) + ' vencido' : 'nada vencido')] : ['Clientes', html`<span class="v num">${todos.length}</span>`, 'en tu lista'],
    ['Compraron este mes', html`<span class="v num">${mesCompran}</span>`, 'de ' + todos.length + (todos.length === 1 ? ' cliente' : ' clientes')],
    ['Mejor cliente', html`<span class="v corta">${mejor && mejor.compras ? mejor.n : '—'}</span>`, mejor && mejor.compras ? mejor.compras + (mejor.compras === 1 ? ' compra' : ' compras') : 'aún sin compras']
  ];
  return html`
    <div class="fila entra" style="gap:10px;flex-wrap:wrap">${opciones.length > 1 ? html`<${Chips} opciones=${opciones.map(o => ({ v: o, n: html`${o === 'Deben' ? 'Te deben' : o} <span class="faint num">${o === 'Deben' ? deben.length : o === 'Todos' ? todos.length : todos.filter(c => c.tipo === 'empresa').length}</span>` }))} valor=${filtro} onCambio=${setFiltro} chico />` : null}<span style="flex:1"></span>${pc && fiado && deben.some(c => c.tel) && html`<button type="button" class="btn2 chico verde toca" data-guia="recordar-todos" onClick=${() => abrir('recordarTodos')}><${Icono} n="movil" t=${14} />Recordar a todos</button>`}${pc && html`<button type="button" class="btn2 chico lleno toca" data-guia="nuevo-cliente" onClick=${() => abrir('nuevoCliente')}>+ Cliente</button>`}</div>
    <div class="cifras tres-k" data-tour="deben">${k3.map((k, i) => html`<div class="tarjeta cifra entra" style=${{ '--i': i }}><span class="sub">${k[0]}</span>${k[1]}<span class="sub faint">${k[2]}</span></div>`)}</div>
    <div class="tabla-caja entra"><table class="tabla">
      <thead><tr><th>Cliente</th><th>${P.id === 'VE' ? 'Cédula o RIF' : 'Documento'}</th>${S.negocio.escala === 'empresa' ? html`<th>Tipo</th>` : null}<th class="der">Compras</th><th>Última</th>${fiado ? html`<th class="der">Te debe</th>` : null}</tr></thead>
      <tbody>${lista.map((c, i) => html`<tr key=${c.id} class="toca" style=${{ animationDelay: i * 25 + 'ms', cursor: 'pointer' }} onClick=${() => abrir('cliente', { cid: c.id })}>
        <td><button type="button" class="fila" data-guia="cliente" style="border:0;background:none;padding:0;color:var(--ink);gap:10px" onClick=${e => { e.stopPropagation(); abrir('cliente', { cid: c.id }); }}><span class="logo redondo t-gris" style="width:32px;height:32px;font-size:12px">${iniciales(c.n)}</span><b style="font-weight:600">${c.n}</b></button></td>
        <td class="num">${c.doc || html`<span class="faint">—</span>`}</td>
        ${S.negocio.escala === 'empresa' ? html`<td><span class=${'pildora ' + (c.tipo === 'empresa' ? 't-vio' : 't-azu')}>${c.tipo === 'empresa' ? 'Empresa' : 'Persona'}</span></td>` : null}
        <td class="der num">${c.compras}</td>
        <td>${c.ultima ? hace(c.ultima) : html`<span class="faint">—</span>`}</td>
        ${fiado ? html`<td class="der">${c.deuda > 0 ? html`<b class=${'num ' + (viejo(c) ? 'out' : 'amber')}>${D.m(c.deuda)}</b><div class="sub faint" style="font-size:12px">${hace(c.desde)}</div>` : html`<span class="faint">—</span>`}</td>` : null}
      </tr>`)}</tbody>
    </table>${lista.length ? null : html`<p class="vacio">${filtro === 'Deben' ? 'Nadie te debe. Así da gusto.' : 'Nada por aquí con ese filtro.'}</p>`}</div>`;
}
