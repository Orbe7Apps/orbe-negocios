// Teclado del teléfono. En iPhone y en Android (Chrome 108+) el teclado tapa la pantalla sin achicarla:
// se mide cuánto tapa (visualViewport) para que las hojas suban justo encima, la pantalla de fondo se acorte
// hasta el teclado y las barras flotantes (abajo, botón Orbe, carrito) se escondan mientras se escribe.
// Además, el campo que se está llenando siempre queda a la vista, al instante y sin saltos:
// ni debajo del teclado, ni debajo del botón de la hoja, ni debajo del buscador pegado arriba.
// Nunca enfoca nada por su cuenta: el teclado solo se abre cuando la persona toca un campo.
const raiz = document.documentElement;
const ESCRIBE = 'input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]):not([type=button]):not([type=submit]):not([type=color]), textarea, [contenteditable=""], [contenteditable=true]';
const escribe = el => !!(el && el.matches && el.matches(ESCRIBE) && !el.readOnly && !el.disabled);

export function iniciarTeclado() {
  const vv = window.visualViewport;
  if (!vv) return;
  // Alto de la pantalla sin teclado (para navegadores que sí la achican al salir el teclado).
  let ancho = innerWidth, base = innerHeight, abierto = false, tapaVista = 0, bajoDesde = 0, revisa = 0, espera = 0;
  const medir = () => {
    if (innerWidth !== ancho) { ancho = innerWidth; base = innerHeight; } // se giró el teléfono
    const foco = escribe(document.activeElement);
    if (!foco) base = Math.max(base, innerHeight);
    // iPhone corre toda la página hacia arriba para mostrar el campo: se devuelve a su lugar en el acto
    // (el campo se acomoda dentro de su propia lista, que es lo que no salta).
    if (vv.offsetTop > 0 && raiz.classList.contains('tel') && (document.scrollingElement || raiz).scrollHeight <= innerHeight + 2) window.scrollTo(0, 0);
    let tapa = Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop));
    // Al pasar de un campo de letras a uno de números el teclado se va y vuelve un instante:
    // mientras siga un campo enfocado, se mantiene la altura de antes para que la hoja no baje y suba.
    if (foco && abierto && tapa <= 80) {
      if (!bajoDesde) bajoDesde = Date.now();
      if (Date.now() - bajoDesde < 450) { tapa = tapaVista; clearTimeout(revisa); revisa = setTimeout(medir, 460); }
    } else bajoDesde = 0;
    const achica = base - innerHeight;
    const ahora = tapa > 80 || (achica > 120 && foco);
    const cambio = Math.abs(tapa - tapaVista) > 4;
    tapaVista = tapa > 80 ? tapa : 0;
    raiz.style.setProperty('--teclado', tapaVista + 'px');
    raiz.style.setProperty('--alto-visible', Math.round(Math.min(vv.height, innerHeight - tapaVista)) + 'px');
    raiz.style.setProperty('--arriba-visible', Math.round(vv.offsetTop) + 'px');
    const abre = ahora && !abierto;
    if (ahora !== abierto) { abierto = ahora; raiz.classList.toggle('con-teclado', ahora); }
    // Apenas el teclado sube (o cambia de alto), el campo queda a la vista: sin esperas ni recorridos lentos.
    if (abierto && foco && (abre || cambio)) { clearTimeout(espera); mostrarCampo(document.activeElement); }
  };
  vv.addEventListener('resize', medir); vv.addEventListener('scroll', medir); addEventListener('resize', medir);
  document.addEventListener('focusin', e => {
    if (!escribe(e.target)) return;
    medir();
    // Con el teclado ya abierto (se pasó a otro campo) se acomoda en el mismo cuadro; si no, al subir el teclado
    // (y por si el navegador no avisa, una última revisión).
    clearTimeout(espera);
    if (abierto) mostrarCampo(e.target); else espera = setTimeout(() => { medir(); if (abierto && escribe(document.activeElement)) mostrarCampo(document.activeElement); }, 600);
  });
  document.addEventListener('focusout', () => setTimeout(medir, 60));
  // iPhone: al tocar un campo, Safari corre la página entera para mostrarlo y luego la app la devuelve (se ve
  // como un brinco doble). Se enfoca el campo desde el mismo toque pero sin que Safari mueva nada; la app lo
  // acomoda sola. Sigue siendo la persona quien abre el teclado al tocar.
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    let inicio = null;
    document.addEventListener('touchstart', e => { const t = e.touches[0]; inicio = t ? { x: t.clientX, y: t.clientY, el: e.target } : null; }, { passive: true });
    document.addEventListener('touchend', e => {
      const el = e.target, t = e.changedTouches[0], ini = inicio; inicio = null;
      if (!ini || !t || ini.el !== el || !escribe(el) || document.activeElement === el || !raiz.classList.contains('tel')) return;
      if (Math.abs(t.clientX - ini.x) > 10 || Math.abs(t.clientY - ini.y) > 10) return; // fue un desplazamiento
      e.preventDefault();
      try { el.focus({ preventScroll: true }); } catch (x) { el.focus(); }
      if (el.setSelectionRange && /^(text|search|tel|url|password|)$/.test(el.type || '')) { try { const n = el.value.length; el.setSelectionRange(n, n); } catch (x) { /* sin cursor */ } }
    }, { passive: false });
  }
  medir();
}

