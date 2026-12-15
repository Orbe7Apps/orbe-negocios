// Equipo y permisos: perfiles dentro del negocio y lo que cada rol puede hacer.
// Solo lo ven las cuentas principales (permiso “equipo”). El dueño siempre puede todo.
import { html, useState } from '../lib/preact-htm.js';
import { useApp } from '../ctx.js';
import { BotonAyuda, Volver } from '../ayuda.js';
import { Frase } from '../guias.js';
import { cambiarPermiso, resumen, inicioDia } from '../datos.js';
import { useNube, limitePerfiles, perfilesActivos } from '../nube.js';
import { PERMISOS, rolDe, puedeEditarRol, puedeEditarPermiso } from '../permisos.js';
import { Reparto, color } from '../graficos.js';
import { Icono, Chips, iniciales, TONOS, avisar, hace, explica } from '../ui.js';

export function Equipo() {
  const { S, D, E, T, tel, abrir, yo, puede } = useApp();
  const N = useNube();
  // Si una función está apagada (fiado, órdenes, inventario), su permiso sale apagado con el aviso de dónde encenderla.
  const DEP = { fiado: 'fiado', ordenes: 'ordenes', reponer: 'inventario', mesas: 'mesas' }, visible = pm => pm.k !== 'tasas' || D.dual;
  const NOM_FUN = { fiado: 'Fiado y cuentas por cobrar', ordenes: 'Órdenes', inventario: 'Inventario', mesas: 'Mesas y comandas' };
  const falta = pm => DEP[pm.k] && !T.mod(DEP[pm.k]) ? 'Primero enciende “' + NOM_FUN[DEP[pm.k]] + '” en Ajustes → Funciones' : pm.k === 'confirmar' && !S.negocio.pedirRef ? 'Se usa con “Pedir referencia” encendido (Ajustes → Formas de pago)' : '';
  const roles = S.roles;
  const editables = roles.filter(r => !r.fijo);
  const [rolSel, setRolSel] = useState(editables.length ? editables[editables.length - 1].id : '');
  const hoy0 = inicioDia(Date.now()), r = resumen(hoy0, hoy0 + 86400000, '');
  const ventasDe = pid => S.ventas.filter(v => v.por === pid && v.t >= hoy0 && !v.anulada && !v.dev).length;
  const porPersona = S.perfiles.filter(p => r.porPersona[p.id]).map((p, i) => ({ n: p.n, v: r.porPersona[p.id], c: color(S.perfiles.indexOf(p)), i: 'personas' }));
  const tocar = (rol, k, on) => {
    if (DEP[k] && !T.mod(DEP[k])) { avisar(falta(PERMISOS.find(p => p.k === k))); return; }
    if (rol.fijo) { avisar('El dueño siempre puede todo'); return; }
    if (!puedeEditarRol(yo, rol.id) || !puedeEditarPermiso(yo, k)) { avisar('Solo el dueño puede cambiar esto'); return; }
    const pm = PERMISOS.find(p => p.k === k);
    const hacer = () => { cambiarPermiso(rol.id, k, !on); avisar((on ? 'Quitado: ' : 'Permitido: ') + pm.n.toLowerCase() + ' · ' + rol.n); };
    // Dar un permiso delicado se confirma (quitarlo no). Todo queda en el registro de cambios.
    if (!on && pm.delicado) { const quienes = S.perfiles.filter(p => !p.borrado && p.rol === rol.id).map(p => p.n.split(' ')[0]);
      abrir('confirmar', { titulo: '¿Dar “' + pm.n.toLowerCase() + '” a ' + rol.n + '?', texto: 'Quien tenga el rol ' + rol.n + (quienes.length ? ' (' + quienes.join(', ') + ')' : '') + ' ' + pm.delicado + '. Queda anotado en el registro de cambios.', boton: 'Sí, dar el permiso', si: hacer }); return; }
    hacer();
  };
  const puedeBorrar = rl => rl && !rl.fijo && rl.id !== 'dueno' && puedeEditarRol(yo, rl.id) && puede('equipo');

  // La frase: cuántos son, quién va vendiendo más hoy y si alguien no tiene PIN.
  const activos = S.perfiles.filter(p => !p.borrado && !p.inactivo), sinPin = activos.filter(p => !p.pin && p.rol !== 'dueno');
  const lider = S.perfiles.filter(p => r.porPersona[p.id]).sort((a, b) => r.porPersona[b.id] - r.porPersona[a.id])[0];
  const FraseEquipo = html`<${Frase} accion=${sinPin.length && puede('equipo') ? { t: 'Ponerle el PIN', fn: () => abrir('perfil', { pid: sinPin[0].id }) } : activos.length <= 1 && puede('equipo') ? { t: 'Agregar a alguien', fn: () => abrir('perfil', {}) } : null}>${activos.length <= 1 ? 'Por ahora trabajas sin equipo. Agrega a quien te ayuda y elige qué puede hacer.'
    : html`Son <b>${activos.length} personas</b>.${lider && puede('ganancias') ? html` Hoy va vendiendo más <b>${lider.n.split(' ')[0]}</b>: <b class="v num">${D.m(r.porPersona[lider.id])}</b>.` : ''}${sinPin.length ? html` <b class="a">${sinPin.length === 1 ? sinPin[0].n.split(' ')[0] + ' no tiene PIN' : sinPin.length + ' no tienen PIN'}</b>: pónselo para saber quién hizo cada venta.` : ''}`}</${Frase}>`;
  const Personas = html`<section class="tarjeta entra" data-guia="personas" style="padding-bottom:6px">
    <div class="lista">${S.perfiles.map((p, i) => p.borrado ? null : (() => { const rr = rolDe(S, p), puedo = p.id === yo.id || puedeEditarRol(yo, p.rol); return html`
      <button type="button" key=${p.id} class="item toca entra" style=${{ '--i': i, color: 'var(--ink)', opacity: p.inactivo ? 0.5 : 1, cursor: puedo ? 'pointer' : 'default' }} onClick=${() => puedo ? abrir('perfil', { pid: p.id }) : avisar('Solo el dueño puede cambiar este perfil')}>
        <span class="logo redondo t-gris" style="width:40px;height:40px;font-size:14px">${iniciales(p.n)}</span>
        <span class="crece" style="display:flex;flex-direction:column;gap:2px"><b style="font-size:14px;font-weight:600">${p.n}${p.id === yo.id ? ' (tú)' : ''}</b>
          <span class="sub faint">${p.inactivo ? 'Desactivado' : (E ? (p.sucs && p.sucs.length ? p.sucs.join(', ') : 'Todos los locales') + ' · ' : '') + (v => v + (v === 1 ? ' venta hoy' : ' ventas hoy'))(ventasDe(p.id)) + (p.pin ? '' : ' · sin PIN')}</span></span>
        <span class=${'pildora ' + (p.rol === 'dueno' ? 't-vio' : p.rol === 'admin' ? 't-ver' : 't-azu')}>${rr ? rr.n : 'Sin rol'}</span>
        ${puedo && html`<${Icono} n="sig" t=${15} c="var(--faint)" />`}
      </button>`; })())}</div>
  </section>`;

  const Ventas = puede('ganancias') && porPersona.length ? html`<section class="tarjeta entra" style="--i:2"><div class="tarjeta-tit">Ventas por persona<span class="sub">hoy</span></div><${Reparto} segs=${porPersona} f=${D.m} titulo="Vendido hoy" /></section>` : null;

  const rolActual = roles.find(x => x.id === rolSel) || editables[editables.length - 1];
  const PorRol = rolActual ? html`<div class="pila" data-guia="roles" style="gap:10px">
    <div class="fila entra" style="padding:4px 4px 0"><b class="crece" style="font-size:17px">Qué puede hacer cada rol</b><button type="button" class="btn2 chico suave-acc toca" onClick=${() => abrir('rol')}><${Icono} n="mas1" t=${14} g=${2.4} />Rol</button></div>
    <${Chips} opciones=${editables.slice().reverse().map(x => ({ v: x.id, n: x.n }))} valor=${rolActual.id} onCambio=${setRolSel} desliza chico />
    <section class="tarjeta entra" style="--i:1"><div class="lista">${PERMISOS.filter(visible).map(pm => { const on = pm.k === 'confirmar' && rolActual.p.confirmar === undefined ? !!rolActual.p.ajustes : !!rolActual.p[pm.k], bloq = !puedeEditarRol(yo, rolActual.id) || !puedeEditarPermiso(yo, pm.k), apagada = DEP[pm.k] && !T.mod(DEP[pm.k]), nota = falta(pm); return html`
      <button type="button" key=${rolActual.id + pm.k} class="item toca" role="switch" aria-checked=${on ? 'true' : 'false'} style=${{ color: 'var(--ink)', opacity: bloq || apagada ? 0.6 : 1 }} onClick=${() => tocar(rolActual, pm.k, on)}>
        <span class="crece" style="font-size:14px">${pm.n}${pm.principal ? html`<span class="sub faint" style="display:block;font-size:11px">Solo cuentas principales</span>` : null}${nota ? html`<span class="sub faint" style="display:block;font-size:11px">${nota}</span>` : null}</span>
        <span class=${'inter' + (on ? ' on' : '')}></span>
      </button>`; })}</div>
    ${explica(S) && html`<span class="sub faint" style="display:block;margin-top:8px">El dueño siempre puede todo. Un administrador no puede cambiar a otros administradores.</span>`}
    ${puedeBorrar(rolActual) && html`<button type="button" class="btn2 chico rojo toca" style="display:flex;margin:10px auto 0" onClick=${() => abrir('rolBorrar', { rid: rolActual.id })}>Borrar el rol ${rolActual.n}</button>`}
  </section></div>` : null;

  if (tel) return html`<div class="fila entra cab-tel"><${Volver} /><h1 class="titulo crece">Equipo</h1><button type="button" class="btn-cab toca" data-guia="nuevo-perfil" onClick=${() => abrir('perfil', {})}><${Icono} n="mas1" t=${16} g=${2.4} />Perfil</button><${BotonAyuda} /></div>${FraseEquipo}<span class="sub" style="margin:0 4px -4px">${(n => n + ' de ' + limitePerfiles(S.negocio, N.plan) + ' perfiles de tu plan')(perfilesActivos(S))}</span>${Personas}${Ventas}${PorRol}`;
  // Computadora (maqueta): los perfiles arriba y, debajo, los permisos de un rol a la vez con interruptores.
  return html`<div class="pila" style="max-width:760px"><div class="fila" style="padding:0 4px"><span class="sub crece">${(n => n + ' de ' + limitePerfiles(S.negocio, N.plan) + ' perfiles de tu plan')(perfilesActivos(S))}</span><button type="button" class="btn2 chico acento toca" data-guia="nuevo-perfil" onClick=${() => abrir('perfil', {})}>+ Perfil</button></div>${Personas}${PorRol}${Ventas}</div>`;
}
