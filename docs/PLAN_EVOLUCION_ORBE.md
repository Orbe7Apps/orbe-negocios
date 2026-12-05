# Plan de evolución de Orbe Negocios

**Especificación principal de la evolución del producto.**
Fecha: 5 dic 2026 · App en la versión **v182** del service worker · Estado: **plan con decisiones del dueño aprobadas el 5 dic 2026; nada de esto está construido todavía.**

Este documento dice hacia dónde va Orbe, por qué y en qué orden. No cambia código, datos ni configuración. Cada fase se construye en su propio PR, con maqueta antes de cualquier cambio grande de diseño y con el sí del dueño para cada fusión (reglas de `CLAUDE.md`).

Cómo leerlo:

- **[Hoy]** = existe en la app, comprobado en el código o en `docs/CONTEXTO.md`.
- **[Aprobado]** = decisión tomada por el dueño (lista completa en la sección 13). Se construye igual con maqueta previa y su sí en cada PR.
- **[Propuesto]** = idea o detalle de este plan, pendiente de maqueta y aprobación.
- **[Sin verificar]** = dato de un competidor que no se pudo confirmar en una fuente pública.
- **[Por evaluar]** = el dueño pidió estudiarlo, sin decidir cómo.

Documentos relacionados: `docs/CONTEXTO.md` (fuente de verdad de lo hecho), `docs/ESTILO.md` (diseño y reglas), `docs/SEGURIDAD.md` (seguridad y nube).

---

## Índice

1. Visión: de anotar a decidir
2. Punto de partida: lo que Orbe ya hace
3. Competidores en Venezuela (investigación con fuentes)
4. Flujo de caja: la principal diferencia
5. De “Personalizados” a productos armados
6. Costos y márgenes automáticos
7. Preparar por adelantado o al vender
8. Integración con inventario, ventas y reportes
9. Conservar los datos y no romper lo que existe
10. Inteligencia financiera por etapas
11. Pruebas, seguridad, experiencia y documentación
12. Hoja de ruta por fases
13. Decisiones del dueño
14. Fuentes

---

## 1. Visión: de anotar a decidir

**Hoy** Orbe resuelve el día a día: vender en $ y Bs, cobrar, fiar, controlar inventario, gastos, caja y equipo, con o sin internet. Su lema es “Tú vendes. Orbe hace lo repetitivo.”

**Hacia dónde va:** Orbe debe pasar de *registrar lo que pasó* a *decir qué va a pasar con el dinero y qué conviene hacer*, sin volverse un sistema contable. La meta es ser la **administración sencilla con inteligencia financiera** para el negocio pequeño y mediano:

1. **Sencilla:** se usa en el mostrador, con palabras de mostrador, en el teléfono, sin contador al lado.
2. **Que sabe cuánto cuesta lo que vende:** también lo que se arma, se prepara o lleva mano de obra.
3. **Que mira hacia adelante:** cuánto dinero habrá en 7 y 30 días, qué se vence, quién debe y si alcanza.
4. **Honesta con el dinero:** separa lo cobrado de lo prometido y lo seguro de lo probable y lo estimado.

### Principios que no cambian

Salen de `docs/ESTILO.md` y de las reglas del dueño. Todo lo nuevo debe cumplirlos:

- Un solo ecosistema: lo que hace lo mismo se ve igual (Cobrar, abonos, botones de agregar, hojas).
- Textos cortos y concretos; lo poco usado va en “Más opciones”; lo largo, en el “?”.
- El teclado nunca se abre solo; nada nativo del teléfono (`js/elegir.js`); animaciones fluidas con `transform` y `opacity`.
- Deshacer solo en lo que no mueve dinero.
- Maqueta antes de un cambio grande de diseño.
- Lo de BCV y tasa propia queda **aislado para Venezuela**: la app irá a otros países sin control de cambios (dicho por el dueño el 1 dic 2026). Todo cálculo nuevo debe funcionar con una sola moneda.

---

## 2. Punto de partida: lo que Orbe ya hace

Solo lo comprobado en el código (`js/`) y en `docs/CONTEXTO.md`.

