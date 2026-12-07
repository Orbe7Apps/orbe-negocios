// Orbe Negocios · arranque. Decide si es teléfono o computadora, y arma la navegación.
import { html, render, useState, useEffect } from './lib/preact-htm.js';
import { Ctx } from './ctx.js';
import { iniciarTeclado } from './teclado.js';
import { iniciarDatos, useDatos, leer, cambiarNegocio, guardarTasa, guardarTasaExtra, tasaEuro, tasaDe, usaEuro, diaClave, bajoMinimo, deudores, porPagar, perfilActual, salir, guardarPerfil, ordenAtrasada, estadoCot } from './datos.js';
import { CorrerTutorial, Tutoriales } from './tutoriales.js';
import { ChipTasa } from './pantallas/tasas.js';
import { puede, rolDe } from './permisos.js';
import { pais, dinero, leerTasa, TASAS_EXTRA } from './paises.js';
import { enOtra as cobraEnOtra } from './pantallas/pagos.js';
import { tipoNegocio } from './rubros.js';
import { Icono, LogoOrbe, Avisos, iniciales, avisar, TONOS, Bandera, MarcaNegocio, useAtras } from './ui.js';
import { Inicio } from './pantallas/inicio.js';
import { Hoy } from './pantallas/hoy.js';
import { Ordenes } from './pantallas/ordenes.js';
import { Cotizaciones } from './pantallas/cotizaciones.js';
import { Cuotas } from './pantallas/cuotas.js';
import { Agenda, citasPendientesHoy } from './pantallas/agenda.js';
import { PanelAyuda, BotonAyuda, AYUDAS } from './ayuda.js';
import { GuiaPantallas } from './guias.js';
import { iniciarNube, useNube, quitarAvisoEnlace, haySesionGuardada, quitarConfirmado } from './nube.js';
import { ClaveNueva, EntrarDeNuevo, pedirCerrarSesion, AceptarTerminos, CuentaSuspendida, PreguntaAparato } from './pantallas/cuenta.js';
import { BotonOrbe, BotonNuevo } from './pantallas/menuorbe.js';
import { Vender } from './pantallas/vender.js';
import { Mesas, Cocina } from './pantallas/mesas.js';
import { Clientes } from './pantallas/clientes.js';
import { Inventario } from './pantallas/inventario.js';
import { Gastos } from './pantallas/gastos.js';
import { Reportes } from './pantallas/reportes.js';
import { Mas } from './pantallas/mas.js';
import { HojaActual } from './pantallas/hojas.js';
import { Equipo } from './pantallas/equipo.js';
import { Acceso } from './pantallas/acceso.js';

const esTelefono = () => {
  const q = new URLSearchParams(location.search).get('vista');
  if (q === 'telefono') return true;
  if (q === 'pc') return false;
  const movil = /Android.+Mobile|iPhone|iPod|Windows Phone/i.test(navigator.userAgent);
  return movil || window.innerWidth < 900;
};

const SECCIONES = {
  hoy: { n: 'Hoy', npc: 'Panel', i: 'inicio', C: Hoy },
  vender: { n: 'Vender', npc: 'Caja', i: 'carrito', C: Vender },
  mesas: { n: 'Mesas', i: 'mesa', C: Mesas },
  cocina: { n: 'Cocina', i: 'cocina', C: Cocina },
  agenda: { n: 'Agenda', i: 'calendario', C: Agenda },
  ordenes: { n: 'Órdenes', i: 'orden', C: Ordenes },
  cotizaciones: { n: 'Cotizaciones', i: 'doc', C: Cotizaciones },
  cuotas: { n: 'Cuotas', npc: 'Cuotas y apartados', i: 'calendario', C: Cuotas },
  clientes: { n: 'Clientes', i: 'personas', C: Clientes },
  inventario: { n: 'Inventario', i: 'caja', C: Inventario },
  gastos: { n: 'Gastos y por pagar', i: 'dinero', C: Gastos },
  reportes: { n: 'Reportes', i: 'grafico', C: Reportes },
  equipo: { n: 'Equipo', npc: 'Equipo y permisos', i: 'escudo', C: Equipo },
  tutoriales: { n: 'Tutoriales', i: 'gorro', C: Tutoriales },
  mas: { n: 'Más', npc: 'Ajustes', i: 'mas', ipc: 'ajustes', C: Mas }
};
// Secciones que necesitan un permiso para verse.
const PERMISO_SEC = { cuotas: 'fiado', vender: 'vender', gastos: 'gastos', reportes: 'ganancias', equipo: 'equipo', ordenes: 'ordenes', agenda: 'vender', cotizaciones: 'vender', mesas: 'mesas', cocina: 'mesas' };
// Secciones que dependen de una función que se puede apagar.
const MODULO_SEC = { mesas: 'mesas', cocina: 'mesas', cuotas: 'cuotas', ordenes: 'ordenes', agenda: 'agenda', cotizaciones: 'cotizaciones' };

