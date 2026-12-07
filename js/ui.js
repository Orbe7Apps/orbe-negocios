// Piezas compartidas de la interfaz.
import { html, useState, useEffect, useRef } from './lib/preact-htm.js';
import { useApp } from './ctx.js';

export const ICONOS = {
  dividir: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 3v18',
  persona: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4 4-6 8-6s7 2 8 6',
  clienteMas: 'M9 12a4 4 0 100-8 4 4 0 000 8zM2 21c1-4 3-6 7-6s6 2 7 6M19 8v6M16 11h6',
  escanear: 'M3 7V5a2 2 0 012-2h2M17 3h2a2 2 0 012 2v2M21 17v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2M7 8v8M10 8v8M13 8v5M13 15v1M16.5 8v8',
  tijeras: 'M6 9a3 3 0 100-6 3 3 0 000 6zM6 21a3 3 0 100-6 3 3 0 000 6zM20 4L8.12 15.88M14.47 14.48L20 20M8.12 8.12L12 12',
  llave: 'M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z',
  regla: 'M21.3 15.3a2.4 2.4 0 010 3.4l-2.6 2.6a2.4 2.4 0 01-3.4 0L2.7 8.7a2.41 2.41 0 010-3.4l2.6-2.6a2.41 2.41 0 013.4 0zM14.5 12.5l2-2M11.5 9.5l2-2M8.5 6.5l2-2M17.5 15.5l2-2',
  capas: 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
  armar: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z',
  tele: 'M4 7h16a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V8a1 1 0 011-1zM17 2l-5 5-5-5',
  pastilla: 'M10.5 20.5l10-10a4.95 4.95 0 10-7-7l-10 10a4.95 4.95 0 107 7zM8.5 8.5l7 7',
  camisa: 'M20.38 3.46L16 2a4 4 0 01-8 0L3.62 3.46a2 2 0 00-1.34 2.23l.58 3.47a1 1 0 00.99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 002-2V10h2.15a1 1 0 00.99-.84l.58-3.47a2 2 0 00-1.34-2.23z',
  taza: 'M17 8h1a4 4 0 110 8h-1M3 8h14v9a4 4 0 01-4 4H7a4 4 0 01-4-4zM6 2v2M10 2v2M14 2v2',
  auto: 'M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 002 12v4c0 .6.4 1 1 1h2M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4zM9 17h6',
  brillo: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  pan: 'M5 11a4 4 0 01-1-7.87A4 4 0 0112 3a4 4 0 018 0 4 4 0 01-1 7.87V19a2 2 0 01-2 2H7a2 2 0 01-2-2zM9 13v4M15 13v4',
  inicio: 'M3 12l9-8 9 8M5 10v10h14V10',
  carrito: 'M4 5h2l2.4 10h9.2L20 8H7M10 20h.01M17 20h.01',
  personas: 'M16 20v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 10a4 4 0 100-8 4 4 0 000 8zM22 20v-2a4 4 0 00-3-3.9M16 2.1a4 4 0 010 7.8',
  deshacer: 'M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 010 11H11',
  lapiz: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z',
  orden: 'M9 3h6v3H9zM8 4.5H6a1 1 0 00-1 1V20a1 1 0 001 1h12a1 1 0 001-1V5.5a1 1 0 00-1-1h-2M9 11h6M9 15h6M9 19h3',
  camara: 'M3 8a2 2 0 012-2h2.2l1.4-2h6.8l1.4 2H19a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2zM12 17a4 4 0 100-8 4 4 0 000 8z',
  linterna: 'M8 2h8v4l-2 4v11a1 1 0 01-1 1h-2a1 1 0 01-1-1V10L8 6zM12 13v2',
  texto: 'M4 7V5h16v2M9 19h6M12 5v14',
  subir: 'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12',
  caja: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8',
  lista: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  grilla: 'M5 3h3a2 2 0 012 2v3a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zM16 3h3a2 2 0 012 2v3a2 2 0 01-2 2h-3a2 2 0 01-2-2V5a2 2 0 012-2zM5 14h3a2 2 0 012 2v3a2 2 0 01-2 2H5a2 2 0 01-2-2v-3a2 2 0 012-2zM16 14h3a2 2 0 012 2v3a2 2 0 01-2 2h-3a2 2 0 01-2-2v-3a2 2 0 012-2z',
  mas: 'M5 12h.01M12 12h.01M19 12h.01',
  campana: 'M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0',
  candado: 'M5 11h14v10H5zM8 11V7a4 4 0 018 0v4',
  sube: 'M3 17l6-6 4 4 8-8M14 7h7v7',
  dinero: 'M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6',
  calendario: 'M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z',
  wifi: 'M2 8.8a15 15 0 0120 0M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0M12 20h.01',
  guardar: 'M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2zM17 21v-8H7v8M7 3v5h8',
  mundo: 'M12 22a10 10 0 100-20 10 10 0 000 20zM2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20',
  tarjeta: 'M2 5h20v14H2zM2 10h20',
  porciento: 'M19 5L5 19M6.5 9a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM17.5 20a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  gorro: 'M22 9 12 4 2 9l10 5 10-5zM6 11v5c1.7 1.6 3.8 2.5 6 2.5s4.3-.9 6-2.5v-5M22 9v6',
  escudo: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  doc: 'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M8 13h8M8 17h5',
  grafico: 'M3 3v18h18M7 14l4-4 4 4 5-6',
  edificio: 'M3 21h18M5 21V5a2 2 0 012-2h6a2 2 0 012 2v16M15 9h4a2 2 0 012 2v10M9 7h2M9 11h2M9 15h2',
  tienda: 'M3 9l1.5-5h15L21 9M3 9h18M4 9v11h16V9M9 20v-6h6v6',
  comida: 'M7 2v9M4 2v5a3 3 0 006 0V2M7 11v11M17 2c-2 2-3 4-3 7 0 2 1 3 3 3v10',
  mesa: 'M3 8h18M6 8l-1.5 12M18 8l1.5 12M7.5 13h9',
  cocina: 'M4 11h16v5a4 4 0 01-4 4H8a4 4 0 01-4-4zM2 11h20M9 7c0-1 1-1.5 1-3M14 7c0-1 1-1.5 1-3',
  bolsa: 'M6 8h12l-1 12H7L6 8zM9 8a3 3 0 016 0',
  puntos: 'M5 12h.01M12 12h.01M19 12h.01',
  citas: 'M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z',
  online: 'M6 7h12l1 14H5L6 7zM9 7a3 3 0 016 0',
  indep: 'M3 7h18v13H3zM8 7V5a2 2 0 012-2h4a2 2 0 012 2v2M3 13h18',
  check: 'M5 12l5 5L20 7',
  cerrar: 'M6 6l12 12M18 6L6 18',
  abajo: 'M6 9l6 6 6-6',
  atras: 'M15 18l-6-6 6-6',
  salir: 'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9',
  info: 'M12 22a10 10 0 100-20 10 10 0 000 20zM12 16v-5M12 8h.01',
  refrescar: 'M21 12a9 9 0 01-15.5 6.2L3 16M3 12a9 9 0 0115.5-6.2L21 8M21 3v5h-5M3 21v-5h5',
  sig: 'M9 18l6-6-6-6',
  mas1: 'M12 5v14M5 12h14',
  menos1: 'M5 12h14',
  buscar: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3',
  codigo: 'M3 7V5a2 2 0 012-2h2M17 3h2a2 2 0 012 2v2M21 17v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2M7 8v8M11 8v8M15 8v8M18 8v8',
  sol: 'M12 17a5 5 0 100-10 5 5 0 000 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  descarga: 'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3',
  alerta: 'M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z',
  basura: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6',
  billete: 'M2 6h20v12H2zM12 15a3 3 0 100-6 3 3 0 000 6zM6 9v.01M18 15v.01',
  movil: 'M7 2h10a1 1 0 011 1v18a1 1 0 01-1 1H7a1 1 0 01-1-1V3a1 1 0 011-1zM11 18h2',
  transfer: 'M17 3l4 4-4 4M21 7H9M7 21l-4-4 4-4M3 17h12',
  cripto: 'M12 22a10 10 0 100-20 10 10 0 000 20zM8 8h8M12 8v9',
  reloj: 'M12 22a10 10 0 100-20 10 10 0 000 20zM12 6v6l4 2',
  casa: 'M4 11l8-7 8 7v9H4zM10 20v-5h4v5',
  rayo: 'M13 3L5 13h6l-1 8 8-10h-6z',
  bus: 'M5 4h14v13H5zM5 11h14M8 20v-3M16 20v-3',
  etiqueta: 'M20 12l-8 8-9-9V4h7zM7.5 7.5h.01',
  ajustes: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z'
};