// Las listas que se desplazan y contienen al campo, de la más cercana a la de afuera.
const listas = el => {
  const out = [];
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) out.push(p);
  }
  const doc = document.scrollingElement || raiz;
  if (doc.scrollHeight > doc.clientHeight + 1) out.push(doc);
  return out;
};

// Deja el campo a la vista: un poco de aire arriba (para ver su nombre) y abajo (para no rozar el teclado).
export function mostrarCampo(el) {
  const vv = window.visualViewport;
  if (!el || !el.getBoundingClientRect || !vv) return;
  const r = el.getBoundingClientRect();
  let arriba = r.top, abajo = r.bottom;
  // Si el campo es parte de una fila con su etiqueta, se intenta mostrar también la etiqueta.
  const etiqueta = el.closest('label');
  if (etiqueta) { const e = etiqueta.getBoundingClientRect(); if (e.bottom - e.top < vv.height * 0.45) { arriba = Math.min(arriba, e.top); abajo = Math.max(abajo, e.bottom); } }
  const AIRE_ARRIBA = 14, AIRE_ABAJO = 18;
  const verArriba = vv.offsetTop, verAbajo = vv.offsetTop + vv.height;
  let corrido = 0;
  for (const sc of listas(el)) {
    const doc = sc === document.scrollingElement || sc === raiz;
    const c = doc ? { top: 0, bottom: innerHeight } : sc.getBoundingClientRect();
    let tope = Math.max(c.top, verArriba), fondo = Math.min(c.bottom, verAbajo);
    // Lo que queda pegado arriba dentro de la pantalla (buscador y grupos de Vender o Inventario).
    const pegada = !doc && sc.querySelector(':scope .cabeza-pegada');
    if (pegada && !pegada.contains(el)) { const pc = getComputedStyle(pegada); if (pc.position === 'sticky') tope = Math.max(tope, c.top + (parseFloat(pc.top) || 0) + pegada.offsetHeight); }
    if (fondo - tope < 60) continue;
    const a = arriba - corrido, b = abajo - corrido;
    let d = 0;
    if (b + AIRE_ABAJO > fondo) d = b + AIRE_ABAJO - fondo;
    if (a - d - AIRE_ARRIBA < tope) d = a - AIRE_ARRIBA - tope; // si no cabe todo, manda lo de arriba
    const max = sc.scrollHeight - sc.clientHeight;
    const nuevo = Math.max(0, Math.min(max, sc.scrollTop + d));
    const real = nuevo - sc.scrollTop;
    if (Math.abs(real) < 2) continue;
    sc.scrollTop = nuevo; // directo: con el teclado abierto un recorrido suave se siente lento
    corrido += real;
  }
}
