// Hoy (teléfono) y Panel (computadora): cómo va el día, con gráficos en vivo.
import { html, useState } from '../lib/preact-htm.js';
import { useApp } from '../ctx.js';
import { citaActiva, resumen, serieDias, inicioDia, deudores, porPagar, bajoMinimo, bajoCosto, bajoMeta, margenMeta, cajaAbierta, cierreDeHoy, leer, diaClave, vigentes, ordenAbierta, ordenAtrasada, numeroOrden } from '../datos.js';
import { esElectronico } from '../paises.js';
import { Barras, Linea, Reparto, Monto, color } from '../graficos.js';
import { Anillos, COLORES_ANILLOS, ajustesMeta, metaDeHoy, diaSemana, DIAS_SEMANA } from '../meta.js';
import { Icono, LogoOrbe, iniciales, hora, fechaCorta, MarcaNegocio, avisar, avisarDeshacer, explica } from '../ui.js';
import { nombreTasa } from '../paises.js';
import { FilaMov, ventasYAbonos } from './hojas.js';
import { OrdenesHoy } from './ordenes.js';
import { CitasHoy, citasDelDia } from './agenda.js';
import { PrimerosPasos } from './empezar.js';
import { AvisoPlan } from './cuenta.js';
import { RecordatoriosHoy } from '../recordatorios.js';
import { PlanesHoy } from './cuotas.js';
import { BotonAyuda } from '../ayuda.js';
import { Frase } from '../guias.js';
import { EstaSemana, veSemana } from './tudinero.js';

const DIA = 86400000;
// Avisos de “Para hacer hoy” que se quitaron con la equis: solo los de hoy, guardados en este aparato.
const CLAVE_OCULTOS = 'orbe-hoy-ocultos';
function leerOcultos() { try { const o = JSON.parse(localStorage.getItem(CLAVE_OCULTOS) || 'null'); return o && Array.isArray(o.l) ? o : { d: '', l: [] }; } catch (e) { return { d: '', l: [] }; } }
function guardarOcultos(set, o) { set(o); try { localStorage.setItem(CLAVE_OCULTOS, JSON.stringify(o)); } catch (e) { /* sin espacio */ } }

