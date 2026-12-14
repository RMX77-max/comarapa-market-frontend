import type { EstadoOperacion, OperacionVenta } from 'src/models/OperacionVenta';

const etiquetas: Record<EstadoOperacion, string> = {
  precio_acordado: 'Confirmada',
  esperando_pago: 'Esperando pago',
  comprobante_enviado: 'Comprobante en revisión',
  comprobante_rechazado: 'Comprobante rechazado',
  pago_confirmado: 'Cobro confirmado',
  producto_recibido: 'Producto recogido',
  en_camino: 'En camino',
  producto_aceptado: 'Aceptado por el comprador',
  producto_entregado: 'Entregado',
  vendedor_pagado: 'Preparando entrega',
  completada: 'Completada',
  reembolsada: 'Reembolsada',
  devolucion_pendiente: 'Devolución en curso',
  devuelta: 'Devuelta',
  cancelada: 'Cancelada',
};

export function operacionFinalizada(orden: OperacionVenta): boolean {
  return ['completada', 'cancelada', 'reembolsada', 'devuelta'].includes(orden.estado);
}

export function siguienteTareaVenta(orden: OperacionVenta) {
  if (!orden.producto_adquirido && orden.pago_vendedor_reportado_en) return 'reclamo';
  if (orden.estado === 'devolucion_pendiente') {
    const requiereDevolucion = !orden.producto_adquirido ? orden.producto_recibido_en : orden.producto_entregado_en;
    if (requiereDevolucion && !orden.producto_devuelto_en) return 'devolver';
    return orden.pago_confirmado_en && !orden.reembolsado_en ? 'reembolsar' : null;
  }
  if (!orden.producto_adquirido && orden.estado === 'completada' && orden.vendedor_pagado_en && !orden.pago_vendedor_confirmado_en) return 'confirmar_recepcion_pago';
  if (operacionFinalizada(orden)) return null;
  if (orden.estado === 'comprobante_enviado' && !orden.pago_confirmado_en) return 'revisar';
  if (orden.momento_pago === 'contra_entrega') {
    if (!orden.producto_recibido_en) return 'recoger';
    if (!orden.producto_aceptado_en) return 'aceptar';
  }
  if (!orden.pago_confirmado_en) return orden.metodo_pago === 'qr'
    ? (orden.qr ? 'esperar_comprobante' : 'habilitar_qr') : 'cobrar';
  if (!orden.producto_recibido_en) return 'recoger';
  if (orden.momento_pago && !orden.producto_aceptado_en) return 'aceptar';
  if (!orden.producto_entregado_en) return 'entregar';
  return !orden.producto_adquirido && !orden.vendedor_pagado_en ? 'pagar' : null;
}

export const etiquetasTareasVenta = {
  reclamo: 'Resolver reclamo del vendedor',
  devolver: 'Registrar devolución física',
  reembolsar: 'Registrar reembolso',
  confirmar_recepcion_pago: 'Confirmación del vendedor pendiente',
  recoger: 'Registrar recojo',
  aceptar: 'Registrar aceptación',
  revisar: 'Revisar comprobante',
  esperar_comprobante: 'Esperando comprobante',
  habilitar_qr: 'Habilitar QR',
  cobrar: 'Registrar cobro',
  entregar: 'Registrar entrega',
  pagar: 'Registrar pago al vendedor',
};

export function etiquetaSiguienteTareaVenta(orden: OperacionVenta) {
  const tarea = siguienteTareaVenta(orden);
  return tarea ? etiquetasTareasVenta[tarea] : '';
}

export function puedePagarPorQr(orden: OperacionVenta): boolean {
  return Boolean(
    orden.qr_habilitado && orden.qr && !orden.pago_confirmado_en &&
    ['esperando_pago', 'comprobante_rechazado'].includes(orden.estado),
  );
}

export type FiltroCompras = 'todas' | 'proceso' | 'entregadas' | 'canceladas' | 'devoluciones';

export function coincideEstadoCompra(orden: OperacionVenta, filtro: FiltroCompras): boolean {
  const entregada = Boolean(orden.producto_entregado_en) ||
    ['producto_entregado', 'completada'].includes(orden.estado);
  const devolucion = ['devuelta', 'reembolsada', 'devolucion_pendiente'].includes(orden.estado);
  switch (filtro) {
    case 'proceso': return !entregada && !devolucion && !operacionFinalizada(orden);
    case 'entregadas': return entregada && !devolucion;
    case 'canceladas': return orden.estado === 'cancelada';
    case 'devoluciones': return devolucion;
    default: return true;
  }
}

