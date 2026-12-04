// Rubros: el tipo exacto de negocio (barbería, ferretería, electrodomésticos…).
// Cada rubro arma la app a su medida: qué funciones vienen encendidas, sus servicios y productos de ejemplo
// y sus grupos. Lo que no viene encendido queda en Ajustes → Funciones, listo para activarlo con un toque.
import { tipo } from './paises.js';

// Funciones que se pueden encender o apagar. g: grupo en Ajustes.
export const MODULOS = [
  { k: 'inventario', g: 'Productos', i: 'caja', n: 'Inventario y existencias', c: 'Inventario', d: 'Cuánto te queda de cada producto y qué reponer.' },
  { k: 'servicios', g: 'Productos', i: 'llave', n: 'Servicios y mano de obra', c: 'Servicios', d: 'Mano de obra, instalación o envío, con su precio.' },
  { k: 'medidas', g: 'Productos', i: 'regla', n: 'Venta por peso o medida', c: 'Peso y medida', d: 'Vende por kilo, litro o metro. Lee la etiqueta de la balanza.' },
  { k: 'variantes', g: 'Productos', i: 'capas', n: 'Tallas, colores y variantes', c: 'Variantes', d: 'Un producto en varias tallas, colores o sabores.' },
  { k: 'garantia', g: 'Productos', i: 'escudo', n: 'Garantía y número de serie', c: 'Garantía', d: 'Meses de garantía y serial en el recibo.' },
  { k: 'personalizados', g: 'Productos', i: 'armar', n: 'Personalizados', d: 'Arma productos a la medida con piezas del inventario y extras (tortas de varios pisos, arreglos, combos). El precio se sugiere solo y lo puedes cambiar; si es un encargo, las piezas quedan apartadas.' },
  { k: 'escaner', g: 'Productos', i: 'escanear', n: 'Escáner con la cámara', c: 'Escáner', d: 'Lee códigos de barras con la cámara.' },
  { k: 'compras', g: 'Productos', i: 'doc', n: 'Factura del proveedor con una foto', c: 'Factura con foto', d: 'Tomas foto a la factura del proveedor y entra al inventario.' },
  { k: 'precios', g: 'Productos', i: 'sube', n: 'Cuidar precios', c: 'Cuidar precios', d: 'Te avisa si un precio queda por debajo del costo.' },
  { k: 'agenda', g: 'Clientes y atención', i: 'calendario', n: 'Agenda de citas', c: 'Agenda', d: 'Citas por día y por persona, con recordatorio por WhatsApp.' },
  { k: 'comisiones', g: 'Clientes y atención', i: 'personas', n: 'Quién atendió y comisiones', c: 'Comisiones', d: 'Guarda quién atendió y calcula su comisión.' },
  { k: 'cotizaciones', g: 'Clientes y atención', i: 'doc', n: 'Cotizaciones y presupuestos', c: 'Cotizaciones', d: 'Precios en PDF por WhatsApp; pasan a venta si el cliente acepta.' },
  { k: 'ordenes', g: 'Clientes y atención', i: 'orden', n: 'Órdenes de trabajo y pedidos', c: 'Órdenes', d: 'Equipos o encargos con anticipo, en PDF por WhatsApp.' },
  { k: 'cuotas', g: 'Clientes y atención', i: 'calendario', n: 'Cuotas y apartados', c: 'Cuotas', d: 'Vende en cuotas o aparta un producto con un abono.' },
  { k: 'fiado', g: 'Clientes y atención', i: 'tarjeta', n: 'Fiado y cuentas por cobrar', c: 'Fiado', d: 'Vende a crédito y anota los abonos de cada cliente.' },
  { k: 'promos', g: 'Ventas y caja', i: 'porciento', n: 'Promociones', c: 'Promociones', d: '2x1, porcentajes y precio por cantidad.' },
  { k: 'mesas', g: 'Ventas y caja', i: 'mesa', n: 'Mesas y comandas', c: 'Mesas', d: 'Toma pedidos por mesa, mándalos a cocina y cobra con propina.' },
  { k: 'caja', g: 'Ventas y caja', i: 'billete', n: 'Caja con fondo y turnos', c: 'Caja y turnos', d: 'Abre la caja con un fondo y cuenta el dinero al cerrar.' }
];
const TODOS = ['inventario', 'servicios', 'medidas', 'variantes', 'escaner', 'compras', 'precios', 'promos', 'fiado', 'ordenes', 'caja'];
// Negocios creados antes de los rubros: todo lo que ya tenían sigue encendido.
const BASE = {
  tienda: TODOS, comida: TODOS, online: TODOS,
  citas: ['servicios', 'promos', 'fiado', 'ordenes', 'caja'],
  indep: ['servicios', 'promos', 'fiado', 'ordenes', 'caja']
};

