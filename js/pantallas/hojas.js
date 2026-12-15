// Todas las hojas (teléfono) o ventanas (computadora) de la app.
import { html, useState, useEffect, useRef, useErrorBoundary } from '../lib/preact-htm.js';
import { useApp } from '../ctx.js';
import { pinValido, leer, vender, guardarAtendio, abonar, anotarGasto, editarGasto, FRECUENCIAS_GASTO, borrarGasto, guardarProducto, borrarProducto, reponer, nuevoCliente, editarCliente, borrarCliente, cerrarDia, empezarDeNuevo, fiadoDe, pagosDeAbono, deudores, deudaDe, resumen, inicioDia, gastosEntre, guardarSucursales, guardarPerfil, cambiarPin, borrarPerfil, claveItem, numeroOrden, numeroPlan, turnoActual, cajaEntre, cerrarTurno, inicioVisible, nuevoRol, perfilActual, anularVenta, devolver, cambiarNegocio, guardarTasa, listarCopias, leerCopia, restaurar, valido, listaProductos, listaClientes, vigentes, tasaMetodo, tasaDe, guardarTasaExtra, remarcar, quitarCeros, verificarPagos, confirmarPago, bajoCosto, revisarIntegridad, anonimizarCliente, guardarGrupo, conDeshacer, borrarRol, perfilesConRol, usaEuro, diaClave, abonoGenera } from '../datos.js';
import { rolDe, puedeEditarRol, PERMISOS } from '../permisos.js';
import { paisActivo, telInternacional, PAISES, TIPOS, pais, tipo, leerTasa, nombreTasa, FUENTES_AR, TASAS_EXTRA, esDivisa, esElectronico, monedaEfectivo, billetesDe } from '../paises.js';
import { ponerAyudaHoja, Hoja, Icono, Interruptor, Atajo, MasOpciones, Pista, Chips, avisar, iniciales, TONOS, hora, fechaCorta, hace, simbolo, Bandera, MarcaNegocio, achicarImagen, FotoProd, avisarDeshacer } from '../ui.js';
import { Monto, Linea } from '../graficos.js';
import { usePagos, useMonto, conSimbolo, numero, esEfectivo, enOtra as cobraEnOtra } from './pagos.js';
import { infoTasas } from './tasas.js';
import { CampoOpcion } from '../elegir.js';
import { Grupos, Grupo, colorGrupo, textosProducto, iniciales2 } from './grupos.js';
import { Escaner, mismoCodigo } from './escaner.js';
import { Precios } from './precios.js';
import { Caja, MovCaja } from './caja.js';
import { Variante, Cantidad, Linea as LineaVenta, Descuento, Cargo } from './lineas.js';
import { Promos, Promo } from './promos.js';
import { Factura } from './factura.js';
import { verQ, FRACCIONES, costoLleva, llevaDe, varDe, armadoTxt } from '../carrito.js';
import { imprimir, lineasRecibo, lineasZ, ajustesImpresora } from '../impresora.js';
import { Orden, NuevaOrden, AbonoOrden, CancelarOrden } from './ordenes.js';
import { Armar, AvisoMeta } from './personalizados.js';
import { Anteriores } from './anteriores.js';
import { GuiaVivo, usePortal, vecesGuia, contarGuia, terminarGuia, iluminar } from '../guia.js';
import { buscar, parecidos } from '../buscar.js';
import { descargar } from './reportes.js';
import { Cita, NuevaCita } from './agenda.js';
import { ElegirRubro } from './funciones.js';
import { Sugerencias } from './empezar.js';
import { Cuenta, Pagar, BorrarCuenta, ConectarAparato } from './cuenta.js';
import { OpcionesPlan, planDesdeCobro, CUOTAS_M, APARTADO_M, Plan, AbonoPlan, ApartadoVencido } from './cuotas.js';
import { useNube, soloUnLocal, configCobro, limitePerfiles, perfilesActivos } from '../nube.js';
import { Cotizar, Cotizacion } from './cotizaciones.js';
import { horarioDe, textoHorario, EditorHorario, EditorAusencias } from '../horario.js';
import { Recordatorios, AjustesRecHoja } from '../recordatorios.js';
import { VentasDia } from './ventasdia.js';
import { HojaSemana } from './tudinero.js';
import { MetaDia } from '../meta.js';
import { rejilla, RejillaEditor, CrearTallasColores } from '../tallas.js';
import { MesaNota, MesaMas, MesaMover, ParaLlevar, DividirCuenta, confMesas, nombreCuenta } from './mesas.js';
import { NuevaReserva, AnticipoReserva, ReservaMesa } from './reservasmesa.js';