export function etiquetaEstadoOperacion(orden: OperacionVenta, vista: 'compras' | 'ventas' | 'admin'): string {
  if (vista === 'ventas' && !operacionFinalizada(orden) && orden.estado !== 'devolucion_pendiente') {
    if (orden.producto_entregado_en || (!orden.momento_pago && orden.pago_confirmado_en)) return 'Producto vendido';
    if (orden.momento_pago) return 'Producto reservado';
  }
  if (vista === 'compras' && orden.producto_entregado_en &&
    ['producto_entregado', 'vendedor_pagado', 'completada'].includes(orden.estado)) return 'Entregado';
  return etiquetas[orden.estado] ?? orden.estado;
}

export function descripcionCompra(orden: OperacionVenta): string {
  switch (orden.estado) {
    case 'precio_acordado':
      if (orden.momento_pago === 'contra_entrega') {
        return 'El equipo recogerá el producto. Pagarás al revisarlo y aceptarlo.';
      }
      return orden.metodo_pago === 'qr'
        ? 'El equipo habilitará el QR de pago en esta conversación.'
        : 'Coordina el pago con Comarapa Market desde el chat.';
    case 'esperando_pago':
      return 'Realiza el pago completo y envía el comprobante desde el chat.';
    case 'comprobante_enviado':
      return 'Comarapa Market está verificando el comprobante.';
    case 'comprobante_rechazado':
      return 'Revisa el aviso y envía un nuevo comprobante desde el chat.';
    case 'pago_confirmado':
      if (orden.producto_aceptado_en) return 'El pago fue verificado. Falta registrar la entrega.';
      return 'Confirmamos tu pago. Estamos coordinando el recojo con el vendedor.';
    case 'producto_recibido':
    case 'vendedor_pagado':
      return orden.producto_entregado_en
        ? 'Comarapa Market registró la entrega de tu producto.'
        : 'Ya tenemos tu producto y estamos preparando la entrega.';
    case 'en_camino':
      return 'Tu producto salió para la entrega.';
    case 'producto_aceptado':
      return orden.pago_confirmado_en
        ? 'El producto fue aceptado. Falta registrar la entrega.'
        : 'El producto fue aceptado. El equipo coordinará el cobro.';
    case 'producto_entregado':
    case 'completada':
      return 'Comarapa Market registró la entrega de tu producto.';
    case 'reembolsada':
      return 'Registramos la devolución del monto total.';
    case 'devolucion_pendiente':
      if (orden.pago_confirmado_en && !orden.reembolsado_en) return 'Queda pendiente el reembolso de tu pago.';
      return orden.reembolsado_en
        ? 'El reembolso fue registrado. Falta devolver el producto al vendedor.'
        : 'No se registró ningún cobro. Estamos devolviendo el producto al vendedor.';
    case 'devuelta':
      return 'El producto se devolvió al vendedor sin realizar ningún cobro.';
    case 'cancelada':
      return 'La operación fue cancelada.';
    default:
      return '';
  }
}

export function descripcionVenta(orden: OperacionVenta): string {
  if (orden.estado === 'reembolsada') return 'El pago fue devuelto al comprador.';
  if (orden.estado === 'devuelta') return 'El producto fue devuelto y no se realizó la venta.';
  if (orden.estado === 'devolucion_pendiente') return orden.producto_devuelto_en
    ? 'El producto fue devuelto. Falta completar el reembolso al comprador.'
    : 'La venta no se realizó. El equipo coordinará la devolución de tu producto.';
  if (orden.estado === 'cancelada') return 'La operación fue cancelada.';
  if (orden.momento_pago && !orden.producto_entregado_en) {
    return 'El equipo está gestionando el recojo, la revisión y la entrega al comprador.';
  }
  if (!orden.pago_confirmado_en) return 'Estamos esperando la confirmación del pago del comprador.';
  if (orden.pago_vendedor_reportado_en) return 'Tu reclamo de pago está pendiente de revisión.';
  if (orden.pago_vendedor_confirmado_en) return 'Confirmaste que recibiste tu pago.';
  if (orden.vendedor_pagado_en) return 'Registramos tu pago. Confirma cuando lo recibas.';
  if (orden.producto_entregado_en) return 'El producto fue entregado. Falta registrar tu pago.';
  return 'El comprador ya pagó. Estamos gestionando el recojo y la entrega.';
}
