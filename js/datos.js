// Datos de Orbe Negocios. Todo se guarda primero en el aparato (funciona sin internet).
// Regla de Orbe: si algo se daña al cargar, se aparta y nunca se borra.
import { useState, useEffect } from './lib/preact-htm.js';
import { pais, tipo, dinero, TASA_VE_RESPALDO, esDivisa, EUR_USD, enOtra } from './paises.js';
import { ROLES_BASE, PERMISOS, ROL_MESONERO } from './permisos.js';
import { rubro, modulosDe } from './rubros.js';
import { encadenar, revisar, firmaVenta, firmaRegistro, firmaCierre, sha256 } from './hash.js';

// La demostración (?demo en la dirección) guarda aparte: nunca toca los datos de un negocio real en este navegador.
const CLAVE = /[?&]demo\b/.test(location.search) ? 'orbe-negocios-demo' : 'orbe-negocios';
const subs = new Set();
let S = vacio();

function vacio() { return { v: 2, negocio: null, productos: [], clientes: [], ventas: [], abonos: [], gastos: [], cierres: [], ordenes: [], cotizaciones: [], citas: [], solicitudes: [], movCaja: [], turnos: [], promos: [], planes: [], perfiles: [], roles: ROLES_BASE(), registro: [], ajustes: { tema: 'auto', perfil: '' }, tasa: { modo: 'auto', valor: 0, fuente: 'oficial', fecha: '' }, tasas: {}, historialTasas: [], grupos: [], cuentas: [], comandas: [], reservasMesa: [] }; }
// Datos guardados con versiones anteriores: se completan sin perder nada.
function migrar(d) {
  if (!Array.isArray(d.roles) || !d.roles.length) d.roles = ROLES_BASE();
  // El permiso de anular llegó después: administrador y encargado lo tienen de entrada.
  d.roles = d.roles.map(r => r.p && r.p.anular === undefined && (r.id === 'admin' || r.id === 'encargado') ? Object.assign({}, r, { p: Object.assign({}, r.p, { anular: true }) }) : r);
  // Cambiar las tasas llegó después: de entrada solo el administrador (y el dueño, que siempre puede todo).
  d.roles = d.roles.map(r => r.p && r.p.tasas === undefined ? Object.assign({}, r, { p: Object.assign({}, r.p, { tasas: r.id === 'admin' }) }) : r);
  if (d.negocio && (!Array.isArray(d.perfiles) || !d.perfiles.length)) { d.perfiles = [{ id: 'u0', n: 'Dueño', rol: 'dueno', pin: '', sucs: [], creado: Date.now() }]; d.ajustes = Object.assign({}, d.ajustes, { perfil: 'u0' }); }
  if (!Array.isArray(d.registro)) d.registro = [];
  if (!d.tasa || typeof d.tasa !== 'object' || (d.tasaVE && !d.tasa.valor)) d.tasa = { modo: 'auto', valor: d.tasaVE || 0, fuente: 'oficial', fecha: d.tasaFecha || '' };
  delete d.tasaVE; delete d.tasaFecha;
  if (!d.tasas || typeof d.tasas !== 'object') d.tasas = {};
  if (!Array.isArray(d.historialTasas)) d.historialTasas = [];
  if (!Array.isArray(d.grupos)) d.grupos = [];
  if (!Array.isArray(d.ordenes)) d.ordenes = [];
  if (!Array.isArray(d.cotizaciones)) d.cotizaciones = [];
  if (!Array.isArray(d.planes)) d.planes = [];
  if (!Array.isArray(d.citas)) d.citas = [];
  if (!Array.isArray(d.solicitudes)) d.solicitudes = [];
  // PIN cifrado: los que estaban guardados tal cual se cifran (nunca se guardan los 4 números).
  if (Array.isArray(d.perfiles) && d.perfiles.some(p => p.pin && !esPinCifrado(p.pin))) d.perfiles = d.perfiles.map(p => p.pin && !esPinCifrado(p.pin) ? Object.assign({}, p, { pin: cifrarPin(p.id, p.pin) }) : p);
  if (!Array.isArray(d.movCaja)) d.movCaja = [];
  if (!Array.isArray(d.promos)) d.promos = [];
  // Mesas y comandas (restaurante): cuentas abiertas por mesa y comandas a cocina.
  if (!Array.isArray(d.cuentas)) d.cuentas = [];
  if (!Array.isArray(d.comandas)) d.comandas = [];
  if (!Array.isArray(d.reservasMesa)) d.reservasMesa = [];
  if (Array.isArray(d.perfiles) && d.perfiles.some(p => !p.id)) d.perfiles = d.perfiles.map(p => p.id ? p : Object.assign({}, p, { id: 'u' + Math.random().toString(36).slice(2, 10) }));
  // Productos guardados sin id por un error anterior: se les da uno (sus ventas los nombran por nombre).
  if (Array.isArray(d.productos) && d.productos.some(p => !p.id)) d.productos = d.productos.map(p => p.id ? p : Object.assign({}, p, { id: 'p' + Math.random().toString(36).slice(2, 10) }));
  // Dar descuentos al vender llegó después: administrador y encargado lo tienen de entrada.
  d.roles = d.roles.map(r => r.p && r.p.descuentos === undefined ? Object.assign({}, r, { p: Object.assign({}, r.p, { descuentos: r.id === 'admin' || r.id === 'encargado' }) }) : r);
  if (!Array.isArray(d.turnos)) d.turnos = [];
  // Costos anotados antes de guardar su tasa: desde hoy se toma la tasa actual como punto de partida.
  if (Array.isArray(d.productos) && d.productos.some(p => p.cT === undefined)) d.productos = d.productos.map(p => p.cT === undefined ? Object.assign({}, p, { cT: (d.tasa && d.tasa.valor) || 0 }) : p);
  // Órdenes de trabajo y pedidos (siempre activas): el permiso, de entrada, para administrador y encargado.
  d.roles = d.roles.map(r => r.p && r.p.ordenes === undefined ? Object.assign({}, r, { p: Object.assign({}, r.p, { ordenes: r.id === 'admin' || r.id === 'encargado' }) }) : r);
  if (d.negocio && d.negocio.pedirRef === undefined) d.negocio = Object.assign({}, d.negocio, { pedirRef: d.negocio.pais === 'VE', tasaPago: d.negocio.tasaPago || {} });
  // “Punto de venta” llegó después: se agrega una sola vez a los negocios de Venezuela (si luego lo quitan, no vuelve).
  if (d.negocio && d.negocio.pais === 'VE' && !d.negocio.conPunto && Array.isArray(d.negocio.pays)) {
    const ps = d.negocio.pays.filter(x => x !== 'Punto de venta'), i = ps.indexOf('Pago Móvil');
    ps.splice(i < 0 ? 0 : i + 1, 0, 'Punto de venta');
    d.negocio = Object.assign({}, d.negocio, { pays: ps, conPunto: true });
  }
  // Datos de antes de la cadena de integridad: se firman al cargarlos (la cadena empieza ahí).
  ['ventas', 'registro', 'cierres'].forEach((k, i) => { if (Array.isArray(d[k]) && d[k].some(x => !x.h)) encadenar(d[k], [firmaVenta, firmaRegistro, firmaCierre][i]); });
  d.v = 2;
  return d;
}

export function valido(d) { return !!d && typeof d === 'object' && Array.isArray(d.ventas) && Array.isArray(d.productos) && Array.isArray(d.clientes); }
const preparar = d => migrar(Object.assign(vacio(), JSON.parse(JSON.stringify(d))));

