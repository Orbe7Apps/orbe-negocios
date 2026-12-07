// Más (teléfono): un menú por temas (dinero, tu negocio, ventas y cobro, la app). En la computadora es la pantalla de Ajustes.
import { AjusteMeta, resumenMeta } from '../meta.js';
import { html, useState, useEffect } from '../lib/preact-htm.js';
import { useApp } from '../ctx.js';
import { cambiarAjustes, cambiarNegocio, exportar, resumen, gastosEntre, salir, porPagar, cierreDeHoy, cajaAbierta } from '../datos.js';
import { Icono, Interruptor, Chips, avisar, iniciales, TONOS, hace, Bandera, explica } from '../ui.js';
import { nombreTasa } from '../paises.js';
import { inicioMes } from './gastos.js';
import { descargar, ventasCSV } from './reportes.js';
import { COND_ORDEN } from '../ordenpdf.js';
import { Funciones } from './funciones.js';
import { BotonAyuda } from '../ayuda.js';
import { tutorialesPara, hechos } from '../tutoriales.js';
import { Frase } from '../guias.js';
import { normal } from '../buscar.js';
import { CuentaTema, Suscripcion, pedirCerrarSesion } from './cuenta.js';
import { AjustesRecordatorios } from '../recordatorios.js';
import { horarioDe, textoHorario, EditorHorario } from '../horario.js';
import { LinkReservas } from './reservas.js';
import { AjustesMesas, confMesas, mesasDe } from './mesas.js';
import { useNube, estadoPlan } from '../nube.js';
import { MODULOS } from '../rubros.js';
import { ajustesImpresora, hayBluetooth, conectarBluetooth, olvidarBluetooth, conectada, nombreImpresora, imprimir } from '../impresora.js';

// Impresora térmica: tamaño del papel, cómo se imprime, cajón y prueba.
function Impresora() {
  const { S, P } = useApp();
  const a = ajustesImpresora(), bt = hayBluetooth();
  const [nombre, setNombre] = useState(conectada() ? nombreImpresora() : '');
  const pon = x => cambiarNegocio({ impresora: Object.assign({}, a, x) });
  const conectar = async () => { try { setNombre(await conectarBluetooth()); avisar('Impresora conectada'); } catch (e) { avisar(e && e.message === 'sin-canal' ? 'Esa impresora no recibe datos por Bluetooth' : 'No se conectó. Enciende la impresora y vuelve a intentar'); } };
  const prueba = () => imprimir([{ t: S.negocio.nombre, c: 1, g: 1, n: 1 }, { t: 'Prueba de impresión', c: 1 }, { sep: '-' }, { a: 'Papel', b: a.ancho + ' mm' }, { a: 'Acentos', b: 'áéíóú ñ ¿¡ €' }, { a: 'Moneda', b: P.s + ' 1.234,56' }, { sep: '-' }, { t: 'Orbe Negocios', c: 1 }], { logo: S.negocio.logo }).catch(() => avisar('No se pudo imprimir'));
  return html`<div class="pila" style="gap:10px;margin-top:6px">
    <div class="campo"><span>Papel</span><${Chips} opciones=${[{ v: 58, n: '58 mm' }, { v: 80, n: '80 mm' }]} valor=${a.ancho} onCambio=${v => pon({ ancho: v })} chico /></div>
    <div class="campo"><span>Cómo imprime</span><${Chips} opciones=${[{ v: 'sistema', n: 'Del sistema (AirPrint, Wi-Fi, USB)' }, { v: 'bluetooth', n: 'Bluetooth directa' }]} valor=${a.modo} onCambio=${v => { if (v === 'bluetooth' && !bt) { avisar('Este navegador no permite Bluetooth. En iPhone usa una impresora con AirPrint.'); return; } pon({ modo: v }); }} chico /></div>
    ${a.modo === 'bluetooth' && html`<div class="fila entra" style="gap:8px"><span class="sub crece">${nombre ? 'Conectada: ' + nombre : 'Sin conectar'}</span>${nombre ? html`<button type="button" class="btn2 chico toca" onClick=${() => { olvidarBluetooth(); setNombre(''); }}>Desconectar</button>` : html`<button type="button" class="btn2 chico acento toca" onClick=${conectar}>Buscar impresora</button>`}</div>
      <${Interruptor} on=${!!a.cajon} onCambio=${v => pon({ cajon: v })} titulo="Abrir el cajón al cobrar en efectivo" sub="El cajón va conectado a la impresora." />`}
    ${!bt && html`<span class="sub faint" style="font-size:12px;line-height:1.4">En iPhone y iPad la impresión va por AirPrint (impresoras térmicas Wi-Fi compatibles). Bluetooth directa funciona en Android y computadoras con Chrome.</span>`}
    <${Interruptor} on=${!!a.auto} onCambio=${v => pon({ auto: v })} titulo="Imprimir el ticket al cobrar" sub="Sin tocar nada más." />
    <div class="chips"><button type="button" class="btn2 chico acento toca" onClick=${prueba}>Imprimir prueba</button></div>
  </div>`;
}