// Íconos del rediseño 2026: línea más fina con un relleno suave. Si un nombre está aquí, se usa este dibujo; si no, el trazo de ICONOS.
export const ICONOS_NUEVOS = {
 "pan2": "<g class=\"f\"><path d=\"M4 12.5C4 8.4 7.6 6 12 6s8 2.4 8 6.5V17a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17z\"/></g><path d=\"M4 12.5C4 8.4 7.6 6 12 6s8 2.4 8 6.5V17a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17z\"/><path d=\"M9 9.5l-1 2.5M13 9l-1 2.5M17 9.5l-1 2.5\"/>",
 "torta": "<g class=\"f\"><path d=\"M5 12.5h14V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19z\"/></g><path d=\"M5 12.5h14V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19z\"/><path d=\"M5 16c1.2.8 2.3.8 3.5 0s2.3-.8 3.5 0 2.3.8 3.5 0 2.3-.8 3.5 0M12 12.5V9M12 6.5c-.8-.7-.8-1.7 0-3 .8 1.3.8 2.3 0 3z\"/>",
 "queso": "<g class=\"f\"><path d=\"M3.5 11h17v7.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z\"/></g><path d=\"M3.5 11h17v7.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z\"/><path d=\"M3.5 11 15 5l5.5 6\"/><circle cx=\"9\" cy=\"15.5\" r=\"1.2\"/><circle cx=\"15\" cy=\"14.5\" r=\".9\"/>",
 "cafe": "<g class=\"f\"><path d=\"M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z\"/></g><path d=\"M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z\"/><path d=\"M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5c-.6.8-.6 1.7 0 2.5M12 3.5c-.6.8-.6 1.7 0 2.5\"/>",
 "botella": "<g class=\"f\"><path d=\"M9 9.5c0-1.2 1-2 1-3.5V3.5h4V6c0 1.5 1 2.3 1 3.5V19a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 19z\"/></g><path d=\"M9 9.5c0-1.2 1-2 1-3.5V3.5h4V6c0 1.5 1 2.3 1 3.5V19a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 19z\"/><path d=\"M9 13h6\"/>",
 "libro": "<g class=\"f\"><path d=\"M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z\"/></g><path d=\"M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z\"/><path d=\"M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z\"/>",
 "imprimir": "<path d=\"M7 9V4.5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1V9\"/><g class=\"f\"><rect x=\"3.5\" y=\"9\" width=\"17\" height=\"8\" rx=\"2\"/></g><rect x=\"3.5\" y=\"9\" width=\"17\" height=\"8\" rx=\"2\"/><path d=\"M7 14h10v6.5H7z\"/>",
 "whatsapp": "<g class=\"f\"><path d=\"M12 4c4.7 0 8.5 3.3 8.5 7.5S16.7 19 12 19c-1 0-2-.1-2.9-.4L4.5 20l1.2-3.6a7 7 0 0 1-2.2-4.9C3.5 7.3 7.3 4 12 4z\"/></g><path d=\"M12 4c4.7 0 8.5 3.3 8.5 7.5S16.7 19 12 19c-1 0-2-.1-2.9-.4L4.5 20l1.2-3.6a7 7 0 0 1-2.2-4.9C3.5 7.3 7.3 4 12 4z\"/>",
 "inicio": "<g class=\"f\"><path d=\"M5.5 9.8 12 4.5l6.5 5.3V19a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19z\"/></g><path d=\"M5.5 9.8 12 4.5l6.5 5.3V19a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19z\"/><path d=\"M3.5 11.4 12 4.5l8.5 6.9M10 20.5V16h4v4.5\"/>",
 "carrito": "<g class=\"f\"><path d=\"M5 8h14l-1 11.6a1.5 1.5 0 0 1-1.5 1.4h-9A1.5 1.5 0 0 1 6 19.6z\"/></g><path d=\"M5 8h14l-1 11.6a1.5 1.5 0 0 1-1.5 1.4h-9A1.5 1.5 0 0 1 6 19.6z\"/><path d=\"M9 10V7a3 3 0 0 1 6 0v3\"/>",
 "caja": "<g class=\"f\"><path d=\"M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z\"/></g><path d=\"M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z\"/><path d=\"m4 8.5 8 4.5 8-4.5M12 13v7\"/>",
 "mas": "<circle cx=\"5.5\" cy=\"12\" r=\"1.7\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"12\" cy=\"12\" r=\"1.7\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"18.5\" cy=\"12\" r=\"1.7\" fill=\"currentColor\" stroke=\"none\"/>",
 "buscar": "<g class=\"f\"><circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/></g><circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"m15.5 15.5 4.5 4.5\"/>",
 "persona": "<g class=\"f\"><circle cx=\"12\" cy=\"8.5\" r=\"3.8\"/></g><circle cx=\"12\" cy=\"8.5\" r=\"3.8\"/><path d=\"M5 20c.8-3.4 3.6-5.5 7-5.5s6.2 2.1 7 5.5\"/>",
 "personas": "<g class=\"f\"><circle cx=\"9\" cy=\"9\" r=\"3.3\"/></g><circle cx=\"9\" cy=\"9\" r=\"3.3\"/><path d=\"M3 19.5c.6-3 3-4.8 6-4.8s5.4 1.8 6 4.8M15.5 5.8a3.2 3.2 0 0 1 0 6.4M17.5 14.9c1.8.6 3 2.2 3.5 4.6\"/>",
 "orden": "<g class=\"f\"><rect x=\"5\" y=\"4.5\" width=\"14\" height=\"16\" rx=\"2.5\"/></g><rect x=\"5\" y=\"4.5\" width=\"14\" height=\"16\" rx=\"2.5\"/><path d=\"M9 4.5V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v.5M9 10.5h6M9 14.5h4\"/>",
 "doc": "<g class=\"f\"><path d=\"M7 3h6.5L19 8.5V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z\"/></g><path d=\"M7 3h6.5L19 8.5V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z\"/><path d=\"M13 3v5.5h6M9 13h6M9 17h4\"/>",
 "calendario": "<g class=\"f\"><rect x=\"4\" y=\"5\" width=\"16\" height=\"15.5\" rx=\"2.5\"/></g><rect x=\"4\" y=\"5\" width=\"16\" height=\"15.5\" rx=\"2.5\"/><path d=\"M4 10h16M8.5 3v4M15.5 3v4\"/>",
 "citas": "<g class=\"f\"><rect x=\"4\" y=\"5\" width=\"16\" height=\"15.5\" rx=\"2.5\"/></g><rect x=\"4\" y=\"5\" width=\"16\" height=\"15.5\" rx=\"2.5\"/><path d=\"M4 10h16M8.5 3v4M15.5 3v4\"/>",
 "grafico": "<g class=\"f\"><rect x=\"4\" y=\"11\" width=\"4\" height=\"9\" rx=\"1.5\"/><rect x=\"16\" y=\"14\" width=\"4\" height=\"6\" rx=\"1.5\"/></g><rect x=\"4\" y=\"11\" width=\"4\" height=\"9\" rx=\"1.5\"/><rect x=\"16\" y=\"14\" width=\"4\" height=\"6\" rx=\"1.5\"/><rect x=\"10\" y=\"4\" width=\"4\" height=\"16\" rx=\"1.5\"/>",
 "escudo": "<g class=\"f\"><path d=\"M12 3.5 5 6v5.5c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6z\"/></g><path d=\"M12 3.5 5 6v5.5c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6z\"/><path d=\"m9.2 12 2 2 3.8-3.8\"/>",
 "billete": "<g class=\"f\"><rect x=\"3\" y=\"6.5\" width=\"18\" height=\"11\" rx=\"2.5\"/></g><rect x=\"3\" y=\"6.5\" width=\"18\" height=\"11\" rx=\"2.5\"/><circle cx=\"12\" cy=\"12\" r=\"2.3\"/><path d=\"M6.5 12h.01M17.5 12h.01\"/>",
 "tienda": "<g class=\"f\"><path d=\"M5 10.8V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-8.2\"/></g><path d=\"M5 10.8V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-8.2\"/><path d=\"M3.6 9.3 5.2 4.6A1 1 0 0 1 6.1 4h11.8a1 1 0 0 1 .9.6l1.6 4.7a2.6 2.6 0 0 1-4.6 1.8 2.6 2.6 0 0 1-3.8 0 2.6 2.6 0 0 1-3.8 0 2.6 2.6 0 0 1-4.6-1.8zM10 20.5V16h4v4.5\"/>",
 "etiqueta": "<g class=\"f\"><path d=\"M3.5 11.3V5A1.5 1.5 0 0 1 5 3.5h6.3a1.5 1.5 0 0 1 1 .4l8 8a1.5 1.5 0 0 1 0 2.2l-6.2 6.2a1.5 1.5 0 0 1-2.2 0l-8-8a1.5 1.5 0 0 1-.4-1z\"/></g><path d=\"M3.5 11.3V5A1.5 1.5 0 0 1 5 3.5h6.3a1.5 1.5 0 0 1 1 .4l8 8a1.5 1.5 0 0 1 0 2.2l-6.2 6.2a1.5 1.5 0 0 1-2.2 0l-8-8a1.5 1.5 0 0 1-.4-1z\"/><circle cx=\"8\" cy=\"8\" r=\"1.3\" fill=\"currentColor\" stroke=\"none\"/>",
 "basura": "<g class=\"f\"><path d=\"M6.5 7.5h11l-.9 11.6a1.5 1.5 0 0 1-1.5 1.4H8.9a1.5 1.5 0 0 1-1.5-1.4z\"/></g><path d=\"M6.5 7.5h11l-.9 11.6a1.5 1.5 0 0 1-1.5 1.4H8.9a1.5 1.5 0 0 1-1.5-1.4z\"/><path d=\"M4.5 7.5h15M9.5 7.5V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2.5\"/>",
 "lapiz": "<g class=\"f\"><path d=\"M5 19l1-4 9.5-9.5a2.1 2.1 0 0 1 3 3L9 18z\"/></g><path d=\"M5 19l1-4 9.5-9.5a2.1 2.1 0 0 1 3 3L9 18z\"/><path d=\"M14 7l3 3\"/>",
 "armar": "<g class=\"f\"><path d=\"M5 19l1-4 9.5-9.5a2.1 2.1 0 0 1 3 3L9 18z\"/></g><path d=\"M5 19l1-4 9.5-9.5a2.1 2.1 0 0 1 3 3L9 18z\"/><path d=\"M14 7l3 3\"/>",
 "ajustes": "<path d=\"M4 7h8.8M17.2 7H20M4 17h2.8M11.2 17H20\"/><g class=\"f\"><circle cx=\"15\" cy=\"7\" r=\"2.2\"/><circle cx=\"9\" cy=\"17\" r=\"2.2\"/></g><circle cx=\"15\" cy=\"7\" r=\"2.2\"/><circle cx=\"9\" cy=\"17\" r=\"2.2\"/>",
 "reloj": "<g class=\"f\"><circle cx=\"12\" cy=\"12\" r=\"8.5\"/></g><circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 7.5V12l3 2\"/>",
 "candado": "<g class=\"f\"><rect x=\"5\" y=\"10.5\" width=\"14\" height=\"10\" rx=\"2.5\"/></g><rect x=\"5\" y=\"10.5\" width=\"14\" height=\"10\" rx=\"2.5\"/><path d=\"M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5\"/><circle cx=\"12\" cy=\"15.5\" r=\"1.1\" fill=\"currentColor\" stroke=\"none\"/>",
 "camara": "<g class=\"f\"><path d=\"M4.5 8h2.8l1.6-2.4a1.5 1.5 0 0 1 1.2-.6h3.8a1.5 1.5 0 0 1 1.2.6L16.7 8h2.8A1.5 1.5 0 0 1 21 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5v-9A1.5 1.5 0 0 1 4.5 8z\"/></g><path d=\"M4.5 8h2.8l1.6-2.4a1.5 1.5 0 0 1 1.2-.6h3.8a1.5 1.5 0 0 1 1.2.6L16.7 8h2.8A1.5 1.5 0 0 1 21 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5v-9A1.5 1.5 0 0 1 4.5 8z\"/><circle cx=\"12\" cy=\"13.5\" r=\"3.3\"/>",
 "camisa": "<g class=\"f\"><path d=\"M8.5 4 4 6.3l1.8 3.8 2-.9V20h8.4V9.2l2 .9L20 6.3 15.5 4a3.5 3.5 0 0 1-7 0z\"/></g><path d=\"M8.5 4 4 6.3l1.8 3.8 2-.9V20h8.4V9.2l2 .9L20 6.3 15.5 4a3.5 3.5 0 0 1-7 0z\"/>",
 "movil": "<g class=\"f\"><rect x=\"6.5\" y=\"3\" width=\"11\" height=\"18\" rx=\"2.5\"/></g><rect x=\"6.5\" y=\"3\" width=\"11\" height=\"18\" rx=\"2.5\"/><path d=\"M11 17.5h2\"/>",
 "tarjeta": "<g class=\"f\"><rect x=\"3\" y=\"5.5\" width=\"18\" height=\"13\" rx=\"2.5\"/></g><rect x=\"3\" y=\"5.5\" width=\"18\" height=\"13\" rx=\"2.5\"/><path d=\"M3 10h18M7 14.5h3\"/>",
 "cripto": "<g class=\"f\"><circle cx=\"12\" cy=\"12\" r=\"8.5\"/></g><circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M9.5 8v8M9.5 8.3h3.3a1.8 1.8 0 0 1 0 3.7H9.5h3.8a1.9 1.9 0 0 1 0 3.8H9.5\"/>",
 "gorro": "<g class=\"f\"><path d=\"M2.5 9.5 12 5l9.5 4.5L12 14z\"/></g><path d=\"M2.5 9.5 12 5l9.5 4.5L12 14z\"/><path d=\"M6.5 11.5v4.3c3 2 8 2 11 0v-4.3M21.5 9.5V14\"/>",
 "alerta": "<g class=\"f\"><path d=\"M10.7 4.8a1.5 1.5 0 0 1 2.6 0l7.5 13a1.5 1.5 0 0 1-1.3 2.2H4.5a1.5 1.5 0 0 1-1.3-2.2z\"/></g><path d=\"M10.7 4.8a1.5 1.5 0 0 1 2.6 0l7.5 13a1.5 1.5 0 0 1-1.3 2.2H4.5a1.5 1.5 0 0 1-1.3-2.2z\"/><path d=\"M12 10v3.5\"/><circle cx=\"12\" cy=\"16.6\" r=\".95\" fill=\"currentColor\" stroke=\"none\"/>",
 "porciento": "<path d=\"M18.5 5.5l-13 13\"/><g class=\"f\"><circle cx=\"7.5\" cy=\"7.5\" r=\"2.5\"/><circle cx=\"16.5\" cy=\"16.5\" r=\"2.5\"/></g><circle cx=\"7.5\" cy=\"7.5\" r=\"2.5\"/><circle cx=\"16.5\" cy=\"16.5\" r=\"2.5\"/>",
 "transfer": "<path d=\"M16.5 3.5 20 7l-3.5 3.5M20 7H8.5M7.5 13.5 4 17l3.5 3.5M4 17h11.5\"/>",
 "brillo": "<g class=\"f\"><path d=\"M11 4.5l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4L5 10.5l4.4-1.6z\"/></g><path d=\"M11 4.5l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4L5 10.5l4.4-1.6z\"/><path d=\"M18 15.5v4M16 17.5h4\"/>",
 "pan": "<g class=\"f\"><path d=\"M4 12.5C4 8.4 7.6 6 12 6s8 2.4 8 6.5V17a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17z\"/></g><path d=\"M4 12.5C4 8.4 7.6 6 12 6s8 2.4 8 6.5V17a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17z\"/><path d=\"M9 9.5l-1 2.5M13 9l-1 2.5M17 9.5l-1 2.5\"/>",
 "taza": "<g class=\"f\"><path d=\"M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z\"/></g><path d=\"M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z\"/><path d=\"M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5c-.6.8-.6 1.7 0 2.5M12 3.5c-.6.8-.6 1.7 0 2.5\"/>",
 "escanear": "<path d=\"M4 9V6.5A2.5 2.5 0 0 1 6.5 4H9M15 4h2.5A2.5 2.5 0 0 1 20 6.5V9M20 15v2.5a2.5 2.5 0 0 1-2.5 2.5H15M9 20H6.5A2.5 2.5 0 0 1 4 17.5V15M8 12h8\"/>",
 "codigo": "<path d=\"M4 9V6.5A2.5 2.5 0 0 1 6.5 4H9M15 4h2.5A2.5 2.5 0 0 1 20 6.5V9M20 15v2.5a2.5 2.5 0 0 1-2.5 2.5H15M9 20H6.5A2.5 2.5 0 0 1 4 17.5V15M8 12h8\"/>"
};