// ---------- guardado: IndexedDB (mucho espacio) y, si el navegador no lo deja, localStorage ----------
let db = null;
function abrirDB() {
  return new Promise((ok, mal) => {
    try {
      const r = indexedDB.open(CLAVE, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => mal(r.error);
      r.onblocked = () => mal(new Error('bloqueada'));
    } catch (e) { mal(e); }
  });
}
function idb(modo, fn) {
  return new Promise((ok, mal) => {
    const tx = db.transaction('kv', modo), r = fn(tx.objectStore('kv'));
    tx.oncomplete = () => ok(r ? r.result : undefined);
    tx.onerror = () => mal(tx.error); tx.onabort = () => mal(tx.error);
  });
}
const idbLeer = k => idb('readonly', st => st.get(k));
const idbPoner = (k, v) => idb('readwrite', st => st.put(v, k));

function leerLS() {
  let crudo = null;
  try { crudo = localStorage.getItem(CLAVE); } catch (e) { return null; }
  if (!crudo) return null;
  try { const d = JSON.parse(crudo); if (valido(d)) return d; throw new Error('forma inválida'); }
  catch (e) { try { localStorage.setItem(CLAVE + '-rescate-' + Date.now(), crudo); } catch (e2) { /* sin espacio */ } return null; }
}
// Lo mínimo para la pantalla de carga (tema y nombre), que se lee antes que todo lo demás.
function guardarMini() { try { localStorage.setItem(CLAVE + '-mini', JSON.stringify({ tema: S.ajustes.tema, nombre: S.negocio ? S.negocio.nombre : '' })); } catch (e) { /* sin espacio */ } }

// Arranque: lee de IndexedDB; la primera vez trae lo que había en localStorage (y lo deja apartado, nunca lo borra).
export async function iniciarDatos() {
  try { db = await abrirDB(); } catch (e) { db = null; }
  let d = null;
  if (db) {
    try { d = await idbLeer('datos'); } catch (e) { d = null; }
    if (d && !valido(d)) { try { await idbPoner('rescate-' + Date.now(), d); } catch (e) { /* nada */ } d = null; }
    if (!d) {
      d = leerLS();
      if (d) {
        try {
          await idbPoner('datos', d);
          localStorage.setItem(CLAVE + '-antes-de-indexeddb', localStorage.getItem(CLAVE));
          localStorage.removeItem(CLAVE);
        } catch (e) { /* si falla, se sigue usando localStorage la próxima vez */ }
      }
    }
  } else d = leerLS();
  S = d ? preparar(d) : vacio();
  // Si venía de una versión anterior, se guarda ya completado.
  if (d && d.v !== S.v) guardarYa(); else guardarMini();
  await copiaDelDia();
}

let tGuardar = 0;
function guardar() {
  clearTimeout(tGuardar);
  tGuardar = setTimeout(guardarYa, 120);
}
async function guardarYa() {
  guardarMini();
  try {
    if (db) await idbPoner('datos', S);
    else localStorage.setItem(CLAVE, JSON.stringify(S));
  } catch (e) { console.warn('No se pudo guardar', e); }
  copiaDelDia();
}
// Guardar antes de cerrar la pestaña, por si quedó algo pendiente.
window.addEventListener('pagehide', () => { if (tGuardar) { clearTimeout(tGuardar); guardarYa(); } });

// ---------- copias automáticas: una por día, se guardan las últimas 7 ----------
const DIAS_COPIA = 7;
let diaCopiado = '';
async function copiaDelDia() {
  const hoyK = diaClave(Date.now());
  if (diaCopiado === hoyK || !S.negocio) return;
  diaCopiado = hoyK;
  try {
    if (!db) { localStorage.setItem(CLAVE + '-copia', JSON.stringify(S)); localStorage.setItem(CLAVE + '-copia-dia', hoyK); return; }
    if (await idbLeer('copia-' + hoyK)) return;
    await idbPoner('copia-' + hoyK, { t: Date.now(), datos: S });
    const ks = (await idb('readonly', st => st.getAllKeys())).filter(k => /^copia-\d/.test(k)).sort();
    const sobran = ks.slice(0, Math.max(0, ks.length - DIAS_COPIA));
    if (sobran.length) await idb('readwrite', st => { sobran.forEach(k => st.delete(k)); });
  } catch (e) { console.warn('No se pudo hacer la copia del día', e); }
}
// Lista de copias guardadas en este aparato (las automáticas y las que se hicieron antes de borrar o restaurar).
export async function listarCopias() {
  const out = [];
  const ficha = (k, nombre, t, d) => valido(d) && out.push({ k, nombre, t, ventas: d.ventas.length, negocio: d.negocio ? d.negocio.nombre : '' });
  try {
    if (db) {
      const ks = await idb('readonly', st => st.getAllKeys());
      for (const k of ks.filter(k => /^(copia|antes)-/.test(k)).sort().reverse()) {
        const x = await idbLeer(k);
        if (x) ficha(k, /^antes-de-restaurar/.test(k) ? 'Antes de restaurar' : /^antes-de-borrar/.test(k) ? 'Antes de empezar de nuevo' : 'Copia automática', x.t, x.datos);
      }
    }
    const ls = localStorage.getItem(CLAVE + '-copia');
    if (ls) ficha('ls-copia', 'Copia anterior', 0, JSON.parse(ls));
  } catch (e) { /* sin copias legibles */ }
  return out;
}
export async function leerCopia(k) {
  if (k === 'ls-copia') return JSON.parse(localStorage.getItem(CLAVE + '-copia'));
  const x = await idbLeer(k); return x ? x.datos : null;
}
// Copia de seguridad en este aparato antes de algo grande (restaurar, abrir otro negocio, empezar de nuevo).
// Solo se guardan las 3 más recientes, para no llenar el teléfono.
const COPIAS_ANTES = 3;
async function apartar(nombre) {
  try {
    if (db) {
      await idbPoner(nombre + '-' + Date.now(), { t: Date.now(), datos: S });
      const ks = (await idb('readonly', st => st.getAllKeys())).filter(k => /^antes-de-.*-\d+$/.test(k)).sort((a, b) => Number(a.split('-').pop()) - Number(b.split('-').pop()));
      const sobran = ks.slice(0, Math.max(0, ks.length - COPIAS_ANTES));
      if (sobran.length) await idb('readwrite', st => { sobran.forEach(k => st.delete(k)); });
    } else localStorage.setItem(CLAVE + '-' + nombre, JSON.stringify(S));
  } catch (e) { /* sin espacio */ }
}
// Restaurar: lo de ahora se aparta primero, así también se puede deshacer.
export async function restaurar(d) {
  if (!valido(d)) return false;
  await apartar('antes-de-restaurar');
  const nuevo = preparar(d), quien = S.ajustes.perfil;
  nuevo.ajustes = Object.assign({}, nuevo.ajustes, { tema: S.ajustes.tema, perfil: nuevo.perfiles.some(p => p.id === quien) ? quien : '' });
  diaCopiado = diaClave(Date.now());
  S = nuevo; memo.clear(); guardarYa(); subs.forEach(f => f());
  return true;
}

export const leer = () => S;
// Quien escucha los cambios (la nube): recibe el estado de antes y el de ahora para subir solo lo que cambió.
const oyentes = new Set();
export const alCambiar = f => { oyentes.add(f); return () => oyentes.delete(f); };
let remoto = false;
export function cambiar(fn) { const antes = S; S = Object.assign({}, S, fn(S)); firmarNuevos(antes); memo.clear(); guardar(); if (!remoto) oyentes.forEach(f => { try { f(antes, S); } catch (e) { /* la nube no debe romper la app */ } }); subs.forEach(f => f()); }
// Cambios que llegan de la nube: se aplican sin volver a subirlos.
export function aplicarRemoto(fn) { remoto = true; try { cambiar(fn); } finally { remoto = false; }
  // Un gasto que se repite y se pagó en otro aparato (aunque tenga una versión vieja): aquí se anota el siguiente.
  if (faltaRepetir(S.gastos || [])) cambiar(s => ({ gastos: repetirGastos(s.gastos) })); }
// Este aparato: un id propio (para la cadena de firmas y para saber de dónde vino cada cambio).
export function idDispositivo() {
  try { let d = localStorage.getItem('orbe-dispositivo'); if (!d) { d = 'd' + Math.random().toString(36).slice(2, 12); localStorage.setItem('orbe-dispositivo', d); } return d; } catch (e) { return 'd-sin-id'; }
}
// Cadena de integridad: cada venta, cierre y cambio nuevo se firma con el hash del anterior.
function firmarNuevos(antes) {
  if (S.ventas !== (antes && antes.ventas) && S.ventas.some(v => !v.h)) encadenar(S.ventas, firmaVenta, idDispositivo());
  if (S.registro !== (antes && antes.registro) && S.registro.some(v => !v.h)) encadenar(S.registro, firmaRegistro, idDispositivo());
  if (S.cierres !== (antes && antes.cierres) && S.cierres.some(v => !v.h)) encadenar(S.cierres, firmaCierre, idDispositivo());
}
export function revisarIntegridad() { return { ventas: revisar(S.ventas, firmaVenta), cierres: revisar(S.cierres, firmaCierre), registro: revisar(S.registro, firmaRegistro), n: S.ventas.length + S.cierres.length + S.registro.length }; }
export function useDatos() {
  const [, forzar] = useState(0);
  useEffect(() => { const f = () => forzar(x => x + 1); subs.add(f); return () => subs.delete(f); }, []);
  return S;
}

// ---------- fechas ----------
export function diaClave(t) { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
export function inicioDia(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
const DIA = 86400000;
const id = () => Math.random().toString(36).slice(2, 10);
export const nuevoId = () => id();

// ---------- catálogos de ejemplo (precios de referencia en dólares) ----------
// [abreviatura, nombre, precio, costo, existencia, mínimo, minutos, popularidad]
const CATALOGO = {
  tienda: [['HM', 'Harina de maíz', 1.30, 0.95, 48, 12, 0, 9], ['AR', 'Arroz 1 kg', 1.45, 1.05, 36, 10, 0, 7], ['CF', 'Café 250 g', 3.20, 2.30, 6, 8, 0, 5], ['AC', 'Aceite 1 L', 3.80, 2.90, 20, 6, 0, 4], ['HV', 'Huevos x 30', 4.50, 3.40, 4, 6, 0, 4], ['QS', 'Queso 1 kg', 5.60, 4.10, 12, 4, 0, 3], ['RF', 'Refresco 2 L', 2.10, 1.50, 30, 8, 0, 6], ['PN', 'Pan', 0.60, 0.35, 60, 20, 0, 10], ['JB', 'Jabón', 1.10, 0.75, 24, 6, 0, 3]],
  comida: [['HB', 'Hamburguesa', 4.50, 2.10, 60, 15, 0, 9], ['PC', 'Perro caliente', 2.50, 1.00, 50, 15, 0, 6], ['EM', 'Empanada', 1.20, 0.45, 90, 20, 0, 8], ['PF', 'Papas fritas', 2.00, 0.70, 45, 10, 0, 7], ['PZ', 'Pizza personal', 5.00, 2.20, 5, 8, 0, 4], ['JN', 'Jugo natural', 1.80, 0.60, 30, 10, 0, 5], ['RF', 'Refresco', 1.20, 0.60, 72, 24, 0, 7], ['CF', 'Café', 1.00, 0.25, 120, 30, 0, 6], ['CB', 'Combo del día', 6.50, 3.00, 20, 5, 0, 5]],
  citas: [['CO', 'Corte', 8, 1, 0, 0, 30, 9], ['CB', 'Corte y barba', 12, 1.5, 0, 0, 45, 6], ['TI', 'Tinte', 25, 7, 0, 0, 90, 2], ['MA', 'Manicure', 10, 2, 0, 0, 45, 5], ['PE', 'Pedicure', 12, 2.5, 0, 0, 50, 3], ['PI', 'Peinado', 15, 2, 0, 0, 60, 2]],
  online: [['CA', 'Camiseta estampada', 15, 6, 40, 10, 0, 8], ['GO', 'Gorra', 12, 5, 16, 6, 0, 4], ['TZ', 'Taza', 9, 3.5, 5, 6, 0, 5], ['TB', 'Bolsa de tela', 10, 4, 22, 5, 0, 3], ['ST', 'Stickers x 5', 4, 1, 90, 20, 0, 6], ['SU', 'Sudadera', 28, 12, 9, 4, 0, 2], ['EN', 'Envío', 3, 3, -1, 0, 0, 7]],
  indep: [['LG', 'Diseño de logo', 120, 0, 0, 0, 600, 1], ['FT', 'Sesión de fotos', 80, 10, 0, 0, 120, 2], ['CL', 'Clase 1 hora', 15, 0, 0, 0, 60, 6], ['AS', 'Asesoría 1 hora', 30, 0, 0, 0, 60, 3], ['VT', 'Visita técnica', 25, 3, 0, 0, 90, 3], ['RS', 'Paquete redes', 60, 0, 0, 0, 240, 1]]
};
// Catálogo de referencia del rubro (o del tipo): sirve para el ejemplo y para sugerir productos en una cuenta nueva.
export function catalogoDe(rid, tid) { const R = rubro(rid); return R && Array.isArray(R.cat) ? R.cat : CATALOGO[(R && R.cat) || tid] || []; }
// Grupos de ejemplo de cada tipo de negocio (por la abreviatura del producto).
const GRUPOS_EJ = {
  tienda: [['Víveres', ['HM', 'AR', 'CF', 'AC']], ['Bebidas', ['RF']], ['Lácteos y huevos', ['HV', 'QS']], ['Panadería', ['PN']], ['Limpieza', ['JB']]],
  comida: [['Platos', ['HB', 'PC', 'PZ', 'CB']], ['Acompañantes', ['EM', 'PF']], ['Bebidas', ['JN', 'RF', 'CF']]],
  citas: [['Cabello', ['CO', 'CB', 'TI', 'PI']], ['Uñas', ['MA', 'PE']]],
  online: [['Ropa', ['CA', 'GO', 'SU']], ['Accesorios', ['TZ', 'TB', 'ST']], ['Envíos', ['EN']]],
  indep: [['Diseño', ['LG', 'RS']], ['Servicios', ['FT', 'VT']], ['Clases y asesorías', ['CL', 'AS']]]
};
const VENTAS_DIA = { tienda: 26, comida: 38, citas: 8, online: 7, indep: 2 };
const NOMBRES = { tienda: 'Bodega La Esquina', comida: 'Sabor Express', citas: 'Estudio Bella', online: 'Estampa Store', indep: 'Ana Ruiz Estudio' };
const NOMBRES_EMP = { tienda: 'Comercial La Esquina', comida: 'Grupo Sabor Express', citas: 'Estudios Bella', online: 'Estampa Store', indep: 'Ruiz y Asociados' };
export const nombreSugerido = (t, esc, rid) => { const r = rubro(rid); return esc === 'empresa' ? (r && r.nombre ? 'Grupo ' + r.nombre : NOMBRES_EMP[t] || 'Mi empresa') : (r && r.nombre) || NOMBRES[t] || 'Mi negocio'; };

function azar(semilla) { let a = semilla >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function elegir(r, pesos) { const tot = pesos.reduce((a, b) => a + b, 0); let x = r() * tot; for (let i = 0; i < pesos.length; i++) { x -= pesos[i]; if (x <= 0) return i; } return pesos.length - 1; }

// ---------- crear el negocio ----------
export function crearNegocio(cfg, conEjemplo) {
  const P = pais(cfg.pais), T = tipo(cfg.tipo), D = dinero(P), E = cfg.escala === 'empresa';
  // Si tiene un solo local no se habla de sucursales en ninguna parte de la app.
  const nSuc = Math.max(1, Math.min(5, cfg.sucN || 1)), NOM = ['Centro', 'Norte', 'Este', 'Oeste', 'Sur'];
  const sucursales = nSuc === 1 ? ['Principal'] : Array.from({ length: nSuc }, (_, i) => ((cfg.sucNombres || [])[i] || '').trim() || NOM[i]);
  // Rubro (barbería, ferretería…): su catálogo y sus grupos; si no tiene, los del tipo de negocio.
  const R = rubro(cfg.rubro), cat = catalogoDe(cfg.rubro, T.id);
  let gruposEj = (R && R.grupos) || GRUPOS_EJ[(R && R.cat) || T.id] || [];
  const productos = cat.map((x, i) => {
    const ex = x[8] || {}, k = E ? 3 : 1;
    // Servicio (con minutos y sin existencia ni mínimo): no lleva existencia, así nunca sale como agotado.
    const esSrv = x[4] < 0 || (x[4] === 0 && !x[5] && x[6] > 0);
    const p = { id: 'p' + i, ab: x[0], n: x[1], p: D.precio(x[2]), c: D.precio(x[3]), q: esSrv ? null : Math.round(x[4] * k), min: Math.round(x[5] * k), dur: x[6] || 0, pop: x[7], cod: esSrv ? '' : '759' + String(1234000 + i * 37) };
    if (ex.u) p.u = ex.u;
    if (ex.gar) p.gar = ex.gar;
    // Personalizados: el producto que se arma (per), sus piezas (pz) y sus extras (ex).
    if (ex.per) p.per = 1;
    if (ex.pz) p.pz = 1;
    if (ex.ex) p.ex = 1;
    if (ex.vars) { p.vars = ex.vars.map((n, j) => ({ id: 'v' + j, n, q: Math.round([4, 7, 5, 3, 6, 2][j % 6] * k) })); p.q = p.vars.reduce((a, v) => a + v.q, 0); }
    return p;
  });
  const negocio = { nombre: cfg.nombre || nombreSugerido(T.id, cfg.escala, cfg.rubro), rubro: R ? R.id : '', mods: Object.assign({}, cfg.mods || {}), pasosListos: !!conEjemplo, pedirNube: !conEjemplo, demo: !!conEjemplo, razon: cfg.razon || '', fiscal: cfg.fiscal || '', pais: P.id, tipo: T.id, escala: E ? 'empresa' : 'negocio', pays: cfg.pays && cfg.pays.length ? cfg.pays : P.pays.slice(), taxOn: cfg.taxOn ?? P.tax[1] > 0, taxIncl: cfg.taxIncl ?? true, sucursales, creado: Date.now(), pedirRef: P.id === 'VE', conPunto: true, igtf: false, fiadoUsd: false, tasaPago: {} };
  const perfiles = [{ id: 'u0', n: (cfg.dueno || '').trim() || 'Dueño', rol: 'dueno', pin: /^\d{4}$/.test(cfg.pin || '') ? cifrarPin('u0', cfg.pin) : '', sucs: [], creado: Date.now() }];
  if (conEjemplo) perfiles.push(
    { id: 'u1', n: 'Carla Méndez', rol: 'encargado', pin: cifrarPin('u1', '1111'), sucs: [], creado: Date.now() },
    { id: 'u2', n: 'Luis Pino', rol: 'cajero', pin: cifrarPin('u2', '2222'), sucs: sucursales.length > 1 ? [sucursales[0]] : [], creado: Date.now() });
  if (conEjemplo && T.id === 'comida') perfiles.push({ id: 'u3', n: 'Pedro Rojas', rol: 'mesonero', pin: cifrarPin('u3', '3333'), sucs: [], creado: Date.now() });
  // Cuenta nueva: vacía. Los productos y grupos del rubro solo se cargan con el ejemplo
  // (sin ejemplo, se ofrecen como sugerencias para agregar con un toque).
  if (!conEjemplo) { productos.length = 0; gruposEj = []; }
  const grupos = gruposEj.map((g, i) => ({ id: 'g' + i, n: g[0], c: i }));
  productos.forEach(p => { const i = gruposEj.findIndex(g => g[1].includes(p.ab)); if (i >= 0) p.g = 'g' + i; });
  const cT = S.tasa.valor || (P.id === 'VE' ? TASA_VE_RESPALDO : P.r), base = { grupos, negocio, productos: productos.map(({ pop, ...p }) => Object.assign(p, { cT })), clientes: [], ventas: [], abonos: [], gastos: [], cierres: [], perfiles, roles: ROLES_BASE().concat(T.id === 'comida' ? [ROL_MESONERO()] : []), registro: [], cuentas: [], comandas: [], reservasMesa: [], ajustes: Object.assign({}, S.ajustes, { perfil: 'u0' }) };
  // Países con moneda inestable sin fuente automática: la tasa arranca con la de referencia y se escribe a mano.
  if (P.usd2 && P.id !== 'AR') base.tasa = { modo: 'manual', valor: P.r, fuente: 'oficial', fecha: diaClave(Date.now()) };
  if (conEjemplo) Object.assign(base, ejemplo(negocio, productos, D, perfiles));
  else base.historialTasas = [];
  cambiar(() => base);
}

// Órdenes de ejemplo de algunos rubros: [qué, detalle, [[línea, precio, cantidad]], estado, entrega en días, anticipo]
const ORDENES_EJ = {
  taller: [['Toyota Corolla 2015 — ruido al frenar', 'Placa AB123CD. Cliente espera presupuesto.', [['Pastillas de freno', 28], ['Rectificar discos', 25], ['Mano de obra', 20]], 'proceso', -1, 30],
    ['Moto Bera — servicio de 5.000 km', 'Cambio de aceite y frenos.', [['Aceite y filtro', 25], ['Pastillas de freno', 18], ['Mano de obra', 22]], 'lista', 0, 20],
    ['Chevrolet Aveo — no enciende', 'Revisar batería y motor de arranque.', [['Diagnóstico', 15]], 'recibida', 1, 0],
    ['Ford Fiesta — alineación y balanceo', '', [['Alineación y balanceo', 20]], 'recibida', 2, 0]],
  electro: [['Entrega: nevera 14 pies', 'Dirección: Av. principal, edificio Sol, piso 3. Llamar antes.', [['Nevera 14 pies', 520], ['Entrega a domicilio', 8]], 'proceso', 0, 260],
    ['Instalación de aire 12.000 BTU', 'Casa de dos pisos. Llevar escalera.', [['Instalación de aire', 45]], 'recibida', 1, 0],
    ['Garantía: TV 50" sin imagen', 'Comprado hace 4 meses. Serial TV50-88213.', [['Revisión en garantía', 0]], 'proceso', 3, 0],
    ['Apartado: lavadora 12 kg', 'Paga en 3 partes. Retira al terminar de pagar.', [['Lavadora 12 kg', 380]], 'recibida', 14, 130]],
  ferreteria: [['Encargo: 20 sacos de cemento', 'Para la obra de la calle 5. Entregar en camión.', [['Cemento gris 42,5 kg', 9.8, 20]], 'proceso', 1, 100],
    ['Corte de 6 láminas de vidrio', 'Medidas en la nota del cliente.', [['Corte de vidrio', 4, 6]], 'lista', 0, 0],
    ['Pedido: cerámica para baño', '18 m² de cerámica 60x60 gris.', [['Cerámica 60x60', 12.5, 18]], 'recibida', 4, 50]],
  servicio: [['Servicio completo — casa de María', 'Dos plantas. Llevar escalera.', [['Servicio completo', 25], ['Traslado', 5]], 'proceso', 0, 10],
    ['Servicio urgente — oficina centro', 'Lo necesitan antes de las 5.', [['Servicio urgente', 30]], 'lista', 0, 15],
    ['Visita a domicilio — revisar y presupuestar', '', [['Visita a domicilio', 15]], 'recibida', 1, 0],
    ['Servicio básico — local comercial', 'Abren a las 9.', [['Servicio básico', 10], ['Hora de trabajo', 12, 2]], 'recibida', 3, 0]]
};
// Citas de ejemplo: las de hoy (algunas ya atendidas) y las de los próximos dos días.
function citasEjemplo(r, productos, clientes, perfiles, hoy0, ahora) {
  const srv = productos.filter(p => p.q == null && p.dur > 0), pros = perfiles.slice(0, 3), citas = [];
  if (!srv.length) return citas;
  const nombres = ['Andrés Mora', 'Kevin Salas', 'Daniela Ríos', 'Miguel Ángel', 'Sofía Paz', 'Jorge Luna', 'Valeria Gil', 'Pablo Rey', 'Camila Soto', 'Diego León'];
  for (let d = 0; d <= 2; d++) {
    // Hoy: alrededor de la hora actual (unas ya atendidas y otras por venir); los otros días, de 9 a 6.
    const ya = Math.floor((ahora - hoy0) / 60000 / 30) * 30, desde = d === 0 ? Math.max(8 * 60, ya - 240) : 9 * 60, hasta = d === 0 ? Math.min(23 * 60, Math.max(18 * 60, ya + 300)) : 18 * 60;
    pros.forEach((pro, k) => {
      let h = desde + k * 30 + Math.floor(r() * 2) * 30;
      while (h < hasta) {
        if (r() < (d === 0 ? 0.62 : 0.45)) {
          const s1 = srv[elegir(r, srv.map(p => p.pop))], t = hoy0 + d * DIA + h * 60000, c = r() < 0.4 ? clientes[Math.floor(r() * clientes.length)] : null;
          const pasada = t + s1.dur * 60000 < ahora;
          citas.push({ id: 'ci' + id(), t, dur: s1.dur, srv: [s1.id], pro: pro.id, cli: c ? c.id : '', nom: c ? c.n : nombres[Math.floor(r() * nombres.length)], tel: c ? c.tel : '0412-555-' + String(3000 + Math.floor(r() * 900)), estado: pasada ? 'atendida' : t < ahora ? 'llego' : 'pendiente', nota: '' });
          h += Math.max(30, Math.ceil(s1.dur / 30) * 30);
        } else h += 30;
      }
    });
  }
  return citas.sort((a, b) => a.t - b.t);
}

function ejemplo(neg, productos, D, perfiles) {
  const r = azar(20261027), E = neg.escala === 'empresa', ahora = Date.now(), hoy0 = inicioDia(ahora);
  const clientes = (E
    ? [['Constructora Andina', 'empresa', 2000], ['Hotel Miramar', 'empresa', 1500], ['Colegio San José', 'empresa', 1000], ['Carmen Díaz', 'persona', 0], ['María Pérez', 'persona', 0], ['Luis Gómez', 'persona', 0]]
    : [['María Pérez', 'persona', 0], ['José Rivas', 'persona', 0], ['Carmen Díaz', 'persona', 0], ['Luis Gómez', 'persona', 0], ['Ana Torres', 'persona', 0], ['Pedro Gil', 'persona', 0]]
  ).map((c, i) => ({ id: 'c' + i, n: c[0], tipo: c[1], limite: c[2] ? D.precio(c[2]) : 0, tel: '0414-555-' + String(2110 + i * 37) }));
  const pesosPago = neg.pays.map((_, i) => [5, 3, 2, 1.2, 0.8, 0.6][i] || 0.5);
  const pesosHora = [0, 0, 0, 0, 0, 0, 0, 1, 3, 5, 6, 8, 9, 7, 5, 4, 5, 7, 8, 6, 3, 1, 0, 0];
  const pesosSuc = neg.sucursales.map((_, i) => 1 / (i + 1.4));
  const R = rubro(neg.rubro), mods = modulosDe(neg);
  const porDia = ((R && R.ventas) || VENTAS_DIA[neg.tipo]) * (E ? 2.5 : 1) * (neg.sucursales.length > 1 && !E ? 1.6 : 1);
  const ventas = []; const stock = {}; productos.forEach(p => { stock[p.id] = 0; });
  let n = 1000;
  const horaAhora = new Date(ahora).getHours();
  for (let d = 63; d >= 0; d--) {
    const dia0 = hoy0 - d * DIA, sem = new Date(dia0).getDay();
    const factor = (sem === 0 ? 0.55 : sem === 6 ? 1.25 : sem === 5 ? 1.15 : 1) * (0.85 + (63 - d) / 63 * 0.3) * (0.85 + r() * 0.3);
    const cuantas = Math.round(porDia * factor);
    for (let k = 0; k < cuantas; k++) {
      const hora = elegir(r, pesosHora);
      if (d === 0 && hora > horaAhora) continue;
      const t = dia0 + hora * 3600000 + Math.floor(r() * 3600000);
      if (t > ahora) continue;
      const lineas = {}; const nItems = neg.tipo === 'indep' || neg.tipo === 'citas' ? 1 : 1 + elegir(r, [5, 3, 1.5, 0.5]);
      for (let j = 0; j < nItems; j++) { const pi = elegir(r, productos.map(p => p.pop)); lineas[pi] = (lineas[pi] || 0) + 1 + (r() < 0.2 ? 1 : 0); }
      const items = Object.keys(lineas).map(pi => {
        const p = productos[pi], it = { pid: p.id, n: p.n, q: lineas[pi], p: p.p, c: p.c };
        if (p.vars) { const v = p.vars[Math.floor(r() * p.vars.length)]; Object.assign(it, { vid: v.id, n: p.n + ' · ' + v.n, nb: p.n }); }
        if (p.u) { it.u = p.u; it.q = Math.round((p.u === 'm²' || p.u === 'm' ? 2 + r() * 10 : 0.5 + r() * 2) * 4) / 4; }
        if (p.gar && mods.garantia) it.gar = p.gar;
        return it;
      });
      const total = D.redondo(items.reduce((a, it) => a + it.q * it.p, 0));
      // Cada cliente fía en una ventana distinta: unos deben de hace poco y otros ya están vencidos.
      const ci = elegir(r, clientes.map((c, i) => E && i < 3 ? 3 : 1));
      const fiado = mods.fiado && d < [6, 11, 24, 3, 9, 2][ci] && r() < 0.1;
      const cli = fiado || r() < 0.15 ? clientes[ci].id : '';
      const m = fiado ? 'Fiado' : neg.pays[elegir(r, pesosPago)];
      items.forEach(it => { stock[it.pid] += it.q; });
      const por = perfiles[elegir(r, [2, 4, 5].slice(0, perfiles.length))].id;
      ventas.push(Object.assign({ id: id(), n: n++, t, items, total, pagos: [{ m, v: total }], cli, suc: neg.sucursales[elegir(r, pesosSuc)], fiado, por }, mods.comisiones ? { pro: perfiles[elegir(r, [3, 4, 4].slice(0, perfiles.length))].id } : {}));
    }
  }
  ventas.sort((a, b) => a.t - b.t); ventas.forEach((v, i) => { v.n = 1001 + i; });
  // Abonos: los clientes pagaron parte de lo fiado hace más de una semana.
  const abonos = [];
  clientes.forEach((c, i) => {
    const deuda = ventas.filter(v => v.fiado && v.cli === c.id && v.t < ahora - 7 * DIA).reduce((a, v) => a + v.total, 0);
    if (deuda > 0 && i % 2 === 0) abonos.push({ id: id(), t: ahora - (3 + i) * DIA, cli: c.id, v: D.redondo(deuda * 0.6), m: neg.pays[0] });
  });
  const kb = E ? 4 : 1, mesIni = new Date(hoy0); mesIni.setDate(1);
  const gastos = [
    ['Alquiler del local', 'Alquiler', 250, mesIni.getTime() + 2 * DIA, true],
    ['Luz y agua', 'Servicios', 38, ahora - 1 * DIA, true],
    ['Sueldo ayudante', 'Sueldos', 120, ahora - 2 * DIA, true],
    ['Transporte', 'Transporte', 6, ahora - 3 * DIA, true],
    ['Internet', 'Servicios', 25, ahora - 7 * DIA, true],
    ['Mercancía', 'Mercancía', 180, ahora - 9 * DIA, true],
    ['Distribuidora Central', 'Mercancía', 84, ahora, false, ahora + DIA],
    ['Alquiler del local', 'Alquiler', 250, ahora, false, ahora + 5 * DIA]
  ].map(g => ({ id: id(), n: g[0], cat: g[1], v: D.precio(g[2] * kb), t: g[3], pagado: g[4], vence: g[5] || 0, m: neg.pays[0], suc: neg.sucursales[0] }));
  // En Venezuela y Argentina la tasa sube un poco cada día: cada venta y gasto guarda la de su día.
  const ve = neg.pais === 'VE', ar = !!pais(neg.pais).usd2, historialTasas = [];
  if (ve || ar) {
    const base = S.tasa.valor || (ve ? TASA_VE_RESPALDO : pais(neg.pais).r), ritmo = ve ? 0.006 : 0.003;
    const tasaDia = t => Math.round(base / (1 + ritmo * Math.max(0, (hoy0 - inicioDia(t)) / DIA)) * 100) / 100;
    ventas.forEach(v => { v.tasa = tasaDia(v.t); });
    gastos.forEach(g => { g.tasa = tasaDia(g.t); });
    for (let d = 63; d >= 1; d--) historialTasas.push({ dia: diaClave(hoy0 - d * DIA), f: 'oficial', v: tasaDia(hoy0 - d * DIA) });
  }
  // Cuotas y apartados de ejemplo: uno atrasado, uno al día y un apartado a medio pagar.
  const planes = [];
  if (mods.cuotas && clientes.length >= 3) {
    const caros = productos.filter(p => p.q != null).slice().sort((a, b) => b.p - a.p), tasaUlt = (ventas[ventas.length - 1] || {}).tasa || 0;
    const itemDe = p => Object.assign({ pid: p.id, n: p.n, q: 1, p: p.p, c: p.c }, p.gar && mods.garantia ? { gar: p.gar } : {});
    const planCuotas = (p, ci, hace, n, cada, pct, pagadas) => {
      const t = hoy0 - hace * DIA + 11 * 3600000, it = itemDe(p), total = D.redondo(p.p), inicial = D.redondo(total * pct / 100), fin = D.redondo(total - inicial);
      const v = { id: id(), n: 0, t, items: [it], total, pagos: [{ m: neg.pays[0], v: inicial }, { m: 'Cuotas', v: fin }], cli: clientes[ci].id, suc: neg.sucursales[0], fiado: false, por: perfiles[0].id, tasa: tasaUlt };
      const pl = { id: 'p' + id(), n: planes.length + 1, tipo: 'cuotas', t, por: perfiles[0].id, cli: v.cli, suc: v.suc, venta: v.id, items: [it], total, inicialVenta: inicial, antes: inicial, financiado: fin, recargo: 0, recargoPct: 0, cada,
        cuotas: calendarioCuotas(fin, n, cada, t), estado: 'abierto', hist: [{ t, por: perfiles[0].id, txt: 'Venta en ' + n + ' cuotas' }] };
      v.plan = pl.id; ventas.push(v); planes.push(pl);
      pagadas.forEach((x, k) => abonos.push({ id: id(), t: pl.cuotas[k].f - DIA, cli: v.cli, v: D.redondo(pl.cuotas[k].v * x), m: neg.pays[k % neg.pays.length], plan: pl.id, nota: 'Abono ' + numeroPlan(pl) }));
    };
    if (caros[0]) planCuotas(caros[0], 1, 50, 4, 'quin', 20, [1, 1, 0.5]);
    if (caros[1]) planCuotas(caros[1], 4, 20, 6, 'mes', 25, []);
    if (caros[2]) {
      const p = caros[2], t = hoy0 - 12 * DIA + 15 * 3600000, pl = { id: 'p' + id(), n: planes.length + 1, tipo: 'apartado', t, por: perfiles[0].id, cli: clientes[2].id, suc: neg.sucursales[0], items: [itemDe(p)], total: D.redondo(p.p),
        vence: t + 30 * DIA, dias: 30, acuerdo: 'saldo', estado: 'abierto', hist: [{ t, por: perfiles[0].id, txt: 'Apartado por 30 días' }] };
      planes.push(pl);
      [[0.15, 12], [0.15, 5]].forEach(([x, h]) => abonos.push({ id: id(), t: hoy0 - h * DIA + 16 * 3600000, cli: pl.cli, v: D.redondo(pl.total * x), m: neg.pays[0], plan: pl.id, nota: 'Abono ' + numeroPlan(pl) }));
    }
    ventas.sort((a, b) => a.t - b.t); ventas.forEach((v, i) => { v.n = 1001 + i; });
  }
  // Órdenes de ejemplo (se ven si el negocio usa órdenes): una atrasada, una lista y dos recién recibidas.
  const taller = neg.rubro ? ['taller', 'indep', 'servicio'].includes(neg.rubro) : neg.tipo === 'citas' || neg.tipo === 'indep', hora17 = d => { const x = new Date(hoy0 + d * DIA); x.setHours(17, 0, 0, 0); return x.getTime(); };
  const ej = !mods.ordenes ? [] : ORDENES_EJ[neg.rubro] ? ORDENES_EJ[neg.rubro]
    : taller
    ? [['Laptop HP 15 — no enciende', 'Con cargador. Rayón en la tapa.', [['Diagnóstico', 15], ['Puerto de carga', 35], ['Mano de obra', 35]], 'proceso', -1, 40],
      ['iPhone 12 — cambio de pantalla', 'Pantalla rota, táctil funciona.', [['Pantalla original', 90], ['Mano de obra', 30]], 'lista', 0, 60],
      ['Impresora Epson L3150 — atasco de papel', '', [['Revisión', 10]], 'recibida', 2, 0],
      ['Moto Bera — servicio de 5.000 km', 'Cambio de aceite y frenos.', [['Aceite y filtro', 25], ['Pastillas de freno', 18], ['Mano de obra', 22]], 'recibida', 3, 20]]
    : [['Pedido: 3 tortas de cumpleaños', 'Una de chocolate, dos de vainilla. Escribir “Feliz día Ana”.', [['Torta mediana', 30, 3]], 'proceso', -1, 45],
      ['Encargo: 2 cajas de refrescos surtidos', 'Retira en el local.', [['Caja de refrescos', 18, 2]], 'lista', 0, 0],
      ['Pedido para empresa: café y azúcar', 'Facturar a nombre de la empresa.', [['Café 500 g', 6, 10], ['Azúcar 1 kg', 1.6, 10]], 'recibida', 2, 30],
      ['Bandeja de 50 tequeños', 'Para el sábado a las 10 am.', [['Bandeja de tequeños', 25]], 'recibida', 4, 0]];
  const ordenes = ej.map((o, i) => {
    const t0 = ahora - (3 - Math.min(i, 2)) * DIA + i * 3600000, oid = 'o' + id();
    const est = ['recibida', 'proceso', 'lista'], hasta = est.indexOf(o[3]);
    const hist = est.slice(0, hasta + 1).map((e, k) => ({ t: t0 + k * 5 * 3600000, por: perfiles[k % perfiles.length].id, txt: k === 1 && taller ? 'Se pidió el repuesto.' : '', e }));
    if (o[5]) { hist.splice(1, 0, { t: t0 + 60000, por: perfiles[0].id, txt: '', ant: D.precio(o[5]), m: neg.pays[0], tipo: 'Anticipo' }); abonos.push({ id: id(), t: t0 + 60000, cli: clientes[i].id, v: D.precio(o[5]), m: neg.pays[0], pagos: [{ m: neg.pays[0], v: D.precio(o[5]) }], nota: 'Anticipo', ord: oid }); }
    return { id: oid, n: i + 1, tipo: taller ? 'trabajo' : 'pedido', cli: clientes[i].id, que: o[0], det: o[1], items: o[2].map((x, k) => ({ pid: 'libre:ej' + i + k, n: x[0], q: x[2] || 1, p: D.precio(x[1]), c: 0, libre: true })),
      entrega: hora17(o[4]), resp: perfiles[(i + 1) % perfiles.length].id, suc: neg.sucursales[0], t: t0, por: perfiles[0].id, estado: o[3], hist, avisado: o[3] === 'lista' ? ahora - 3600000 : 0 };
  });
  ordenes.forEach((o, i) => { const a = abonos.find(x => x.ord === o.id); if (a) a.nota = 'Anticipo ' + (o.tipo === 'pedido' ? 'PED-' : 'OT-') + String(i + 1).padStart(4, '0'); });
  // Lo vendido sale del inventario, pero el ejemplo arranca con lo que hay ahora.
  const citas = mods.agenda ? citasEjemplo(r, productos, clientes, perfiles, hoy0, ahora) : [];
  // Reservas de mesa: una dentro de un rato con anticipo (la mesa ya sale reservada) y otra en la noche sin anticipo.
  const reservasMesa = [];
  if (mods.mesas) {
    const enRato = Math.ceil((ahora + 40 * 60000) / (15 * 60000)) * 15 * 60000, noche = Math.max(hoy0 + 21 * 3600000, enRato + 2 * 3600000);
    reservasMesa.push({ id: 'r' + id(), nom: 'Familia Pérez', tel: '0414-555-2147', cli: '', t: enRato, pers: 4, mesa: '3', nota: 'Cumpleaños', est: 'pend', creado: ahora - 2 * DIA, por: perfiles[0].id, suc: neg.sucursales[0], usado: 0 },
      { id: 'r' + id(), nom: 'José Rivas', tel: '', cli: '', t: noche, pers: 2, mesa: '', nota: '', est: 'pend', creado: ahora - DIA, por: perfiles[0].id, suc: neg.sucursales[0], usado: 0 });
    const v = D.precio(15);
    abonos.push({ id: id(), t: ahora - 2 * DIA, cli: '', v, m: neg.pays[0], pagos: [{ m: neg.pays[0], v }], nota: 'Anticipo de reserva · Familia Pérez', res: reservasMesa[0].id });
  }
  return { clientes, ventas, abonos, gastos, cierres: [], historialTasas, ordenes, citas, planes, reservasMesa };
}

// ---------- acciones ----------
// Parte fiada de una venta: con pagos combinados puede ser solo una parte (p. ej. la mitad por Pago Móvil y el resto fiado).
export const fiadoDe = v => v.pagos.reduce((a, p) => a + (p.m === 'Fiado' || p.m === 'Saldo a favor' ? p.v : 0), 0);
// ---------- tasas ----------
// La tasa principal (la de mostrar) y las extra (paralela, USDT, propia). Cada forma de pago puede cobrarse con una.
export function tasaDe(k) { return tasaHoy(k); }
// Tasas guardadas de un día anterior (la de ese día en el historial o, si falta, la última antes de ese día).
// tasaM(m): la tasa de cada forma de pago ese día; las que no están guardadas se estiman con la relación de hoy.
export function tasasDelDia(dia, principal) {
  const k = diaClave(dia), out = {}, h = (S.historialTasas || []).slice().sort((a, b) => a.dia < b.dia ? -1 : 1);
  h.forEach(x => { if (x.dia <= k) out[x.f] = x.v; });
  const fuente = (S.tasa && S.tasa.fuente) || 'oficial', guardada = out[fuente] || out.oficial || 0;
  const prin = principal > 0 ? principal : guardada || tasaHoy(), rel = prin / tasaHoy();
  const de = t => !t || t === 'oficial' || t === fuente ? prin : (out[t] && !(principal > 0) ? out[t] : tasaHoy(t) * rel);
  return { prin, guardada: !!guardada, euro: de('euro'), tasaM: m => de(((S.negocio && S.negocio.tasaPago) || {})[m]) };
}
function tasaHoy(k) {
  const prin = S.tasa.valor || (S.negocio && S.negocio.pais === 'VE' ? TASA_VE_RESPALDO : S.negocio ? pais(S.negocio.pais).r : 1);
  if (!k || k === 'oficial') return prin;
  // Tasa del euro (p. ej. BCV euro): si no se ha leído, se estima con el dólar.
  if (k === 'euro') return (S.tasas.euro && S.tasas.euro.valor) || prin * EUR_USD;
  return (S.tasas[k] && S.tasas[k].valor) || prin;
}
// Tasa propia: la que el negocio eligió para cobrar en Bs en vez de la oficial (la que más usan sus formas de pago en Bs).
// Con ella salen TODOS los Bs: precios, cobros y también los reportes. Vacío si cobra con la oficial (BCV).
export function claveTasaPropia(s = S) {
  if (!s || !s.negocio) return '';
  const P = pais(s.negocio.pais); if (P.id !== 'VE' && !P.usd2) return '';
  const tp = s.negocio.tasaPago || {}, cuenta = {};
  (s.negocio.pays || []).filter(m => enOtra(P, m) && tp[m]).forEach(m => { cuenta[tp[m]] = (cuenta[tp[m]] || 0) + 1; });
  return Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a])[0] || '';
}
// Tasa propia de un día: la guardada ese día (o la última antes); si no hay, la de hoy en la misma proporción que la BCV de ese día.
function tasaPropiaDelDia(k, t, bcv) {
  const dia = diaClave(t), h = m('tp' + k + dia, () => { let v = 0, d0 = ''; (S.historialTasas || []).forEach(x => { if (x.f === k && x.dia <= dia && x.dia >= d0) { v = x.v; d0 = x.dia; } }); return v; });
  return h || tasaHoy(k) * (bcv || tasaHoy()) / tasaHoy();
}
// Tasa con la que pasan a Bs los números de una venta, abono o gasto: la propia de su día si el negocio cobra con tasa propia;
// si no, la BCV de su día. Las nuevas guardan la propia del momento (tb).
export function tasaBsDe(x) {
  const k = claveTasaPropia();
  if (!k) return (x && x.tasa) || tasaDe();
  if (x && x.tb > 0 && x.tbk === k) return x.tb;
  return tasaPropiaDelDia(k, (x && x.t) || Date.now(), x && x.tasa);
}
// Lo que se guarda en cada venta, abono o gasto nuevo: la tasa propia de ese momento (si la hay).
const conTasaPropia = (o, s = S) => { const k = claveTasaPropia(s); if (k) { o.tb = tasaHoy(k); o.tbk = k; } return o; };
export const tasaMetodo = m => tasaDe(((S.negocio && S.negocio.tasaPago) || {})[m]);
// Tasa del euro (bolívares o moneda local por euro). Si no se ha leído, se estima con el dólar.
export const tasaEuro = () => tasaHoy('euro');
// El negocio usa la tasa del euro: acepta euros o cobra alguna forma de pago con ella.
export const usaEuro = (n = S.negocio) => !!n && (!!n.euro || Object.values(n.tasaPago || {}).includes('euro'));
const dolarDe = (v, t) => S.negocio.pais === 'VE' ? v : v / (t || tasaDe());
const anotarHistorial = (s, f, v) => { const dia = diaClave(Date.now()), h = (s.historialTasas || []).filter(x => !(x.dia === dia && x.f === f)); return h.concat([{ dia, f, v }]).slice(-600); };
const juntar = pagos => pagos.map(p => p.m).join(' + ');
// El número sigue al más alto: las ventas de días anteriores se ordenan por fecha y ya no quedan al final.
export const sigNumero = () => S.ventas.reduce((a, v) => v.n > a ? v.n : a, 1000) + 1;
// Cada línea de una venta se identifica por producto y, si tiene, por variante (talla, color…): “p12~v3”.
export const claveItem = it => it.vid ? it.pid + '~' + it.vid : it.pid;
const redQ = x => Math.round(x * 1000) / 1000;
// Suma o resta existencia; las cantidades pueden tener decimales (productos por peso) y bajar por variante.
const stockMas = (productos, lineas, signo) => {
  const porP = {}, porV = {};
  Object.keys(lineas).forEach(k => { const [pid, vid] = k.split('~'); porP[pid] = (porP[pid] || 0) + lineas[k]; if (vid) (porV[pid] || (porV[pid] = {}))[vid] = ((porV[pid] || {})[vid] || 0) + lineas[k]; });
  return productos.map(p => {
    const q = porP[p.id]; if (!q || p.q == null) return p;
    const n = Object.assign({}, p, { q: redQ(Math.max(0, p.q + signo * q)) });
    if (porV[p.id] && Array.isArray(p.vars)) n.vars = p.vars.map(v => porV[p.id][v.id] ? Object.assign({}, v, { q: redQ(Math.max(0, (v.q || 0) + signo * porV[p.id][v.id])) }) : v);
    return n;
  });
};
// Un personalizado (torta de varios pisos, arreglo…) baja del inventario las piezas que lleva, no la línea.
const conPiezas = (o, it, q) => { (it.pz || []).forEach(z => { o[z.pid] = redQ((o[z.pid] || 0) + z.q * q); }); return o; };
const porLinea = items => items.reduce((o, it) => { if (it.pz) return conPiezas(o, it, it.q); const k = claveItem(it); o[k] = (o[k] || 0) + it.q; return o; }, {});
// Piezas apartadas: las que llevan los encargos que todavía no se entregan. No se venden por error.
export function apartadas() {
  const o = {};
  S.ordenes.filter(x => x.estado !== 'entregada' && x.estado !== 'cancelada').forEach(x => (x.items || []).forEach(it => { if (it.pz) conPiezas(o, it, it.q); }));
  return o;
}
// Plantillas de un personalizado (“3 pisos clásica”): se guardan en el mismo producto.
export function guardarPlantilla(pid, pl) {
  cambiar(s => ({ productos: s.productos.map(p => p.id === pid ? Object.assign({}, p, { pl: (p.pl || []).filter(x => x.n !== pl.n).concat([pl]).slice(-12) }) : p) }));
}
export function borrarPlantilla(pid, n) {
  cambiar(s => ({ productos: s.productos.map(p => p.id === pid ? Object.assign({}, p, { pl: (p.pl || []).filter(x => x.n !== n) }) : p) }));
}
// Registro de cambios: quién hizo qué y cuándo (anulaciones, devoluciones, borrados, cambios del negocio).
const nota = (s, que) => ({ registro: (s.registro || []).concat([{ t: Date.now(), por: s.ajustes.perfil || '', que }]).slice(-500) });

export function vender({ items, pagos, cli, suc, fiado, total: conImpuesto, igtf, sinStock, orden }) {
  // Si el impuesto va aparte, el total cobrado es mayor que la suma de los productos.
  const total = conImpuesto || items.reduce((a, it) => a + it.q * it.p, 0);
  const venta = { id: id(), n: sigNumero(), t: Date.now(), items, total, pagos, cli: cli || '', suc: suc || S.negocio.sucursales[0], fiado: !!fiado, por: S.ajustes.perfil || '', tasa: S.tasa.valor || 0 };
  conTasaPropia(venta);
  if (igtf) venta.igtf = igtf;
  if (orden) venta.orden = orden;
  if (S.negocio.euro) venta.tasaEur = tasaEuro();
  // Fiado en dólares (Argentina): la deuda se guarda también en dólares para que no pierda valor.
  if (S.negocio.fiadoUsd) venta.pagos = pagos.map(p => p.m === 'Fiado' || p.m === 'Saldo a favor' ? Object.assign({}, p, { fu: dolarDe(p.v) }) : p);
  cambiar(s => ({ ventas: s.ventas.concat([venta]), productos: sinStock ? s.productos : stockMas(s.productos, porLinea(items), -1) }));
  return venta;
}
// Anular: la venta queda en el historial marcada, deja de contar y lo vendido vuelve al inventario.
export function anularVenta(vid, motivo) {
  const v = S.ventas.find(x => x.id === vid);
  if (!v || v.anulada || v.dev) return false;
  const quedan = {}; v.items.forEach(it => { const k = claveItem(it), q = it.q - ((v.devuelto || {})[k] || 0); if (q > 0) { if (it.pz) conPiezas(quedan, it, q); else quedan[k] = (quedan[k] || 0) + q; } });
  cambiar(s => Object.assign({
    ventas: s.ventas.map(x => x.id === vid ? Object.assign({}, x, { anulada: { t: Date.now(), por: s.ajustes.perfil || '', motivo } }) : x),
    productos: stockMas(s.productos, quedan, 1)
  }, v.plan ? { planes: (s.planes || []).map(p => p.id === v.plan ? Object.assign({}, p, { estado: 'anulado', hist: p.hist.concat([{ t: Date.now(), por: s.ajustes.perfil || '', txt: 'Se anuló la venta #' + v.n }]) }) : p) } : {}, v.orden ? { ordenes: s.ordenes.map(o => o.id === v.orden ? Object.assign({}, o, { estado: 'lista', venta: '', hist: o.hist.concat([{ t: Date.now(), por: s.ajustes.perfil || '', txt: 'Se anuló la venta #' + v.n + ': la orden vuelve a “Lista”', e: 'lista' }]) }) : o) } : {}, nota(s, 'Anuló la venta #' + v.n + ' (' + motivo + ')')));
  return true;
}
// Devolución: un movimiento nuevo en negativo (cuenta el día que se devuelve) y lo devuelto vuelve al inventario.
// Si la venta fue fiada, lo devuelto se descuenta de lo que debe el cliente.
// pagos: cómo se devuelve el dinero (puede ser combinado). Si la venta tuvo parte fiada, eso se descuenta primero de la deuda.
export function devolver(vid, lineas, pagos, motivo, monto) {
  const v = S.ventas.find(x => x.id === vid);
  if (!v || v.anulada || v.dev) return null;
  const items = v.items.filter(it => lineas[claveItem(it)] > 0).map(it => Object.assign({ pid: it.pid, n: it.n, q: -lineas[claveItem(it)], p: it.p, c: it.c }, it.vid ? { vid: it.vid } : {}, it.u ? { u: it.u } : {}));
  if (!items.length) return null;
  const total = monto ? -monto : items.reduce((a, it) => a + it.q * it.p, 0);
  const aDeuda = Math.min(-total, fiadoDe(v));
  const salen = (aDeuda > 0 ? [{ m: 'Fiado', v: aDeuda }] : []).concat(pagos || []).filter(p => p.v > 0).map(p => ({ m: p.m, v: -p.v }));
  const dev = { id: id(), n: sigNumero(), t: Date.now(), items, total, pagos: salen.length ? salen : [{ m: (pagos && pagos[0] && pagos[0].m) || 'Efectivo', v: total }], cli: v.cli, suc: v.suc, fiado: aDeuda > 0, por: S.ajustes.perfil || '', dev: v.n, motivo };
  const devuelto = Object.assign({}, v.devuelto); Object.keys(lineas).forEach(k => { if (lineas[k] > 0) devuelto[k] = (devuelto[k] || 0) + lineas[k]; });
  cambiar(s => Object.assign({
    ventas: s.ventas.map(x => x.id === vid ? Object.assign({}, x, { devuelto }) : x).concat([dev]),
    productos: stockMas(s.productos, v.items.reduce((o, it) => { const k = claveItem(it), q = lineas[k] || 0; if (q > 0) { if (it.pz) conPiezas(o, it, q); else o[k] = (o[k] || 0) + q; } return o; }, {}), 1)
  }, nota(s, 'Devolución de la venta #' + v.n + ' (' + motivo + ')')));
  return dev;
}
export function abonar(cli, pagos, nota, extra) {
  const v = pagos.reduce((a, p) => a + p.v, 0);
  const ab = Object.assign({ id: id(), t: Date.now(), cli, v, m: juntar(pagos), pagos, por: S.ajustes.perfil || '', tasa: S.tasa.valor || 0 }, extra || {});
  conTasaPropia(ab);
  if (S.negocio.fiadoUsd) ab.fu = dolarDe(v);
  if (nota) ab.nota = nota;
  cambiar(s => ({ abonos: s.abonos.concat([ab]) }));
}
export const pagosDeAbono = a => a.pagos || [{ m: a.m, v: a.v }];

// ---------- órdenes de trabajo y pedidos ----------
// Cada orden guarda su historial (estados y notas). Los anticipos son abonos marcados con la orden:
// entran a la caja el día que se pagan y no se mezclan con lo que el cliente debe por fiado.
// Al entregar se hace la venta completa; lo adelantado se paga con “Anticipo” (no vuelve a entrar a la caja).
export const ESTADOS_ORDEN = [
  { k: 'recibida', n: 'Recibida', tono: 't-amb', c: 'var(--amber)' },
  { k: 'proceso', n: 'En proceso', tono: 't-azu', c: 'var(--blue)' },
  { k: 'lista', n: 'Lista', tono: 't-ver', c: 'var(--in)' },
  { k: 'entregada', n: 'Entregada', tono: 't-vio', c: 'var(--accent)' }
];
export const PREFIJO_ORDEN = { trabajo: 'OT', pedido: 'PED' };
export const numeroOrden = o => PREFIJO_ORDEN[o.tipo] + '-' + String(o.n).padStart(4, '0');
export const anticipoDe = oid => S.abonos.filter(a => a.ord === oid).reduce((a, x) => a + x.v, 0);
export const totalOrden = o => o.items.reduce((a, it) => a + it.q * it.p, 0);
export const ordenAbierta = o => o.estado !== 'entregada' && o.estado !== 'cancelada';
export const ordenAtrasada = (o, ahora = Date.now()) => ordenAbierta(o) && o.estado !== 'lista' && o.entrega > 0 && o.entrega < ahora;
const sigOrden = tipo => S.ordenes.filter(o => o.tipo === tipo).reduce((a, o) => Math.max(a, o.n), 0) + 1;
const histOrden = (txt, e, extra) => Object.assign({ t: Date.now(), por: S.ajustes.perfil || '', txt: txt || '' }, e ? { e } : {}, extra || {});
const cambiarOrden = (oid, fn, que) => cambiar(s => Object.assign({ ordenes: s.ordenes.map(o => o.id === oid ? fn(o) : o) }, que ? nota(s, que) : {}));

export function nuevaOrden(o, pagos) {
  const orden = Object.assign({ id: 'o' + id(), tipo: 'trabajo', items: [], det: '', entrega: 0, resp: '', suc: S.negocio.sucursales[0] }, o, {
    n: sigOrden(o.tipo || 'trabajo'), t: Date.now(), por: S.ajustes.perfil || '', estado: 'recibida', hist: [histOrden('', 'recibida')]
  });
  cambiar(s => Object.assign({ ordenes: s.ordenes.concat([orden]) }, nota(s, 'Creó la orden ' + numeroOrden(orden))));
  if (pagos && pagos.length) anticipoOrden(orden.id, pagos, true);
  return orden;
}
export function editarOrden(oid, cambios) {
  const o0 = S.ordenes.find(o => o.id === oid); if (!o0) return;
  cambiarOrden(oid, o => Object.assign({}, o, cambios, { hist: o.hist.concat([histOrden('Editó la orden')]) }));
}
export function estadoOrden(oid, estado, txt) {
  const o0 = S.ordenes.find(o => o.id === oid); if (!o0 || o0.estado === estado) return;
  cambiarOrden(oid, o => Object.assign({}, o, { estado }, estado === 'lista' ? { lista: Date.now() } : {}, { hist: o.hist.concat([histOrden(txt, estado)]) }));
}
// ---------- cuotas y apartados ----------
// Cuotas: la venta se hace hoy (el producto sale) y lo que falta se paga en partes con fecha (“Cuotas” no entra a la caja).
// Apartado: el producto queda separado del inventario; el cliente abona y se lo lleva al completar (entonces se hace la venta).
// Los pagos de un plan son abonos marcados con “plan”: entran a la caja el día que se pagan y no se mezclan con el fiado.
const DIA_MS = 86400000;
export const FRECUENCIAS = [{ k: 'sem', n: 'Semanal', dias: 7 }, { k: 'quin', n: 'Quincenal', dias: 15 }, { k: 'mes', n: 'Mensual', meses: 1 }];
export const ACUERDOS_APARTADO = [{ k: 'saldo', n: 'Queda como saldo a favor', corto: 'Saldo a favor' }, { k: 'devolver', n: 'Se le devuelve', corto: 'Se devuelve' }, { k: 'retener', n: 'Se queda en el negocio', corto: 'Se retiene' }];
export const numeroPlan = p => (p.tipo === 'apartado' ? 'AP-' : 'CU-') + String(p.n).padStart(4, '0');
const sigPlan = () => (S.planes || []).reduce((a, p) => Math.max(a, p.n || 0), 0) + 1;
const r2 = x => Math.round(x * 100) / 100;
const mediodia = t => { const d = new Date(t); d.setHours(12, 0, 0, 0); return d.getTime(); };
export function calendarioCuotas(monto, n, cada, desde = Date.now()) {
  const fr = FRECUENCIAS.find(f => f.k === cada) || FRECUENCIAS[1], base = Math.floor(monto / n * 100) / 100;
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(desde); if (fr.meses) d.setMonth(d.getMonth() + i + 1); else d.setDate(d.getDate() + fr.dias * (i + 1));
    return { f: mediodia(d.getTime()), v: i === n - 1 ? r2(monto - base * (n - 1)) : base };
  });
}
export const abonosDePlan = pid => S.abonos.filter(a => a.plan === pid);
export const pagadoPlan = p => r2((p.inicialVenta || 0) + abonosDePlan(p.id).reduce((a, x) => a + x.v, 0));
// Cómo va un plan: lo pagado, lo que falta y, en cuotas, cuáles están pagadas, atrasadas o por venir.
export function cuentaPlan(p, ahora = Date.now()) {
  const pagado = pagadoPlan(p), falta = Math.max(0, r2(p.total - pagado));
  const hoy0 = new Date(ahora); hoy0.setHours(0, 0, 0, 0);
  if (p.tipo === 'apartado') {
    const vencido = p.estado === 'abierto' && falta > 0.004 && p.vence < ahora;
    return { pagado, falta, completo: falta <= 0.004, vencido, diasQuedan: Math.ceil((p.vence - ahora) / DIA_MS), cuotas: [], atrasado: 0, diasAtraso: 0, proxima: null };
  }
  let resto = Math.max(0, pagado - (p.antes || 0)), atrasado = 0, diasAtraso = 0, proxima = null;
  const cuotas = (p.cuotas || []).map((c, i) => {
    const aplicado = Math.min(c.v, resto); resto = r2(resto - aplicado);
    const queda = r2(c.v - aplicado), vencida = c.f < hoy0.getTime();
    const estado = queda <= 0.004 ? 'pagada' : vencida ? 'atrasada' : c.f < hoy0.getTime() + DIA_MS ? 'hoy' : aplicado > 0 ? 'parcial' : 'pendiente';
    if (estado === 'atrasada') { atrasado += queda; diasAtraso = Math.max(diasAtraso, Math.floor((ahora - c.f) / DIA_MS)); }
    if (!proxima && queda > 0.004) proxima = { i, f: c.f, v: c.v, queda };
    return Object.assign({}, c, { i, aplicado, queda, estado });
  });
  return { pagado, falta, completo: falta <= 0.004, vencido: false, cuotas, atrasado: r2(atrasado), diasAtraso, proxima };
}
const cambiarPlan = (pid, fn, que) => cambiar(s => Object.assign({ planes: (s.planes || []).map(p => p.id === pid ? fn(p) : p) }, que ? nota(s, que) : {}));
const histPlan = txt => ({ t: Date.now(), por: S.ajustes.perfil || '', txt });
// Venta a cuotas (la venta ya se hizo con la parte “Cuotas”).
export function crearPlanCuotas(venta, { inicial, financiado, n, cada, recargo, recargoPct }) {
  const plan = { id: 'p' + id(), n: sigPlan(), tipo: 'cuotas', t: Date.now(), por: S.ajustes.perfil || '', cli: venta.cli, suc: venta.suc, venta: venta.id,
    items: venta.items, total: venta.total, inicialVenta: r2(inicial), antes: r2(inicial), financiado: r2(financiado), recargo: r2(recargo || 0), recargoPct: recargoPct || 0, cada,
    cuotas: calendarioCuotas(financiado, n, cada), estado: 'abierto', hist: [] };
  plan.hist = [histPlan('Venta #' + venta.n + ' en ' + n + (n === 1 ? ' cuota' : ' cuotas'))];
  cambiar(s => Object.assign({ planes: (s.planes || []).concat([plan]), ventas: s.ventas.map(v => v.id === venta.id ? Object.assign({}, v, { plan: plan.id }) : v) }, nota(s, 'Vendió a cuotas (' + numeroPlan(plan) + ')')));
  venta.plan = plan.id;
  return plan;
}
// Apartado: se separa del inventario ya; el abono inicial entra a la caja hoy.
export function crearApartado({ items, cli, suc, total, pagos, dias, acuerdo }) {
  const plan = { id: 'p' + id(), n: sigPlan(), tipo: 'apartado', t: Date.now(), por: S.ajustes.perfil || '', cli, suc: suc || S.negocio.sucursales[0],
    items, total: r2(total), vence: mediodia(Date.now() + dias * DIA_MS), dias, acuerdo: acuerdo || 'saldo', estado: 'abierto', hist: [histPlan('Apartado por ' + dias + ' días')] };
  cambiar(s => Object.assign({ planes: (s.planes || []).concat([plan]), productos: stockMas(s.productos, porLinea(items), -1) }, nota(s, 'Apartó productos (' + numeroPlan(plan) + ')')));
  if (pagos && pagos.some(p => p.v > 0)) abonar(cli, pagos.filter(p => p.v > 0), 'Abono inicial ' + numeroPlan(plan), { plan: plan.id });
  return plan;
}
export function abonarPlan(pid, pagos) {
  const p0 = (S.planes || []).find(p => p.id === pid); if (!p0) return;
  const v = pagos.reduce((a, x) => a + x.v, 0); if (!(v > 0)) return;
  abonar(p0.cli, pagos, 'Abono ' + numeroPlan(p0), { plan: pid });
  const c = cuentaPlan((S.planes || []).find(p => p.id === pid));
  cambiarPlan(pid, p => Object.assign({}, p, p.tipo === 'cuotas' && c.completo ? { estado: 'pagado', pagado: Date.now() } : {}, { hist: p.hist.concat([histPlan('Abonó ' + r2(v) + (p.tipo === 'cuotas' && c.completo ? ' · plan pagado' : ''))]) }));
}
export function recordadoPlan(pid) { cambiarPlan(pid, p => Object.assign({}, p, { recordado: Date.now(), hist: p.hist.concat([histPlan('Se le escribió por WhatsApp')]) })); }
export function masTiempoApartado(pid, dias) {
  const p0 = (S.planes || []).find(p => p.id === pid); if (!p0) return;
  cambiarPlan(pid, p => Object.assign({}, p, { vence: mediodia(Math.max(p.vence, Date.now()) + dias * DIA_MS), posponer: 0, hist: p.hist.concat([histPlan('Le dio ' + dias + ' días más')]) }), 'Dio más tiempo al apartado ' + numeroPlan(p0));
}
// “Escribirle primero”: no se decide hoy; vuelve a preguntar mañana.
export function posponerApartado(pid) { cambiarPlan(pid, p => Object.assign({}, p, { posponer: mediodia(Date.now() + DIA_MS) - 12 * 3600000, recordado: Date.now(), hist: p.hist.concat([histPlan('Se le escribió; decide mañana')]) })); }
// Entregar un apartado pagado: ahora sí es una venta (pagada con lo abonado, que ya entró a la caja).
export function entregarApartado(pid) {
  const p0 = (S.planes || []).find(p => p.id === pid); if (!p0 || p0.estado !== 'abierto') return null;
  const pagado = pagadoPlan(p0);
  const venta = vender({ items: p0.items, pagos: [{ m: 'Anticipo', v: pagado }], cli: p0.cli, suc: p0.suc, total: p0.total, sinStock: true });
  cambiarPlan(pid, p => Object.assign({}, p, { estado: 'entregado', entregado: Date.now(), venta: venta.id, hist: p.hist.concat([histPlan('Entregado · venta #' + venta.n)]) }), 'Entregó el apartado ' + numeroPlan(p0));
  return venta;
}
// Liberar: lo apartado vuelve al inventario. Lo abonado queda como saldo a favor, se devuelve o se queda en el negocio.
export function liberarApartado(pid, como) {
  const p0 = (S.planes || []).find(p => p.id === pid); if (!p0 || p0.estado !== 'abierto') return;
  const ab = abonosDePlan(pid), pagado = pagadoPlan(p0);
  if (pagado > 0 && como === 'devolver') {
    const por = {}; ab.forEach(a => pagosDeAbono(a).forEach(p => { por[p.m] = (por[p.m] || 0) + p.v; }));
    const pagos = Object.keys(por).filter(m => Math.abs(por[m]) > 0.0001).map(m => ({ m, v: -por[m] }));
    if (pagos.length) abonar(p0.cli, pagos, 'Devolución del apartado ' + numeroPlan(p0), { plan: pid });
  }
  const txt = { saldo: 'lo abonado quedó como saldo a favor', devolver: 'se devolvió lo abonado', retener: 'lo abonado se quedó en el negocio' }[como] || '';
  cambiar(s => Object.assign({
    productos: stockMas(s.productos, porLinea(p0.items), 1),
    abonos: pagado > 0 && como === 'saldo' ? s.abonos.map(a => a.plan === pid ? Object.assign({}, a, { plan: '', dePlan: pid }) : a) : s.abonos,
    planes: s.planes.map(p => p.id === pid ? Object.assign({}, p, { estado: 'liberado', liberado: Date.now(), como, hist: p.hist.concat([histPlan('Liberado' + (pagado > 0 ? ': ' + txt : ''))]) }) : p)
  }, nota(s, 'Liberó el apartado ' + numeroPlan(p0) + (pagado > 0 ? ' (' + txt + ')' : ''))));
}
// Pasar un apartado a cuotas: se lleva el producto hoy y lo que falta (más el recargo, si hay) se paga en cuotas.
export function apartadoACuotas(pid, { n, cada, recargoPct }) {
  const p0 = (S.planes || []).find(p => p.id === pid); if (!p0 || p0.estado !== 'abierto') return null;
  const pagado = pagadoPlan(p0), resto = r2(p0.total - pagado), recargo = r2(resto * (recargoPct || 0) / 100);
  const items = p0.items.concat(recargo > 0 ? [{ n: 'Recargo por financiar (' + recargoPct + ' %)', q: 1, p: recargo, c: 0, cargo: true }] : []);
  const total = r2(p0.total + recargo);
  const venta = vender({ items, pagos: (pagado > 0 ? [{ m: 'Anticipo', v: pagado }] : []).concat([{ m: 'Cuotas', v: r2(resto + recargo) }]), cli: p0.cli, suc: p0.suc, total, sinStock: true });
  cambiar(s => Object.assign({
    ventas: s.ventas.map(v => v.id === venta.id ? Object.assign({}, v, { plan: pid }) : v),
    planes: s.planes.map(p => p.id === pid ? Object.assign({}, p, { tipo: 'cuotas', venta: venta.id, items, total, inicialVenta: 0, antes: pagado, financiado: r2(resto + recargo), recargo, recargoPct: recargoPct || 0, cada,
      cuotas: calendarioCuotas(r2(resto + recargo), n, cada), deApartado: true, hist: p.hist.concat([histPlan('Pasó a ' + n + ' cuotas · se llevó el producto (venta #' + venta.n + ')')]) }) : p)
  }, nota(s, 'Pasó el apartado ' + numeroPlan(p0) + ' a cuotas')));
  venta.plan = pid;
  return venta;
}

