// Reservas de mesa (con Mesas y comandas). Cada reserva vive en S.reservasMesa:
// { id, nom, tel, cli, t, pers, mesa, nota, est: 'pend' | 'llego' | 'novino' | 'cancelada', cu, suc, por, usado }.
// El anticipo es un abono marcado con “res”: cuenta en lo generado el día que se cobra (como los de órdenes).
// Al llegar, la mesa se abre con la reserva; al cobrar la mesa, lo adelantado se paga con “Anticipo” y se marca como usado.
import { html, useState } from '../lib/preact-htm.js';
import { useApp } from '../ctx.js';
import { leer, cambiar, nuevoId, abonar, pagosDeAbono, inicioDia } from '../datos.js';
import { Hoja, Icono, Chips, avisar, hora } from '../ui.js';
import { CampoFecha } from '../elegir.js';
import { usePagos, useMonto } from './pagos.js';
import { enlaceWA } from '../ordenpdf.js';
import { confMesas, mesasDe, abrirCuenta, marcarCuenta, abrirMesa } from './mesas.js';

const MIN = 60000;
export const ANTES = 60 * MIN, TARDE = 30 * MIN;
const nota = (s, que) => ({ registro: (s.registro || []).concat([{ t: Date.now(), por: s.ajustes.perfil || '', que }]).slice(-500) });
export const reservasDe = S => S.reservasMesa || [];
export const reservaDe = id => reservasDe(leer()).find(r => r.id === id) || null;
export const anticipoRes = rid => (leer().abonos || []).filter(a => a.res === rid).reduce((a, x) => a + x.v, 0);
// Lo que queda del anticipo para descontar en la cuenta.
export const disponibleRes = rid => { const r = reservaDe(rid); return r ? Math.max(0, Math.round((anticipoRes(rid) - (r.usado || 0)) * 100) / 100) : 0; };
// La mesa ya se ve como reservada desde 1 hora antes; a los 30 min de la hora, si no llegó, queda libre.
export const reservaEnMesa = (S, m, ahora = Date.now()) => reservasDe(S).find(r => r.est === 'pend' && r.mesa === m && r.t - ANTES <= ahora && ahora < r.t + TARDE) || null;
export const pendientesHoy = (S, ahora = Date.now()) => { const h = inicioDia(ahora), m = h + 86400000; return reservasDe(S).filter(r => r.est === 'pend' && r.t >= h && r.t < m); };
const ponRes = (id, o, que) => cambiar(s => Object.assign({ reservasMesa: (s.reservasMesa || []).map(r => r.id === id ? Object.assign({}, r, o) : r) }, que ? nota(s, que) : {}));
const quienRes = r => r.nom.split(' ')[0];
const diaTxt = t => { const h = inicioDia(Date.now()), d = inicioDia(t); return d === h ? 'hoy' : d === h + 86400000 ? 'mañana' : new Date(t).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }); };