const CATS = ['Mercancía', 'Alquiler', 'Servicios', 'Sueldos', 'Transporte', 'Otro'];
const VENCE = [{ v: 7, n: 'En 7 días' }, { v: 15, n: 'En 15 días' }, { v: 30, n: 'En 30 días' }];
const telWA = t => telInternacional(t, (leer().negocio || {}).pais);
const abrirWA = (tel, texto) => window.open('https://wa.me/' + telWA(tel) + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');
const Pie2 = (txt, fn, clase) => html`<button type="button" class=${'btn2 toca ' + (clase || '')} style="min-height:50px;border-radius:25px" onClick=${fn}>${txt}</button>`;

// Una venta en una lista (últimas ventas, historial). Las anuladas se ven tachadas; las devoluciones, en negativo.
export function FilaVenta({ v, i, fecha, quien }) {
  const { D, E, abrir } = useApp();
  const titulo = v.dev ? 'Devolución de #' + v.dev + ' · ' + v.items.map(it => -it.q + ' × ' + it.n).join(', ') : '#' + v.n + ' · ' + v.items.map(it => it.q + ' × ' + it.n).join(', ');
  return html`<button type="button" class="item toca entra" style=${{ '--i': i, color: 'var(--ink)', opacity: v.anulada ? 0.6 : 1 }} onClick=${() => abrir('recibo', { venta: v })}>
    <span class=${'ic ' + (v.anulada ? 't-gris-suave' : v.dev ? 't-ros' : v.fiado ? 't-amb' : 't-ver')} style="width:34px;height:34px;border-radius:11px;flex:none"><${Icono} n=${v.anulada ? 'cerrar' : v.dev ? 'deshacer' : v.fiado ? 'libro' : 'check'} t=${17} g=${2.2} /></span>
    <span class="crece" style="display:flex;flex-direction:column;gap:1px"><b class="corta" style="font-size:14px;font-weight:600">${titulo}</b><span class="sub faint">${fecha ? fechaCorta(v.t) + ' ' : ''}${hora(v.t)} · ${v.anulada ? 'Anulada' : v.pagos.map(p => p.m).join(' + ')}${E ? ' · ' + v.suc : ''}${quien ? ' · ' + quien : ''}</span></span>
    ${v.anulada ? html`<span class="pildora t-ros">Anulada</span>` : null}
    <span style="display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex:none"><b class=${'num' + (v.anulada ? ' faint' : v.dev ? ' out' : '')} style=${{ fontSize: '14px', textDecoration: v.anulada ? 'line-through' : 'none' }}>${D.m(v.total)}</b>${!v.anulada && !v.dev && v.fiado ? html`<span class="pildora t-ros" style="font-size:11px;padding:2px 8px">Fiado</span>` : null}</span>
  </button>`;
}

// Un abono en la misma lista (anticipos de órdenes, apartados, cuotas, reservas de mesa y abonos de fiado).
// Mismo estilo que FilaVenta; al tocarlo abre de dónde viene. Solo se muestra: no cambia ningún total.
export function FilaAbono({ a, i, fecha }) {
  const { D, abrir } = useApp(), S = leer();
  const cli = S.clientes.find(c => c.id === a.cli), nom = cli ? cli.n : '';
  const o = (a.ord || a.deOrden) && S.ordenes.find(x => x.id === (a.ord || a.deOrden));
  const pl = (a.plan || a.dePlan) && (S.planes || []).find(x => x.id === (a.plan || a.dePlan));
  const r = a.res && (S.reservasMesa || []).find(x => x.id === a.res);
  const sale = a.v < 0;
  const titulo = (a.nota || (o ? 'Anticipo ' + numeroOrden(o) : pl ? 'Abono ' + numeroPlan(pl) : a.res ? 'Anticipo de reserva' : 'Abono de fiado')) + (nom && !a.res ? ' · ' + nom : '');
  const ir = () => o ? abrir('orden', { oid: o.id }) : pl ? abrir('plan', { pid: pl.id }) : r ? abrir('reservaMesa', { rid: r.id }) : cli ? abrir('cliente', { cid: cli.id }) : null;
  return html`<button type="button" class="item toca entra" style=${{ '--i': i, color: 'var(--ink)' }} onClick=${ir}>
    <span class=${'ic ' + (sale ? 't-ros' : 't-azu')} style="width:34px;height:34px;border-radius:11px;flex:none"><${Icono} n=${sale ? 'deshacer' : o ? 'orden' : pl ? 'calendario' : a.res ? 'mesa' : 'dinero'} t=${17} g=${2.2} /></span>
    <span class="crece" style="display:flex;flex-direction:column;gap:1px"><b class="corta" style="font-size:14px;font-weight:600">${titulo}</b><span class="sub faint">${fecha ? fechaCorta(a.t) + ' ' : ''}${hora(a.t)} · ${pagosDeAbono(a).map(p => p.m).join(' + ')}</span></span>
    <span style="display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex:none"><b class=${'num' + (sale ? ' out' : '')} style="font-size:14px">${D.m(a.v)}</b><span class="pildora t-azu" style="font-size:11px;padding:2px 8px">Abono</span></span>
  </button>`;
}
// Ventas y abonos juntos, los más recientes primero. Cada uno lleva su tipo para dibujarlo con su fila.
export function ventasYAbonos(S, suc, desde, n) {
  const vs = S.ventas.filter(v => (!suc || v.suc === suc) && (desde == null || v.t >= desde)).slice(-40).map(v => ({ v, t: v.t }));
  const as = (S.abonos || []).filter(a => (desde == null || a.t >= desde) && (!suc || ((abonoGenera(a) || {}).suc || S.negocio.sucursales[0]) === suc)).slice(-40).map(a => ({ a, t: a.t }));
  return vs.concat(as).sort((x, y) => y.t - x.t).slice(0, n);
}
export const FilaMov = ({ x, i, fecha }) => x.v ? html`<${FilaVenta} key=${x.v.id} v=${x.v} i=${i} fecha=${fecha} />` : html`<${FilaAbono} key=${x.a.id} a=${x.a} i=${i} fecha=${fecha} />`;

// Pregunta antes de hacer algo que no se deshace solo.
function Confirmar({ d, cerrar }) {
  return html`<${Hoja} titulo=${d.titulo} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<p style="margin:0;line-height:1.5">${d.texto}</p>`,
    // d.deshacer: borrados que se pueden recuperar (nunca ventas, abonos, caja ni órdenes): sale el aviso con “Deshacer”.
    pie: html`<button type="button" class="btn toca" style="background:var(--out)" onClick=${() => c(() => { if (!d.deshacer) { d.si(); return; } const u = conDeshacer(d.si, d.deshacer); if (u) avisarDeshacer(d.deshacer, () => { u(); avisar('Listo: lo recuperaste'); }); })}>${d.boton}</button>${Pie2('Cancelar', () => c())}`
  })} />`;
}

export function HojaActual({ hoja, cerrar }) {
  const H = { productoListo: ProductoListo, rolBorrar: RolBorrar, cuenta: Cuenta, aparato: ConectarAparato, pagar: Pagar, borrarCuenta: BorrarCuenta, plan: Plan, abonoPlan: AbonoPlan, apartadoVencido: ApartadoVencido, cotizar: Cotizar, cotizacion: Cotizacion, recordatorios: Recordatorios, ajustesRec: AjustesRecHoja, sugerencias: Sugerencias, rubro: ElegirRubro, cita: Cita, nuevaCita: NuevaCita, cobrar: Cobrar, recibo: Recibo, ventasDia: VentasDia, semana: HojaSemana, meta: MetaDia, anular: Anular, devolver: Devolver, gasto: Gasto, abono: Abono, recordar: Recordar, recordarTodos: RecordarTodos, cierre: Cierre, producto: Producto, reponer: Reponer, nuevoCliente: NuevoCliente, cliente: Cliente, buscar: Buscar, borrar: Borrar, confirmar: Confirmar, locales: Locales, perfil: Perfil, rol: Rol, negocio: Negocio, tasa: Tasa, copias: Copias, registro: Registro, remarcar: Remarcar, conciliar: Conciliar, ceros: Ceros, cierres: Cierres, cierreZ: CierreZ, grupos: Grupos, grupo: Grupo, escaner: Escaner, pin: Pin, orden: Orden, nuevaOrden: NuevaOrden, abonoOrden: AbonoOrden, cancelarOrden: CancelarOrden, precios: Precios, caja: Caja, movCaja: MovCaja, variante: Variante, cantidad: Cantidad, linea: LineaVenta, descuento: Descuento, cargo: Cargo, factura: Factura, promos: Promos, promo: Promo, armar: Armar, anteriores: Anteriores, mesaNota: MesaNota, mesaMas: MesaMas, mesaMover: MesaMover, paraLlevar: ParaLlevar, dividirCuenta: DividirCuenta, nuevaReserva: NuevaReserva, anticipoReserva: AnticipoReserva, reservaMesa: ReservaMesa }[hoja.t];
  // Si algo de la hoja falla al dibujarse, se cierra y se avisa: nunca queda la pantalla achicada y sin hoja.
  const [fallo] = useErrorBoundary(e => { console.error('Hoja ' + hoja.t, e); setTimeout(cerrar, 0); avisar('No se pudo abrir. Intenta otra vez'); });
  useEffect(() => { if (!H) cerrar(); }, []);
  ponerAyudaHoja(hoja.t === 'producto' && !leer().productos.length ? 'producto' : hoja.t);
  return H && !fallo ? html`<${H} d=${hoja.datos} cerrar=${cerrar} />` : null;
}

// ---------- cobrar ----------
function Cobrar({ d, cerrar }) {
  const { S, P, D, T, abrir, suc, tel, puede } = useApp();
  const fiadoN = T.id === 'tienda' || T.id === 'comida' ? 'Fiado' : 'Por cobrar';
  const [cli, setCli] = useState(d.cli || '');
  const [verCli, setVerCli] = useState(!!d.cli);
  // Orden de trabajo o pedido: lo ya adelantado se descuenta y se paga con “Anticipo” (ya entró a la caja).
  const anticipo = D.redondo(d.anticipo || 0);
  const clientes = deudores(), cliObj = clientes.find(x => x.id === cli), saldoCli = cliObj ? cliObj.saldo : 0;
  // Cuotas y apartados: solo en ventas nuevas (no al entregar una orden) y con permiso de vender a crédito.
  const conPlanes = T.mod('cuotas') && puede('fiado') && !d.orden && !(d.anticipo > 0) && !d.mesa;
  // Mesas (restaurante): propina aparte de la venta (no es ganancia del negocio) y “Dividir cuenta”.
  const cm = d.mesa ? confMesas(S) : null, conPropina = !!(cm && cm.propina);
  const [prop, setProp] = useState(conPropina ? cm.pct : 0);
  const [propOtra, setPropOtra] = useState('');
  const metodos = S.negocio.pays.concat(puede('fiado') && T.mod('fiado') ? [fiadoN] : [], conPlanes ? [CUOTAS_M, APARTADO_M] : [], saldoCli > 0 ? ['Saldo a favor'] : []);
  const [op, setOp] = useState({ n: 4, cada: 'quin', rec: '', dias: 30, acuerdo: 'saldo' });
  // Quién atendió (barbería, salón, taller…): para la comisión de cada uno.
  const conPro = T.mod('comisiones'), pros = conPro ? S.perfiles.filter(p => !p.inactivo && !p.borrado) : [];
  const [pro, setPro] = useState(d.pro || (pros.some(p => p.id === S.ajustes.perfil) ? S.ajustes.perfil : (pros[0] || {}).id || ''));
  const verAtendio = conPro && pros.length > 1, [verPro, setVerPro] = useState(false);
  const total = D.redondo(d.tt.total - anticipo);
  const propina = !conPropina ? 0 : prop === 'otra' ? D.redondo(Math.max(0, numero(propOtra))) : D.redondo(total * prop / 100);
  // Lo que se cobra: la venta más la propina.
  const cobra = D.redondo(total + propina);
  // Ya viene marcada la forma con que se cobró la última venta (casi siempre se repite).
  const ultimaForma = (() => { for (let i = S.ventas.length - 1; i >= 0 && i >= S.ventas.length - 30; i--) { const v = S.ventas[i]; if (v.anulada || !v.pagos || !v.pagos.length) continue; const m0 = v.pagos[0].m; return S.negocio.pays.includes(m0) ? m0 : undefined; } })();
  const fp = usePagos(cobra, metodos, ultimaForma, m => P.id === 'VE' && S.negocio.igtf && esDivisa(m) ? 1.03 : 1);
  const [recibe, setRecibe] = useState(0);
  // Con cuánto paga, escrito a mano (si no es ninguno de los billetes sugeridos). En la moneda de esa forma de pago.
  const [recibeTxt, setRecibeTxt] = useState('');
  const [vueltoElegido, setVueltoEn] = useState(null);
  const [comoSaldo, setComoSaldo] = useState(false);
  // Con pagos combinados también se puede fiar solo una parte.
  const partes0 = fp.pagos().map(p => p.m === fiadoN ? Object.assign({}, p, { m: 'Fiado' }) : p);
  // IGTF (Venezuela): 3 % sobre lo que se paga en divisas, si el negocio lo cobra.
  const conIgtf = P.id === 'VE' && S.negocio.igtf;
  const partes = conIgtf ? partes0.map(p => esDivisa(p.m) ? Object.assign({}, p, { v: D.redondo(p.v * 1.03) }) : p) : partes0;
  const igtf = conIgtf ? D.redondo(partes.reduce((a, p) => a + p.v, 0) - partes0.reduce((a, p) => a + p.v, 0)) : 0;
  const totalCobrar = D.redondo(cobra + igtf);
  // En partes iguales: cada parte con su forma de pago (se puede cambiar cada una).
  useEffect(() => { if (d.partes > 1) { const n = d.partes, v = D.redondo(cobra / n); fp.preparar(Array.from({ length: n }, (_, i) => [S.negocio.pays[0], i === n - 1 ? D.redondo(cobra - v * (n - 1)) : v])); } }, [propina]);
  const fiado = partes.some(p => p.m === 'Fiado'), parteFiada = partes.reduce((a, p) => a + (p.m === 'Fiado' ? p.v : 0), 0);
  const usaSaldo = partes.reduce((a, p) => a + (p.m === 'Saldo a favor' ? p.v : 0), 0);
  const efectivo = fp.efectivo;
  // Billetes en la moneda de esa forma de pago: euros para “Efectivo €”, bolívares para “Efectivo Bs”.
  const monEf = efectivo ? monedaEfectivo(P, fp.m) : null;
  const conv = monEf && monEf.otra ? (monEf.eur ? { a: x => D.aEur(x), de: x => D.deEur(x) } : { a: x => D.aOtra(x, tasaMetodo(fp.m)), de: x => D.deOtra(x, tasaMetodo(fp.m)) }) : null;
  const opcionesPago = conv ? (() => { const t0 = Math.round(conv.a(totalCobrar) * 100) / 100, out = [t0];
      billetesDe(monEf.cod).forEach(u => { const x = Math.ceil(t0 / u - 1e-9) * u; if (x > t0 + 1e-9 && !out.includes(x) && out.length < 4) out.push(x); });
      return out.sort((a, b) => a - b).map((x, i) => ({ v: i ? conv.de(x) : totalCobrar, ver: i ? monEf.s + ' ' + x.toLocaleString(P.loc) : 'Exacto' })); })()
    : D.billetes(totalCobrar).map((v, i) => ({ v, ver: i ? D.m(v) : 'Exacto' }));
  // Al cambiar de forma de pago, lo escrito era en otra moneda: se borra.
  useEffect(() => { setRecibeTxt(''); setRecibe(0); }, [fp.m]);
  const vueltoEn = vueltoElegido || (monEf && monEf.eur ? 'e' : monEf && monEf.otra ? 's' : 'p');
  const dado = recibe >= totalCobrar ? recibe : totalCobrar;
  const vuelto = efectivo ? D.redondo(dado - totalCobrar) : fp.vuelto;
  const enCuotas = partes.reduce((a, p) => a + (p.m === CUOTAS_M ? p.v : 0), 0), apartar = partes.reduce((a, p) => a + (p.m === APARTADO_M ? p.v : 0), 0);
  const conPlan = enCuotas > 0 || apartar > 0;
  const pideCli = fiado || usaSaldo > 0 || verCli || comoSaldo || conPlan;
  const listo = c => {
    if (!fp.ok) { avisar(fp.falta > 0 ? 'Falta ' + D.m(fp.falta) + ' por repartir' : 'Sobran ' + D.m(-fp.falta)); return; }
    if ((fiado || usaSaldo > 0 || comoSaldo) && !cli) { avisar('Elige el cliente'); return; }
    if (usaSaldo > saldoCli + 0.004) { avisar('Su saldo a favor es ' + D.m(saldoCli)); return; }
    if (conPlan) {
      if (!cli) { avisar(enCuotas > 0 ? 'Elige el cliente que paga en cuotas' : 'Elige el cliente que aparta'); return; }
      if (enCuotas > 0 && apartar > 0) { avisar('Elige cuotas o apartado, no los dos'); return; }
      if (fiado) { avisar('No mezcles fiado con cuotas o apartado'); return; }
      const r = planDesdeCobro({ d, partes, cli, suc: suc || S.negocio.sucursales[0], op, total, D, igtf });
      if (conPro && pro && r.venta) guardarAtendio(r.venta.id, pro);
      d.onListo && d.onListo(r.venta);
      c(() => r.venta ? abrir('recibo', { venta: r.venta, nueva: true }) : abrir('plan', { pid: r.plan.id, nuevo: true }));
      return;
    }
    const items = d.items.map(it => Object.assign({}, it));
    const venta = vender({ items, pagos: (anticipo > 0 ? [{ m: 'Anticipo', v: anticipo }] : []).concat(total > 0 ? partes : []), cli, suc: suc || S.negocio.sucursales[0], fiado: fiado || usaSaldo > 0, total: total + anticipo, igtf, orden: d.orden });
    if (propina > 0) venta.prop = propina;
    if (d.mesa) { const cu = (S.cuentas || []).find(x => x.id === d.mesa); if (cu) { venta.mesa = nombreCuenta(cu); if (cu.ln) venta.ln = cu.ln; if (cu.por && cu.por !== venta.por) venta.mesonero = cu.por; } }
    // Lo que se ahorró por promociones y descuentos queda en la venta (sale en el recibo).
    const ahorro = D.redondo(items.reduce((a, it) => a + (it.pLista != null ? it.q * (it.pLista - it.p) : 0), 0));
    if (ahorro > 0) venta.descuento = ahorro;
    venta.recibido = vuelto > 0 ? totalCobrar + vuelto : 0; venta.imp = d.tt.imp; venta.impTxt = d.tt.txt; if (d.tt.desglose && d.tt.desglose.length > 1) venta.impDesglose = d.tt.desglose;
    if (vuelto > 0 && comoSaldo && cli) { venta.vueltoSaldo = vuelto; abonar(cli, [{ m: efectivo ? fp.m : (partes.find(p => esEfectivo(p.m)) || partes[0]).m, v: vuelto }], 'Vuelto como saldo a favor'); }
    else if (vuelto > 0 && vueltoEn !== 'p') { venta.vueltoEn = vueltoEn; if (vueltoEn === 's') venta.vueltoTasa = tasaMetodo('Efectivo Bs'); }
    // Quién atendió va al final: guarda una copia de la venta y, si fuera antes, se perderían el IVA, el descuento y el vuelto.
    if (conPro && pro) guardarAtendio(venta.id, pro);
    d.onListo && d.onListo(venta);
    c(() => abrir('recibo', { venta, nueva: true }));
  };
  const hoyPaga = D.redondo(totalCobrar - enCuotas - apartar);
  const textoBoton = !fp.ok ? (fp.falta > 0 ? 'Falta ' + D.m(fp.falta) : 'Sobran ' + D.m(-fp.falta))
    : enCuotas > 0 ? (hoyPaga > 0 ? 'Cobrar ' + D.m(hoyPaga) + ' y crear plan' : 'Crear plan de cuotas')
    : apartar > 0 ? (hoyPaga > 0 ? 'Cobrar ' + D.m(hoyPaga) + ' y apartar' : 'Apartar sin abono')
    : fiado && parteFiada >= cobra - 0.001 ? 'Anotar ' + D.m(cobra) + (cliObj ? ' a ' + cliObj.n.split(' ')[0] : '')
    : 'Cobrar ' + D.m(totalCobrar) + (fiado ? ' · ' + D.m(parteFiada) + ' fiado' : '');
  const fmt2 = x => new Intl.NumberFormat(P.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(x);
  // Como en la maqueta: al tocar “En cuotas” o “Apartar” la hoja pasa a “Cobrar en cuotas” / “Apartar”, con el total,
  // el cliente, la inicial, las cuotas y su calendario. Lo que se cobra y se guarda es lo mismo de siempre.
  const modoPlan = conPlanes && conPlan && !(enCuotas > 0 && apartar > 0);
  const tipoPlan = enCuotas > 0 ? CUOTAS_M : APARTADO_M;
  const cambiarTipo = mm => { if (mm === tipoPlan) return; if (fp.varias) fp.preparar(partes.map(p => [p.m === CUOTAS_M || p.m === APARTADO_M ? mm : p.m, p.v])); else fp.setM(mm); };
  const salirPlan = () => { fp.preparar(null); fp.setM(S.negocio.pays[0]); };
  return html`<${Hoja} titulo=${d.titulo || (modoPlan ? (tipoPlan === CUOTAS_M ? 'Cobrar en cuotas' : 'Apartar') : T.vender === 'Pedido' ? 'Cobrar pedido' : 'Cobrar')} onCerrar=${cerrar} contenido=${c => { const BloqueCli = pideCli ? html`<div class="campo entra"><span>${fiado ? '¿A quién se lo anotas?' + (parteFiada < total - 0.001 ? ' (' + D.m(parteFiada) + ')' : '') : comoSaldo ? '¿De quién es el saldo a favor?' : modoPlan ? html`Cliente <span class="faint" style="font-weight:500">(obligatorio)</span>` : 'Cliente'}</span>
        <div class="chips">${clientes.map((x, i) => html`<button type="button" class=${'chip toca' + (cli === x.id ? ' on calido' : '')} style="padding-left:6px;color:var(--ink)" onClick=${() => setCli(cli === x.id ? '' : x.id)}><span class=${'logo redondo ' + TONOS[i % 5]} style="width:28px;height:28px;font-size:11px">${iniciales(x.n)}</span>${x.n.split(' ')[0]}${x.saldo > 0 ? html`<span class="sub in" style="font-size:11px">+${D.m(x.saldo)}</span>` : null}</button>`)}
        <button type="button" class="chip toca" style="border:1.5px dashed var(--line);background:transparent" onClick=${() => c(() => abrir('nuevoCliente', { volver: d }))}>+ Nuevo</button></div>
        ${saldoCli > 0 && !usaSaldo && html`<span class="sub in">${cliObj.n.split(' ')[0]} tiene ${D.m(saldoCli)} a favor: elige “Saldo a favor” para usarlo.</span>`}
      </div>` : null;
    return {
    cuerpo: html`
      ${modoPlan && html`<div class="pila entra" style="gap:12px">
        <div class="segmento" style="width:100%" role="tablist" aria-label="Cómo paga">${[[CUOTAS_M, 'En cuotas'], [APARTADO_M, 'Apartado']].map(o => html`<button type="button" key=${o[0]} role="tab" aria-selected=${tipoPlan === o[0] ? 'true' : 'false'} style="flex:1" class=${tipoPlan === o[0] ? 'on' : ''} onClick=${() => cambiarTipo(o[0])}>${o[1]}</button>`)}</div>
        <div class="fila" style="align-items:flex-start"><span class="sub crece" style="padding-top:8px">Total de la venta</span><span style="display:flex;flex-direction:column;align-items:flex-end"><b style="font-size:30px;letter-spacing:-0.02em"><${Monto} v=${total} f=${D.m} /></b>${D.dual && html`<span class="sub faint num">${D.st(total)}</span>`}</span></div>
      </div>`}
      ${!modoPlan && html`<div style="display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 0 6px"><b style="font-size:40px;letter-spacing:-0.02em"><${Monto} v=${totalCobrar} f=${D.m} /></b>${propina > 0 && html`<span class="sub num">Consumo ${D.m(total)} + propina ${D.m(propina)}</span>`}${anticipo > 0 && html`<span class="sub num">Total ${D.m(total + anticipo)} · ya adelantó ${D.m(anticipo)}</span>`}${D.dual && D.bs(totalCobrar).map((x, i, a) => html`<span class=${'sub num monto-bs' + (i ? ' faint' : '')} key=${fp.m + x.n} style=${a.length > 1 && !i ? 'font-size:17px;font-weight:600;color:var(--ink)' : ''}>${x.t}${a.length > 1 ? ' ' + (i ? 'con ' + x.n : 'con ' + x.n) : ''}${!i && S.negocio.euro ? ' · ' + D.e(totalCobrar) : ''}</span>`)}${d.tt.txt && html`<span class="sub faint num">${d.tt.txt}: ${D.m(d.tt.imp)}</span>`}${igtf > 0 && html`<span class="sub num entra" style="color:var(--amber-text)">Incluye IGTF 3 % por pago en divisas: ${D.m(igtf)}</span>`}
</div>`}
      ${conPropina && html`<div class="campo entra" data-guia="propina"><span>Propina</span><${Chips} opciones=${[{ v: 0, n: 'Sin propina' }].concat([cm.pct, 15].filter((x, i, a) => a.indexOf(x) === i).map(v => ({ v, n: v + ' %' })), [{ v: 'otra', n: 'Otra' }])} valor=${prop} onCambio=${setProp} />
        ${prop === 'otra' && html`<input class="num entra" type="text" inputmode="decimal" autocomplete="off" value=${propOtra} placeholder=${'Monto en ' + P.s} aria-label="Propina" onInput=${e => setPropOtra(e.target.value)} />`}</div>`}
      ${(!modoPlan || fp.varias) && html`      <div data-guia="formas">${fp.vista({ desliza: tel, calido: v => v === fiadoN || v === 'Saldo a favor', sinInterruptor: true, montos: true, ocultar: conPlanes ? [CUOTAS_M, APARTADO_M] : null,
        montoDe: v => v === fiadoN ? 'Queda debiendo' : v === 'Saldo a favor' ? 'Tiene ' + D.m(saldoCli) : v === CUOTAS_M ? 'Paga por partes' : v === APARTADO_M ? 'Lo deja apartado' : '',
        // La tasa va como una forma más, la primera: “Tus precios” y la tasa con que salen en Bs. Tocarla abre Tasas.
        antes: D.dual && html`<button type="button" class="chip toca chip-tus-precios" aria-label=${'Tus precios en ' + (P.id === 'VE' ? 'Bs' : P.s) + ': ' + (D.seg ? D.seg.n : nombreTasa(P, S.tasa)) + ' ' + fmt2(D.seg ? D.seg.v : D.tasa) + '. Tocar para cambiar'} onClick=${() => c(() => abrir('tasa', { volver: d }))}><span class="simb"><${Icono} n="grafico" t=${13} g=${2.2} /></span><span class="ctp-txt"><b>Tus precios</b><small class="num">${(P.id === 'VE' ? 'Bs ' : P.s + ' ') + fmt2(D.seg ? D.seg.v : D.tasa)}</small></span></button>` })}</div>`}
      ${(modoPlan ? verAtendio : (metodos.length > 1 || verAtendio || !pideCli || d.mesa)) && html`<div class="atajos">
        ${d.mesa && !d.parte && !d.partes && html`<${Atajo} n="personas" t="Dividir cuenta" onClick=${() => c(() => abrir('dividirCuenta', { id: d.mesa }))} />`}
        ${!modoPlan && metodos.length > 1 && html`<${Atajo} n="dividir" t="Dividir pago" on=${fp.varias} onClick=${() => fp.setVarias(!fp.varias)} />`}
        ${verAtendio && html`<${Atajo} n="persona" t=${'Atendió: ' + ((pros.find(x => x.id === pro) || {}).n || '').split(' ')[0]} on=${verPro} onClick=${() => setVerPro(!verPro)} />`}
        ${!pideCli && html`<${Atajo} n="clienteMas" t="Cliente" onClick=${() => setVerCli(true)} />`}
      </div>`}
      ${conPlanes && !fp.varias && !modoPlan && html`<div class="pila" style="gap:8px" data-guia="no-paga-todo"><span class="tasa-grupo" style="padding-top:0;color:var(--ink)">¿No paga todo hoy?</span><div class="atajos">
        <${Atajo} n="calendario" t="En cuotas" on=${fp.m === CUOTAS_M} onClick=${() => fp.setM(fp.m === CUOTAS_M ? S.negocio.pays[0] : CUOTAS_M)} />
        <${Atajo} n="etiqueta" t="Apartar" on=${fp.m === APARTADO_M} onClick=${() => fp.setM(fp.m === APARTADO_M ? S.negocio.pays[0] : APARTADO_M)} />
      </div></div>`}
      ${!modoPlan && metodos.length > 1 && !fp.varias && html`<${Pista} id="dividir-pago"><span><b>Nuevo:</b> toca “Dividir pago” si te pagan con dos formas${puede('fiado') ? ' o dejan una parte fiada' : ''}.</span></${Pista}>`}
      ${efectivo && html`<div class="campo entra"><span>¿Con cuánto te paga?</span>
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">${opcionesPago.map(o => html`<button type="button" class=${'chip toca' + (!recibeTxt && Math.abs(o.v - dado) < 0.005 ? ' on' : '')} style="justify-content:center;padding:0 4px;color:var(--ink)" onClick=${() => { setRecibeTxt(''); setRecibe(o.v); }}>${o.ver}</button>`)}</div>
        <input class="num" type="text" inputmode="decimal" autocomplete="off" data-guia="otro-monto" value=${recibeTxt} placeholder=${'Otro monto en ' + (monEf ? monEf.s : P.s)} aria-label="Con cuánto te paga, otro monto" onInput=${e => { const t = e.target.value, n = numero(t); setRecibeTxt(t); setRecibe(n > 0 ? D.redondo(conv ? conv.de(n) : n) : 0); }} />
        ${recibeTxt && recibe > 0 && recibe < totalCobrar - 0.004 && html`<span class="sub num entra" style="color:var(--amber-text)">Falta ${conv ? monEf.s + ' ' + fmt2(conv.a(totalCobrar - recibe)) : D.m(totalCobrar - recibe)} para el total</span>`}
      </div>`}
      ${vuelto > 0 && html`<div class="pila entra" style="gap:8px">
        <div class="fila" style="border-radius:16px;background:var(--in-soft);padding:12px 14px"><span class="crece in" style="font-size:14px;font-weight:600">${comoSaldo ? 'Queda a favor del cliente' : 'Vuelto'}</span><span style="display:flex;flex-direction:column;align-items:flex-end"><${Monto} v=${comoSaldo ? vuelto : vueltoEn === 's' ? D.aOtra(vuelto, tasaMetodo('Efectivo Bs')) : vueltoEn === 'e' ? D.aEur(vuelto) : vuelto} f=${comoSaldo ? D.m : vueltoEn === 's' ? (x => (P.id === 'VE' ? 'Bs ' : 'US$ ') + fmt2(x)) : vueltoEn === 'e' ? (x => '€ ' + fmt2(x)) : D.m} clase="in" />${D.dual && !comoSaldo && html`<span class="sub num">${vueltoEn !== 'p' ? '= ' + D.m(vuelto) : '= ' + (P.id === 'VE' ? 'Bs ' : 'US$ ') + fmt2(D.aOtra(vuelto, tasaMetodo('Efectivo Bs')))}</span>`}</span></div>
        <div class="chips">
          ${D.dual && [['p', 'Vuelto en ' + (P.id === 'VE' ? '$' : P.s)], ['s', 'Vuelto en ' + (P.id === 'VE' ? 'Bs' : 'US$')]].concat(S.negocio.euro ? [['e', 'Vuelto en €']] : []).map(o => html`<button type="button" class=${'chip chico toca' + (!comoSaldo && vueltoEn === o[0] ? ' on' : '')} onClick=${() => { setComoSaldo(false); setVueltoEn(o[0]); }}>${o[1]}</button>`)}
          <button type="button" class=${'chip chico toca' + (comoSaldo ? ' on' : '')} onClick=${() => setComoSaldo(!comoSaldo)}>Dejar como saldo a favor</button>
        </div>
      </div>`}
      ${modoPlan && BloqueCli}
      ${conPlan && html`<${OpcionesPlan} tipo=${enCuotas > 0 ? 'cuotas' : 'apartado'} monto=${enCuotas > 0 ? enCuotas : apartar} total=${total} op=${op} setOp=${setOp} onInicial=${x => { const mm = enCuotas > 0 ? CUOTAS_M : APARTADO_M; if (!x) { fp.preparar(null); fp.setM(mm); return; } const v = D.redondo(total * x / 100); fp.preparar([[S.negocio.pays[0], v], [mm, D.redondo(total - v)]]); }} />`}
      ${verAtendio && verPro && html`<div class="campo entra"><span>Atendió</span><div class="chips">${pros.map((x, i) => html`<button type="button" key=${x.id} class=${'chip chico toca' + (pro === x.id ? ' on' : '')} aria-pressed=${pro === x.id ? 'true' : 'false'} onClick=${() => { setPro(x.id); setVerPro(false); }}><span class=${'logo redondo ' + TONOS[i % 5]} style="width:22px;height:22px;font-size:9px;margin-left:-4px">${iniciales(x.n)}</span>${x.n.split(' ')[0]}</button>`)}</div></div>`}
      ${!modoPlan && BloqueCli}
      ${modoPlan && html`<button type="button" class="enlace-tasa toca" style="align-self:center;min-height:44px" onClick=${salirPlan}>Mejor paga todo hoy</button>`}`,
    pie: html`<button type="button" data-guia="cobrar-listo" class=${'btn toca' + (fiado && parteFiada >= cobra - 0.001 ? ' ambar' : '') + (fp.ok ? '' : ' apagado')} onClick=${() => listo(c)}>${fp.ok && !(fiado && parteFiada >= cobra - 0.001) ? html`<${Icono} n="check" t=${18} g=${2.6} />` : null}${textoBoton}</button>`
  }; }} />`;
}

// ---------- recibo ----------
// Garantía de una línea: hasta cuándo y el número de serie.
export function garantiaTxt(v, it) {
  if (!it.gar && !it.serial) return '';
  const d = new Date(v.t); d.setMonth(d.getMonth() + (it.gar || 0));
  return [it.gar ? 'Garantía hasta ' + d.toLocaleDateString('es') : '', it.serial ? 'S/N ' + it.serial : ''].filter(Boolean).join(' · ');
}
export function textoRecibo(v, S, D, P) {
  const cli = S.clientes.find(c => c.id === v.cli);
  return [S.negocio.nombre + (S.negocio.razon ? ' · ' + S.negocio.razon : ''), S.negocio.fiscal ? P.fiscal[0] + ' ' + S.negocio.fiscal : '', 'Recibo #' + v.n + ' · ' + new Date(v.t).toLocaleString('es'), 'COMPROBANTE NO FISCAL', (S.perfiles || []).find(p => p.id === (v.pro || v.por)) ? 'Te atendió ' + S.perfiles.find(p => p.id === (v.pro || v.por)).n.split(' ')[0] : '', '',
    ...v.items.map(it => it.q + ' x ' + it.n + ': ' + D.m(it.q * it.p) + (armadoTxt(it) ? '\n   ' + armadoTxt(it) : '') + (garantiaTxt(v, it) ? '\n   ' + garantiaTxt(v, it) : '')), '', 'Total: ' + D.m(v.total) + (D.dual ? ' (' + D.st(v.total) + ')' : ''),
    v.igtf > 0 ? 'IGTF 3 %: ' + D.m(v.igtf) : '', v.prop > 0 ? 'Propina: ' + D.m(v.prop) : '',
    ...v.pagos.map(p => p.m + (p.ref ? ' (ref ' + p.ref + ')' : '') + ': ' + D.m(p.v)), cli ? 'Cliente: ' + cli.n : '', '', '¡Gracias por tu compra!'].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n');
}
function Recibo({ d, cerrar }) {
  const { S, P, D, tel, abrir, puede } = useApp();
  const v = S.ventas.find(x => x.id === d.venta.id) || d.venta, cli = S.clientes.find(c => c.id === v.cli), atendio = S.perfiles.find(p => p.id === (v.pro || v.por));
  const quien = id => { const p = S.perfiles.find(x => x.id === id); return p ? p.n.split(' ')[0] : ''; };
  const quedan = v.items.some(it => it.q - ((v.devuelto || {})[claveItem(it)] || 0) > 0);
  const corregir = puede('anular') && !v.anulada && !v.dev;
  const enviar = () => { abrirWA(cli && cli.tel, textoRecibo(v, S, D, P)); };
  const imprimirTicket = (venta, cajon) => imprimir(lineasRecibo(venta, { S, P, D }), { cajon, logo: S.negocio.logo }).catch(er => avisar(er && er.message === 'sin-bluetooth' ? 'Este aparato no permite Bluetooth: usa la impresión del sistema' : 'No se pudo imprimir: revisa que la impresora esté encendida'));
  // Impresión automática al cobrar (y el cajón, si se pagó en efectivo).
  useEffect(() => { if (d.nueva && !v.anulada && ajustesImpresora().auto) imprimirTicket(v, v.pagos.some(p => esEfectivo(p.m))); }, []);
  // Como la maqueta: al cobrar, “Venta guardada” con lo vendido en una tarjeta (no el ticket); el ticket sale al imprimir o por WhatsApp.
  const formas = v.pagos.map(p => p.m).filter((x, i, a) => a.indexOf(x) === i).join(' + ') || (v.fiado ? 'Fiado' : '');
  const nf2 = n => new Intl.NumberFormat(P.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
  const fl = (izq, der, st) => html`<div class="fila" style=${'justify-content:space-between;gap:10px;' + (st || '')}><span class="crece">${izq}</span><span class="num" style="flex:none">${der}</span></div>`;
  const vuelto = v.recibido > 0 && !v.vueltoSaldo ? (v.vueltoEn === 's' ? (P.id === 'VE' ? 'Bs ' : 'US$ ') + nf2(D.aOtra(v.recibido - v.total - (v.igtf || 0) - (v.prop || 0), v.vueltoTasa || v.tasa)) : v.vueltoEn === 'e' ? '€ ' + nf2(D.aEur(v.recibido - v.total - (v.igtf || 0) - (v.prop || 0), v.tasaEur)) : D.m(v.recibido - v.total - (v.igtf || 0) - (v.prop || 0))) : '';
  const verPagos = v.pagos.length > 1 || v.pagos.some(p => p.ref) || vuelto || v.vueltoSaldo > 0;
  return html`<${Hoja} titulo=${v.dev ? 'Devolución #' + v.n : 'Venta #' + v.n} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`
      ${d.nueva ? html`<div style="display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center"><span class="ok-anim"><${Icono} n="check" t=${34} g=${2.6} /></span>
        <b style="font-size:18px">${v.plan ? 'Venta en cuotas' : v.fiado ? 'Fiado anotado' : 'Venta guardada'}</b>
        <span class="sub">${[formas, hora(v.t), cli ? cli.n : ''].filter(Boolean).join(' · ')}</span>
        ${!navigator.onLine && html`<span class="sub faint">Guardada en este aparato. Se sube cuando vuelva el internet.</span>`}</div>`
      : html`<span class="sub">${[fechaCorta(v.t) + ' ' + hora(v.t), formas, cli ? cli.n : '', atendio ? 'atendió ' + atendio.n.split(' ')[0] : '', S.negocio.sucursales.length > 1 ? v.suc : ''].filter(Boolean).join(' · ')}</span>`}
      ${v.plan && (S.planes || []).some(x => x.id === v.plan) && html`<button type="button" class="tarjeta fila toca entra" style="box-shadow:none;background:var(--accent-soft);gap:10px;border:0;font:inherit;color:var(--ink);text-align:left" onClick=${() => c(() => abrir('plan', { pid: v.plan, nuevo: d.nueva }))}><${Icono} n="calendario" t=${18} c="var(--accent-text)" /><span class="crece sub" style="color:var(--ink)">Venta en cuotas: ver el calendario e imprimir el acuerdo</span><b style="color:var(--accent-text)">Ver</b></button>`}
      ${v.anulada && html`<div class="tarjeta fila entra" style="background:var(--out-soft, color-mix(in srgb, var(--out) 14%, transparent));box-shadow:none;gap:10px"><${Icono} n="deshacer" t=${18} c="var(--out)" /><span class="sub" style="color:var(--ink);line-height:1.4"><b>Venta anulada</b> ${hace(v.anulada.t)}${quien(v.anulada.por) ? ' por ' + quien(v.anulada.por) : ''}. Motivo: ${v.anulada.motivo}. No cuenta en la caja ni en los reportes.</span></div>`}
      ${v.devuelto && !v.anulada && html`<div class="tarjeta fila entra" style="background:var(--fill2);box-shadow:none;gap:10px"><${Icono} n="deshacer" t=${18} c="var(--muted)" /><span class="sub" style="color:var(--ink)">Devolvieron: ${v.items.filter(it => v.devuelto[claveItem(it)]).map(it => v.devuelto[claveItem(it)] + ' × ' + it.n).join(', ')}</span></div>`}
      ${v.dev && html`<div class="tarjeta fila entra" style="background:var(--fill2);box-shadow:none;gap:10px"><${Icono} n="deshacer" t=${18} c="var(--muted)" /><span class="sub" style="color:var(--ink)">Devolución de la venta #${v.dev}${v.motivo ? ' · ' + v.motivo : ''}</span></div>`}
      <div class="tarjeta recibo-tarj" style=${v.anulada ? 'opacity:.75' : ''}>
        ${v.anulada && html`<span class="sello">ANULADA</span>`}
        ${v.items.map(it => html`${fl(verQ(Math.abs(it.q), it.u) + ' × ' + it.n, D.m(it.q * (it.pLista != null ? it.pLista : it.p)))}${armadoTxt(it) && html`<span class="sub faint" style="margin-top:-4px;font-size:12.5px;line-height:1.4">${armadoTxt(it)}</span>`}${garantiaTxt(v, it) && html`<span class="sub faint" style="margin-top:-4px">${garantiaTxt(v, it)}</span>`}
          ${it.pLista != null && Math.abs(it.pLista - it.p) > 1e-9 && fl(it.promo ? 'Promo ' + it.promo : it.desc ? 'Descuento ' + it.desc + ' %' : 'Descuento', '−' + D.m(it.q * (it.pLista - it.p)), 'color:var(--in-text, var(--in));font-size:13px')}`)}
        ${v.descuento > 0 && fl('Ahorraste', D.m(v.descuento), 'color:var(--in-text, var(--in));font-weight:600')}
        ${v.imp > 0 && !v.impDesglose && fl(v.impTxt, D.m(v.imp), 'color:var(--muted);font-size:13px')}
        ${v.impDesglose && v.impDesglose.map(x => fl(x.r ? P.tax[0] + ' ' + x.r + ' % sobre ' + D.m(x.base) : 'Exento: ' + D.m(x.base), x.r ? D.m(x.imp) : '', 'color:var(--muted);font-size:13px'))}
        ${v.igtf > 0 && fl('IGTF 3 % (divisas)', D.m(v.igtf), 'color:var(--muted);font-size:13px')}
        ${v.prop > 0 && fl('Propina (aparte de la venta)', D.m(v.prop), 'color:var(--muted);font-size:13px')}
        <div class="fila recibo-tot"><span class="sub crece">Total</span><b class="num">${D.m(v.total)}</b></div>
        ${D.dual && html`<span class="sub num" style="text-align:right">${D.bs(v.total).map(x => x.t + (D.bs(v.total).length > 1 ? ' ' + x.n : '')).join(' · ')}${D.bs(v.total).length === 1 ? ' · tasa ' + nf2(D.tasaBs) : ''}</span>`}
        ${verPagos && html`<div class="recibo-pagos">${v.pagos.map(p => fl(p.m + (p.ref ? ' · Ref ' + p.ref : '') + (p.ok ? ' ✓' : ''), D.m(p.v), 'color:var(--muted);font-size:13px'))}
          ${v.vueltoSaldo > 0 && fl('Vuelto a favor del cliente', D.m(v.vueltoSaldo), 'color:var(--muted);font-size:13px')}
          ${vuelto && fl('Recibido ' + D.m(v.recibido) + ' · vuelto', vuelto, 'color:var(--muted);font-size:13px')}</div>`}
      </div>
      <div class="chips" style="justify-content:center;flex-wrap:wrap">
        ${!v.anulada && html`<button type="button" data-guia="recibo" class="btn2 chico suave-acc toca" onClick=${enviar}><${Icono} n="whatsapp" t=${16} />WhatsApp</button>`}
        ${!v.anulada && html`<button type="button" class="btn2 chico suave-acc toca" onClick=${() => imprimirTicket(v)}><${Icono} n="imprimir" t=${16} />Imprimir</button>`}
        ${!d.nueva && corregir && quedan && html`<button type="button" class="btn2 chico toca" onClick=${() => c(() => abrir('devolver', { vid: v.id }))}><${Icono} n="deshacer" t=${14} />Devolver</button>`}
        ${!d.nueva && corregir && html`<button type="button" class="btn2 chico rojo toca" onClick=${() => c(() => abrir('anular', { vid: v.id }))}>Anular</button>`}
      </div>`,
    pie: d.nueva ? html`<button type="button" class="btn toca" onClick=${() => c()}>Nueva venta</button>` : Pie2('Listo', () => c())
  })} />`;
}