// ---------- cotizaciones y presupuestos ----------
// Una lista con precios que se le manda al cliente (PDF por WhatsApp). Si la acepta, se convierte en venta con esos precios.
// Estados: pendiente, aceptada (ya se vendió), rechazada. Vencida = pendiente cuya fecha de validez pasó.
export const numeroCot = c => 'COT-' + String(c.n).padStart(4, '0');
export const cotVencida = (c, ahora = Date.now()) => c.estado === 'pendiente' && c.vence > 0 && c.vence < ahora;
export const estadoCot = c => cotVencida(c) ? 'vencida' : c.estado;
export const ESTADOS_COT = { pendiente: ['Esperando respuesta', 't-amb'], aceptada: ['Aceptada · vendida', 't-ver'], rechazada: ['No la aceptó', 't-gris'], vencida: ['Venció', 't-ros'] };
export function nuevaCotizacion(c) {
  const n = (S.cotizaciones || []).reduce((a, x) => Math.max(a, x.n || 0), 0) + 1;
  const cot = Object.assign({ id: 'ct' + id(), items: [], cart: null, cli: '', cliN: '', tel: '', nota: '', dias: 7, suc: S.negocio.sucursales[0] }, c, { n, t: Date.now(), por: S.ajustes.perfil || '', estado: 'pendiente' });
  cot.vence = cot.t + cot.dias * 86400000;
  cambiar(s => Object.assign({ cotizaciones: (s.cotizaciones || []).concat([cot]) }, nota(s, 'Creó la cotización ' + numeroCot(cot))));
  return cot;
}
// Cambiar los productos de una cotización que espera respuesta (mismo número, cliente y vigencia).
export function cambiarProductosCot(cid, items, cart) {
  const c0 = (S.cotizaciones || []).find(c => c.id === cid); if (!c0) return;
  cambiar(s => Object.assign({ cotizaciones: s.cotizaciones.map(c => c.id === cid ? Object.assign({}, c, { items, cart, cambio: Date.now() }) : c) }, nota(s, 'Cambió los productos de la cotización ' + numeroCot(c0))));
}
export function marcarCotizacion(cid, estado, extra) {
  const c0 = (S.cotizaciones || []).find(c => c.id === cid); if (!c0) return;
  cambiar(s => Object.assign({ cotizaciones: s.cotizaciones.map(c => c.id === cid ? Object.assign({}, c, { estado, cuando: Date.now() }, extra || {}) : c) }, nota(s, (estado === 'aceptada' ? 'Vendió' : estado === 'rechazada' ? 'Marcó como no aceptada' : 'Reabrió') + ' la cotización ' + numeroCot(c0))));
}
export function borrarCotizacion(cid) {
  const c0 = (S.cotizaciones || []).find(c => c.id === cid); if (!c0) return;
  cambiar(s => Object.assign({ cotizaciones: s.cotizaciones.filter(c => c.id !== cid) }, nota(s, 'Borró la cotización ' + numeroCot(c0))));
}
// Quién atendió la venta (comisiones). No entra en la firma de la venta: se puede corregir después.
export function guardarAtendio(vid, pro) { cambiar(s => ({ ventas: s.ventas.map(v => v.id === vid ? Object.assign({}, v, { pro }) : v) })); }
// ---------- citas (agenda) ----------
// Una cita: cuándo (t), cuánto dura (dur, minutos), qué servicios (srv), con quién (pro) y para quién (cli o nom + tel).
// Si lleva bloq: 1 es un horario ocupado/bloqueado (no suma a citas ni dinero; se libera con Deshacer).
export const ESTADOS_CITA = { pendiente: 'Por llegar', llego: 'En espera', atendida: 'Atendida', cancelada: 'Cancelada', falto: 'No vino' };
export const citaActiva = c => c.estado === 'pendiente' || c.estado === 'llego';
export const citaReal = c => c && !c.bloq;
export function guardarCita(c) {
  const es = c.id && S.citas.some(x => x.id === c.id);
  const cita = Object.assign({ estado: 'pendiente', nota: '' }, c, { id: c.id || 'ci' + id() });
  const cuando = new Date(cita.t).toLocaleString('es', { weekday: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const msg = cita.bloq
    ? (es ? 'Cambió el horario bloqueado' : 'Bloqueó horario') + ' (' + cuando + ')'
    : (es ? 'Cambió la cita de ' : 'Agendó a ') + (cita.nom || 'un cliente') + ' (' + cuando + ')';
  cambiar(s => Object.assign({ citas: es ? s.citas.map(x => x.id === cita.id ? Object.assign({}, x, cita) : x) : s.citas.concat([cita]) }, nota(s, msg)));
  return cita.id;
}
export function borrarBloqueo(cid) {
  const c0 = S.citas.find(x => x.id === cid && x.bloq); if (!c0) return;
  cambiar(s => Object.assign({ citas: s.citas.filter(x => x.id !== cid) }, nota(s, 'Liberó el horario ocupado')));
}
export function estadoCita(cid, estado, extra) {
  const c0 = S.citas.find(x => x.id === cid); if (!c0) return;
  cambiar(s => Object.assign({ citas: s.citas.map(x => x.id === cid ? Object.assign({}, x, { estado }, extra || {}) : x) }, estado === 'cancelada' || estado === 'falto' ? nota(s, (estado === 'falto' ? 'No vino ' : 'Canceló ') + (c0.nom || 'un cliente')) : {}));
}
export function notaOrden(oid, txt) { cambiarOrden(oid, o => Object.assign({}, o, { hist: o.hist.concat([histOrden(txt)]) })); }
export function avisadoOrden(oid) { cambiarOrden(oid, o => Object.assign({}, o, { avisado: Date.now(), hist: o.hist.concat([histOrden('Se avisó al cliente por WhatsApp')]) })); }
// Anticipo o abono a una orden (puede ser con pagos combinados).
export function anticipoOrden(oid, pagos, alCrear) {
  const o0 = S.ordenes.find(o => o.id === oid); if (!o0) return;
  const v = pagos.reduce((a, p) => a + p.v, 0); if (!(v > 0)) return;
  abonar(o0.cli, pagos, (alCrear ? 'Anticipo ' : 'Abono ') + numeroOrden(o0), { ord: oid });
  cambiarOrden(oid, o => Object.assign({}, o, { hist: o.hist.concat([histOrden('', '', { ant: v, m: juntar(pagos), tipo: alCrear ? 'Anticipo' : 'Abono' })]) }));
}
// Entregar: la venta ya se hizo (con lo que faltaba y el anticipo); la orden queda cerrada y unida a esa venta.
export function entregarOrden(oid, vid) {
  const o0 = S.ordenes.find(o => o.id === oid); if (!o0) return;
  cambiarOrden(oid, o => Object.assign({}, o, { estado: 'entregada', entregada: Date.now(), venta: vid || '', hist: o.hist.concat([histOrden('', 'entregada')]) }), 'Entregó la orden ' + numeroOrden(o0));
}
// Cancelar: lo adelantado se devuelve (sale de la caja hoy) o queda como saldo a favor del cliente.
export function cancelarOrden(oid, motivo, anticipoComo) {
  const o0 = S.ordenes.find(o => o.id === oid); if (!o0 || !ordenAbierta(o0)) return;
  const ant = anticipoDe(oid);
  // Se devuelve por las mismas formas en que se pagó.
  if (ant > 0 && anticipoComo === 'devolver') {
    const por = {}; S.abonos.filter(a => a.ord === oid).forEach(a => pagosDeAbono(a).forEach(p => { por[p.m] = (por[p.m] || 0) + p.v; }));
    const pagos = Object.keys(por).filter(m => Math.abs(por[m]) > 0.0001).map(m => ({ m, v: -por[m] }));
    if (pagos.length) abonar(o0.cli, pagos, 'Devolución del anticipo ' + numeroOrden(o0), { ord: oid });
  }
  cambiar(s => Object.assign({
    abonos: ant > 0 && anticipoComo === 'saldo' ? s.abonos.map(a => a.ord === oid ? Object.assign({}, a, { ord: '', deOrden: oid }) : a) : s.abonos,
    ordenes: s.ordenes.map(o => o.id === oid ? Object.assign({}, o, { estado: 'cancelada', cancelada: Date.now(), hist: o.hist.concat([histOrden(motivo, 'cancelada')]) }) : o)
  }, nota(s, 'Canceló la orden ' + numeroOrden(o0) + (motivo ? ' (' + motivo + ')' : '') + (ant > 0 ? anticipoComo === 'devolver' ? ' · devolvió el anticipo' : ' · el anticipo quedó como saldo a favor' : ''))));
}
const conPagos = g => g.pagos && g.pagos.length ? Object.assign({}, g, { m: juntar(g.pagos) }) : g;
export function anotarGasto(g) { cambiar(s => ({ gastos: repetirGastos(s.gastos.concat([conTasaPropia(Object.assign({ id: id(), t: Date.now(), suc: s.negocio.sucursales[0], por: s.ajustes.perfil || '', tasa: s.tasa.valor || 0 }, conPagos(g)), s)])) })); }
export function editarGasto(gid, g) { cambiar(s => ({ gastos: repetirGastos(s.gastos.map(x => x.id === gid ? Object.assign({}, x, conPagos(g)) : x)) })); }
export function borrarGasto(gid) {
  const g = S.gastos.find(x => x.id === gid); if (!g) return;
  cambiar(s => Object.assign({ gastos: s.gastos.filter(x => x.id !== gid) }, nota(s, 'Borró el gasto “' + g.n + '”')));
}
export function pagarGasto(gid) { cambiar(s => ({ gastos: repetirGastos(s.gastos.map(g => g.id === gid ? Object.assign({}, g, { pagado: true, t: Date.now() }) : g)) })); }
// Gastos que se repiten (rep: 'sem' | 'quin' | 'mes'): al pagarlo, se anota el siguiente “por pagar”.
// El siguiente tiene un id que sale del id del pagado: si dos aparatos lo crean a la vez, es el mismo registro y no se duplica.
// El pagado guarda “sig” (el id del siguiente): así, si se borra el siguiente, no vuelve a salir.
export const FRECUENCIAS_GASTO = [{ v: 'sem', n: 'Cada semana' }, { v: 'quin', n: 'Cada 15 días' }, { v: 'mes', n: 'Cada mes' }];
const idSiguiente = gid => { let h = 5381; for (let i = 0; i < gid.length; i++) h = ((h * 33) ^ gid.charCodeAt(i)) >>> 0; return 'r' + h.toString(36).padStart(7, '0').slice(-7); };
export function siguienteVence(g) {
  const fr = FRECUENCIAS.find(f => f.k === g.rep); if (!fr) return 0;
  const d = new Date(g.vence || g.t || Date.now());
  if (fr.meses) { const dia = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + fr.meses); d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); } else d.setDate(d.getDate() + fr.dias);
  return mediodia(d.getTime());
}
export const faltaRepetir = gastos => gastos.some(g => g.pagado && g.rep && !g.sig);
export function repetirGastos(gastos) {
  if (!faltaRepetir(gastos)) return gastos;
  const nuevos = [], ids = new Set(gastos.map(g => g.id));
  const lista = gastos.map(g => {
    if (!(g.pagado && g.rep && !g.sig)) return g;
    const sid = idSiguiente(g.id);
    if (!ids.has(sid)) { ids.add(sid); nuevos.push({ id: sid, de: g.id, n: g.n, cat: g.cat, v: g.v, m: g.m, pagos: null, pagado: false, vence: siguienteVence(g), rep: g.rep, t: Date.now(), suc: g.suc, por: g.por || '', tasa: tasaDe() || g.tasa || 0 }); }
    return Object.assign({}, g, { sig: sid });
  });
  return lista.concat(nuevos);
}