export function guardarReserva(r) {
  const S = leer();
  if (r.id) { ponRes(r.id, r); return r.id; }
  const nueva = Object.assign({ id: 'r' + nuevoId(), est: 'pend', creado: Date.now(), por: S.ajustes.perfil || '', suc: S.negocio.sucursales[0], usado: 0 }, r);
  cambiar(s => Object.assign({ reservasMesa: (s.reservasMesa || []).concat([nueva]) }, nota(s, 'Reserva de ' + nueva.nom + ' para ' + diaTxt(nueva.t) + ' ' + hora(nueva.t))));
  return nueva.id;
}
export function anticipoReserva(rid, pagos) {
  const r = reservaDe(rid); if (!r) return;
  abonar(r.cli || '', pagos, 'Anticipo de reserva · ' + r.nom, { res: rid });
}
// Llegó: se abre la mesa con la reserva (nombre, personas y el anticipo que se descuenta al cobrar).
export function llegoReserva(rid, mesa) {
  const r = reservaDe(rid); if (!r) return null;
  const id = abrirCuenta({ mesa: mesa || r.mesa });
  marcarCuenta(id, { res: rid, pers: r.pers || 0, nomRes: r.nom });
  ponRes(rid, { est: 'llego', cu: id, mesa: String(mesa || r.mesa), llego: Date.now() }, 'Llegó la reserva de ' + r.nom);
  return id;
}
// No vino o canceló: el anticipo se queda (ya contó el día que se cobró) o se devuelve (sale de la caja hoy).
export function cerrarReserva(rid, est, como) {
  const r = reservaDe(rid); if (!r) return;
  const ant = disponibleRes(rid);
  if (ant > 0 && como === 'devolver') {
    const por = {}; (leer().abonos || []).filter(a => a.res === rid).forEach(a => pagosDeAbono(a).forEach(p => { por[p.m] = (por[p.m] || 0) + p.v; }));
    const pagos = Object.keys(por).filter(m => por[m] > 0.0001).map(m => ({ m, v: -por[m] }));
    if (pagos.length) abonar(r.cli || '', pagos, 'Devolución del anticipo · ' + r.nom, { res: rid });
  }
  ponRes(rid, { est, cerrada: Date.now(), ant: ant > 0 ? como : '' }, (est === 'novino' ? 'No vino ' : 'Canceló ') + r.nom + (ant > 0 ? como === 'devolver' ? ' · devolvió el anticipo' : ' · el anticipo se queda' : ''));
}
// Después de cobrar la mesa: lo que se pagó con “Anticipo” queda como usado.
export function usarAnticipo(rid, venta) {
  if (!rid || !venta) return;
  const v = (venta.pagos || []).filter(p => p.m === 'Anticipo').reduce((a, p) => a + p.v, 0);
  if (v > 0) { const r = reservaDe(rid); if (r) ponRes(rid, { usado: Math.round(((r.usado || 0) + v) * 100) / 100 }); }
}
const mensajeRes = (S, r, ant) => 'Hola ' + quienRes(r) + ', tu reserva en ' + S.negocio.nombre + ' es para ' + diaTxt(r.t) + ' a las ' + hora(r.t) + (r.pers ? ', ' + r.pers + (r.pers === 1 ? ' persona' : ' personas') : '') + '.' + (ant > 0 ? ' Ya tienes un anticipo de ' + ant + '.' : '') + ' ¡Te esperamos!';