// ---------- anular o devolver ----------
const MOTIVOS_ANULAR = ['Me equivoqué al cobrar', 'El cliente se arrepintió', 'Venta de prueba', 'Otro motivo'];
const MOTIVOS_DEV = ['Producto dañado', 'No le sirvió', 'Se equivocó de producto', 'Otro motivo'];
function Anular({ d, cerrar }) {
  const { S, D } = useApp();
  const v = S.ventas.find(x => x.id === d.vid);
  const [motivo, setMotivo] = useState(MOTIVOS_ANULAR[0]);
  if (!v) return null;
  return html`<${Hoja} titulo=${'¿Anular la venta #' + v.n + '?'} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<p style="margin:0;line-height:1.5">Deja de contar en la caja y en los reportes${v.fiado ? ', se quita de lo que debe el cliente' : ''} y lo vendido vuelve al inventario. Queda en el historial marcada como anulada.</p>
      <div class="tarjeta fila" style="background:var(--fill2);box-shadow:none"><span class="crece sub corta">${v.items.map(it => it.q + ' × ' + it.n).join(', ')}</span><b class="num">${D.m(v.total)}</b></div>
      <div class="campo"><span>¿Por qué?</span><${Chips} opciones=${MOTIVOS_ANULAR} valor=${motivo} onCambio=${setMotivo} /></div>`,
    pie: html`<button type="button" class="btn toca" style="background:var(--out)" onClick=${() => { anularVenta(v.id, motivo); c(() => avisar('Venta #' + v.n + ' anulada')); }}>Anular venta</button>${Pie2('Cancelar', () => c())}`
  })} />`;
}
function Devolver({ d, cerrar }) {
  const { S, D, tel } = useApp();
  const v = S.ventas.find(x => x.id === d.vid);
  const [q, setQ] = useState({});
  const [motivo, setMotivo] = useState(MOTIVOS_DEV[0]);
  const vv = v || { items: [], pagos: [], total: 0 };
  const max = it => it.q - ((vv.devuelto || {})[claveItem(it)] || 0);
  // Si el impuesto se cobró aparte, se devuelve en la misma proporción.
  const bruto = vv.items.reduce((a, it) => a + it.q * it.p, 0), factor = bruto ? vv.total / bruto : 1;
  const monto = D.redondo(vv.items.reduce((a, it) => a + (q[claveItem(it)] || 0) * it.p, 0) * factor);
  // Lo que se fió se descuenta de la deuda; el resto se devuelve en dinero (también combinado).
  const aDeuda = Math.min(monto, fiadoDe(vv)), enDinero = D.redondo(monto - aDeuda);
  const pv = vv.pagos.find(p => p.m !== 'Fiado');
  const fp = usePagos(enDinero, S.negocio.pays, pv && pv.m);
  if (!v) return null;
  const pon = (it, dd) => setQ(Object.assign({}, q, { [claveItem(it)]: Math.max(0, Math.min(max(it), (q[claveItem(it)] || 0) + dd)) }));
  const listo = c => {
    if (!monto) { avisar('Elige qué devuelven'); return; }
    if (enDinero > 0 && !fp.ok) { avisar('Reparte bien lo que devuelves'); return; }
    const pagos = enDinero > 0 ? fp.pagos() : [];
    devolver(v.id, q, pagos, motivo, monto);
    c(() => avisar(aDeuda && !enDinero ? 'Devuelto: se restó ' + D.m(aDeuda) + ' de lo que debe' : 'Devuelto · entrega ' + D.m(enDinero) + ' en ' + pagos.map(p => p.m).join(' + ') + (aDeuda ? ' y se restó ' + D.m(aDeuda) + ' de la deuda' : '')));
  };
  return html`<${Hoja} titulo=${'Devolver de la venta #' + v.n} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<span class="sub" style="margin-top:-6px">Marca lo que trae de vuelta. ${hora(v.t)} · ${v.pagos.map(p => p.m).join(' + ')}</span>
      <div class="tarjeta" style="background:var(--fill2);box-shadow:none;padding:4px 14px"><div class="lista">${v.items.map(it => { const mx = max(it), x = q[claveItem(it)] || 0; return html`<div class="item" key=${claveItem(it)} style=${{ opacity: mx ? 1 : 0.5 }}>
        <span class="crece" style="display:flex;flex-direction:column;gap:1px"><b style="font-size:14px;font-weight:600">${it.n}</b><span class="sub faint num">${mx ? 'Compró ' + it.q + (mx < it.q ? ' · quedan ' + mx : '') + ' · ' + D.m(it.p) + ' c/u' : 'Ya se devolvió todo'}</span></span>
        ${mx ? html`<span class="fila" style="gap:6px"><button type="button" class="icono-btn chico toca" aria-label=${'Uno menos de ' + it.n} onClick=${() => pon(it, -1)}><${Icono} n="menos1" t=${14} g=${2.6} /></button><b class="num" style="min-width:26px;text-align:center">${x}</b><button type="button" class="icono-btn chico toca" aria-label=${'Uno más de ' + it.n} onClick=${() => pon(it, 1)}><${Icono} n="mas1" t=${14} g=${2.6} /></button></span>` : null}
      </div>`; })}</div></div>
      ${aDeuda > 0 && html`<span class="sub">${enDinero ? D.m(aDeuda) + ' se restan de lo que debe (fue fiado).' : 'Fue fiado: lo devuelto se resta de lo que debe.'}</span>`}
      ${(enDinero > 0 || !monto) && fiadoDe(vv) < vv.total && fp.vista({ titulo: 'Cómo se le devuelve', desliza: tel, ayuda: 'Ej.: mitad efectivo, mitad transferencia' })}
      <div class="campo"><span>Motivo</span><${Chips} opciones=${MOTIVOS_DEV} valor=${motivo} onCambio=${setMotivo} chico /></div>
      ${monto > 0 && html`<div class="pila entra" style="gap:4px"><div class="fila"><span class="sub crece">A devolver</span><b class="num out" style="font-size:24px">${D.m(monto)}</b></div>
        ${D.dual && html`<span class="sub faint num" style="text-align:right">${D.st(monto)}</span>`}
        <span class="sub faint" style="line-height:1.45">El inventario vuelve a su lugar y queda en Registro y cierres con tu nombre. Mueve dinero: no se deshace.</span></div>`}`,
    pie: html`<button type="button" class=${'btn toca' + (monto ? ' rojo' : ' apagado')} onClick=${() => listo(c)}>${monto ? 'Devolver ' + D.m(monto) : 'Elige qué devuelven'}</button>`
  })} />`;
}

