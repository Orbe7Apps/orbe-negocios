# Diagnóstico técnico para la evolución de Orbe

Fecha: 5 dic 2026 · Rama principal `claude/nice-davinci-3ovhvv` (con el PR #103 ya incluido) · App en la versión **v182**.
Acompaña a `docs/PLAN_EVOLUCION_ORBE.md`. Revisa el código real para decir qué se puede **reutilizar**, qué hay que **adaptar** y qué hay que **desarrollar** en cada fase del plan.

Este documento no cambia código, datos, base de datos, precios ni planes. Cada afirmación sobre el código cita el archivo y la función. Lo que es una recomendación va marcado **[Recomendación]**.

---

## Índice

1. Resumen
2. Arquitectura actual
3. Módulos y cómo dependen entre sí
4. Modelo de datos que toca el plan
5. Fases 1 y 2: flujo de caja (“Tu dinero”)
6. Fases 3 y 4: “Lo que lleva”, mano de obra y costos
7. Fase 5: preparar por adelantado
8. Mesas: descontar al mandar a cocina
9. Fase 6: paquetes de servicios
10. Fases 7 a 9: avisos, saldo por cuenta y predicción
11. Conservación de datos y compatibilidad
12. Riesgos técnicos encontrados
13. Pruebas
14. Seguridad y permisos
15. Tabla final: reutilizar, adaptar, desarrollar
16. Primer paso recomendado
17. Preguntas técnicas abiertas

---

## 1. Resumen

- **Buena base:** casi todos los datos que necesita “Tu dinero” ya existen. Cuotas con calendario, órdenes con saldo y entrega, apartados con plazo, gastos con vencimiento, abonos por día, caja por turnos e historial de tasas. Falta juntarlos en un cálculo.
- **Personalizados ya resuelve la mitad de “Lo que lleva”:** piezas que bajan del inventario, extras con o sin inventario, costo congelado en la venta, piezas apartadas en encargos y devolución al anular. Falta la mano de obra, los servicios como componentes, la fórmula fija en cualquier producto y las unidades de uso (gramos contra sacos).
- **Datos:** la nube guarda cada registro como JSON en una tabla genérica (`registros`). Los campos nuevos y las colecciones nuevas **no necesitan migración SQL**. La firma de integridad de las ventas no incluye el costo ni los campos extra, así que se pueden agregar campos sin romper la cadena.
- **Tres puntos delicados:**
  1. El fiado hoy es un saldo por cliente, no una deuda por venta. La fecha de vencimiento necesita decidir dónde vive.
  2. La existencia se guarda como un número absoluto por producto y la nube aplica “el último que escribe gana” por registro. Con producción y varios aparatos a la vez, esto puede perder movimientos.
  3. Mesas hoy descuenta el inventario **al cobrar**. Pasar el descuento a la cocina exige evitar que baje dos veces.
- **Pruebas:** hay 17 pruebas de navegador (Playwright) y ninguna prueba de cálculo pura. Los cálculos nuevos de dinero deberían vivir en archivos sin pantalla para poder probarlos rápido.

---

## 2. Arquitectura actual

| Pieza | Cómo es hoy | Dónde |
|---|---|---|
| Interfaz | Preact + htm como módulos ES, **sin paso de compilación** ni `package.json` | `js/lib/preact-htm.js` |
| Estado | Un objeto `S` en memoria; se cambia solo con `cambiar(fn)`; memoria de cálculos `m()` que se borra en cada cambio | `js/datos.js` |
| Guardado local | IndexedDB, más una copia mínima en `localStorage` | `guardar()`, `idb()` en `js/datos.js` |
| Migración | `migrar(d)` completa al cargar lo que falta, sin borrar nada; `S.v = 2` | `js/datos.js` |
| Nube | Supabase: una fila por elemento en `registros (negocio_id, col, id, datos jsonb, borrado, actualizado, autor, dispositivo)`; cola sin conexión; mezcla por registro | `js/nube.js` (`COLS`, `mezclar`), `supabase/001_esquema.sql` |
| Integridad | Cadena de firmas en ventas, registro y cierres | `js/hash.js` (`firmaVenta`, `firmaRegistro`, `firmaCierre`) |
| Rutas y permisos | Rutas por hash; secciones, permisos y módulos | `js/app.js` (`SECCIONES`, `PERMISO_SEC`, `MODULO_SEC`), `js/permisos.js` |
| Funciones por negocio | 18 módulos que se encienden por negocio (`T.mod(k)`) | `MODULOS`, `modulosDe` en `js/rubros.js` |
| Hojas | Mapa `H` de hojas que suben desde abajo (en PC, ventanas) | `js/pantallas/hojas.js` (1.406 líneas) |
| Service worker | Copia completa por versión; la nueva se estrena al abrir | `sw.js` (`VERSION`, `ARCHIVOS`) |
| PDF | Motor común en blanco y negro | `js/papel.js`, `js/documentos.js`, `js/ordenpdf.js` |

**Bibliotecas incluidas en el repositorio** (`js/lib/`, cada una con su licencia): Preact + htm, Supabase JS, jsPDF con letra Inter, ZXing (escáner) y Tesseract con español (factura con foto). No hay dependencias que se bajen al compilar.

**Tamaño de los archivos centrales:** `js/datos.js` 1.312 líneas, `js/pantallas/hojas.js` 1.406, `css/orbe.css` 1.948, `js/nube.js` 627, `js/pantallas/cuenta.js` 603, `js/pantallas/mesas.js` 420. [Recomendación] Lo nuevo de flujo y costos debe ir en archivos propios para no seguir creciendo `datos.js` y `hojas.js`.

---

## 3. Módulos y cómo dependen entre sí

```
paises.js ─┐
permisos.js├─► datos.js ◄── hash.js
rubros.js ─┘      │  ▲
                  │  └── nube.js (sincroniza COLS, aplicarRemoto)
                  ▼
     ctx.js (useApp: S, D, T, abrir, puede) ──► pantallas/*.js ──► ui.js, graficos.js, elegir.js, guia.js
                                                     │
                                     documentos.js / papel.js (PDF), impresora.js
```

Lo que importa para el plan:

| Pantalla o archivo | Usa de `datos.js` | Lo toca el plan en |
|---|---|---|
| `pantallas/hoy.js` | `resumen`, `porPagar`, `deudores`, órdenes, planes; arma “Para hacer hoy” | Tarjeta “Tu dinero”, avisos |
| `pantallas/gastos.js` + hoja `gasto` | `anotarGasto`, `editarGasto`, `pagarGasto`, `porPagar` | Gastos que se repiten |
| `pantallas/cuotas.js` | `calendarioCuotas`, `cuentaPlan`, `abonarPlan` | Probable en el flujo |
| `pantallas/ordenes.js` | `totalOrden`, `anticipoDe`, `ordenAbierta`, `apartadas` | Probable en el flujo, encargos |
| `pantallas/clientes.js` + Cobrar | `deudaDe`, `deudores`, `fiadoDe`, `vender` | Fiado con fecha |
| `pantallas/personalizados.js` | `listaProductos`, `apartadas`, `guardarPlantilla` | “Lo que lleva”, mano de obra |
| `pantallas/inventario.js` + hoja `reponer` | `reponer`, `ajustarStock`, `bajoMinimo`, `costoReposicion` | “Preparé”, “Te alcanza para” |
| `pantallas/mesas.js` | `cuentas`, `comandas`, `aCocina`, Cobrar | Descuento al mandar a cocina |
| `pantallas/reportes.js`, `ventasdia.js` | `resumen`, `serieDias`, `ventasCSV` | Reportes nuevos |
| `js/meta.js` | `promedioDia` | Ventas estimadas |

---

## 4. Modelo de datos que toca el plan

Solo los campos que se ven en el código.

| Colección | Campos que importan | Notas |
|---|---|---|
| `productos` | `id, n, p` (precio), `c` (costo), `cT` (tasa del costo), `cAntes`, `q` (existencia; `null` = servicio), `min`, `dur` (minutos), `u` (unidad o fracción), `vars`, `g`, `imp`, `usd`, `per` (para armar), `pz` (es pieza), `ex` (es extra), `pl` (plantillas), `borrado` | `guardarProducto`, `crearNegocio` |
| `ventas` (líneas) | `pid, n, q, p, c, k`, `vid`, `u`, `fr`, `desc`, `libre`, y en personalizados `pz: [{pid, n, q}]`, `per`, `det` | El costo `c` se copia al vender: `p.c` en `carrito.js`, la suma de piezas y extras en `personalizados.js` |
| `ventas` | `n, t, total, pagos[{m, v}], cli, suc, fiado, por, tasa, tasaEur, igtf, orden, plan, devuelto, anulada, dev, h` | `vender`, `anularVenta`, `devolver` |
| `abonos` | `cli, v, m, pagos, t, tasa`, y `ord`, `plan`, `res`, `deOrden`, `dePlan` | `abonar`, `abonoGenera` |
| `gastos` | `id, n, cat, v, t, pagado, vence, m, suc, por, tasa, otra` | `anotarGasto`, `porPagar` |
| `planes` | `tipo` (cuotas o apartado), `total, cuotas[{f, v}], vence, estado, inicialVenta, antes, suc` | `calendarioCuotas`, `cuentaPlan` |
| `ordenes` | `tipo, n, items, estado, entrega, suc, hist, venta` | Saldo = `totalOrden − anticipoDe` |
| `cuentas`, `comandas` (Mesas) | Cuenta con `cart.q`, `env` (lo ya mandado), `envN`; comanda con `it`, `dest`, `listo`; las comandas se borran a los 2 días | `mesas.js` |
| `movCaja`, `turnos`, `cierres` | Fondo, entradas y salidas, turnos y cierre | `movCaja`, `cajaEntre`, `cerrarDia` |
| `historialTasas` | Tasa de cada día | `tasasDelDia` |
| `negocio` | `margenMeta`, `costoDolar`, `tasaPago`, `metaVenta`, `mods`, `pais` | Objeto suelto (`obj` en la nube) |

---

## 5. Fases 1 y 2: flujo de caja (“Tu dinero”)

### 5.1 Qué se reutiliza tal cual

| Necesidad | Ya existe |
|---|---|
| Cuotas por fecha (probable) | `cuentaPlan(p).cuotas` con `f`, `queda` y `estado` (pagada, atrasada, hoy, parcial, pendiente) |
| Apartados (probable) | `cuentaPlan(p)` con `falta` y `p.vence` |
| Órdenes (probable) | `ordenAbierta`, `o.entrega`, `totalOrden(o) − anticipoDe(o.id)` |
| Cuentas por pagar (seguro) | `porPagar()`: gastos con `pagado: false`, ordenados por `vence` |
| Anticipos cobrados de reservas | `abonos` con `res` |
| Ventas estimadas | `promedioDia()` en `js/meta.js` (promedio por día de la semana) |
| Compras estimadas | `bajoMinimo()` y `costoReposicion()` |
| Dinero de hoy | `cajaEntre`, `turnoActual`, `resumen().porPago` |
| Monedas | `D.m`, `D.bs`, `segundaTasa()` (Venezuela queda aislada) |
| Avisos en Hoy | “Para hacer hoy” en `hoy.js`, con equis y Deshacer |

### 5.2 Qué hay que adaptar

- **Gastos:** agregar `rep: { cada: 'sem' | 'quin' | 'mes', hasta? }` al gasto. Usar `FRECUENCIAS`, que ya existe para cuotas. [Recomendación] Calcular las próximas fechas al vuelo, no crear decenas de gastos futuros. Solo se crea el siguiente como “por pagar” cuando se paga el actual. Así la lista “Por pagar” y la ficha de Hoy no se llenan de repetidos.
- **Fiado con fecha:** hoy el fiado es un **saldo por cliente** (`deudaDe`: ventas con pago “Fiado” menos abonos sueltos), no una deuda por venta. Hay dos caminos:
  1. Guardar `vence` en la venta fiada. La firma (`firmaVenta`) no incluye campos extra, así que no rompe la cadena. Pero los abonos no dicen a qué venta pagan, y habría que repartirlos de la más vieja a la más nueva para saber qué parte de cada fecha queda.
  2. Guardar la fecha en el cliente (“próximo pago”). Es más simple, pero menos exacto si hay varias deudas.
  
  [Recomendación] Camino 1, repartiendo los abonos de lo más viejo a lo más nuevo, con una prueba propia. Sin fecha, el fiado va a “Te deben, sin fecha”, como aprobó el dueño.

### 5.3 Qué hay que desarrollar

- `js/flujo.js` [Recomendación]: función pura `flujo(S, desde, dias)` que devuelve `[{ dia, seguro: { entra, sale }, probable: {...}, estimado: {...}, detalle: [...] }]` y los totales de 7 y 30 días. No guarda nada y no toca la pantalla.
- Tarjeta en Hoy y pantalla “Tu dinero” (nueva sección en `SECCIONES`, con permiso `ganancias`). **Necesita maqueta.**
- Ayuda “?”, guía y tutorial.

### 5.4 Riesgos

- Las cuotas pagadas por adelantado ya se descuentan en `cuentaPlan` (`resto`), así que hay que usar esa función y no recalcular.
- Lo que está en Bs (gastos con `otra`) debe proyectarse en Bs y no en $ fijos.
- “Seguro”, “probable” y “estimado” deben venir separados desde `flujo()`; nunca sumarlos en la pantalla.

---

## 6. Fases 3 y 4: “Lo que lleva”, mano de obra y costos

### 6.1 Qué se reutiliza

| Pieza | Dónde |
|---|---|
| Hoja de armar en 3 pasos, plantillas, dibujo de tortas | `Armar` en `personalizados.js` |
| Bajar del inventario lo que lleva una línea | `conPiezas`, `porLinea`, `stockMas` en `datos.js` |
| Extras con o sin inventario | Ya existe: `x.q != null && !x.libre` baja del inventario |
| Encargos con lo apartado | `apartadas()`, `nuevaOrden`, entrega con `vender({ orden })` |
| Devolver lo que bajó | `anularVenta` y `devolver` usan `it.pz` de la línea guardada |
| Costo congelado en la venta | `c` en cada línea |
| Costo de reposición y margen meta | `costoReposicion`, `margenDe`, `precioMeta`, `bajoMeta` |
| Duración de servicios | `dur` en minutos |
| Quién atendió (para la mano de obra opcional) | Módulo `comisiones`, `guardarAtendio` |

### 6.2 Qué hay que adaptar

- **Fórmula fija en el producto** [Recomendación]: un campo nuevo `ll` (“lo que lleva”) en el producto, por ejemplo `[{ t: 'mat' | 'prep' | 'mo' | 'srv' | 'dir', pid?, n?, q, u?, merma?, costo?, min?, opc? }]`. Al vender, la línea guarda lo que bajó con el **mismo formato `pz`** que ya entienden la venta, la devolución y lo apartado. Así no hace falta tocar `anularVenta`, `devolver` ni `apartadas`.
- **Mano de obra** (aprobado: costo por trabajo o por tiempo, sin exigir empleados): componente `mo` con `costo` fijo o `min` × costo por hora (`negocio.costoHora`). No baja del inventario.
- **Servicios como componente:** reusar los productos con `q == null`; si tienen existencia, ya bajan.
- **`Armar`:** sumar en el paso 2 los trabajos y servicios. El cálculo de `costo` en la hoja hoy usa `p.c`; pasarlo a la función común de costos.
- **Costo en la venta:** hoy los productos normales copian `p.c` (costo anotado) y Personalizados suma `p.c`. [Recomendación] Mantener esa regla para lo vendido (es el costo histórico) y usar `costoReposicion` solo para “Cuidar precios” y el precio sugerido.

### 6.3 Qué hay que desarrollar

- `js/costos.js` [Recomendación]: `costoDe(producto, elegidos, S)` puro, que devuelve `{ costo, porTipo, incompleto }`. Lo usan el producto, Armar, “Cuidar precios” y los reportes.
- **Unidades de uso:** hoy `u` es la unidad de venta (kg, l, m o fracciones). No hay conversión entre la unidad de compra y la de uso (saco de 45 kg contra gramos). Hay que agregar `uUso` y un factor, o bien pedir la cantidad en la unidad del material. **Necesita decisión de diseño.**
- “Lo que lleva” en Nuevo producto (fila en “Más opciones”). **Necesita maqueta.**
- Merma por material, y costo indirecto como opción avanzada apagada (calculado, nunca guardado en ventas).

### 6.4 Riesgos

- `stockMas` no deja bajar de 0 (`Math.max(0, …)`). Si se vende sin material con autorización, la existencia queda en 0 y se pierde cuánto faltó. [Recomendación] Anotar el faltante en el registro de cambios y permitir existencias negativas solo para materiales, o guardar el faltante aparte.
- Cantidades con decimales: `redQ` redondea a 3 decimales; sirve para gramos y kilos.
- Un preparado dentro de otro preparado: limitar a un nivel, como dice el plan.

---

## 7. Fase 5: preparar por adelantado

- **Se reutiliza:** el patrón de `reponer()` (suma existencia, guarda el costo nuevo con `cT` y `cAntes`, anota en el registro) y `ajustarStock()` (suma o resta con nota).
- **Hay que desarrollar:** `preparar(pid, cuantos)`. Baja los materiales con `stockMas` y sube el preparado. Su costo es el promedio ponderado con lo que había. Va con la hoja “Preparé” junto a “Llegó” y la merma (“Se dañaron N”) con su reporte.
- **Historial de producción** [Recomendación]: hoy no hay un historial de movimientos de inventario, solo el número `q` y notas de texto en `registro` (máximo 500). Para “materiales usados”, “lo producido” y “merma” hace falta una colección nueva (por ejemplo `movInv`). Va en `COLS` y no necesita SQL.
- **Riesgo:** ver 12.2 (dos aparatos que cambian la misma existencia).

---

## 8. Mesas: descontar al mandar a cocina

- **Hoy:** `aCocina()` en `mesas.js` crea la comanda y marca lo enviado en `cuenta.env`. **No toca el inventario.** El inventario baja al cobrar, porque Cobrar llama a `vender()`. Quitar algo ya enviado pide el permiso `anular` y queda en el registro de cambios.
- **Para lo aprobado:**
  - Al mandar a cocina, bajar los materiales de lo nuevo (`pend`) y guardar en la cuenta lo que ya bajó.
  - Al cobrar, llamar a `vender()` sin volver a bajar esas líneas. `vender` ya acepta `sinStock`, pero es para toda la venta, así que se necesita una marca por línea.
  - Cancelar algo ya enviado: devolver al inventario con permiso y motivo. Si ya se preparó, contarlo como merma.
- **Riesgo alto:** que algo baje dos veces (cocina y cobro) o ninguna (cuentas que se cierran sin cobrar con “Liberar la mesa”). Necesita su prueba en `pruebas/mesas.js`.

---

## 9. Fase 6: paquetes de servicios

- **Se reutiliza:** servicios (`q == null`, `dur`), agenda (`guardarCita`, duración), Personalizados para elegir lo opcional.
- **Hay que desarrollar:** el paquete como producto con `ll` de servicios (y productos). Falta decidir cómo se agenda: una cita con la duración total, o una por servicio. **Necesita maqueta.**

---

## 10. Fases 7 a 9: avisos, saldo por cuenta y predicción

- **Avisos (fase 7):** “Para hacer hoy” en `hoy.js` ya tiene la equis y Deshacer por aparato. Los avisos nuevos salen de `flujo()` y `costos.js`, y `bajoMeta()` se extiende a los productos con fórmula.
- **Saldo por cuenta (fase 8):** no existe. Se puede calcular con `pagos` de ventas, abonos y gastos por forma (`m`), más un saldo inicial por forma en `negocio`. “Pagos por confirmar” (`verificarPagos`, `confirmarPago`) es la base de la conciliación.
- **Predicción (fase 9):** hay `serieDias()` y `promedioDia()`. No hace falta nada externo para las primeras estimaciones.
- **IA conversacional:** etapa futura (aprobado). No hay nada hecho para eso.

---

## 11. Conservación de datos y compatibilidad

| Tema | Lo que dice el código | Consecuencia |
|---|---|---|
| Campos nuevos | `registros.datos` es `jsonb`; la app guarda el objeto entero | **Sin migración SQL** para campos nuevos |
| Colecciones nuevas | `col` solo pide letras (`^[a-zA-Z]{1,30}$`); se agregan a `COLS` en `nube.js` y a `vacio()`/`migrar()` | **Sin migración SQL** |
| Aparatos viejos | `mezclar()` ignora colecciones que no conoce; al editar, `Object.assign` conserva los campos que no conoce | No se rompen, pero **no aplican la lógica nueva** (por ejemplo, un aparato con una versión vieja vendería un producto con fórmula sin bajar sus materiales) |
| Integridad | `firmaVenta` firma número, fecha, total, cliente, quién, devolución, `pid:q:p` de cada línea y los pagos | Agregar `c`, `pz`, `vence` u otros campos **no rompe** la cadena; cambiar `p`, `q` o pagos de ventas viejas sí la rompería (prohibido por el plan) |
| Aparatos del equipo | El disparador de `010_aparatos.sql` no deja borrar ventas, abonos, cierres, movCaja, turnos ni registro desde un aparato | Si se crea `movInv` o producciones, decidir si entran en esa lista (**sí requeriría una migración SQL**) |
| Migración local | `migrar()` completa sin borrar; los productos sin `cT` reciben la tasa actual | Lo nuevo entra con valores por defecto; nada se recalcula |
| Copias | Se guardan 3 copias “antes de” al restaurar | [Recomendación] Hacer una copia antes de la primera migración de cada fase |

[Recomendación] Para el riesgo de los aparatos viejos: mientras una función nueva no esté encendida en Ajustes › Funciones, nada cambia. Al encenderla, avisar en los demás aparatos que actualicen (la app ya sabe estrenar la versión nueva al abrirse).

---

## 12. Riesgos técnicos encontrados

1. **Fiado sin fecha por venta** (5.2): exige repartir los abonos para saber qué vence cuándo.
2. **Existencia como número absoluto + “el último que escribe gana”:** `mezclar()` reemplaza el registro entero y `productos.q` es un valor. Si dos aparatos venden o preparan el mismo producto sin conexión, una de las dos bajadas se puede perder al sincronizar. Esto ya pasa hoy con ventas en dos cajas. Con producción y recetas pesa más, porque un material lo usan muchos productos. [Recomendación] A mediano plazo, existencia por movimientos (`movInv`) y la `q` calculada. Mientras tanto, documentarlo y probarlo.
3. **Doble descuento en Mesas** (sección 8).
4. **La existencia no baja de 0** (6.4): se pierde el faltante.
5. **Archivos grandes:** `datos.js` y `hojas.js` concentran mucho. [Recomendación] Archivos nuevos `js/flujo.js`, `js/costos.js` y `js/pantallas/dinero.js`.
6. **Memoria de cálculos:** `m()` se borra en cada `cambiar()`. `flujo()` recorre ventas, abonos, planes y gastos, así que debe usar `m()` para no recalcular en cada pantalla.
7. **Registro de cambios limitado a 500 notas** (`nota()` hace `slice(-500)`): no sirve como historial de producción.

---

## 13. Pruebas

- **Hoy:** 17 pruebas de navegador en `pruebas/` (barrido de 13 rubros, abonos, días anteriores, mesas, reservas, PDF, teclado, tasas, tutoriales, descuadres…). Todas usan Playwright y un servidor local.
- **Falta:** pruebas de cálculo puras. `datos.js` importa Preact y usa IndexedDB, así que no se puede probar solo con Node.
- [Recomendación] `js/flujo.js` y `js/costos.js` sin importar nada de pantalla, más `pruebas/calculos.js` que los corra con Node en segundos:
  - flujo con cuotas atrasadas, gastos repetidos, fiado con y sin fecha, los tres niveles separados, monedas;
  - costo con tasa propia, `costoDolar`, merma, mano de obra fija y por tiempo, componente sin costo (“incompleto”).
- Pruebas de navegador nuevas: `pruebas/flujo.js`, `pruebas/costos.js`, `pruebas/preparar.js`, y ampliar `pruebas/mesas.js` (bajar en cocina, cobrar sin doble descuento, cancelar con permiso).
- Siempre el barrido completo en la nube antes de pedir el sí (decisión del 27 nov 2026).

---

## 14. Seguridad y permisos

- **Permisos que ya sirven** (`js/permisos.js`): `ganancias` (costos, márgenes y “Tu dinero”), `gastos`, `reponer` (base para “Preparé”), `productos` (editar “Lo que lleva”), `anular` (quitar lo ya mandado a cocina), `fiado`.
- **Por crear** [Recomendación]: un permiso para “Seguir sin material” (autorización explícita aprobada) o reusar `anular`; un permiso para “Preparé y merma” si el dueño no quiere que lo haga cualquiera con `reponer`.
- Todo lo que mueve inventario de valor (preparar, merma, seguir sin material, restaurar en Mesas) va **sin Deshacer** y con nota en el registro de cambios.
- La nube no cambia: RLS y `puede_escribir` siguen protegiendo `registros`.

---

## 15. Tabla final: reutilizar, adaptar, desarrollar

| Fase del plan | Reutilizar | Adaptar | Desarrollar |
|---|---|---|---|
| 1. Gastos que se repiten + semana | `porPagar`, `FRECUENCIAS`, hoja `gasto`, “Para hacer hoy” | Gasto con `rep`; siguiente al pagar | Próximas fechas calculadas; fichas “por cobrar / por pagar esta semana” |
| 2. “Tu dinero” | `cuentaPlan`, `anticipoDe`, `totalOrden`, `porPagar`, `promedioDia`, `bajoMinimo`, `D.m`/`D.bs` | Venta fiada con `vence` y reparto de abonos | `js/flujo.js`, tarjeta en Hoy, pantalla, ayuda y guía (maqueta) |
| 3. Mano de obra y servicios | `Armar`, extras, `dur`, comisiones | Paso 2 de Armar; costo con la función común | Componente `mo`, `negocio.costoHora` |
| 4. “Lo que lleva” | `conPiezas`, `pz` en la línea, `apartadas`, `anularVenta`, `devolver`, `costoReposicion`, `bajoMeta` | Producto con `ll`; Cobrar arma `pz` desde `ll` | `js/costos.js`, unidades de uso, merma, costo indirecto avanzado, pantalla (maqueta) |
| 5. Preparar por adelantado | `reponer`, `ajustarStock`, registro de cambios | Costo promedio del preparado | `preparar()`, hoja “Preparé”, merma, `movInv`, reportes |
| Mesas | `aCocina`, `env`, permiso `anular`, `vender({ sinStock })` | Bajar en cocina; marca por línea al cobrar | Restauración controlada y su prueba |
| 6. Paquetes | Servicios, agenda, Armar | — | Tipo paquete y su forma de agendar (maqueta) |
| 7–9. Avisos, cuentas, predicción | “Para hacer hoy”, `serieDias`, `confirmarPago` | `bajoMeta` con fórmulas | Saldo por forma, avisos, estimaciones |

---

## 16. Primer paso recomendado

Fase 1, que es pequeña, útil y sin riesgo de dinero:

1. Gasto con “¿Se repite?” (semanal, quincenal, mensual), que reusa `FRECUENCIAS` y el selector propio de `js/elegir.js`.
2. Al pagar un gasto que se repite, se crea solo el siguiente como “por pagar”.
3. En Hoy, “Por cobrar esta semana” (cuotas, órdenes y apartados) junto a “Por pagar esta semana”.
4. `js/flujo.js` con su primera parte (seguro y probable de 7 días) y `pruebas/calculos.js`.

Antes de construirla: maqueta pequeña de la pregunta “¿Se repite?” y de las dos fichas en Hoy, y el sí del dueño.

---

## 17. Preguntas técnicas abiertas

1. **Fiado con fecha:** ¿en la venta (más exacto, recomendado) o en el cliente (más simple)?
2. **Unidades:** ¿se pide la cantidad del material en su propia unidad o se agrega una conversión de compra a uso?
3. **Sin material:** ¿se permite existencia negativa en materiales para no perder el faltante?
4. **Permisos:** ¿“Seguir sin material” usa `anular` o un permiso nuevo? ¿“Preparé” usa `reponer` o uno propio?
5. **Historial de inventario (`movInv`):** ¿se crea ya en la fase 5 o se pospone? Si se protege de los aparatos del equipo, necesita una migración SQL.
6. **Aparatos con versión vieja:** ¿se avisa al encender una función nueva que todos actualicen?
7. **Paquetes en la agenda:** ¿una cita con la duración total o una por servicio?