| Área | Qué existe hoy | Dónde |
|---|---|---|
| Ventas y cobro | $ y Bs con tasa BCV, pago mixto, vuelto, fiado, recibo por WhatsApp, impresora térmica, escáner | `js/pantallas/vender.js`, `pagos.js` |
| Tasas | Tasa por forma de pago (BCV $, BCV €, paralela, USDT, propia); con tasa propia todos los Bs salen con ella (v135); `historialTasas` guarda la tasa de cada día | `js/app.js` (`segundaTasa`), `js/paises.js`, `js/datos.js` |
| Inventario | Existencia (`q`), mínimo, costo (`c`), “Llegó” (reponer guarda el costo nuevo y el anterior, `cAntes`, con la tasa del día, `cT`), peso o medida, Medio y Cuarto, variantes y tallas × colores | `js/pantallas/inventario.js`, `js/datos.js` (`reponer`), `js/tallas.js` |
| Costo de reposición | Si el negocio dice que sus costos siguen al dólar (`costoDolar`), el costo se lleva a la tasa de hoy | `costoReposicion()` en `js/datos.js` |
| Cuidar precios | Margen meta (30 % si no se cambia), lista de productos por debajo de la meta y precio sugerido para alcanzarla | `margenMeta`, `margenDe`, `bajoMeta`, `precioMeta` en `js/datos.js` |
| Servicios | Servicios con precio, costo opcional y duración; rubro “Otro servicio” (v175) | `js/rubros.js` |
| Personalizados (v99, v125) | Producto “para armar a la medida” en 3 pasos: piezas del inventario con cantidad (interruptor “Es una pieza”, `pz`), extras con precio (interruptor “Es un extra”, `ex`; los extras que llevan existencia también bajan del inventario), precio sugerido = piezas + extras, editable; costo y ganancia a la vista con permiso; plantillas (`pl`); “Ahora mismo” (las piezas bajan al cobrar) o “Es un encargo” (Pedido en Órdenes, piezas apartadas con `apartadas()`, bajan al entregar); dibujo por pisos para tortas | `js/pantallas/personalizados.js`, `js/datos.js` (`conPiezas`, `apartadas`) |
| Órdenes y cotizaciones | Órdenes de trabajo y pedidos con anticipo, abonos y PDF; cotizaciones que pasan a venta | `js/pantallas/ordenes.js`, `cotizaciones.js` |
| Abonos | Anticipos y abonos de órdenes y apartados (v178) y pagos de cuotas (v182) cuentan en lo generado **el día en que se cobran**; ganancia y venta promedio siguen siendo de la venta | `resumen()`, `abonoGenera()`, `POR_ABONOS` en `js/datos.js` |
| Cuotas y apartados | Recargo, calendario semanal, quincenal o mensual, abonos, recordatorios, apartado vencido con opciones | `js/pantallas/cuotas.js`, `FRECUENCIAS` en `js/datos.js` |
| Mesas (v179–v181) | Mesas y comandas, cocina, propina aparte, dividir cuenta, rol Mesonero, reservas de mesa con anticipo | `js/pantallas/mesas.js`, `reservasmesa.js` |
| Gastos | Gastos con categoría y forma de pago, montos en Bs, **cuentas por pagar con fecha de vencimiento** (`vence`, `pagado`) | `js/pantallas/gastos.js`, `porPagar()` |
| Caja | Fondo, turnos, cierre y Cierre Z (ticket y PDF) | `js/pantallas/caja.js`, `js/documentos.js` |
| Reportes | Vendido, ganancia, cómo te pagaron, por persona, por producto, por sucursal, ganancia a costo de reposición, CSV y PDF; ver cualquier día anterior; registrar días anteriores | `js/pantallas/reportes.js`, `ventasdia.js`, `anteriores.js` |
| Hoy | Tarjeta “Vendido hoy”, meta del día (solo se muestra), anillos Meta · Ganancia · Cobrado, fichas Ganancia, Promedio y Por pagar, “Para hacer hoy” | `js/pantallas/hoy.js`, `js/meta.js` |
| Equipo y seguridad | Perfiles con PIN, roles y permisos (ganancias, confirmar pagos, días anteriores…), registro de cambios, aparatos del equipo con código, RLS en Supabase | `js/permisos.js`, `docs/SEGURIDAD.md` |
| Datos | Sin conexión en IndexedDB, sincroniza con Supabase por colecciones (`COLS` en `js/nube.js`), migración al cargar (`migrar()` en `js/datos.js`) | `js/datos.js`, `js/nube.js` |

**Lo que no existe hoy** (no se debe presentar como hecho): flujo de caja proyectado, gastos fijos que se repiten solos, recetas con producción por lotes, costo de mano de obra, paquetes de servicios, conciliación bancaria completa, facturación fiscal, fecha de vencimiento del fiado.

---

## 3. Competidores en Venezuela (investigación con fuentes)

Investigación hecha el 5 dic 2026 con búsqueda web. Solo se anota lo que dice una fuente pública citada en la sección 14. Lo que la fuente no menciona **no** significa que el producto no lo tenga: significa que no se pudo verificar.

### 3.1 Resumen por competidor

**Fina** (startup venezolana, fundada en 2024) [F1, F2, F3]
- Qué dice su sitio: ventas con descuento de inventario, alertas de reposición, conciliación de cuentas bancarias, cuentas por cobrar y por pagar con vencimientos y recordatorios “que apoyan el flujo de caja”, estados financieros, márgenes, panel de ingresos, gastos y utilidad, multimoneda con IGTF, recetas en restaurantes, usuarios ilimitados, asistente de IA “Nina”. [F2]
- Precio: plan único de US$35/mes + IVA. [F2] Bloomberg Línea reporta más de 5.000 comercios activos y una ronda semilla de US$1 millón (24 ago 2026). [F1]
- **Fina Presta** (anunciado el 20 oct 2026): préstamos de hasta US$3.000 a comercios con al menos 60 días usando Fina, evaluados con los datos del propio sistema. [F3]
- No verificado: funcionamiento sin internet (el sitio no lo menciona; Bloomberg dice que está “diseñada para baja conectividad”), un módulo dedicado de flujo de caja proyectado, costo de mano de obra.

**Panitas** (panitas.app) [F4]
- Qué dice su sitio: punto de venta en $ y Bs con tasa BCV, inventario con código de barras, vencimientos e importación desde Excel, caja con arqueo, tienda en línea, agenda con reservas y recordatorios, gastos fijos y variables, presupuestos, reportes financieros, comisiones, multiusuario y multisucursal; para panaderías menciona “control de producción” e “inventario de ingredientes”.
- Precios: Agenda US$14,99, Emprendedor US$19,99, Mayorista US$49,99 al mes; prueba de 14 días.
- No verificado: funcionamiento sin internet, recetas con costo, flujo de caja proyectado, facturación fiscal.
- Referencia: el dueño confirmó panitas.app como el competidor “Panitas” de este plan [Aprobado, 5 dic 2026].

**Clarito** (clarito.app) [F5, F6]
- Qué dice su sitio: punto de venta, comprobantes y cotizaciones, inventario con variantes y alertas, multimoneda con tasa BCV automática, estado de cuenta y abonos de clientes, app móvil que sigue vendiendo sin internet y sincroniza al volver, facturación opcional con imprenta digital, recetas e insumos en el plan Sabor Pro (restaurantes).
- Precios: Crece US$10, Crece Pro US$20 (comercios y servicios), Sabor US$15, Sabor Pro US$25 (restaurantes), más IVA; prueba de 7 días; plan gratis “Emprende” en Android; cobro por Pago Móvil a tasa BCV. [F6]
- No verificado: flujo de caja (la palabra solo aparece en las palabras clave de la página), costos por producto armado, mano de obra.