// ---------- gasto (nuevo o editar) ----------
function Gasto({ d, cerrar }) {
  const { S, D, P, tel, abrir } = useApp();
  const g0 = d.gid ? S.gastos.find(g => g.id === d.gid) : null;
  // El monto se escribe en la moneda de la forma de pago: con Pago Móvil, en bolívares.
  const mo = useMonto(g0 ? String(g0.otra || g0.v).replace('.', ',') : '', g0 ? (g0.otra ? 's' : 'p') : null);
  const [n, setN] = useState(g0 && g0.n !== g0.cat ? g0.n : '');
  const [cat, setCat] = useState(g0 ? g0.cat : 'Mercancía');
  const [despues, setDespuesRaw] = useState(g0 ? !g0.pagado : false);
  const [vence, setVence] = useState(g0 ? 0 : 7);
  // “Se repite”: al pagarlo, Orbe anota el siguiente por pagar (cada semana, cada 15 días o cada mes).
  const [rep, setRep] = useState(g0 && g0.rep || '');
  // “Lo pago después” no tiene forma de pago: el monto va en la moneda principal (salvo que se cambie con el botón).
  const fp = usePagos(m => mo.total(despues ? null : m), S.negocio.pays, g0 && g0.pagos ? g0.pagos[0].m : g0 && g0.m, undefined, mo);
  const forma = despues ? null : fp.m;
  const setDespues = v => { mo.seguir(v ? fp.m : null, v ? null : fp.m); setDespuesRaw(v); };
  const guardar = c => {
    const v = mo.total(forma); if (!v) { avisar('Escribe el monto'); return; }
    if (!despues && !fp.ok) { avisar('Falta repartir ' + D.m(fp.falta)); return; }
    const pagos = despues ? [] : fp.pagos();
    // Si se escribió en Bs, se guarda tal cual con su tasa: así el gasto en Bs es exactamente lo que se pagó.
    const orig = mo.original(forma);
    const g = Object.assign({ n: n.trim() || cat, cat, v, m: despues ? (g0 && g0.m) || S.negocio.pays[0] : pagos[0].m, pagos: despues ? null : pagos, pagado: !despues, vence: despues ? (vence ? Date.now() + vence * 86400000 : (g0 && g0.vence) || Date.now() + 7 * 86400000) : 0, rep: rep || undefined }, orig ? { otra: orig.otra, tasa: orig.tasa } : g0 && g0.otra ? { otra: undefined } : {});
    if (g0) { if (g0.pagado !== g.pagado) g.t = Date.now(); editarGasto(g0.id, g); c(() => avisar('Gasto cambiado')); return; }
    anotarGasto(g);
    c(() => avisar(despues ? 'Anotado en “Por pagar”' : 'Gasto guardado · ' + (orig && P.id === 'VE' ? 'Bs ' + new Intl.NumberFormat(P.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(orig.otra) : D.m(v))));
  };
  const borrar = c => c(() => abrir('confirmar', { deshacer: 'Gasto borrado', titulo: '¿Borrar este gasto?', texto: g0.n + ' · ' + D.m(g0.v) + '. Queda anotado en el registro de cambios.', boton: 'Sí, borrar', si: () => { borrarGasto(g0.id); avisar('Gasto borrado'); } }));
  return html`<${Hoja} titulo=${g0 ? 'Editar gasto' : 'Anotar gasto'} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`
      ${mo.campo(forma, { titulo: 'Monto' })}
      <div class="campo"><span>¿En qué?</span><${Chips} opciones=${conSimbolo(CATS)} valor=${cat} onCambio=${setCat} /></div>
      <label class="campo"><span>Nota (opcional)</span><input type="text" placeholder=${cat} value=${n} onInput=${e => setN(e.target.value)} /></label>
      <${Interruptor} on=${despues} onCambio=${setDespues} titulo="Lo pago después" sub="Orbe te avisa antes de que venza" />
      ${despues ? html`<div class="entra">${g0 && g0.vence && !vence ? html`<span class="sub" style="display:block;margin-bottom:8px">Vence el ${fechaCorta(g0.vence)}. Para cambiarlo, elige:</span>` : null}<${Chips} opciones=${VENCE} valor=${vence} onCambio=${setVence} calido=${() => true} /></div>` : null}
      <${Interruptor} on=${!!rep} onCambio=${v => setRep(v ? 'mes' : '')} titulo="Se repite" sub="Al pagarlo, se anota el siguiente" />
      ${rep ? html`<div class="entra"><${Chips} opciones=${FRECUENCIAS_GASTO} valor=${rep} onCambio=${setRep} /></div>` : null}
      ${despues ? null : fp.vista({ titulo: '¿Cómo lo pagaste?', desliza: tel, ayuda: 'Ej.: mitad efectivo, mitad ' + (S.negocio.pays[0] || 'transferencia') })}`,
    pie: html`<button type="button" class="btn toca" onClick=${() => guardar(c)}>${g0 ? 'Guardar cambios' : 'Guardar gasto'}</button>${g0 ? Pie2('Borrar gasto', () => borrar(c), 'rojo') : null}`
  })} />`;
}

// ---------- abono ----------
function Abono({ d, cerrar }) {
  const { S, D, tel } = useApp();
  const c0 = deudores().find(x => x.id === d.cid) || { n: '', deuda: 0 };
  const [parte, setParte] = useState(1);
  const mo = useMonto('');
  const fp = usePagos(m => parte === 'otro' ? Math.min(mo.total(m), c0.deuda) : D.redondo(c0.deuda * parte), S.negocio.pays, undefined, undefined, mo);
  const valor = fp.total;
  const listo = c => {
    if (!valor) { avisar('Escribe cuánto paga'); return; }
    if (!fp.ok) { avisar('Falta repartir ' + D.m(fp.falta)); return; }
    abonar(d.cid, fp.pagos());
    c(() => avisar(valor >= c0.deuda - 0.004 ? c0.n.split(' ')[0] + ' ya no debe nada' : c0.n.split(' ')[0] + ' abonó ' + D.m(valor)));
  };
  return html`<${Hoja} titulo="Anotar abono" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`
      <div class="fila"><b class="crece" style="font-size:16px">${c0.n}</b><span class="amber num" style="font-weight:600">Debe ${D.m(c0.deuda)}</span></div>
      <div class="campo"><span>¿Cuánto paga?</span><div class="rejilla-2">${[[1, 'Todo'], [0.5, 'La mitad'], [0.25, 'Una parte'], ['otro', 'Otro monto']].map(x => html`<button type="button" class=${'chip toca' + (parte === x[0] ? ' on' : '')} style="flex-direction:column;justify-content:center;gap:0;min-height:56px;color:var(--ink)" onClick=${() => setParte(x[0])}><span class="sub" style="font-weight:500">${x[1]}</span><b class="num">${x[0] === 'otro' ? (mo.txt ? D.m(parte === 'otro' ? valor : Math.min(mo.total(fp.m), c0.deuda)) : 'Escribir') : D.m(D.redondo(c0.deuda * x[0]))}</b></button>`)}</div></div>
      ${parte === 'otro' && mo.campo(fp.m, { titulo: 'Monto que paga', clase: 'entra' })}
      ${fp.vista({ titulo: '¿Cómo pagó?', desliza: tel, equivalente: parte !== 'otro' })}`,
    pie: html`<button type="button" class=${'btn toca' + (valor && fp.ok ? '' : ' apagado')} onClick=${() => listo(c)}>Anotar abono de ${D.m(valor)}</button>`
  })} />`;
}

// ---------- recordar ----------
function Recordar({ d, cerrar }) {
  const { S, D } = useApp();
  const c0 = deudores().find(x => x.id === d.cid) || { n: '', deuda: 0 };
  const texto = 'Hola ' + c0.n.split(' ')[0] + ', te escribe ' + S.negocio.nombre + '. Te recuerdo que tienes pendiente ' + D.m(c0.deuda) + (D.dual ? ' (' + D.st(c0.deuda) + ')' : '') + '.\nPuedes pagar por ' + S.negocio.pays.slice(0, 2).join(' o ') + '. ¡Gracias!';
  return html`<${Hoja} titulo="Recordar pago" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`
      <div style="border-radius:20px;background:#0e1f1a;padding:16px;display:flex;flex-direction:column;gap:8px">
        <span style="font-size:12px;color:#7ff0c3;font-weight:600">Mensaje listo para ${c0.n}${c0.tel ? ' · ' + c0.tel : ''}</span>
        <span class="entra" style="align-self:flex-end;max-width:90%;border-radius:16px 16px 4px 16px;background:#005c4b;color:#e9fef6;padding:10px 12px;font-size:14px;line-height:1.45;white-space:pre-line">${texto}</span>
      </div>
      <span class="sub" style="line-height:1.45">Se abre WhatsApp con el mensaje escrito. Más adelante se podrá enviar solo.</span>`,
    pie: html`<button type="button" class="btn wa toca" onClick=${() => { abrirWA(c0.tel, texto); c(() => avisar('Mensaje listo en WhatsApp')); }}>Abrir WhatsApp</button>`
  })} />`;
}

// ---------- recordar a todos los que deben ----------
// WhatsApp no deja mandar a varios a la vez: Orbe escribe cada mensaje y se envían uno por uno, con un toque cada uno.
const textoRecordar = (S, D, c0) => 'Hola ' + c0.n.split(' ')[0] + ', te escribe ' + S.negocio.nombre + '. Te recuerdo que tienes pendiente ' + D.m(c0.deuda) + (D.dual ? ' (' + D.st(c0.deuda) + ')' : '') + '.\nPuedes pagar por ' + S.negocio.pays.slice(0, 2).join(' o ') + '. ¡Gracias!';
function RecordarTodos({ cerrar }) {
  const { S, D } = useApp();
  const lista = deudores().filter(x => x.deuda > 0.004).sort((a, b) => b.deuda - a.deuda);
  const conTel = lista.filter(x => x.tel), sinTel = lista.filter(x => !x.tel);
  const [hechos, setHechos] = useState({});
  const enviar = x => { abrirWA(x.tel, textoRecordar(S, D, x)); setHechos(h => Object.assign({}, h, { [x.id]: 1 })); };
  const sig = conTel.find(x => !hechos[x.id]), n = Object.keys(hechos).length;
  return html`<${Hoja} titulo="Recordar a todos" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<span class="sub" style="line-height:1.45">Cada mensaje ya está escrito con lo que debe. WhatsApp se abre uno por uno: lo envías y vuelves aquí para el siguiente.</span>
      ${conTel[0] && html`<div style="border-radius:20px;background:#0e1f1a;padding:14px;display:flex;flex-direction:column;gap:8px">
        <span style="font-size:12px;color:#7ff0c3;font-weight:600">Así le llega a ${(sig || conTel[0]).n.split(' ')[0]}</span>
        <span style="align-self:flex-end;max-width:92%;border-radius:16px 16px 4px 16px;background:#005c4b;color:#e9fef6;padding:10px 12px;font-size:13.5px;line-height:1.45;white-space:pre-line">${textoRecordar(S, D, sig || conTel[0])}</span></div>`}
      <div class="tarjeta" style="box-shadow:none;background:var(--fill2);padding:4px 14px"><div class="lista">${conTel.map(x => html`<div class="item" key=${x.id} style="gap:10px">
        <span class="crece" style="display:flex;flex-direction:column;min-width:0"><b class="corta">${x.n}</b><span class="sub num">${D.m(x.deuda)}</span></span>
        ${hechos[x.id] ? html`<span class="pildora t-ver"><${Icono} n="check" t=${12} g=${2.8} />Enviado</span>` : html`<button type="button" class="btn2 chico verde toca" onClick=${() => enviar(x)}><${Icono} n="movil" t=${14} />Enviar</button>`}
      </div>`)}</div></div>
      ${sinTel.length > 0 && html`<span class="sub faint" style="line-height:1.45">${sinTel.length === 1 ? sinTel[0].n + ' no tiene' : sinTel.length + ' clientes no tienen'} teléfono: agrégalo en su ficha para poder recordarle.</span>`}
      ${!lista.length && html`<p class="vacio">Nadie te debe. ¡Todo al día!</p>`}`,
    pie: sig ? html`<button type="button" class="btn wa toca" onClick=${() => enviar(sig)}>${n ? 'Enviar al siguiente' : 'Empezar con ' + sig.n.split(' ')[0]} (${n + 1} de ${conTel.length})</button>`
      : html`<button type="button" class="btn2 toca" style="min-height:50px;border-radius:25px" onClick=${() => c(() => n && avisar('Listo: recordaste a ' + n + (n === 1 ? ' cliente' : ' clientes')))}>Listo</button>`
  })} />`;
}

// ---------- cierre del día ----------
function Cierre({ d, cerrar }) {
  const { S, P, D, puede, abrir } = useApp();
  // Dos modos: cierre del día (todo el día) o cierre de turno (desde el turno anterior, con lo que este dejó en la caja).
  const turno = !!d.turno, tu = turnoActual();
  const hoy0 = inicioDia(Date.now()), desde = turno ? tu.desde : hoy0;
  const r0 = resumen(desde, Date.now() + 1, '');
  // Lo que entró: ventas y abonos de clientes, por forma de pago (los de órdenes, apartados y cuotas ya vienen en el resumen).
  const porPago = Object.assign({}, r0.porPago);
  S.abonos.filter(a => a.t >= desde && !abonoGenera(a)).forEach(a => pagosDeAbono(a).forEach(p => { porPago[p.m] = (porPago[p.m] || 0) + p.v; }));
  const r = Object.assign({}, r0, { porPago });
  // El efectivo esperado suma el fondo, los ingresos y los ajustes, y resta retiros y gastos pagados en efectivo.
  const caja = turno ? cajaEntre(tu.desde, Date.now() + 1, tu.base) : cajaEntre(hoy0, Date.now() + 1);
  const esp = k => D.redondo(esEfectivo(k) ? (caja.esperado[k] || 0) : (r.porPago[k] || 0));
  const gastosHoy = gastosEntre(desde, Date.now() + 1).reduce((a, g) => a + g.v, 0);
  const metodos = Object.keys(r.porPago).concat(Object.keys(caja.esperado).filter(k => esEfectivo(k) && Math.abs(caja.esperado[k]) > 0.004)).filter((k, i, a) => a.indexOf(k) === i && k !== 'Fiado' && k !== 'Saldo a favor');
  const efectivos = metodos.filter(esEfectivo), digitales = metodos.filter(k => !esEfectivo(k)).sort((a, b) => r.porPago[b] - r.porPago[a]);
  const [contado, setContado] = useState(() => { const o = {}; metodos.forEach(k => { o[k] = esp(k); }); return o; });
  // Cada efectivo se cuenta en su moneda: en Venezuela, “Efectivo Bs” en bolívares; “Efectivo €” en euros.
  const fmt2 = new Intl.NumberFormat(P.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const enSu = k => { const mon = monedaEfectivo(P, k); return { mon, a: v => mon.eur ? D.aEur(v) : mon.otra ? D.aOtra(v, tasaMetodo(k)) : v, de: x => mon.eur ? D.deEur(x) : mon.otra ? D.deOtra(x, tasaMetodo(k)) : x, ver: x => mon.otra ? mon.s + ' ' + fmt2.format(x) : D.m(x) }; };
  const [texto, setTexto] = useState(() => { const o = {}; efectivos.forEach(k => { const e = enSu(k); o[k] = String(Math.round(e.a(esp(k)) * 100) / 100).replace('.', ','); }); return o; });
  // Al cerrar un turno: cuánto se queda en la caja para el siguiente (de entrada, el fondo con que se empezó).
  const fondoDe = k => { const x = caja.partes[k] || {}; return D.redondo((x.base || 0) + (x.fondo || 0)); };
  const [deja, setDeja] = useState(() => { const o = {}; efectivos.forEach(k => { o[k] = Math.max(0, Math.min(fondoDe(k), esp(k))); }); return o; });
  const ponContado = (k, vMain, txt) => { setContado(cc => Object.assign({}, cc, { [k]: Math.max(0, D.redondo(vMain)) })); setTexto(tt => Object.assign({}, tt, { [k]: txt != null ? txt : String(Math.round(enSu(k).a(Math.max(0, vMain)) * 100) / 100).replace('.', ',') })); };
  // Contar por billetes.
  const [billetes, setBilletes] = useState({});
  const [abierto, setAbierto] = useState('');
  const contarBillete = (k, b, dd) => {
    const bk = Object.assign({}, billetes[k] || {}); bk[b] = Math.max(0, (bk[b] || 0) + dd);
    const suma = Object.keys(bk).reduce((a, x) => a + Number(x) * bk[x], 0);
    setBilletes(Object.assign({}, billetes, { [k]: bk }));
    ponContado(k, enSu(k).de(suma));
  };
  const dif = D.redondo(efectivos.reduce((a, k) => a + (contado[k] - esp(k)), 0));
  const totalDigital = digitales.reduce((a, k) => a + r.porPago[k], 0);
  const estado = df => Math.abs(df) < 0.005 ? ['Cuadra', 't-ver'] : df < 0 ? ['Faltan ' + D.m(-df), 't-amb'] : ['Sobran ' + D.m(df), 't-azu'];
  const cifras = [puede('ganancias') ? ['Ganancia', D.m(r.ganancia), 'var(--in)'] : ['Ventas', String(r.n), 'var(--ink)'], ['Fiado', D.m(r.fiado), 'var(--amber)'], ['Gastos', D.m(gastosHoy), 'var(--out)']];
  return html`<${Hoja} titulo=${turno ? 'Cerrar turno' : 'Cierre del día'} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`
      <div class="cierre-resumen" data-guia="cierre-resumen">
        <span class="sub">${turno ? 'Vendido en este turno · desde las ' + hora(inicioVisible(desde)) : 'Vendido hoy'} · ${r.n} ${r.n === 1 ? 'venta' : 'ventas'}</span>
        <b class="num cierre-total">${D.m(r.total)}</b>
        ${D.dual && html`<span class="sub num">${D.s(r.total)}</span>`}
        ${Math.abs(r.abonosOrden) > 0.004 && html`<span class="sub num">Incluye ${D.m(r.abonosOrden)} de abonos (órdenes, apartados y cuotas)</span>`}
        <div class="cierre-cifras">${cifras.map(k => html`<div><span class="sub">${k[0]}</span><b class="num" style=${{ color: k[2] }}>${k[1]}</b></div>`)}</div>
      </div>

      ${efectivos.length > 0 && html`<div class="cierre-seccion" data-guia="cierre-contar"><span class="cierre-tit"><${Icono} n="billete" t=${15} />Cuenta el efectivo</span>
        ${efectivos.map(k => { const ek = esp(k), df = D.redondo(contado[k] - ek), e = enSu(k), bk = billetes[k] || {}, est = estado(df), x = caja.partes[k] || {};
          const det = [x.base ? 'dejaron ' + D.m(x.base) : '', x.fondo ? 'fondo ' + D.m(x.fondo) : '', x.ventas ? 'ventas ' + D.m(x.ventas) : '', x.ingresos ? 'ingresos ' + D.m(x.ingresos) : '', x.retiros ? 'retiros −' + D.m(x.retiros) : '', x.gastos ? 'gastos −' + D.m(x.gastos) : '', x.ajustes ? 'turnos ' + D.m(x.ajustes) : ''].filter(Boolean);
          return html`<div class="cierre-efectivo" key=${k}>
          <div class="fila" style="gap:8px"><b class="crece" style="font-size:15px">${k}</b><span class=${'pildora ' + est[1]}>${est[0]}</span></div>
          <span class="sub num">Esperado ${e.ver(e.a(ek))}${e.mon.otra ? ' · ' + D.m(ek) : ''}</span>
          ${det.length > 1 && html`<span class="sub faint num" style="font-size:12px;margin-top:-6px">${det.join(' · ')}</span>`}
          <div class="cierre-contador">
            <button type="button" class="icono-btn toca" aria-label=${'Contar menos en ' + k} onClick=${() => ponContado(k, contado[k] - (e.mon.otra ? e.de(billetesDe(e.mon.cod)[1]) : D.paso))}><${Icono} n="menos1" t=${16} g=${2.6} /></button>
            <label class="cierre-monto"><span class="sub">${e.mon.otra ? e.mon.s : P.s}</span><input class="num" type="text" inputmode="decimal" autocomplete="off" aria-label=${'Contado en ' + k} value=${texto[k]} onInput=${ev => ponContado(k, e.de(numero(ev.target.value)), ev.target.value)} /></label>
            <button type="button" class="icono-btn toca" aria-label=${'Contar más en ' + k} onClick=${() => ponContado(k, contado[k] + (e.mon.otra ? e.de(billetesDe(e.mon.cod)[1]) : D.paso))}><${Icono} n="mas1" t=${16} g=${2.6} /></button>
          </div>
          ${e.mon.otra && html`<span class="sub num" style="text-align:center">= ${D.m(contado[k])}</span>`}
          <button type="button" class=${'btn2 chico toca' + (abierto === k ? ' acento' : '')} style="align-self:center" onClick=${() => setAbierto(abierto === k ? '' : k)}>${abierto === k ? 'Listo' : 'Contar billetes de ' + e.mon.s}</button>
          ${abierto === k && html`<div class="billetes entra">${billetesDe(e.mon.cod).map(b => html`<div class="billete"><span class="num">${e.mon.s} ${b.toLocaleString(P.loc)}</span><span class="fila" style="gap:4px"><button type="button" class="icono-btn chico toca" style="width:30px;height:30px" aria-label=${'Un billete menos de ' + b} onClick=${() => contarBillete(k, b, -1)}><${Icono} n="menos1" t=${12} g=${2.6} /></button><b class="num" style="min-width:22px;text-align:center">${bk[b] || 0}</b><button type="button" class="icono-btn chico toca" style="width:30px;height:30px" aria-label=${'Un billete más de ' + b} onClick=${() => contarBillete(k, b, 1)}><${Icono} n="mas1" t=${12} g=${2.6} /></button></span></div>`)}</div>`}
        </div>`; })}
      </div>`}

      ${digitales.length > 0 && html`<div class="cierre-seccion" data-guia="cierre-digital"><span class="cierre-tit"><${Icono} n="check" t=${15} />Digital, ya confirmado</span>
        <div class="cierre-digital">${digitales.map(k => html`<div class="fila" key=${k}><span class="simb"><${Icono} n=${simbolo(k)} t=${13} g=${2.2} /></span><span class="crece corta">${k}</span><b class="num">${D.m(r.porPago[k])}</b></div>`)}
          <div class="fila cierre-suma"><span class="crece">Total digital</span><b class="num">${D.m(totalDigital)}</b></div></div>
      </div>`}

      ${metodos.length ? null : html`<p class="vacio">${turno ? 'Todavía no hay movimientos en este turno.' : 'Todavía no hay ventas hoy.'}</p>`}
       ${efectivos.length > 0 && html`<div data-guia="cierre-resultado" class=${'cierre-resultado ' + (Math.abs(dif) < 0.005 ? 'ok' : 'mal')}><${Icono} n=${Math.abs(dif) < 0.005 ? 'check' : 'alerta'} t=${18} /><span class="crece">${Math.abs(dif) < 0.005 ? 'La caja cuadra' : (dif < 0 ? 'Faltan ' : 'Sobran ') + D.m(Math.abs(dif)) + ' en efectivo'}</span></div>`}
      ${turno && efectivos.length > 0 && html`<div class="cierre-seccion"><span class="cierre-tit"><${Icono} n="candado" t=${15} />Se queda en la caja para el siguiente turno</span>
        ${efectivos.map(k => { const e = enSu(k); return html`<div class="cierre-efectivo" key=${'d' + k}><div class="fila" style="gap:8px"><b class="crece" style="font-size:14px">${k}</b>
          <div class="chips">${[['Todo', contado[k]], ['El fondo', Math.min(fondoDe(k), contado[k])], ['Nada', 0]].map(o => html`<button type="button" class=${'chip chico toca' + (Math.abs((deja[k] || 0) - o[1]) < 0.005 ? ' on' : '')} onClick=${() => setDeja(Object.assign({}, deja, { [k]: D.redondo(o[1]) }))}>${o[0]}</button>`)}</div></div>
          <span class="sub num">Deja ${e.ver(deja[k] || 0)} · entrega ${e.ver(Math.max(0, contado[k] - (deja[k] || 0)))}</span></div>`; })}
      </div>`}`,
    pie: turno ? html`<button type="button" class="btn toca" data-guia="cierre-listo" onClick=${() => { const dejaOk = {}; efectivos.forEach(k => { dejaOk[k] = Math.min(deja[k] || 0, contado[k]); }); const esperado = {}; efectivos.forEach(k => { esperado[k] = esp(k); }); const cont = {}; efectivos.forEach(k => { cont[k] = contado[k]; }); const t = cerrarTurno(cont, dejaOk, esperado); c(() => { avisar('Turno ' + t.n + ' cerrado' + (Math.abs(dif) < 0.005 ? ': todo cuadra' : ' con ' + (dif < 0 ? 'faltante' : 'sobrante') + ' de ' + D.m(Math.abs(dif)))); abrir('caja'); }); }}>Cerrar turno</button>`
      : html`<button type="button" class="btn toca" data-guia="cierre-listo" onClick=${() => { const turnos = S.turnos.filter(x => x.hasta >= hoy0).map(x => ({ n: x.n, por: x.por, desde: x.desde, hasta: x.hasta, dif: Object.keys(x.dif || {}).reduce((a, k) => a + x.dif[k], 0) })); const movs = cajaEntre(hoy0, Date.now() + 1).partes; const z = cerrarDia(contado, { total: r.total, ganancia: r.ganancia, dif, billetes, porPago: r.porPago, turnos, caja: movs }); c(() => { avisar(dif === 0 ? 'Día cerrado. Todo cuadra' : 'Día cerrado con ' + (dif < 0 ? 'faltante' : 'sobrante') + ' de ' + D.m(Math.abs(dif))); abrir('cierreZ', { id: z.id }); }); }}>Cerrar el día</button>
      ${S.cierres.length > 0 && Pie2('Cierres anteriores', () => c(() => abrir('cierres')))}`
  })} />`;
}

// ---------- producto o servicio ----------
// Número para un campo de texto, con coma decimal (así “3,125” no se lee como tres mil).
const coma = n => String(n == null ? '' : n).replace('.', ',');
// Tipos de lo que se agrega. Solo salen los que la cuenta usa (y el del producto que se edita).
// Se eligen tres: Producto, Servicio y Producto elaborado (lo que se hace con otros productos).
// “Por peso o por partes” es un interruptor dentro de Producto (tipo “peso”) y “Se arma a la medida”, uno dentro
// de Producto elaborado (tipo “per”, el personalizado de siempre). Lo guardado no cambia.
function tiposProd(T, p0) {
  const t = [T.inv && 'prod', (T.mod('servicios') || !T.inv) && 'svc', (T.inv || T.mod('personalizados')) && 'elab'].filter(Boolean);
  const t0 = p0 && vistaTipo(tipoDe(p0, T));
  return t0 && !t.includes(t0) ? t.concat([t0]) : t;
}
const vistaTipo = k => k === 'peso' ? 'prod' : k === 'per' ? 'elab' : k;
// Las piezas y los extras ya no son un tipo aparte: son un producto o servicio normal con su interruptor.
function tipoDe(p, T) { return p.per ? 'per' : llevaDe(p) ? 'elab' : !T.inv || p.q == null ? 'svc' : p.u ? 'peso' : 'prod'; }
// Ejemplos con los productos del propio negocio.
function ejemplosProd(S, T) {
  const ps = (S.productos || []).filter(p => !p.borrado), de = fn => { const p = ps.find(fn); return p ? p.n : ''; };
  return { prod: de(p => T.inv && p.q != null && !p.u && !p.per && !p.pz && !p.ex), peso: de(p => p.u && !p.per), svc: de(p => (!T.inv || p.q == null) && !p.per), elab: de(p => p.per || llevaDe(p)) };
}
function textosTipo(T, ej) {
  const con = (t, e) => e ? t + '. Ej.: ' + e : t;
  return {
    prod: { n: 'Producto', sub: con('Lo compras y lo vendes', ej.prod), ic: 'caja', tono: 'tono-vio' },
    svc: { n: 'Servicio', sub: con(T.inv ? 'No se cuenta en inventario' : 'Con su precio y lo que dura', ej.svc || (T.inv ? 'Delivery' : '')), ic: 'llave', tono: 'tono-azu' },
    elab: { n: 'Producto elaborado', sub: con('Lo haces con otros productos', ej.elab || 'Torta personalizada'), ic: 'lapiz', tono: 'tono-amb' }
  };
}

function Producto({ d, cerrar }) {
  const { S, D, T, P, abrir, tel, elegirLleva } = useApp();
  const p0 = S.productos.find(p => p.id === d.pid) || null;
  // Al volver de elegir “Lo que lleva” la ficha sigue como se dejó (borrador), con lo elegido.
  const B = d.borrador || null, de = (k, x) => B && k in B ? B[k] : x;
  // Foto del producto: se toma con la cámara o se elige; se guarda recortada en cuadrado y pequeña.
  const [foto, setFoto] = useState(de('foto', p0 && p0.foto || d.foto || ''));
  const [latido, setLatido] = useState(false);
  const elegirFoto = async e => {
    const a = e.target.files && e.target.files[0]; e.target.value = '';
    if (!a) return;
    if (!/^image\//.test(a.type)) { avisar('Elige una imagen (foto, PNG o JPG)'); return; }
    try { setFoto(await achicarImagen(a, 360, true, 0.82)); setLatido(true); setTimeout(() => setLatido(false), 380); } catch (er) { avisar('No pude abrir esa imagen'); }
  };
  const [f, setF] = useState(B ? B.f : p0 ? { n: p0.n, p: coma(p0.p), c: coma(p0.c), q: p0.q == null ? '' : coma(p0.q), min: coma(p0.min), dur: p0.dur || 60, cod: p0.cod || '', usd: p0.usd ? String(p0.usd).replace('.', ',') : '' } : { n: d.n || '', p: '', c: '', q: d.q != null ? coma(d.q) : '', min: '', dur: 60, cod: d.cod || '', usd: '' });
  const [enDolar, setEnDolar] = useState(de('enDolar', !!(p0 && p0.usd)));
  // Garantía en meses (electrodomésticos, repuestos, equipos).
  const [gar, setGar] = useState(de('gar', p0 && p0.gar || 0));
  const [otraDur, setOtraDur] = useState(() => de('otraDur', !!(p0 && p0.dur && ![15, 30, 45, 60, 90, 120].includes(p0.dur))));
  // Impuesto del producto: general, una tasa reducida del país o exento.
  const [imp, setImp] = useState(de('imp', p0 && p0.imp != null ? p0.imp : 'gen'));
  // Grupo: uno de los que hay o uno nuevo escrito aquí mismo.
  const [grupo, setGrupo] = useState(de('grupo', p0 ? p0.g || '' : d.g || ''));
  const [grupoNuevo, setGrupoNuevo] = useState(de('grupoNuevo', null));
  // Se vende por unidad o por peso o medida (kilo, gramo, litro, metro); y puede tener variantes (talla, color…).
  const [u, setU] = useState(de('u', p0 && p0.u ? p0.u : ''));
  // En una tienda, un servicio (mano de obra, instalación, revisión…) no lleva existencia.
  const [svc, setSvc] = useState(de('svc', p0 ? T.inv && p0.q == null : !!d.svc));
  const inv = T.inv && !svc;
  // Personalizados: el producto que se arma a la medida (per), una pieza que lleva (pz) o un extra (ex).
  const [rolP, setRolP] = useState(de('rolP', p0 ? (p0.per ? 'per' : p0.pz ? 'pz' : p0.ex ? 'ex' : '') : d.rolP || ''));
  const esPer = rolP === 'per';
  const [vars, setVars] = useState(() => B ? B.vars : (p0 && p0.vars ? p0.vars : []).map(v => ({ id: v.id, n: v.n, q: v.q != null ? String(v.q).replace('.', ',') : '', p: v.p ? String(v.p).replace('.', ',') : '', cod: v.cod || '' })));
  const ponVar = (i, o) => setVars(vs => vs.map((v, k) => k === i ? Object.assign({}, v, o) : v));
  const nuevaVar = n => ({ id: 'v' + Math.random().toString(36).slice(2, 8), n: n || '', q: '', p: '', cod: '' });
  const [crearTC, setCrearTC] = useState(false), [unaPorUna, setUnaPorUna] = useState(false);
  const gen = S.negocio.taxGen != null ? S.negocio.taxGen : P.tax[1];
  const opcionesImp = [{ v: 'gen', n: 'General ' + gen + ' %' }].concat((P.red || []).filter(r => r > 0).map(r => ({ v: r, n: r + ' %' })), [{ v: 0, n: 'Exento' }]);
  const pon = o => setF(x => Object.assign({}, x, o));
  // Lo poco usado va plegado en “Más opciones”; se abre solo si el producto ya usa algo de ahí.
  // Lo que lleva (harina, huevos…): [{ k, q }]. Su costo se calcula solo y al venderlo baja del inventario.
  const [ll] = useState(de('ll', (llevaDe(p0) || []).slice()));
  const [masOp, setMasOp] = useState(de('masOp', !!(svc || grupo || vars.length || f.cod || gar || ll.length)));
  // Qué es: se pregunta primero y decide qué campos salen (así la ficha queda corta).
  const tipos = tiposProd(T, p0);
  const tipo0 = p0 ? tipoDe(p0, T) : d.rolP === 'per' ? 'per' : d.svc ? 'svc' : d.cod && T.inv ? 'prod' : tipos.length === 1 ? tipos[0] : null;
  const [tipo, setTipo] = useState(de('tipo', tipo0));
  const elegir = k => {
    // Sin inventario, un producto elaborado solo puede armarse a la medida.
    const t = k === 'elab' && !T.inv ? 'per' : k;
    setTipo(t); setSvc(t === 'svc' && T.inv); setU('');
    // Al pasar a otro tipo se conserva si era pieza o extra (sale como interruptor); un producto elaborado no lo es.
    setRolP(t === 'per' ? 'per' : t === 'elab' || rolP === 'per' ? '' : rolP === 'pz' && t === 'svc' && T.inv ? 'ex' : rolP === 'ex' && t !== 'svc' && T.inv ? 'pz' : rolP);
  };
  // Interruptores dentro del tipo: Producto “por peso o por partes” y Producto elaborado “se arma a la medida”.
  const ponMedida = on => { setTipo(on ? 'peso' : 'prod'); setU(on ? (u || 'kg') : ''); };
  const ponArma = on => { setTipo(on ? 'per' : 'elab'); setRolP(on ? 'per' : ''); };
  const ej = ejemplosProd(S, T), TP = textosTipo(T, ej);
  // Más opciones: una fila por opción; se abre solo la que se toca.
  const [abre, setAbre] = useState(de('abre', ''));
  const tocar = k => setAbre(abre === k ? '' : k);
  const resumenMas = ['grupo', inv && tipo !== 'elab' && (!u || FRACCIONES[u]) && (T.mod('variantes') || vars.length) && 'variantes', inv && 'código', (T.mod('garantia') || gar > 0) && 'garantía', foto && 'foto'].filter(Boolean).join(' · ').replace(/^./, x => x.toUpperCase());
  // Argentina: el precio se puede atar al dólar y se recalcula solo cuando cambia la tasa.
  const atable = D.dual && P.id !== 'VE', usd = numero(f.usd);
  // Lo que lleva: el producto elaborado (receta fija). Su costo se calcula solo con lo que lleva.
  const conLleva = tipo === 'elab', llOk = conLleva ? ll : [], costoLl = costoLleva(llOk, S.productos);
  const p = enDolar && atable ? D.bonito(usd * D.tasa) : numero(f.p), co = conLleva ? costoLl : numero(f.c);
  // “+ Agregar”: se elige con la pantalla de Pedido; la ficha se cierra y vuelve igual, con lo elegido.
  // De vuelta de elegir: la fila “Lo que lleva” queda a la vista.
  useEffect(() => { if (!B) return; const t = setTimeout(() => { const el = document.querySelector('[data-guia=lleva]'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 420); return () => clearTimeout(t); }, []);
  const elegirLl = c => {
    const borrador = { foto, f, enDolar, gar, otraDur, imp, grupo, grupoNuevo, u, svc, rolP, vars, tipo, masOp, abre };
    const volver = l => abrir('producto', Object.assign({}, d, { borrador: Object.assign(borrador, { ll: l }) }));
    c(() => elegirLleva({ pid: p0 ? p0.id : '', n: f.n.trim(), ll: llOk, onListo: volver, onVolver: () => volver(llOk) }));
  };
  const guardar = c => {
    if (!f.n.trim() || (!p && !esPer)) { avisar('Escribe el nombre y el precio'); return; }
    if (conLleva && !llOk.length) { avisar('Agrega lo que lleva'); return; }
    const cod = f.cod.trim();
    const otroCon = cod && listaProductos().find(x => mismoCodigo(x.cod, cod) && (!p0 || x.id !== p0.id));
    if (otroCon) { avisar('Ese código ya lo tiene ' + otroCon.n); return; }
    const varsOk = vars.filter(v => v.n.trim()).map(v => Object.assign({ id: v.id, n: v.n.trim(), q: T.inv ? (u ? numero(v.q) : Math.round(numero(v.q))) : null }, numero(v.p) > 0 ? { p: numero(v.p) } : {}, v.cod.trim() ? { cod: v.cod.trim() } : {}));
    const codRep = varsOk.find(v => v.cod && (mismoCodigo(v.cod, cod) || varsOk.some(w => w !== v && mismoCodigo(w.cod, v.cod)) || listaProductos().some(x => (!p0 || x.id !== p0.id) && (mismoCodigo(x.cod, v.cod) || (x.vars || []).some(w => mismoCodigo(w.cod, v.cod))))));
    if (codRep) { avisar('El código de ' + codRep.n + ' ya lo tiene otro producto o variante'); return; }
    const cant = x => u ? Math.round(numero(x) * 1000) / 1000 : Math.round(numero(x));
    const pid = guardarProducto({ id: p0 ? p0.id : undefined, n: f.n.trim(), ab: iniciales2(f.n.trim()), p, c: co, per: esPer ? 1 : undefined, pz: rolP === 'pz' ? 1 : undefined, ex: rolP === 'ex' ? 1 : undefined, q: inv && !esPer ? (varsOk.length ? varsOk.reduce((a2, v) => a2 + (v.q || 0), 0) : llOk.length ? (p0 && p0.q != null ? p0.q : 0) : cant(f.q)) : null, min: inv && !llOk.length ? cant(f.min) : 0, ll: llOk.length ? llOk : undefined, u: inv && u ? u : undefined, vars: inv && varsOk.length ? varsOk : undefined, dur: tipo === 'svc' ? Math.max(0, Math.round(Number(f.dur) || 0)) : 0, cod, usd: enDolar && atable ? usd : 0, imp: imp === 'gen' ? undefined : imp, foto, gar: gar || 0, g: grupoNuevo && grupoNuevo.trim() ? guardarGrupo({ n: grupoNuevo.trim() }) : grupo });
    // Si se creó desde el escáner, se vuelve a él con el producto ya reconocido. Con la guía, termina en “¡Listo!”.
    const conGuia = guia != null;
    if (conGuia) terminarGuia('producto');
    c(() => { if (conGuia) { abrir('productoListo', { pid }); return; } avisar('Guardado: ' + f.n.trim()); if (d.escaner && cod) abrir('escaner', Object.assign({}, d.escaner, { mostrar: cod })); });
  };
  const borrar = c => c(() => abrir('confirmar', { deshacer: 'Producto borrado', titulo: '¿Borrar ' + p0.n + '?', texto: 'Ya no sale para vender ni en el inventario. Las ventas que tuvo se quedan en los reportes.', boton: 'Sí, borrar', si: () => { borrarProducto(p0.id); avisar('Borrado: ' + p0.n); } }));
  // Guía en vivo: ilumina cada campo y avanza cuando la persona lo llena. Se adapta al tipo y a las funciones encendidas.
  const [guia, setGuia] = useState(null);
  const conTipoG = useRef(false);
  const empezar = () => { conTipoG.current = !tipo && tipos.length > 1; setGuia(0); };
  useEffect(() => { const f2 = e => { if (e.detail === 'producto') empezar(); }; window.addEventListener('orbe-guiame', f2); return () => window.removeEventListener('orbe-guiame', f2); });
  const [invita] = useState(() => !p0 && vecesGuia('producto') < 2);
  useEffect(() => { if (invita) contarGuia('producto'); }, []);
  const extra = !tipo || tipo === 'svc' || tipo === 'per' ? null : T.mod('garantia') ? 'garantia' : inv && tipo !== 'elab' && (!u || FRACCIONES[u]) && T.mod('variantes') ? 'variantes' : inv && T.mod('escaner') ? 'codigo' : null;
  const base = tipos[0], nombreEj = (tipo && ej[tipo]) || ej[base] || (T.inv ? 'Arroz 1 kg' : 'Corte de cabello'), otra = D.dual ? (P.id === 'VE' ? 'los bolívares' : 'la otra moneda') : '';
  const pasosG = guia == null ? [] : [
    conTipoG.current && { sel: tipo ? null : '[data-guia=tipo-' + base + ']', titulo: '¿Qué vas a agregar?', texto: 'Empecemos por algo que vendes todos los días. Toca “' + TP[base].n + '”.', espera: true, toca: true, ok: !!tipo, boton: 'Toca la opción' },
    { sel: '[data-guia=nombre]', titulo: 'El nombre', texto: 'Como lo dices en el mostrador, para encontrarlo rápido al vender. Ej.: “' + nombreEj + '”. La foto es opcional.', espera: true, ok: !!f.n.trim() },
    esPer ? { sel: '[data-guia=precio]', titulo: 'Precio mínimo', texto: 'Es opcional: al venderlo, Orbe suma las piezas y los extras y te sugiere el precio.' }
      : { sel: '[data-guia=precio]', titulo: 'Precio y costo', texto: 'Escribe el precio' + (otra ? '; Orbe calcula ' + otra + ' con la tasa del día' : '') + '. ' + (p > 0 && co > 0 ? 'Con ese costo ganas ' + D.m(p - co) + ' por cada uno.' : 'El costo es opcional: con él, Orbe te dice cuánto ganas.'), espera: true, ok: p > 0 },
    tipo === 'per' && { sel: '[data-guia=tipo-info]', titulo: 'Se arma al venderlo', texto: 'Al tocarlo en ' + (T.vender || 'Vender') + ' eliges las piezas y los extras. Las piezas son productos normales con “Es una pieza” encendido.' },
    tipo === 'elab' && { sel: '[data-guia=lleva]', titulo: 'Lo que lleva', texto: 'Toca “+ Agregar” y elige lo que usas para hacerlo, con la pantalla de ' + (T.vender || 'Vender') + '. El costo se calcula solo y baja del inventario al venderlo.' },
    tipo !== 'per' && tipo !== 'elab' && T.mod('personalizados') && { sel: '[data-guia=armar]', titulo: tipo === 'svc' || !T.inv ? 'Es un extra' : 'Es una pieza', texto: (tipo === 'svc' || !T.inv) ? 'Enciende “Es un extra” si se suma al armar algo (relleno, letrero…): al armar, suma su precio.' : 'Enciende “Es una pieza” si sirve para armar algo: sale al armar y baja del inventario.' },
    tipo === 'peso' && { sel: '[data-guia=tipo-info]', titulo: 'Se vende por', texto: 'Elige kilo, litro o metro: el precio es por esa medida. Con “Medio” o “Cuarto”, cada toque al vender suma esa parte.' },
    inv && !esPer && !vars.length && tipo !== 'elab' && { sel: '[data-guia=cantidad]', titulo: 'Cantidad y aviso', texto: 'Cuánto tienes ahora. Cuando quede lo que pongas en “Avisar al quedar”, Orbe te avisa en “Para hacer hoy”.' },
    tipo === 'svc' && { sel: '[data-guia=dura]', titulo: 'Lo que dura', texto: T.mod('agenda') ? 'La agenda aparta ese tiempo cuando alguien reserva este servicio.' : 'Así sabes cuánto tiempo te toma cada uno.' },
    extra === 'garantia' && { sel: '[data-guia=op-garantia]', abre: 'garantia', titulo: 'Garantía', texto: 'Si lo que vendes tiene garantía, elige cuánto dura. Sale en el recibo con su fecha de vencimiento.' },
    extra === 'variantes' && { sel: '[data-guia=op-variantes]', abre: 'variantes', titulo: 'Tallas y colores', texto: 'Si viene en varias tallas, colores o sabores, agrégalas aquí, cada una con su cantidad.' },
    extra === 'codigo' && { sel: '[data-guia=op-codigo]', abre: 'codigo', titulo: 'Código de barras', texto: 'Escríbelo o pásalo por el lector: al vender lo encuentras al instante.' },
    { sel: '[data-guia=guardar]', titulo: 'Guardar', texto: 'Toca “Guardar” y ' + (f.n.trim() ? '“' + f.n.trim() + '”' : 'lo que agregaste') + ' queda listo para vender.', espera: true, toca: true, ok: false, boton: 'Toca “Guardar”' }
  ].filter(Boolean);
  const pasoG = guia != null ? pasosG[guia] : null;
  useEffect(() => { if (pasoG && pasoG.toca && pasoG.ok) setGuia(guia + 1); });
  useEffect(() => { if (pasoG && pasoG.abre) { setMasOp(true); setAbre(pasoG.abre); } }, [guia]);
  usePortal(pasoG ? html`<${GuiaVivo} pasos=${pasosG} i=${guia} onSig=${() => setGuia(guia + 1 < pasosG.length ? guia + 1 : null)} onSalir=${() => setGuia(null)} />` : null);
  const OpFila = (k, ic, n, valor, hijos) => html`<div class=${'op-fila' + (abre === k ? ' abierta' : '')} data-guia=${'op-' + k}>
    <button type="button" class="op-cab toca" aria-expanded=${abre === k ? 'true' : 'false'} onClick=${() => tocar(k)}><span class="op-ic"><${Icono} n=${ic} t=${17} /></span><b class="crece">${n}</b><span class="op-valor">${valor}</span><${Icono} n="sig" t=${15} estilo=${{ transform: abre === k ? 'rotate(90deg)' : 'none', transition: 'transform .3s var(--spring)', color: 'var(--faint)', flex: 'none' }} /></button>
    ${abre === k && html`<div class="op-cuerpo entra">${hijos}</div>`}
  </div>`;
  const nombreGrupo = grupoNuevo != null ? (grupoNuevo.trim() || 'Nuevo') : grupo ? ((S.grupos.find(x => x.id === grupo) || {}).n || 'Sin grupo') : 'Sin grupo';
  const Invita = invita && guia == null && html`<div class="guia-invita entra"><${Icono} n="info" t=${18} /><span class="crece">¿Primera vez? Te acompaño paso a paso.</span><button type="button" class="guia-invita-btn toca" onClick=${empezar}>Guíame</button></div>`;
  const T0 = tipo && TP[vistaTipo(tipo)];
  // Un servicio (no lleva inventario) se suma como extra; lo que está en inventario es una pieza. Lo que ya era extra sigue así.
  const esExtra = rolP === 'ex' || tipo === 'svc' || !T.inv;
  return html`<${Hoja} titulo=${!tipo ? '¿Qué vas a agregar?' : (p0 ? 'Editar ' : 'Nuevo ') + (tipo === 'svc' ? 'servicio' : 'producto')} onCerrar=${cerrar} contenido=${c => !tipo ? ({
    cuerpo: html`${Invita}
      <div class="tipos-prod">${tipos.map((k, i) => html`<button type="button" key=${k} class="tipo-prod toca entra" style=${{ '--i': i }} data-guia=${'tipo-' + k} onClick=${() => elegir(k)}>
        <span class=${'tipo-ic ' + TP[k].tono}><${Icono} n=${TP[k].ic} t=${22} /></span><span class="crece"><b>${TP[k].n}</b><small>${TP[k].sub}</small></span><${Icono} n="sig" t=${18} estilo=${{ color: 'var(--faint)', flex: 'none' }} /></button>`)}</div>`,
    pie: null
  }) : ({
    cuerpo: html`${!p0 && Invita}
      ${tipos.length > 1 && html`<div class="tipo-actual entra"><span class=${'tipo-ic chico ' + T0.tono}><${Icono} n=${T0.ic} t=${17} /></span><b class="crece">${T0.n}</b><button type="button" class="enlace-cambiar toca" onClick=${() => { setGuia(null); setTipo(null); }}>Cambiar</button></div>`}
      <div class="campo" data-guia="nombre"><span>Nombre</span><div class="fila" style="gap:10px;align-items:center">
        <label class=${'foto-cuadro mini toca' + (foto ? ' con-foto' : '') + (latido ? ' cambio' : '')} aria-label=${foto ? 'Cambiar la foto' : 'Poner una foto'}>${foto ? html`<img key=${foto.length} src=${foto} alt="" draggable="false" />` : html`<${Icono} n="camara" t=${20} /><small>Foto</small>`}<input type="file" accept="image/*" hidden onChange=${elegirFoto} /></label>
        <label class="campo crece" style="min-width:0"><input type="text" value=${f.n} placeholder=${'Ej.: ' + nombreEj} aria-label="Nombre" onInput=${e => pon({ n: e.target.value })} /></label>
      </div></div>
      ${atable && html`<${Interruptor} on=${enDolar} onCambio=${setEnDolar} titulo="Precio atado al dólar" sub=${'Se recalcula solo con el ' + nombreTasa(P, S.tasa).toLowerCase()} />`}
      ${enDolar && atable && html`<label class="campo entra"><span>Precio en dólares</span><input class="num" type="text" inputmode="decimal" value=${f.usd} placeholder="0" onInput=${e => pon({ usd: e.target.value })} /></label>${usd > 0 && html`<span class="sub num">Hoy son ${D.m(p)} (US$ 1 = ${D.m(D.tasa)})</span>`}`}
      <div class="pila" style="gap:8px" data-guia="precio">
        <div class=${esPer ? '' : 'rejilla-2'} style="gap:10px">${enDolar && atable ? html`<div class="campo"><span>Precio</span><b class="num" style="min-height:52px;display:flex;align-items:center;font-size:18px">${D.m(p)}</b></div>` : html`<label class="campo"><span>${esPer ? 'Precio mínimo (opcional)' : 'Precio' + (u && !FRACCIONES[u] ? ' por ' + u : '')}</span><input type="text" inputmode="decimal" value=${f.p} placeholder="0" onInput=${e => pon({ p: e.target.value })} /></label>`}${!esPer && (conLleva ? html`<div class="campo"><span>Costo</span><b class="num" style="min-height:52px;display:flex;align-items:center;font-size:18px">${D.m(co)}</b></div>` : html`<label class="campo"><span>Costo (opcional)</span><input type="text" inputmode="decimal" value=${f.c} placeholder="0" onInput=${e => pon({ c: e.target.value })} /></label>`)}</div>
        ${p > 0 && ((D.dual && !atable) || (!esPer && co > 0)) && html`<span class="sub entra num">${D.dual && !atable ? '= ' + D.st(p) : ''}${D.dual && !atable && !esPer && co > 0 ? ' · ' : ''}${!esPer && co > 0 && html`Ganas <b class=${p - co >= 0 ? 'in' : 'out'}>${D.m(p - co)}</b> por cada uno (${Math.round((p - co) / p * 100)} %)`}</span>`}
      </div>
      ${conLleva && !(enDolar && atable) && html`<${AvisoMeta} precio=${p} costo=${co} onUsar=${v => pon({ p: coma(v) })} />`}
      ${(tipo === 'prod' || tipo === 'peso') && (T.mod('medidas') || tipo === 'peso') && html`<${Interruptor} on=${tipo === 'peso'} onCambio=${ponMedida} titulo="Se vende por peso o por partes" sub="Kilo, litro, metro, medio, cuarto…" />`}
      ${(tipo === 'elab' || tipo === 'per') && T.inv && (T.mod('personalizados') || tipo === 'per') && html`<div data-guia="tipo-info"><${Interruptor} on=${tipo === 'per'} onCambio=${ponArma} titulo="Se arma a la medida" sub="En cada venta eliges las bases y los extras" /></div>`}
      ${conLleva && html`<div class="campo entra" data-guia="lleva"><span>Lo que lleva</span><div class="pila" style="gap:12px">
          ${llOk.length ? html`<div class="armar-desglose">${llOk.map(z => { const [pid, vid] = z.k.split('~'), x = S.productos.find(y => y.id === pid), v = varDe(x, vid); return html`<div class="fila" key=${z.k}><span class="crece">${x ? x.n + (v ? ' · ' + v.n : '') : 'Ya no está'} · ${verQ(z.q, x && x.u && !FRACCIONES[x.u] ? x.u : '')}</span><span class="num">${D.m((x && x.c || 0) * z.q)}</span></div>`; })}
            <div class="fila sug"><span class="crece">Te cuesta</span><span class="num">${D.m(costoLl)}</span></div></div>`
          : html`<span class="sub faint" style="font-size:12px">Lo que usas para hacerlo. Su costo se calcula solo y baja del inventario al venderlo.</span>`}
          <div class="chips"><button type="button" class="chip chico toca" onClick=${() => elegirLl(c)}>${llOk.length ? 'Cambiar' : '+ Agregar'}</button></div></div></div>`}
      ${tipo === 'per' && !T.inv && html`<span class="sub faint entra" data-guia="tipo-info" style="font-size:13px;line-height:1.4">Al venderlo eliges piezas y extras; el precio se sugiere solo.</span>`}
      ${tipo !== 'per' && tipo !== 'elab' && (T.mod('personalizados') || rolP) && (esExtra
        ? html`<div data-guia="armar"><${Interruptor} on=${rolP === 'ex'} onCambio=${v => setRolP(v ? 'ex' : '')} titulo="Es un extra" sub="Se suma al armar algo" /></div>`
        : html`<div data-guia="armar"><${Interruptor} on=${rolP === 'pz'} onCambio=${v => setRolP(v ? 'pz' : '')} titulo="Es una pieza" sub="Sirve para armar algo" /></div>`)}
      ${tipo === 'peso' && html`<div class="campo" data-guia="tipo-info"><span>Se vende por</span><${Chips} opciones=${[{ v: 'kg', n: 'Kilo' }, { v: 'g', n: 'Gramo' }, { v: 'l', n: 'Litro' }, { v: 'm', n: 'Metro' }, { v: 'm²', n: 'Metro²' }, { v: 'medio', n: 'Medio' }, { v: 'cuarto', n: 'Cuarto' }]} valor=${u} onCambio=${setU} chico />${FRACCIONES[u] ? html`<span class="sub faint entra" style="font-size:12px">Precio por unidad entera. Al vender, cada toque suma ${u === 'cuarto' ? 'un cuarto' : 'medio'}.</span>` : u && html`<span class="sub faint entra" style="font-size:12px">Al vender escribes cuánto lleva.</span>`}</div>`}
      ${inv && vars.length > 0 ? html`<span class="sub">Tienes ${vars.reduce((a2, v) => a2 + numero(v.q), 0)}${u && !FRACCIONES[u] ? ' ' + u : ''} en total (la suma de las variantes).</span>`
      : inv && tipo === 'elab' ? null
      : inv && !esPer ? html`<div class="rejilla-2" style="gap:10px" data-guia="cantidad"><label class="campo"><span>Cantidad${u && !FRACCIONES[u] ? ' (' + u + ')' : ''}</span><input type="text" inputmode=${u ? 'decimal' : 'numeric'} value=${f.q} placeholder="0" onInput=${e => pon({ q: e.target.value })} /></label><label class="campo"><span>Avisar al quedar</span><input type="text" inputmode="numeric" value=${f.min} placeholder="0" onInput=${e => pon({ min: e.target.value })} /></label></div>`
        : null}
      ${tipo === 'svc' && html`<div class="campo" data-guia="dura"><span>Duración${T.mod('agenda') ? ' (para la agenda)' : ''}</span>
        <${Chips} opciones=${[{ v: 15, n: '15 min' }, { v: 30, n: '30 min' }, { v: 45, n: '45 min' }, { v: 60, n: '1 hora' }, { v: 90, n: '1 h 30' }, { v: 120, n: '2 horas' }, { v: 'otra', n: 'Otra' }]} valor=${otraDur ? 'otra' : f.dur} onCambio=${v => { if (v === 'otra') { setOtraDur(true); } else { setOtraDur(false); pon({ dur: v }); } }} chico />
        ${otraDur && html`<label class="campo entra"><span>Minutos (0 si no lleva agenda)</span><input class="num" type="text" inputmode="numeric" value=${f.dur ? String(f.dur) : ''} placeholder="Ej.: 40" autocomplete="off" onInput=${e => pon({ dur: Math.max(0, Math.round(numero(e.target.value))) })} /></label>`}
      </div>`}
      ${S.negocio.taxOn && html`<div class="campo" data-guia="iva"><span>${P.tax[0]}</span><${Chips} opciones=${opcionesImp} valor=${imp} onCambio=${setImp} chico /></div>`}
      <${MasOpciones} abierto=${masOp} onCambio=${setMasOp} resumen=${resumenMas}>
        <div class="op-lista">
        ${OpFila('grupo', 'etiqueta', 'Grupo', nombreGrupo, html`<div class="chips">
          <button type="button" class=${'chip chico toca' + (!grupo && grupoNuevo == null ? ' on' : '')} onClick=${() => { setGrupo(''); setGrupoNuevo(null); }}>Sin grupo</button>
          ${S.grupos.map(g => html`<button type="button" key=${g.id} class=${'chip chico toca' + (grupo === g.id && grupoNuevo == null ? ' on' : '')} onClick=${() => { setGrupo(g.id); setGrupoNuevo(null); }}><i class="punto-grupo" style=${{ background: colorGrupo(g) }}></i>${g.n}</button>`)}
          <button type="button" class=${'chip chico toca' + (grupoNuevo != null ? ' on' : '')} style="border:1.5px dashed var(--line)" onClick=${() => setGrupoNuevo(grupoNuevo == null ? '' : null)}>+ Nuevo</button></div>
          ${grupoNuevo != null && html`<label class="campo entra"><input type="text" value=${grupoNuevo} placeholder="Nombre del grupo nuevo" aria-label="Nombre del grupo nuevo" autocomplete="off" onInput=${e => setGrupoNuevo(e.target.value)} /></label>`}`)}
        ${inv && tipo !== 'elab' && (!u || FRACCIONES[u]) && (T.mod('variantes') || vars.length > 0) && OpFila('variantes', 'capas', 'Variantes', vars.length ? vars.length + (vars.length === 1 ? ' variante' : ' variantes') : 'Ninguna', html`
        ${rejilla(vars) && html`<${RejillaEditor} vars=${vars} setVars=${setVars} nueva=${nuevaVar} inv=${T.inv} />`}
        ${crearTC && !vars.length && html`<${CrearTallasColores} nueva=${nuevaVar} onListo=${vs => { setVars(vs); setCrearTC(false); }} />`}
        ${rejilla(vars) && html`<button type="button" class="enlace-tasa toca" style="align-self:flex-start" onClick=${() => setUnaPorUna(!unaPorUna)}>${unaPorUna ? 'Ocultar la lista' : 'Ver una por una (precio y código)'}</button>`}
        ${vars.length && (!rejilla(vars) || unaPorUna) ? html`<div class="tarjeta pila" style="box-shadow:none;background:var(--fill2);padding:8px 12px;gap:0">${vars.map((v, i) => html`<div class="variante-fila entra" key=${v.id}>
          <div class="fila" style="gap:6px"><input type="text" class="crece" value=${v.n} placeholder="Ej.: M · Rojo" aria-label="Nombre de la variante" autocomplete="off" onInput=${e => ponVar(i, { n: e.target.value })} /><button type="button" class="icono-btn chico toca" style="width:30px;height:30px" aria-label="Quitar variante" onClick=${() => setVars(vars.filter((_, k) => k !== i))}><${Icono} n="cerrar" t=${12} g=${2.6} /></button></div>
          <div class="variante-datos">
            <label><span>Tiene</span><input class="num" type="text" inputmode="numeric" value=${v.q} placeholder="0" aria-label="Existencia de la variante" onInput=${e => ponVar(i, { q: e.target.value })} /></label>
            <label><span>Precio</span><input class="num" type="text" inputmode="decimal" value=${v.p} placeholder=${p ? D.m(p) : 'igual'} aria-label="Precio de la variante" onInput=${e => ponVar(i, { p: e.target.value })} /></label>
            <label><span>Código</span><input class="num" type="text" inputmode="numeric" value=${v.cod} placeholder="opcional" aria-label="Código de la variante" autocomplete="off" onInput=${e => ponVar(i, { cod: e.target.value })} /></label>
          </div>
        </div>`)}</div>` : null}
        <div class="chips"><button type="button" class="chip chico toca" onClick=${() => setVars(vars.concat([nuevaVar()]))}>+ Variante</button>
          ${!vars.length && html`<button type="button" class=${'chip chico toca' + (crearTC ? ' on' : '')} onClick=${() => setCrearTC(!crearTC)}>Tallas y colores</button>`}
          ${!vars.length && [['S', 'M', 'L', 'XL'], ['Chico', 'Mediano', 'Grande']].map(g => html`<button type="button" class="chip chico toca" onClick=${() => setVars(g.map(nuevaVar))}>${g.join(' · ')}</button>`)}</div>
        ${vars.length > 0 && html`<span class="sub faint" style="font-size:12px">Sin precio, usa el del producto.</span>`}`)}
        ${inv && OpFila('codigo', 'codigo', 'Código de barras', f.cod.trim() || 'Ninguno', html`<label class="campo"><input class="num" type="text" inputmode="numeric" autocomplete="off" value=${f.cod} placeholder="Escanéalo o escríbelo" aria-label="Código de barras" onInput=${e => pon({ cod: e.target.value })} /></label>`)}
        ${(T.mod('garantia') || gar > 0) && OpFila('garantia', 'escudo', 'Garantía', gar ? (gar === 12 ? '1 año' : gar === 24 ? '2 años' : gar + ' meses') : 'Sin garantía', html`<${Chips} opciones=${[{ v: 0, n: 'Sin garantía' }, { v: 3, n: '3 meses' }, { v: 6, n: '6 meses' }, { v: 12, n: '1 año' }, { v: 24, n: '2 años' }]} valor=${gar} onCambio=${setGar} chico />${gar > 0 && html`<span class="sub faint entra" style="font-size:12px">Sale en el recibo con su fecha de vencimiento.</span>`}`)}
        ${foto && OpFila('foto', 'camara', 'Foto', 'Puesta', html`<button type="button" class="btn2 chico toca" style="align-self:center" onClick=${() => { setFoto(''); setAbre(''); }}>Quitar la foto</button>`)}
        </div>
      </${MasOpciones}>`,
    pie: html`<button type="button" class="btn toca" data-guia="guardar" onClick=${() => guardar(c)}>Guardar</button>${p0 ? Pie2('Borrar ' + (tipo === 'svc' ? 'servicio' : 'producto'), () => borrar(c), 'rojo') : null}`
  })} />`;
}

// Al terminar la guía de “Nuevo producto”: qué pasó, con sus datos, y seguir.
function ProductoListo({ d, cerrar }) {
  const { S, D, T, abrir, ir } = useApp();
  const p = S.productos.find(x => x.id === d.pid);
  if (!p) return null;
  const donde = T.vender || 'Vender', cuenta = T.inv && p.q != null;
  const verDonde = c => c(() => {
    ir('vender');
    setTimeout(() => { if (!iluminar('[data-pid="' + p.id + '"]', 'Aquí está', 'Tócalo para sumarlo ' + (T.vender === 'Pedido' ? 'al pedido' : 'a la venta') + '.')) avisar('“' + p.n + '” ya sale en ' + donde); }, 650);
  });
  return html`<${Hoja} titulo="¡Listo!" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<div class="pila listo-prod" style="align-items:center;text-align:center;gap:10px">
      <span class="listo-circ"><${Icono} n="check" t=${38} g=${2.4} /></span>
      <b style="font-size:20px;letter-spacing:-.02em">Ya sabes agregar productos</b>
      <span class="sub" style="font-size:15px;line-height:1.45;max-width:320px">“${p.n}” ya sale en ${donde}.${cuenta && p.min > 0 ? ' Cuando queden ' + p.min + ', Orbe te avisa en “Para hacer hoy”.' : ''}</span>
      <div class="fila tarjeta" style="box-shadow:none;background:var(--fill2);gap:12px;width:100%;text-align:left;margin-top:8px">${FotoProd(p, 44, html`<span class="ic t-amb" style="width:44px;height:44px;border-radius:14px">${p.ab || iniciales(p.n)}</span>`)}
        <span class="crece" style="display:flex;flex-direction:column;gap:2px;min-width:0"><b>${p.n}</b><span class="sub num">${D.m(p.p)}${D.dual ? ' · ' + D.st(p.p) : ''}${cuenta ? ' · Tienes ' + verQ(p.q, p.u) : ''}</span></span></div>
    </div>`,
    pie: html`<button type="button" class="btn toca" onClick=${() => c(() => abrir('producto', {}))}>Agregar otro</button>${Pie2('Ver dónde se vende', () => verDonde(c))}`
  })} />`;
}

