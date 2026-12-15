// Agenda de citas (barbería, salón, consultorio…): citas por día y por profesional,
// recordatorio por WhatsApp y cobro al terminar con los servicios ya puestos.
import { html, useState, useEffect, useRef } from '../lib/preact-htm.js';
import { useApp } from '../ctx.js';
import { BotonAyuda, Volver } from '../ayuda.js';
import { Frase } from '../guias.js';
import { Escena } from './empezar.js';
import { inicioDia, listaProductos, guardarCita, borrarBloqueo, estadoCita, citaActiva, ESTADOS_CITA, conDeshacer } from '../datos.js';
import { Hoja, Icono, avisar, avisarDeshacer, hora, iniciales } from '../ui.js';
import { totales } from './vender.js';
import { enlaceWA } from '../ordenpdf.js';
import { horasDelDia, fueraDeHorario, horarioDe, aHora } from '../horario.js';
import { CampoHora } from '../elegir.js';
import { normal } from '../buscar.js';
import { irATema } from './mas.js';

const COLORES = ['#7b6cff', '#12a37a', '#e8961a', '#3d9be9', '#e8436a', '#a35bf0'];
const TONO_ESTADO = { pendiente: 't-azu', llego: 't-amb', atendida: 't-ver', cancelada: 't-ros', falto: 't-ros' };
// Día de hoy más “i” días (con setDate: así no se corre con el cambio de horario).
const diaMas = i => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); return d.getTime(); };
const finDe = t => { const d = new Date(t); d.setDate(d.getDate() + 1); return d.getTime(); };
const nombreDia = t => { const h = inicioDia(Date.now()); return t === h ? 'Hoy' : t === diaMas(1) ? 'Mañana' : new Date(t).toLocaleDateString('es', { weekday: 'short' }).replace('.', ''); };
const fechaLarga = t => new Date(t).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
export const profesionales = S => S.perfiles.filter(p => !p.inactivo && !p.borrado);
export const citasDelDia = (S, dia) => S.citas.filter(c => c.t >= dia && c.t < finDe(dia)).sort((a, b) => a.t - b.t);
export const citasPendientesHoy = S => citasDelDia(S, inicioDia(Date.now())).filter(c => !c.bloq && citaActiva(c)).length;
const serviciosDe = c => c.srv.map(id => listaProductos().find(p => p.id === id) || { id, n: 'Servicio', p: 0, dur: 30 });
const colorPro = (S, pid) => COLORES[Math.max(0, profesionales(S).findIndex(p => p.id === pid)) % COLORES.length];
const nombrePro = (S, pid) => ((S.perfiles.find(p => p.id === pid) || {}).n || '').split(' ')[0];

// Hora partida: “3:30” grande y “p. m.” chico.
const partes = t => { const h = hora(t), k = h.indexOf(' '); return k > 0 ? [h.slice(0, k), h.slice(k + 1)] : [h, '']; };
const bloqueDe = t => { const h = new Date(t).getHours(); return h < 12 ? 'Mañana' : h < 18 ? 'Tarde' : 'Noche'; };

// Una cita (lista del día y tarjeta de Hoy): hora, cliente, servicios, con quién y estado.
export function CitaFila({ c, i = 0, conPro = true }) {
  const { S, D, abrir } = useApp();
  const [hh, ap] = partes(c.t), ahora = Date.now();
  if (c.bloq) {
    const fin = c.t + (c.dur || 60) * 60000;
    return html`<button type="button" class="cita-fila bloq toca entra" style=${{ '--i': i }} onClick=${() => abrir('cita', { cid: c.id })}>
      <span class="cita-hora"><b class="num">${hh}</b><small>${ap}</small></span>
      <span class="cita-cuerpo">
        <span class="fila" style="gap:8px;min-width:0"><b class="corta crece">${c.nota ? 'Ocupado · ' + c.nota : 'Horario ocupado'}</b><span class="pildora">Bloqueado</span></span>
        <span class="corta cita-srv">${hora(c.t)} – ${hora(fin)} · No ofrece citas</span>
        <span class="cita-meta">${conPro ? html`<span>${c.pro ? nombrePro(S, c.pro) : 'Todo el negocio'}</span>` : null}<span>${c.dur} min</span></span>
      </span>
    </button>`;
  }
  const ss = serviciosDe(c), activa = citaActiva(c);
  const enCurso = activa && c.t <= ahora && ahora < c.t + c.dur * 60000, falta = Math.round((c.t - ahora) / 60000);
  const aviso = enCurso ? 'Ahora' : activa && falta > 0 && falta <= 60 ? 'En ' + falta + ' min' : '';
  return html`<button type="button" class=${'cita-fila toca entra' + (activa ? '' : ' cerrada') + (enCurso ? ' en-curso' : '')} style=${{ '--i': i, '--c': colorPro(S, c.pro) }} onClick=${() => abrir('cita', { cid: c.id })}>
    <span class="cita-hora"><b class="num">${hh}</b><small>${ap}</small></span>
    <span class="cita-cuerpo">
      <span class="fila" style="gap:8px;min-width:0"><b class="corta crece">${c.nom || 'Cliente'}</b>${aviso ? html`<span class="cita-aviso">${aviso}</span>` : html`<span class=${'pildora ' + TONO_ESTADO[c.estado]}>${ESTADOS_CITA[c.estado]}</span>`}</span>
      <span class="corta cita-srv">${ss.map(s => s.n).join(' + ')}</span>
      <span class="cita-meta">${conPro && c.pro ? html`<span class="fila" style="gap:5px"><i style=${{ background: colorPro(S, c.pro) }}></i>${nombrePro(S, c.pro)}</span>` : null}<span>${c.dur} min</span><b class="num">${D.m(ss.reduce((a, s) => a + s.p, 0))}</b></span>
    </span>
  </button>`;
}

// Las citas de un día, por mañana, tarde y noche; hoy, con la línea de “ahora”.
function ListaDia({ lista, conPro, hoy }) {
  const ahora = Date.now(), out = [];
  let bloque = '', linea = !hoy;
  lista.forEach((c, i) => {
    if (!linea && c.t > ahora) { linea = true; out.push(html`<div class="linea-ahora" key="ahora"><span>Ahora · ${hora(ahora)}</span></div>`); }
    const b = bloqueDe(c.t);
    if (b !== bloque) { bloque = b; out.push(html`<span class="cita-bloque" key=${'b' + b}>${b}</span>`); }
    out.push(html`<${CitaFila} key=${c.id} c=${c} i=${i} conPro=${conPro} />`);
  });
  if (!linea && lista.length) out.push(html`<div class="linea-ahora" key="ahora"><span>Ahora · ${hora(ahora)}</span></div>`);
  return html`<div class="pila lista-dia">${out}</div>`;
}