export function Icono({ n, t = 20, g = 2, c = 'currentColor', estilo }) {
  const nuevo = ICONOS_NUEVOS[n];
  if (nuevo) return html`<svg width=${t} height=${t} viewBox="0 0 24 24" fill="none" stroke=${c} stroke-width=${Math.max(1.5, g - .3)} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style=${estilo} dangerouslySetInnerHTML=${{ __html: nuevo }}></svg>`;
  return html`<svg width=${t} height=${t} viewBox="0 0 24 24" fill="none" stroke=${c} stroke-width=${g} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style=${estilo}><path d=${ICONOS[n] || ''}></path></svg>`;
}

// Logo de Orbe Negocios: los círculos se dibujan al aparecer; al tocarlo (o pasar el ratón) da una vuelta.
// “orbita” lo hace girar despacio todo el tiempo (para los logos grandes).
// Bandera del país, circular (SVG guardado en la app, funciona sin internet y en Windows también).
export const Bandera = ({ id, t = 20 }) => html`<img class="bandera" src=${'icons/banderas/' + String(id || 'VE').toLowerCase() + '.svg'} width=${t} height=${t} alt="" aria-hidden="true" decoding="async" />`;

export function LogoOrbe({ t = 42, orbita = false }) {
  const [vuelta, setVuelta] = useState(0);
  const girar = () => setVuelta(v => v + 1);
  return html`<svg width=${t} height=${t} viewBox="0 0 92 92" class=${'logo-orbe' + (orbita ? ' orbita' : '')} role="img" aria-label="Orbe Negocios" onClick=${girar} onMouseEnter=${girar}>
    <rect width="92" height="92" rx="26" fill="#19172f"></rect>
    <g key=${vuelta} class=${'lo-g' + (vuelta ? ' gira' : '')}>
      <g class="lo-orbita">
        <circle class="lo-c lo-c1" cx="35" cy="39.7" r="23" pathLength="100"></circle>
        <circle class="lo-c lo-c2" cx="57" cy="39.7" r="23" pathLength="100"></circle>
        <circle class="lo-c lo-c3" cx="46" cy="58.7" r="23" pathLength="100"></circle>
        <g class="lo-x"><path class="xb" d="M45.08 23.95L44.46 23.57L43.82 23.21L43.16 22.87L42.49 22.57L41.82 22.29L41.13 22.03L40.43 21.81L39.72 21.61L39.01 21.43L38.29 21.29L39.07 20.53L39.87 19.81L40.71 19.11L41.58 18.46L42.47 17.84L43.39 17.25L44.33 16.71L45.29 16.20L46.28 15.74L47.28 15.32L48.02 15.71L48.75 16.12L49.47 16.55L50.17 17.00L50.86 17.48L51.54 17.98L52.20 18.50L52.84 19.03L53.46 19.59L54.07 20.17L53.10 20.34L52.14 20.56L51.19 20.82L50.26 21.14L49.34 21.50L48.44 21.90L47.56 22.35L46.71 22.84L45.88 23.38Z"></path><path class="xc x1" d="M34.15 16.72A23 23 0 0 1 54.77 27.94"></path><path class="xb" d="M45.08 55.45L44.46 55.83L43.82 56.19L43.16 56.53L42.49 56.83L41.82 57.11L41.13 57.37L40.43 57.59L39.72 57.79L39.01 57.97L38.29 58.11L39.07 58.87L39.87 59.59L40.71 60.29L41.58 60.94L42.47 61.56L43.39 62.15L44.33 62.69L45.29 63.20L46.28 63.66L47.28 64.08L48.02 63.69L48.75 63.28L49.47 62.85L50.17 62.40L50.86 61.92L51.54 61.42L52.20 60.90L52.84 60.37L53.46 59.81L54.07 59.23L53.10 59.06L52.14 58.84L51.19 58.58L50.26 58.26L49.34 57.90L48.44 57.50L47.56 57.05L46.71 56.56L45.88 56.02Z"></path><path class="xc x1" d="M54.77 51.46A23 23 0 0 1 34.15 62.68"></path><path class="xb" d="M65.60 56.30L66.25 55.95L66.88 55.58L67.50 55.17L68.10 54.75L68.68 54.30L69.25 53.83L69.79 53.34L70.32 52.83L70.83 52.29L71.31 51.74L71.58 52.79L71.80 53.86L71.98 54.93L72.11 56.01L72.20 57.10L72.25 58.19L72.24 59.28L72.20 60.36L72.11 61.45L71.97 62.53L71.26 62.98L70.54 63.41L69.80 63.81L69.05 64.19L68.30 64.55L67.53 64.89L66.75 65.20L65.96 65.49L65.16 65.75L64.36 65.99L64.70 65.06L64.99 64.12L65.24 63.17L65.44 62.20L65.59 61.23L65.69 60.24L65.74 59.26L65.75 58.27L65.70 57.29Z"></path><path class="xc x2" d="M77.33 50.46A23 23 0 0 1 57.29 62.70"></path><path class="xb" d="M38.32 40.51L38.30 39.77L38.31 39.03L38.35 38.30L38.42 37.57L38.52 36.84L38.65 36.12L38.80 35.40L38.99 34.68L39.20 33.98L39.44 33.28L38.39 33.58L37.35 33.92L36.33 34.30L35.33 34.72L34.34 35.18L33.38 35.68L32.43 36.23L31.51 36.81L30.62 37.43L29.75 38.09L29.71 38.93L29.70 39.76L29.71 40.60L29.76 41.44L29.82 42.28L29.91 43.11L30.03 43.95L30.18 44.77L30.34 45.60L30.54 46.41L31.17 45.66L31.84 44.93L32.55 44.24L33.29 43.59L34.06 42.97L34.86 42.39L35.69 41.86L36.54 41.36L37.42 40.91Z"></path><path class="xc x2" d="M36.91 50.90A23 23 0 0 1 37.55 27.43"></path><path class="xb" d="M27.32 57.89L27.30 58.63L27.31 59.37L27.35 60.10L27.42 60.83L27.52 61.56L27.65 62.28L27.80 63.00L27.99 63.72L28.20 64.42L28.44 65.12L27.39 64.82L26.35 64.48L25.33 64.10L24.33 63.68L23.34 63.22L22.38 62.72L21.43 62.17L20.51 61.59L19.62 60.97L18.75 60.31L18.71 59.47L18.70 58.64L18.71 57.80L18.76 56.96L18.82 56.12L18.91 55.29L19.03 54.45L19.18 53.63L19.34 52.80L19.54 51.99L20.17 52.74L20.84 53.47L21.55 54.16L22.29 54.81L23.06 55.43L23.86 56.01L24.69 56.54L25.54 57.04L26.42 57.49Z"></path><path class="xc x3" d="M26.55 70.97A23 23 0 0 1 25.91 47.50"></path><path class="xb" d="M54.60 42.10L55.25 42.45L55.88 42.82L56.50 43.23L57.10 43.65L57.68 44.10L58.25 44.57L58.79 45.06L59.32 45.57L59.83 46.11L60.31 46.66L60.58 45.61L60.80 44.54L60.98 43.47L61.11 42.39L61.20 41.30L61.25 40.21L61.24 39.12L61.20 38.04L61.11 36.95L60.97 35.87L60.26 35.42L59.54 34.99L58.80 34.59L58.05 34.21L57.30 33.85L56.53 33.51L55.75 33.20L54.96 32.91L54.16 32.65L53.36 32.41L53.70 33.34L53.99 34.28L54.24 35.23L54.44 36.20L54.59 37.17L54.69 38.16L54.74 39.14L54.75 40.13L54.70 41.11Z"></path><path class="xc x3" d="M46.29 35.70A23 23 0 0 1 66.33 47.94"></path></g>
      </g>
    </g>
  </svg>`;
}