// ---------- pantalla Reservas (dentro de Mesas) ----------
export function ReservasMesa({ volver }) {
  const { S, D, tel, abrir } = useApp();
  const [dia, setDia] = useState('hoy');
  const [otro, setOtro] = useState(0);
  const h = inicioDia(Date.now()), d0 = dia === 'hoy' ? h : dia === 'man' ? h + 86400000 : (otro || h + 2 * 86400000);
  const lista = reservasDe(S).filter(r => r.t >= d0 && r.t < d0 + 86400000 && r.est !== 'cancelada').sort((a, b) => a.t - b.t);
  const ahora = Date.now();
  const estado = r => r.est === 'llego' ? ['Llegó', 'verde'] : r.est === 'novino' ? ['No vino', 'gris'] : ahora >= r.t + TARDE ? ['No ha llegado', 'ambar'] : null;
  const Fila = (r, i) => { const ant = anticipoRes(r.id), e = estado(r), [hh, ap] = hora(r.t).split(' ');
    return html`<button type="button" key=${r.id} class="tarjeta fila toca entra res-f" style=${{ '--i': i }} onClick=${() => abrir('reservaMesa', { rid: r.id })}>
      <span class="res-hora num"><b>${hh}</b><small>${ap || ''}</small></span>
      <span class="crece" style="display:flex;flex-direction:column;min-width:0;text-align:left"><b class="corta" style="font-size:14px">${r.nom}</b><span class="sub corta">${[r.pers ? r.pers + (r.pers === 1 ? ' persona' : ' personas') : '', r.mesa ? 'Mesa ' + r.mesa : 'mesa sin elegir', r.nota].filter(Boolean).join(' · ')}</span></span>
      ${e ? html`<span class=${'pildora ' + e[1]}>${e[0]}</span>` : ant > 0 ? html`<span class="pildora verde num">Anticipo ${D.m(ant)}</span>` : html`<span class="pildora gris">Sin anticipo</span>`}
    </button>`; };
  const Cab = html`<div class="fila entra cab-tel"><button type="button" class="volver-tel toca" aria-label="Volver a las mesas" onClick=${volver}><${Icono} n="atras" t=${20} /></button><h1 class="titulo crece">Reservas</h1><button type="button" class="btn-cab toca" data-guia="nueva-reserva" onClick=${() => abrir('nuevaReserva', { dia: d0 })}><${Icono} n="mas1" t=${16} g=${2.4} />Nueva</button></div>`;
  const Cuerpo = html`
    <div class="chips centro-chips"><${Chips} opciones=${[{ v: 'hoy', n: 'Hoy' }, { v: 'man', n: 'Mañana' }, { v: 'otro', n: dia === 'otro' && otro ? new Date(otro).toLocaleDateString('es', { weekday: 'short', day: 'numeric' }) : 'Otro día' }]} valor=${dia} onCambio=${setDia} /></div>
    ${dia === 'otro' && html`<${CampoFecha} valor=${otro} onCambio=${setOtro} titulo="¿Qué día?" desde=${h} etiqueta="Día" />`}
    ${lista.length ? html`<div class="pila" style="gap:8px">${lista.map(Fila)}</div>` : html`<p class="vacio entra">No hay reservas ${dia === 'hoy' ? 'para hoy' : dia === 'man' ? 'para mañana' : 'ese día'}.</p>`}
    ${lista.some(r => r.est === 'pend') && html`<span class="sub" style="text-align:center">Toca una reserva para: Llegó · Recordar · Cambiar · No vino</span>`}`;
  if (tel) return html`${Cab}${Cuerpo}`;
  return html`<div class="pila" style="gap:14px;max-width:620px;margin:0 auto;width:100%">${Cab}${Cuerpo}</div>`;
}