function aplicarTema(tema) {
  const r = document.documentElement;
  if (tema === 'claro') r.setAttribute('data-theme', 'light');
  else if (tema === 'oscuro') r.setAttribute('data-theme', 'dark');
  else r.removeAttribute('data-theme');
  const oscuro = tema === 'oscuro' || (tema !== 'claro' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name=theme-color]').setAttribute('content', oscuro ? '#0b0a14' : '#f4f3fb');
}

function App() {
  const S = useDatos();
  const [tel, setTel] = useState(esTelefono());
  const [sec, setSec] = useState((location.hash || '#hoy').slice(1));
  const [hoja, setHoja] = useState(null);
  // Ayuda (“?”): va encima de todo, también de una hoja abierta.
  const [ayuda, setAyuda] = useState(null);
  const [suc, setSuc] = useState('');
  const [enLinea, setEnLinea] = useState(navigator.onLine);
  // Tutorial en curso (el recorrido de la primera entrada es el tutorial “recorrido”).
  const [tour, setTour] = useState(null);
  // Eligiendo “Lo que lleva” un producto: la pantalla de Pedido ocupa la pantalla hasta tocar “Listo” o volver.
  const [lleva, setLleva] = useState(null);

  useEffect(() => {
    const r = () => setTel(esTelefono());
    const h = () => { setSec((location.hash || '#hoy').slice(1)); setHoja(null); setLleva(null); };
    const on = () => { setEnLinea(true); avisar('Conectado otra vez'); }, off = () => { setEnLinea(false); avisar('Sin internet: todo se guarda aquí'); };
    window.addEventListener('resize', r); window.addEventListener('hashchange', h);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    const tut = e => { setHoja(null); setAyuda(null); setTour({ id: e.detail, n: Date.now() }); }, sinHoja = () => setHoja(null);
    window.addEventListener('orbe-tutorial', tut); window.addEventListener('orbe-cerrar-hoja', sinHoja);
    return () => { window.removeEventListener('resize', r); window.removeEventListener('hashchange', h); window.removeEventListener('online', on); window.removeEventListener('offline', off); window.removeEventListener('orbe-tutorial', tut); window.removeEventListener('orbe-cerrar-hoja', sinHoja); };
  }, []);
  // Atrás del teléfono con una hoja abierta: se cierra la hoja (con su animación).
  useAtras(!!hoja, () => window.dispatchEvent(new Event('orbe-atras')));
  // Una hoja nunca queda “abierta” sin verse (en iPhone, al salir de Cobrar la pantalla quedaba achicada, arriba
  // y sin el “+”): si no aparece o se quedó a medio cerrar, se suelta. Al cerrarla, la pantalla vuelve a donde estaba.
  useEffect(() => {
    if (!hoja) return;
    const sc = document.querySelector('.app-fondo'), y = sc ? sc.scrollTop : 0, pant = document.querySelector('.pantalla, .contenido');
    let sinVer = 0;
    const r = setInterval(() => {
      const h = document.querySelector('.hoja:not(.capa):not(.hoja-ayuda)');
      if (!h || h.classList.contains('sale')) { if (++sinVer >= 3) setHoja(null); } else sinVer = 0;
    }, 300);
    return () => {
      clearInterval(r);
      // Solo si saltó hasta arriba (iPhone); si algo la movió a propósito (p. ej. iluminar un producto), se respeta.
      if (!sc || y < 40 || !pant || !pant.isConnected || document.querySelector('.pantalla, .contenido') !== pant) return;
      const volver = () => { if (sc.scrollTop < 4) sc.scrollTop = y; };
      volver(); requestAnimationFrame(volver); setTimeout(volver, 120);
    };
  }, [hoja]);
  useEffect(() => { document.documentElement.classList.toggle('pc', !tel); document.documentElement.classList.toggle('tel', tel); }, [tel]);
  useEffect(() => { aplicarTema(S.ajustes.tema); }, [S.ajustes.tema]);
  const N = useNube();
  // Aviso al volver del enlace del correo (cuenta confirmada, enlace vencido…).
  useEffect(() => { if (N.avisoEnlace) { avisar(N.avisoEnlace); quitarAvisoEnlace(); } }, [N.avisoEnlace]);
  // Confirmó el correo con un negocio ya abierto en este aparato: solo se avisa (sin él, sale “¡Tu cuenta está confirmada!”).
  useEffect(() => { if (N.confirmado && leer().negocio) { quitarConfirmado(); avisar('Listo: tu cuenta quedó confirmada'); } }, [N.confirmado]);
  // Negocio recién creado (sin ejemplo): se ofrece guardarlo en la nube una vez.
  // También si ya hay sesión y el negocio no está en la nube (un negocio recién creado espera un minuto: se está subiendo solo).
  const ng = S.negocio || {};
  const pide = S.negocio && !ng.nubeId && !ng.demo && S.ajustes.perfil && (ng.pedirNube || (N.sesion && Date.now() - (ng.creado || 0) > 60000 && !((ng.nubeOmitida || 0) > Date.now() - 86400000)));
  useEffect(() => { if (!pide) return; const r = setTimeout(() => { setHoja({ t: 'cuenta', datos: { inicio: true }, n: Date.now() }); cambiarNegocio({ pedirNube: false }); }, 900); return () => clearTimeout(r); }, [pide]);
  // Computadora: “/” lleva al buscador de arriba (si no se está escribiendo en otro lado).
  useEffect(() => {
    const tecla = e => { const ck = (e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K'); if (!ck && (e.key !== '/' || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '') || document.querySelector('.hoja'))) return; const b = document.querySelector('.barra-sup input[type=search]'); if (b) { e.preventDefault(); b.focus(); } };
    window.addEventListener('keydown', tecla); return () => window.removeEventListener('keydown', tecla);
  }, []);
  // Tasa del día (Venezuela y Argentina): si es automática, una vez al día y cuando vuelve el internet.
  const pid = S.negocio && S.negocio.pais;
  useEffect(() => {
    if ((pid === 'VE' || pid === 'AR') && S.tasa.modo !== 'manual' && enLinea && S.tasa.fecha !== diaClave(Date.now())) leerTasa(pid, S.tasa.fuente).then(v => { if (v) guardarTasa({ valor: v }, dinero(pais(pid)).bonito); });
  }, [pid, S.tasa.modo, S.tasa.fuente, enLinea]);
  // Tasa del euro: una vez al día si el negocio la usa (acepta euros o cobra alguna forma de pago con ella) y no la escribió a mano.
  const te = S.tasas && S.tasas.euro, conEuro = usaEuro(S.negocio);
  useEffect(() => {
    if ((pid === 'VE' || pid === 'AR') && conEuro && enLinea && !(te && te.modo === 'manual') && !(te && te.fecha === diaClave(Date.now()))) leerTasa(pid, 'euro').then(v => { if (v) guardarTasaExtra('euro', { valor: v, modo: 'auto' }); });
  }, [pid, conEuro, enLinea, te && te.modo]);

  // Volver del enlace “Olvidé mi contraseña”: se pide la nueva antes que nada.
  if (N.recuperar) return html`<${ClaveNueva} /><${Avisos} />`;
  if (!S.negocio) return html`<${Inicio} tel=${tel} /><${Avisos} />`;
  // Sin cuenta no se entra: si este navegador no tiene sesión, se piden correo y contraseña (la demostración no).
  if (!S.negocio.demo && !/[?&]demo\b/.test(location.search) && (N.verificando || (!N.sesion && !haySesionGuardada()))) return html`<${EntrarDeNuevo} tel=${tel} /><${Avisos} />`;
  const yo = perfilActual();
  if (!yo) return html`<${Acceso} tel=${tel} /><${Avisos} />`;
  const pd = k => puede(S, yo, k);
  // El tipo de negocio con su rubro y sus funciones encendidas (Ajustes → Funciones).
  const T = tipoNegocio(S.negocio);
  const permitida = s => SECCIONES[s] && (!PERMISO_SEC[s] || pd(PERMISO_SEC[s])) && (!MODULO_SEC[s] || T.mod(MODULO_SEC[s]));

  const P = pais(S.negocio.pais), D = dinero(P, S.tasa.valor, usaEuro(S.negocio) ? tasaEuro() : 0, segundaTasa(S, P));
  // Varios locales: aparece el selector de sucursal y los gráficos por sucursal (sea negocio o empresa).
  const E = S.negocio.sucursales.length > 1;
  const valida = permitida(sec) ? sec : 'hoy';
  const ir = s => { setLleva(null); if (location.hash !== '#' + s) location.hash = s; else setSec(s); const p = document.querySelector('.principal') || document.querySelector('.app-fondo'); if (p) p.scrollTop = 0; };
  const abrir = (t, datos) => setHoja({ t, datos: datos || {}, n: Date.now() });
  // Solo para las pruebas automáticas (con “?prueba” en la dirección): abrir una hoja directamente.
  if (/[?&]prueba\b/.test(location.search)) window.__abrir = abrir;
  const marcarTour = v => guardarPerfil({ id: yo.id, tour: v });
  const ctx = { sec: valida === 'inventario' && !T.inv ? 'servicios' : valida, ayuda: k => setAyuda({ k, n: Date.now() }), tieneAyuda: k => !!AYUDAS[k], S, P, T, D, E, tel, ir, abrir, suc: E ? suc : '', setSuc, enLinea, elegirLleva: x => setLleva(x ? Object.assign({}, x, { _k: Date.now(), onListo: ll => { setLleva(null); x.onListo(ll); }, onVolver: () => { setLleva(null); x.onVolver(); } }) : null),
    // Elegir los productos de una orden o una cotización con la pantalla de Pedido (mismo lugar que “Lo que lleva”).
    // En la cotización “Siguiente” no la cierra: se cierra al guardar (elegirPara(null)) o con la flecha.
    elegirPara: x => setLleva(x ? Object.assign({}, x, { _k: Date.now(), onListo: r => { if (x.modo !== 'cot') setLleva(null); x.onListo(r); }, onVolver: () => { setLleva(null); x.onVolver && x.onVolver(); } }) : null), yo, rol: rolDe(S, yo), puede: pd, ver: permitida,
    };
  // Al terminar un tutorial se vuelve a la lista (el de “Agregar un producto” sigue con la guía de la hoja).
  const finTour = (completo, id, sigue) => {
    setTour(null);
    if (id === 'recorrido' && !yo.tour) marcarTour(completo ? Date.now() : 'omitido');
    if (!completo) avisar('Lo encuentras en ' + (tel ? 'Más → ' : '') + 'Tutoriales');
    else if (!sigue) ir('tutoriales');
  };
  const Tour = tour ? html`<${CorrerTutorial} key=${tour.n} id=${tour.id} onFin=${finTour} />` : null;
  const nombreSec = s => s === 'vender' ? (tel || T.vender === 'Cobrar' ? T.vender : 'Caja') : s === 'inventario' && !T.inv ? 'Servicios' : tel ? SECCIONES[s].n : (SECCIONES[s].npc || SECCIONES[s].n);
  const Pantalla = SECCIONES[valida].C;
  const cuenta = { clientes: deudores().filter(c => c.deuda > 0).length, inventario: bajoMinimo().length, gastos: porPagar().length, ordenes: S.ordenes.filter(o => ordenAtrasada(o)).length, agenda: T.mod('agenda') ? citasPendientesHoy(S) : 0, mesas: (S.cuentas || []).filter(c => c.pide).length, cocina: (S.comandas || []).filter(c => !c.listo).length };

  // Negocio suspendido por Orbe: no se usa hasta que se reactive (nada se borra).
  if (S.negocio.nubeId && N.plan && N.plan.suspendido_en) return html`<${Ctx.Provider} value=${ctx}><${CuentaSuspendida} /><${Avisos} /></${Ctx.Provider}>`;
  if (tel) {
    // Barra de abajo: cuatro secciones y, en el centro, el botón Orbe con lo demás (crear y otras secciones).
    // Negocios con citas (barbería, salón…): la agenda ocupa el lugar de inventario; inventario queda en el botón Orbe.
    const cuarta = permitida('agenda') && (['citas', 'indep'].includes(T.id) || !T.inv) ? 'agenda' : 'inventario';
    // Restaurante con mesas: “Mesas” toma el lugar de Pedido (Pedido sigue en el botón +).
    const tabs = ['hoy', permitida('mesas') ? 'mesas' : 'vender', cuarta, 'mas'].filter(permitida);
    const mitad = Math.ceil(tabs.length / 2);
    const Tab = t => html`<button type="button" key=${t} data-nav=${t} class=${'toca' + (t === valida ? ' on' : '')} aria-current=${t === valida ? 'page' : 'false'} onClick=${() => ir(t)}>
            <${Icono} n=${t === 'inventario' && !T.inv ? 'lista' : SECCIONES[t].i} t=${22} /><span>${nombreSec(t)}</span></button>`;
    return html`<${Ctx.Provider} value=${ctx}>
      <div class=${'tel-raiz' + (hoja ? ' con-hoja' : '')}>
        <div class="app-fondo">
          ${lleva ? html`<main class="pantalla" key=${'ll' + lleva._k} data-sec="vender">${lleva.modo ? html`<${Vender} para=${lleva} />` : html`<${Vender} lleva=${lleva} />`}</main>` : html`<main class="pantalla" key=${valida} data-sec=${valida}><${Pantalla} /></main>`}
        </div>
        <nav class="nav-tel" aria-label="Secciones" style=${{ gridTemplateColumns: 'repeat(' + (tabs.length + 1) + ', minmax(0, 1fr))' }}>
          ${tabs.slice(0, mitad).map(Tab)}<span class="nav-hueco" aria-hidden="true"></span>${tabs.slice(mitad).map(Tab)}
        </nav>
        <${BotonOrbe} seccion=${valida} tabs=${tabs} />
      </div>
      ${hoja && html`<${HojaActual} key=${hoja.n} hoja=${hoja} cerrar=${() => setHoja(null)} />`}
      <${GuiaPantallas} />
      ${ayuda && html`<${PanelAyuda} key=${ayuda.n} k=${ayuda.k} cerrar=${() => setAyuda(null)} />`}
      ${Tour}
      <${AceptarTerminos} />
      <${PreguntaAparato} />
      <${Avisos} />
    </${Ctx.Provider}>`;
  }

  const grupos = [['Día a día', ['hoy', 'mesas', 'vender', 'cocina', 'agenda', 'ordenes', 'cotizaciones', 'cuotas', 'clientes']], ['Operación', ['inventario', 'gastos']], ['Gestión', ['reportes', 'equipo', 'tutoriales']]].map(g => [g[0], g[1].filter(permitida)]).filter(g => g[1].length);
  const colores = { mesas: 'var(--amber)', cocina: 'var(--c1)', agenda: 'var(--c2)', clientes: 'var(--c3)', inventario: 'var(--c3)', gastos: 'var(--c5)', ordenes: 'var(--c5)', cotizaciones: 'var(--c4)' };
  return html`<${Ctx.Provider} value=${ctx}>
    <div class="marco-pc">
      <aside class="lateral" aria-label="Menú">
        <div class="fila" style="gap:10px;padding:0 6px"><${LogoOrbe} t=${30} /><b style="font-size:16px;letter-spacing:-0.02em">Orbe Negocios</b></div>
        <button type="button" class="tarjeta fila cab-negocio toca" style="padding:12px;gap:10px" title=${pd('ajustes') ? 'Editar los datos y el logo' : ''} onClick=${() => pd('ajustes') ? abrir('negocio') : avisar('Solo quien puede cambiar los ajustes edita los datos del negocio')}>
          <${MarcaNegocio} n=${S.negocio} />
          <span class="crece" style="display:flex;flex-direction:column;gap:1px;min-width:0"><b class="corta" style="font-size:14px">${S.negocio.nombre}</b><span class="sub corta">${(S.negocio.escala === 'empresa' ? 'Empresa' : T.n) + (E ? ' · ' + S.negocio.sucursales.length + ' locales' : '')}</span></span>
        </button>
        <nav style="display:flex;flex-direction:column;gap:10px">
          ${grupos.map(g => html`<div class="grupo"><small>${g[0]}</small>
            ${g[1].map(s => html`<button type="button" data-nav=${s} class=${'nav-btn toca' + (s === valida ? ' on' : '')} aria-current=${s === valida ? 'page' : 'false'} onClick=${() => ir(s)}>
              <${Icono} n=${s === 'inventario' && !T.inv ? 'lista' : (SECCIONES[s].ipc || SECCIONES[s].i)} t=${18} />${nombreSec(s)}
              ${cuenta[s] ? html`<span class="cuenta" style=${{ background: colores[s] }}>${cuenta[s]}</span>` : null}
            </button>`)}</div>`)}
        </nav>
        <div style="margin-top:auto;display:flex;flex-direction:column;gap:8px">
          ${permitida('mas') && html`<button type="button" data-nav="mas" class=${'nav-btn toca' + (valida === 'mas' ? ' on' : '')} aria-current=${valida === 'mas' ? 'page' : 'false'} onClick=${() => ir('mas')}><${Icono} n="ajustes" t=${18} />Ajustes</button>`}
          <div class="tarjeta fila" data-tour="usuario" style="padding:10px 12px;gap:10px">
            <span class=${'logo redondo ' + TONOS[S.perfiles.indexOf(yo) % 5]} style="width:34px;height:34px;font-size:12px">${iniciales(yo.n)}</span>
            <span class="crece" style="display:flex;flex-direction:column"><b class="corta" style="font-size:13px">${yo.n}</b><span class="sub corta" style="font-size:12px">${(rolDe(S, yo) || {}).n || ''}</span></span>
            <button type="button" class="icono-btn chico toca" aria-label="Cambiar de perfil" title="Cambiar de perfil" onClick=${() => salir()}><${Icono} n="personas" t=${16} /></button>
            ${N.sesion && html`<button type="button" class="icono-btn chico toca" aria-label="Cerrar sesión" title="Cerrar sesión" onClick=${() => pedirCerrarSesion(abrir)}><${Icono} n="salir" t=${16} /></button>`}
          </div>
          <span class="pildora toca" role="button" title="Cuenta y nube" onClick=${() => ir('mas')} style=${{ cursor: 'pointer', background: enLinea ? 'var(--in-soft)' : 'var(--amber-soft)', color: enLinea ? 'var(--in-text)' : 'var(--amber-text)', padding: '9px 12px', borderRadius: '12px', justifyContent: 'flex-start' }}><span class="punto"></span>${!enLinea ? 'Sin internet · se guarda aquí' : N.sesion && S.negocio.nubeId ? (N.estado === 'al día' ? 'En la nube · todo guardado' : N.estado === 'error' ? 'No se pudo guardar en la nube' : N.pendientes ? 'Subiendo ' + N.pendientes + ' cambios…' : 'En la nube') : 'Solo en este aparato'}</span>
        </div>
      </aside>
      <div class="principal">
        <div class="barra-sup">
          <div class="crece"><h1 class="fila" style="gap:10px">${lleva ? lleva.titulo || 'Lo que lleva' : valida === 'hoy' ? saludo() : nombreSec(valida)}</h1><span class="sub">${lleva ? (lleva.modo === 'cot' ? 'Toca lo que quiere el cliente' : lleva.modo ? 'Toca lo que lleva la orden' : lleva.n || 'Producto nuevo') : subtitulo(valida, ctx)}</span></div>
          <${ChipTasa} />
          <label class="buscador"><${Icono} n="buscar" t=${16} c="var(--muted)" /><input type="search" aria-label="Buscar" placeholder="Buscar producto, cliente u orden" onKeyDown=${e => { if (e.key === 'Enter' && e.target.value.trim()) { abrir('buscar', { q: e.target.value.trim() }); } }} /><span class="tecla">Ctrl K</span></label>
          ${E && (valida === 'hoy' || valida === 'vender' || valida === 'reportes') && html`<div class="segmento" role="group" aria-label="Sucursal">${[''].concat(S.negocio.sucursales).map(x => html`<button type="button" class=${suc === x ? 'on' : ''} aria-pressed=${suc === x ? 'true' : 'false'} onClick=${() => setSuc(x)}>${x || 'Todas'}</button>`)}</div>`}
          <span class="ayuda-sup"><${BotonAyuda} /></span>
          <${BotonNuevo} />
        </div>
        ${lleva ? html`<div class="contenido" key=${'ll' + lleva._k} data-sec="vender">${lleva.modo ? html`<${Vender} para=${lleva} />` : html`<${Vender} lleva=${lleva} />`}</div>` : html`<div class="contenido" key=${valida} data-sec=${valida}><${Pantalla} /></div>`}
      </div>
    </div>
    ${hoja && html`<${HojaActual} key=${hoja.n} hoja=${hoja} cerrar=${() => setHoja(null)} />`}
    <${GuiaPantallas} />
      ${ayuda && html`<${PanelAyuda} key=${ayuda.n} k=${ayuda.k} cerrar=${() => setAyuda(null)} />`}
    ${Tour}
    <${AceptarTerminos} />
      <${PreguntaAparato} />
    <${Avisos} />
  </${Ctx.Provider}>`;
}

function saludo() { const h = new Date().getHours(); return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'; }
function subtitulo(s, { S, E, suc, T }) {
  const f = new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
  const donde = E ? (suc ? 'Sucursal ' + suc : 'Todas las sucursales') : S.negocio.nombre;
  return {
    hoy: f.charAt(0).toUpperCase() + f.slice(1) + ' · ' + donde,
    vender: 'Escanea o toca los productos · F12 para cobrar',
    mesas: (l => l.length ? l.length + (l.length === 1 ? ' mesa o pedido abierto' : ' mesas o pedidos abiertos') : 'Todas las mesas libres')(S.cuentas || []),
    cocina: (n => n ? n + ' por hacer' : 'Nada por hacer')((S.comandas || []).filter(c => !c.listo).length),
    ordenes: 'Arrastra entre columnas para cambiar el estado',
    cotizaciones: (n => n ? n + (n === 1 ? ' espera respuesta' : ' esperan respuesta') : 'Listas con precios para tus clientes')((S.cotizaciones || []).filter(c => estadoCot(c) === 'pendiente').length),
    clientes: s === 'clientes' ? (l => l.length + (l.length === 1 ? ' cliente' : ' clientes') + (T.mod('fiado') ? ' · ' + l.filter(c => c.deuda > 0).length + ' te deben' : ''))(deudores()) : '',
    inventario: T.inv ? 'Lo que tienes y lo que falta' : 'Precios y duración',
    gastos: (m => m.charAt(0).toUpperCase() + m.slice(1))(new Date().toLocaleDateString('es', { month: 'long' })),
    reportes: donde,
    equipo: 'Perfiles de tu equipo y lo que cada uno puede hacer',
    tutoriales: 'Aprende tocando: cada tutorial se hace en tus pantallas',
    mas: S.negocio.nombre
  }[s];
}

// Versión nueva ya bajada en una visita anterior: se activa ahora, mientras se ve la pantalla de carga, y se recarga
// antes de dibujar nada. Así la app se ve cargar una sola vez (antes se recargaba sola ya mostrando los perfiles).
let pidioActivar = false;
const versionLista = () => {
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:' || !navigator.serviceWorker.controller) return Promise.resolve();
  return navigator.serviceWorker.getRegistration().then(reg => {
    if (!reg || !reg.waiting) return;
    pidioActivar = true; reg.waiting.postMessage('activar');
    // Se espera la recarga; si el cambio no llega pronto, se abre igual con la versión que hay.
    return new Promise(listo => setTimeout(() => { pidioActivar = false; listo(); }, 4000));
  }).catch(() => {});
};
// Bloqueo por ausencia: se anota cuándo se dejó de ver la app (otra app, otra pestaña, pantalla apagada o cerrada).
// Al volver (o al abrirla otra vez) con más de 10 minutos fuera, se vuelve a elegir perfil y poner el PIN.
const AUSENCIA = 10 * 60 * 1000, CLAVE_USO = 'orbe-ultimo-uso';
const anotarUso = () => { try { localStorage.setItem(CLAVE_USO, String(Date.now())); } catch (e) {} };
const pasoMucho = () => { let t = 0; try { t = Number(localStorage.getItem(CLAVE_USO)) || 0; } catch (e) {} return !t || Date.now() - t > AUSENCIA; };
function vigilarAusencia() {
  anotarUso();
  // Mientras se ve, se anota cada medio minuto (por si el teléfono cierra la app sin avisar).
  setInterval(() => { if (document.visibilityState === 'visible') anotarUso(); }, 30000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { anotarUso(); return; }
    const S = leer();
    const mucho = pasoMucho();
    if (S.negocio && S.ajustes.perfil && !S.negocio.demo && !/[?&]demo\b/.test(location.search) && mucho) salir();
    anotarUso();
    // El teléfono casi nunca cierra la app del todo: si estuvo más de 10 minutos fuera y hay versión nueva
    // esperando, se estrena ahora (igual vuelve al inicio o a los perfiles, no corta nada a medias).
    if (mucho) versionLista();
  });
  addEventListener('pagehide', anotarUso);
}
// Primero se leen los datos guardados; después se dibuja y se va la pantalla de carga.
Promise.all([iniciarDatos(), versionLista()]).then(() => {
  // El PIN se pide de nuevo solo si la app estuvo cerrada o fuera de la vista más de 10 minutos (la demostración no).
  const S0 = leer();
  if (S0.negocio && S0.ajustes.perfil && !S0.negocio.demo && !/[?&]demo\b/.test(location.search) && pasoMucho()) salir();
  vigilarAusencia();
  render(html`<${App} />`, document.getElementById('app'));
  iniciarNube();
  requestAnimationFrame(() => { if (window.__listo) window.__listo(); });
});
// Teclado del teléfono: hojas justo encima, barras flotantes escondidas y el campo siempre a la vista (js/teclado.js).
iniciarTeclado();
// iPhone no respeta “user-scalable=no”: se frena el zoom con dos dedos para que la app se quede de un solo tamaño.
['gesturestart', 'gesturechange'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
// Que el navegador no borre los datos por falta de espacio (sobre todo Safari en iPhone).
if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(ya => ya || navigator.storage.persist()).catch(() => {});
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // La versión nueva se baja en silencio y se estrena la próxima vez que se abra la app (ver versionLista arriba).
  // Solo se recarga cuando la app misma pidió el cambio, todavía en la pantalla de carga.
  let recargada = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (pidioActivar && !recargada) { recargada = true; try { sessionStorage.setItem('orbe-sigue', '1'); } catch (e) {} location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(reg => { reg.update().catch(() => {}); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); }); }).catch(() => {});
}

// Segunda tasa: la que usan las formas en Bs (Pago Móvil, Punto, Efectivo Bs) cuando no es la BCV. Si usan varias, la más usada.
// Con ella salen todos los precios en Bs de la app; la BCV queda solo como dato.
function segundaTasa(S, P) {
  const tp = S.negocio.tasaPago || {}, cuenta = {};
  S.negocio.pays.filter(m => cobraEnOtra(P, m) && tp[m]).forEach(m => { cuenta[tp[m]] = (cuenta[tp[m]] || 0) + 1; });
  const k = Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a])[0]; if (!k) return null;
  const v = tasaDe(k), x = (TASAS_EXTRA[P.id] || []).find(t => t.k === k);
  return { k, v, n: k === 'euro' ? 'BCV €' : 'tasa ' + (k === 'usdt' ? 'USDT' : x ? x.n.toLowerCase() : k) };
}