// Recordar una cita por WhatsApp (el mismo mensaje que en la hoja de la cita).
const recordarCita = (S, P, c) => {
  if (!c.tel) { avisar('Esta cita no tiene teléfono'); return; }
  const txt = 'Hola ' + (c.nom || '').split(' ')[0] + ', te recordamos tu cita en ' + S.negocio.nombre + ' el ' + fechaLarga(c.t) + ' a las ' + hora(c.t) + ' (' + serviciosDe(c).map(s => s.n).join(' + ') + '). Si no puedes venir, avísanos. ¡Te esperamos!';
  window.open(enlaceWA(c.tel, txt, P.id), '_blank', 'noopener');
};

// Reparte subcolumnas cuando dos citas coinciden en la misma hora para que nunca se tapen.
function repartirCol(items) {
  const orden = items.slice().sort((a, b) => a.t - b.t || (b.dur || 30) - (a.dur || 30));
  const finDeC = c => c.t + (c.dur || 30) * 60000;
  const res = [], grupo = [];
  let maxFin = 0;
  const cerrarGrupo = () => {
    if (!grupo.length) return;
    const colsFin = [];
    grupo.forEach(c => {
      let col = colsFin.findIndex(f => f <= c.t);
      if (col < 0) { col = colsFin.length; colsFin.push(finDeC(c)); }
      else colsFin[col] = finDeC(c);
      res.push({ c, col, cols: 0, grupo: grupo.length });
    });
    const tot = colsFin.length;
    for (let i = res.length - grupo.length; i < res.length; i++) res[i].cols = tot;
    grupo.length = 0;
  };
  orden.forEach(c => {
    if (grupo.length && c.t >= maxFin) cerrarGrupo();
    grupo.push(c);
    maxFin = Math.max(maxFin, finDeC(c));
  });
  cerrarGrupo();
  return res;
}

// Computadora (como la maqueta): cuadrícula por horas con una columna por profesional.
const ALTO_H = 64;
function Cuadricula({ dia, cols, lista, hoy }) {
  const { S, D, abrir } = useApp();
  const visibles = lista.filter(c => c.estado !== 'cancelada' && c.estado !== 'falto');
  const hs = visibles.map(c => new Date(c.t).getHours()), fs = visibles.map(c => { const x = new Date(c.t + (c.dur || 30) * 60000); return x.getHours() + (x.getMinutes() ? 1 : 0); });
  const desde = Math.min(8, ...hs), hasta = Math.max(18, ...fs), horas = Array.from({ length: hasta - desde }, (_, i) => desde + i);
  const y = t => (t - dia) / 3600000 * ALTO_H - desde * ALTO_H, ahora = Date.now();
  const nueva = pro => abrir('nuevaCita', { dia, pro });
  const etiqueta = h => h === 12 ? '12 pm' : h > 12 ? (h - 12) + ' pm' : h + ' am';
  // Se abre mostrando la hora de ahora (hoy) o la primera cita del día.
  const caja = useRef(null);
  useEffect(() => { const el = caja.current; if (!el) return; const pend = visibles.filter(citaActiva), ref = hoy ? Math.max(ahora - 3600000, (pend[0] || visibles[0] || { t: ahora }).t - 1800000) : (visibles[0] || { t: dia + 9 * 3600000 }).t - 1800000; el.scrollTop = Math.max(0, y(ref)); }, [dia]);
  return html`<section class="tarjeta entra cuadricula-ag" style="--i:2">
    <div class="cg-cab" style=${{ gridTemplateColumns: '56px repeat(' + cols.length + ', minmax(0, 1fr))' }}><span></span>${cols.map(p => html`<span class="fila" key=${p.id} style="gap:8px"><span class="logo redondo" style=${{ width: '26px', height: '26px', fontSize: '10px', background: colorPro(S, p.id), color: '#fff' }}>${iniciales(p.n)}</span><b class="corta">${p.n.split(' ')[0]}</b></span>`)}</div>
    <div class="cg-scroll" ref=${caja}><div class="cg-cuerpo" style=${{ gridTemplateColumns: '56px repeat(' + cols.length + ', minmax(0, 1fr))', height: horas.length * ALTO_H + 'px' }}>
      <div class="cg-horas">${horas.map(h => html`<span key=${h} style=${{ top: (h - desde) * ALTO_H + 'px' }}>${etiqueta(h)}</span>`)}</div>
      ${cols.map(p => {
        const deCol = visibles.filter(c => !p.id || c.pro === p.id || (c.bloq && !c.pro));
        return html`<div class="cg-col" key=${p.id} onClick=${e => { if (e.target === e.currentTarget) nueva(p.id); }}>
          ${horas.map(h => html`<i key=${h} class="cg-raya" style=${{ top: (h - desde) * ALTO_H + 'px' }}></i>`)}
          ${repartirCol(deCol).map(({ c, col, cols: nCols }) => {
            const alto = Math.max(24, (c.dur || 30) / 60 * ALTO_H - 4), chica = alto < 42;
            const pos = nCols > 1 ? { left: 'calc(' + (col / nCols * 100) + '% + 3px)', right: 'auto', width: 'calc(' + (100 / nCols) + '% - 6px)' } : {};
            if (c.bloq) {
              const fin = c.t + (c.dur || 60) * 60000;
              return html`<button type="button" key=${c.id} class="cg-bloq toca" style=${Object.assign({ top: y(c.t) + 2 + 'px', height: alto + 'px' }, pos)} title=${'Ocupado · ' + hora(c.t) + ' – ' + hora(fin) + (c.nota ? ' · ' + c.nota : '')} onClick=${() => abrir('cita', { cid: c.id })}>
                <b class="corta">${c.nota ? 'Ocupado · ' + c.nota : 'Horario ocupado'}</b><span class="corta">${hora(c.t)} – ${hora(fin)} · No ofrece citas</span></button>`;
            }
            const ss = serviciosDe(c);
            return html`<button type="button" key=${c.id} class=${'cg-cita toca' + (chica ? ' chica' : '') + (citaActiva(c) ? '' : ' cerrada') + (c.estado === 'llego' ? ' llego' : '')} style=${Object.assign({ top: y(c.t) + 2 + 'px', height: alto + 'px', '--c': colorPro(S, c.pro) }, pos)} title=${hora(c.t) + ' · ' + (c.nom || 'Cliente') + ' · ' + ss.map(x => x.n).join(' + ')} onClick=${() => abrir('cita', { cid: c.id })}>
              <b class="corta">${c.nom || 'Cliente'}</b><span class="corta">${hora(c.t)}${chica ? '' : ' · ' + ss.map(x => x.n).join(' + ')}</span></button>`;
          })}
        </div>`;
      })}
      ${hoy && ahora > dia + desde * 3600000 && ahora < dia + hasta * 3600000 && html`<div class="cg-ahora" style=${{ top: y(ahora) + 'px' }}><span>${hora(ahora)}</span></div>`}
    </div></div>
  </section>`;
}