**Profit Plus** (Softech, miprofit.com) [F7, F8]
- Qué dice su sitio: ERP para pymes; Administrativo 9.2 (inventario, tesorería, compras, ventas, importaciones), Contabilidad, Nómina; facturación homologada ante el SENIAT y módulo de facturación electrónica “en marcha”; soporte con la suscripción Profit Card. [F7] Un distribuidor describe “productos ensamblados” en inventario, caja y bancos con conciliación, y base de datos SQL Server. [F8]
- No verificado: versión en la nube o móvil, flujo de caja proyectado, precio público.

**Valery** (valery.com) [F9, F10]
- Qué dice su sitio: administrativo (ventas, inventario, compras, cobranza, proveedores; Nómina y Contabilidad en Small Business), punto de venta con impresoras fiscales y balanzas, cuentas por cobrar y pagar en varias monedas, bancos, multimoneda, productos compuestos (combos) en la versión Profesional, cumplimiento de providencias del SENIAT y facturación digital con proveedores autorizados. [F9, F10]
- No verificado: nube, app móvil, flujo de caja, producción o recetas, precio público.

### 3.2 Tabla comparativa

✔ = la fuente lo dice · ~ = parcial o solo mencionado · ? = no verificado · ✘ = no existe (solo para Orbe, que se revisó en el código).

| Función | Orbe [Hoy] | Fina | Panitas | Clarito | Profit Plus | Valery |
|---|---|---|---|---|---|---|
| $ y Bs con tasa BCV | ✔ (y tasa propia por forma de pago) | ✔ | ✔ | ✔ | ? | ✔ multimoneda |
| Funciona sin internet | ✔ (PWA) | ? | ? | ✔ app móvil | ? | ? |
| Fiado y abonos | ✔ | ✔ CxC | ? | ✔ | ✔ | ✔ |
| Cuentas por pagar | ✔ (gastos con vencimiento) | ✔ | ~ gastos | ? | ✔ | ✔ |
| Conciliación bancaria | ~ (Pagos por confirmar) | ✔ | ? | ? | ✔ | ✔ bancos |
| Flujo de caja proyectado | ✘ | ~ (“apoyo al flujo de caja”) | ? | ? | ? | ? |
| Recetas o productos compuestos | ~ (Personalizados con piezas) | ✔ restaurantes | ~ panaderías | ✔ Sabor Pro | ~ ensamblados | ~ combos |
| Costo de mano de obra en lo que se vende | ✘ | ? | ? | ? | ? | ? |
| Paquetes de servicios | ✘ | ? | ? | ? | ? | ? |
| Mesas y comandas | ✔ | ? | ? | ✔ Sabor | ? | ? |
| Cuotas y apartados | ✔ | ? | ? | ? | ? | ? |
| Agenda y reservas | ✔ | ? | ✔ | ? | ? | ? |
| Facturación fiscal | ✘ | ~ | ? | ✔ opcional | ✔ homologado | ✔ homologado |
| Crédito al comercio | ✘ | ✔ Fina Presta | ? | ? | ? | ? |
| Asistente con IA | ✘ | ✔ “Nina” | ? | ? | ? | ? |
| Precio desde (US$/mes) | 25 | 35 | 14,99 | 10 | ? | ? |

### 3.3 Lo que dice la investigación

1. **Las funciones básicas ya no diferencian:** $ y Bs con BCV, inventario, punto de venta y cuentas por cobrar aparecen en casi todos.
2. **Profit Plus y Valery** son sistemas administrativos completos con fuerte foco fiscal (SENIAT) y contable; se apoyan en distribuidores. Compiten por formalidad, no por sencillez.
3. **Fina** es el rival más cercano en ambición financiera: conciliación, estados financieros, IA y crédito. Es el más caro de los que publican precio.
4. **Clarito y Panitas** compiten por precio bajo y por rubro (restaurantes, agenda).
5. **Nadie publica** (en lo que se pudo verificar) un **flujo de caja hacia adelante** sencillo, ni el **costo real de lo que se arma** con materiales, mano de obra y servicios.

### 3.4 Dónde se diferencia Orbe

| Diferencia | Por qué es creíble |
|---|---|
| **“¿Me alcanza?”: flujo de caja de los próximos 7 y 30 días** | Orbe ya guarda casi todo lo que se necesita: cuotas con calendario, gastos con vencimiento, órdenes con saldo, anticipos, fiado, caja e historial de tasas. |
| **Saber cuánto gana con lo que arma o prepara** | Personalizados ya calcula costo y ganancia de piezas y extras; falta la mano de obra, los servicios y la producción por lotes. |
| **Funciona sin internet en todo** | PWA con IndexedDB y cola que sube sola; Clarito lo dice solo de su app móvil; en los demás no se pudo verificar. |
| **Sencillez de mostrador** | Guías en vivo, tutoriales tocando, textos de una línea, frase viva por pantalla. |
| **Venezuela hoy, otros países mañana** | Tasa propia aislada; `js/paises.js` ya tiene monedas e impuestos de otros países. |

Brechas que hay que tener presentes: facturación fiscal (Profit Plus, Valery y Clarito la tienen), conciliación bancaria completa (Fina, Profit Plus, Valery), precio (Clarito y Panitas son más baratos). La facturación ya está en “Lo que falta” de `docs/CONTEXTO.md`: queda como **prioridad de investigación estratégica**, sin construirla hasta definir los requisitos legales y las integraciones de cada país [Aprobado, 5 dic 2026].

---

## 4. Flujo de caja: la principal diferencia

### 4.1 El problema