// ---------- hojas ----------
// Nueva reserva (o cambiar una): cliente, día y hora, personas, mesa libre a esa hora y nota.
export function NuevaReserva({ d, cerrar }) {
  const { S, abrir, puede } = useApp();
  const r0 = d.rid ? reservaDe(d.rid) : null;
  const base = () => { const x = new Date(d.dia || Date.now()); x.setHours(20, 0, 0, 0); return x.getTime(); };
  const [f, setF] = useState(r0 ? { nom: r0.nom, tel: r0.tel || '', t: r0.t, pers: r0.pers || 2, mesa: r0.mesa || '', nota: r0.nota || '', cli: r0.cli || '' } : { nom: '', tel: '', t: base(), pers: 2, mesa: '', nota: '', cli: '' });
  const pon = o => setF(x => Object.assign({}, x, o));
  const conf = confMesas(S), todas = [].concat(...conf.zonas.map(mesasDe));
  // Libre a esa hora: ninguna otra reserva pendiente de la misma mesa a menos de 2 horas.
  const ocupada = m => reservasDe(S).some(r => r.id !== (r0 && r0.id) && r.est === 'pend' && r.mesa === m && Math.abs(r.t - f.t) < 2 * 60 * MIN);
  const libres = todas.filter(m => !ocupada(m));
  const sug = f.nom.trim().length >= 2 && !f.cli ? S.clientes.filter(x => !x.borrado && x.n.toLowerCase().includes(f.nom.trim().toLowerCase())).slice(0, 4) : [];
  const guardar = (c, cobrar) => {
    if (!f.nom.trim()) { avisar('Escribe el nombre de quien reserva'); return; }
    const rid = guardarReserva(Object.assign(r0 ? { id: r0.id } : {}, { nom: f.nom.trim(), tel: f.tel.trim(), t: f.t, pers: f.pers, mesa: f.mesa, nota: f.nota.trim(), cli: f.cli }));
    c(() => { if (cobrar) abrir('anticipoReserva', { rid }); else avisar((r0 ? 'Reserva cambiada: ' : 'Reserva guardada: ') + f.nom.trim().split(' ')[0] + ' · ' + diaTxt(f.t) + ' ' + hora(f.t)); });
  };
  return html`<${Hoja} titulo=${r0 ? 'Cambiar reserva' : 'Nueva reserva'} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`
      <label class="campo"><span>Nombre</span><input type="text" autocomplete="off" value=${f.nom} maxlength="40" placeholder="Ej.: Familia Pérez" onInput=${e => pon({ nom: e.target.value, cli: '' })} /></label>
      ${sug.length > 0 && html`<div class="chips centro-chips">${sug.map(x => html`<button type="button" key=${x.id} class="chip toca" onClick=${() => pon({ nom: x.n, tel: x.tel || f.tel, cli: x.id })}>${x.n}</button>`)}</div>`}
      <label class="campo"><span>Teléfono (opcional)</span><input type="tel" inputmode="tel" autocomplete="off" value=${f.tel} maxlength="20" placeholder="Para recordarle por WhatsApp" onInput=${e => pon({ tel: e.target.value })} /></label>
      <${CampoFecha} valor=${f.t} onCambio=${t => pon({ t })} conHora etiqueta="Día y hora" titulo="¿Para cuándo?" desde=${inicioDia(Date.now())} horaBase=${20 * 60} guia="reserva-dia" />
      <div class="campo"><span>Personas</span><div class="fila" style="justify-content:center;gap:18px"><button type="button" class="icono-btn toca" aria-label="Menos" onClick=${() => pon({ pers: Math.max(1, f.pers - 1) })}><${Icono} n="menos1" t=${16} g=${2.6} /></button><b class="num" style="font-size:24px;min-width:40px;text-align:center">${f.pers}</b><button type="button" class="icono-btn toca" aria-label="Más" onClick=${() => pon({ pers: Math.min(99, f.pers + 1) })}><${Icono} n="mas1" t=${16} g=${2.6} /></button></div></div>
      <div class="campo"><span>Mesa</span><div class="chips centro-chips"><${Chips} opciones=${[{ v: '', n: 'Después' }].concat(libres.map(m => ({ v: m, n: m })))} valor=${f.mesa} onCambio=${mesa => pon({ mesa })} chico /></div></div>
      <label class="campo"><span>Nota (opcional)</span><input type="text" autocomplete="off" value=${f.nota} maxlength="60" placeholder="Ej.: cumpleaños, traen torta" onInput=${e => pon({ nota: e.target.value })} /></label>`,
    pie: html`<div class="fila" style="gap:8px"><button type="button" class=${'btn2 toca crece' + (f.nom.trim() ? '' : ' apagado')} style="min-height:50px;border-radius:25px" onClick=${() => guardar(c, false)}>Guardar</button>
      ${puede('vender') && !(r0 && anticipoRes(r0.id) > 0) && html`<button type="button" class=${'btn toca crece' + (f.nom.trim() ? '' : ' apagado')} onClick=${() => guardar(c, true)}>Cobrar anticipo</button>`}</div>`
  })} />`;
}