function Reponer({ d, cerrar }) {
  const { S, D, P, puede } = useApp();
  const p = S.productos.find(x => x.id === d.pid) || { n: '', q: 0, min: 0, c: 0, p: 0 };
  const [cuanto, setCuanto] = useState(Math.max(6, p.min * 2 - p.q));
  const [costo, setCosto] = useState(p.c ? String(p.c).replace('.', ',') : '');
  const cN = numero(costo), subio = cN > 0 && cN > p.c + 0.004, margen = p.p > 0 && cN > 0 ? (p.p - cN) / p.p : 0;
  return html`<${Hoja} titulo=${'Reponer ' + p.n} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<span class="sub">Tienes ${p.q}. El mínimo es ${p.min}.</span>
      <div class="fila" style="justify-content:center;gap:18px;padding:8px 0"><button type="button" class="icono-btn toca" aria-label="Menos" onClick=${() => setCuanto(Math.max(1, cuanto - 1))}><${Icono} n="menos1" /></button><b class="num" style="font-size:40px;min-width:90px;text-align:center">+${cuanto}</b><button type="button" class="icono-btn toca" aria-label="Más" onClick=${() => setCuanto(cuanto + 1)}><${Icono} n="mas1" /></button></div>
      <${Chips} opciones=${[6, 12, 24, 48].map(v => ({ v, n: '+' + v }))} valor=${cuanto} onCambio=${setCuanto} />
      ${puede('ganancias') && html`<label class="campo"><span>¿A cuánto lo compraste esta vez? (c/u)</span><input class="num" type="text" inputmode="decimal" value=${costo} placeholder=${coma(p.c)} onInput=${e => setCosto(e.target.value)} /></label>
        ${subio && html`<div class=${'tarjeta fila entra'} style=${{ background: margen < 0.05 ? 'var(--out-soft)' : 'var(--amber-soft)', boxShadow: 'none', gap: '10px', alignItems: 'flex-start' }}><${Icono} n="alerta" t=${18} c=${margen < 0.05 ? 'var(--out)' : 'var(--amber)'} /><span class="sub" style="color:var(--ink);line-height:1.45">Subió ${Math.round((cN / p.c - 1) * 100)} %. Con el precio de ${D.m(p.p)} ${margen < 0 ? 'pierdes ' + D.m(cN - p.p) + ' en cada uno' : 'ganas ' + Math.round(margen * 100) + ' %'}. ${margen < 0.2 ? 'Conviene subir el precio.' : ''}</span></div>`}`}`,
    pie: html`<button type="button" class="btn toca" onClick=${() => { reponer(p.id, cuanto, cN); c(() => avisar(p.n + ': ahora tienes ' + (p.q + cuanto) + (subio ? ' · costo nuevo ' + D.m(cN) : ''))); }}>Sumar ${cuanto} al inventario</button>`
  })} />`;
}

// ---------- clientes ----------
// Cédula o RIF tal como se escribe en Venezuela: “v12345678” → “V-12345678”.
const docLimpio = t => { const s = String(t || '').toUpperCase().replace(/[\s.]/g, ''); const m = s.match(/^([VEJGP])-?(\d.*)$/); return m ? m[1] + '-' + m[2] : s; };
function NuevoCliente({ d, cerrar }) {
  const { S, D, P, abrir } = useApp();
  const c0 = d.cid ? S.clientes.find(x => x.id === d.cid) : null;
  const [f, setF] = useState(c0 ? { n: c0.n, doc: c0.doc || '', tel: c0.tel || '', tipo: c0.tipo || 'persona', consent: !!c0.consent } : { n: '', doc: '', tel: '', tipo: 'persona', consent: false });
  const permiso = f.consent ? { consent: (c0 && c0.consent) || Date.now() } : { consent: 0 };
  const ve = P.id === 'VE', nDoc = ve ? (f.tipo === 'empresa' ? 'RIF' : 'Cédula o RIF') : 'Documento de identidad';
  const guardar = c => {
    if (!f.n.trim()) { avisar('Escribe el nombre'); return; }
    const doc = docLimpio(f.doc);
    // Al agregar un cliente se pide su identificación; a los que ya estaban se les puede completar después.
    if (!doc && !c0) { avisar('Escribe ' + (ve ? 'su cédula o RIF' : 'su documento de identidad')); return; }
    if (doc && (doc.replace(/\D/g, '').length < 5 || doc.length > 20)) { avisar('Revisa ' + (ve ? 'la cédula o RIF' : 'el documento')); return; }
    const igual = doc && S.clientes.find(x => !x.borrado && x.id !== (c0 && c0.id) && docLimpio(x.doc) === doc);
    if (igual) { avisar('Ya tienes a ' + igual.n + ' con ' + doc); return; }
    const datos = Object.assign({ n: f.n.trim(), doc, tel: f.tel, tipo: f.tipo }, permiso);
    if (c0) { editarCliente(c0.id, datos); c(() => { avisar('Cliente guardado'); abrir('cliente', { cid: c0.id }); }); return; }
    nuevoCliente(datos); c(() => { avisar('Cliente guardado'); if (d.volver) abrir('cobrar', d.volver); });
  };
  // Privacidad (GDPR, LGPD y similares): el cliente puede pedir sus datos o que se borren.
  const exportarCliente = x => {
    const datos = { cliente: { nombre: x.n, identificacion: x.doc || '', telefono: x.tel, tipo: x.tipo, consentimiento: x.consent ? new Date(x.consent).toISOString() : null }, compras: vigentes().filter(v => v.cli === x.id).map(v => ({ numero: v.n, fecha: new Date(v.t).toISOString(), total: v.total, productos: v.items.map(it => it.q + ' x ' + it.n) })), pagos: S.abonos.filter(a => a.cli === x.id).map(a => ({ fecha: new Date(a.t).toISOString(), monto: a.v, forma: a.m })) };
    descargar('datos-' + x.n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').toLowerCase() + '.json', JSON.stringify(datos, null, 2), 'application/json');
    avisar('Datos de ' + x.n.split(' ')[0] + ' descargados');
  };
  const borrar = c => {
    const debe = deudaDe(c0.id);
    if (debe > 0.004) { avisar(c0.n.split(' ')[0] + ' todavía debe ' + D.m(debe) + '. Primero anota el pago.'); return; }
    c(() => abrir('confirmar', { deshacer: 'Cliente borrado', titulo: '¿Borrar a ' + c0.n + '?', texto: 'Se borran su nombre, su identificación y su teléfono, y ya no sale en tu lista. Sus compras se quedan en los reportes sin sus datos personales.', boton: 'Sí, borrar sus datos', si: () => { anonimizarCliente(c0.id); avisar('Datos del cliente borrados'); } }));
  };
  return html`<${Hoja} titulo=${c0 ? 'Editar cliente' : 'Nuevo cliente'} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<label class="campo"><span>Nombre</span><input type="text" value=${f.n} onInput=${e => setF(Object.assign({}, f, { n: e.target.value }))} autocomplete="name" /></label>
      <label class="campo"><span>${nDoc}</span><input type="text" autocapitalize="characters" autocomplete="off" spellcheck="false" value=${f.doc} placeholder=${ve ? (f.tipo === 'empresa' ? 'J-12345678-9' : 'V-12345678') : ''} onInput=${e => setF(Object.assign({}, f, { doc: e.target.value }))} onBlur=${e => setF(Object.assign({}, f, { doc: docLimpio(e.target.value) }))} /></label>
      <label class="campo"><span>WhatsApp</span><input type="tel" inputmode="tel" value=${f.tel} placeholder="0414-555-1234" onInput=${e => setF(Object.assign({}, f, { tel: e.target.value }))} /></label>
      ${S.negocio.escala === 'empresa' && html`<div class="campo"><span>Es</span><${Chips} opciones=${[{ v: 'persona', n: 'Persona' }, { v: 'empresa', n: 'Empresa' }]} valor=${f.tipo} onCambio=${v => setF(Object.assign({}, f, { tipo: v }))} /></div>`}
      <${Interruptor} on=${f.consent} onCambio=${v => setF(Object.assign({}, f, { consent: v }))} titulo="Aceptó que guardemos sus datos" sub="Para enviarle recibos y recordatorios." />`,
    pie: html`<button type="button" class="btn toca" onClick=${() => guardar(c)}>Guardar</button>${c0 ? html`<div class="rejilla-2">${Pie2('Exportar sus datos', () => exportarCliente(c0))}${Pie2('Borrar cliente', () => borrar(c), 'rojo')}</div>` : null}`
  })} />`;
}