El dueño de un negocio pequeño sabe cuánto vendió hoy, pero no sabe **si el viernes le va a alcanzar** para el alquiler, el proveedor y la nómina. Hoy Orbe muestra cada pieza por separado (Por pagar en Hoy y Gastos, Te deben en Clientes, cuotas atrasadas en Cuotas, saldo de órdenes en Órdenes), pero no las junta en una línea de tiempo.

### 4.2 La propuesta [Propuesto]

**“Tu dinero”** [Aprobado]: una **tarjeta resumida en Hoy** y una **pantalla propia con el detalle**. Contesta tres preguntas, en este orden:

1. **¿Cuánto tengo ahora?** Caja abierta + lo cobrado por formas que no son efectivo, por moneda.
2. **¿Cuánto me entra y me sale en los próximos 7 y 30 días?** Lista por día: lo seguro y lo probable.
3. **¿Me alcanza?** Un semáforo y una frase: “El viernes 12 te faltan $180 para pagar al proveedor” o “Vas bien: el 20 te quedan $1.240”.

### 4.3 De dónde sale cada dato

Casi todo existe hoy; solo falta juntarlo.

| Movimiento | Fuente [Hoy] | Nivel |
|---|---|---|
| Cuotas por cobrar | Calendario de cuotas (`cuotas.js`) | Probable (pondera según si el cliente paga a tiempo) |
| Saldo de órdenes y pedidos | Órdenes con fecha de entrega y abonos | Probable al entregar |
| Saldo de apartados | Apartados con plazo | Probable |
| Fiado con fecha de vencimiento | Deudas de clientes (`deudaDe`) + fecha nueva (4.4) | Probable en su fecha |
| Fiado sin fecha | Deudas de clientes (`deudaDe`) | No se pone en ningún día: sale aparte como “Te deben, sin fecha” (no se inventa una fecha) |
| Reservas con anticipo | `reservasMesa`, citas | Seguro (ya cobrado) |
| Cuentas por pagar | Gastos con `vence` y `pagado` (`porPagar()`) | Seguro (sale) |
| Gastos que se repiten | **No existe**: hay que agregarlos | Seguro (sale) |
| Ventas esperadas | Promedio por día de la semana (la Meta del día ya calcula algo parecido en `js/meta.js`) | Estimado |
| Compras de reposición | Productos bajo mínimo × costo de reposición | Estimado |

**Tres niveles de previsión, siempre separados** [Aprobado]:

| Nivel | Qué significa | Ejemplos |
|---|---|---|
| **Seguro** | Monto y fecha conocidos | Cuentas por pagar con vencimiento, gastos que se repiten, anticipos ya cobrados |
| **Probable** | Hay un compromiso con fecha, pero puede fallar | Cuotas, saldos de órdenes y apartados, fiado con fecha |
| **Estimado** | Calculado a partir de lo que suele pasar | Ventas esperadas, compras de reposición |

Nunca se suman sin decirlo: cada nivel tiene su línea o su color y su total aparte. En la tarjeta de Hoy se ven los tres por separado; en la pantalla, día por día.

### 4.4 Piezas nuevas que hacen falta

1. **Gastos que se repiten** [Propuesto]: al anotar un gasto, “¿Se repite?” (cada semana, cada quince días, cada mes), reusando `FRECUENCIAS`. Se crean como cuentas por pagar futuras, nunca como gastos ya pagados.
2. **Fecha de vencimiento en el fiado** [Aprobado]: opcional, “¿Cuándo te paga?” al fiar. Sin fecha, Orbe **no la inventa**: la deuda sale en “Te deben, sin fecha” y no entra en ningún día del flujo.
3. **Saldo de cuentas** [Propuesto]: cuánto hay en cada forma (Pago Móvil, Zelle, Binance…), empezando por un saldo inicial que escribe el dueño y moviéndose con ventas, abonos y gastos. Es la base para conciliar después.
4. **Motor `flujo()`** [Propuesto]: una función pura en `js/datos.js` (o un archivo nuevo `js/flujo.js`) que recibe el estado y devuelve los movimientos por día. Sin guardar nada nuevo: se calcula.

### 4.5 Monedas y tasa

- El flujo se muestra en la **moneda principal** del negocio; en Venezuela, en $ con su equivalente en Bs con la tasa de “Tus precios”.
- Lo que se debe en Bs (por ejemplo, un servicio que se paga en Bs) se proyecta en Bs y se avisa que su valor en $ cambia con la tasa.
- Todo lo de BCV y tasa propia pasa por las funciones que ya existen (`segundaTasa`, `D.bs`), para que otro país con una sola moneda use el mismo flujo sin cambios.

### 4.6 Etapas

| Etapa | Qué trae |
|---|---|
| F-1 | Gastos que se repiten + “Por pagar esta semana” junto a “Por cobrar esta semana” en Hoy |
| F-2 | Tarjeta “Tu dinero” en Hoy + pantalla con el detalle de 7 y 30 días, los tres niveles (seguro, probable, estimado), semáforo y frase; fecha de vencimiento opcional en el fiado |
| F-3 | Saldo por cuenta y avisos (“El jueves no alcanza para…”) en “Para hacer hoy” |
| F-4 | Escenarios: “¿Y si compro esta mercancía?” o “¿Y si me pagan tarde?” |

---

## 5. De “Personalizados” a productos armados

### 5.1 Hoy

Personalizados une **piezas** (productos con inventario) y **extras** (servicios o productos con precio). Sirve para tortas, arreglos, combos y PC armadas. Le faltan: mano de obra con costo, servicios del catálogo como parte del armado, paquetes, producir antes de vender y un costo completo.

### 5.2 El modelo propuesto [Propuesto]

Un producto puede tener una **fórmula** (en pantalla: “Lo que lleva”). Cada renglón es un **componente** de uno de estos tipos:

| Tipo (en pantalla) | Qué es | Inventario | Costo | Ejemplo |
|---|---|---|---|---|
| **Material** | Insumo o componente comprado | Sí, baja por cantidad (unidad, kg, m, l) | Costo de reposición × cantidad | 250 g de harina, 1 disco SSD |
| **Preparado** | Otro producto que también tiene fórmula | Sí, si se prepara por adelantado | Su propio costo calculado | Torta base 1 kg, relleno de arequipe |
| **Mano de obra** | Un trabajo, con costo fijo o por tiempo | No | Costo del trabajo, o minutos × costo por hora | Decoración $8, 1 h de ensamblaje |
| **Servicio del catálogo** | Un servicio que ya existe en Inventario › Servicios | No (o sí, si tiene existencia) | Su costo | Instalación, envío, diseño |
| **Servicio directo** | Se escribe al armar, sin crearlo antes | No | El que se escriba (opcional) | “Traslado a Maracay” |
| **Extra opcional** | Lo elige el cliente al armar | Con o sin inventario | Su costo | Velas, fondant, figura, garantía extendida |

Y un tipo de producto nuevo:

| **Paquete** | Varios servicios (y productos) a un precio | Lo que lleve cada parte | Suma de costos | “Paquete novia”: peinado + maquillaje + uñas; “Mantenimiento completo” |

Reglas del modelo:

- **Fijo o elegible:** cada componente es fijo (siempre va) u opcional (se marca al armar). Los extras de hoy son componentes opcionales.
- **Cantidad editable al armar:** como hoy las bases de una torta.
- **Plantillas siguen igual:** guardan una combinación ya armada (`pl`).
- **Un nivel de profundidad al principio:** un preparado puede tener materiales, pero no otro preparado dentro de otro preparado (evita ciclos y cálculos lentos). Se puede abrir después si hace falta.
- **Nombre:** **“Lo que lleva”** en toda la app [Aprobado]. Nombres según el rubro (por ejemplo, “Receta” en panadería o “Lo que incluye” en servicios) quedan **[Por evaluar]**, solo si no complican la interfaz. El modelo es uno solo (regla del ecosistema).

### 5.3 Cómo se ve [Propuesto, requiere maqueta]

- En **Nuevo producto**, una fila más en “Más opciones”: “Lo que lleva”. Al abrirla: lista de componentes con “+ Material”, “+ Mano de obra”, “+ Servicio”, y arriba la cifra grande **Costo · Ganas · Margen**.
- Al **vender** un producto con fórmula fija: se vende como cualquier otro (un toque). Con opcionales: se abre la hoja de armar que ya existe (piezas → extras → precio), con mano de obra y servicios agregados.
- **Paquetes** en la pestaña Servicios, con la lista de lo que incluye.
- Sin palabras de sistema: “Lo que lleva”, “Cuánto te cuesta”, “Cuánto ganas”, nunca “BOM”, “escandallo” ni “costeo”.

### 5.4 Compatibilidad con Personalizados

- Lo de hoy se lee como un caso del modelo nuevo: una **pieza** (`pz`) es un componente “Material/Preparado” opcional con cantidad; un **extra** (`ex`) es un componente opcional.
- Los productos con `pz`, `ex`, `pl` y la marca “Para armar a la medida” **siguen funcionando igual** sin que el dueño haga nada.
- Las ventas y órdenes ya guardadas tienen sus piezas en la línea (`pz`) y su costo (`c`): no se recalculan nunca.

---

## 6. Costos y márgenes automáticos

### 6.1 Fórmula [Propuesto]

```
Costo de una unidad =
    Σ materiales  (cantidad × costo de reposición, con su merma)
  + Σ preparados  (cantidad × costo del preparado)
  + Σ mano de obra (costo del trabajo, o minutos ÷ 60 × costo por hora)
  + Σ servicios   (su costo)
  + extras elegidos (su costo)
  + gasto del local por unidad (opcional, ver 6.3)

Ganancia = precio − costo
Margen   = ganancia ÷ precio
Precio sugerido = costo ÷ (1 − margen meta)
```

- **Costo de reposición:** usa `costoReposicion()` [Hoy], que ya lleva el costo a la tasa de hoy si el negocio marca que sus costos siguen al dólar.
- **Margen meta:** el de “Cuidar precios” [Hoy, `margenMeta`, 30 % por defecto]; se puede cambiar por producto.
- **Merma** [Propuesto]: porcentaje opcional por material (por ejemplo, 5 % de harina que se pierde).
- **Mano de obra** [Aprobado]: cada trabajo tiene **su propio costo** (“Decoración: $8”) o se **calcula por tiempo** cuando corresponde (minutos × costo por hora). **No exige** crear empleados ni perfiles. Si un trabajo no tiene costo, el producto avisa “Sin costo de mano de obra”.

### 6.2 Dónde se ve

- En el producto: **Costo · Ganas · Margen** (solo con el permiso de ganancias, como hoy).
- Al armar: lo mismo que hoy en el paso 3 de Personalizados, con la mano de obra incluida.
- En “Cuidar precios”: los productos armados entran en `bajoMeta()` cuando sube un material (“Subió la harina: tu torta de 1 kg ahora deja 18 %”).
- En Reportes: ganancia por producto con el costo de **ese día** (el que quedó guardado en la venta).

### 6.3 Gasto del local por unidad [Aprobado como opción avanzada]

Repartir los gastos fijos del mes (alquiler, luz) entre lo que se vende. Es una **opción avanzada**, apagada de fábrica: nadie tiene que configurarla para usar costos y márgenes. Se explica en el “?”. Se calcula, no se guarda en las ventas.

### 6.4 Reglas

- El costo de una venta se **congela al vender** (como hoy `c` en cada línea). Cambiar un costo después nunca cambia ganancias pasadas.
- Si un componente no tiene costo, el producto muestra el costo como “incompleto” en vez de un número falso.
- Redondeo con `D.redondo` [Hoy].

---

## 7. Preparar por adelantado o al vender