// ---------- avisos ----------
// Tres tipos: “ok” (verde, check), “error” (rojo: algo salió mal o no se puede) e “info” (ámbar: falta un dato o un aviso).
// Si no se dice el tipo, se adivina por el texto.
const ERROR = /no coincid|no se pudo|no pude|no se encontr|no encontré|inválid|incorrect|venci|vencid|no puede|no puedes|no permite|no tiene|no es |no son |no está|ya existe|ya hay|ya tienes|ya lo tiene|debe ser|es más que|no alcanza|demasiados|sin permiso|sin conexión|algo salió mal|no es una copia|hay un trabajo sin|^solo (el|quien)|^ese |^esa /i;
const INFO = /^(escribe|elige|marca|agrega |crea tu|para crear|la contraseña (debe|es muy)|pon |pídele|reparte|falta|toca|lo encuentras|los vuelves|todavía|sin internet|la cámara|espera|primero|este producto|el dueño siempre|el porcentaje va|el usuario lleva|el pin (nuevo )?son|guardando|un momento|revisa)/i;
export const tipoAviso = t => { const x = String(t || ''); return INFO.test(x) ? 'info' : ERROR.test(x) ? 'error' : 'ok'; };
let ponerAviso = () => {};
export const avisar = (t, tipo, accion) => ponerAviso(t, tipo, accion);
// Aviso con botón “Deshacer” (dura más para que dé tiempo de tocarlo).
export const avisarDeshacer = (t, deshacer) => deshacer ? ponerAviso(t, 'ok', { n: 'Deshacer', fn: deshacer }) : ponerAviso(t);
const ICONO_AVISO = { ok: ['check', '#2fd3a0'], error: ['alerta', '#ff7a90'], info: ['info', '#f2a93b'] };
export function Avisos() {
  const [a, setA] = useState(null);
  useEffect(() => {
    let tm;
    // Los errores y los textos largos se quedan un poco más en pantalla.
    ponerAviso = (t, tipo, accion) => { const k = tipo || tipoAviso(t); setA(x => ({ t: String(t), k, accion, n: (x ? x.n : 0) + 1 })); clearTimeout(tm); tm = setTimeout(() => setA(null), accion ? 7000 : Math.min(6000, Math.max(k === 'ok' ? 2400 : 3400, String(t).length * 55))); };
    return () => clearTimeout(tm);
  }, []);
  if (!a) return null;
  const ic = ICONO_AVISO[a.k];
  return html`<div class=${'aviso-toast ' + a.k} role=${a.k === 'error' ? 'alert' : 'status'} key=${a.n}><${Icono} n=${ic[0]} t=${18} g=${2.6} c=${ic[1]} /><span>${a.t}</span>${a.accion && html`<button type="button" class="aviso-accion toca" onClick=${() => { const f = a.accion.fn; setA(null); f(); }}>${a.accion.n}</button>`}</div>`;
}