function Cliente({ d, cerrar }) {
  const { S, D, abrir, puede } = useApp();
  const c0 = deudores().find(x => x.id === d.cid);
  if (!c0) return null;
  const mov = vigentes().filter(v => v.cli === c0.id).map(v => ({ t: v.t, txt: v.dev ? 'Devolución de #' + v.dev : (v.fiado ? 'Fiado #' : 'Compra #') + v.n, v: v.total, fiado: v.fiado, venta: v }))
    .concat(S.abonos.filter(a => a.cli === c0.id).map(a => ({ t: a.t, txt: (a.nota || 'Abono') + ' · ' + a.m, v: -a.v }))).sort((a, b) => b.t - a.t).slice(0, 15);
  return html`<${Hoja} titulo=${c0.n} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`
      <div class="rejilla-2">${c0.saldo > 0 ? html`<div class="tarjeta cifra" style="background:var(--in-soft);box-shadow:none;padding:12px"><span class="sub">A su favor</span><b class="num in" style="font-size:20px">${D.m(c0.saldo)}</b></div>` : html`<div class="tarjeta cifra" style="background:var(--amber-soft);box-shadow:none;padding:12px"><span class="sub">Debe</span><b class="num amber" style="font-size:20px">${D.m(c0.deuda)}</b>${S.negocio.fiadoUsd && c0.deuda > 0 && html`<span class="sub num">US$ ${(c0.deuda / tasaDe()).toFixed(2).replace('.', ',')} · sigue al dólar</span>`}</div>`}<div class="tarjeta cifra" style="background:var(--fill2);box-shadow:none;padding:12px"><span class="sub">Compras</span><b class="num" style="font-size:20px">${c0.compras}</b></div></div>
      <div class="fila"><span class="sub crece">${c0.doc ? c0.doc + ' · ' : ''}${c0.tel ? 'WhatsApp: ' + c0.tel : 'Sin WhatsApp anotado'}${c0.consent ? ' · aceptó guardar sus datos' : ''}</span>${puede('clientes') && html`<button type="button" class="btn2 chico toca" onClick=${() => c(() => abrir('nuevoCliente', { cid: c0.id }))}><${Icono} n="lapiz" t=${14} />Editar</button>`}</div>
      <div class="lista">${mov.length ? mov.map((m, i) => html`<button type="button" class="item toca entra" style=${{ '--i': i, color: 'var(--ink)', cursor: m.venta ? 'pointer' : 'default' }} onClick=${() => m.venta && c(() => abrir('recibo', { venta: m.venta }))}><span class="crece" style="display:flex;flex-direction:column;gap:1px"><span style="font-size:14px">${m.txt}</span><span class="sub faint">${fechaCorta(m.t)} · ${hora(m.t)}</span></span><b class=${'num ' + (m.v < 0 ? 'in' : m.fiado ? 'amber' : '')}>${D.m(m.v)}</b></button>`) : html`<p class="vacio">Sin movimientos todavía.</p>`}</div>`,
    pie: c0.deuda > 0 ? html`<button type="button" class="btn wa toca" onClick=${() => c(() => abrir('recordar', { cid: c0.id }))}>Recordar por WhatsApp</button>${puede('clientes') && html`<button type="button" class="btn2 toca" style="min-height:50px;border-radius:25px" onClick=${() => c(() => abrir('abono', { cid: c0.id }))}>Anotar abono</button>`}` : null
  })} />`;
}

// ---------- buscar (computadora) ----------
function Buscar({ d, cerrar }) {
  const { S, D, abrir, ir } = useApp();
  // Tolerante a acentos, errores de tipeo y plurales; si no hay nada, sugiere lo más parecido.
  const prods = buscar(listaProductos(), d.q, textosProducto(S)).slice(0, 30);
  const clis = buscar(listaClientes(), d.q, x => [x.n, x.tel, x.doc]).slice(0, 20);
  // También las órdenes: por número, cliente o lo que se recibió.
  const ords = buscar(S.ordenes.slice().reverse(), d.q, o => [numeroOrden(o), o.que, (S.clientes.find(x => x.id === o.cli) || {}).n, o.det], true).slice(0, 10);
  const sugeridos = !prods.length && !clis.length && !ords.length ? parecidos(listaProductos(), d.q, textosProducto(S)) : [];
  return html`<${Hoja} titulo=${'Buscar “' + d.q + '”'} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`${!prods.length && !clis.length && !ords.length && html`<p class="vacio">No encontré nada con “${d.q}”.</p>`}
      ${ords.length > 0 && html`<span class="sub">Órdenes</span><div class="lista">${ords.map(o => html`<button type="button" class="item toca" style="color:var(--ink)" onClick=${() => c(() => abrir('orden', { oid: o.id }))}><b class="num orden-num">${numeroOrden(o)}</b><span class="crece corta">${o.que}</span><span class="sub">${(S.clientes.find(x => x.id === o.cli) || {}).n || ''}</span></button>`)}</div>`}
      ${sugeridos.length > 0 && html`<span class="sub">¿Quisiste decir…?</span><div class="lista">${sugeridos.map(p => html`<button type="button" class="item toca" style="color:var(--ink)" onClick=${() => c(() => abrir('producto', { pid: p.id }))}><span class="crece">${p.n}</span><b class="num">${D.m(p.p)}</b></button>`)}</div>`}
      ${prods.length > 0 && html`<span class="sub">Productos</span><div class="lista">${prods.map(p => html`<button type="button" class="item toca" style="color:var(--ink)" onClick=${() => c(() => abrir('producto', { pid: p.id }))}><span class="crece">${p.n}</span><span class="sub">${p.q != null ? p.q + ' und · ' : ''}</span><b class="num">${D.m(p.p)}</b></button>`)}</div>`}
      ${clis.length > 0 && html`<span class="sub">Clientes</span><div class="lista">${clis.map(x => html`<button type="button" class="item toca" style="color:var(--ink)" onClick=${() => c(() => abrir('cliente', { cid: x.id }))}><span class="crece">${x.n}</span><${Icono} n="sig" t=${16} c="var(--faint)" /></button>`)}</div>`}`,
    pie: null
  })} />`;
}

function Borrar({ d, cerrar }) {
  return html`<${Hoja} titulo="¿Empezar de nuevo?" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<p style="margin:0;line-height:1.5">Se borra el negocio de este aparato: ventas, clientes, gastos e inventario. Antes guardamos una copia por si te arrepientes.</p>`,
    pie: html`<button type="button" class="btn toca" style="background:var(--out)" onClick=${() => c(() => { empezarDeNuevo().then(() => { location.hash = ''; }); })}>Sí, empezar de nuevo</button><button type="button" class="btn2 toca" style="min-height:50px;border-radius:25px" onClick=${() => c()}>Cancelar</button>`
  })} />`;
}

// ---------- locales y sucursales ----------
function Locales({ d, cerrar }) {
  const { S, abrir } = useApp();
  const antes = S.negocio.sucursales;
  // Un negocio tiene un solo local; las sedes son de las empresas.
  const N = useNube(), bloqueado = soloUnLocal(N.plan);
  const mejorar = c => configCobro().then(cfg => c(() => abrir('pagar', { cfg, plan: 'empresa', solo: true }))).catch(er => avisar(er.message));
  if ((S.negocio.escala !== 'empresa' || bloqueado) && antes.length <= 1) return html`<${Hoja} titulo="Tu local" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<div class="tarjeta pila" style="box-shadow:none;background:var(--fill2);gap:8px">
        <b style="font-size:15px">${bloqueado ? 'Tu plan Negocio es para un solo local' : 'Un negocio tiene un solo local'}</b>
        <span class="sub" style="line-height:1.45">${bloqueado ? html`Las sedes son del plan <b>Empresa</b>: cada sede tiene su caja, sus ventas y su inventario, y ves los reportes por sucursal. Cámbiate al plan Empresa para agregarlas.` : html`Si tienes varias sedes, cambia el tamaño a <b>Empresa</b>: cada sede tiene su caja, sus ventas y su inventario, y ves los reportes por sucursal. Las sedes van con el plan Empresa.`}</span>
      </div>`,
    pie: bloqueado ? html`<button type="button" class="btn toca" onClick=${() => mejorar(c)}>Pasar al plan Empresa</button>${Pie2('Seguir con un local', () => c(), '')}`
      : html`<button type="button" class="btn toca" onClick=${() => { cambiarNegocio({ escala: 'empresa' }, 'Cambió el tamaño a empresa'); c(() => { avisar('Ahora eres empresa: agrega tus sedes'); abrir('locales'); }); }}>Cambiar a empresa y agregar sedes</button>${Pie2('Seguir con un local', () => c(), '')}`
  })} />`;
  const NOM = ['Centro', 'Norte', 'Este', 'Oeste', 'Sur', 'Sucursal 6', 'Sucursal 7', 'Sucursal 8'];
  const [nombres, setNombres] = useState(antes.length === 1 ? [antes[0] === 'Principal' ? '' : antes[0], ''] : antes.slice());
  const pon = (k, v) => { const ns = nombres.slice(); ns[k] = v; setNombres(ns); };
  const guardar = c => {
    const finales = nombres.map((x, k) => x.trim() || (k < antes.length && antes[k] !== 'Principal' ? antes[k] : NOM[k]));
    const ren = {}; antes.forEach((a, k) => { if (finales[k] && finales[k] !== a) ren[a] = finales[k]; });
    guardarSucursales(finales, ren);
    c(() => avisar(finales.length > antes.length ? 'Listo. Ahora tienes ' + finales.length + ' locales' : 'Locales guardados'));
  };
  return html`<${Hoja} titulo="Locales y sucursales" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<span class="sub" style="line-height:1.45">${antes.length === 1 ? 'Ponle nombre a tu local de siempre y al nuevo. Lo vendido hasta hoy queda en el primero.' : 'Cambia los nombres o agrega otro. Lo vendido se mueve con el nombre.'}</span>
      ${nombres.map((x, k) => html`<label class="campo entra" key=${k} style=${{ '--i': k }}><span>${k === 0 && antes.length === 1 ? 'Tu local de siempre' : k >= antes.length ? 'Local nuevo' : 'Local ' + (k + 1)}</span><input type="text" value=${x} placeholder=${k < antes.length && antes[k] !== 'Principal' ? antes[k] : NOM[k]} onInput=${e => pon(k, e.target.value)} /></label>`)}
      ${nombres.length < 8 && html`<button type="button" class="btn2 acento toca" onClick=${() => setNombres(nombres.concat(['']))}>+ Otro local</button>`}`,
    pie: html`<button type="button" class="btn toca" onClick=${() => guardar(c)}>Guardar</button>`
  })} />`;
}

// ---------- perfiles del equipo ----------
function Perfil({ d, cerrar }) {
  const { S, E, T, yo, puede, abrir } = useApp();
  const p0 = S.perfiles.find(p => p.id === d.pid) || null;
  // Sin permiso de equipo solo se cambia el nombre y el PIN propio, nunca el rol.
  const admin = puede('equipo');
  const esDueno = p0 && p0.rol === 'dueno', soloDatos = esDueno || !admin, soyYo = p0 && p0.id === yo.id;
  const rolesPosibles = S.roles.filter(r => !r.fijo && puedeEditarRol(yo, r.id));
  const [f, setF] = useState(p0 ? { n: p0.n, rol: p0.rol, pin: '', pin2: '', sucs: p0.sucs || [], inactivo: !!p0.inactivo, com: p0.com != null ? p0.com : 40, propio: !!p0.horario, horario: Object.assign({}, horarioDe(S, p0.id)), aus: (p0.aus || []).slice() } : { com: 40, propio: false, horario: horarioDe(S, ''), aus: [], n: '', rol: (rolesPosibles.find(r => r.id === 'cajero') || rolesPosibles[0] || {}).id, pin: '', pin2: '', sucs: [], inactivo: false });
  const pon = o => setF(x => Object.assign({}, x, o));
  const N = useNube(), lim = limitePerfiles(S.negocio, N.plan), activos = perfilesActivos(S);
  const sumaUno = !p0 || (p0.inactivo && !f.inactivo), lleno = sumaUno && activos >= lim;
  const avisoLimite = () => avisar(lim < 10 ? 'Tu plan Negocio llega a ' + lim + ' perfiles. Con el plan Empresa tienes hasta 10' : 'Llegaste al máximo de ' + lim + ' perfiles: desactiva uno para sumar otro');
  const guardar = c => {
    if (lleno) { avisoLimite(); return; }
    if (!f.n.trim()) { avisar('Escribe el nombre'); return; }
    if (!p0 && f.pin && !/^\d{4}$/.test(f.pin)) { avisar('El PIN son 4 números'); return; }
    if (!p0 && f.pin !== f.pin2) { avisar('Los dos PIN no son iguales'); return; }
    if (soyYo && f.inactivo) { avisar('No puedes desactivar tu propio perfil'); return; }
    if (T.mod('agenda') && f.propio && (f.horario.fin <= f.horario.ini || !f.horario.dias.length)) { avisar('Revisa el horario: días y horas'); return; }
    guardarPerfil(Object.assign({ id: p0 ? p0.id : undefined }, { n: f.n.trim() }, T.mod('comisiones') && admin ? { com: f.com } : {}, T.mod('agenda') && (admin || soyYo) ? { horario: f.propio ? f.horario : null, aus: f.aus.filter(a => a.hasta >= a.desde) } : {}, p0 ? {} : { pin: f.pin }, soloDatos ? {} : { rol: f.rol, sucs: f.sucs, inactivo: f.inactivo }));
    c(() => avisar(p0 ? 'Perfil guardado' : 'Perfil creado: ' + f.n.trim().split(' ')[0] + (f.pin ? ' entra con su PIN' : '')));
  };
  // Eliminar: solo quien maneja el equipo, nunca al dueño ni a uno mismo.
  const puedeBorrar = p0 && admin && !esDueno && !soyYo && puedeEditarRol(yo, p0.rol);
  const borrar = c => c(() => abrir('confirmar', { deshacer: 'Perfil eliminado', titulo: '¿Eliminar el perfil de ' + p0.n + '?', texto: 'Ya no podrá entrar. Sus ventas y lo que hizo se quedan en el historial con su nombre.', boton: 'Sí, eliminar perfil', si: () => { borrarPerfil(p0.id); avisar('Perfil eliminado'); } }));
  const rolActual = S.roles.find(r => r.id === f.rol);
  const i = Math.max(0, S.perfiles.indexOf(p0));
  if (!p0 && lleno) return html`<${Hoja} titulo="Nuevo perfil" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<div class="tarjeta pila" style="box-shadow:none;background:var(--fill2);gap:8px">
        <b style="font-size:15px">Ya tienes ${activos} de ${lim} perfiles</b>
        <span class="sub" style="line-height:1.45">${lim < 10 ? html`El plan <b>Negocio</b> llega a ${lim} perfiles, contando el tuyo. Con el plan <b>Empresa</b> tienes hasta 10 y varias sedes.` : html`El plan Empresa llega a ${lim} perfiles. Desactiva o elimina uno que ya no uses para sumar otro.`}</span>
      </div>`,
    pie: lim < 10 ? html`<button type="button" class="btn toca" onClick=${() => configCobro().then(cfg => c(() => abrir('pagar', { cfg, plan: 'empresa' }))).catch(er => avisar(er.message))}>Pasar al plan Empresa</button>${Pie2('Ahora no', () => c(), '')}` : html`<button type="button" class="btn toca" onClick=${() => c()}>Entendido</button>`
  })} />`;
  return html`<${Hoja} titulo=${p0 ? (soyYo ? 'Tu perfil' : 'Editar perfil') : 'Nuevo perfil'} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`
      ${p0 && html`<div class="fila" style="gap:12px"><span class=${'logo redondo ' + TONOS[i % 5]} style="width:52px;height:52px;font-size:18px">${iniciales(f.n || p0.n)}</span>
        <span class="crece" style="display:flex;flex-direction:column;gap:2px;min-width:0"><b class="corta" style="font-size:17px">${f.n || p0.n}</b><span class="sub">${(S.roles.find(r => r.id === p0.rol) || {}).n || ''}${p0.inactivo ? ' · desactivado' : ''}</span></span></div>`}
      <label class="campo"><span>Nombre</span><input type="text" value=${f.n} placeholder="Ej.: Luisa Pino" autocomplete="off" onInput=${e => pon({ n: e.target.value })} /></label>
      ${T.mod('comisiones') && admin && html`<div class="campo"><span>Comisión por lo que atiende</span><${Chips} opciones=${[0, 30, 40, 50, 60].map(v => ({ v, n: v ? v + ' %' : 'Sin comisión' }))} valor=${f.com} onCambio=${v => pon({ com: v })} chico /></div>`}
      ${esDueno || !admin ? esDueno && html`<div class="tarjeta fila" style="background:var(--accent-soft);box-shadow:none"><${Icono} n="escudo" t=${18} c="var(--accent)" /><span class="sub" style="color:var(--ink)">Es el dueño: siempre puede todo y nadie le puede quitar permisos.</span></div>`
        : html`<div class="campo"><span>Rol</span><${Chips} opciones=${rolesPosibles.map(r => ({ v: r.id, n: r.n }))} valor=${f.rol} onCambio=${v => pon({ rol: v })} /></div>
          ${rolActual && html`<span class="sub faint entra" key=${f.rol}>Tiene ${Object.keys(rolActual.p).filter(k => rolActual.p[k]).length} de ${PERMISOS.length} permisos.</span>`}`}
      ${p0 ? html`<div class="tarjeta fila" style="background:var(--fill2);box-shadow:none;gap:12px">
          <span class="simb-c" style=${{ '--c': p0.pin ? 'var(--in)' : 'var(--amber)', width: '36px', height: '36px' }}><${Icono} n="candado" t=${17} /></span>
          <span class="crece" style="display:flex;flex-direction:column;gap:2px"><b style="font-size:14px">${p0.pin ? 'Entra con PIN' : 'Sin PIN'}</b><span class="sub">${p0.pin ? '••••' : 'Cualquiera puede entrar con este perfil'}</span></span>
          <button type="button" class="btn2 chico acento toca" onClick=${() => c(() => abrir('pin', { pid: p0.id, volver: true }))}>${p0.pin ? 'Cambiar PIN' : 'Poner PIN'}</button>
        </div>`
        : html`<div class="rejilla-2" style="gap:10px">
          <label class="campo"><span>PIN de 4 números</span><input class="num" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" value=${f.pin} placeholder="Sin PIN" onInput=${e => pon({ pin: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></label>
          <label class="campo"><span>Repite el PIN</span><input class="num" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" value=${f.pin2} placeholder="····" onInput=${e => pon({ pin2: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></label>
        </div>`}
      ${E && !soloDatos && html`<div class="campo"><span>Trabaja en</span><div class="chips">
        <button type="button" class=${'chip toca' + (!f.sucs.length ? ' on' : '')} onClick=${() => pon({ sucs: [] })}>Todos los locales</button>
        ${S.negocio.sucursales.map(s => { const on = f.sucs.includes(s); return html`<button type="button" class=${'chip toca' + (on ? ' on' : '')} onClick=${() => pon({ sucs: on ? f.sucs.filter(x => x !== s) : f.sucs.concat([s]) })}>${s}</button>`; })}
      </div></div>`}
      ${T.mod('agenda') && (admin || soyYo) && html`<details class="avanzado" open=${!!(f.propio || f.aus.length)}>
        <summary>Horario y vacaciones</summary>
        <div class="pila" style="gap:12px;padding-top:10px">
          <${Interruptor} on=${f.propio} onCambio=${v => pon({ propio: v })} titulo="Horario propio" sub=${f.propio ? 'Solo para esta persona' : 'Usa el del negocio: ' + textoHorario(horarioDe(S, ''))} />
          ${f.propio && html`<${EditorHorario} h=${f.horario} onCambio=${h => pon({ horario: h })} />`}
          <span class="titulo-funciones" style="padding-top:4px">Vacaciones y días libres</span>
          <${EditorAusencias} lista=${f.aus} onCambio=${aus => pon({ aus })} />
        </div></details>`}
      ${p0 && !soloDatos && !soyYo && html`<${Interruptor} on=${!f.inactivo} onCambio=${v => pon({ inactivo: !v })} titulo="Perfil activo" sub="Si lo apagas, ya no puede entrar. Lo puedes volver a encender." />`}`,
    pie: html`<button type="button" class="btn toca" onClick=${() => guardar(c)}>${p0 ? 'Guardar' : 'Crear perfil'}</button>${puedeBorrar && html`<button type="button" class="btn2 rojo toca" style="min-height:50px;border-radius:25px" onClick=${() => borrar(c)}><${Icono} n="basura" t=${16} />Eliminar perfil</button>`}`
  })} />`;
}

// ---------- cambiar el PIN ----------
// El propio PIN se cambia sabiendo el actual; quien maneja el equipo puede poner uno nuevo a otros sin saberlo.
function Pin({ d, cerrar }) {
  const { S, yo, puede, abrir } = useApp();
  const p0 = S.perfiles.find(p => p.id === d.pid); if (!p0) return null;
  const soyYo = p0.id === yo.id, pideActual = soyYo && !!p0.pin;
  const [f, setF] = useState({ actual: '', nuevo: '', otra: '' });
  const [mal, setMal] = useState(0);
  const pon = o => setF(x => Object.assign({}, x, o));
  const solo4 = v => v.replace(/\D/g, '').slice(0, 4);
  const volver = () => { if (d.volver) abrir('perfil', { pid: p0.id }); };
  const guardar = c => {
    if (pideActual && !pinValido(p0, f.actual)) { setMal(Date.now()); avisar('El PIN actual no es ese'); return; }
    if (!/^\d{4}$/.test(f.nuevo)) { avisar('El PIN nuevo son 4 números'); return; }
    if (f.nuevo !== f.otra) { setMal(Date.now()); avisar('Los dos PIN nuevos no son iguales'); return; }
    cambiarPin(p0.id, f.nuevo); c(() => { avisar('PIN ' + (p0.pin ? 'cambiado' : 'puesto') + (soyYo ? '' : ' a ' + p0.n.split(' ')[0])); volver(); });
  };
  const quitar = c => {
    if (pideActual && !pinValido(p0, f.actual)) { setMal(Date.now()); avisar('Escribe primero el PIN actual'); return; }
    cambiarPin(p0.id, ''); c(() => { avisar('PIN quitado'); volver(); });
  };
  const Campo = (k, t, ph) => html`<label class="campo"><span>${t}</span><input class="num pin-campo" type="password" inputmode="numeric" maxlength="4" autocomplete=${k === 'actual' ? 'current-password' : 'new-password'} value=${f[k]} placeholder=${ph} onInput=${e => pon({ [k]: solo4(e.target.value) })} /></label>`;
  return html`<${Hoja} titulo=${(p0.pin ? 'Cambiar PIN' : 'Poner PIN') + (soyYo ? '' : ' de ' + p0.n.split(' ')[0])} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<span class="sub" style="line-height:1.45;margin-top:-4px">${soyYo ? 'Con el PIN nadie más puede entrar con tu perfil.' : 'Dale el PIN nuevo a ' + p0.n.split(' ')[0] + '. Puede cambiarlo después desde su perfil.'}</span>
      <div class=${'pila' + (mal ? ' sacude' : '')} key=${mal} style="gap:12px">
        ${pideActual && Campo('actual', 'PIN actual', '····')}
        <div class="rejilla-2" style="gap:10px">${Campo('nuevo', 'PIN nuevo', '····')}${Campo('otra', 'Repítelo', '····')}</div>
      </div>
      ${f.nuevo.length === 4 && f.otra.length === 4 && html`<span class=${'sub entra ' + (f.nuevo === f.otra ? 'in' : 'out')} style="font-weight:600">${f.nuevo === f.otra ? '✓ Los dos coinciden' : 'No coinciden'}</span>`}`,
    pie: html`<button type="button" class="btn toca" onClick=${() => guardar(c)}>Guardar PIN</button>${p0.pin && html`<button type="button" class="btn2 rojo toca" style="min-height:50px;border-radius:25px" onClick=${() => quitar(c)}>Quitar el PIN</button>`}`
  })} />`;
}

function Rol({ d, cerrar }) {
  const [n, setN] = useState('');
  return html`<${Hoja} titulo="Nuevo rol" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<label class="campo"><span>Nombre del rol</span><input type="text" value=${n} placeholder="Ej.: Repartidor, Contador" onInput=${e => setN(e.target.value)} /></label>
      <span class="sub">Empieza solo con “Vender y cobrar”. Después le das los permisos que quieras.</span>`,
    pie: html`<button type="button" class="btn toca" onClick=${() => { if (!n.trim()) { avisar('Escribe el nombre'); return; } nuevoRol(n.trim()); c(() => avisar('Rol creado: ' + n.trim())); }}>Crear rol</button>`
  })} />`;
}