Cada producto con fórmula elige **cuándo baja el inventario** [Propuesto]:

### 7.1 Se prepara al vender (como Personalizados hoy)

- Al cobrar, bajan los materiales (y los extras con existencia), igual que hoy bajan las piezas.
- Si es **encargo**, los materiales quedan **apartados** y bajan al entregar (hoy ya pasa con `apartadas()`).
- Si falta material [Aprobado]: aviso “Solo te alcanza para 3” y se puede **seguir con autorización explícita** (un toque de “Continuar igual” de alguien con permiso; queda en el registro de cambios). Un ajuste para controlar si se permite o no queda **[Por evaluar]**.

### 7.2 Se prepara por adelantado (producción)

- Nueva acción **“Preparé”** [Propuesto] en el producto o en Inventario, junto a “Llegó”: “Preparé 12 tortas base 1 kg”.
- Al guardar: bajan los materiales de 12 tortas y **suben 12** a la existencia del preparado.
- El costo del preparado queda como el **costo del lote** (promedio con lo que había), con la tasa del día, igual que “Llegó”.
- Al vender un preparado se descuenta como un producto normal.
- Queda en el registro de cambios: quién preparó, cuánto y cuándo.
- **Merma de producción** [Propuesto]: “Se dañaron 2” baja la existencia y cuenta como pérdida en Reportes (no como venta).

### 7.3 Mixto

Una torta personalizada puede llevar **bases preparadas por adelantado** (preparados con existencia) más **decoración que se hace al vender** (materiales y mano de obra que bajan al cobrar). El modelo de la sección 5 lo permite sin casos especiales.

### 7.4 Devoluciones y anulaciones

- Devolver o anular una venta con fórmula devuelve al inventario lo que bajó **según lo guardado en la línea**, como hoy hace `conPiezas` con `pz`.
- Lo preparado no vuelve a ser materiales.
- Cancelar un encargo libera lo apartado (hoy ya pasa).

---

## 8. Integración con inventario, ventas y reportes

| Dónde | Qué cambia [Propuesto] |
|---|---|
| **Inventario** | Insignia “Lleva receta” en el producto; “Preparé” junto a “Llegó”; “Te alcanza para N” calculado con los materiales; materiales con unidad de compra y de uso (compro sacos de 45 kg, uso gramos) |
| **Pedido y Cobrar** | Sin cambios para lo de un toque; la hoja de armar existente gana mano de obra y servicios; el carrito y Cobrar siguen iguales (regla del ecosistema) |
| **Órdenes y cotizaciones** | Una cotización puede llevar productos armados y paquetes; al aceptarse, pasa a orden con lo apartado |
| **Mesas** | Los platos con receta bajan sus materiales **al mandar el pedido a cocina** [Aprobado]. Si se cancela un plato, el inventario se **restaura de forma controlada**: con permiso, con motivo y en el registro de cambios; si ya se preparó, cuenta como merma [Propuesto, requiere maqueta] |
| **Comisiones** | Opcional: la mano de obra puede ir a nombre de quien la hizo si el negocio ya usa “Quién atendió” [Hoy]; no es obligatorio |
| **Reportes** | Nuevos: materiales usados en el periodo, lo producido y la merma, ganancia por producto armado, horas de mano de obra vendidas, productos que dejan menos de la meta |
| **Hoy** | “Para hacer hoy”: encargos que hay que preparar mañana con lo que falta comprar |
| **Compras** | Lista “Te falta para los encargos de la semana” a partir de lo apartado y los mínimos |

Las ventas guardan en cada línea lo que bajó del inventario y su costo, para que reportes y devoluciones no dependan de la fórmula actual.

---

## 9. Conservar los datos y no romper lo que existe

Reglas obligatorias para cada fase:

1. **Solo agregar campos.** Ningún campo existente cambia de nombre ni de significado (`p`, `c`, `q`, `pz`, `ex`, `pl`, `cT`, `cAntes`, líneas de venta con `pz` y `c`).
2. **Migración en `migrar()`** (`js/datos.js`): valores por defecto para lo nuevo, sin tocar lo viejo. Si hace falta, subir `S.v` y probar la carga de una copia vieja.
3. **Nube:** si se crea una colección nueva (por ejemplo, producciones), se agrega a `COLS` en `js/nube.js` y, si hace falta, una migración `supabase/012_*.sql` con RLS igual que las demás. Un aparato con una versión vieja debe poder seguir sincronizando sin borrar los campos nuevos (probarlo).
4. **Ventas pasadas intocables:** nunca recalcular costos, ganancias ni totales de ventas, cierres o abonos ya guardados. La cadena de integridad de las ventas no cambia.
5. **Todo detrás de una función:** lo nuevo se enciende en Ajustes › Funciones (como `personalizados` o `mesas`); apagado, la app se ve igual que hoy. Si se enciende sola en rubros nuevos, solo para negocios creados después de una fecha de corte (como `CORTE_INVENTARIO`).
6. **Copias:** antes de una migración que toque datos, se guarda una copia “antes de”, como ya hace la app al restaurar.
7. **Venezuela aislada:** lo de BCV y tasa propia solo por las funciones que ya existen; nada nuevo que dependa de dos monedas para funcionar.
8. **Volver atrás:** cada fase debe poder apagarse sin perder lo que se registró con ella.

---

## 10. Inteligencia financiera por etapas

De lo más útil y seguro a lo más ambicioso. Cada nivel usa solo datos que Orbe ya tiene.