export function Agenda() {
  const { S, D, P, tel, abrir, ir } = useApp();
  const [dia, setDia] = useState(inicioDia(Date.now()));
  const [pro, setPro] = useState('');
  const pros = profesionales(S), dias = Array.from({ length: 14 }, (_, i) => diaMas(i));
  const delDia = citasDelDia(S, dia), vistas = pro ? delDia.filter(c => c.pro === pro || (c.bloq && !c.pro)) : delDia;
  const activas = vistas.filter(c => !c.bloq && c.estado !== 'cancelada' && c.estado !== 'falto');
  const estimado = activas.reduce((a, c) => a + serviciosDe(c).reduce((b, s) => b + s.p, 0), 0);
  const nueva = extra => abrir('nuevaCita', Object.assign({ dia }, extra || {}));

  const Dias = html`<div class="chips desliza dias-agenda" data-guia="dias" role="tablist" aria-label="Día">${dias.map(t => { const n = citasDelDia(S, t).filter(c => !c.bloq && citaActiva(c)).length; return html`
    <button type="button" key=${t} role="tab" aria-selected=${t === dia ? 'true' : 'false'} class=${'dia-chip toca' + (t === dia ? ' on' : '')} onClick=${() => setDia(t)}>
      <small>${nombreDia(t)}</small><b class="num">${new Date(t).getDate()}</b><i class=${n ? 'con' : ''} title=${n ? n + (n === 1 ? ' cita' : ' citas') : ''}>${n || ''}</i>
    </button>`; })}</div>`;
  const Resumen = html`<div class="fila entra" style="gap:8px;flex-wrap:wrap">
    <span class="sub crece">${fechaLarga(dia).replace(/^./, x => x.toUpperCase())}</span>
    <span class="pildora t-azu">${activas.length} ${activas.length === 1 ? 'cita' : 'citas'}</span>
    <span class="pildora t-ver">${activas.filter(c => c.estado === 'atendida').length} atendidas</span>
    <span class="pildora">${D.m(estimado)}</span>
  </div>`;
  const Vacio = html`<div class="tarjeta pila entra" style="align-items:center;text-align:center;box-shadow:none;background:var(--fill2)">
    ${S.citas.length ? html`<span class="ic t-azu"><${Icono} n="calendario" t=${18} /></span>` : html`<${Escena} e="agenda" />`}<b>No hay citas ${nombreDia(dia) === 'Hoy' ? 'hoy' : 'este día'}</b>
    <div class="chips"><button type="button" class="btn2 chico acento toca" onClick=${() => nueva()}>+ Agendar una cita</button><button type="button" class="btn2 chico toca" onClick=${() => nueva({ bloq: true })}><${Icono} n="candado" t=${14} />Bloquear hora</button></div></div>`;

  // La frase: la próxima cita de hoy, o cuántas hay el día que se ve.
  const esHoy = dia === inicioDia(Date.now()), ahora = Date.now();
  const proxima = esHoy ? activas.filter(c => citaActiva(c) && c.t + c.dur * 60000 > ahora).sort((a, b) => a.t - b.t)[0] : null;
  const nDia = esHoy ? 'hoy' : nombreDia(dia) === 'Mañana' ? 'mañana' : 'el ' + fechaLarga(dia).split(',')[0];
  const FraseAgenda = !activas.length ? null : html`<${Frase} accion=${proxima ? { t: 'Ver la cita', fn: () => abrir('cita', { cid: proxima.id }) } : null}>${!activas.length ? ''
    : html`Tienes <b>${activas.length} ${activas.length === 1 ? 'cita' : 'citas'}</b> ${nDia}${estimado > 0 ? html`, unos <b class="v num">${D.m(estimado)}</b> si vienen todos` : ''}.${proxima ? html` ${proxima.t <= ahora ? 'Ahora' : 'La próxima'}: <b>${(proxima.nom || 'Cliente').split(' ')[0]}</b>${proxima.t <= ahora ? '' : ' a las ' + hora(proxima.t)}.` : esHoy ? ' Ya no quedan por atender.' : ''}`}</${Frase}>`;
  // Como la maqueta: citas del día y reservas que llegaron por el link.
  const porLlegar = activas.filter(c => c.estado === 'pendiente' && c.t + c.dur * 60000 > ahora);
  const web = S.citas.filter(c => !c.bloq && c.web && citaActiva(c) && c.t >= inicioDia(ahora));
  const linkOn = !!(S.negocio.reservas && S.negocio.reservas.activa);
  const verLink = () => { irATema('reservas'); ir('mas'); };
  const Cifras = html`<div class="rejilla-2 entra" style="gap:10px">
    <div class="tarjeta cifra"><span class="sub">Citas ${esHoy ? 'hoy' : nDia}</span><span class="num" style="font-size:22px">${activas.length}</span><span class="sub faint">${porLlegar.length ? porLlegar.length + ' por confirmar' : activas.length ? 'todas confirmadas' : 'día libre'}</span></div>
    <button type="button" class="tarjeta cifra toca" style="border:0;text-align:left;font:inherit;color:var(--ink)" onClick=${verLink}><span class="sub">Reservas por internet</span><span class="num" style="font-size:22px;color:var(--accent-text)">${web.length}</span><span class="sub faint">${linkOn ? (web.length === 1 ? 'llegó por tu link' : 'llegaron por tu link') : 'activa tu link'}</span></button>
  </div>`;
  const PorConfirmar = html`<section class="tarjeta entra" style="--i:3">
    <div class="tarjeta-tit">Por confirmar<span class="pildora">${porLlegar.length}</span></div>
    ${porLlegar.length ? html`<div class="pila" style="gap:12px">${porLlegar.slice(0, 5).map(c => html`<div class="pila" key=${c.id} style="gap:6px">
        <button type="button" class="fila toca" style="gap:10px;border:0;background:none;padding:0;font:inherit;color:var(--ink);text-align:left" onClick=${() => abrir('cita', { cid: c.id })}><span class="ic t-gris-suave" style="width:34px;height:34px;border-radius:11px"><${Icono} n="reloj" t=${16} /></span><span class="crece" style="display:flex;flex-direction:column;min-width:0"><b class="corta">${c.nom || 'Cliente'}</b><span class="sub corta">${hora(c.t)} · ${serviciosDe(c).map(x => x.n).join(' + ')}</span></span></button>
        ${c.tel && html`<button type="button" class="btn2 chico verde toca" style="align-self:flex-start" onClick=${() => recordarCita(S, P, c)}><${Icono} n="movil" t=${14} />Recordar</button>`}
      </div>`)}</div>` : html`<p class="vacio" style="padding:8px 0">Nadie por confirmar ${esHoy ? 'hoy' : 'este día'}.</p>`}
  </section>`;
  const Reservas = html`<section class="tarjeta entra" style="--i:4">
    <div class="tarjeta-tit">Reservas por internet${web.length > 0 && html`<span class="pildora t-vio">${web.length} ${web.length === 1 ? 'nueva' : 'nuevas'}</span>`}</div>
    <p class="sub" style="margin:0 0 12px;line-height:1.45">Tus clientes eligen servicio, día y hora desde tu link. Llegan solas a la agenda.</p>
    <button type="button" class="btn2 suave-acc toca" style="width:100%;min-height:46px" onClick=${verLink}><${Icono} n="online" t=${16} />${linkOn ? 'Ver mi link' : 'Activar mi link'}</button>
  </section>`;
  if (tel) return html`
    <div class="fila entra cab-tel"><${Volver} /><h1 class="titulo crece">Agenda</h1><button type="button" class="btn2 chico toca" aria-label="Bloquear hora" onClick=${() => nueva({ pro, bloq: true })}><${Icono} n="candado" t=${14} />Bloquear</button><button type="button" data-guia="nueva-cita" class="btn-cab toca" aria-label="Nueva cita" onClick=${() => nueva({ pro })}><${Icono} n="mas1" t=${16} g=${2.4} />Cita</button><${BotonAyuda} /></div>
    ${FraseAgenda}
    ${Dias}
    ${Cifras}
    ${pros.length > 1 && html`<div class="chips desliza" data-guia="pros">${[{ id: '', n: 'Todos' }].concat(pros).map(p => html`<button type="button" key=${p.id} class=${'chip chico toca' + (pro === p.id ? ' on' : '')} onClick=${() => setPro(p.id)}>${p.id && html`<i class="punto-grupo" style=${{ background: colorPro(S, p.id) }}></i>`}${p.id ? p.n.split(' ')[0] : 'Todos'}</button>`)}</div>`}
    ${Resumen}
    ${vistas.length ? html`<${ListaDia} lista=${vistas} conPro=${!pro} hoy=${dia === inicioDia(Date.now())} />` : Vacio}`;

  // Computadora (como la maqueta): cuadrícula por horas a la izquierda; por confirmar y reservas a la derecha.
  const cols = pro ? pros.filter(p => p.id === pro) : pros.length ? pros.slice(0, 5) : [{ id: '', n: 'Citas' }];
  if (!S.citas.length) return html`<div class="pila" style="gap:14px;max-width:560px;margin:24px auto 0">${Vacio}</div>`;
  return html`<div class="pila" style="gap:14px">
    ${FraseAgenda}
    <div class="fila" style="gap:12px"><div style="min-width:0;flex:1">${Dias}</div>
      ${pros.length > 1 && html`<div class="chips" data-guia="pros" style="flex-wrap:nowrap">${[{ id: '', n: 'Todos' }].concat(pros).map(p => html`<button type="button" key=${p.id} class=${'chip chico toca' + (pro === p.id ? ' on' : '')} onClick=${() => setPro(p.id)}>${p.id ? p.n.split(' ')[0] : 'Todos'}</button>`)}</div>`}
      <button type="button" class="btn2 chico toca" style="flex:none;white-space:nowrap;background:var(--surface);box-shadow:var(--sombra-tarj)" onClick=${() => nueva({ pro, bloq: true })}><${Icono} n="candado" t=${14} />Bloquear hora</button>
      <button type="button" class="btn2 chico acento toca" style="flex:none;white-space:nowrap" data-guia="nueva-cita" onClick=${() => nueva({ pro })}>+ Cita</button></div>
    ${Resumen}
    <div class="agenda-pc">
      <${Cuadricula} dia=${dia} cols=${cols} lista=${delDia} hoy=${esHoy} />
      <div class="pila" style="gap:14px">${PorConfirmar}${Reservas}</div>
    </div>
  </div>`;
}