// Todos los ajustes como temas: en el celular, un menú por grupos donde cada tema abre su página;
// en la computadora, la lista de temas a la izquierda y el tema elegido a la derecha.
function useTemas() {
  const app = useApp();
  const { S, P, T, D, abrir, tel, puede, yo, rol, ir, ver } = app;
  const ex = explica(S); // leyendas que explican: primeros 7 días o con el interruptor de Apariencia
  const N = useNube();
  const n = S.negocio, aj = puede('ajustes');
  const todasPays = P.pays.concat(n.euro && !P.eur ? ['Efectivo €', 'Transferencia en €'] : []);
  const Dato = (a, b) => html`<div class="fila" style="justify-content:space-between;padding:10px 0;font-size:14px"><span class="muted">${a}</span><b style="font-weight:600;text-align:right">${b}</b></div>`;
  const Botones = (...bs) => html`<div class="chips" style="margin-top:10px">${bs}</div>`;
  const fmt2 = x => new Intl.NumberFormat(P.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(x);
  const mes0 = inicioMes(), rm = puede('ganancias') ? resumen(mes0, Date.now() + 1, '') : null;
  const gastosMes = gastosEntre(mes0, Date.now() + 1).reduce((a, g) => a + g.v, 0);
  const pp = porPagar(), ppTot = pp.reduce((a, g) => a + g.v, 0), cz = cierreDeHoy(), imp = ajustesImpresora();
  const nombreMes = new Date().toLocaleDateString('es', { month: 'long' });
  // Rediseño: en el celular, Más empieza con las secciones que no están en la barra de abajo (solo atajos).
  const sec = (k, i, c, nom, r) => ver && ver(k) && { k: 'ir-' + k, g: 'Operaciones', i, c, n: nom, r, ir: () => ir(k), solo: true };
  const temas = [
    sec('clientes', 'personas', 't-amb', 'Clientes', 'Quién te compra y quién te debe'),
    sec('ordenes', 'orden', 't-azu', 'Órdenes', 'Trabajos por entregar'),
    sec('cotizaciones', 'doc', 't-azu', 'Cotizaciones', 'Presupuestos para tus clientes'),
    sec('cuotas', 'calendario', 't-ver', 'Cuotas y apartados', 'Planes de pago y lo apartado'),
    sec('agenda', 'reloj', 't-ver', 'Agenda y reservas', 'Tus citas del día'),
    { k: 'perfil', g: 'Tu cuenta', i: 'personas', c: 't-vio', n: 'Tu perfil', r: [yo.n, rol ? rol.n : ''].filter((x, i, a) => x && a.indexOf(x) === i).join(' · ') + ' · ' + (yo.pin ? 'con PIN' : 'sin PIN'), cuerpo: () => html`
      <div class="fila" style="gap:12px;padding:4px 0 12px"><span class=${'logo redondo ' + TONOS[S.perfiles.indexOf(yo) % 5]} style="width:48px;height:48px;font-size:16px">${iniciales(yo.n)}</span>
        <span class="crece" style="display:flex;flex-direction:column"><b style="font-size:16px">${yo.n}</b><span class="sub">${rol ? rol.n : ''} · ${yo.pin ? 'con PIN' : 'sin PIN'}</span></span></div>
      ${Botones(html`<button type="button" class="btn2 chico toca" onClick=${() => abrir('perfil', { pid: yo.id })}><${Icono} n="lapiz" t=${14} />Editar perfil</button>`, html`<button type="button" class="btn2 chico toca" onClick=${() => abrir('pin', { pid: yo.id })}><${Icono} n="candado" t=${14} />${yo.pin ? 'Cambiar PIN' : 'Poner PIN'}</button>`, html`<button type="button" class="btn2 chico acento toca" onClick=${() => salir()}>Cambiar de perfil</button>`, N.sesion && html`<button type="button" class="btn2 chico rojo toca" onClick=${() => pedirCerrarSesion(abrir)}><${Icono} n="salir" t=${14} />Cerrar sesión</button>`)}` },
    { k: 'cuenta', g: 'Tu cuenta', i: 'wifi', c: 't-ver', n: 'Cuenta y nube', r: N.sesion && n.nubeId ? (N.aparato ? N.nombreAparato : N.usuario ? 'Usuario ' + N.usuario : 'Falta crear el usuario') + ' · ' + (N.estado === 'al día' ? 'todo guardado' : N.estado) : 'Solo en este aparato · crea tu cuenta', cuerpo: () => html`<${CuentaTema} />` },
    aj && { k: 'suscripcion', g: 'Tu cuenta', i: 'tarjeta', c: 't-vio', n: 'Mi suscripción', r: (ep => ep ? ep.txt + (ep.dias ? ' · ' + ep.dias + (ep.dias === 1 ? ' día' : ' días') : '') : 'Plan, pagos y precios')(estadoPlan(N.plan)), cuerpo: () => html`<${Suscripcion} />` },
    puede('gastos') && { k: 'gastos', g: 'Dinero', i: 'dinero', c: 't-ros', n: 'Gastos y por pagar', r: pp.length ? D.m(ppTot) + ' por pagar · ' + pp.length + (pp.length === 1 ? ' cuenta' : ' cuentas') : 'Gastado este mes: ' + D.m(gastosMes), ir: () => ir('gastos'), solo: true },
    puede('vender') && T.mod('caja') && { k: 'caja', g: 'Dinero', i: 'billete', c: 't-ver', n: 'Caja y turnos', r: cajaAbierta() ? 'Caja abierta · retiros y turnos' : 'Abrir caja, retiros y turnos', ir: () => abrir('caja'), solo: true },
    puede('cierre') && { k: 'cierre', g: 'Dinero', i: 'candado', c: 't-vio', n: 'Cierre del día', r: cz ? 'Cerrado a las ' + new Date(cz.t).toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit' }) : 'Cuenta la caja al cerrar', ir: () => abrir('cierre'), solo: true },
    (puede('ganancias') || puede('cierre') || puede('anteriores')) && { k: 'verdias', g: 'Dinero', i: 'calendario', c: 't-azu', n: 'Ver días anteriores', r: 'Ventas, gastos y cierre de cualquier día', ir: () => abrir('ventasDia', { dia: Date.now() - 86400000, elegir: true }), solo: true },
    puede('anteriores') && { k: 'anteriores', g: 'Dinero', i: 'calendario', c: 't-vio', n: 'Registrar días anteriores', r: 'Ventas, gastos y abonos con su fecha', ir: () => abrir('anteriores'), cuerpo: () => html`<p class="sub" style="margin:0 0 10px;line-height:1.5">Pasa lo que anotaste en tu cuaderno: ventas, gastos, abonos y fiados de días pasados. Quedan con la fecha y la tasa de ese día, y la caja de hoy no se mueve.</p>${Botones(html`<button type="button" class="btn2 chico acento toca" onClick=${() => abrir('anteriores')}><${Icono} n="calendario" t=${14} />Registrar días anteriores</button>`)}` },
    puede('ganancias') && { k: 'reportes', g: 'Dinero', i: 'grafico', c: 't-azu', n: 'Reportes', r: 'Ganancia real de ' + nombreMes + ': ' + D.m(rm.ganancia - gastosMes), ir: () => ir('reportes'), solo: true },
    aj && { k: 'negocio', g: 'Tu negocio', i: n.escala === 'empresa' ? 'edificio' : 'tienda', c: 't-vio', n: 'Datos y logo', r: n.nombre + ' · ' + T.n, cuerpo: () => html`
      ${Dato('Nombre', n.nombre)}${n.razon ? Dato('Razón social', n.razon) : null}${n.fiscal ? Dato(P.fiscal[0], n.fiscal) : null}${n.tel ? Dato('Teléfono', n.tel) : null}${n.dir ? Dato('Dirección', n.dir) : null}
      ${Dato('Tipo', T.n)}${Dato('Tamaño', n.escala === 'empresa' ? 'Empresa' : 'Negocio')}
      ${Botones(html`<button type="button" class="btn2 chico acento toca" onClick=${() => abrir('negocio')}><${Icono} n="lapiz" t=${14} />Cambiar datos y logo</button>`)}` },
    aj && { k: 'funciones', g: 'Tu negocio', i: 'ajustes', c: 't-ver', n: 'Funciones', r: T.n + ' · ' + MODULOS.filter(m => T.mod(m.k)).length + ' encendidas', cuerpo: () => html`<${Funciones} />` },
    puede('equipo') && tel && { k: 'equipo', g: 'Tu negocio', i: 'personas', c: 't-ver', n: 'Equipo y permisos', r: S.perfiles.filter(x => !x.inactivo && !x.borrado).length + ' personas', ir: () => ir('equipo'), solo: true },
    tel && { k: 'tutoriales', g: 'Tu negocio', i: 'gorro', c: 't-ver', n: 'Tutoriales', r: (l => l.filter(t => hechos(yo)[t.id]).length + ' de ' + l.length + ' hechos' + (ex ? ' · aprende tocando' : ''))(tutorialesPara(app)), ir: () => ir('tutoriales'), solo: true },
    aj && { k: 'locales', g: 'Tu negocio', i: 'edificio', c: 't-azu', n: n.escala === 'empresa' ? 'Sedes' : 'Local', r: n.sucursales.length === 1 ? (n.escala === 'empresa' ? '1 sede' : 'Un solo local') : n.sucursales.length + ' sedes', cuerpo: () => html`
      ${n.sucursales.length > 1 ? n.sucursales.map((x, k) => Dato('Local ' + (k + 1), x)) : html`<p class="sub" style="margin:0 0 6px;line-height:1.45">${n.escala === 'empresa' ? 'Tu empresa tiene una sola sede por ahora. Agrega las demás aquí: cada una lleva su caja, sus ventas y su inventario.' : 'Un negocio tiene un solo local. Si tienes varias sedes, pasa a Empresa.'}</p>`}
      ${Botones(html`<button type="button" class="btn2 chico acento toca" onClick=${() => abrir('locales')}>${n.sucursales.length > 1 ? 'Cambiar o agregar' : n.escala === 'empresa' ? '+ Agregar una sede' : 'Tengo varias sedes'}</button>`)}` },
    aj && { k: 'pagos', g: 'Ventas y cobro', i: 'tarjeta', c: 't-vio', n: 'Formas de pago', r: n.pays.length + (n.pays.length === 1 ? ' activa' : ' activas') + (n.pedirRef ? ' · pide referencia' : ''), cuerpo: () => html`
      <span class="sub">Toca para activar o quitar.</span>
      <div class="chips" style="margin:8px 0 12px">${todasPays.map(x => { const on = n.pays.includes(x); return html`<button type="button" class=${'chip chico toca' + (on ? ' on' : '')} aria-pressed=${on ? 'true' : 'false'} onClick=${() => { if (on && n.pays.length === 1) return; cambiarNegocio({ pays: on ? n.pays.filter(y => y !== x) : todasPays.filter(y => y === x || n.pays.includes(y)) }); }}>${x}</button>`; })}</div>
      <${Interruptor} on=${!!n.pedirRef} onCambio=${v => cambiarNegocio({ pedirRef: v })} titulo="Pedir referencia" sub="Al cobrar por transferencia o Pago Móvil, para revisarlos con el banco" />
      ${Botones(D.dual && html`<button type="button" class="btn2 chico toca" onClick=${() => abrir('tasa')}><${Icono} n="sube" t=${14} />${P.id === 'VE' ? 'Tasa de cada forma (BCV $ o €)' : 'Tasa de cada forma'}</button>`, n.pedirRef && html`<button type="button" class="btn2 chico acento toca" onClick=${() => abrir('conciliar')}>Revisar pagos con el banco</button>`)}` },
    aj && { k: 'tasas', g: 'Ventas y cobro', i: 'sube', c: 't-amb', n: D.dual ? 'Tasas y monedas' : 'País y moneda', r: D.dual ? nombreTasa(P, S.tasa) + ' ' + fmt2(D.tasa) + (n.euro ? ' · euro activo' : '') : P.n + ' · ' + P.cur, cuerpo: () => html`
      ${Dato('País', html`<span class="fila" style="gap:6px;justify-content:flex-end"><${Bandera} id=${P.id} t=${16} />${P.n}</span>`)}${Dato('Moneda', P.id === 'VE' ? 'Dólares y bolívares' : P.usd2 ? P.cur.charAt(0).toUpperCase() + P.cur.slice(1) + ' y dólares' : P.cur)}
      ${D.dual ? html`<div class="pila" style="gap:10px;margin:6px 0 4px">
          <button type="button" class="tasa-uso-t grande toca" aria-label="Ver y cambiar las tasas" onClick=${() => abrir('tasa')}><span class="crece pila" style="gap:2px;min-width:0"><span class="n">Tus precios</span><b class="num">${(P.id === 'VE' ? 'Bs ' : P.s + ' ') + fmt2(D.seg ? D.seg.v : D.tasa)}</b><span class="para">${D.seg ? D.seg.n.charAt(0).toUpperCase() + D.seg.n.slice(1) + ' · todos tus ' + (P.id === 'VE' ? 'Bs' : P.s) + ' salen con ella' : nombreTasa(P, S.tasa) + ' · ' + (S.tasa.modo === 'manual' ? 'escrita a mano' : S.tasa.fecha ? 'automática' : 'sin leer todavía')}</span></span><${Icono} n="lapiz" t=${20} c="var(--accent-text)" /></button>
          ${D.seg && html`<button type="button" class="tasa-uso-t toca" aria-label="Ver y cambiar las tasas" onClick=${() => abrir('tasa')}><span class="crece pila" style="gap:2px;min-width:0"><span class="n">${nombreTasa(P, S.tasa)} · solo como dato</span><b class="num">${(P.id === 'VE' ? 'Bs ' : P.s + ' ') + fmt2(D.tasa)}</b><span class="para">No se usa en tus precios</span></span></button>`}
        </div>
        ${Botones(html`<button type="button" class="btn2 chico acento toca" onClick=${() => abrir('tasa')}><${Icono} n="refrescar" t=${14} />Actualizar y tasa de cada forma</button>`, html`<button type="button" class="btn2 chico toca" onClick=${() => abrir('ceros')}>Quitar ceros</button>`)}
        <div style="height:10px"></div>
        <${Interruptor} on=${!!n.euro} onCambio=${v => cambiarNegocio(Object.assign({ euro: v }, v && !n.pays.includes('Efectivo €') ? { pays: n.pays.concat(['Efectivo €']) } : {}), (v ? 'Empezó' : 'Dejó') + ' a aceptar euros')} titulo="Aceptar euros" sub=${'Cobra en € con la tasa del euro' + (P.id === 'VE' ? ' del BCV' : '') + ' y ve tus reportes en €'} />
        ${P.id === 'VE' && html`<${Interruptor} on=${!!n.igtf} onCambio=${v => cambiarNegocio({ igtf: v }, (v ? 'Activó' : 'Desactivó') + ' el IGTF')} titulo="Cobrar IGTF 3 %" sub="En pagos en divisas: efectivo $, Zelle, USDT, Binance" />`}
        ${P.id !== 'VE' && html`<${Interruptor} on=${!!n.fiadoUsd} onCambio=${v => cambiarNegocio({ fiadoUsd: v }, (v ? 'Activó' : 'Desactivó') + ' el fiado en dólares')} titulo="Fiado en dólares" sub="Lo que te deben no pierde valor si sube el dólar" />`}` : null}` },
    aj && { k: 'meta', g: 'Ventas y cobro', i: 'grafico', c: 't-vio', n: 'Meta del día', r: resumenMeta(S, D), cuerpo: () => html`<${AjusteMeta} />` },
    aj && { k: 'impuesto', g: 'Ventas y cobro', i: 'porciento', c: 't-azu', n: 'Impuesto', r: n.taxOn ? P.tax[0] + ' ' + (n.taxGen != null ? n.taxGen : P.tax[1]) + ' % ' + (n.taxIncl ? 'en el precio' : 'aparte') : 'No cobras impuesto', cuerpo: () => html`
      <${Interruptor} on=${!!n.taxOn} onCambio=${v => cambiarNegocio({ taxOn: v })} titulo=${'Cobrar ' + P.tax[0] + ' ' + (n.taxGen != null ? n.taxGen : P.tax[1]) + ' %'} sub=${P.tax[1] ? 'Sale en el recibo' : 'En tu país varía según la zona: escribe la tuya'} />
      ${n.taxOn && html`<div class="segmento" style="width:100%;margin-top:8px">${[[true, 'En el precio'], [false, 'Aparte']].map(o => html`<button type="button" style="flex:1" class=${n.taxIncl === o[0] ? 'on' : ''} onClick=${() => cambiarNegocio({ taxIncl: o[0] })}>${o[1]}</button>`)}</div>
        <div class="fila" style="gap:10px;margin-top:12px"><span class="sub crece" style="line-height:1.4">Tasa general. A cada producto le puedes poner una reducida o exento.</span>
          <div class="pago-monto campo-pct"><input class="num" type="text" inputmode="decimal" aria-label="Tasa general" placeholder=${String(P.tax[1])} value=${n.taxGen != null ? String(n.taxGen).replace('.', ',') : ''} onChange=${e => { const v = parseFloat(e.target.value.replace(',', '.')); cambiarNegocio({ taxGen: isFinite(v) && v >= 0 && v < 100 ? v : undefined }); }} /><span class="sub">%</span></div></div>`}` },
    aj && { k: 'impresora', g: 'Ventas y cobro', i: 'doc', c: 't-ver', n: 'Impresora de tickets', r: imp.ancho + ' mm · ' + (imp.modo === 'bluetooth' ? 'Bluetooth' : 'del sistema') + (imp.auto ? ' · imprime al cobrar' : ''), cuerpo: () => html`<${Impresora} />` },
    (puede('vender') || puede('clientes')) && { k: 'recordatorios', g: 'Ventas y cobro', i: 'movil', c: 't-ver', n: 'Recordatorios por WhatsApp', r: 'Citas, fiado, órdenes y cotizaciones', cuerpo: () => html`<${AjustesRecordatorios} />` },
    aj && T.mod('agenda') && { k: 'reservas', g: 'Tu negocio', i: 'online', c: 't-azu', n: 'Link de reservas', r: S.negocio.reservas && S.negocio.reservas.activa ? 'Activo · ' + S.negocio.reservas.slug : 'Tus clientes agendan solos', cuerpo: () => html`<${LinkReservas} />` },
    aj && T.mod('agenda') && { k: 'horario', g: 'Tu negocio', i: 'reloj', c: 't-azu', n: 'Horario de atención', r: textoHorario(horarioDe(S, '')), cuerpo: () => html`<p class="sub" style="margin:0 0 10px;line-height:1.45">La agenda solo ofrece estas horas. Cada profesional puede tener el suyo y sus vacaciones (Equipo → su perfil).</p><${EditorHorario} h=${horarioDe(S, '')} onCambio=${h => cambiarNegocio({ horario: h })} />` },
    aj && T.mod('mesas') && { k: 'mesas', g: 'Ventas y cobro', i: 'mesa', c: 't-amb', n: 'Mesas y comandas', r: (cm => cm.zonas.reduce((x, z) => x + mesasDe(z).length, 0) + ' mesas' + (cm.imprimir ? ' · imprime en cocina' : '') + (cm.propina ? ' · propina ' + cm.pct + ' %' : ''))(confMesas(S)), cuerpo: () => html`<${AjustesMesas} />` },
    aj && T.mod('ordenes') && { k: 'ordenes', g: 'Ventas y cobro', i: 'orden', c: 't-azu', n: 'Órdenes de trabajo', r: 'Condiciones del PDF', cuerpo: () => html`
      <p class="sub" style="margin:0 0 8px;line-height:1.45">Siempre activas: las creas desde el botón Orbe o desde Órdenes.</p>
      <label class="campo"><span>Condiciones que salen en la orden impresa y en el PDF</span><textarea rows="4" value=${n.condOrden != null ? n.condOrden : COND_ORDEN} onChange=${e => cambiarNegocio({ condOrden: e.target.value.trim() })}></textarea></label>
      ${Botones(html`<button type="button" class="btn2 chico acento toca" onClick=${() => ir('ordenes')}>Ir a Órdenes</button>`)}` },
    { k: 'apariencia', g: 'La app', i: 'sol', c: 't-amb', n: 'Apariencia', r: { auto: 'Automática', claro: 'Clara', oscuro: 'Oscura' }[S.ajustes.tema || 'auto'], cuerpo: () => html`<${Chips} opciones=${[{ v: 'auto', n: 'Automático' }, { v: 'claro', n: 'Claro' }, { v: 'oscuro', n: 'Oscuro' }]} valor=${S.ajustes.tema || 'auto'} onCambio=${v => cambiarAjustes({ tema: v })} />
      <div style="margin-top:12px"><${Interruptor} on=${!S.ajustes.sinFrases} onCambio=${v => cambiarAjustes({ sinFrases: !v })} titulo="Frases de ayuda arriba" sub="La tarjeta morada que resume cada pantalla. Apágala si no la quieres ver." /></div>
      <div style="margin-top:12px"><${Interruptor} on=${ex} onCambio=${v => cambiarAjustes({ explicaciones: v })} titulo="Explicaciones bajo cada cosa" sub="Se ven tus primeros 7 días. Después quedan en el “?”." /></div>` },
    aj && { k: 'copias', g: 'La app', i: 'guardar', c: 't-ver', n: 'Copias y Excel', r: ex ? 'Una copia por día · las últimas 7' : 'Una por día', cuerpo: () => html`
      ${Dato('Dónde se guarda', 'En este aparato')}${Dato('Copias automáticas', 'Una por día · las últimas 7')}${Dato('Sin internet', 'Sigue funcionando')}
      ${Botones(html`<button type="button" class="btn2 chico acento toca" onClick=${() => abrir('copias')}><${Icono} n="deshacer" t=${15} />Restaurar copia</button>`, html`<button type="button" class="btn2 chico toca" onClick=${() => { descargar('orbe-negocios-copia-' + new Date().toISOString().slice(0, 10) + '.json', exportar(), 'application/json'); avisar('Copia descargada'); }}><${Icono} n="descarga" t=${15} />Descargar copia</button>`, html`<button type="button" class="btn2 chico toca" onClick=${() => { descargar('orbe-ventas.csv', ventasCSV(0, Date.now() + 1), 'text/csv;charset=utf-8'); avisar('Excel descargado'); }}><${Icono} n="doc" t=${15} />Ventas en Excel</button>`)}` },
    aj && { k: 'registro', g: 'La app', i: 'escudo', c: 't-vio', n: 'Registro y cierres', r: (S.registro || []).length ? 'Último: ' + hace(S.registro[S.registro.length - 1].t) : 'Quién anula, devuelve o borra', cuerpo: () => html`
      ${(S.registro || []).length ? (S.registro || []).slice(-5).reverse().map(x => Dato(x.que, hace(x.t))) : html`<p class="sub" style="margin:0 0 6px;line-height:1.45">Aquí queda anotado quién anula ventas, hace devoluciones o borra algo.</p>`}
      ${Botones(html`<button type="button" class="btn2 chico toca" onClick=${() => abrir('registro')}>Ver todo y revisar firmas</button>`, S.cierres.length > 0 && html`<button type="button" class="btn2 chico toca" onClick=${() => abrir('cierres')}>Cierres Z</button>`)}` },
    { k: 'ayuda', g: 'La app', i: 'lista', c: 't-azu', n: 'Ayuda', r: 'Tutoriales, el “?” de cada pantalla y soporte', cuerpo: () => html`<p class="sub" style="margin:0 0 6px;line-height:1.45">Para aprender algo, abre Tutoriales: cada uno se hace tocando tus pantallas. En cada pantalla, el “?” te explica esa parte y te guía paso a paso.</p>
      ${Botones(html`<button type="button" class="btn2 chico acento toca" onClick=${() => ir('tutoriales')}><${Icono} n="gorro" t=${15} />Ver los tutoriales</button>`, n.pasosListos && html`<button type="button" class="btn2 chico toca" onClick=${() => { cambiarNegocio({ pasosListos: false }); ir('hoy'); }}>Mostrar los primeros pasos</button>`)}
      ${Dato('Soporte', 'orbeappsoficial@gmail.com')}` },
    N.admin && yo && yo.rol === 'dueno' && { k: 'admin', g: 'La app', i: 'escudo', c: 't-vio', n: 'Panel de administración', r: 'Solo tú lo ves · pagos, negocios y cobro', cuerpo: () => html`<p class="sub" style="margin:0 0 10px;line-height:1.5">Aquí apruebas los pagos de tus clientes, ves los negocios y cambias tus precios y datos de cobro. Solo lo ven las cuentas administradoras de Orbe.</p>
      <div class="chips"><a class="btn2 chico lleno toca" style="text-decoration:none" href="admin.html" target="_blank" rel="noopener">Abrir el panel</a></div>` },
    { k: 'legal', g: 'La app', i: 'escudo', c: 't-gris', n: 'Términos y privacidad', r: 'Qué guardamos y tus derechos', cuerpo: () => html`<p class="sub" style="margin:0 0 10px;line-height:1.5">Tus datos son tuyos: Orbe no los vende ni los usa para publicidad. Los recibos de Orbe son comprobantes no fiscales.</p>
      ${Botones(html`<a class="btn2 chico toca" style="text-decoration:none" href="terminos.html" target="_blank" rel="noopener">Términos de uso</a>`, html`<a class="btn2 chico toca" style="text-decoration:none" href="privacidad.html" target="_blank" rel="noopener">Política de privacidad</a>`)}` },
    aj && { k: 'borrar', g: 'La app', i: 'basura', c: 't-ros', n: 'Empezar de nuevo', r: 'Borra este negocio de este aparato', cuerpo: () => html`<p class="sub" style="margin:0 0 6px;line-height:1.45">Borra este negocio de este aparato para probar otro país o tipo. Antes se guarda una copia.</p>
      ${Botones(html`<button type="button" class="btn2 chico rojo toca" onClick=${() => abrir('borrar')}>Empezar de nuevo</button>`)}` }
  ].filter(Boolean);
  // Un color por zona (el de borrar se queda rojo: avisa que es peligroso).
  // La línea de abajo: si solo explica qué es el tema (no dice nada de tu negocio), se ve solo con las explicaciones encendidas.
  // El buscador la sigue usando (t.r).
  return temas.map(t => Object.assign({}, t, { rv: ex || !DESCRIPCION_FIJA.has(t.r) ? t.r : '' }, t.k === 'borrar' ? {} : { c: COLOR_SECCION[grupoDe(t)] }));
}
// Descripciones fijas de Más: explican qué es cada tema. Pasan al “?” cuando las explicaciones están apagadas.
const DESCRIPCION_FIJA = new Set(['Quién te compra y quién te debe', 'Trabajos por entregar', 'Presupuestos para tus clientes', 'Planes de pago y lo apartado', 'Tus citas del día',
  'Abrir caja, retiros y turnos', 'Caja abierta · retiros y turnos', 'Cuenta la caja al cerrar', 'Ventas, gastos y cierre de cualquier día', 'Ventas, gastos y abonos con su fecha', 'Citas, fiado, órdenes y cotizaciones',
  'Condiciones del PDF', 'Plan, pagos y precios', 'Quién anula, devuelve o borra', 'Tutoriales, el “?” de cada pantalla y soporte', 'Qué guardamos y tus derechos', 'Borra este negocio de este aparato']);
// Como en la maqueta: tres grupos (Operaciones, Administración y Configuración), en este orden.
const GRUPOS = ['Operaciones', 'Administración', 'Configuración'];
const ORDEN = ['ir-clientes', 'ir-ordenes', 'ir-cotizaciones', 'ir-cuotas', 'ir-agenda', 'gastos', 'caja', 'cierre', 'verdias', 'anteriores',
  'reportes', 'equipo', 'tutoriales', 'admin',
  'negocio', 'locales', 'funciones', 'meta', 'tasas', 'pagos', 'impuesto', 'impresora', 'recordatorios', 'reservas', 'horario', 'ordenes', 'perfil', 'cuenta', 'suscripcion', 'apariencia', 'copias', 'registro', 'ayuda', 'legal', 'borrar'];
const grupoDe = t => ['reportes', 'equipo', 'tutoriales', 'admin'].includes(t.k) ? 'Administración' : t.g === 'Operaciones' || t.g === 'Dinero' ? 'Operaciones' : 'Configuración';
const enGrupo = (temas, g) => temas.filter(x => grupoDe(x) === g).sort((a, b) => ORDEN.indexOf(a.k) - ORDEN.indexOf(b.k));
// Un color por sección (pedido del dueño, 7 dic 2026): nada de colores al azar. Solo “Empezar de nuevo” queda en rojo.
const COLOR_SECCION = { Operaciones: 't-ver', 'Administración': 't-azu', 'Configuración': 't-vio' };
const TOUR = { perfil: 'perfil', copias: 'copias', funciones: 'funciones', reservas: 'reservas', recordatorios: 'recordatorios-ajustes', ayuda: 'ayuda', suscripcion: 'suscripcion' };
// Palabras con que la gente busca cada ajuste (además del nombre y la línea de abajo).
const PALABRAS = { mesas: 'mesa mesas comanda cocina propina mesonero restaurante zona salon terraza barra', perfil: 'nombre pin clave mi perfil', cuenta: 'nube internet sincronizar correo sesion aparato usuario', suscripcion: 'plan pago precio orbe pagar', gastos: 'gasto pagar cuentas alquiler',
  caja: 'efectivo fondo turno retiro', verdias: 'ayer antier historial registros pasado dia anterior fecha consultar ver ventas viejas semana', anteriores: 'cuaderno libro ayer antier atrasado pasado fecha anterior registrar olvide anotar dias', cierre: 'cerrar dia cuadre contar', reportes: 'ventas ganancia grafico', funciones: 'fiado agenda ordenes cuotas inventario encender apagar modulos cotizaciones',
  equipo: 'empleado cajero cajera perfil permiso rol pin trabajador', pagos: 'pago movil zelle efectivo tarjeta transferencia binance usdt punto forma de pago', impuesto: 'iva impuesto factura',
  impresora: 'ticket recibo imprimir bluetooth cajon papel', recordatorios: 'whatsapp mensaje cobrar deuda cita aviso', reservas: 'link citas instagram agendar', horario: 'hora abrir cerrar vacaciones',
  ordenes: 'condiciones garantia orden', apariencia: 'oscuro claro tema color letra tamano frase frases ayuda resumen explicaciones leyendas limpio textos', copias: 'respaldo backup excel descargar restaurar', registro: 'anular devolver borrar quien firma',
  ayuda: 'ayuda guia recorrido tutorial soporte', tutoriales: 'tutorial tutoriales aprender recorrido guia ensenar', legal: 'terminos privacidad datos', borrar: 'reiniciar borrar todo empezar' };
const encontrar = (temas, q) => { const w = normal(q).split(' ').filter(Boolean); return !w.length ? temas : temas.filter(t => { const txt = normal(t.n + ' ' + (typeof t.r === 'string' ? t.r : '') + ' ' + (t.g || '') + ' ' + (PALABRAS[t.k] || '')); return w.every(x => txt.includes(x)); }); };
const Buscador = (q, setQ, ancho) => html`<label class="buscador entra" data-guia="buscar-ajuste" style=${{ width: '100%', background: 'var(--surface)', maxWidth: ancho || 'none' }}><${Icono} n="buscar" t=${16} c="var(--muted)" /><input type="search" value=${q} onInput=${e => setQ(e.target.value)} placeholder="¿Qué quieres cambiar?" aria-label="Buscar un ajuste" /></label>`;
const Fila = (t, onClick) => html`<button type="button" key=${t.k} class="opcion-menu toca" data-tema=${t.k} data-tour=${TOUR[t.k]} onClick=${onClick}>
  <span class=${'ic ' + t.c} style="width:36px;height:36px;border-radius:11px"><${Icono} n=${t.i} t=${17} g=${2.2} /></span>
  <span class="crece" style="display:flex;flex-direction:column;gap:1px;min-width:0"><b>${t.n}</b>${t.rv && html`<span class="sub corta">${t.rv}</span>`}</span>
  <${Icono} n="sig" t=${16} c="var(--faint)" /></button>`;

// Otra pantalla puede pedir que Más abra directo un tema (p. ej. Agenda → Link de reservas).
let temaPedido = '';
export const irATema = k => { temaPedido = k; };
const tomarTema = d => { const x = temaPedido; temaPedido = ''; return x || d; };

// Computadora: temas a la izquierda y el elegido a la derecha.
function Ajustes() {
  const todos = useTemas();
  const [k, setK] = useState(() => tomarTema('tasas'));
  const [q, setQ] = useState('');
  const temas = encontrar(todos, q);
  const fijos = temas.filter(x => !x.solo), t = fijos.find(x => x.k === k) || fijos[0] || todos.find(x => x.k === k && !x.solo) || todos.find(x => !x.solo);
  return html`<div class="fila" style="gap:12px;align-items:center;margin-bottom:12px">${Buscador(q, setQ, '380px')}</div>
  <div class="ajustes-dos">
    <nav class="ajustes-temas" aria-label="Temas de ajustes">${!temas.length ? html`<p class="sub" style="padding:8px 6px">No encontré “${q}”. Prueba con otra palabra.</p>` : null}${GRUPOS.map(g => { const de = enGrupo(temas, g); return de.length ? html`<div key=${g}><small>${g}</small><div class="aj-menu">${de.map(x => html`<button type="button" class=${'toca' + (x.k === t.k ? ' on' : '')} data-tema=${x.k} data-tour=${TOUR[x.k]} aria-current=${x.k === t.k ? 'true' : 'false'} onClick=${() => x.solo ? x.ir() : setK(x.k)}><span class=${'ic ' + x.c}><${Icono} n=${x.i} t=${15} g=${2.2} /></span>${x.n}</button>`)}</div></div>` : null; })}</nav>
    <section class="tarjeta ajustes-tema entra" key=${t.k}><div class="fila" style="gap:12px;margin-bottom:6px"><span class=${'ic ' + t.c}><${Icono} n=${t.i} t=${18} g=${2.2} /></span><span class="crece" style="display:flex;flex-direction:column"><b style="font-size:19px">${t.n}</b>${t.rv && html`<span class="sub">${t.rv}</span>`}</span></div>${t.cuerpo()}</section>
  </div>`;
}

// Celular: menú por grupos; cada tema abre su página.
export function Mas() {
  const { tel } = useApp();
  const temas = useTemas();
  const [k, setK] = useState(() => tel ? tomarTema('') : '');
  const [q, setQ] = useState('');
  useEffect(() => { const p = document.querySelector('.app-fondo'); if (p) p.scrollTop = 0; }, [k]);
  if (!tel) return html`<${Ajustes} />`;
  const t = k && temas.find(x => x.k === k && !x.solo);
  if (t) return html`
    <div class="fila entra cab-tel" style="gap:10px"><button type="button" class="volver volver-tel toca" aria-label="Volver a Más" onClick=${() => setK('')}><${Icono} n="atras" t=${20} /></button><h1 class="titulo crece">${t.n}</h1></div>
    <section class="tarjeta entra" style="--i:1">${t.cuerpo()}</section>`;
  return html`
    <div class="fila entra"><h1 class="titulo crece">Más</h1><${BotonAyuda} k="mas" /></div>
    ${Buscador(q, setQ)}
    ${q.trim() ? (() => { const de = encontrar(temas, q); return de.length ? html`<section class="tarjeta menu-lista entra">${de.map(x => Fila(x, () => { setQ(''); x.solo ? x.ir() : setK(x.k); }))}</section>` : html`<p class="vacio">No encontré “${q}”. Prueba con otra palabra, como “impresora” o “pago móvil”.</p>`; })() : GRUPOS.map((g, gi) => { const de = enGrupo(temas, g); return de.length ? html`<div class="pila entra" style=${{ gap: '8px', '--i': gi }} data-tour=${g === 'Operaciones' ? 'mas-acciones' : undefined}>${g && html`<h2 class="grupo-menu">${g}</h2>`}
      <section class="tarjeta menu-lista">${de.map(x => Fila(x, () => x.solo ? x.ir() : setK(x.k)))}</section></div>` : null; })}
    ${!q.trim() && html`<${BotonCerrarSesion} />`}`;
}
// Cerrar sesión, al final de Más (solo con sesión iniciada).
function BotonCerrarSesion() {
  const { abrir } = useApp(), N = useNube();
  if (!N.sesion) return null;
  return html`<button type="button" class="btn2 rojo toca entra cerrar-sesion" onClick=${() => pedirCerrarSesion(abrir)}><${Icono} n="salir" t=${18} />Cerrar sesión${N.usuario ? html`<span class="sub" style="font-weight:500;color:inherit;opacity:.75"> · ${N.usuario}</span>` : ''}</button>`;
}