// ---------- borrar un rol (con “Deshacer”) ----------
function RolBorrar({ d, cerrar }) {
  const { S } = useApp();
  const r0 = S.roles.find(r => r.id === d.rid);
  const otros = S.roles.filter(r => r.id !== d.rid && r.id !== 'dueno' && !r.fijo);
  const quienes = r0 ? perfilesConRol(r0.id) : [];
  const [dest, setDest] = useState((otros.find(r => r.id === 'cajero') || otros[0] || {}).id || '');
  if (!r0) return null;
  const listo = c => {
    if (quienes.length && !dest) { avisar('Elige a qué rol pasan'); return; }
    const u = conDeshacer(() => borrarRol(r0.id, dest), 'Rol ' + r0.n + ' borrado');
    c(() => avisarDeshacer('Rol ' + r0.n + ' borrado', u && (() => { u(); avisar('Listo: lo recuperaste'); })));
  };
  return html`<${Hoja} titulo=${'Borrar el rol ' + r0.n} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`${quienes.length ? html`<span class="sub" style="line-height:1.5">${quienes.length === 1 ? 'Una persona tiene' : quienes.length + ' personas tienen'} este rol: <b style="color:var(--ink)">${quienes.map(p => p.n.split(' ')[0]).join(', ')}</b>. ¿A qué rol pasan?</span>
        <div class="chips">${otros.map(r => html`<button type="button" key=${r.id} class=${'chip toca' + (dest === r.id ? ' on' : '')} onClick=${() => setDest(r.id)}>${r.n}</button>`)}</div>
        <span class="sub faint">Tendrán los permisos de ese rol desde ya.</span>`
      : html`<span class="sub" style="line-height:1.5">Nadie tiene este rol. Se borra y ya no aparece al crear perfiles.</span>`}
      <span class="sub faint">Queda anotado en el registro de cambios.</span>`,
    pie: html`<button type="button" class="btn toca" style="background:var(--out)" onClick=${() => listo(c)}>Borrar el rol</button>${Pie2('Cancelar', () => c())}`
  })} />`;
}

// ---------- datos del negocio ----------
function Negocio({ d, cerrar }) {
  const { S, P, T, abrir: abrirH } = useApp();
  const n = S.negocio, N = useNube();
  const [f, setF] = useState({ nombre: n.nombre, razon: n.razon || '', fiscal: n.fiscal || '', tipo: n.tipo, escala: n.escala, pais: n.pais, logo: n.logo || '', tel: n.tel || '', correo: n.correo || '', dir: n.dir || '' });
  const [latido, setLatido] = useState(false);
  // Logo: se elige una imagen del teléfono o la computadora y se achica para guardarla.
  const elegirLogo = async e => {
    const a = e.target.files && e.target.files[0]; e.target.value = '';
    if (!a) return;
    if (!/^image\//.test(a.type)) { avisar('Elige una imagen (PNG, JPG o similar)'); return; }
    try { pon({ logo: await achicarImagen(a, 256) }); setLatido(true); setTimeout(() => setLatido(false), 380); } catch (er) { avisar('No pude abrir esa imagen'); }
  };
  const pon = o => setF(x => Object.assign({}, x, o));
  const P2 = pais(f.pais), T2 = tipo(f.tipo), otroPais = f.pais !== n.pais;
  const guardar = c => {
    if (!f.nombre.trim()) { avisar('Escribe el nombre'); return; }
    const cambios = { nombre: f.nombre.trim(), razon: f.razon.trim(), fiscal: f.fiscal.trim(), tipo: f.tipo, escala: f.escala, pais: f.pais, logo: f.logo, tel: f.tel.trim(), correo: f.correo.trim(), dir: f.dir.trim() };
    // Otro país: sus formas de pago e impuesto. La tasa se vuelve a leer.
    if (otroPais) Object.assign(cambios, { pays: P2.pays.slice(), taxOn: P2.tax[1] > 0 });
    const que = 'Cambió los datos del negocio' + (otroPais ? ' (país: ' + P.n + ' → ' + P2.n + ')' : '') + (f.tipo !== n.tipo ? ' (tipo: ' + T.n + ' → ' + T2.n + ')' : '') + (f.logo !== (n.logo || '') ? (f.logo ? ' (logo nuevo)' : ' (quitó el logo)') : '');
    cambiarNegocio(cambios, que);
    if (otroPais) guardarTasa({ modo: 'auto', valor: 0, fecha: '', fuente: 'oficial' });
    c(() => avisar('Datos guardados'));
  };
  return html`<${Hoja} titulo=${n.escala === 'empresa' ? 'Datos de la empresa' : 'Datos del negocio'} onCerrar=${cerrar} contenido=${c => ({
    // Como la propuesta aprobada (1 dic): tres grupos en tarjetas, una sola columna, cada fila se toca para escribir.
    cuerpo: html`
      <div class="dn-card">
        <div class="dn-fila dn-nombre">
          <label class="toca dn-logo" style="cursor:pointer" aria-label="Elegir el logo"><span class=${'logo-envuelto' + (latido ? ' cambio' : '')}><${MarcaNegocio} n=${{ nombre: f.nombre || n.nombre, logo: f.logo }} t=${58} /></span><span class="dn-cam"><${Icono} n="camara" t=${13} g=${2.2} /></span><input type="file" accept="image/*" hidden onChange=${elegirLogo} /></label>
          <label class="crece dn-col"><span class="dn-k">Nombre</span><input class="dn-in dn-grande" type="text" value=${f.nombre} placeholder="Nombre del negocio" autocomplete="organization" onInput=${e => pon({ nombre: e.target.value })} />
            ${f.logo ? html`<button type="button" class="enlace-tasa toca dn-quitar" onClick=${e => { e.preventDefault(); pon({ logo: '' }); }}>Quitar el logo</button>` : html`<span class="dn-nota">Toca el cuadro para poner tu logo</span>`}</label>
        </div>
        <button type="button" class="dn-fila dn-boton toca" onClick=${() => c(() => abrirH('rubro'))}><span class="crece dn-col"><span class="dn-k">A qué se dedica</span><span class="dn-v"><${Icono} n=${T.icono} t=${17} />${T.n}</span></span><span class="dn-chev"><${Icono} n="sig" t=${16} /></span></button>
      </div>
      ${T2.inv !== T.inv && html`<span class="sub entra" style="line-height:1.45">${T2.inv ? 'Ahora vas a llevar inventario: ponle existencia a tus productos en Inventario.' : 'Ahora vendes servicios: se deja de contar el inventario.'}</span>`}
      <div class="dn-tit">Sale en tus recibos</div>
      <div class="dn-card">
        <label class="dn-fila"><span class="dn-k">Teléfono</span><input class="dn-in" type="tel" inputmode="tel" value=${f.tel} placeholder="Agregar" autocomplete="tel" onInput=${e => pon({ tel: e.target.value })} /></label>
        <label class="dn-fila"><span class="dn-k">Dirección</span><input class="dn-in" type="text" value=${f.dir} placeholder="Agregar" autocomplete="street-address" onInput=${e => pon({ dir: e.target.value })} /></label>
      </div>
      <div class="dn-tit">Facturación</div>
      <div class="dn-card">
        <div class="dn-inter"><${Interruptor} on=${f.escala === 'empresa'} titulo="Es una empresa" sub="Con varios locales; pide razón social y ${P2.fiscal[0]}" onCambio=${on => { const o = on ? 'empresa' : 'negocio'; if (o === 'negocio' && n.sucursales.length > 1) { avisar('Tienes ' + n.sucursales.length + ' locales: un negocio tiene uno solo'); return; } if (o === 'empresa' && soloUnLocal(N.plan)) { avisar('Para ser empresa con varias sedes, cámbiate al plan Empresa en Más → Mi suscripción'); return; } pon({ escala: o }); }} /></div>
        <label class="dn-fila"><span class="dn-k">Razón social${f.escala === 'empresa' ? '' : ' (opcional)'}</span><input class="dn-in" type="text" value=${f.razon} placeholder=${(f.nombre || 'Agregar') + (f.nombre && P2.suf ? ' ' + P2.suf : '')} onInput=${e => pon({ razon: e.target.value })} /></label>
        <label class="dn-fila"><span class="dn-k">${P2.fiscal[0]}${f.escala === 'empresa' ? '' : ' (opcional)'}</span><input class="dn-in" type="text" value=${f.fiscal} placeholder=${P2.fiscal[1] || 'Agregar'} onInput=${e => pon({ fiscal: e.target.value })} /></label>
      </div>
      <div class="dn-tit">Para ti</div>
      <div class="dn-card">
        <label class="dn-fila"><span class="dn-k">Correo para avisos</span><input class="dn-in" type="email" inputmode="email" value=${f.correo} placeholder="Agregar" autocomplete="email" onInput=${e => pon({ correo: e.target.value })} /></label>
        <div class="dn-fila dn-pais"><span class="dn-k">País y moneda</span><${CampoOpcion} valor=${f.pais} titulo="País y moneda" ic="mundo" opciones=${PAISES.filter(x => paisActivo(x.id) || x.id === n.pais).map(x => ({ v: x.id, n: x.n, sub: x.cur, pre: html`<${Bandera} id=${x.id} t=${26} />` }))} onCambio=${v => pon({ pais: v })} /><span class="dn-nota">${P2.cur}</span></div>
      </div>
      <span class="sub" style="margin:-4px 6px 0;font-size:12.5px">El correo no sale en los recibos: solo te llegan avisos.</span>
      ${otroPais && html`<div class="tarjeta fila entra" style="background:var(--amber-soft);box-shadow:none;gap:10px;align-items:flex-start"><${Icono} n="alerta" t=${18} c="var(--amber)" /><span class="sub" style="color:var(--ink);line-height:1.45"><b>Ojo:</b> los precios y montos guardados no se convierten. Si cambias de ${P.cur} a ${P2.cur}, el número se queda igual. Las formas de pago pasan a las de ${P2.n}.</span></div>`}`,
    pie: html`<button type="button" class="btn toca" onClick=${() => guardar(c)}>Guardar</button>`
  })} />`;
}

// ---------- tasas del dólar (Venezuela y Argentina) ----------
// Arriba, solo las tasas que se usan hoy (y para qué forma sirve cada una). Debajo, cada forma de cobro en
// bolívares con tres fichas: BCV $, BCV € u Otra (paralela, USDT o propia). Las formas en dólares, plegadas.
function Tasa({ d, cerrar }) {
  const { S, P, D, enLinea, puede, abrir } = useApp();
  // Todos pueden ver las tasas; solo las cuentas habilitadas (“Cambiar las tasas”) pueden cambiarlas.
  const editar = puede('tasas');
  const resumenTasas = infoTasas(S, P, D);
  const ve = P.id === 'VE', mon = ve ? 'Bs ' : P.s + ' ', extras = TASAS_EXTRA[P.id] || [];
  // Solo Venezuela y Argentina tienen de dónde leer la tasa sola; en los demás países se escribe a mano.
  const conFuente = P.id === 'VE' || P.id === 'AR';
  const [modo, setModo] = useState(conFuente ? S.tasa.modo || 'auto' : 'manual');
  const [fuente, setFuente] = useState(S.tasa.fuente || 'oficial');
  const [valor, setValor] = useState(S.tasa.valor ? String(S.tasa.valor).replace('.', ',') : '');
  const [otras, setOtras] = useState(() => extras.reduce((o, x) => (o[x.k] = S.tasas[x.k] && S.tasas[x.k].valor ? String(S.tasas[x.k].valor).replace('.', ',') : '', o), {}));
  const [porPago, setPorPago] = useState(Object.assign({}, S.negocio.tasaPago));
  const [euro, setEuro] = useState(S.tasas.euro && S.tasas.euro.valor ? String(S.tasas.euro.valor).replace('.', ',') : '');
  const [leyendo, setLeyendo] = useState('');
  const [aMano, setAMano] = useState(conFuente ? '' : 'principal');
  // La tasa del euro se puede usar aunque no se acepten euros: para cobrar en Bs alguna forma de pago a la tasa del euro.
  const conEuroTasa = !!S.negocio.euro || conFuente;
  const nf = new Intl.NumberFormat(P.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const t = numero(valor);
  const valorDe = k => k === 'principal' ? (t || D.tasa) : k === 'euro' ? (numero(euro) || (S.negocio.euro || Object.values(porPago).includes('euro') ? D.tasaEur : 0)) : numero(otras[k]);
  const ponDe = (k, v) => { if (k === 'principal') setValor(v); else if (k === 'euro') setEuro(v); else setOtras(o => Object.assign({}, o, { [k]: v })); };
  const leerYa = async (k, fu) => {
    if (!enLinea) { avisar('Sin internet: escríbela a mano'); return; }
    setLeyendo(k); const v = await leerTasa(P.id, k === 'principal' ? (fu || fuente) : k); setLeyendo('');
    if (!v) { avisar('No se pudo leer. Prueba más tarde o escríbela a mano'); return; }
    ponDe(k, String(v).replace('.', ','));
    avisar('Leída: ' + mon + nf.format(v));
  };
  const guardar = c => {
    if (modo === 'manual' && !t) { avisar('Escribe la tasa'); return; }
    const falta = Object.keys(porPago).find(m => porPago[m] && porPago[m] !== 'euro' && !numero(otras[porPago[m]]) && !(S.tasas[porPago[m]] || {}).valor);
    if (falta) { avisar('Escribe la tasa ' + nomTasa(porPago[falta]).toLowerCase() + ' para ' + falta); return; }
    const leida = modo === 'auto' && t && (fuente === S.tasa.fuente || t !== S.tasa.valor);
    guardarTasa(modo === 'manual' || leida ? { modo, fuente, valor: t } : { modo, fuente, fecha: '' }, D.bonito);
    extras.forEach(x => { const v = numero(otras[x.k]); if (v && v !== (S.tasas[x.k] || {}).valor) guardarTasaExtra(x.k, { valor: v, modo: 'manual' }); });
    const ev = numero(euro); if (ev && ev !== (S.tasas.euro || {}).valor) guardarTasaExtra('euro', { valor: ev, modo: 'manual' });
    cambiarNegocio({ tasaPago: porPago });
    c(() => avisar('Tasas guardadas'));
  };
  // Leer de una vez todas las que se usan y tienen de dónde leerse.
  const leerTodas = async () => {
    if (!enLinea) { avisar('Sin internet: escríbelas a mano'); return; }
    setLeyendo('todas');
    const ks = ['principal'].concat(enUso.filter(k => k === 'euro' || (extras.find(x => x.k === k) || {}).auto));
    let n = 0;
    for (const k of ks) { const v = await leerTasa(P.id, k === 'principal' ? fuente : k); if (v) { n++; ponDe(k, String(v).replace('.', ',')); } }
    setLeyendo(''); avisar(n ? n + (n === 1 ? ' tasa leída' : ' tasas leídas') + '. Toca Guardar' : 'No se pudo leer. Prueba más tarde o escríbelas a mano');
  };
  const nomTasa = k => k === 'principal' || !k ? ((resumenTasas[0] || {}).n || 'Tasa principal') : k === 'euro' ? (ve ? 'Euro BCV' : 'Euro') : k === 'propia' ? 'Propia' : (extras.find(x => x.k === k) || {}).n || k;
  // Formas que se cobran en la otra moneda (en Venezuela: bolívares) y las demás.
  const enOtra = S.negocio.pays.filter(m => cobraEnOtra(P, m));
  const enDolar = S.negocio.pays.filter(m => !enOtra.includes(m));
  const deForma = m => porPago[m] || 'principal';
  const quienes = k => S.negocio.pays.filter(m => deForma(m) === k);
  // Tasas en uso: la principal siempre; el euro si se aceptan euros o alguna forma lo usa; las otras si alguna forma las usa.
  const enUso = ['principal'].concat(conEuroTasa && (S.negocio.euro || quienes('euro').length) ? ['euro'] : [], extras.filter(x => quienes(x.k).length).map(x => x.k));
  const ESTADO = { hoy: ['Leída hoy', 'ok'], 'a mano': ['Escrita a mano', 'av'], vieja: ['Sin actualizar', 'av'], estimada: ['Falta actualizar', 'av'] };
  const estadoDe = k => {
    if (k === 'principal') { const r = resumenTasas[0]; if (modo === 'manual' && conFuente) return ['Escrita a mano', 'av']; return r ? ESTADO[r.estado] : ['', '']; }
    if (k === 'euro') { const e = S.tasas.euro; return numero(euro) && e && numero(euro) !== e.valor ? ['Escrita a mano', 'av'] : e && e.fecha === diaClave(Date.now()) ? ['Leída hoy', 'ok'] : e && e.valor ? ['Sin actualizar', 'av'] : ['Falta actualizar', 'av']; }
    return numero(otras[k]) ? ['Escrita a mano', 'av'] : ['Falta escribirla', 'av'];
  };
  const lista = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1];
  // Historial de la tasa principal: últimos 30 días.
  const hist = (S.historialTasas || []).filter(h => h.f === (S.tasa.fuente || 'oficial')).slice(-30);
  const cambio = hist.length > 1 ? (hist[hist.length - 1].v / hist[hist.length - 2].v - 1) * 100 : 0;
  const mes = hist.length > 1 ? (hist[hist.length - 1].v / hist[0].v - 1) * 100 : 0;
  // Campo para escribir una tasa, con “Leer” si se puede leer de internet (solo en “Otra”: arriba ya está “Actualizar de internet”).
  const CampoTasa = (k, auto) => html`<div class="fila entra" style="gap:8px">
    <div class="pago-monto crece" style="min-height:48px"><span class="pago-moneda" style="display:grid;place-items:center">${mon.trim()}</span><input class="num" type="text" inputmode="decimal" autocomplete="off" placeholder=${valorDe(k) ? nf.format(valorDe(k)) : 'Escribe la tasa'} value=${k === 'principal' ? valor : k === 'euro' ? euro : otras[k]} aria-label=${'Tasa ' + nomTasa(k)} onInput=${e => { ponDe(k, e.target.value); if (k === 'principal' && conFuente) setModo('manual'); }} /></div>
    ${auto && html`<button type="button" class=${'btn2 chico toca' + (leyendo === k ? ' apagado' : '')} style="min-height:48px" aria-label=${'Leer de internet la tasa ' + nomTasa(k)} onClick=${() => { if (k === 'principal') setModo('auto'); leerYa(k); }}><${Icono} n="refrescar" t=${14} />${leyendo === k ? 'Leyendo…' : 'Leer'}</button>`}
  </div>`;
  // Tarjeta de una tasa: la de tus precios va grande y morada; las demás, blancas y más chicas.
  const Tarjeta = (k, grande) => { const v = valorDe(k), est = estadoDe(k);
    const k2 = segunda(), soloDato = k === 'principal' && k2;
    // Textos cortos: quién usa cada tasa ya se ve abajo, en cada forma de pago.
    const nom = grande ? 'Tus precios' : nomTasa(k);
    const det = grande ? (k2 ? 'Tasa ' + nomTasa(k).toLowerCase() : nomTasa(k)) : soloDato ? 'Solo como dato' : est[0];
    return html`<button type="button" key=${k} class=${'tasa-uso-t toca' + (grande ? ' grande' : '') + (aMano === k ? ' on' : '')} disabled=${!editar} aria-label=${nomTasa(k) + ': ' + (v ? mon + nf.format(v) : 'sin tasa') + (editar ? '. Tocar para escribirla a mano' : '')} onClick=${() => setAMano(aMano === k ? '' : k)}>
      <span class="crece pila" style="gap:2px;min-width:0"><span class="n">${nom}</span>
      <b class="num">${v ? mon + nf.format(v) : '—'}</b>
      ${grande && est[1] === 'av' && html`<span class="e av">${est[0]}${k === 'principal' && Math.abs(cambio) >= 0.05 ? ' · ' + (cambio > 0 ? '▲ ' : '▼ ') + Math.abs(cambio).toFixed(1).replace('.', ',') + ' %' : ''}</span>`}
      ${det && html`<span class="para">${det}</span>`}</span>
      ${editar && html`<${Icono} n="lapiz" t=${grande ? 20 : 16} c=${grande ? 'var(--accent-text)' : 'var(--muted)'} />`}
    </button>`; };
  // Fichas de cada forma: BCV $ / BCV € / Otra (y, con Otra, cuál y su número).
  const elegir = (m, k) => {
    setPorPago(Object.assign({}, porPago, { [m]: k === 'principal' ? undefined : k }));
    if (k === 'euro' && !numero(euro) && !(S.tasas.euro || {}).valor && conFuente && enLinea) leerYa('euro');
    const x = extras.find(e => e.k === k); if (x && x.auto && !numero(otras[k]) && enLinea) leerYa(k);
  };
  const Forma = m => { const k = deForma(m), esOtra = k !== 'principal' && k !== 'euro', v = valorDe(k);
    if (!editar) return html`<div class="fila tasa-forma" key=${m} style="gap:10px;min-height:40px"><span class="simb"><${Icono} n=${simbolo(m)} t=${13} g=${2.2} /></span><b class="crece" style="font-size:15px">${m}</b><span class="sub num">${nomTasa(k)} · ${v ? mon + nf.format(v) : '—'}</span></div>`;
    return html`<div class="pila tasa-forma" key=${m} style="gap:8px">
      <div class="fila" style="gap:10px"><span class="crece pila" style="gap:1px;min-width:0"><b style="font-size:15px">${m}</b><span class="sub num" style="font-size:12px">${v ? (ve ? '$1 = ' : '1 US$ = ') + mon + nf.format(v) : ''}</span></span>
      <div class="fichas-tasa segmento">${[['principal', ve ? 'BCV $' : 'Principal']].concat(conEuroTasa ? [['euro', ve ? 'BCV €' : 'Euro']] : [], extras.length ? [['otra', 'Otra']] : []).map(([o, n]) => { const on = o === 'otra' ? esOtra : k === o;
        return html`<button type="button" key=${o} class=${'toca' + (on ? ' on' : '')} aria-pressed=${on ? 'true' : 'false'} aria-label=${n + ' para ' + m} onClick=${() => elegir(m, o === 'otra' ? (esOtra ? k : extras[0].k) : o)}>${n}</button>`; })}</div></div>
      ${esOtra && html`<div class="tasa-otra entra">
        <${Chips} opciones=${extras.map(x => ({ v: x.k, n: nomTasa(x.k) }))} valor=${k} onCambio=${v2 => elegir(m, v2)} chico />
        ${CampoTasa(k, (extras.find(x => x.k === k) || {}).auto)}
      </div>`}
    </div>`; };
  // Segunda tasa: la que más usan las formas en Bs, si no es la BCV.
  function segunda() { const c = {}; enOtra.forEach(m => { const k = deForma(m); if (k !== 'principal') c[k] = (c[k] || 0) + 1; }); return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || ''; }
  const k2 = segunda();
  const kP = k2 || 'principal', vP = valorDe(kP);
  // “Usar una tasa propia”: atajo para que todas las formas en Bs cobren con la propia (lo mismo que elegir Otra → Propia en cada una).
  const conPropia = !!extras.find(x => x.k === 'propia') && enOtra.length > 0;
  const usarPropia = on => {
    const n = Object.assign({}, porPago); enOtra.forEach(m => { n[m] = on ? 'propia' : undefined; }); setPorPago(n);
    setAMano(on ? 'propia' : '');
  };
  return html`<${Hoja} titulo=${'Tasas de hoy'} onCerrar=${() => { cerrar(); if (d.volver) setTimeout(() => abrir('cobrar', d.volver), 0); }} contenido=${c => ({
    cuerpo: html`
      ${enOtra.length > 0 && vP > 0 && html`<p class="sub num" style="margin:0">$10 = ${mon + nf.format(10 * vP)}</p>`}
      <div class="tasa-uso" data-guia="tasas-uso">
        ${Tarjeta(kP, true)}
        ${enUso.filter(k => k !== kP).map(k => Tarjeta(k))}
        ${editar && aMano && (enUso.includes(aMano) || aMano === kP) && html`<div class="pila" style="gap:6px">${CampoTasa(aMano, false)}
          ${aMano === 'principal' && conFuente && modo === 'manual' && html`<button type="button" class="btn2 chico toca entra" style="align-self:center" onClick=${() => { setModo('auto'); leerYa('principal'); }}>Volver a la tasa automática</button>`}</div>`}
      </div>
      ${!editar && html`<div class="tarjeta fila" style="background:var(--fill2);box-shadow:none;gap:10px"><${Icono} n="candado" t=${16} c="var(--muted)" /><span class="sub" style="line-height:1.45">Puedes verlas. Cambiarlas lo hacen las cuentas habilitadas.</span></div>`}
      ${editar && conPropia && html`<div data-guia="tasas-ver"><${Interruptor} on=${!!k2} onCambio=${usarPropia} titulo="Usar una tasa propia" sub=${'Todos los ' + (ve ? 'Bs' : P.cur) + ' salen solo con ella'} /></div>`}
      ${P.id === 'AR' && editar && html`<div class="campo"><span>¿Qué dólar muestras?</span><${Chips} opciones=${FUENTES_AR} valor=${fuente} onCambio=${v => { setFuente(v); setModo('auto'); leerYa('principal', v); }} chico /></div>`}
      ${enOtra.length > 0 && html`<span class="tasa-grupo">${editar ? 'Cada forma en ' + (ve ? 'bolívares' : P.cur) : 'Con qué tasa se cobra'}</span>
        <div class="pila" style="gap:14px" data-guia="tasas-formas">${enOtra.map(Forma)}</div>
`}
      ${editar && enDolar.length > 0 && html`<details class="avanzado"><summary>Formas en ${ve ? 'dólares' : 'otra moneda'}</summary>
        <div class="pila" style="gap:14px;padding-top:10px"><span class="sub">${lista(enDolar)} no se pasan a ${ve ? 'bolívares' : P.cur}: casi nunca necesitan tasa.</span>${enDolar.map(Forma)}</div></details>`}
      ${hist.length > 2 && html`<details class="avanzado">
        <summary>Cómo ha cambiado ${ve ? 'el dólar BCV' : 'la tasa'}</summary>
        <div style="padding-top:10px"><div class="fila" style="margin-bottom:6px"><span class="sub crece">Últimos ${hist.length} días</span><span class="sub num">${mes > 0 ? '+' : ''}${mes.toFixed(1).replace('.', ',')} % en el mes</span></div>
          <${Linea} datos=${hist.map(h => ({ l: h.dia.slice(8) + '/' + h.dia.slice(5, 7), v: h.v, tip: mon + nf.format(h.v) }))} alto=${100} id="tasa" ajustar /></div>
      </details>`}`,
    pie: editar ? html`<div class="fila" style="gap:8px">${conFuente && html`<button type="button" class=${'btn2 tasa-act toca' + (leyendo ? ' apagado' : '')} onClick=${() => { setModo('auto'); leerTodas(); }}><${Icono} n="refrescar" t=${16} />${leyendo === 'todas' ? 'Leyendo…' : 'Actualizar de internet'}</button>`}<button type="button" class="btn toca crece" onClick=${() => guardar(c)}>Guardar</button></div>` : html`<button type="button" class="btn2 toca" style="min-height:50px;border-radius:25px" onClick=${() => c()}>Listo</button>`
  })} />`;
}

// ---------- copias: restaurar una automática o un archivo ----------
function Copias({ d, cerrar }) {
  const { abrir } = useApp();
  const [lista, setLista] = useState(null);
  const archivo = useRef(null);
  useEffect(() => { listarCopias().then(setLista); }, []);
  const preguntar = (c, datos, de) => c(() => abrir('confirmar', {
    titulo: '¿Restaurar esta copia?', boton: 'Sí, restaurar',
    texto: 'Se vuelve a ' + de + ' (' + (datos.negocio ? datos.negocio.nombre + ', ' : '') + datos.ventas.length + ' ventas). Lo que tienes ahora se guarda aparte, así puedes volver si te arrepientes.',
    si: () => restaurar(datos).then(ok => avisar(ok ? 'Copia restaurada' : 'Esa copia no sirve'))
  }));
  const elegirArchivo = (c, e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    f.text().then(txt => { let x = null; try { x = JSON.parse(txt); } catch (er) { /* no es JSON */ }
      if (valido(x)) preguntar(c, x, 'el archivo “' + f.name + '”'); else avisar('Ese archivo no es una copia de Orbe Negocios'); });
    e.target.value = '';
  };
  const cuando = t => t ? fechaCorta(t) + ' · ' + hora(t) : 'Fecha desconocida';
  return html`<${Hoja} titulo="Restaurar una copia" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<span class="sub" style="line-height:1.45;margin-top:-6px">Una copia por día, las últimas 7. También puedes subir una que descargaste.</span>
      <div class="lista">${lista === null ? html`<p class="vacio">Buscando copias…</p>` : lista.length ? lista.map((x, i) => html`<button type="button" key=${x.k} class="item toca entra" style=${{ '--i': i, color: 'var(--ink)' }} onClick=${() => leerCopia(x.k).then(datos => datos ? preguntar(c, datos, 'la copia del ' + cuando(x.t)) : avisar('No se pudo leer esa copia'))}>
        <span class="simb-c" style="--c:var(--c1);width:34px;height:34px"><${Icono} n="guardar" t=${16} /></span>
        <span class="crece" style="display:flex;flex-direction:column;gap:1px"><b style="font-size:14px;font-weight:600">${cuando(x.t)}</b><span class="sub faint">${x.nombre} · ${x.negocio || 'sin negocio'} · ${x.ventas} ${x.ventas === 1 ? "venta" : "ventas"}</span></span>
        <${Icono} n="sig" t=${16} c="var(--faint)" /></button>`) : html`<p class="vacio">Todavía no hay copias. La primera se hace hoy.</p>`}</div>
      <input ref=${archivo} type="file" accept=".json,application/json" hidden onChange=${e => elegirArchivo(c, e)} />`,
    pie: html`<button type="button" class="btn2 acento toca" style="min-height:52px;border-radius:26px" onClick=${() => archivo.current && archivo.current.click()}><${Icono} n="subir" t=${16} />Subir un archivo de copia</button>`
  })} />`;
}

// ---------- registro de cambios ----------
function Registro({ d, cerrar }) {
  const { S } = useApp();
  const quien = id => { const p = S.perfiles.find(x => x.id === id); return p ? p.n : 'Alguien'; };
  const lista = (S.registro || []).slice().reverse();
  const [rev, setRev] = useState(null);
  const malo = rev && (rev.ventas || rev.cierres || rev.registro);
  return html`<${Hoja} titulo="Registro de cambios" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<span class="sub" style="margin-top:-6px">Anulaciones, devoluciones, borrados y cambios del negocio: quién y cuándo.</span>
      <div class="tarjeta fila" style=${{ background: rev ? (malo ? 'var(--out-soft)' : 'var(--in-soft)') : 'var(--fill2)', boxShadow: 'none', gap: '10px' }}>
        <${Icono} n=${rev && !malo ? 'check' : 'escudo'} t=${18} c=${rev ? (malo ? 'var(--out)' : 'var(--in)') : 'var(--accent)'} />
        <span class="sub crece" style="color:var(--ink);line-height:1.4">${!rev ? 'Cada venta, cierre y cambio queda firmado y encadenado al anterior. Si alguien lo altera, se nota.' : malo ? 'Algo se alteró: ' + (rev.ventas ? 'la venta #' + rev.ventas.x.n : rev.cierres ? 'el cierre Z #' + rev.cierres.x.n : 'un cambio del registro') + ' no coincide con su firma.' : 'Todo en orden: ' + rev.n + ' registros revisados, ninguno alterado.'}</span>
        <button type="button" class="btn2 chico acento toca" onClick=${() => setRev(revisarIntegridad())}>Revisar</button></div>
      <div class="lista">${lista.length ? lista.slice(0, 100).map((x, i) => html`<div class="item entra" key=${x.t + '' + i} style=${{ '--i': Math.min(i, 12) }}>
        <span class=${'logo redondo ' + TONOS[Math.max(0, S.perfiles.findIndex(p => p.id === x.por)) % 5]} style="width:32px;height:32px;font-size:12px">${iniciales(quien(x.por))}</span>
        <span class="crece" style="display:flex;flex-direction:column;gap:1px"><span style="font-size:14px">${x.que}</span><span class="sub faint">${quien(x.por).split(' ')[0]} · ${fechaCorta(x.t)} ${hora(x.t)}</span></span></div>`) : html`<p class="vacio">Todavía no hay cambios anotados.</p>`}</div>`,
    pie: null
  })} />`;
}