// ---------- interruptor ----------
// Botón cuadrado con ícono y una etiqueta corta (opciones secundarias de una hoja).
export function Atajo({ n, t, on, onClick }) {
  return html`<button type="button" class=${'atajo toca' + (on ? ' on' : '')} data-atajo=${n} aria-pressed=${on ? 'true' : 'false'} onClick=${onClick}><${Icono} n=${n} t=${22} /><span>${t}</span></button>`;
}
// “Más opciones”: lo poco usado de un formulario queda plegado. resumen: qué hay adentro.
export function MasOpciones({ abierto, onCambio, resumen, children }) {
  return html`<div class="pila" style="gap:12px">
    <button type="button" class=${'mas-opciones toca' + (abierto ? ' abierto' : '')} aria-expanded=${abierto ? 'true' : 'false'} onClick=${() => onCambio(!abierto)}>
      <span class="crece" style="display:flex;flex-direction:column;gap:2px;min-width:0"><b>${abierto ? 'Menos opciones' : 'Más opciones'}</b>${!abierto && resumen && html`<span class="sub">${resumen}</span>`}</span>
      <${Icono} n="sig" t=${18} estilo=${{ transform: abierto ? 'rotate(90deg)' : 'none', transition: 'transform .3s var(--spring)', color: 'var(--muted)' }} />
    </button>
    ${abierto && html`<div class="pila entra" style="gap:14px">${children}</div>`}
  </div>`;
}
// Pista que sale una sola vez en este aparato. Se cierra con “Entendido”.
export function Pista({ id, children }) {
  const clave = 'orbe-pista-' + id;
  const [vista, setVista] = useState(() => { try { return !!localStorage.getItem(clave); } catch (e) { return true; } });
  if (vista) return null;
  return html`<div class="pista entra" role="note">${children}<button type="button" class="pista-ok toca" onClick=${() => { try { localStorage.setItem(clave, '1'); } catch (e) { /* sin espacio */ } setVista(true); }}>Entendido</button></div>`;
}