export function Hoy() {
  const { S, P, T, D, E, tel, ir, abrir, suc, setSuc, enLinea, puede } = useApp();
  const [verTodo, setVerTodo] = useState(false);
  const [ocultos, setOcultos] = useState(leerOcultos);
  // Tocar el nombre o el logo del negocio abre sus datos (con permiso de ajustes).
  const editarNegocio = () => puede('ajustes') ? abrir('negocio') : avisar('Solo quien puede cambiar los ajustes edita los datos del negocio');
  const verGan = puede('ganancias');
  const ex = explica(S); // leyendas que explican: solo los primeros días o con el interruptor de Apariencia
  const hoy0 = inicioDia(Date.now());
  const r = resumen(hoy0, hoy0 + DIA, suc), ayer = resumen(hoy0 - DIA, Date.now() - DIA, suc);
  const semana = serieDias(7, suc), mes = serieDias(30, suc);
  const vs = ayer.total ? Math.round((r.total / ayer.total - 1) * 100) : 0;
  const deben = deudores().filter(c => c.deuda > 0), debenTot = deben.reduce((a, c) => a + c.deuda, 0);
  const pp = porPagar(), ppTot = pp.reduce((a, g) => a + g.v, 0);
  const bajos = bajoMinimo(), cierre = cierreDeHoy();
  const ahoraH = new Date().getHours();
  const horas = []; for (let h = 7; h <= 21; h++) horas.push({ l: h % 2 ? '' : String(h > 12 ? h - 12 : h), v: r.porHora[h], tip: (h > 12 ? h - 12 : h) + (h >= 12 ? ' pm' : ' am') + ' · ' + D.m(r.porHora[h]) });
  const pagos = Object.keys(r.porPago).sort((a, b) => r.porPago[b] - r.porPago[a]).map((k, i) => ({ n: k, v: r.porPago[k], c: k === 'Fiado' ? 'var(--c3)' : color(i === 2 ? 3 : i) }));
  const sucs = E ? S.negocio.sucursales.map((s, i) => ({ n: s, v: r.porSuc[s] || 0, c: color(i) })) : [];

  const pendientes = [];
  if (deben.length && T.mod('fiado')) pendientes.push({ i: 'campana', t: 't-amb', txt: deben.length + (deben.length === 1 ? ' cliente te debe ' : ' clientes te deben ') + D.m(debenTot), sub: ex ? 'Mándales el recordatorio por WhatsApp' : '', go: () => ir('clientes') });
  if (bajos.length && T.inv) pendientes.push({ i: 'caja', t: 't-azu', txt: bajos.length + (bajos.length === 1 ? ' producto por debajo del mínimo' : ' productos por debajo del mínimo'), sub: bajos.slice(0, 2).map(p => p.n).join(', '), go: () => ir('inventario') });
  if (pp.length && puede('gastos')) pendientes.push({ i: 'calendario', t: 't-ros', txt: pp[0].n + ': ' + D.m(pp[0].v), sub: venceTxt(pp[0].vence), go: () => ir('gastos') });
  // La tasa está en la tarjeta principal; aquí solo se avisa si quedó vieja (no se pudo leer hoy).
  if (D.dual && S.tasa.modo !== 'manual' && S.tasa.fecha !== diaClave(Date.now())) pendientes.push({ i: 'sube', t: 't-vio', txt: 'Actualiza la tasa', sub: nombreTasa(P, S.tasa) + ': se está usando la última guardada', go: () => abrir('tasa') });
  // La tasa saltó desde ayer: conviene revisar precios (o, en Venezuela, la tasa con la que cobras).
  if (D.dual) { const h = (S.historialTasas || []).filter(x => x.f === (S.tasa.fuente || 'oficial')); const q = h.length > 1 ? (h[h.length - 1].v / h[h.length - 2].v - 1) * 100 : 0;
    if (Math.abs(q) >= 3) pendientes.unshift({ i: 'alerta', t: 't-amb', txt: 'El dólar ' + (q > 0 ? 'subió ' : 'bajó ') + Math.abs(q).toFixed(1).replace('.', ',') + ' % desde ayer', sub: P.id === 'VE' || !puede('productos') ? 'Revisa las tasas con las que cobras' : 'Revisa tus precios', go: puede('productos') && P.id !== 'VE' ? () => abrir('precios') : () => abrir('tasa') }); }
  // Precios que se quedaron atrás: por debajo de la meta de ganancia (los que casi no dejan nada, en rojo).
  const sinGan = bajoCosto(), flojos = bajoMeta();
  if (flojos.length && puede('productos') && T.inv && T.mod('precios')) pendientes.push({ i: 'etiqueta', t: sinGan.length ? 't-ros' : 't-amb', txt: flojos.length + (flojos.length === 1 ? ' precio gana' : ' precios ganan') + ' menos de tu meta del ' + Math.round(margenMeta() * 100) + ' %', sub: sinGan.length ? sinGan.length + (sinGan.length === 1 ? ' casi no deja nada' : ' casi no dejan nada') + ': ' + sinGan.slice(0, 2).map(p => p.n).join(', ') : 'Toca para ajustarlos de un toque', go: () => abrir('precios') });
  if (S.negocio.pedirRef && puede('confirmar')) { const n = vigentes().filter(v => v.t > Date.now() - 7 * DIA).reduce((a, v) => a + v.pagos.filter(p => !p.ok && p.v > 0 && esElectronico(p.m)).length, 0);
    if (n) pendientes.push({ i: 'check', t: 't-azu', txt: n + (n === 1 ? ' pago por confirmar' : ' pagos por confirmar'), sub: ex ? 'Revisa en el banco y confírmalos con la referencia' : '', go: () => abrir('conciliar') }); }
  // Caja sin fondo: se sugiere anotar con cuánto efectivo se empieza (no obliga).
  if (T.mod('caja') && !cierre && !cajaAbierta() && puede('vender') && S.negocio.pays.some(m => /Efectivo/.test(m))) pendientes.push({ i: 'billete', t: 't-vio', txt: 'Abre la caja', sub: ex ? 'Anota con cuánto efectivo empiezas para que el cierre cuadre' : '', go: () => abrir('movCaja', { tipo: 'fondo' }) });
  // El cierre solo tiene sentido si hubo movimiento hoy (en una cuenta nueva sería ruido).
  if (puede('cierre') && (r.n > 0 || r.total > 0 || cajaAbierta() || cierre)) pendientes.push(cierre ? { i: 'check', t: 't-ver', txt: 'Día cerrado', sub: 'Cerraste a las ' + hora(cierre.t), go: null } : { i: 'candado', t: 't-ver', txt: 'Cierre del día', sub: ex ? 'Cuenta la caja cuando cierres' : '', go: () => abrir('cierre') });

  // Órdenes: las atrasadas y las que se entregan hoy van a “Para hacer hoy”.
  if (puede('ordenes') && T.mod('ordenes')) {
    const fin = new Date(); fin.setHours(23, 59, 59, 999);
    const abiertas = S.ordenes.filter(ordenAbierta), tarde = abiertas.filter(o => ordenAtrasada(o)), paraHoy = abiertas.filter(o => !ordenAtrasada(o) && o.entrega && o.entrega <= fin.getTime() && o.estado !== 'lista');
    if (tarde.length) pendientes.unshift({ i: 'orden', t: 't-ros', txt: tarde.length + (tarde.length === 1 ? ' orden atrasada' : ' órdenes atrasadas'), sub: tarde.slice(0, 2).map(o => numeroOrden(o) + ' · ' + o.que).join(', '), go: () => tarde.length === 1 ? abrir('orden', { oid: tarde[0].id }) : ir('ordenes') });
    if (paraHoy.length) pendientes.push({ i: 'orden', t: 't-azu', txt: paraHoy.length + (paraHoy.length === 1 ? ' orden para entregar hoy' : ' órdenes para entregar hoy'), sub: paraHoy.slice(0, 2).map(o => numeroOrden(o) + ' · ' + o.que).join(', '), go: () => ir('ordenes') });
  }
  // Dueño sin PIN con más personas en el equipo: que se ponga uno (sin PIN, para entrar como dueño se pide la contraseña de la cuenta).
  { const yo0 = S.perfiles.find(p => p.id === S.ajustes.perfil); if (yo0 && yo0.rol === 'dueno' && !yo0.pin && !S.negocio.demo) pendientes.unshift({ i: 'candado', t: 't-amb', txt: 'Ponte un PIN de dueño', sub: ex ? 'Así entras rápido y nadie más entra como tú' : '', go: () => abrir('pin', { pid: yo0.id }) }); }
  // Empleados que olvidaron su PIN: el dueño (o quien maneja el equipo) les pone uno nuevo.
  if (puede('equipo')) (S.solicitudes || []).filter(x => x.tipo === 'pin' && x.estado === 'abierta').forEach(x => { const p = S.perfiles.find(y => y.id === x.pid); if (p) pendientes.unshift({ i: 'candado', t: 't-amb', txt: p.n.split(' ')[0] + ' olvidó su PIN', sub: ex ? 'Toca para ponerle uno nuevo' : '', go: () => abrir('pin', { pid: p.id }) }); });
  // Agenda: la próxima cita del día (y quién está esperando).
  const citasHoy = T.mod('agenda') ? citasDelDia(S, hoy0) : [];
  if (citasHoy.length) {
    const espera = citasHoy.filter(c => c.estado === 'llego'), prox = citasHoy.find(c => c.estado === 'pendiente' && c.t > Date.now() - 15 * 60000);
    if (espera.length) pendientes.unshift({ i: 'personas', t: 't-amb', txt: espera.length + (espera.length === 1 ? ' cliente esperando' : ' clientes esperando'), sub: espera.map(c => c.nom.split(' ')[0]).join(', '), go: () => abrir('cita', { cid: espera[0].id }) });
    if (prox) pendientes.unshift({ i: 'calendario', t: 't-azu', txt: 'Próxima cita: ' + prox.nom.split(' ')[0] + ' a las ' + hora(prox.t), sub: ex ? 'Toca para avisarle o cobrar' : '', go: () => abrir('cita', { cid: prox.id }) });
  }
  // Las de días anteriores registradas después no salen como “últimas”: se ordenan por la hora de la venta.
  // Van juntos con los abonos (anticipos, cuotas, reservas, fiado): solo se muestran, los totales no cambian.
  const recientes = ventasYAbonos(leer(), suc, null, 6);

  // Lo urgente primero; lo que no se puede tocar (como “Día cerrado”) va al final.
  // La equis quita un aviso por hoy (en este aparato). Si el aviso cambia (otra cifra, otro cliente), vuelve a salir.
  const ocultosHoy = ocultos.d === diaClave(Date.now()) ? ocultos.l : [];
  const porHacer = pendientes.filter(p => p.go).concat(pendientes.filter(p => !p.go)).filter(p => !ocultosHoy.includes(p.txt));
  const quitar = p => { const d = diaClave(Date.now()), l = ocultosHoy.concat([p.txt]); guardarOcultos(setOcultos, { d, l });
    avisarDeshacer('Quitado de “Para hacer hoy”', () => guardarOcultos(setOcultos, { d, l: l.filter(t => t !== p.txt) })); };
  const nVer = verTodo ? porHacer.length : Math.min(porHacer.length, tel ? 4 : 5);
  const Pendientes = html`<div class="tarjeta" data-tour="pendientes" style="padding-bottom:6px">
    <div class="tarjeta-tit">Para hacer hoy<span class="pildora t-vio">${porHacer.filter(p => p.go).length}</span></div>
    <div class="lista">${porHacer.slice(0, nVer).map((p, k) => html`<div key=${p.txt} class="item entra" style=${{ '--i': k, gap: '6px' }}>
      <button type="button" class="toca crece" style=${{ display: 'flex', alignItems: 'center', gap: '12px', background: 'none', border: 0, padding: 0, textAlign: 'left', color: 'var(--ink)', cursor: p.go ? 'pointer' : 'default', minWidth: 0 }} onClick=${p.go || undefined}>
        <span class=${'ic ' + p.t} style="width:34px;height:34px;border-radius:11px;flex:none"><${Icono} n=${p.i} t=${17} g=${2.2} /></span>
        <span style="flex:1;display:flex;flex-direction:column;gap:1px;min-width:0"><b style="font-size:14px;font-weight:600;line-height:1.35">${p.txt}</b>${p.sub && html`<span class="sub faint">${p.sub}</span>`}</span>
        ${p.go && html`<${Icono} n="sig" t=${16} c="var(--faint)" />`}
      </button>
      <button type="button" class="icono-btn chico toca" style="background:none;color:var(--faint)" aria-label=${'Quitar “' + p.txt + '” por hoy'} title="Quitar por hoy" onClick=${() => quitar(p)}><${Icono} n="cerrar" t=${14} g=${2.4} /></button>
    </div>`)}</div>
    ${!porHacer.length && html`<p class="vacio">Nada pendiente por ahora.</p>`}
    ${porHacer.length > nVer || verTodo ? html`<button type="button" class="ver-mas toca" onClick=${() => setVerTodo(!verTodo)}>${verTodo ? 'Ver menos' : 'Ver ' + (porHacer.length - nVer) + ' más'}</button>` : null}
  </div>`;

  // La frase de arriba: el día en palabras, con lo urgente primero.
  const yoP = S.perfiles.find(p => p.id === S.ajustes.perfil), nom = yoP ? yoP.n.split(' ')[0] : '';
  const hh = new Date().getHours(), saludoTxt = hh < 12 ? 'Buen día' : hh < 19 ? 'Buenas tardes' : 'Buenas noches';
  const primero = porHacer.find(p => p.go), bajar = t => t.charAt(0).toLowerCase() + t.slice(1);
  const accionHoy = p => { if (!p || !p.go) return null;
    const t = p.i === 'campana' ? 'Recordarles' : p.i === 'caja' ? 'Reponer' : p.i === 'sube' ? 'Actualizar la tasa' : p.i === 'alerta' ? 'Revisar precios' : p.i === 'etiqueta' ? 'Ajustar precios'
      : p.i === 'check' ? 'Confirmar pagos' : p.i === 'billete' ? 'Abrir la caja' : p.i === 'personas' ? 'Atender' : p.i === 'orden' ? (/^1 orden/.test(p.txt) ? 'Ver la orden' : 'Ver las órdenes')
      : p.i === 'candado' ? (/PIN/.test(p.txt) ? 'Poner el PIN' : 'Cerrar el día') : p.i === 'calendario' ? (/cita/i.test(p.txt) ? 'Ver la cita' : 'Ver la cuenta') : 'Ver';
    return { t, fn: p.go }; };
  const FraseHoy = html`<${Frase} accion=${enLinea ? accionHoy(primero) : null}>${!enLinea ? html`<b class="a">Sin internet.</b> Sigue vendiendo: todo se guarda y se sube solo cuando vuelva.`
    : html`${tel ? saludoTxt + (nom ? ', ' + nom : '') + '. ' : ''}${r.n ? html`Llevas <b class="v num">${D.m(r.total)}</b> en ${r.n} ${r.n === 1 ? 'venta' : 'ventas'}.` : r.total > 0 ? html`Llevas <b class="v num">${D.m(r.total)}</b> en abonos.` : 'Aún no hay ventas hoy.'}${primero ? (primero.txt.includes(':') ? html` <b>${primero.txt}</b>.` : html` Lo primero: <b>${bajar(primero.txt)}</b>.`) : r.n ? ' Todo está al día.' : ''}`}</${Frase}>`;

  const nVentas = tel ? 3 : 5;
  const Recientes = html`<div class="tarjeta" style="padding-bottom:6px">
    <div class="tarjeta-tit">Últimos movimientos<span class="sub">${r.n} ${r.n === 1 ? 'venta' : 'ventas'} hoy</span></div>
    <div class="lista">${recientes.slice(0, nVentas).map((x, k) => html`<${FilaMov} key=${(x.v || x.a).id} x=${x} i=${k} fecha />`)}</div>
    ${!recientes.length && html`<p class="vacio">Todavía no hay ventas ni abonos hoy.</p>`}
    ${(r.n > 0 || puede('ganancias') || puede('cierre') || puede('anteriores')) && html`<button type="button" class="ver-mas toca" data-guia="ver-hoy" onClick=${() => abrir('ventasDia', r.n > 0 ? {} : { dia: inicioDia(Date.now()) - 86400000, elegir: true })}>Ver todas las ventas</button>`}
  </div>`;
  // Tarjeta morada “Vendido hoy” (rediseño 2026): lo vendido, cómo va contra un día normal y los anillos de la meta.
  const nf2 = new Intl.NumberFormat(P.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const conAnillos = !ajustesMeta(S).apagada, metaV = conAnillos ? metaDeHoy(S, suc) : 0;
  const pMeta = metaV > 0 ? Math.round(r.total / metaV * 100) : null;
  const pGan = r.vendido ? Math.round(r.ganancia / r.vendido * 100) : 0, pCob = r.total ? Math.round((r.total - r.fiado) / r.total * 100) : 0;
  // Contra un día normal: el mismo día de la semana de las 4 semanas anteriores, hasta esta misma hora.
  const hoyDS = diaSemana(Date.now()), hastaAhora = Date.now() - hoy0;
  const previos = serieDias(29, suc).slice(0, -1).filter(d => diaSemana(d.t) === hoyDS && d.total > 0).map(d => resumen(d.t, d.t + hastaAhora, suc).total);
  const normal = previos.length ? previos.reduce((a, x) => a + x, 0) / previos.length : 0;
  const comp = normal > 0 ? { q: Math.round((r.total / normal - 1) * 100), txt: 'un ' + DIAS_SEMANA[hoyDS] + ' normal' } : ayer.total > 0 ? { q: vs, txt: 'ayer a esta hora' } : null;
  const compTxt = comp && (comp.q === 0 ? 'Igual que ' + comp.txt : Math.abs(comp.q) + ' % ' + (comp.q > 0 ? 'más' : 'menos') + ' que ' + comp.txt);
  const ley = [['Meta', pMeta == null ? '—' : pMeta + ' %', 0], verGan && ['Ganancia', pGan + ' %', 1], ['Cobrado', pCob + ' %', 2]].filter(Boolean);
  const Vendido = html`<section class=${'vend entra' + (conAnillos ? ' con-meta' : '')} data-tour="resumen">
    ${conAnillos && html`<button type="button" class="vend-anis toca" aria-label="Ver o cambiar la meta del día" onClick=${() => abrir('meta')}><${Anillos} v=${[pMeta, verGan ? pGan : null, pCob]} t=${tel ? 80 : 76} /></button>`}
    <span class="vend-eti">${T.vender === 'Cobrar' ? 'Cobrado hoy' : 'Vendido hoy'} · ${r.n} ${r.n === 1 ? 'venta' : 'ventas'}</span>
    <${Monto} v=${r.total} f=${D.m} clase="vend-big num" />
    ${D.dual && html`<span class="vend-bs num">${D.s(r.total)}</span>`}
    ${r.n ? compTxt && html`<span class="vend-comp">${comp.q >= 0 && html`<${Icono} n="sube" t=${13} g=${2.6} />`}${compTxt}</span>` : html`<span class="vend-comp">Cuando vendas, aquí lo comparas con un ${DIAS_SEMANA[hoyDS]} normal</span>`}
    ${conAnillos && html`<div class="vend-ley">${ley.map(x => html`<span><i style=${{ background: COLORES_ANILLOS[x[2]] }}></i>${x[0]}<b class="num">${x[1]}</b></span>`)}</div>`}
  </section>`;
  // Las tasas, centradas y sin lápiz: con tocarlas se cambian. Con tasa propia, primero la de tus precios; la BCV queda como dato.
  const preT = P.id === 'VE' ? 'Bs ' : P.s + ' ', nomT = nombreTasa(P, S.tasa).replace('Dólar ', '').replace(/^Tasa /, '');
  const Tasas = D.dual && html`<div class="tasas-hoy entra" style="--i:1">
    ${D.seg ? html`<button type="button" class="tchip pri hero-tasa toca" aria-label="Ver y cambiar las tasas" onClick=${() => abrir('tasa')}><small>Tus precios</small><b class="num">${preT}${nf2.format(D.seg.v)}</b></button>
      <button type="button" class="tchip toca" aria-label="Ver y cambiar las tasas" onClick=${() => abrir('tasa')}><small>${nomT} · solo dato</small><b class="num">${preT}${nf2.format(D.tasa)}</b></button>`
    : html`<button type="button" class="tchip pri hero-tasa toca" aria-label="Ver y cambiar las tasas" onClick=${() => abrir('tasa')}><small>Tus precios · ${nomT}</small><b class="num">${preT}${nf2.format(D.tasa)}</b></button>`}
  </div>`;
  // Tres cifras que se tocan (según los permisos y funciones del negocio).
  const pctGan = r.vendido ? Math.round(r.ganancia / r.vendido * 100) + (ex ? ' % de lo vendido' : ' %') : 'sin ventas todavía';
  const promK = ['Promedio', D.m(r.ticket), '', () => abrir('ventasDia'), (ex ? 'por venta · ' : '') + r.n + (r.n === 1 ? ' venta' : ' ventas')];
  const kpis = [verGan ? ['Ganancia', D.m(r.ganancia), 'v-verde', () => abrir('ventasDia'), pctGan] : promK,
    verGan ? promK : T.mod('fiado') ? ['Te deben', D.m(debenTot), 'v-ambar', () => ir('clientes'), deben.length + (deben.length === 1 ? ' cliente' : ' clientes')]
      : T.mod('agenda') ? ['Citas hoy', String(citasHoy.filter(c => c.estado !== 'cancelada' && c.estado !== 'falto').length), '', () => ir('agenda'), 'en la agenda'] : verGan ? promK : ['Fiado hoy', D.m(r.fiado), 'v-ambar', null, 'anotado a clientes'],
    puede('gastos') ? ['Por pagar', D.m(ppTot), 'v-rojo', () => ir('gastos'), pp[0] ? (ex ? D.m(pp[0].v) + ' · ' : '') + venceTxt(pp[0].vence).toLowerCase() : 'nada pendiente'] : ['Fiado hoy', D.m(r.fiado), 'v-ambar', null, 'anotado a clientes']];
  const Fichas = html`<div class="kpis-hoy">${kpis.map((k, i) => html`<button type="button" class="kpi-hoy toca entra" style=${{ '--i': 2 + i }} disabled=${!k[3]} onClick=${k[3] || undefined}><span class="kpi-eti">${k[0]}</span><b class=${'num ' + k[2] + (k[1].length > 9 ? ' largo' : '')}>${k[1]}</b><small>${k[4]}</small></button>`)}</div>`;
  // Ventas por hora (hoy) o de los últimos 7 días.
  const [per, setPer] = useState('hoy');
  const dias7 = semana.map((d, i) => ({ l: i === 6 ? 'Hoy' : new Date(d.t).toLocaleDateString('es', { weekday: 'narrow' }).toUpperCase(), v: d.total, tip: fechaCorta(d.t) + ' · ' + D.m(d.total) }));
  const Grafico = html`<section class="tarjeta entra" style="--i:5">
    <div class="tarjeta-tit">${per === 'hoy' ? 'Ventas por hora' : 'Últimos 7 días'}<span class="segmento chico">${[['hoy', 'Hoy'], ['sem', '7 días']].map(x => html`<button type="button" class=${per === x[0] ? 'on' : ''} onClick=${() => setPer(x[0])}>${x[1]}</button>`)}</span></div>
    ${per === 'hoy' ? (r.n ? html`<${Barras} datos=${horas} alto=${110} resaltar=${ahoraH - 7} hueco=${5} colorBase="var(--accent)" colorRes="var(--primary)" />` : html`<p class="vacio">Las ventas de hoy salen aquí hora por hora.</p>`)
      : html`<${Barras} key="sem" datos=${dias7} alto=${110} resaltar=${6} hueco=${8} colorBase="var(--accent)" colorRes="var(--primary)" />`}
  </section>`;

  if (tel) return html`
    <header class="cab cab-hoy entra">
      <button type="button" class="cab-negocio toca crece" aria-label=${puede('ajustes') ? 'Editar los datos y el logo del negocio' : S.negocio.nombre} onClick=${editarNegocio}>
        <${MarcaNegocio} n=${S.negocio} />
        <span class="crece"><b class="corta">${S.negocio.nombre}</b><span class="sub corta">${new Date().toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '').replace('.', '')} · ${E ? (suc || 'Todos los locales') : T.n}</span></span>
      </button>
      <${BotonAyuda} k="hoy" />
      ${!enLinea && html`<span class="pildora" style=${{ background: 'var(--amber-soft)', color: 'var(--amber-text)' }}><span class="punto"></span>Sin internet</span>`}
    </header>
    ${E && html`<div class="chips desliza">${[''].concat(S.negocio.sucursales).map(x => html`<button type="button" class=${'chip chico toca' + (suc === x ? ' on' : '')} onClick=${() => setSuc(x)}>${x || 'Todas'}</button>`)}</div>`}
    ${Vendido}
    ${Tasas}
    ${Fichas}
    ${veSemana(puede) && html`<${EstaSemana} i=${4} />`}
    ${Grafico}
    ${FraseHoy}
    <${AvisoPlan} />
    ${T.mod('cuotas') && puede('fiado') && html`<${PlanesHoy} />`}
    <${RecordatoriosHoy} />
    <${PrimerosPasos} />
    ${T.mod('agenda') && html`<${CitasHoy} max=${3} />`}
    ${Pendientes}
    ${Recientes}`;

  // ---------- computadora ----------
  // Rediseño (fase 7): debajo de cada ficha, cómo vino en los últimos 7 días (mismas cifras de cada día; solo se dibuja).
  const extraPC = nom => {
    if (nom === 'Ganancia') return html`<${MiniLinea} d=${semana.map(x => x.ganancia)} c="var(--in)" />`;
    if (nom === 'Promedio') return html`<${MiniLinea} d=${semana.map(x => x.n ? x.total / x.n : 0)} c="var(--accent)" />`;
    if (nom === 'Te deben' || nom === 'Por pagar') { const l = nom === 'Por pagar' ? pp.slice(0, 2).map(g => [g.n || 'Cuenta', D.m(g.v), '']) : deben.slice(0, 2).map(c => [c.n.split(' ')[0], D.m(c.deuda), '']);
      return l.length ? html`<span class="prox-pc">${l.map((x, j) => html`<span key=${j}><i class=${j ? 'n' : ''}></i><em class="corta">${x[0]}</em><b class="num">${x[1]}</b>${x[2] && html`<small>${x[2]}</small>`}</span>`)}</span>` : null; }
    return null;
  };
  return html`
    <div class="panel-cifras">
      ${Vendido}
      ${kpis.map((k, i) => html`<button type="button" class="tarjeta cifra entra toca" style=${{ '--i': i + 1, border: 0, textAlign: 'left', color: 'var(--ink)', cursor: k[3] ? 'pointer' : 'default' }} onClick=${k[3] || undefined}><span class="sub">${k[0]}${i === 0 && verGan ? ' de hoy' : ''}</span><b class=${'v num ' + ({ 'v-verde': 'in', 'v-ambar': 'amber', 'v-rojo': 'out' }[k[2]] || '')}>${k[1]}</b><span class="sub faint">${k[4]}</span>${extraPC(k[0])}</button>`)}
    </div>
    <${AvisoPlan} />
    <${PrimerosPasos} />
    ${!S.ventas.length ? html`${FraseHoy}${veSemana(puede) && html`<${EstaSemana} i=${4} />`}<div class="entra" style="--i:4">${Pendientes}</div>` : html`<div class="dos-uno">
      <section class="tarjeta entra llena" style="--i:4">
        <div class="tarjeta-tit">Ventas de los últimos ${E && !suc ? '14' : '30'} días<button type="button" class="enlace-tasa toca" onClick=${() => ir('reportes')}>Reportes →</button></div>
        ${E && !suc
          ? html`<${Barras} datos=${mes.slice(-14).map((d, i) => ({ l: i % 2 ? '' : String(new Date(d.t).getDate()), v: d.total, tip: fechaCorta(d.t) + ' · ' + D.m(d.total), segs: S.negocio.sucursales.map((s, j) => ({ v: d.porSuc[s] || 0, c: color(j) })) }))} alto=${200} hueco=${8} llenar />
            <div class="chips" style="margin-top:10px">${S.negocio.sucursales.map((s, j) => html`<span class="fila sub" style="gap:6px"><i style=${{ width: '10px', height: '10px', borderRadius: '3px', background: color(j) }}></i>${s}</span>`)}</div>`
          : html`<${Linea} datos=${mes.map(d => ({ l: fechaCorta(d.t), v: d.total, tip: D.m(d.total) }))} alto=${200} id="mes" llenar />`}
        ${(() => { const dias = E && !suc ? mes.slice(-14) : mes, n = dias.length, tot = dias.reduce((a, d) => a + d.total, 0);
          const mejor = dias.reduce((a, d) => d.total > a.total ? d : a, dias[0]), antes = resumen(hoy0 - (2 * n - 1) * DIA, hoy0 - (n - 1) * DIA, suc).total;
          const q = antes ? Math.round((tot / antes - 1) * 100) : 0;
          return html`<div class="resumen-gr">
            <div><span class="sub">Mejor día</span><b class="num">${D.m(mejor.total)}</b><span class="sub faint">${new Date(mejor.t).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'short' })}</span></div>
            <div><span class="sub">Promedio por día</span><b class="num">${D.m(tot / n)}</b><span class="sub faint">${Math.round(dias.reduce((a, d) => a + d.n, 0) / n)} ventas al día</span></div>
            <div><span class="sub">Contra los ${n} días anteriores</span><b class="num" style=${{ color: q >= 0 ? 'var(--in)' : 'var(--out)' }}>${q > 0 ? '▲ ' : q < 0 ? '▼ ' : '= '}${Math.abs(q)} %</b><span class="sub faint">antes: ${D.m(antes)}</span></div>
          </div>`; })()}
      </section>
      <div class="entra pila" style="--i:5;gap:14px">${FraseHoy}${veSemana(puede) && html`<${EstaSemana} i=${5} />`}${Pendientes}</div>
    </div>`}
    ${T.mod('cuotas') && puede('fiado') && html`<${PlanesHoy} />`}
    <${RecordatoriosHoy} />
    ${(() => { const celdas = [T.mod('agenda') && html`<${CitasHoy} max=${5} />`, puede('ordenes') && T.mod('ordenes') && html`<${OrdenesHoy} pc />`, Recientes].filter(Boolean);
      return html`<div class=${celdas.length > 2 ? 'tres estira' : 'mitades'}>${celdas.map((x, i) => html`<div class="entra" style=${{ '--i': 6 + i }}>${x}</div>`)}</div>`; })()}`;
}

export function venceTxt(t) {
  if (!t) return 'Sin fecha';
  const d = Math.round((inicioDia(t) - inicioDia(Date.now())) / DIA);
  if (d < 0) return 'Vencido hace ' + (-d) + (d === -1 ? ' día' : ' días');
  if (d === 0) return 'Vence hoy';
  if (d === 1) return 'Vence mañana';
  return 'Vence en ' + d + ' días';
}

// Minigráfico de línea suave con relleno (fichas del Panel en la computadora).
function MiniLinea({ d, c }) {
  if (!d.length || !d.some(v => v > 0)) return null;
  const W = 200, H = 44, mx = Math.max(...d), mn = Math.min(...d) * 0.85, id = 'mk' + Math.random().toString(36).slice(2, 7);
  const pts = d.map((v, i) => [i / (d.length - 1 || 1) * W, H - 4 - (v - mn) / ((mx - mn) || 1) * (H - 12)]);
  let p = 'M' + pts[0][0] + ',' + pts[0][1];
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], cx = (x0 + x1) / 2; p += ' C' + cx + ',' + y0 + ' ' + cx + ',' + y1 + ' ' + x1 + ',' + y1; }
  return html`<span class="mini-pc"><svg viewBox=${'0 0 ' + W + ' ' + H} preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id=${id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${c} stop-opacity=".28" /><stop offset="1" stop-color=${c} stop-opacity="0" /></linearGradient></defs><path d=${p + ' L' + W + ',' + H + ' L0,' + H + ' Z'} fill=${'url(#' + id + ')'} /><path d=${p} fill="none" stroke=${c} stroke-width="2.2" stroke-linecap="round" vector-effect="non-scaling-stroke" /></svg><small>últimos 7 días</small></span>`;
}