// Cobrar el anticipo: la forma de pago de siempre (con Bs y referencia según la forma).
export function AnticipoReserva({ d, cerrar }) {
  const { S, D, tel, abrir } = useApp();
  const r = reservaDe(d.rid);
  const sug = [10, 15, 20].map(x => D.precio(x));
  const mo = useMonto('', 'p', S.negocio.pays[0]);
  const fp = usePagos(m => mo.total(m), S.negocio.pays, undefined, undefined, mo);
  const v = fp.total;
  if (!r) return null;
  const listo = c => {
    if (!(v > 0)) { avisar('Escribe cuánto deja de anticipo'); return; }
    if (!fp.ok) { avisar('Falta repartir ' + D.m(fp.falta)); return; }
    anticipoReserva(r.id, fp.pagos());
    c(() => avisar('Anticipo de ' + D.m(v) + ' · reserva de ' + quienRes(r)));
  };
  return html`<${Hoja} titulo=${'Anticipo · ' + r.nom} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<span class="sub" style="text-align:center">Reserva ${diaTxt(r.t)} ${hora(r.t)}${r.mesa ? ' · Mesa ' + r.mesa : ''}</span>
      ${mo.campo(fp.m, { titulo: '¿Cuánto deja?' })}
      ${!mo.txt && html`<div class="chips centro-chips">${sug.map(x => html`<button type="button" key=${x} class="chip toca num" onClick=${() => mo.poner(x, fp.m)}>${D.m(x)}</button>`)}</div>`}
      ${fp.vista({ titulo: '¿Cómo pagó?', desliza: tel })}`,
    pie: html`<button type="button" class=${'btn toca' + (v > 0 && fp.ok ? '' : ' apagado')} onClick=${() => listo(c)}>Cobrar anticipo de ${D.m(v)}</button>`
  })} />`;
}

// Una reserva: Llegó, Recordar, Cambiar, Anticipo, No vino o Canceló.
export function ReservaMesa({ d, cerrar }) {
  const { S, D, P, abrir, puede, ir } = useApp();
  const r = reservasDe(S).find(x => x.id === d.rid);
  const [paso, setPaso] = useState(d.paso || '');
  const [como, setComo] = useState('queda');
  if (!r) return null;
  const ant = disponibleRes(r.id), conf = confMesas(S), cuentas = S.cuentas || [];
  const libres = [].concat(...conf.zonas.map(mesasDe)).filter(m => !cuentas.some(x => x.mesa === m));
  const mesaOcupada = r.mesa && cuentas.some(x => x.mesa === r.mesa);
  const llego = (c, m) => c(() => { const id = llegoReserva(r.id, m); ir('mesas'); abrirMesa(id); avisar('Mesa ' + (m || r.mesa) + ' · ' + r.nom); });
  if (paso === 'mesa') return html`<${Hoja} titulo="¿En qué mesa se sienta?" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: libres.length ? html`<div class="sala chica">${libres.map(m => html`<button type="button" key=${m} class="mesa-f toca" onClick=${() => llego(c, m)}><b>${m}</b><small>Libre</small></button>`)}</div>` : html`<p class="vacio">No hay mesas libres ahora.</p>`
  })} />`;
  const cancela = paso === 'cancela';
  if (paso === 'novino' || cancela) return html`<${Hoja} titulo=${cancela ? r.nom + ' canceló' : r.nom + ' no vino'} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`${ant > 0 ? html`<div style="display:flex;flex-direction:column;align-items:center;gap:2px"><span class="sub">Tiene un anticipo de</span><b class="num" style="font-size:32px;letter-spacing:-0.02em">${D.m(ant)}</b></div>
        <div class="campo"><span>El anticipo</span><${Chips} opciones=${[{ v: 'queda', n: 'Se queda' }, { v: 'devolver', n: 'Se le devuelve' }]} valor=${como} onCambio=${setComo} />
        <span class="sub faint">${como === 'queda' ? 'Ya contó el día que se cobró.' : 'Sale hoy de la caja, por las mismas formas en que lo pagó.'}</span></div>` : html`<span class="sub" style="text-align:center">La reserva queda guardada como “${cancela ? 'Canceló' : 'No vino'}”.</span>`}`,
    pie: html`<button type="button" class="btn toca" onClick=${() => { if (ant > 0 && como === 'devolver' && !puede('vender')) { avisar('Tu perfil no puede devolver dinero'); return; } cerrarReserva(r.id, cancela ? 'cancelada' : 'novino', como); c(() => avisar(cancela ? 'Reserva cancelada' : 'Listo: no vino')); }}>Listo</button>
      ${puede('mesas') && html`<button type="button" class="btn2 toca" style="min-height:50px;border-radius:25px" onClick=${() => c(() => abrir('nuevaReserva', { rid: r.id }))}>Pasarla a otro día</button>`}`
  })} />`;
  const pend = r.est === 'pend';
  return html`<${Hoja} titulo=${r.nom} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<div class="pila" style="gap:4px;align-items:center;text-align:center">
        <b style="font-size:18px">${diaTxt(r.t).replace(/^./, x => x.toUpperCase())} · ${hora(r.t)}</b>
        <span class="sub">${[r.pers ? r.pers + (r.pers === 1 ? ' persona' : ' personas') : '', r.mesa ? 'Mesa ' + r.mesa : 'Mesa sin elegir', r.tel].filter(Boolean).join(' · ')}</span>
        ${r.nota && html`<span class="sub" style="color:var(--amber-text)">${r.nota}</span>`}
        ${anticipoRes(r.id) > 0 ? html`<span class="pildora verde num" style="margin-top:6px">Anticipo ${D.m(anticipoRes(r.id))}${r.usado > 0 ? ' · usado ' + D.m(r.usado) : ''}</span>` : html`<span class="pildora gris" style="margin-top:6px">Sin anticipo</span>`}
        ${!pend && html`<span class="sub" style="margin-top:4px">${r.est === 'llego' ? 'Llegó' : r.est === 'novino' ? 'No vino' : 'Canceló'}${r.ant === 'devolver' ? ' · anticipo devuelto' : r.ant === 'queda' ? ' · el anticipo se quedó' : ''}</span>`}
      </div>
      ${pend && mesaOcupada && html`<span class="sub" style="text-align:center;color:var(--amber-text)">La mesa ${r.mesa} está ocupada: al llegar eliges otra.</span>`}
      ${pend && html`<div class="chips centro-chips">
        ${r.tel && html`<a class="chip toca" style="text-decoration:none;color:var(--ink)" href=${enlaceWA(r.tel, mensajeRes(S, r, anticipoRes(r.id) > 0 ? D.m(anticipoRes(r.id)) : 0), P.id)} target="_blank" rel="noopener">Recordar por WhatsApp</a>`}
        <button type="button" class="chip toca" onClick=${() => c(() => abrir('nuevaReserva', { rid: r.id }))}>Cambiar</button>
        ${puede('vender') && html`<button type="button" class="chip toca" onClick=${() => c(() => abrir('anticipoReserva', { rid: r.id }))}>${anticipoRes(r.id) > 0 ? 'Sumar anticipo' : 'Cobrar anticipo'}</button>`}
        <button type="button" class="chip toca" onClick=${() => setPaso('novino')}>No vino</button>
        <button type="button" class="chip toca" onClick=${() => setPaso('cancela')}>Canceló</button>
      </div>`}
      ${r.est === 'llego' && r.cu && cuentas.some(x => x.id === r.cu) && html`<button type="button" class="btn2 toca" style="min-height:50px;border-radius:25px" onClick=${() => c(() => { ir('mesas'); abrirMesa(r.cu); })}>Ver la mesa</button>`}`,
    pie: pend ? html`<button type="button" class="btn toca" data-guia="llego" onClick=${() => (r.mesa && !mesaOcupada ? llego(c, r.mesa) : setPaso('mesa'))}>Llegó${r.mesa && !mesaOcupada ? ' · abrir mesa ' + r.mesa : ''}</button>
      ${d.desdeMesa && html`<button type="button" class="btn2 toca" style="min-height:50px;border-radius:25px" onClick=${() => c(() => { const id = abrirCuenta({ mesa: r.mesa }); abrirMesa(id); })}>Sentar a otra persona</button>`}` : null
  })} />`;
}