// Catálogo de ejemplo: [abreviatura, nombre, precio, costo, existencia (-1: servicio), mínimo, minutos, popularidad, extra]
// extra: { u: unidad, gar: meses de garantía, vars: [nombres] }
export const RUBROS = [
  { id: 'bodega', t: 'tienda', n: 'Bodega o minimarket', i: 'tienda', c: 'vio', ex: 'Abasto, víveres, kiosco, licorería',
    kw: ['bodega', 'abasto', 'minimarket', 'mini market', 'supermerc', 'viveres', 'kiosco', 'kiosko', 'licor', 'charcuter', 'frutería', 'fruteria'],
    mods: ['inventario', 'medidas', 'escaner', 'compras', 'precios', 'promos', 'fiado', 'ordenes', 'caja'], cat: 'tienda', nombre: 'Bodega La Esquina' },
  { id: 'ferreteria', t: 'tienda', n: 'Ferretería', i: 'llave', c: 'amb', ex: 'Materiales, herramientas, electricidad, pinturas',
    kw: ['ferreter', 'construcc', 'material', 'herramient', 'tornill', 'pintura', 'electricidad', 'plomer', 'cemento', 'cerami'],
    mods: ['cotizaciones', 'inventario', 'servicios', 'medidas', 'variantes', 'escaner', 'compras', 'precios', 'fiado', 'ordenes', 'caja'], nombre: 'Ferretería El Tornillo', ventas: 18,
    cat: [['TO', 'Tornillos 1/4" x 100', 4.5, 2.6, 30, 10, 0, 7], ['CE', 'Cemento gris 42,5 kg', 9.8, 7.6, 25, 10, 0, 8], ['CA', 'Cable 12 AWG', 0.65, 0.38, 180, 50, 0, 6, { u: 'm' }],
      ['TU', 'Tubo PVC 1/2"', 3.2, 2.1, 40, 12, 0, 5], ['PI', 'Pintura de caucho (galón)', 22, 15, 12, 4, 0, 4, { vars: ['Blanco', 'Gris', 'Beige'] }], ['MA', 'Martillo 16 oz', 8.5, 5.2, 9, 3, 0, 3],
      ['CL', 'Clavos 2"', 2.4, 1.5, 35, 8, 0, 6, { u: 'kg' }], ['CR', 'Cerámica 60x60', 12.5, 8.4, 120, 30, 0, 4, { u: 'm²' }], ['LL', 'Copia de llave', 1.5, 0.3, -1, 0, 10, 5], ['MZ', 'Mezcla de pintura', 2, 0, -1, 0, 15, 2]],
    grupos: [['Construcción', ['CE', 'CR', 'TU']], ['Electricidad', ['CA']], ['Herramientas', ['MA']], ['Tornillería', ['TO', 'CL']], ['Pinturas', ['PI', 'MZ']], ['Servicios', ['LL']]] },
  { id: 'electro', t: 'tienda', n: 'Electrodomésticos', i: 'tele', c: 'azu', ex: 'Línea blanca, TV, aires, celulares',
    kw: ['electrodom', 'linea blanca', 'nevera', 'lavadora', 'televis', 'tv', 'electronic', 'celular', 'telefono', 'aire acond', 'computad', 'laptop'],
    mods: ['cotizaciones', 'inventario', 'servicios', 'variantes', 'garantia', 'escaner', 'compras', 'precios', 'promos', 'fiado', 'cuotas', 'ordenes', 'caja'], nombre: 'Electro Hogar', ventas: 6,
    cat: [['NV', 'Nevera 14 pies', 520, 410, 4, 2, 0, 3, { gar: 12 }], ['LV', 'Lavadora 12 kg', 380, 295, 5, 2, 0, 4, { gar: 12 }], ['TV', 'TV 50" 4K', 420, 330, 6, 2, 0, 5, { gar: 12 }],
      ['AA', 'Aire acondicionado 12.000 BTU', 350, 270, 3, 2, 0, 4, { gar: 12 }], ['MI', 'Microondas', 95, 68, 10, 3, 0, 6, { gar: 6 }], ['LI', 'Licuadora', 38, 25, 14, 4, 0, 7, { gar: 6, vars: ['Negra', 'Roja'] }],
      ['CF', 'Cafetera', 29, 19, 9, 3, 0, 5, { gar: 6 }], ['IN', 'Instalación de aire', 45, 10, -1, 0, 120, 3], ['EN', 'Entrega a domicilio', 8, 3, -1, 0, 0, 6]],
    grupos: [['Línea blanca', ['NV', 'LV']], ['Climatización', ['AA']], ['TV y audio', ['TV']], ['Pequeños', ['MI', 'LI', 'CF']], ['Servicios', ['IN', 'EN']]] },
  { id: 'ropa', t: 'tienda', n: 'Ropa y calzado', i: 'camisa', c: 'ros', ex: 'Boutique, zapatería, accesorios',
    kw: ['ropa', 'calzado', 'zapat', 'boutique', 'moda', 'vestido', 'lenceria', 'accesorio', 'bisuter'],
    mods: ['inventario', 'variantes', 'escaner', 'precios', 'promos', 'caja'], nombre: 'Boutique Alma', ventas: 10,
    cat: [['CM', 'Camisa manga larga', 22, 11, 0, 6, 0, 6, { vars: ['S', 'M', 'L', 'XL'] }], ['JE', 'Jean clásico', 30, 15, 0, 6, 0, 7, { vars: ['28', '30', '32', '34'] }], ['VE', 'Vestido casual', 35, 16, 0, 4, 0, 4, { vars: ['S', 'M', 'L'] }],
      ['ZA', 'Zapatos deportivos', 45, 24, 0, 4, 0, 5, { vars: ['38', '39', '40', '41', '42'] }], ['FR', 'Franela básica', 9, 4, 0, 10, 0, 9, { vars: ['S · Negro', 'M · Negro', 'L · Negro', 'S · Blanco', 'M · Blanco', 'L · Blanco', 'S · Azul', 'M · Azul', 'L · Azul'] }], ['CI', 'Cinturón de cuero', 15, 6, 18, 5, 0, 3], ['BO', 'Bolso', 28, 12, 8, 3, 0, 2]],
    grupos: [['Damas', ['VE', 'BO']], ['Caballeros', ['CM', 'CI']], ['Unisex', ['JE', 'FR']], ['Calzado', ['ZA']]] },
  { id: 'farmacia', t: 'tienda', n: 'Farmacia', i: 'pastilla', c: 'ver', ex: 'Medicinas, cuidado personal, bebés',
    kw: ['farmac', 'droguer', 'botica', 'medicin'],
    mods: ['inventario', 'servicios', 'escaner', 'compras', 'precios', 'promos', 'caja'], nombre: 'Farmacia Salud', ventas: 30,
    cat: [['AC', 'Acetaminofén 500 mg', 2.2, 1.4, 60, 20, 0, 9], ['IB', 'Ibuprofeno 400 mg', 3.1, 2, 45, 15, 0, 7], ['AL', 'Alcohol 500 ml', 2.5, 1.6, 24, 8, 0, 5], ['VC', 'Vitamina C x 30', 6.5, 4.2, 18, 6, 0, 4],
      ['PA', 'Pañales talla M x 30', 14, 10.5, 12, 5, 0, 5], ['SU', 'Suero oral', 1.8, 1.1, 30, 10, 0, 6], ['TA', 'Toma de tensión', 1, 0, -1, 0, 5, 3]],
    grupos: [['Medicinas', ['AC', 'IB', 'SU']], ['Cuidado personal', ['AL', 'VC']], ['Bebés', ['PA']], ['Servicios', ['TA']]] },
  { id: 'restaurante', t: 'comida', n: 'Restaurante o comida rápida', i: 'comida', c: 'amb', ex: 'Hamburguesas, pizzas, arepas, food truck',
    kw: ['restaur', 'comida', 'hamburgues', 'pizz', 'perro', 'arepa', 'food', 'sushi', 'pollo', 'empanad', 'parrilla', 'lunch', 'menu'],
    mods: ['inventario', 'servicios', 'promos', 'ordenes', 'caja'], conMesas: true, cat: 'comida', nombre: 'Sabor Express' },
  { id: 'panaderia', t: 'comida', n: 'Panadería o cafetería', i: 'taza', c: 'amb', ex: 'Pan, tortas por encargo, café',
    kw: ['panader', 'pasteler', 'reposter', 'cafe', 'cafeter', 'torta', 'dulce', 'postre', 'heladeri'],
    mods: ['inventario', 'servicios', 'medidas', 'personalizados', 'promos', 'ordenes', 'caja'], nuevos: ['escaner', 'compras', 'precios', 'fiado'], conMesas: true, nombre: 'Panadería La Espiga', ventas: 40,
    cat: [['PC', 'Pan canilla', 0.8, 0.35, 60, 20, 0, 9], ['PD', 'Pan dulce', 1, 0.45, 40, 15, 0, 6], ['CJ', 'Cachito de jamón', 1.5, 0.7, 30, 10, 0, 7], ['TP', 'Torta (porción)', 2.5, 1, 16, 6, 0, 4],
      ['QS', 'Queso blanco', 5.5, 4.1, 8, 3, 0, 5, { u: 'kg' }], ['CL', 'Café con leche', 1.2, 0.4, -1, 0, 0, 8], ['TE', 'Torta personalizada', 0, 0, -1, 0, 0, 0, { per: 1 }],
      ['T2', 'Torta base 2 kg', 32, 14, 2, 1, 0, 0, { pz: 1 }], ['T1', 'Torta base 1 kg', 18, 8, 6, 2, 0, 1, { pz: 1 }], ['TM', 'Torta base ½ kg', 10, 4.5, 4, 2, 0, 1, { pz: 1 }],
      ['RA', 'Relleno de arequipe', 6, 1.5, -1, 0, 0, 0, { ex: 1 }], ['FO', 'Cubierta de fondant', 15, 5, -1, 0, 0, 0, { ex: 1 }], ['FA', 'Figuras de azúcar', 10, 3, -1, 0, 0, 0, { ex: 1 }], ['LE', 'Letrero o topper', 3, 0.8, -1, 0, 0, 0, { ex: 1 }]],
    grupos: [['Panes', ['PC', 'PD', 'CJ']], ['Dulces', ['TP']], ['Tortas', ['TE', 'T2', 'T1', 'TM']], ['Extras de tortas', ['RA', 'FO', 'FA', 'LE']], ['Charcutería', ['QS']], ['Bebidas', ['CL']]] },
  { id: 'barberia', t: 'citas', n: 'Barbería', i: 'tijeras', c: 'azu', ex: 'Cortes, barba, cejas',
    kw: ['barber', 'barba', 'corte de cabello', 'cortes'],
    mods: ['servicios', 'agenda', 'comisiones', 'promos', 'caja'], nombre: 'Barbería El Estilo', ventas: 14,
    cat: [['CC', 'Corte clásico', 8, 0.5, -1, 0, 30, 9], ['CD', 'Corte degradado', 10, 0.5, -1, 0, 40, 8], ['BA', 'Arreglo de barba', 5, 0.5, -1, 0, 20, 6], ['CB', 'Corte + barba', 13, 1, -1, 0, 50, 7],
      ['CE', 'Cejas', 3, 0.2, -1, 0, 10, 3], ['NI', 'Corte niño', 6, 0.5, -1, 0, 25, 4], ['PO', 'Pomada para cabello', 9, 4.5, 14, 4, 0, 3], ['CR', 'Cera modeladora', 7, 3.2, 10, 4, 0, 2]],
    grupos: [['Cortes', ['CC', 'CD', 'NI', 'CB']], ['Barba y cejas', ['BA', 'CE']], ['Productos', ['PO', 'CR']]] },
  { id: 'salon', t: 'citas', n: 'Salón de belleza', i: 'brillo', c: 'ros', ex: 'Peluquería, uñas, spa, estética',
    kw: ['salon', 'belleza', 'peluquer', 'unas', 'manicur', 'spa', 'estetica', 'pestan', 'maquill', 'cosmet', 'nail'],
    mods: ['servicios', 'agenda', 'comisiones', 'promos', 'caja'], nombre: 'Estudio Bella', ventas: 10,
    cat: [['CP', 'Corte y peinado', 15, 1, -1, 0, 45, 7], ['TI', 'Tinte completo', 35, 9, -1, 0, 120, 4], ['MB', 'Mechas o balayage', 60, 15, -1, 0, 180, 2], ['AK', 'Alisado con keratina', 70, 18, -1, 0, 150, 2],
      ['MA', 'Manicure', 10, 1.5, -1, 0, 40, 8], ['PE', 'Pedicure', 14, 2, -1, 0, 50, 5], ['UA', 'Uñas acrílicas', 25, 5, -1, 0, 90, 5], ['CJ', 'Cejas y pestañas', 8, 1, -1, 0, 30, 4], ['SH', 'Shampoo profesional', 12, 6.5, 10, 3, 0, 2]],
    grupos: [['Cabello', ['CP', 'TI', 'MB', 'AK']], ['Uñas', ['MA', 'PE', 'UA']], ['Rostro', ['CJ']], ['Productos', ['SH']]] },
  { id: 'taller', t: 'citas', n: 'Taller o servicio técnico', i: 'auto', c: 'vio', ex: 'Mecánica, motos, celulares, computadoras',
    kw: ['taller', 'repuesto', 'autoparte', 'mecanic', 'moto', 'carro', 'vehicul', 'reparac', 'servicio tecnico', 'tecnico', 'latoner', 'cauchera', 'lubricentro'],
    mods: ['cotizaciones', 'inventario', 'servicios', 'medidas', 'garantia', 'compras', 'precios', 'comisiones', 'fiado', 'ordenes', 'caja'], nombre: 'Taller El Pistón', ventas: 7,
    cat: [['CA', 'Cambio de aceite (mano de obra)', 10, 0, -1, 0, 40, 8], ['AF', 'Aceite 15W40', 6, 4, 40, 12, 0, 8, { u: 'l' }], ['FI', 'Filtro de aceite', 7, 4.5, 15, 5, 0, 7], ['PF', 'Pastillas de freno', 28, 18, 8, 4, 0, 4],
      ['AB', 'Alineación y balanceo', 20, 2, -1, 0, 60, 5], ['DI', 'Diagnóstico con escáner', 15, 0, -1, 0, 30, 4], ['BT', 'Batería 12 V', 95, 72, 4, 2, 0, 2, { gar: 12 }]],
    grupos: [['Mano de obra', ['CA', 'AB', 'DI']], ['Lubricantes', ['AF', 'FI']], ['Repuestos', ['PF', 'BT']]] },
  { id: 'online', t: 'online', n: 'Venta en línea', i: 'online', c: 'ros', ex: 'Instagram, WhatsApp o TikTok, con envíos',
    kw: ['online', 'en linea', 'instagram', 'tiktok', 'whatsapp', 'envio', 'tienda virtual', 'emprendimiento', 'catalogo'],
    mods: ['inventario', 'servicios', 'variantes', 'promos', 'ordenes'], cat: 'online', nombre: 'Estampa Store' },
  { id: 'indep', t: 'indep', n: 'Independiente', i: 'indep', c: 'azu', ex: 'Diseño, fotos, clases, consultoría',
    kw: ['disen', 'fotograf', 'clase', 'profesor', 'consult', 'asesor', 'freelance', 'abogad', 'contador', 'psicolog', 'entrenador', 'nutricion'],
    mods: ['cotizaciones', 'servicios', 'agenda', 'fiado', 'ordenes'], cat: 'indep', nombre: 'Ana Ruiz Estudio' },
  // Neutral: para cualquier negocio de servicios que no está en la lista. Trae inventario por si venden
  // algún producto, y lo que usa quien atiende clientes: servicios, citas, presupuestos y trabajos por entregar.
  { id: 'servicio', t: 'citas', n: 'Otro servicio', i: 'orden', c: 'ver', ex: 'Lavandería, limpieza, eventos, fletes',
    kw: ['servicio', 'lavander', 'tintorer', 'limpieza', 'fumiga', 'mudanz', 'flete', 'evento', 'decorac', 'alquiler', 'imprent', 'agencia', 'academ', 'gimnas', 'transport', 'jardin', 'autolavado', 'lavado', 'turism', 'encomiend', 'cerrajer', 'refrigerac', 'vigilanc', 'mantenim'],
    mods: ['inventario', 'servicios', 'agenda', 'cotizaciones', 'ordenes', 'fiado', 'caja'], nombre: 'Servicios del Valle', ventas: 6,
    cat: [['SB', 'Servicio básico', 10, 2, -1, 0, 60, 8], ['SC', 'Servicio completo', 25, 5, -1, 0, 120, 6], ['SU', 'Servicio urgente', 30, 5, -1, 0, 60, 2],
      ['HT', 'Hora de trabajo', 12, 0, -1, 0, 60, 6], ['VD', 'Visita a domicilio', 15, 3, -1, 0, 60, 5], ['TR', 'Traslado', 5, 2, -1, 0, 0, 4]],
    grupos: [['Servicios', ['SB', 'SC', 'SU', 'HT']], ['A domicilio', ['VD', 'TR']]] }
];
export const rubro = id => RUBROS.find(r => r.id === id) || null;