// Leyendas que explican (no datos): se ven los primeros 7 días del negocio o con “Explicaciones bajo cada cosa”
// encendido en Ajustes › Apariencia. Si no, quedan en el “?” de cada pantalla (“Qué significa cada cosa”).
export const explica = S => { const a = (S && S.ajustes) || {}, n = (S && S.negocio) || {}; return a.explicaciones != null ? !!a.explicaciones : !n.demo && n.creado > 0 && Date.now() - n.creado < 7 * 864e5; };

export function Interruptor({ on, onCambio, titulo, sub }) {
  return html`<button type="button" class="opcion" role="switch" aria-checked=${on ? 'true' : 'false'} onClick=${() => onCambio(!on)}>
    <span style="flex:1;display:flex;flex-direction:column;gap:2px"><b style="font-size:14px;font-weight:600">${titulo}</b>${sub && html`<span class="sub">${sub}</span>`}</span>
    <span class=${'inter' + (on ? ' on' : '')}></span>
  </button>`;
}

// rejilla: todas a la vista en dos columnas (formas de pago en el celular), sin fila que se desliza.
// antes: algo que va primero en la misma fila o rejilla (p. ej. “Tus precios” en Cobrar).
export function Chips({ opciones, valor, onCambio, desliza, calido, chico, rejilla, antes }) {
  return html`<div class=${'chips' + (rejilla ? ' rejilla-chips' : desliza ? ' desliza' : '')}>
    ${antes || null}
    ${opciones.map(o => { const v = typeof o === 'string' ? o : o.v, n = typeof o === 'string' ? o : o.n, on = v === valor;
      return html`<button type="button" key=${v} class=${'chip toca' + (on ? ' on' : '') + (on && calido && calido(v) ? ' calido' : '') + (chico ? ' chico' : '')} aria-pressed=${on ? 'true' : 'false'} onClick=${() => onCambio(v)}>${n}</button>`; })}
  </div>`;
}

// ---------- hoja (teléfono) o ventana (computadora) ----------
// contenido(cerrar) devuelve { cuerpo, pie }. Nunca enfoca un campo al abrir.
// Botón “atrás” del teléfono (Android) o gesto de volver: con una capa abierta (hoja, menú) la cierra en vez de
// cambiar de pantalla o salir de la app. Mientras la capa está abierta se deja una entrada en el historial.
// Al cerrar una capa con su botón se hace “atrás” en el historial; ese “atrás” llega después y no debe cerrar
// la capa siguiente que se abra enseguida (por ejemplo, volver de Tasas a Cobrar).
let ignorarAtrasHasta = 0;
// Capa encima de una hoja (calendario, rueda, fichas): “atrás” la cierra solo a ella.
let capaEncima = null;
export const ponerCapaEncima = f => { capaEncima = f; };
export const quitarCapaEncima = f => { if (capaEncima === f) capaEncima = null; };
export const saltarAtras = () => { ignorarAtrasHasta = Date.now() + 600; };
export const cerrarCapaEncima = () => { const f = capaEncima; capaEncima = null; if (f) f(); return !!f; };
export function useAtras(abierto, cerrar) {
  const ref = useRef(cerrar); ref.current = cerrar;
  useEffect(() => {
    if (!abierto) return;
    try { history.pushState({ capa: true }, ''); } catch (e) { return; }
    let porAtras = false;
    const pop = () => { if (Date.now() < ignorarAtrasHasta) { ignorarAtrasHasta = 0; return; } if (cerrarCapaEncima()) return; porAtras = true; ref.current(); };
    window.addEventListener('popstate', pop);
    return () => { window.removeEventListener('popstate', pop); if (!porAtras && history.state && history.state.capa) { ignorarAtrasHasta = Date.now() + 600; history.back(); } };
  }, [abierto]);
}
// La hoja que está abierta (para su botón “?”): la pone HojaActual antes de dibujarla.
let ayudaHoja = '';
export const ponerAyudaHoja = k => { ayudaHoja = k; };
export function Hoja({ titulo, onCerrar, contenido }) {
  const app = useApp(), kAyuda = ayudaHoja;
  const [sale, setSale] = useState(false);
  const hoja = useRef(null), arrastre = useRef(null);
  const cerrar = despues => { if (sale) return; setSale(true); setTimeout(() => { onCerrar(); if (typeof despues === 'function') despues(); }, 320); };
  useEffect(() => {
    const tecla = e => { if (e.key === 'Escape') cerrar(); }, atras = () => cerrar();
    window.addEventListener('keydown', tecla); window.addEventListener('orbe-atras', atras);
    return () => { window.removeEventListener('keydown', tecla); window.removeEventListener('orbe-atras', atras); };
  }, [sale]);
  // Arrastrar hacia abajo para cerrar: hace falta un gesto claro (14 px para empezar).
  // La hoja sigue al dedo y el fondo se aclara; al soltar se va (si bajó bastante o rápido) o vuelve a su lugar.
  const velo = () => hoja.current && hoja.current.previousElementSibling;
  const baja = e => { if (sale || document.documentElement.classList.contains('pc') || (e.target.closest && e.target.closest('button, a, input, select, textarea'))) return; arrastre.current = { y: e.clientY, t: Date.now(), dy: 0, activo: false }; e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId); };
  const mueve = e => {
    const a = arrastre.current; if (!a) return;
    a.dy = e.clientY - a.y;
    if (!a.activo && a.dy > 8) a.activo = true;
    if (a.activo && hoja.current) {
      const d = Math.max(0, a.dy - 8), h = hoja.current.offsetHeight || 600;
      hoja.current.style.transition = 'none'; hoja.current.style.transform = 'translateY(' + d + 'px)';
      const v = velo(); if (v) { v.style.transition = 'none'; v.style.opacity = String(Math.max(0, 1 - d / h)); }
    }
  };
  const suelta = () => {
    const a = arrastre.current; arrastre.current = null; if (!a || !hoja.current) return;
    const rapido = a.dy > 40 && a.dy / Math.max(1, Date.now() - a.t) > 0.5;
    const v = velo();
    hoja.current.style.transition = ''; if (v) v.style.transition = '';
    if (a.activo && (a.dy > 110 || rapido)) { cerrar(); return; }
    hoja.current.style.transform = ''; if (v) v.style.opacity = '';
  };
  const { cuerpo, pie } = contenido(cerrar);
  return html`<div class=${'velo' + (sale ? ' sale' : '')} onClick=${() => cerrar()}></div>
    <div class=${'hoja' + (sale ? ' sale' : '')} ref=${hoja} role="dialog" aria-modal="true" aria-label=${titulo}>
      <div class="hoja-cab" onPointerDown=${baja} onPointerMove=${mueve} onPointerUp=${suelta} onPointerCancel=${suelta}>
        <span class="rayita"></span>
        <div class="fila"><h2>${titulo}</h2>${app && app.tieneAyuda(kAyuda) && html`<button type="button" class="boton-ayuda toca" aria-label="¿Cómo se usa?" onClick=${() => app.ayuda(kAyuda)}>?</button>`}<button type="button" class="icono-btn chico toca" aria-label="Cerrar" onClick=${() => cerrar()}><${Icono} n="cerrar" t=${16} g=${2.4} /></button></div>
      </div>
      <div class="hoja-cuerpo">${cuerpo}</div>
      ${pie && html`<div class="hoja-pie">${pie}</div>`}
    </div>`;
}