// Hoy: las próximas citas del día.
export function CitasHoy({ max = 4 }) {
  const { S, ir, abrir } = useApp();
  const hoy = citasDelDia(S, inicioDia(Date.now())).filter(c => !c.bloq), prox = hoy.filter(citaActiva);
  return html`<section class="tarjeta entra" data-tour="citas-hoy" style="padding-bottom:8px">
    <div class="tarjeta-tit">Citas de hoy<span class="fila" style="gap:8px"><span class="sub">${prox.length} por atender</span><button type="button" class="btn2 chico acento toca" onClick=${() => abrir('nuevaCita', {})}>+ Cita</button></span></div>
    ${prox.length ? html`<div class="pila" style="gap:8px">${prox.slice(0, max).map((c, i) => html`<${CitaFila} key=${c.id} c=${c} i=${i} />`)}</div>` : html`<p class="vacio" style="padding:10px 0">${hoy.length ? 'Ya atendiste todas las citas de hoy.' : 'No hay citas hoy.'}</p>`}
    <button type="button" class="ver-mas toca" onClick=${() => ir('agenda')}>Ver la agenda →</button>
  </section>`;
}

// ---------- hoja: nueva cita o bloquear horario ----------
export function NuevaCita({ d, cerrar }) {
  const { S, D, P, abrir } = useApp();
  const c0 = d.cid ? S.citas.find(x => x.id === d.cid) : null;
  const pros = profesionales(S), todos = listaProductos(), srvs = todos.filter(p => p.q == null).length ? todos.filter(p => p.q == null) : todos;
  const dia0 = c0 ? inicioDia(c0.t) : d.dia || inicioDia(Date.now());
  const [modo, setModo] = useState(c0 && c0.bloq ? 'bloq' : d.bloq ? 'bloq' : 'cita');
  const [f, setF] = useState(c0 && !c0.bloq ? { nom: c0.nom, tel: c0.tel || '', cli: c0.cli || '', srv: c0.srv.slice(), pro: c0.pro || '', dia: dia0, min: Math.round((c0.t - dia0) / 60000), nota: c0.nota || '' }
    : { nom: '', tel: '', cli: '', srv: [], pro: d.pro || (pros.length === 1 ? pros[0].id : (pros[0] || {}).id || ''), dia: dia0, min: null, nota: '' });
  const pon = o => setF(x => Object.assign({}, x, o));
  const [durManual, setDurManual] = useState(() => c0 && !c0.bloq && c0.dur ? c0.dur : null);
  const [durTxt, setDurTxt] = useState(() => c0 && !c0.bloq && c0.dur ? String(c0.dur) : '');
  const [editDur, setEditDur] = useState(false);
  const [otraDurC, setOtraDurC] = useState(false);

  // Estado para “Bloquear hora”.
  const hIniBase = horarioDe(S, d.pro || '');
  const proxMedia = () => { const n = new Date(); return Math.min(hIniBase.fin - 60, Math.max(hIniBase.ini, Math.ceil((n.getHours() * 60 + n.getMinutes()) / 30) * 30)); };
  const ini0 = c0 && c0.bloq ? Math.round((c0.t - dia0) / 60000) : (dia0 === inicioDia(Date.now()) ? proxMedia() : Math.max(hIniBase.ini, 14 * 60));
  const fin0 = c0 && c0.bloq ? ini0 + (c0.dur || 60) : Math.min(hIniBase.fin, ini0 + 120);
  const [bloq, setBloq] = useState({ dia: dia0, pro: c0 && c0.bloq ? (c0.pro || '') : (d.pro || ''), ini: ini0, fin: Math.max(ini0 + 30, fin0), nota: c0 && c0.bloq ? (c0.nota || '') : '' });
  const ponB = o => setBloq(x => Object.assign({}, x, o));
  const hB = horarioDe(S, bloq.pro || '');
  const tramo = (a, b) => { const x = Math.max(0, Math.min(23 * 60, a)), y = Math.max(x + 30, Math.min(24 * 60 - 15, b)); ponB({ ini: x, fin: y }); };
  const tramos = [
    { n: '1 hora', fn: () => { const a = bloq.ini; tramo(a, a + 60); } },
    { n: '2 horas', fn: () => { const a = bloq.ini; tramo(a, a + 120); } },
    { n: 'Toda la mañana', fn: () => tramo(hB.ini, Math.min(hB.fin, 12 * 60)) },
    { n: 'Toda la tarde', fn: () => tramo(Math.max(hB.ini, 12 * 60), hB.fin) },
    { n: 'Resto del día', fn: () => tramo(bloq.dia === inicioDia(Date.now()) ? proxMedia() : hB.ini, hB.fin) }
  ];
  const durB = Math.max(0, bloq.fin - bloq.ini);
  const guardarBloq = c => {
    if (durB < 15) { avisar('La hora de fin debe ser mayor a la de inicio'); return; }
    const t = bloq.dia + bloq.ini * 60000;
    guardarCita(Object.assign(c0 ? { id: c0.id } : {}, { t, dur: durB, srv: [], pro: bloq.pro, cli: '', nom: 'Horario ocupado', tel: '', nota: bloq.nota.trim(), bloq: 1, estado: 'pendiente' }));
    c(() => avisar((c0 ? 'Horario actualizado: ' : 'Horario bloqueado: ') + nombreDia(bloq.dia).toLowerCase() + ' · ' + aHora(bloq.ini) + '–' + aHora(bloq.fin)));
  };

  const elegidos = f.srv.map(id => srvs.find(p => p.id === id)).filter(Boolean);
  const durAuto = Math.max(30, elegidos.reduce((a, p) => a + (p.dur || 30), 0));
  const dur = durManual != null && durManual >= 15 ? durManual : durAuto;
  const total = elegidos.reduce((a, p) => a + p.p, 0);
  // Clientes que se parecen a lo escrito.
  const sug = f.nom.trim().length >= 2 && !f.cli ? S.clientes.filter(x => !x.borrado && normal(x.n).includes(normal(f.nom.trim()))).slice(0, 4) : [];
  // Horas: cada 30 minutos de 8:00 a 20:00. Ocupadas: otra cita o bloqueo que se cruza.
  const ocupada = m => {
    const t = f.dia + m * 60000, fin = t + dur * 60000;
    return S.citas.some(x => x.id !== (c0 && c0.id) && citaActiva(x) && (!f.pro || !x.pro || x.pro === f.pro) && x.t < fin && x.t + (x.dur || 30) * 60000 > t);
  };
  // Horas que se ofrecen: las del horario de esa persona (o del negocio), sin almuerzo, días libres ni vacaciones.
  const ahora = Date.now(), horas = horasDelDia(S, f.pro, f.dia, dur);
  const porQueNo = horas.length ? '' : fueraDeHorario(S, f.pro, f.dia + 12 * 3600000, 30);
  const textoHora = m => { const x = new Date(f.dia + m * 60000); return hora(x.getTime()); };
  const mensaje = t => 'Hola ' + f.nom.trim().split(' ')[0] + ', tu cita en ' + S.negocio.nombre + ' quedó para el ' + fechaLarga(t) + ' a las ' + hora(t) + ' (' + elegidos.map(p => p.n).join(' + ') + '). ¡Te esperamos!';
  const guardar = (c, avisarWA) => {
    if (!f.nom.trim()) { avisar('Escribe el nombre del cliente'); return; }
    if (!elegidos.length) { avisar('Elige al menos un servicio'); return; }
    if (f.min == null) { avisar('Elige la hora'); return; }
    if (ocupada(f.min)) { avisar('A esa hora ya hay una cita'); return; }
    const t = f.dia + f.min * 60000;
    guardarCita(Object.assign(c0 ? { id: c0.id } : {}, { t, dur, srv: f.srv, pro: f.pro, cli: f.cli, nom: f.nom.trim(), tel: f.tel.trim(), nota: f.nota.trim() }, c0 ? {} : { estado: 'pendiente' }));
    if (avisarWA && f.tel.trim()) window.open(enlaceWA(f.tel.trim(), mensaje(t), P.id), '_blank', 'noopener');
    c(() => avisar((c0 ? 'Cita movida: ' : 'Cita guardada: ') + f.nom.trim().split(' ')[0] + ' · ' + nombreDia(f.dia).toLowerCase() + ' ' + textoHora(f.min)));
  };
  const seg = !c0 && html`<div class="segmento ancho" role="tablist" aria-label="Tipo de registro">
    <button type="button" role="tab" aria-selected=${modo === 'cita' ? 'true' : 'false'} class=${modo === 'cita' ? 'on' : ''} onClick=${() => setModo('cita')}>Cita de cliente</button>
    <button type="button" role="tab" aria-selected=${modo === 'bloq' ? 'true' : 'false'} class=${modo === 'bloq' ? 'on' : ''} onClick=${() => setModo('bloq')}>Bloquear hora</button>
  </div>`;

  if (modo === 'bloq') return html`<${Hoja} titulo=${c0 ? 'Cambiar horario bloqueado' : 'Bloquear horario'} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`
      ${seg}
      <div class="campo"><span>¿Qué día?</span>
        <div class="chips desliza dias-agenda">${Array.from({ length: 14 }, (_, i) => diaMas(i)).map(t => html`
          <button type="button" key=${t} class=${'dia-chip toca' + (t === bloq.dia ? ' on' : '')} onClick=${() => ponB({ dia: t })}><small>${nombreDia(t)}</small><b class="num">${new Date(t).getDate()}</b></button>`)}</div>
      </div>
      ${pros.length > 1 && html`<div class="campo"><span>¿A quién bloqueas?</span>
        <div class="pros-cita">
          <button type="button" class=${'pro-cita toca' + (!bloq.pro ? ' on' : '')} onClick=${() => ponB({ pro: '' })}><span class="logo redondo" style="background:var(--primary);color:#fff"><${Icono} n="personas" t=${18} /></span><span>Todos</span></button>
          ${pros.map(p => html`<button type="button" key=${p.id} class=${'pro-cita toca' + (bloq.pro === p.id ? ' on' : '')} onClick=${() => ponB({ pro: p.id })}>
            <span class="logo redondo" style=${{ background: colorPro(S, p.id), color: '#fff' }}>${iniciales(p.n)}</span><span>${p.n.split(' ')[0]}</span></button>`)}
        </div></div>`}
      <div class="campo"><span>Tramo rápido</span>
        <div class="chips">${tramos.map(tr => html`<button type="button" key=${tr.n} class="chip chico toca" onClick=${tr.fn}>${tr.n}</button>`)}</div>
      </div>
      <div class="rejilla-2" style="gap:10px">
        <${CampoHora} etiqueta="Desde" titulo="¿Desde qué hora?" valor=${bloq.ini} onCambio=${v => ponB({ ini: v, fin: bloq.fin <= v ? Math.min(23 * 60 + 45, v + 60) : bloq.fin })} />
        <${CampoHora} etiqueta="Hasta" titulo="¿Hasta qué hora?" valor=${bloq.fin} onCambio=${v => ponB({ fin: v })} />
      </div>
      <label class="campo"><span>Motivo (opcional, solo lo ves tú)</span><input type="text" value=${bloq.nota} placeholder="Ej.: diligencia, médico, reunión…" autocomplete="off" onInput=${e => ponB({ nota: e.target.value })} /></label>`,
    pie: html`<div class="resumen-cita"><${Icono} n="candado" t=${15} />
        <span class="crece corta">${nombreDia(bloq.dia)} ${new Date(bloq.dia).getDate()} · ${hora(bloq.dia + bloq.ini * 60000)} a ${hora(bloq.dia + bloq.fin * 60000)}${durB >= 15 ? ' (' + (durB >= 60 ? Math.floor(durB / 60) + ' h' + (durB % 60 ? ' ' + (durB % 60) + ' min' : '') : durB + ' min') + ')' : ''} · No ofrece citas</span></div>
      <button type="button" class=${'btn toca' + (durB >= 15 ? '' : ' apagado')} onClick=${() => guardarBloq(c)}>${c0 ? 'Guardar cambios' : 'Bloquear horario'}</button>`
  })} />`;

  return html`<${Hoja} titulo=${c0 ? 'Cambiar la cita' : 'Nueva cita'} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`
      ${seg}
      <div class="paso-cita"><span class="paso-n">1</span><b>¿Para quién?</b></div>
      <label class="campo"><span class="sr">Nombre del cliente</span><input type="text" value=${f.nom} placeholder="Nombre del cliente" autocomplete="off" onInput=${e => pon({ nom: e.target.value, cli: '' })} /></label>
      ${sug.length > 0 && html`<div class="chips entra">${sug.map(x => html`<button type="button" key=${x.id} class="chip chico toca" onClick=${() => pon({ nom: x.n, tel: x.tel || f.tel, cli: x.id })}><${Icono} n="personas" t=${13} />${x.n}</button>`)}</div>`}
      <label class="campo"><span class="sr">Teléfono</span><input type="tel" inputmode="tel" value=${f.tel} placeholder="Teléfono (para avisarle por WhatsApp)" autocomplete="off" onInput=${e => pon({ tel: e.target.value })} /></label>

      <div class="paso-cita"><span class="paso-n">2</span><b>¿Qué se va a hacer?</b>${elegidos.length > 0 && html`<button type="button" class="chip chico toca" onClick=${() => setEditDur(!editDur)}>${dur} min · ${D.m(total)}${durManual != null ? ' · manual' : ' · cambiar'}</button>`}</div>
      ${(editDur || durManual != null) && html`<div class="campo entra"><span>Duración de la cita${durManual == null ? ' (automática)' : ' (manual)'}</span>
        <div class="chips">
          ${[15, 30, 45, 60, 90, 120].map(m => html`<button type="button" key=${m} class=${'chip chico toca' + (!otraDurC && dur === m && durManual != null ? ' on' : '')} onClick=${() => { setOtraDurC(false); setDurManual(m); setDurTxt(String(m)); pon({ min: null }); }}>${m >= 60 ? (m === 60 ? '1 hora' : m === 90 ? '1 h 30' : '2 horas') : m + ' min'}</button>`)}
          <button type="button" class=${'chip chico toca' + (otraDurC ? ' on' : '')} onClick=${() => { setOtraDurC(!otraDurC); if (!otraDurC) setDurTxt(durManual != null ? String(durManual) : String(dur)); }}>Otra</button>
          ${durManual != null && html`<button type="button" class="chip chico toca" onClick=${() => { setOtraDurC(false); setDurManual(null); setDurTxt(''); pon({ min: null }); }}>Automática (${durAuto} min)</button>`}
        </div>
        ${otraDurC && html`<label class="campo entra"><span>Minutos</span><input class="num" type="text" inputmode="numeric" value=${durTxt} placeholder="Ej.: 75" autocomplete="off" onInput=${e => { const s = String(e.target.value).replace(/\D/g, ''); setDurTxt(s); const v = Number(s) || 0; setDurManual(v >= 15 ? v : null); pon({ min: null }); }} /></label>`}
      </div>`}
      ${!srvs.length && html`<div class="tarjeta pila" style="box-shadow:none;background:var(--amber-soft);gap:8px"><b style="font-size:14px">Primero agrega tus servicios</b><span class="sub">Así la cita sabe cuánto dura y cuánto cobrar.</span><button type="button" class="btn2 chico lleno toca" style="align-self:center" onClick=${() => c(() => abrir('sugerencias'))}>Agregar lo típico</button></div>`}
      ${srvs.length > 0 && html`<div class="servicios-cita">${srvs.map(p => { const on = f.srv.includes(p.id); return html`
        <button type="button" key=${p.id} class=${'srv-cita toca' + (on ? ' on' : '')} aria-pressed=${on ? 'true' : 'false'} onClick=${() => pon({ srv: on ? f.srv.filter(x => x !== p.id) : f.srv.concat([p.id]) })}>
          <span class="marca-check">${on && html`<${Icono} n="check" t=${12} g=${3.2} c="#fff" />`}</span>
          <b>${p.n}</b><span class="sub num">${p.dur ? p.dur + ' min · ' : ''}${D.m(p.p)}</span>
        </button>`; })}</div>`}

      ${pros.length > 1 && html`<div class="paso-cita"><span class="paso-n">3</span><b>¿Con quién?</b></div>
        <div class="pros-cita">${pros.map(p => html`<button type="button" key=${p.id} class=${'pro-cita toca' + (f.pro === p.id ? ' on' : '')} onClick=${() => pon({ pro: p.id, min: null })}>
          <span class="logo redondo" style=${{ background: colorPro(S, p.id), color: '#fff' }}>${iniciales(p.n)}</span><span>${p.n.split(' ')[0]}</span></button>`)}</div>`}

      <div class="paso-cita"><span class="paso-n">${pros.length > 1 ? 4 : 3}</span><b>¿Cuándo?</b></div>
      <div class="chips desliza dias-agenda">${Array.from({ length: 14 }, (_, i) => diaMas(i)).map(t => html`
        <button type="button" key=${t} class=${'dia-chip toca' + (t === f.dia ? ' on' : '')} onClick=${() => pon({ dia: t, min: null })}><small>${nombreDia(t)}</small><b class="num">${new Date(t).getDate()}</b></button>`)}</div>
      ${['Mañana', 'Tarde', 'Noche'].map(bq => { const hs = horas.filter(m => bloqueDe(f.dia + m * 60000) === bq && f.dia + m * 60000 >= ahora - 15 * 60000); if (!hs.length) return null; const libres = hs.filter(m => !ocupada(m)).length; return html`
        <div class="pila" style="gap:6px" key=${bq}><span class="sub" style="font-weight:600">${bq} <span class="faint">· ${libres} ${libres === 1 ? 'libre' : 'libres'}</span></span>
          <div class="horas-grid">${hs.map(m => { const oc = ocupada(m); return html`<button type="button" key=${m} class=${'chip chico toca' + (f.min === m ? ' on' : '') + (oc ? ' ocupada' : '')} disabled=${oc} onClick=${() => pon({ min: m })}>${partes(f.dia + m * 60000)[0]}</button>`; })}</div></div>`; })}
      ${porQueNo ? html`<p class="vacio">${(pros.find(p => p.id === f.pro) || { n: 'El negocio' }).n.split(' ')[0]}: ${porQueNo.toLowerCase()}. Elige otro día${pros.length > 1 ? ' u otra persona' : ''}.</p>`
        : horas.every(m => f.dia + m * 60000 < ahora - 15 * 60000) && html`<p class="vacio">Ya no quedan horas ${f.dia === inicioDia(ahora) ? 'hoy' : 'este día'}. Elige otro día.</p>`}
      <label class="campo"><span>Nota (opcional)</span><input type="text" value=${f.nota} placeholder="Ej.: degradado bajo, trae foto" autocomplete="off" onInput=${e => pon({ nota: e.target.value })} /></label>`,
    pie: html`${(elegidos.length > 0 || f.min != null) && html`<div class="resumen-cita"><${Icono} n="calendario" t=${16} />
        <span class="crece corta">${[elegidos.map(p => p.n).join(' + '), f.min != null ? nombreDia(f.dia) + ' ' + new Date(f.dia).getDate() + ', ' + textoHora(f.min) : 'elige la hora'].filter(Boolean).join(' · ')}</span><b class="num">${D.m(total)}</b></div>`}
      <button type="button" class=${'btn toca' + (f.nom.trim() && elegidos.length && f.min != null ? '' : ' apagado')} onClick=${() => guardar(c, false)}>${c0 ? 'Guardar cambios' : 'Guardar cita'}</button>
      ${f.tel.trim() && html`<button type="button" class="btn2 toca verde" style="min-height:50px;border-radius:25px" onClick=${() => guardar(c, true)}>Guardar y avisar por WhatsApp</button>`}`
  })} />`;
}