// Busca el rubro por lo que la persona escribe (“tengo una barbería”, “vendo neveras”…).
const plano = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export function adivinarRubro(texto) {
  const t = plano(texto).trim(); if (t.length < 3) return [];
  const palabras = t.split(/[^a-z0-9ñ]+/).filter(w => w.length >= 4);
  return RUBROS.map(r => {
    let p = plano(r.n).includes(t) ? 6 : 0;
    r.kw.forEach(k => {
      if (t.includes(k)) p += k.length;
      // Palabras a medio escribir o con otra terminación: “barb”, “bodeguita”, “peluquería”.
      else if (palabras.some(w => k.startsWith(w) || (k.length >= 5 && w.startsWith(k.slice(0, 5))))) p += Math.min(k.length, 5) * 0.8;
    });
    return { r, p };
  }).filter(x => x.p > 0).sort((a, b) => b.p - a.p).map(x => x.r);
}

// Funciones encendidas de un negocio: las del rubro (o las de antes) más lo que la persona cambió.
// “nuevos”: funciones que el rubro trae encendidas de fábrica desde el 1 dic 2026 (pedido del dueño, como la maqueta).
// Solo para negocios creados desde entonces: los que ya existían siguen igual.
const CORTE_NUEVOS = Date.UTC(2026, 11, 1, 14, 30), CORTE_INVENTARIO = Date.UTC(2026, 11, 4, 21, 30);
const CORTE_MESAS = Date.UTC(2026, 11, 4, 21, 0);
export function modulosDe(neg) {
  const r = rubro(neg && neg.rubro), base0 = r ? r.mods : (BASE[(neg && neg.tipo) || 'tienda'] || TODOS);
  let base = r && r.nuevos && !(neg && neg.creado && neg.creado < CORTE_NUEVOS) ? base0.concat(r.nuevos) : base0;
  // Inventario encendido de fábrica en todos los rubros (pedido del dueño, 4 dic 2026), por si venden algún producto.
  // Solo para negocios nuevos: los que ya existían siguen como estaban.
  if (r && !base.includes('inventario') && !(neg && neg.creado && neg.creado < CORTE_INVENTARIO)) base = ['inventario'].concat(base);
  // Mesas y comandas: encendida de fábrica en restaurante y panadería o cafetería, solo en negocios creados desde que salió
  // (4 dic 2026). Los que ya existían la encienden en Ajustes › Funciones si la quieren.
  if (r && r.conMesas && !(neg && neg.creado && neg.creado < CORTE_MESAS)) base = base.concat(['mesas']);
  const m = {}; MODULOS.forEach(x => { m[x.k] = base.includes(x.k); });
  return Object.assign(m, (neg && neg.mods) || {});
}
// El tipo con el que trabaja la app (T): el tipo base más el rubro y sus funciones.
export function tipoNegocio(neg) {
  const b = tipo(neg && neg.tipo), r = rubro(neg && neg.rubro), mods = modulosDe(neg);
  return Object.assign({}, b, { base: b.n, rubro: r ? r.id : '', n: r ? r.n : b.n, icono: r ? r.i : b.id, mods, mod: k => !!mods[k], inv: !!mods.inventario });
}