// Símbolo para una forma de pago, una categoría de gasto o una sucursal.
const SIMBOLOS = [
  [/Efectivo/i, 'billete'], [/Tarjeta|Punto de venta/i, 'tarjeta'], [/USDT|Binance|cripto/i, 'cripto'],
  [/Transfer|SPEI|Zelle|Interac|Pix|De Una/i, 'transfer'], [/Pago Móvil|Nequi|Daviplata|Yape|Plin|SINPE|Yappy|Bizum|MB Way|CoDi|QR|Cash App|Venmo|Satispay|Mercado Pago/i, 'movil'],
  [/Fiado|Por cobrar|Crédito/i, 'reloj'], [/cuotas/i, 'calendario'], [/^Apartado/i, 'candado'], [/Mercancía|Compras/i, 'caja'], [/Alquiler/i, 'casa'], [/Servicios/i, 'rayo'], [/Sueldo/i, 'personas'], [/Transporte/i, 'bus'],
  [/Centro|Norte|Sur|Este|Oeste|Principal|Sucursal|Local/i, 'edificio'], [/Otros?$/i, 'mas']
];
export const simbolo = n => { const s = SIMBOLOS.find(x => x[0].test(n || '')); return s ? s[1] : 'etiqueta'; };

export const iniciales = n => (n || '').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'ON';
// Logo del negocio: la imagen que subió el dueño o, si no hay, sus iniciales.
export const MarcaNegocio = ({ n, t = 42, lapiz }) => html`<span class=${'logo marca' + (n.logo ? ' con-imagen' : '')} style=${{ width: t + 'px', height: t + 'px', fontSize: Math.round(t * 0.36) + 'px', borderRadius: Math.round(t * 0.31) + 'px' }}>${n.logo ? html`<img src=${n.logo} alt="" draggable="false" />` : iniciales(n.nombre)}${lapiz && html`<i class="logo-lapiz"><${Icono} n="lapiz" t=${9} g=${2.6} /></i>`}</span>`;
// Foto del diseño de un encargo (torta, arreglo, mueble…): de la galería o con la cámara. Se ve en la orden y en el PDF.
export function FotoDiseno({ foto, onCambio }) {
  const [latido, setLatido] = useState(false);
  const elegir = async e => {
    const a = e.target.files && e.target.files[0]; e.target.value = '';
    if (!a) return;
    if (!/^image\//.test(a.type)) { avisar('Elige una imagen (foto, PNG o JPG)'); return; }
    try { onCambio(await achicarImagen(a, 720, false, 0.76)); setLatido(true); setTimeout(() => setLatido(false), 380); } catch (er) { avisar('No pude abrir esa imagen'); }
  };
  return html`<div class="campo" data-guia="foto-diseno"><span>Foto del diseño (opcional)</span><div class="fila" style="gap:12px;align-items:center">
    <label class=${'foto-cuadro toca' + (foto ? ' con-foto' : '') + (latido ? ' cambio' : '')} aria-label=${foto ? 'Cambiar la foto del diseño' : 'Poner la foto del diseño'}>${foto ? html`<img key=${foto.length} src=${foto} alt="Diseño" draggable="false" />` : html`<${Icono} n="camara" t=${22} /><small>Foto</small>`}<input type="file" accept="image/*" hidden onChange=${elegir} /></label>
    <span class="crece sub" style="line-height:1.4">${foto ? 'Sale en el pedido y en el PDF' : 'Una referencia o el boceto que te mandó'}</span>
    ${foto && html`<button type="button" class="chip chico toca" onClick=${() => onCambio('')}>Quitar</button>`}
  </div></div>`;
}
// Achica una imagen elegida (logo, foto de producto) a lo sumo “lado” píxeles y la devuelve como texto (data URL) para guardarla.
// cuadrada: recorta el centro (las fotos de producto se ven en cuadritos).
export function achicarImagen(archivo, lado = 256, cuadrada = false, calidad = 0.9) {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(archivo), img = new Image();
    img.onload = () => {
      const m = Math.min(img.width, img.height), sw = cuadrada ? m : img.width, sh = cuadrada ? m : img.height;
      const k = Math.min(1, lado / Math.max(sw, sh)), w = Math.max(1, Math.round(sw * k)), h = Math.max(1, Math.round(sh * k));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, w, h);
      URL.revokeObjectURL(url);
      const webp = cv.toDataURL('image/webp', calidad);
      ok(webp.startsWith('data:image/webp') ? webp : cuadrada ? cv.toDataURL('image/jpeg', calidad) : cv.toDataURL('image/png'));
    };
    img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('imagen')); };
    img.src = url;
  });
}
export const TONOS = ['t-vio', 't-ver', 't-amb', 't-azu', 't-ros'];
// Cuadrito del producto: su foto si tiene; si no, lo de siempre (sus iniciales en color).
export const FotoProd = (p, t, sinFoto) => p && p.foto ? html`<span class="ic foto-prod" style=${t ? { width: t + 'px', height: t + 'px' } : null}><img src=${p.foto} alt="" draggable="false" loading="lazy" /></span>` : sinFoto;
// Dibujo del producto cuando no tiene foto (como la maqueta): un ícono según su nombre o su grupo. Si no se reconoce, sus iniciales.
const DIBUJOS = [
  [/\bpan(es)?\b|canilla|cachito|golfeado|croissant|acemita|bollo|campesino/, 'pan2'],
  [/torta|pastel|ponqu|cupcake|quesillo|galleta|postre|dulce|bizcocho|brownie/, 'torta'],
  [/queso|jam[oó]n|charcut|mortadela|salchich|embutido/, 'queso'],
  [/caf[eé]|capuchino|marr[oó]n|guayoyo|\bt[eé]\b|chocolate caliente/, 'cafe'],
  [/refresco|jugo|\bagua\b|malta|cerveza|bebida|soda|botella|gaseosa/, 'botella'],
  [/camis|franela|blusa|chemise|pantal|\bjean|vestido|falda|\bshort|ropa|chaqueta|sudadera|su[eé]ter|damas|caballeros|unisex/, 'camisa'],
  [/pastilla|jarabe|medic|vitamina|acetamin|ibupro|tableta|c[aá]psula|farmac/, 'pastilla'],
  [/\btv\b|televis|nevera|lavadora|licuadora|horno|microondas|aire acond|cocina|electro|freidora|ventilador/, 'tele'],
  [/aceite|filtro|caucho|buj[ií]a|repuesto|freno|bater[ií]a|alineaci|balanceo/, 'auto'],
  [/martillo|tornillo|clavo|\bllave|pinza|destornill|tubo|cable|herramient|ferreter/, 'llave'],
  [/hamburg|empanada|arepa|pizza|perro caliente|pollo|teque[nñ]|combo|almuerzo|s[aá]ndwich|comida/, 'comida'],
  [/corte|barba|ceja|tinte|peinado|manicur|u[nñ]as|pedicur|cepillado|keratina/, 'tijeras']
];
export const iconoProd = (p, g) => { const t = ((p && p.n) || '').toLowerCase() + ' ' + ((g && g.n) || '').toLowerCase(); const x = DIBUJOS.find(d => d[0].test(t)); return x ? x[1] : ''; };
export const DibujoProd = (p, t, conB, g) => { const n = iconoProd(p, g); return n ? html`<${Icono} n=${n} t=${t} />` : conB ? html`<b>${p.ab}</b>` : p.ab; };
export function hace(t) {
  const d = Math.floor((Date.now() - t) / 86400000);
  if (d <= 0) return 'hoy'; if (d === 1) return 'ayer'; return 'hace ' + d + ' días';
}
export const hora = t => new Date(t).toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit' });
export const fechaCorta = t => new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short' }).replace('.', '');