// ---------- hoja: una cita ----------
export function Cita({ d, cerrar }) {
  const { S, D, P, abrir, puede } = useApp();
  const c = S.citas.find(x => x.id === d.cid);
  if (!c) return null;
  if (c.bloq) {
    const fin = c.t + (c.dur || 60) * 60000;
    const liberar = cc => {
      const u = conDeshacer(() => borrarBloqueo(c.id), 'Horario liberado');
      cc(() => avisarDeshacer('Horario liberado', u));
    };
    return html`<${Hoja} titulo="Horario bloqueado" onCerrar=${cerrar} contenido=${cc => ({
      cuerpo: html`
        <div class="fila" style="gap:12px"><span class="ic" style="background:var(--fill);color:var(--ink);width:46px;height:46px;border-radius:15px"><${Icono} n="candado" t=${20} /></span>
          <span class="crece" style="display:flex;flex-direction:column;gap:2px"><b style="font-size:16px">${fechaLarga(c.t).replace(/^./, x => x.toUpperCase())}</b><span class="sub">${hora(c.t)} – ${hora(fin)} · ${c.dur} min · ${c.pro ? 'solo ' + nombrePro(S, c.pro) : 'todo el negocio'}</span></span>
          <span class="pildora">Ocupado</span></div>
        ${c.nota && html`<span class="sub fila" style="gap:8px"><${Icono} n="texto" t=${15} />${c.nota}</span>`}
        <span class="sub">Nadie puede reservar ni agendar citas en este tramo.</span>
        <div class="chips"><button type="button" class="btn2 chico toca" onClick=${() => cc(() => abrir('nuevaCita', { cid: c.id }))}>Cambiar día u hora</button></div>`,
      pie: html`<button type="button" class="btn2 rojo toca" style="min-height:50px;border-radius:25px" onClick=${() => liberar(cc)}>Liberar horario</button>`
    })} />`;
  }
  const ss = serviciosDe(c), total = ss.reduce((a, s) => a + s.p, 0), activa = citaActiva(c);
  const cobrar = cc => {
    if (!puede('vender')) { avisar('Tu perfil no puede cobrar'); return; }
    const items = ss.map(p => Object.assign({ pid: p.id, n: p.n, q: 1, p: p.p, c: p.c || 0 }, p.imp != null ? { imp: p.imp } : {}));
    const tt = totales(items, S.negocio, P);
    cc(() => abrir('cobrar', { items, tt, cli: c.cli, pro: c.pro, titulo: 'Cobrar a ' + (c.nom || 'cliente').split(' ')[0], onListo: venta => estadoCita(c.id, 'atendida', { venta: venta.id }) }));
  };
  const recordar = () => {
    const txt = 'Hola ' + (c.nom || '').split(' ')[0] + ', te recordamos tu cita en ' + S.negocio.nombre + ' el ' + fechaLarga(c.t) + ' a las ' + hora(c.t) + ' (' + ss.map(s => s.n).join(' + ') + '). Si no puedes venir, avísanos. ¡Te esperamos!';
    window.open(enlaceWA(c.tel, txt, P.id), '_blank', 'noopener');
  };
  const venta = c.venta && S.ventas.find(v => v.id === c.venta);
  return html`<${Hoja} titulo=${c.nom || 'Cita'} onCerrar=${cerrar} contenido=${cc => ({
    cuerpo: html`
      <div class="fila" style="gap:12px"><span class="ic" style=${{ background: colorPro(S, c.pro), color: '#fff', width: '46px', height: '46px', borderRadius: '15px' }}><${Icono} n="calendario" t=${20} /></span>
        <span class="crece" style="display:flex;flex-direction:column;gap:2px"><b style="font-size:16px">${fechaLarga(c.t).replace(/^./, x => x.toUpperCase())}</b><span class="sub">${hora(c.t)} · ${c.dur} min${c.pro ? ' · con ' + nombrePro(S, c.pro) : ''}</span></span>
        <span class=${'pildora ' + TONO_ESTADO[c.estado]}>${ESTADOS_CITA[c.estado]}</span></div>
      <div class="tarjeta" style="box-shadow:none;background:var(--fill2);padding:6px 14px"><div class="lista">${ss.map(s => html`<div class="item"><span class="crece">${s.n}</span><b class="num">${D.m(s.p)}</b></div>`)}
        <div class="item"><b class="crece">Total</b><b class="num" style="font-size:17px">${D.m(total)}</b></div></div></div>
      ${(c.tel || c.nota) && html`<div class="pila" style="gap:6px">${c.tel && html`<span class="sub fila" style="gap:8px"><${Icono} n="movil" t=${15} />${c.tel}</span>`}${c.nota && html`<span class="sub fila" style="gap:8px"><${Icono} n="texto" t=${15} />${c.nota}</span>`}</div>`}
      ${activa && html`<div class="chips">
        ${c.estado === 'pendiente' && html`<button type="button" class="btn2 chico toca" onClick=${() => { estadoCita(c.id, 'llego'); avisar((c.nom || 'Cliente').split(' ')[0] + ' llegó'); }}><${Icono} n="check" t=${14} g=${2.6} />Llegó</button>`}
        ${c.tel && html`<button type="button" class="btn2 chico verde toca" onClick=${recordar}>Recordar por WhatsApp</button>`}
        <button type="button" class="btn2 chico toca" onClick=${() => cc(() => abrir('nuevaCita', { cid: c.id }))}>Cambiar día u hora</button>
        <button type="button" class="btn2 chico toca" onClick=${() => cc(() => { estadoCita(c.id, 'falto'); avisar('Anotado: no vino'); })}>No vino</button>
        <button type="button" class="btn2 chico rojo toca" onClick=${() => cc(() => { estadoCita(c.id, 'cancelada'); avisar('Cita cancelada'); })}>Cancelar cita</button>
      </div>`}`,
    pie: activa ? html`<button type="button" class="btn toca" onClick=${() => cobrar(cc)}>Cobrar ${D.m(total)}</button>`
      : venta ? html`<button type="button" class="btn2 toca" style="min-height:50px;border-radius:25px" onClick=${() => cc(() => abrir('recibo', { venta }))}>Ver el recibo #${venta.n}</button>` : null
  })} />`;
}