// ---------- días anteriores ----------
// Lo que el negocio anotó en su cuaderno y se pasa después: entra con la fecha de ese día (no toca la caja de hoy),
// con la tasa de ese día y la marca “ant” (cuándo y quién lo registró). No se deshace: mueve dinero.
const fechaDe = dia => new Date(dia).toLocaleDateString('es', { day: 'numeric', month: 'numeric', year: '2-digit' });
// Hora con que entra: desde las 12:00 de ese día, un minuto después de lo último que se registró ese día.
function momentoDe(dia, lista) {
  const d0 = inicioDia(dia), t0 = d0 + 12 * 3600000, ya = lista.filter(x => x.ant && x.t >= d0 && x.t < d0 + DIA);
  return Math.min(d0 + DIA - 1000, ya.length ? Math.max(t0, ...ya.map(x => x.t)) + 60000 : t0);
}
const nota_ = (s, que) => nota(s, que);
const esAnterior = dia => dia > 0 && inicioDia(dia) < inicioDia(Date.now());
const marcaAnt = s => ({ t: Date.now(), por: s.ajustes.perfil || '' });
// Venta (o fiado) de un día anterior. items: opcional; si no cubren el total, la diferencia va como “Venta sin detalle”.
export function ventaAnterior({ dia, items, pagos, cli, fiado, nota, bajar, tasa, tasaEur }) {
  if (!esAnterior(dia)) return null;
  const total = r2(pagos.reduce((a, p) => a + p.v, 0)); if (!(total > 0)) return null;
  let its = (items || []).filter(it => it.q > 0);
  const suma = its.reduce((a, it) => a + it.q * it.p, 0);
  if (total - suma > 0.004) its = its.concat([{ pid: 'sin-detalle', n: its.length ? 'Otros' : 'Venta sin detalle', q: 1, p: r2(total - suma), c: 0 }]);
  const vid = id();
  const venta = Object.assign({ id: vid, n: sigNumero(), t: momentoDe(dia, S.ventas), items: its, total, pagos, cli: cli || '', suc: S.negocio.sucursales[0], fiado: !!fiado, por: S.ajustes.perfil || '', tasa: tasa || tasaDe(), ant: marcaAnt(S), dv: 'ant-' + vid }, nota ? { nota } : {});
  if (S.negocio.euro) venta.tasaEur = tasaEur || tasaEuro();
  if (S.negocio.fiadoUsd && fiado) venta.pagos = pagos.map(p => p.m === 'Fiado' ? Object.assign({}, p, { fu: dolarDe(p.v, tasa) }) : p);
  const bajan = bajar ? its.filter(it => it.pid !== 'sin-detalle') : [];
  cambiar(s => Object.assign({ ventas: s.ventas.concat([venta]), productos: bajan.length ? stockMas(s.productos, porLinea(bajan), -1) : s.productos },
    nota_(s, 'Registró ' + (fiado ? 'un fiado' : 'la venta #' + venta.n) + ' del ' + fechaDe(dia) + ' (día anterior)')));
  return venta;
}
export function gastoAnterior(dia, g, tasa) {
  if (!esAnterior(dia)) return null;
  const x = Object.assign({ id: id(), t: momentoDe(dia, S.gastos), suc: S.negocio.sucursales[0], por: S.ajustes.perfil || '', tasa: tasa || tasaDe(), pagado: true, vence: 0, ant: marcaAnt(S) }, conPagos(g));
  cambiar(s => Object.assign({ gastos: s.gastos.concat([x]) }, nota_(s, 'Registró un gasto del ' + fechaDe(dia) + ' (día anterior)')));
  return x;
}
export function abonoAnterior(dia, cli, pagos, tasa) {
  if (!esAnterior(dia)) return null;
  const v = r2(pagos.reduce((a, p) => a + p.v, 0)); if (!(v > 0)) return null;
  const ab = { id: id(), t: momentoDe(dia, S.abonos), cli, v, m: juntar(pagos), pagos, por: S.ajustes.perfil || '', tasa: tasa || tasaDe(), ant: marcaAnt(S) };
  if (S.negocio.fiadoUsd) ab.fu = dolarDe(v, tasa);
  cambiar(s => Object.assign({ abonos: s.abonos.concat([ab]) }, nota_(s, 'Registró un abono del ' + fechaDe(dia) + ' (día anterior)')));
  return ab;
}
// Todo lo de un día: ventas, gastos pagados y abonos (los registrados después y los de ese día).
export function movimientosDelDia(dia) {
  const d0 = inicioDia(dia), en = x => x.t >= d0 && x.t < d0 + DIA;
  return { ventas: S.ventas.filter(v => en(v) && !v.anulada), gastos: S.gastos.filter(g => g.pagado && en(g)), abonos: S.abonos.filter(en), cierre: S.cierres.find(z => z.dia === diaClave(d0)) || null };
}
export function guardarProducto(p) {
  // Se guarda la tasa del día en que se anotó el costo: así se sabe cuánto cuesta reponerlo hoy si el costo sigue al dólar.
  const p0 = p.id && S.productos.find(x => x.id === p.id);
  if (p.c != null && (!p0 || Math.abs((p0.c || 0) - p.c) > 0.004 || !p0.cT)) p = Object.assign({}, p, { cT: tasaDe() });
  // Con variantes, la existencia del producto es la suma de las variantes.
  if (Array.isArray(p.vars) && p.vars.length && p.q != null) p = Object.assign({}, p, { q: redQ(p.vars.reduce((a, v) => a + (v.q || 0), 0)) });
  // Producto nuevo: el id se genera aquí (un “id: undefined” no debe pisarlo).
  if (!p.id) { p = Object.assign({}, p, { id: 'p' + id() }); p.nuevo = true; }
  const esNuevo = p.nuevo; delete p.nuevo;
  cambiar(s => ({ productos: !esNuevo && s.productos.some(x => x.id === p.id) ? s.productos.map(x => { if (x.id !== p.id) return x; const n = Object.assign({}, x, p); if (p.imp === undefined) delete n.imp; return n; }) : s.productos.concat([Object.assign({ cod: '' }, p)]) }));
  return p.id;
}
// Borrar producto o cliente: se ocultan, pero su historial de ventas se queda.
export function borrarProducto(pid) {
  const p = S.productos.find(x => x.id === pid); if (!p) return;
  cambiar(s => Object.assign({ productos: s.productos.map(x => x.id === pid ? Object.assign({}, x, { borrado: Date.now() }) : x) }, nota(s, 'Borró el producto “' + p.n + '”')));
}
// Reponer: si cambió lo que cuesta, se guarda como costo de reposición (el de hoy) y se anota.
// ---------- grupos de productos ----------
// Varios productos de una vez (sugerencias del rubro en una cuenta nueva). Los grupos se crean por nombre si no existen.
export function agregarVarios(lista) {
  const cT = tasaDe();
  cambiar(s => {
    const grupos = s.grupos.slice();
    const gid = n => { if (!n) return ''; let g = grupos.find(x => x.n.toLowerCase() === n.toLowerCase()); if (!g) { g = { id: 'g' + id(), n, c: grupos.length % 8 }; grupos.push(g); } return g.id; };
    const nuevos = lista.map(x => Object.assign({ id: 'p' + id(), cod: '', cT, min: 0, dur: 0 }, x, { g: gid(x.g) }));
    return Object.assign({ grupos, productos: s.productos.concat(nuevos) }, nota(s, 'Agregó ' + nuevos.length + (nuevos.length === 1 ? ' producto sugerido' : ' productos sugeridos')));
  });
}
export function guardarGrupo(g) {
  const nuevo = Object.assign({ id: 'g' + id(), c: S.grupos.length % 8 }, g);
  cambiar(s => ({ grupos: g.id && s.grupos.some(x => x.id === g.id) ? s.grupos.map(x => x.id === g.id ? Object.assign({}, x, g) : x) : s.grupos.concat([nuevo]) }));
  return g.id || nuevo.id;
}
// Borrar un grupo: sus productos quedan sin grupo (no se borra ninguno).
export function borrarGrupo(gid) {
  const g = S.grupos.find(x => x.id === gid); if (!g) return;
  cambiar(s => Object.assign({ grupos: s.grupos.filter(x => x.id !== gid), productos: s.productos.map(p => p.g === gid ? Object.assign({}, p, { g: '' }) : p) }, nota(s, 'Borró el grupo “' + g.n + '”')));
}
// Poner varios productos en un grupo de una vez (y sacar del grupo los que se desmarcaron).
export function asignarGrupo(gid, ids) {
  cambiar(s => ({ productos: s.productos.map(p => ids.includes(p.id) ? (p.g === gid ? p : Object.assign({}, p, { g: gid })) : p.g === gid ? Object.assign({}, p, { g: '' }) : p) }));
}
export function reponer(pid, cuanto, costo) {
  const p0 = S.productos.find(p => p.id === pid);
  const cambio = p0 && costo > 0 && Math.abs(costo - p0.c) > 0.004;
  cambiar(s => Object.assign({ productos: s.productos.map(p => p.id === pid && p.q != null ? Object.assign({}, p, { q: p.q + cuanto }, cambio ? { c: costo, cAntes: p.c, cT: tasaDe() } : {}) : p) }, cambio ? nota(s, 'Costo de “' + p0.n + '” pasó de ' + p0.c + ' a ' + costo) : {}));
}
// Ponerle (o cambiarle) el código de barras a un producto desde el escáner.
export function asignarCodigo(pid, cod) {
  const p0 = S.productos.find(p => p.id === pid); if (!p0) return;
  cambiar(s => Object.assign({ productos: s.productos.map(p => p.id === pid ? Object.assign({}, p, { cod }) : p) }, nota(s, 'Puso el código ' + cod + ' a “' + p0.n + '”' + (p0.cod ? ' (antes ' + p0.cod + ')' : ''))));
}
// Ajuste rápido de existencia (escáner): suma o resta unidades sin tocar el costo, y queda anotado.
export function ajustarStock(pid, cuanto, vid) {
  const p0 = S.productos.find(p => p.id === pid); if (!p0 || !cuanto) return 0;
  const v0 = vid && (p0.vars || []).find(v => v.id === vid), antes = v0 ? v0.q || 0 : p0.q || 0;
  const nuevo = redQ(Math.max(0, antes + cuanto)), real = redQ(nuevo - antes), nombre = p0.n + (v0 ? ' · ' + v0.n : '');
  const k = v0 ? pid + '~' + vid : pid;
  cambiar(s => Object.assign({ productos: real >= 0 ? stockMas(s.productos, { [k]: real }, 1) : stockMas(s.productos, { [k]: -real }, -1) }, nota(s, (real >= 0 ? 'Sumó ' + real + ' a' : 'Restó ' + -real + ' de') + ' “' + nombre + '” con el escáner (' + antes + ' → ' + nuevo + ')')));
  return nuevo;
}
// Remarcar: sube (o baja) los precios en bloque un porcentaje, con redondeo “bonito”.
export function remarcar(ids, pct, redondo) {
  cambiar(s => Object.assign({ productos: s.productos.map(p => ids.includes(p.id) ? Object.assign({}, p, { p: redondo(p.p * (1 + pct / 100)), pAntes: p.p }) : p) }, nota(s, 'Remarcó ' + ids.length + ' precios ' + (pct > 0 ? '+' : '') + pct + ' %')));
}
export function nuevoCliente(c) { const nuevo = Object.assign({ id: 'c' + id(), tipo: 'persona', limite: 0, tel: '' }, c); cambiar(s => ({ clientes: s.clientes.concat([nuevo]) })); return nuevo; }
export function editarCliente(cid, c) { cambiar(s => ({ clientes: s.clientes.map(x => x.id === cid ? Object.assign({}, x, c) : x) })); }
export function borrarCliente(cid) {
  const c = S.clientes.find(x => x.id === cid); if (!c || deudaDe(cid) > 0.004) return false;
  cambiar(s => Object.assign({ clientes: s.clientes.map(x => x.id === cid ? Object.assign({}, x, { borrado: Date.now() }) : x) }, nota(s, 'Borró al cliente “' + c.n + '”')));
  return true;
}
// Cierre Z: numerado y correlativo, con lo vendido por forma de pago y los impuestos del día.
// Borrar los datos personales de un cliente: queda anónimo; sus compras siguen contando sin su nombre.
export function anonimizarCliente(cid) {
  const c = S.clientes.find(x => x.id === cid); if (!c || deudaDe(cid) > 0.004) return false;
  cambiar(s => Object.assign({ clientes: s.clientes.map(x => x.id === cid ? { id: x.id, n: 'Cliente borrado', tipo: x.tipo, tel: '', limite: 0, borrado: Date.now(), anonimo: true } : x) }, nota(s, 'Borró los datos personales de un cliente')));
  return true;
}
// ---------- caja: fondo, retiros, ingresos y turnos ----------
// Movimientos de efectivo que no son ventas: fondo inicial, retiros (depósito, pago, para el dueño), ingresos (sencillo)
// y ajustes (lo que faltó o sobró al cerrar un turno, para que el cierre del día no lo cuente otra vez).
const SIGNO_MOV = { fondo: 1, ingreso: 1, ajuste: 1, retiro: -1 };
const NO_CAJA = ['Fiado', 'Saldo a favor', 'Anticipo', 'Cuotas'];
export function movCaja(tipo, pagos, motivo) {
  const v = pagos.reduce((a, p) => a + p.v, 0); if (!(v > 0) && tipo !== 'ajuste') return;
  const mv = { id: id(), t: Date.now(), por: S.ajustes.perfil || '', tipo, pagos, motivo: motivo || '' };
  const nombre = { fondo: 'Abrió la caja con ', retiro: 'Retiró ', ingreso: 'Agregó ' }[tipo];
  cambiar(s => Object.assign({ movCaja: s.movCaja.concat([mv]) }, nombre ? nota(s, nombre + pagos.map(p => p.m + ' ' + Math.round(p.v * 100) / 100).join(' + ') + (motivo ? ' (' + motivo + ')' : '')) : {}));
}
export const movsEntre = (desde, hasta) => S.movCaja.filter(x => x.t >= desde && x.t < hasta);
// Lo que debería haber en la caja por forma de pago, entre dos momentos, partiendo de “base”.
export function cajaEntre(desde, hasta, base) {
  const partes = {}, parte = m => partes[m] || (partes[m] = { base: 0, ventas: 0, fondo: 0, ingresos: 0, retiros: 0, gastos: 0, ajustes: 0 });
  Object.keys(base || {}).forEach(m => { parte(m).base += base[m]; });
  S.ventas.filter(v => v.t >= desde && v.t < hasta && !v.anulada).forEach(v => v.pagos.forEach(p => { if (!NO_CAJA.includes(p.m)) parte(p.m).ventas += p.v; }));
  S.abonos.filter(a => a.t >= desde && a.t < hasta).forEach(a => pagosDeAbono(a).forEach(p => { if (!NO_CAJA.includes(p.m)) parte(p.m).ventas += p.v; }));
  S.gastos.filter(g => g.pagado && g.t >= desde && g.t < hasta).forEach(g => (g.pagos && g.pagos.length ? g.pagos : [{ m: g.m, v: g.v }]).forEach(p => { if (p.m) parte(p.m).gastos += p.v; }));
  movsEntre(desde, hasta).forEach(x => x.pagos.forEach(p => { const k = x.tipo === 'fondo' ? 'fondo' : x.tipo === 'ingreso' ? 'ingresos' : x.tipo === 'retiro' ? 'retiros' : 'ajustes'; parte(p.m)[k] += p.v; }));
  const esperado = {}; Object.keys(partes).forEach(m => { const x = partes[m]; esperado[m] = x.base + x.ventas + x.fondo + x.ingresos + x.ajustes - x.retiros - x.gastos; });
  return { esperado, partes };
}
// Turno en curso: empieza al cerrar el turno anterior de hoy (con lo que se dejó en la caja) o al empezar el día.
export function turnoActual() {
  const hoy0 = inicioDia(Date.now()), t = S.turnos.filter(x => x.hasta >= hoy0).slice(-1)[0];
  return t ? { desde: t.hasta, base: t.deja, anterior: t } : { desde: hoy0, base: {}, anterior: null };
}
// Hora en que de verdad empezó un turno: el primer fondo, venta o movimiento desde “desde”.
export function inicioVisible(desde) {
  const ts = [].concat(S.movCaja.filter(x => x.t >= desde).map(x => x.t), S.ventas.filter(v => v.t >= desde).map(v => v.t), S.abonos.filter(a => a.t >= desde).map(a => a.t));
  return ts.length ? Math.min(...ts) : desde;
}
export const cajaAbierta = () => S.movCaja.some(x => x.tipo === 'fondo' && x.t >= inicioDia(Date.now()));
// Cerrar turno: queda el arqueo; lo que faltó o sobró se anota como ajuste y lo que se entrega sale como retiro.
export function cerrarTurno(contado, deja, esperado) {
  const ahora = Date.now(), n = S.turnos.filter(x => x.hasta >= inicioDia(ahora)).length + 1;
  const ms = Object.keys(Object.assign({}, contado, esperado));
  const dif = {}; ms.forEach(m => { dif[m] = Math.round(((contado[m] || 0) - (esperado[m] || 0)) * 100) / 100; });
  const ajuste = ms.filter(m => Math.abs(dif[m]) > 0.004).map(m => ({ m, v: dif[m] }));
  const entrega = ms.map(m => ({ m, v: Math.round(((contado[m] || 0) - (deja[m] || 0)) * 100) / 100 })).filter(p => p.v > 0.004);
  const tu = { id: id(), n, desde: inicioVisible(turnoActual().desde), hasta: ahora, por: S.ajustes.perfil || '', esperado, contado, deja, dif, entrega };
  const movs = [];
  if (ajuste.length) movs.push({ id: id(), t: ahora - 1, por: tu.por, tipo: 'ajuste', pagos: ajuste, motivo: 'Diferencia del turno ' + n });
  if (entrega.length) movs.push({ id: id(), t: ahora - 1, por: tu.por, tipo: 'retiro', pagos: entrega, motivo: 'Entregado al cerrar el turno ' + n });
  const totalDif = ajuste.reduce((a, p) => a + p.v, 0);
  cambiar(s => Object.assign({ turnos: s.turnos.concat([tu]), movCaja: s.movCaja.concat(movs) }, nota(s, 'Cerró el turno ' + n + (Math.abs(totalDif) > 0.004 ? (totalDif < 0 ? ' con faltante de ' : ' con sobrante de ') + Math.round(Math.abs(totalDif) * 100) / 100 : ' cuadrado'))));
  return tu;
}
export function cerrarDia(contado, resumen) {
  const n = (S.cierres.length ? S.cierres[S.cierres.length - 1].n || S.cierres.length : 0) + 1;
  const hoy = S.ventas.filter(v => v.t >= inicioDia(Date.now()));
  const z = { id: id(), n, t: Date.now(), dia: diaClave(Date.now()), contado, resumen, por: S.ajustes.perfil || '',
    desde: hoy.length ? hoy[0].n : 0, hasta: hoy.length ? hoy[hoy.length - 1].n : 0, anuladas: hoy.filter(v => v.anulada).length,
    impuestos: hoy.filter(v => !v.anulada).reduce((a, v) => a + (v.imp || 0), 0), igtf: hoy.filter(v => !v.anulada).reduce((a, v) => a + (v.igtf || 0), 0), prop: hoy.filter(v => !v.anulada).reduce((a, v) => a + (v.prop || 0), 0) };
  cambiar(s => ({ cierres: s.cierres.concat([z]) }));
  return z;
}
// ---------- perfiles y permisos ----------
export const perfilActual = () => (S.perfiles || []).find(p => p.id === S.ajustes.perfil && !p.inactivo) || null;
export function entrar(pid) { cambiar(s => ({ ajustes: Object.assign({}, s.ajustes, { perfil: pid }) })); }
export function salir() { cambiar(s => ({ ajustes: Object.assign({}, s.ajustes, { perfil: '' }) })); }
// ---------- PIN ----------
// El PIN se guarda cifrado (SHA-256 repetido, con el perfil como sal): ni en el aparato ni en la nube quedan los 4 números.
const PIN_V = 'h1$';
export const esPinCifrado = x => typeof x === 'string' && x.startsWith(PIN_V);
export function cifrarPin(pid, pin) { let h = String(pin); for (let i = 0; i < 1500; i++) h = sha256('orbe-pin|' + pid + '|' + h); return PIN_V + h; }
export const pinValido = (p, pin) => !!p && !!p.pin && (esPinCifrado(p.pin) ? cifrarPin(p.id, pin) === p.pin : p.pin === pin);
// “Olvidé mi PIN”: queda el aviso para el dueño (en Hoy) hasta que le pongan uno nuevo.
export function pedirPinNuevo(pid) {
  const p = S.perfiles.find(x => x.id === pid); if (!p) return;
  if ((S.solicitudes || []).some(x => x.tipo === 'pin' && x.pid === pid && x.estado === 'abierta')) return;
  cambiar(s => Object.assign({ solicitudes: (s.solicitudes || []).concat([{ id: 'so' + id(), t: Date.now(), tipo: 'pin', pid, estado: 'abierta' }]) }, nota(s, p.n + ' pidió un PIN nuevo')));
}
export function guardarPerfil(p) {
  p = Object.assign({}, p); if (!p.id) delete p.id;
  const nuevo = !(p.id && S.perfiles.some(x => x.id === p.id));
  if (nuevo) p.id = p.id || 'u' + id();
  if (p.pin && !esPinCifrado(p.pin)) p.pin = cifrarPin(p.id, p.pin);
  // Lo delicado del equipo queda en el registro: perfiles nuevos, cambios de rol y activar o desactivar.
  const p0 = nuevo ? null : S.perfiles.find(x => x.id === p.id), rolN = rid => ((S.roles || []).find(r => r.id === rid) || {}).n || rid;
  const notas = [];
  if (nuevo) notas.push('Creó el perfil de ' + (p.n || '') + (p.rol ? ' (' + rolN(p.rol) + ')' : ''));
  else {
    if (p.rol && p0.rol !== p.rol) notas.push('Cambió el rol de ' + p0.n + ': ' + rolN(p0.rol) + ' → ' + rolN(p.rol));
    if (p.inactivo != null && !!p.inactivo !== !!p0.inactivo) notas.push((p.inactivo ? 'Desactivó' : 'Reactivó') + ' el perfil de ' + p0.n);
  }
  cambiar(s => Object.assign({ perfiles: !nuevo ? s.perfiles.map(x => x.id === p.id ? Object.assign({}, x, p) : x) : s.perfiles.concat([Object.assign({ pin: '', sucs: [], creado: Date.now() }, p)]) }, notas.length ? nota(s, notas.join(' · ')) : {}));
  return p.id;
}
// Cambiar o quitar el PIN de un perfil (en el registro se anota quién lo cambió, nunca el PIN).
export function cambiarPin(pid, pin) {
  const p0 = S.perfiles.find(p => p.id === pid); if (!p0) return;
  const guardado = pin ? cifrarPin(pid, pin) : '';
  // Con el PIN nuevo, el aviso de “olvidé mi PIN” queda atendido.
  cambiar(s => Object.assign({ perfiles: s.perfiles.map(p => p.id === pid ? Object.assign({}, p, { pin: guardado }) : p), solicitudes: (s.solicitudes || []).map(x => x.tipo === 'pin' && x.pid === pid && x.estado === 'abierta' ? Object.assign({}, x, { estado: 'hecha', hecha: Date.now() }) : x) }, nota(s, (pin ? (p0.pin ? 'Cambió' : 'Puso') : 'Quitó') + ' el PIN de ' + p0.n)));
}
// Eliminar un perfil: ya no aparece ni puede entrar, pero sus ventas y su nombre se quedan en el historial.
export function borrarPerfil(pid) {
  const p0 = S.perfiles.find(p => p.id === pid); if (!p0 || p0.rol === 'dueno') return;
  cambiar(s => Object.assign({ perfiles: s.perfiles.map(p => p.id === pid ? Object.assign({}, p, { borrado: Date.now(), inactivo: true, pin: '' }) : p) }, nota(s, 'Eliminó el perfil de ' + p0.n)));
}
// Permisos y roles: cada cambio queda en el registro (quién, cuándo y desde qué aparato).
const nombrePermiso = k => ((PERMISOS.find(p => p.k === k) || {}).n || k).toLowerCase();
export function cambiarPermiso(rolId, k, v) {
  const r0 = S.roles.find(r => r.id === rolId); if (!r0 || r0.fijo || !!r0.p[k] === !!v) return;
  cambiar(s => Object.assign({ roles: s.roles.map(r => r.id === rolId ? Object.assign({}, r, { p: Object.assign({}, r.p, { [k]: v }) }) : r) }, nota(s, (v ? 'Le dio a “' : 'Le quitó a “') + r0.n + '” el permiso “' + nombrePermiso(k) + '”')));
}
export function nuevoRol(n) { const r = { id: 'r' + id(), n, p: { vender: true } }; cambiar(s => Object.assign({ roles: s.roles.concat([r]) }, nota(s, 'Creó el rol “' + n + '”'))); return r; }
// Borrar un rol: quienes lo tenían pasan al rol que se elija (nadie queda sin rol).
export const perfilesConRol = rolId => S.perfiles.filter(p => !p.borrado && p.rol === rolId);
export function borrarRol(rolId, pasarA) {
  const r0 = S.roles.find(r => r.id === rolId), dest = S.roles.find(r => r.id === pasarA);
  if (!r0 || r0.fijo || r0.id === 'dueno') return false;
  const quienes = perfilesConRol(rolId);
  if (quienes.length && (!dest || dest.id === rolId || dest.id === 'dueno')) return false;
  cambiar(s => Object.assign({ roles: s.roles.filter(r => r.id !== rolId), perfiles: s.perfiles.map(p => p.rol === rolId ? Object.assign({}, p, { rol: pasarA }) : p) },
    nota(s, 'Borró el rol “' + r0.n + '”' + (quienes.length ? ' y pasó a ' + quienes.map(p => p.n.split(' ')[0]).join(', ') + ' a “' + dest.n + '”' : ''))));
  return true;
}
export function cambiarAjustes(a) { cambiar(s => ({ ajustes: Object.assign({}, s.ajustes, a) })); }
export function cambiarNegocio(n, que) { cambiar(s => Object.assign({ negocio: Object.assign({}, s.negocio, n) }, que ? nota(s, que) : {})); }
// Agregar o renombrar locales. Al renombrar, las ventas y gastos pasan al nombre nuevo.
export function guardarSucursales(nombres, renombres) {
  const ren = renombres || {};
  cambiar(s => ({
    negocio: Object.assign({}, s.negocio, { sucursales: nombres }),
    ventas: Object.keys(ren).length ? s.ventas.map(v => ren[v.suc] ? Object.assign({}, v, { suc: ren[v.suc] }) : v) : s.ventas,
    gastos: Object.keys(ren).length ? s.gastos.map(g => ren[g.suc] ? Object.assign({}, g, { suc: ren[g.suc] }) : g) : s.gastos
  }));
}
// Tasa: automática (se lee de internet una vez al día) o escrita a mano. En Argentina se elige oficial, blue o MEP.
export function guardarTasa(t, redondo) {
  cambiar(s => {
    const out = { tasa: Object.assign({}, s.tasa, t, t.valor ? { fecha: diaClave(Date.now()) } : {}) };
    if (t.valor) {
      out.historialTasas = anotarHistorial(s, out.tasa.fuente || 'oficial', t.valor);
      // Precios atados al dólar: se recalculan con la tasa nueva.
      if (redondo && s.negocio && s.negocio.pais !== 'VE' && s.productos.some(p => p.usd > 0)) out.productos = s.productos.map(p => p.usd > 0 ? Object.assign({}, p, { p: redondo(p.usd * t.valor) }) : p);
    }
    return out;
  });
}
export function guardarTasaExtra(k, t) {
  cambiar(s => {
    const x = Object.assign({}, s.tasas[k], t, t.valor ? { fecha: diaClave(Date.now()) } : {});
    return Object.assign({ tasas: Object.assign({}, s.tasas, { [k]: x }) }, t.valor ? { historialTasas: anotarHistorial(s, k, t.valor) } : {});
  });
}
// Quitar ceros (redenominación): divide todos los montos guardados. Antes se aparta una copia.
export async function quitarCeros(n) {
  await apartar('antes-de-quitar-ceros');
  const f = Math.pow(10, n), q = v => typeof v === 'number' ? Math.round(v / f * 100) / 100 : v;
  const ve = S.negocio.pais === 'VE';
  const pagosQ = ps => (ps || []).map(p => Object.assign({}, p, { v: q(p.v) }));
  cambiar(s => {
    const tasaQ = x => x ? Object.assign({}, x, { valor: q(x.valor) }) : x;
    // Si la tasa nunca se leyó, se parte de la de referencia para no perderla.
    const out = { tasa: Object.assign({}, s.tasa, { valor: q(s.tasa.valor || tasaDe()) }), tasas: Object.keys(s.tasas).reduce((o, k) => (o[k] = tasaQ(s.tasas[k]), o), {}), historialTasas: s.historialTasas.map(h => Object.assign({}, h, { v: q(h.v) })),
      ventas: s.ventas.map(v => ve ? Object.assign({}, v, { tasa: q(v.tasa) }) : v), gastos: s.gastos.map(g => ve ? Object.assign({}, g, { tasa: q(g.tasa) }) : g) };
    // En Venezuela los precios están en dólares: solo cambia la tasa. En los demás países se dividen todos los montos.
    if (!ve) Object.assign(out, {
      productos: s.productos.map(p => Object.assign({}, p, { p: q(p.p), c: q(p.c) })),
      ventas: s.ventas.map(v => Object.assign({}, v, { h: undefined, total: q(v.total), imp: q(v.imp), igtf: q(v.igtf), recibido: q(v.recibido), items: v.items.map(it => Object.assign({}, it, { p: q(it.p), c: q(it.c) })), pagos: pagosQ(v.pagos) })),
      abonos: s.abonos.map(a => Object.assign({}, a, { v: q(a.v), pagos: a.pagos ? pagosQ(a.pagos) : a.pagos })),
      gastos: s.gastos.map(g => Object.assign({}, g, { v: q(g.v), pagos: g.pagos ? pagosQ(g.pagos) : g.pagos })),
      clientes: s.clientes.map(c => Object.assign({}, c, { limite: q(c.limite) }))
    });
    return Object.assign(out, nota(s, 'Le quitó ' + n + ' ceros a la moneda'));
  });
}
// Conciliación: marca como verificados los pagos cuya referencia aparece en el estado de cuenta del banco.
export function verificarPagos(claves) {
  if (!claves.length) return;
  cambiar(s => Object.assign({ ventas: s.ventas.map(v => v.pagos.some((p, k) => claves.includes(v.id + ':' + k)) ? Object.assign({}, v, { pagos: v.pagos.map((p, k) => claves.includes(v.id + ':' + k) ? Object.assign({}, p, { ok: Date.now() }) : p) }) : v) }, nota(s, 'Verificó ' + claves.length + ' pagos con el banco')));
}
// Confirmar un pago a mano (el dueño lo vio en el banco): guarda la referencia y lo marca como llegado. Mueve dinero: no lleva deshacer.
export function confirmarPago(clave, ref) {
  // Sin referencia también se puede (la hoja pregunta antes si está seguro); queda dicho en el registro.
  const r = String(ref || '').replace(/\s+/g, '').slice(0, 20);
  cambiar(s => Object.assign({ ventas: s.ventas.map(v => v.pagos.some((p, k) => v.id + ':' + k === clave) ? Object.assign({}, v, { pagos: v.pagos.map((p, k) => v.id + ':' + k === clave ? Object.assign({}, p, r ? { ref: r } : {}, { ok: Date.now(), aMano: 1 }) : p) }) : v) }, nota(s, r ? 'Confirmó un pago con la referencia ' + r : 'Confirmó un pago sin referencia')));
}
export async function empezarDeNuevo() {
  await apartar('antes-de-borrar');
  cambiar(() => Object.assign(vacio(), { ajustes: Object.assign({}, S.ajustes, { perfil: '' }) }));
}
// Borrar mi cuenta: también se borra todo lo de este aparato (datos y copias), sin dejar nada apartado.
export async function borrarTodoLocal() {
  try { if (db) await idb('readwrite', st => { st.clear(); }); } catch (e) { /* sin base local */ }
  try { Object.keys(localStorage).filter(k => k.startsWith(CLAVE) || k.startsWith('orbe-')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* sin almacenamiento */ }
  try { sessionStorage.clear(); } catch (e) { /* sin almacenamiento */ }
  cambiar(() => vacio());
}
// Deshacer un borrado: se guarda cómo estaba todo antes y, si se toca “Deshacer”, vuelven las colecciones que cambiaron.
// (El registro de cambios no se toca: queda anotado que se borró y que se deshizo.)
export function conDeshacer(fn, que) {
  const antes = S; const r = fn(); const despues = S;
  if (antes === despues) return null;
  const claves = Object.keys(despues).filter(k => k !== 'registro' && k !== 'ajustes' && despues[k] !== antes[k]);
  if (!claves.length) return null;
  const deshacer = () => cambiar(s => Object.assign(claves.reduce((o, k) => (o[k] = antes[k], o), {}), nota(s, 'Deshizo' + (que ? ': ' + que : ' el último borrado'))));
  deshacer.r = r;
  return deshacer;
}
export function exportar() { return JSON.stringify(S, null, 1); }

// ---------- cálculos (se recalculan solo cuando cambian los datos) ----------
const memo = new Map();
function m(clave, fn) { if (!memo.has(clave)) memo.set(clave, fn()); return memo.get(clave); }

const delSuc = suc => v => !suc || v.suc === suc;
// Las ventas anuladas no cuentan en ningún cálculo; las devoluciones sí (restan).
export const vigentes = () => m('vig', () => S.ventas.filter(v => !v.anulada));
export const listaProductos = () => m('prods', () => S.productos.filter(p => !p.borrado));
export const listaClientes = () => m('clis', () => S.clientes.filter(c => !c.borrado));
export function ventasEntre(desde, hasta, suc) { return m('ve' + desde + hasta + suc, () => vigentes().filter(v => v.t >= desde && v.t < hasta && delSuc(suc)(v))); }
const costo = v => v.items.reduce((a, it) => a + it.q * it.c, 0);
// El IVA cobrado no es ganancia (es del fisco). En una devolución, la parte del IVA de la venta original.
const impDe = v => { if (v.imp) return v.imp; if (!v.dev) return 0; const o = S.ventas.find(x => x.n === v.dev); return o && o.imp && o.total ? o.imp * v.total / o.total : 0; };

// Lo generado: las ventas y también los abonos de órdenes, apartados y cuotas, el día que se cobran.
// De la venta solo cuenta lo que se cobró ese día: lo pagado con “Anticipo” ya contó antes y lo de “Cuotas” cuenta con cada pago.
// Si se cancela o se libera y lo abonado queda como saldo a favor, ese día se resta (se contará cuando lo use en otra compra).
// La ganancia, el costo, lo vendido por producto y la venta promedio siguen siendo de la venta, el día que se entrega.
// Abono que cuenta como generado: de una orden, de un apartado o de una venta a cuotas. Devuelve dónde va (sucursal).
const POR_ABONOS = ['Anticipo', 'Cuotas'];
export function abonoGenera(a) {
  // Anticipo de una reserva de mesa: cuenta el día que se cobra (y su devolución resta ese día).
  if (a.res) { const r = (S.reservasMesa || []).find(x => x.id === a.res); return { suc: (r && r.suc) || S.negocio.sucursales[0] }; }
  if (a.ord || a.deOrden) { const o = S.ordenes.find(x => x.id === (a.ord || a.deOrden)); return { suc: (o && o.suc) || S.negocio.sucursales[0] }; }
  const pid = a.plan || a.dePlan, p = pid && (S.planes || []).find(x => x.id === pid); if (!p) return null;
  return { suc: p.suc || S.negocio.sucursales[0] };
}
export function resumen(desde, hasta, suc) {
  return m('re' + desde + hasta + suc, () => {
    const vs = ventasEntre(desde, hasta, suc);
    const porPago = {}, porHora = new Array(24).fill(0), porSuc = {}, porProd = {}, porPersona = {};
    let total = 0, vendido = 0, cost = 0, impuestos = 0, fiado = 0, totalAlt = 0, ganAlt = 0, repo = 0, totalEur = 0, ganEur = 0, abonosOrden = 0;
    // En Venezuela y Argentina: lo mismo en la otra moneda (Bs o US$) con la tasa del día de cada venta.
    const ve = S.negocio.pais === 'VE', alt = (x, de) => ve ? x * tasaBsDe(de) : x / tasaBsDe(de);
    // En euros, con la tasa del euro de su día (o, si no se guardó, la del dólar de ese día por la relación de hoy).
    const rel = tasaEuro() / tasaDe(), eur = (x, v) => { const te = v.tasaEur || (v.tasa || tasaDe()) * rel; return ve ? x * (v.tasa || tasaDe()) / te : x / te; };
    const costoHoy = {}; S.productos.forEach(p => { costoHoy[p.id] = costoReposicion(p); });
    const entra = (x, t, de, sucX, por) => {
      total += x; totalAlt += alt(x, de); totalEur += eur(x, de);
      porHora[new Date(t).getHours()] += x;
      porSuc[sucX] = (porSuc[sucX] || 0) + x;
      if (por != null) porPersona[por] = (porPersona[por] || 0) + x;
    };
    vs.forEach(v => {
      // “Anticipo” (entregas de órdenes y apartados) ya contó el día del abono; “Cuotas” cuenta el día de cada pago.
      const ant = v.pagos.reduce((a, p) => a + (POR_ABONOS.includes(p.m) ? p.v : 0), 0);
      const imp = impDe(v);
      vendido += v.total; cost += costo(v); impuestos += imp;
      ganAlt += alt(v.total - imp - costo(v), v); ganEur += eur(v.total - imp - costo(v), v);
      entra(v.total - ant, v.t, v, v.suc, v.por || '');
      v.items.forEach(it => { repo += it.q * (it.p - (costoHoy[it.pid] != null ? costoHoy[it.pid] : it.c)); }); repo -= imp;
      fiado += fiadoDe(v);
      v.pagos.forEach(p => { if (!POR_ABONOS.includes(p.m)) porPago[p.m] = (porPago[p.m] || 0) + p.v; });
      v.items.forEach(it => { const x = porProd[it.pid] || (porProd[it.pid] = { n: it.nb || it.n, q: 0, v: 0, g: 0 }); x.q += it.q; x.v += it.q * it.p; x.g += it.q * (it.p - it.c); });
    });
    // Abonos de órdenes, apartados y cuotas (las devoluciones van en negativo y restan).
    S.abonos.forEach(a => {
      if (a.t < desde || a.t >= hasta) return;
      const g = abonoGenera(a); if (!g || !delSuc(suc)(g)) return;
      entra(a.v, a.t, a, g.suc, a.por || ''); abonosOrden += a.v;
      pagosDeAbono(a).forEach(p => { porPago[p.m] = (porPago[p.m] || 0) + p.v; });
    });
    // Lo que pasó a saldo a favor al cancelar una orden o liberar un apartado: se resta ese día.
    const salen = (xs, cuando, campo) => xs.forEach(o => {
      const t = o[cuando]; if (!(t >= desde && t < hasta)) return;
      S.abonos.filter(a => a[campo] === o.id).forEach(a => { const g = abonoGenera(a); if (g && delSuc(suc)(g)) { entra(-a.v, t, a, g.suc); abonosOrden -= a.v; } });
    });
    salen((S.ordenes || []).filter(o => o.estado === 'cancelada'), 'cancelada', 'deOrden');
    salen((S.planes || []).filter(p => p.estado === 'liberado'), 'liberado', 'dePlan');
    const n = vs.filter(v => !v.dev).length;
    return { n, total, vendido, abonosOrden, ganancia: vendido - impuestos - cost, costo: cost, impuestos, fiado, porPago, porHora, porSuc, porProd, porPersona, ticket: n ? vendido / n : 0, totalAlt, ganAlt, totalEur, ganEur, ganReposicion: repo };
  });
}

export function serieDias(dias, suc) {
  return m('sd' + dias + suc + diaClave(Date.now()), () => {
    const hoy0 = inicioDia(Date.now()), out = [];
    for (let d = dias - 1; d >= 0; d--) {
      const a = hoy0 - d * DIA, r = resumen(a, a + DIA, suc);
      out.push({ t: a, total: r.total, ganancia: r.ganancia, porSuc: r.porSuc, n: r.n, totalAlt: r.totalAlt, totalEur: r.totalEur });
    }
    return out;
  });
}

export function deudaDe(cid) {
  return m('de' + cid, () => {
    // Fiado en dólares: se suma en dólares y se pasa a la moneda local con la tasa de hoy.
    // Lo fiado antes de activarlo sigue en pesos.
    if (S.negocio.pais !== 'VE') {
      let pesos = 0, usd = 0;
      vigentes().filter(v => v.cli === cid).forEach(v => v.pagos.forEach(p => { if (p.m === 'Fiado' || p.m === 'Saldo a favor') { if (p.fu != null) usd += p.fu; else pesos += p.v; } }));
      S.abonos.filter(a => a.cli === cid && !a.ord && !a.plan).forEach(x => { if (x.fu != null) usd -= x.fu; else pesos -= x.v; });
      return pesos + usd * tasaDe();
    }
    return vigentes().filter(v => v.cli === cid).reduce((a, v) => a + fiadoDe(v), 0) - S.abonos.filter(a => a.cli === cid && !a.ord && !a.plan).reduce((a, x) => a + x.v, 0);
  });
}
export function deudores() {
  return m('deudores', () => listaClientes().map(c => {
    const fiados = vigentes().filter(v => v.cli === c.id && !v.dev && fiadoDe(v) > 0);
    const deuda = deudaDe(c.id);
    const desde = fiados.length ? fiados[0].t : 0;
    const suyas = vigentes().filter(v => v.cli === c.id && !v.dev);
    const ultima = suyas.reduce((a, v) => Math.max(a, v.t), 0);
    return Object.assign({}, c, { deuda: Math.max(0, deuda), saldo: Math.max(0, -deuda), desde, ultima, compras: suyas.length });
  }).sort((a, b) => b.deuda - a.deuda));
}
export function porPagar() { return m('pp', () => S.gastos.filter(g => !g.pagado).sort((a, b) => a.vence - b.vence)); }
// Un gasto en la otra moneda, con la tasa de su día (la propia, si el negocio cobra con tasa propia).
export const gastoAlt = g => S.negocio.pais === 'VE' ? g.v * tasaBsDe(g) : g.v / tasaBsDe(g);
export const gastoEur = g => { const t = g.tasa || tasaDe(), te = t * tasaEuro() / tasaDe(); return S.negocio.pais === 'VE' ? g.v * t / te : g.v / te; };
export function gastosEntre(desde, hasta) { return m('ge' + desde + hasta, () => S.gastos.filter(g => g.pagado && g.t >= desde && g.t < hasta)); }
// Productos que se venden por debajo de lo que cuesta reponerlos (o casi sin ganancia).
// ---------- códigos de barras ----------
// Mismo código aunque uno venga como UPC (12 dígitos) y otro como EAN (13, con un 0 delante).
const limpioCod = c => { const x = String(c || '').replace(/\s+/g, ''); return /^\d+$/.test(x) ? x.replace(/^0+/, '') : x.toUpperCase(); };
export const mismoCodigo = (a, b) => !!limpioCod(a) && limpioCod(a) === limpioCod(b);
// Busca por código: el del producto, el de una variante o una etiqueta de balanza
// (EAN-13 que empieza con 2: código del producto y el peso en gramos).
export function porCodigo(cod) {
  const c = String(cod || '').replace(/\s+/g, ''); if (!c) return null;
  const prods = listaProductos();
  for (const p of prods) {
    if (mismoCodigo(p.cod, c)) return { p };
    const v = (p.vars || []).find(x => mismoCodigo(x.cod, c)); if (v) return { p, vid: v.id };
  }
  if (/^2\d{12}$/.test(c)) {
    const gramos = parseInt(c.slice(7, 12), 10), plus = [c.slice(1, 6), c.slice(1, 7), c.slice(0, 7), c.slice(2, 7)];
    const p = prods.find(x => x.u && plus.some(k => mismoCodigo(x.cod, k)));
    if (p && gramos > 0) return { p, q: p.u === 'g' ? gramos : gramos / 1000 };
  }
  return null;
}
// ---------- promociones ----------
// tipo 'nxm': lleva N y paga M · 'pct': % de descuento · 'desde': precio especial desde N unidades (mayoreo).
// Se aplican a productos elegidos o a un grupo entero, con fecha de fin opcional.
export function guardarPromo(pr) {
  const nueva = !pr.id;
  if (nueva) { pr = Object.assign({}, pr); delete pr.id; }
  const x = Object.assign({ id: 'pr' + id(), activa: true, pids: [], g: '', hasta: 0 }, pr);
  cambiar(s => Object.assign({ promos: nueva ? (s.promos || []).concat([x]) : (s.promos || []).map(y => y.id === x.id ? x : y) }, nota(s, (nueva ? 'Creó' : 'Cambió') + ' la promoción “' + x.n + '”')));
  return x.id;
}
export function borrarPromo(prid) { const x = (S.promos || []).find(y => y.id === prid); if (!x) return; cambiar(s => Object.assign({ promos: s.promos.filter(y => y.id !== prid) }, nota(s, 'Borró la promoción “' + x.n + '”'))); }
export const promosVigentes = (ahora = Date.now()) => (S.promos || []).filter(x => x.activa && (!x.hasta || x.hasta >= ahora));
export const promoAplica = (x, p) => (x.pids || []).includes(p.id) || (!!x.g && p.g === x.g);
// ---------- precios e inflación ----------
// Costo de reponer hoy: si el negocio dice que sus costos siguen al dólar (países con dos monedas y moneda local principal),
// el costo anotado se lleva a la tasa de hoy.
export function costoReposicion(p) {
  // Producto elaborado: su costo es lo que cuestan hoy las cosas que lleva (si sube la harina, sube su costo).
  if (Array.isArray(p.ll) && p.ll.length) return Math.round(p.ll.reduce((a, z) => { const x = S.productos.find(y => y.id === z.k.split('~')[0]); return a + (x ? (Array.isArray(x.ll) && x.ll.length ? x.c || 0 : costoReposicion(x)) * z.q : 0); }, 0) * 10000) / 10000;
  const n = S.negocio; if (!n || !p.c) return p.c || 0;
  const local = n.pais !== 'VE' && !!pais(n.pais).usd2;
  return local && n.costoDolar && p.cT > 0 ? p.c * tasaDe() / p.cT : p.c;
}
export const margenMeta = () => (S.negocio && S.negocio.margenMeta != null ? S.negocio.margenMeta : 30) / 100;
export const margenDe = p => p.p > 0 ? (p.p - costoReposicion(p)) / p.p : 0;
// Precio para ganar la meta sobre el costo de reponer (los atados al dólar se cuidan solos).
export const precioMeta = (p, meta = margenMeta()) => costoReposicion(p) / (1 - Math.min(0.95, meta));
export function bajoMeta() { return m('bmeta', () => listaProductos().filter(p => costoReposicion(p) > 0 && !(p.usd > 0) && margenDe(p) < margenMeta() - 0.005)); }
export function ajustarPrecios(cambios, que) {
  if (!cambios.length) return;
  const por = {}; cambios.forEach(x => { por[x.id] = x.p; });
  cambiar(s => Object.assign({ productos: s.productos.map(p => por[p.id] != null ? Object.assign({}, p, { p: por[p.id], pAntes: p.p }) : p) }, nota(s, que || 'Ajustó ' + cambios.length + ' precios a la meta de ganancia')));
}
export function bajoCosto() { return m('bc', () => listaProductos().filter(p => p.c > 0 && p.p < p.c * 1.05)); }
// Lo que lleva otras cosas (harina, huevos…) no tiene existencia propia: avisan sus cosas.
export function bajoMinimo() { return m('bm', () => listaProductos().filter(p => p.q != null && p.min > 0 && p.q < p.min && !(Array.isArray(p.ll) && p.ll.length))); }
export function cierreDeHoy() { const k = diaClave(Date.now()); return S.cierres.find(c => c.dia === k) || null; }
