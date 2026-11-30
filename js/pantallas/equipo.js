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
import { Icono, Chips, iniciales, TONOS, avisar, hace } from '../ui.js';

export function Equipo() {
  const { S, D, E, T, tel, abrir, yo, puede } = useApp();
  const N = useNube();
  // Si una función está apagada (fiado, órdenes, inventario), su permiso sale apagado con el aviso de dónde encenderla.
  const DEP = { fiado: 'fiado', ordenes: 'ordenes', reponer: 'inventario' }, visible = pm => pm.k !== 'tasas' || D.dual;
  const NOM_FUN = { fiado: 'Fiado y cuentas por cobrar', ordenes: 'Órdenes', inventario: 'Inventario' };
  const falta = pm => DEP[pm.k] && !T.mod(DEP[pm.k]) ? 'Primero enciende “' + NOM_FUN[DEP[pm.k]] + '” en Ajustes → Funciones' : pm.k === 'confirmar' && !S.negocio.pedirRef ? 'Se usa con “Pedir referencia” encendido (Ajustes → Formas de pago)' : '';
  const roles = S.roles;
  const editables = roles.filter(r => !r.fijo);
  const [rolSel, setRolSel] = useState(editables[0] ? editables[0].id : '');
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
  const FraseEquipo = html`<${Frase}>${activos.length <= 1 ? 'Por ahora trabajas sin equipo. Agrega a quien te ayuda y elige qué puede hacer.'
    : html`Son <b>${activos.length} personas</b>.${lider && puede('ganancias') ? html` Hoy va vendiendo más <b>${lider.n.split(' ')[0]}</b>: <b class="v num">${D.m(r.porPersona[lider.id])}</b>.` : ''}${sinPin.length ? html` <b class="a">${sinPin.length === 1 ? sinPin[0].n.split(' ')[0] + ' no tiene PIN' : sinPin.length + ' no tienen PIN'}</b>: pónselo para saber quién hizo cada venta.` : ''}`}</${Frase}>`;
  const Personas = html`<section class="tarjeta entra" data-guia="personas" style="padding-bottom:6px">
    ${!tel && html`<div class="tarjeta-tit">${(n => n + ' de ' + limitePerfiles(S.negocio, N.plan) + ' perfiles')(perfilesActivos(S))}<button type="button" class="btn2 chico lleno toca" data-guia="nuevo-perfil" onClick=${() => abrir('perfil', {})}>+ Perfil</button></div>`}
    <div class="lista">${S.perfiles.map((p, i) => p.borrado ? null : (() => { const rr = rolDe(S, p), puedo = p.id === yo.id || puedeEditarRol(yo, p.rol); return html`
      <button type="button" key=${p.id} class="item toca entra" style=${{ '--i': i, color: 'var(--ink)', opacity: p.inactivo ? 0.5 : 1, cursor: puedo ? 'pointer' : 'default' }} onClick=${() => puedo ? abrir('perfil', { pid: p.id }) : avisar('Solo el dueño puede cambiar este perfil')}>
        <span class=${'logo redondo ' + TONOS[i % 5]} style="width:40px;height:40px;font-size:14px">${iniciales(p.n)}</span>
        <span class="crece" style="display:flex;flex-direction:column;gap:2px"><b style="font-size:14px;font-weight:600">${p.n}${p.id === yo.id ? ' (tú)' : ''}</b>
          <span class="sub faint">${p.inactivo ? 'Desactivado' : (E ? (p.sucs && p.sucs.length ? p.sucs.join(', ') : 'Todos los locales') + ' · ' : '') + ventasDe(p.id) + ' ventas hoy' + (p.pin ? '' : ' · sin PIN')}</span></span>
        <span class=${'pildora ' + (p.rol === 'dueno' ? 't-vio' : p.rol === 'admin' ? 't-ver' : 't-azu')}>${rr ? rr.n : 'Sin rol'}</span>
        ${puedo && html`<${Icono} n="sig" t=${15} c="var(--faint)" />`}
      </button>`; })())}</div>
    <span class="sub faint" style="display:block;padding:6px 2px 8px">Toca a alguien para cambiar su rol o PIN.</span>
  </section>`;

  const Ventas = puede('ganancias') && porPersona.length ? html`<section class="tarjeta entra" style="--i:2"><div class="tarjeta-tit">Ventas por persona<span class="sub">hoy</span></div><${Reparto} segs=${porPersona} f=${D.m} titulo="Vendido hoy" /></section>` : null;

  const Matriz = html`<section class="tarjeta entra" data-tour="equipo" style="--i:1">
    <div class="tarjeta-tit">Qué puede hacer cada rol<button type="button" class="btn2 chico acento toca" onClick=${() => abrir('rol')}>+ Rol</button></div>
    <span class="sub" style="display:block;margin:-4px 0 10px">Toca para dar o quitar un permiso. El dueño siempre puede todo.</span>
    <div style="overflow-x:auto"><table class="matriz">
      <thead><tr><th>Permiso</th>${roles.map(rl => html`<th>${rl.n}${puedeBorrar(rl) ? html`<br /><button type="button" class="enlace-tasa toca" style="font-size:11px;color:var(--out-text)" onClick=${() => abrir('rolBorrar', { rid: rl.id })}>Borrar</button>` : null}</th>`)}</tr></thead>
      <tbody>${PERMISOS.filter(visible).map(pm => html`<tr key=${pm.k}><td><span class="fila" style="gap:8px"><span class="simb-c" style="--c:var(--c1)"><${Icono} n=${pm.i} t=${14} /></span><span>${pm.n}${falta(pm) ? html`<span class="sub faint" style="display:block;font-size:11px">${falta(pm)}</span>` : null}</span></span></td>
        ${roles.map(rl => { const on = rl.fijo || (pm.k === 'confirmar' && rl.p.confirmar === undefined ? !!rl.p.ajustes : !!rl.p[pm.k]), bloq = rl.fijo || !puedeEditarRol(yo, rl.id) || !puedeEditarPermiso(yo, pm.k); return html`<td><button type="button" class=${'permiso-btn toca ' + (on ? 'on' : 'off')} role="switch" aria-checked=${on ? 'true' : 'false'} aria-label=${pm.n + ' · ' + rl.n} title=${bloq ? (rl.fijo ? 'El dueño siempre puede todo' : 'Solo el dueño puede cambiar esto') : ''} style=${{ opacity: bloq ? 0.55 : 1 }} onClick=${() => tocar(rl, pm.k, on)}><${Icono} n=${on ? 'check' : 'menos1'} t=${15} g=${2.8} /></button></td>`; })}
      </tr>`)}</tbody>
    </table></div>
  </section>`;

  const rolActual = roles.find(x => x.id === rolSel) || editables[0];
  const PorRol = rolActual ? html`<section class="tarjeta entra" data-guia="roles" style="--i:1">
    <div class="tarjeta-tit">Qué puede hacer cada rol<button type="button" class="btn2 chico acento toca" onClick=${() => abrir('rol')}>+ Rol</button></div>
    <${Chips} opciones=${editables.map(x => ({ v: x.id, n: x.n }))} valor=${rolActual.id} onCambio=${setRolSel} desliza chico />
    <div class="lista" style="margin-top:8px">${PERMISOS.filter(visible).map(pm => { const on = pm.k === 'confirmar' && rolActual.p.confirmar === undefined ? !!rolActual.p.ajustes : !!rolActual.p[pm.k], bloq = !puedeEditarRol(yo, rolActual.id) || !puedeEditarPermiso(yo, pm.k), apagada = DEP[pm.k] && !T.mod(DEP[pm.k]), nota = falta(pm); return html`
      <button type="button" key=${rolActual.id + pm.k} class="item toca" role="switch" aria-checked=${on ? 'true' : 'false'} style=${{ color: 'var(--ink)', opacity: bloq || apagada ? 0.6 : 1 }} onClick=${() => tocar(rolActual, pm.k, on)}>
        <span class="simb-c" style=${{ '--c': on ? 'var(--in)' : 'var(--faint)', width: '32px', height: '32px' }}><${Icono} n=${pm.i} t=${16} /></span>
        <span class="crece" style="font-size:14px">${pm.n}${pm.principal ? html`<span class="sub faint" style="display:block;font-size:11px">Solo cuentas principales</span>` : null}${nota ? html`<span class="sub faint" style="display:block;font-size:11px">${nota}</span>` : null}</span>
        <span class=${'inter' + (on ? ' on' : '')}></span>
      </button>`; })}</div>
    <span class="sub faint" style="display:block;margin-top:8px">El dueño siempre puede todo. Un administrador no puede cambiar a otros administradores.</span>
    ${puedeBorrar(rolActual) && html`<button type="button" class="btn2 chico rojo toca" style="display:flex;margin:10px auto 0" onClick=${() => abrir('rolBorrar', { rid: rolActual.id })}>Borrar el rol ${rolActual.n}</button>`}
  </section>` : null;

  if (tel) return html`<div class="fila entra cab-tel"><${Volver} /><h1 class="titulo crece">Equipo</h1><button type="button" class="btn-cab toca" data-guia="nuevo-perfil" onClick=${() => abrir('perfil', {})}><${Icono} n="mas1" t=${16} g=${2.4} />Perfil</button><${BotonAyuda} /></div>${FraseEquipo}<span class="sub" style="margin:0 4px -4px">${(n => n + ' de ' + limitePerfiles(S.negocio, N.plan) + ' perfiles de tu plan')(perfilesActivos(S))}</span>${Personas}${Ventas}${PorRol}`;
  return html`${FraseEquipo}<div class="dos-uno" style="align-items:start">${Matriz}<div class="pila">${Personas}${Ventas}</div></div>`;
}