// ---------- bienvenida al entrar a un negocio ----------
// Después de iniciar sesión: “Bienvenido a tu negocio” con el nombre, y luego se desvanece y quedan los perfiles para el PIN.
let bienvenidaPend = null;
export const marcarBienvenida = n => { bienvenidaPend = { nombre: (n && n.nombre) || '', logo: (n && n.logo) || '', t: Date.now() }; };
export const tomarBienvenida = () => { const b = bienvenidaPend; bienvenidaPend = null; return b && Date.now() - b.t < 60000 ? b : null; };
const MIN_BIENVENIDA = 1700;
export function Bienvenida({ b, cargando, listo }) {
  const [sale, setSale] = useState(false);
  useEffect(() => {
    if (cargando || !listo) return;
    const falta = Math.max(250, MIN_BIENVENIDA - (Date.now() - b.t));
    const t1 = setTimeout(() => setSale(true), falta), t2 = setTimeout(listo, falta + 520);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [cargando]);
  const inic = (b.nombre || 'Orbe').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  // Si ya se venía mostrando (mientras bajaban los datos), sigue sin repetir la entrada.
  const [sigue] = useState(() => Date.now() - b.t > 500);
  return html`<div class=${'bienv' + (sigue ? ' sigue' : '') + (sale ? ' sale' : '')} role="status" aria-live="polite">
    <div class="bienv-halo"></div>
    <div class="bienv-centro">
      <span class="bienv-marca">${b.logo ? html`<img src=${b.logo} alt="" />` : inic}</span>
      <span class="bienv-t1">Bienvenido a tu negocio</span>
      <b class="bienv-t2">${b.nombre}</b>
      <span class="bienv-barra"><i class=${cargando ? '' : 'llena'}></i></span>
      <span class="bienv-t3">${cargando ? 'Preparando tus ventas, productos y clientes…' : '¡Todo listo!'}</span>
    </div>
  </div>`;
}

// ---------- cabecera que se pega arriba ----------
// Celular: el buscador y los filtros quedan a mano al bajar por la lista. Lo de arriba (frase, tasa,
// pestañas) se va con la página; al pegarse toma fondo con desenfoque, sin cambiar de alto (nada salta).
export function CabezaPegada({ children }) {
  // Un solo elemento (no fragmento): así lo que viene después no se desordena al redibujar.
  const caja = useRef(null);
  const [pegada, setPegada] = useState(false);
  useEffect(() => {
    const el = caja.current, sc = el && el.closest('.app-fondo');
    if (!el || !sc) return;
    // Queda pegada a la altura de la zona de la cámara (--sa-top): en iPhone no es 0, por eso se mide su “top” real.
    const mirar = () => { const tope = parseFloat(getComputedStyle(el).top) || 0; setPegada(sc.scrollTop > 4 && el.getBoundingClientRect().top - sc.getBoundingClientRect().top <= tope + 1); };
    sc.addEventListener('scroll', mirar, { passive: true }); mirar();
    return () => sc.removeEventListener('scroll', mirar);
  }, []);
  return html`<div ref=${caja} class=${'cabeza-pegada' + (pegada ? ' pegada' : '')}>${children}</div>`;
}

// ---------- el producto vuela al carrito ----------
// Una copia del ícono del producto sale de donde se tocó y cae en la barra del carrito.
export function volarAlCarro(origen) {
  if (!origen || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ic = origen.querySelector('.prod-img, .ic, img') || origen, r = ic.getBoundingClientRect();
  const copia = ic.cloneNode(true);
  copia.classList.add('vuela-al-carro');
  Object.assign(copia.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  document.body.appendChild(copia);
  // La barra aparece con el primer producto: se espera un cuadro para saber dónde quedó.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const meta = document.querySelector('.carro-flota.on .carro-n, .carro-flota.on .carro-tot b');
    if (!meta || !copia.animate) { copia.remove(); return; }
    const m = meta.getBoundingClientRect(), dx = m.left + m.width / 2 - (r.left + r.width / 2), dy = m.top + m.height / 2 - (r.top + r.height / 2);
    const a = copia.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 60}px) scale(.85)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(.35)`, opacity: 0.2 }
    ], { duration: 520, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
    a.onfinish = () => copia.remove(); a.oncancel = () => copia.remove();
  }));
}
