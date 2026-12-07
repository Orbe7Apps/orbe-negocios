// Sin internet: (1) todo módulo que carga la app al abrir está en la copia del service worker (sw.js ARCHIVOS);
// (2) con el service worker de verdad (https local): se abre una vez con internet, se corta la conexión y se vuelve a abrir.
// Uso: node pruebas/sin-internet.js [https://localhost:8443/]
//   Para (2) hace falta servir la carpeta por https (certificado propio). Sin URL solo hace (1).
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const problemas = [], mal = x => { problemas.push(x); console.log('  ✗ ' + x); }, bien = x => console.log('  ✓ ' + x);
const sw = fs.readFileSync(path.join(raiz, 'sw.js'), 'utf8');
const lista = eval('[' + sw.match(/ARCHIVOS\s*=\s*\[([\s\S]*?)\]/)[1] + ']').map(f => f.replace(/^\.\//, ''));
const vistos = new Set(), cola = ['js/app.js', 'js/splash.js', 'js/enlace.js', 'js/seguro.js'];
while (cola.length) {
  const f = cola.pop(); if (vistos.has(f)) continue; vistos.add(f);
  const t = fs.readFileSync(path.join(raiz, f), 'utf8');
  for (const m of t.matchAll(/(?:import|export)[^'"]*?from\s*['"](\.[^'"]+)['"]|import\(\s*['"](\.[^'"]+)['"]\s*\)/g)) cola.push(path.normalize(path.join(path.dirname(f), m[1] || m[2])));
}
const fuera = [...vistos].filter(f => !lista.includes(f));
if (fuera.length) mal('módulos que no quedan guardados para usar sin internet: ' + fuera.join(', ')); else bien('los ' + vistos.size + ' módulos de la app están en la copia sin internet');
const noExisten = lista.filter(f => f && !fs.existsSync(path.join(raiz, f)));
if (noExisten.length) mal('la copia pide archivos que no existen: ' + noExisten.join(', ')); else bien('todo lo de la copia existe');

const url = process.argv[2];
(async () => {
  if (url) {
    const { chromium } = require('playwright');
    const b = await chromium.launch({ args: ['--ignore-certificate-errors'] });
    const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 400, height: 800 } }); const p = await ctx.newPage();
    p.on('pageerror', e => mal('ERROR ' + e.message));
    await p.goto(url + '?demo'); await p.waitForTimeout(2500);
    const listo = await p.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; }).catch(() => false);
    if (!listo) mal('el service worker no se instaló'); else bien('el service worker se instaló');
    await p.waitForTimeout(1500);
    // Primera vez sin internet (justo después de instalarla, como quien la instala y luego no tiene señal).
    await ctx.setOffline(true);
    await p.reload(); await p.waitForTimeout(4000);
    const txt = (await p.locator('body').innerText().catch(() => '')).trim();
    const abre = /Hoy|Vender|Cobrar|Perfil|¿Quién/.test(txt) && txt.length > 60;
    if (!abre) mal('sin internet la app no abre: “' + txt.slice(0, 120).replace(/\s+/g, ' ') + '”'); else bien('sin internet la app abre');
    if (abre) { await p.evaluate(() => { location.hash = 'vender'; }); await p.waitForTimeout(1200); const t2 = await p.locator('body').innerText(); if (!/Cobrar|Agregar|Busca/.test(t2)) mal('sin internet no abre Vender'); else bien('sin internet abre Vender'); }
    await b.close();
  }
  console.log(problemas.length ? problemas.length + ' problema(s)' : 'Sin problemas');
  process.exit(problemas.length ? 1 : 0);
})();