// ---------- remarcar precios en bloque ----------
function Remarcar({ d, cerrar }) {
  const { S, D, T } = useApp();
  const todos = listaProductos().filter(p => !(p.usd > 0));
  const [pct, setPct] = useState(10);
  const [otro, setOtro] = useState('');
  const [alcance, setAlcance] = useState(d.alcance || 'todos');
  const [redondear, setRedondear] = useState(true);
  const subieron = todos.filter(p => p.cAntes && p.c > p.cAntes), pocos = todos.filter(p => p.p > 0 && (p.p - p.c) / p.p < 0.2);
  const lista = alcance === 'subieron' ? subieron : alcance === 'margen' ? pocos : todos;
  const x = pct === 'otro' ? numero(otro) : pct;
  const nuevo = p => redondear ? D.bonito(p.p * (1 + x / 100)) : D.redondo(p.p * (1 + x / 100));
  return html`<${Hoja} titulo="Remarcar precios" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<span class="sub" style="margin-top:-6px;line-height:1.45">Sube (o baja) los precios de golpe. Los que están atados al dólar se actualizan solos y no entran aquí.</span>
      <div class="campo"><span>¿Cuánto?</span><${Chips} opciones=${[5, 10, 15, 20, 30].map(v => ({ v, n: '+' + v + ' %' })).concat([{ v: 'otro', n: 'Otro' }])} valor=${pct} onCambio=${setPct} /></div>
      ${pct === 'otro' && html`<label class="campo entra"><span>Porcentaje (usa − para bajar)</span><input class="num" type="text" inputmode="decimal" value=${otro} placeholder="Ej.: 12 o -5" onInput=${e => setOtro(e.target.value)} /></label>`}
      <div class="campo"><span>¿Cuáles?</span><${Chips} opciones=${[{ v: 'todos', n: 'Todos (' + todos.length + ')' }, { v: 'subieron', n: 'Les subió el costo (' + subieron.length + ')' }, { v: 'margen', n: 'Ganan menos de 20 % (' + pocos.length + ')' }]} valor=${alcance} onCambio=${setAlcance} chico /></div>
      <${Interruptor} on=${redondear} onCambio=${setRedondear} titulo="Redondear" sub="A números fáciles de cobrar" />
      <div class="tarjeta" style="background:var(--fill2);box-shadow:none;padding:4px 14px"><div class="lista">${lista.slice(0, 8).map(p => html`<div class="item"><span class="crece corta" style="font-size:14px">${p.n}</span><span class="sub num" style="text-decoration:line-through">${D.m(p.p)}</span><b class="num">${D.m(x ? nuevo(p) : p.p)}</b></div>`)}${lista.length > 8 ? html`<p class="sub" style="padding:8px 0">y ${lista.length - 8} más…</p>` : null}${lista.length ? null : html`<p class="vacio">No hay productos con ese filtro.</p>`}</div></div>`,
    pie: html`<button type="button" class=${'btn toca' + (x && lista.length ? '' : ' apagado')} onClick=${() => { if (!x || !lista.length) return; remarcar(lista.map(p => p.id), x, redondear ? D.bonito : D.redondo); c(() => avisar(lista.length + ' precios remarcados ' + (x > 0 ? '+' : '') + x + ' %')); }}>Remarcar ${lista.length} ${T.inv ? 'productos' : 'servicios'}</button>`
  })} />`;
}

// ---------- conciliar pagos con el banco ----------
function Conciliar({ d, cerrar }) {
  const { S, D, P } = useApp();
  const archivo = useRef(null);
  const [dias, setDias] = useState(7);
  const [encontrados, setEncontrados] = useState(null);
  const desde = Date.now() - dias * 86400000;
  const pagos = [];
  vigentes().filter(v => v.t >= desde).forEach(v => v.pagos.forEach((p, k) => { if (esElectronico(p.m) && p.v > 0) pagos.push({ clave: v.id + ':' + k, v, p }); }));
  const conRef = pagos.filter(x => x.p.ref), sinRef = pagos.filter(x => !x.p.ref);
  // Busca cada referencia en el texto del estado de cuenta (CSV, TXT o lo que exporte el banco).
  const leer = e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    f.text().then(txt => {
      const numeros = (txt.match(/\d{4,}/g) || []);
      const ok = conRef.filter(x => !x.p.ok && numeros.some(n => n.endsWith(x.p.ref) || x.p.ref.endsWith(n.slice(-6)))).map(x => x.clave);
      setEncontrados(ok);
      if (ok.length) verificarPagos(ok);
      avisar(ok.length ? (ok.length === 1 ? '1 pago confirmado' : ok.length + ' pagos confirmados') : 'Ninguna referencia coincidió');
    });
    e.target.value = '';
  };
  const pendientes = pagos.filter(x => !x.p.ok), listos = pagos.filter(x => x.p.ok);
  // Confirmar a mano: se abre la fila, se escribe (o revisa) la referencia y se confirma.
  const [abierto, setAbierto] = useState(null);
  const [refs, setRefs] = useState({});
  const refDe = x => refs[x.clave] !== undefined ? refs[x.clave] : (x.p.ref || '');
  // Sin referencia se pregunta antes: confirmar un pago no se deshace.
  const [seguro, setSeguro] = useState(null);
  const confirmar = (x, sinRef) => {
    const r = refDe(x).replace(/\s+/g, '');
    if (!r && !sinRef) { setSeguro(x.clave); return; }
    confirmarPago(x.clave, r); setAbierto(null); setSeguro(null); avisar('Pago confirmado');
  };
  const abrirFila = k => { setAbierto(k); setSeguro(null); };
  const Fila = x => html`<div class="pila" key=${x.clave} style="gap:8px;padding:8px 0">
    <div class="fila" style="gap:10px"><span class="crece" style="display:flex;flex-direction:column;gap:1px;min-width:0"><b class="corta" style="font-size:14px;font-weight:600">#${x.v.n} · ${x.p.m}${x.p.ref ? ' · Ref ' + x.p.ref : ''}</b><span class="sub faint">${fechaCorta(x.v.t)} ${hora(x.v.t)}</span></span>
      <b class="num">${D.m(x.p.v)}</b>${x.p.ok ? html`<span class="pildora t-ver">✓ Confirmado</span>` : abierto === x.clave ? null : html`<button type="button" class="btn2 chico verde toca" onClick=${() => abrirFila(x.clave)}>Confirmar</button>`}</div>
    ${!x.p.ok && abierto === x.clave && seguro === x.clave ? html`<div class="tarjeta pila entra" style="box-shadow:none;background:var(--amber-soft);gap:10px;padding:12px">
      <div class="fila" style="gap:10px;align-items:flex-start"><${Icono} n="alerta" t=${18} c="var(--amber)" /><span class="sub" style="color:var(--ink);line-height:1.45"><b>¿Seguro que confirmas este pago sin referencia?</b> Confirmar no se deshace.</span></div>
      <div class="fila" style="gap:8px;justify-content:center"><button type="button" class="btn2 chico toca" onClick=${() => setSeguro(null)}>Volver</button><button type="button" class="btn2 chico lleno toca" onClick=${() => confirmar(x, true)}>Sí, confirmar</button></div></div>`
    : !x.p.ok && abierto === x.clave && html`<div class="fila entra" style="gap:8px"><label class="campo crece" style="min-width:0"><input class="num" type="text" inputmode="numeric" autocomplete="off" maxlength="20" placeholder="Referencia (opcional)" aria-label="Número de referencia" value=${refDe(x)} onInput=${e => setRefs(Object.assign({}, refs, { [x.clave]: e.target.value }))} style="min-height:44px" /></label>
      <button type="button" class="btn2 chico lleno toca" onClick=${() => confirmar(x)}>Confirmar pago</button><button type="button" class="btn2 chico toca" aria-label="Cancelar" onClick=${() => setAbierto(null)}>✕</button></div>`}</div>`;
  return html`<${Hoja} titulo="Pagos por confirmar" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<span class="sub" style="margin-top:-6px">Confírmalos cuando los veas en el banco.</span>
      <${Chips} opciones=${[{ v: 1, n: 'Hoy' }, { v: 7, n: '7 días' }, { v: 30, n: '30 días' }]} valor=${dias} onCambio=${setDias} chico />
      <div class="rejilla-3">${[['Confirmados', listos.length, 'var(--in)'], ['Por confirmar', pendientes.length, 'var(--amber)'], ['Sin referencia', sinRef.length, 'var(--muted)']].map(k => html`<div class="tarjeta cifra" style="background:var(--fill2);box-shadow:none;padding:12px"><span class="sub" style="font-size:11px">${k[0]}</span><b class="num" style=${{ color: k[2], fontSize: '20px' }}>${k[1]}</b></div>`)}</div>
      <div class="lista">${pendientes.concat(listos).slice(0, 40).map(Fila)}${pagos.length ? null : html`<p class="vacio">No hay pagos por transferencia, Pago Móvil o punto en estos días.</p>`}</div>
      <input ref=${archivo} type="file" accept=".csv,.txt,text/csv,text/plain" hidden onChange=${leer} />`,
    pie: html`<button type="button" class="btn2 toca" onClick=${() => archivo.current && archivo.current.click()}><${Icono} n="subir" t=${18} />Subir estado de cuenta</button>`
  })} />`;
}

// ---------- quitar ceros a la moneda (redenominación) ----------
function Ceros({ d, cerrar }) {
  const { S, P, D } = useApp();
  const [n, setN] = useState(3);
  const ve = P.id === 'VE', f = Math.pow(10, n), ej = ve ? D.tasa : (listaProductos()[0] || { p: 1000 }).p;
  return html`<${Hoja} titulo="Quitar ceros a la moneda" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<p style="margin:0;line-height:1.5">Cuando el gobierno le quita ceros a la moneda, Orbe convierte todo de una vez: ${ve ? 'las tasas guardadas (tus precios están en dólares y no cambian)' : 'precios, costos, ventas, deudas y gastos'}. El historial se mantiene.</p>
      <div class="campo"><span>¿Cuántos ceros?</span><${Chips} opciones=${[3, 5, 6].map(v => ({ v, n: v + ' ceros' }))} valor=${n} onCambio=${setN} /></div>
      <div class="tarjeta fila" style="background:var(--fill2);box-shadow:none;justify-content:space-between"><span class="sub">${ve ? 'Tasa' : 'Ejemplo'}</span><span class="num"><span style="text-decoration:line-through;opacity:.6">${ej.toLocaleString(P.loc)}</span> → <b>${(Math.round(ej / f * 100) / 100).toLocaleString(P.loc)}</b></span></div>
      <span class="sub">Antes se guarda una copia, por si hay que volver atrás.</span>`,
    pie: html`<button type="button" class="btn toca" style="background:var(--out)" onClick=${() => c(() => quitarCeros(n).then(() => avisar('Listo: se quitaron ' + n + ' ceros')))}>Quitar ${n} ceros</button>`
  })} />`;
}

// ---------- cierres Z ----------
function Cierres({ d, cerrar }) {
  const { S, D, abrir } = useApp();
  const lista = S.cierres.slice().reverse();
  return html`<${Hoja} titulo="Cierres del día" onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<span class="sub" style="margin-top:-6px">Cada cierre Z queda numerado y firmado. Toca uno para verlo o imprimirlo.</span>
      <div class="lista">${lista.length ? lista.map((z, i) => html`<button type="button" class="item toca entra" key=${z.id} style=${{ '--i': Math.min(i, 12), color: 'var(--ink)' }} onClick=${() => c(() => abrir('cierreZ', { id: z.id }))}>
        <span class="simb-c" style="--c:var(--c1);width:34px;height:34px"><${Icono} n="candado" t=${15} /></span>
        <span class="crece" style="display:flex;flex-direction:column;gap:1px"><b style="font-size:14px;font-weight:600">Cierre Z #${z.n || S.cierres.indexOf(z) + 1}</b><span class="sub faint">${fechaCorta(z.t)} ${hora(z.t)}${z.resumen && z.resumen.dif ? ' · ' + (z.resumen.dif < 0 ? 'faltaron ' : 'sobraron ') + D.m(Math.abs(z.resumen.dif)) : ' · cuadró'}</span></span>
        <b class="num">${D.m(z.resumen ? z.resumen.total : 0)}</b></button>`) : html`<p class="vacio">Todavía no hay cierres.</p>`}</div>`,
    pie: null
  })} />`;
}
function CierreZ({ d, cerrar }) {
  const { S, D, P, tel } = useApp();
  const z = S.cierres.find(x => x.id === d.id);
  if (!z) return null;
  const quien = (S.perfiles.find(p => p.id === z.por) || {}).n;
  const pp = (z.resumen && z.resumen.porPago) || {};
  const linea = (a, b, fuerte) => html`<span class="fila" style=${{ justifyContent: 'space-between', gap: '8px', fontWeight: fuerte ? 700 : 400, color: fuerte ? 'inherit' : '#625f7d' }}><span>${a}</span><span>${b}</span></span>`;
  // El cierre como documento formal en PDF (para guardarlo, mandarlo o imprimirlo en carta).
  const pdfZ = async x => {
    try { const [{ pdfCierreZ }, { compartirArchivo }] = await Promise.all([import('../documentos.js'), import('../papel.js')]);
      await compartirArchivo(await pdfCierreZ(x, { S, P, D }), 'Cierre-Z-' + (x.n || S.cierres.indexOf(x) + 1) + '.pdf'); }
    catch (e) { avisar('No pude preparar el PDF. Prueba otra vez.'); }
  };
  return html`<${Hoja} titulo=${'Cierre Z #' + (z.n || S.cierres.indexOf(z) + 1)} onCerrar=${cerrar} contenido=${c => ({
    cuerpo: html`<div style="border-radius:16px;background:#f7f6fc;color:#1a1733;padding:16px;display:flex;flex-direction:column;gap:7px;font-size:13px;font-family:ui-monospace,Menlo,Consolas,monospace">
      ${S.negocio.logo && html`<img src=${S.negocio.logo} alt="" style="display:block;margin:0 auto 2px;max-width:96px;max-height:56px;object-fit:contain" />`}
      <b style="text-align:center;font-size:14px">${S.negocio.nombre}</b>
      ${S.negocio.fiscal && html`<span style="text-align:center;color:#625f7d">${[S.negocio.razon, P.fiscal[0] + ' ' + S.negocio.fiscal].filter(Boolean).join(' · ')}</span>`}
      <span style="text-align:center;color:#625f7d">CIERRE Z #${z.n || S.cierres.indexOf(z) + 1} · ${fechaCorta(z.t)} ${hora(z.t)}${quien ? ' · ' + quien : ''}</span>
      <span style="height:4px"></span>
      ${z.desde ? linea('Ventas', '#' + z.desde + ' a #' + z.hasta) : null}
      ${z.anuladas ? linea('Anuladas', String(z.anuladas)) : null}
      ${Object.keys(pp).map(k => linea(k, D.m(pp[k])))}
      <span style="height:4px"></span>
      ${z.impuestos ? linea(P.tax[0] + ' cobrado', D.m(z.impuestos)) : null}
      ${z.igtf ? linea('IGTF', D.m(z.igtf)) : null}
      ${z.prop ? linea('Propinas (aparte)', D.m(z.prop)) : null}
      ${linea('TOTAL', D.m(z.resumen ? z.resumen.total : 0), true)}
      ${z.resumen && z.resumen.dif ? linea(z.resumen.dif < 0 ? 'Faltante en caja' : 'Sobrante en caja', D.m(Math.abs(z.resumen.dif))) : linea('Caja', 'cuadra')}
      ${(() => { const cj = (z.resumen && z.resumen.caja) || {}, suma = k => Object.keys(cj).reduce((a, m) => a + (cj[m][k] || 0), 0);
        const filas = [['Fondo inicial', suma('fondo')], ['Ingresos de efectivo', suma('ingresos')], ['Retiros de efectivo', -suma('retiros')], ['Gastos pagados en efectivo', -suma('gastos')]].filter(x => Math.abs(x[1]) > 0.004);
        return filas.length ? html`<span style="height:4px"></span>${filas.map(x => linea(x[0], D.m(x[1])))}` : null; })()}
      ${((z.resumen && z.resumen.turnos) || []).map(t => linea('Turno ' + t.n + ' · ' + ((S.perfiles.find(p => p.id === t.por) || {}).n || '').split(' ')[0] + ' ' + hora(t.desde) + '–' + hora(t.hasta), Math.abs(t.dif) < 0.005 ? 'cuadró' : (t.dif < 0 ? 'faltó ' : 'sobró ') + D.m(Math.abs(t.dif))))}
      <span style="height:4px"></span>
      <span style="color:#8a87a6;font-size:11px;word-break:break-all">Firma ${(z.h || '').slice(0, 32)}</span>
    </div>`,
    pie: html`<div class="fila" style="gap:10px"><button type="button" class="btn2 toca crece" style="min-height:54px;border-radius:27px" onClick=${() => pdfZ(z)}><${Icono} n="doc" t=${16} />PDF</button><button type="button" class="btn toca crece" onClick=${() => imprimir(lineasZ(z, { S, P, D }), { logo: S.negocio.logo }).catch(() => avisar('No se pudo imprimir: revisa la impresora'))}><${Icono} n="doc" t=${16} />Imprimir</button></div>${Pie2('Listo', () => c())}`
  })} />`;
}