| Nivel | Qué hace | Ejemplos |
|---|---|---|
| **1. Ver claro** | Junta lo que hoy está repartido | “Tu dinero” (sección 4), ganancia real por producto armado, gastos que se repiten |
| **2. Avisar a tiempo** | Avisos en “Para hacer hoy”, con equis y Deshacer | “El jueves no alcanza para el alquiler”, “Subió la harina: revisa 4 precios”, “Juan lleva 20 días sin abonar”, “Te quedan materiales para 2 tortas” |
| **3. Comparar y sugerir** | Contra antes y contra la meta | “Este mes ganas 8 % menos que el anterior: subieron los costos, no bajaron las ventas”, “Tu servicio X deja 12 %, el promedio deja 35 %”, precio sugerido por margen |
| **4. Predecir** | Estimados claros, siempre marcados como estimado | Venta esperada de la semana por día, cuánto comprar para los encargos, en qué fecha se acaba un producto |
| **5. Conversar** [Aprobado: etapa futura] | Preguntas en palabras: “¿Cuánto gané con las tortas en noviembre?” | Requiere un servicio de IA externo, costo por uso y reglas de privacidad; Fina ya ofrece algo así (“Nina”) [F2] |

Reglas: ninguna sugerencia cambia un precio o un dato sola (siempre con un toque del dueño); los estimados nunca se mezclan con lo cobrado; los avisos respetan permisos (la cajera no ve ganancias).

**Crédito al comercio:** Fina presta con los datos de su sistema [F3]. **Queda fuera del alcance actual** [Aprobado, 5 dic 2026].

---

## 11. Pruebas, seguridad, experiencia y documentación

### 11.1 Pruebas

- Cada fase trae su prueba en `pruebas/` con el estilo de las que existen (Playwright, `PC=1` para computadora), por ejemplo `pruebas/costos.js`, `pruebas/produccion.js`, `pruebas/flujo.js`.
- **Casos de dinero obligatorios:** costo con y sin tasa propia; costo con `costoDolar`; preparar → vender → devolver; encargo → apartar → cancelar; venta vieja de Personalizados sigue igual después de la migración; flujo de caja con cuotas atrasadas, gastos repetidos, fiado con fecha (probable) y fiado sin fecha (no entra en ningún día); los tres niveles nunca se suman entre sí; vender sin material suficiente pide autorización y queda en el registro; plato de mesa mandado a cocina y cancelado restaura el inventario solo con permiso.
- **Pruebas de cálculo puras** (sin navegador) para `flujo()` y el costo de una fórmula.
- Antes de decir que funciona: `python3 -m http.server 8765` + `node pruebas/barrido.js` (en dos mitades) + las pruebas de la fase. Pruebas largas: en la nube (decidido el 27 nov 2026).
- Revisar descuadres (`pruebas/descuadres.js`) y teclado (`pruebas/teclado.js`) en cada pantalla nueva.

### 11.2 Seguridad

- Costos, márgenes y flujo de caja solo con el permiso de **ganancias** [Hoy]; “Preparé” y la merma con un permiso nuevo (por defecto, dueño y encargado).
- Cambiar una fórmula o el costo de un trabajo queda en el registro de cambios.
- Seguir sin material suficiente y restaurar el inventario de un plato cancelado en Mesas piden autorización explícita (alguien con permiso) y quedan en el registro de cambios.
- “Preparé” y la merma mueven inventario de valor: **sin Deshacer**, con corrección visible (como “Llegó”).
- Toda colección nueva en Supabase con RLS y `puede_escribir`, como dice `docs/SEGURIDAD.md`; los aparatos del equipo no pueden cambiar fórmulas si su rol no lo permite.
- Si se agrega IA (nivel 5): ningún dato del negocio sale sin aviso y permiso explícito del dueño.

### 11.3 Experiencia

- **Maqueta primero** para: “Lo que lleva”, “Preparé”, “Tu dinero” y paquetes.
- Lo de siempre: textos de una línea, fichas en vez de listas, nada nativo, sin líneas entre filas, comillas “ ”, botones solos centrados, toque de 44 px, modo oscuro.
- Guía en vivo (`js/guia.js`) para crear la primera fórmula y para “Preparé”; ayuda “?” en cada pantalla nueva; tutorial nuevo en Tutoriales.
- Frase viva (`Frase`) en la pantalla “Tu dinero”.
- Empezar con lo mínimo: una fórmula se puede crear con un solo material; la mano de obra y la merma son opcionales.

### 11.4 Documentación

- Al cerrar cada fase: actualizar `docs/CONTEXTO.md` (qué se hizo, piezas, prueba), las ayudas en `js/ayuda.js` y este plan (marcar la fase como hecha).
- Si cambia una regla de diseño, actualizar `docs/ESTILO.md`.
- Mensajes de commit en español y `VERSION` de `sw.js` subida en cada cambio de la app.

---

## 12. Hoja de ruta por fases

Cada fase = maqueta (si es diseño grande) → sí del dueño → PR propio → pruebas → sí para fusionar.

| Fase | Contenido | Depende de |
|---|---|---|
| **0. Plan** | Este documento | — |
| **1. Gastos que se repiten + por cobrar y por pagar de la semana** | Primer paso del flujo de caja, pequeño y útil ya | — |
| **2. “Tu dinero” (flujo 7 y 30 días)** | Tarjeta en Hoy y pantalla propia, motor `flujo()`, tres niveles (seguro, probable, estimado), semáforo, fecha opcional en el fiado | 1 |
| **3. Mano de obra y servicios en Personalizados** | Trabajos con costo fijo o por tiempo, servicios en la hoja de armar, costo completo | — |
| **4. Fórmulas (“Lo que lleva”) en cualquier producto** | Materiales con unidad y merma, costo y margen automáticos, “Cuidar precios” con productos armados | 3 |
| **5. Preparar por adelantado** | “Preparé”, existencia del preparado, costo del lote, merma de producción, reportes de producción | 4 |
| **6. Paquetes de servicios** | Tipo paquete, venta y agenda | 3 |
| **7. Avisos inteligentes (nivel 2 y 3)** | Avisos en “Para hacer hoy”, comparaciones y sugerencias | 2, 4 |
| **8. Saldo por cuenta y conciliación** | Saldo por forma de pago, base para conciliar | 2 |
| **9. Predicción (nivel 4)** | Venta esperada, compras sugeridas | 7 |

**Orden aprobado (5 dic 2026):** primero flujo de caja (fases 1 y 2), después costos y productos preparados (fases 3, 4 y 5). Las fases 6, 7, 8 y 9 se ordenan después, según lo que pidan los clientes. La IA conversacional queda para una etapa futura y el crédito al comercio, fuera del alcance.

---

## 13. Decisiones del dueño

### 13.1 Decisiones aprobadas el 5 dic 2026

Las tomó el dueño al revisar este plan. Cada una se construye igual con maqueta previa (si es diseño grande) y su sí en cada PR.

| # | Tema | Decisión | Dónde se aplica |
|---|---|---|---|
| 1 | Orden de trabajo | Primero flujo de caja (fases 1–2), después costos y productos preparados (fases 3–5) | Sección 12 |
| 2 | Nombre | “Lo que lleva” como etiqueta sencilla de los componentes | 5.2 |
| 3 | Material insuficiente | Advertir y permitir seguir solo con autorización explícita | 7.1 |
| 4 | Mano de obra | Costo por trabajo, o por tiempo cuando corresponda; sin exigir gestión de empleados | 5.2, 6.1 |
| 5 | Gastos del local | Reparto de costos indirectos como opción avanzada, apagada, sin obligar a configurarla | 6.3 |
| 6 | Mesas | Los materiales bajan al mandar el pedido a cocina; cancelaciones con restauración controlada del inventario | 8 |
| 7 | “Tu dinero” | Tarjeta resumida en Hoy y pantalla propia con el detalle | 4.2, 4.6 |
| 8 | Fiado | Fecha de vencimiento opcional al registrar la deuda; nunca inventarla | 4.3, 4.4 |
| 9 | IA y crédito | IA conversacional para una etapa futura; crédito al comercio fuera del alcance actual | 10 |
| 10 | Panitas | panitas.app como competidor de referencia | 3.1 |
| 11 | Facturación fiscal | Prioridad de investigación estratégica; no se construye hasta definir requisitos legales e integraciones por país | 3.4 |
| — | Previsión de dinero | Tres niveles siempre separados: seguro, probable y estimado | 4.3 |

### 13.2 Decisiones aprobadas antes (se conservan)

Vienen de `docs/CONTEXTO.md`, `docs/ESTILO.md` y las reglas del dueño; este plan no las cambia:

- Un solo ecosistema: lo que hace lo mismo se ve igual (1 dic 2026).
- Textos cortos y concretos; lo poco usado en “Más opciones”; lo largo en el “?”.
- El teclado nunca se abre solo; nada nativo del teléfono; animaciones fluidas; sin líneas entre filas; comillas “ ”.
- Deshacer solo en lo que no mueve dinero.
- Maqueta antes de un cambio grande de diseño.
- BCV y tasa propia aislados para Venezuela, porque la app irá a otros países (1 dic 2026).
- Abonos de órdenes y apartados y pagos de cuotas cuentan el día en que se cobran (v178 y v182).
- Margen meta de 30 % en “Cuidar precios”, que el negocio puede cambiar.
- Inventario encendido de fábrica en los rubros nuevos (v176).
- Cada PR necesita su propio sí para fusionarse; las pruebas largas corren en la nube (27 nov 2026).

### 13.3 Por evaluar (el dueño pidió estudiarlo, sin decidir cómo)

- Nombres según el rubro para “Lo que lleva” (por ejemplo, “Receta” o “Lo que incluye”), solo si no complican la interfaz.
- Un ajuste para controlar si se permite vender sin material suficiente.
- Requisitos legales e integraciones de la facturación fiscal en cada país.

### 13.4 Propuestas que siguen sin aprobar

Todo lo marcado [Propuesto] en las secciones 4 a 12. Entre lo más importante: gastos que se repiten, saldo por cuenta, motor `flujo()`, “Preparé” y merma, paquetes de servicios, avisos inteligentes, cómo se autoriza seguir sin material (quién y con qué) y qué pasa con un plato cancelado que ya se preparó. Cada una necesita maqueta o su sí antes de construirse.

---

## 14. Fuentes

Consultadas el 5 dic 2026. Lo que dicen es lo que publica cada empresa o medio; no se probaron los productos.

- **[F1]** Bloomberg Línea, “Una startup venezolana logró importante ronda de inversión al levantar US$1 millón para expansión” (24 ago 2026): https://www.bloomberglinea.com/latinoamerica/venezuela/una-startup-venezolana-logro-importante-ronda-de-inversion-al-levantar-us1-millon-para-expansion/
- **[F2]** Fina, sitio oficial: https://www.finapartner.com/
- **[F3]** Arepa Tecnológica, “Fina lanza Fina Presta: préstamos de hasta 3.000 dólares para comercios que usan su sistema” (oct 2026): https://arepatecnologica.com/fina-presta-prestamos-comercios-pymes/ · también https://www.finapartner.com/fina-presta/
- **[F4]** Panitas, sitio oficial: https://panitas.app/
- **[F5]** Clarito, sitio oficial: https://clarito.app/
- **[F6]** Clarito, planes y precios: https://clarito.app/precios
- **[F7]** Profit Plus (Softech), sitio oficial: https://www.miprofit.com/
- **[F8]** Asisteca (distribuidor), “Sistema Profit Plus: soporte e implementación”: https://asisteca.com/sistema-profit-plus-soporte-e-implementacion/
- **[F9]** Valery, sitio oficial: https://valery.com/
- **[F10]** Valery Estándar: https://www.valery.com/valery-estandar.html

Para la parte de Orbe: el código de este repositorio (rama `claude/nice-davinci-3ovhvv`, v182) y `docs/CONTEXTO.md`.
