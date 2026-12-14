export type EstadoOperacion =
  | 'precio_acordado'
  | 'esperando_pago'
  | 'comprobante_enviado'
  | 'comprobante_rechazado'
  | 'pago_confirmado'
  | 'producto_recibido'
  | 'en_camino'
  | 'producto_aceptado'
  | 'producto_entregado'
  | 'vendedor_pagado'
  | 'completada'
  | 'reembolsada'
  | 'devolucion_pendiente'
  | 'devuelta'
  | 'cancelada';

export interface ConfiguracionQrOperacion {
  banco: string;
  titular: string;
  moneda: string;
  url_imagen: string;
  url_descarga: string;
}

export interface MovimientoCaja {
  id: number;
  tipo: 'ingreso' | 'egreso' | 'ajuste';
  concepto: string;
  monto: number;
  metodo_pago: string | null;
  referencia: string | null;
  notas: string | null;
  registrado_en: string;
}

export interface CalificacionVendedor {
  id: number;
  puntuacion: number;
  comentario: string | null;
  tipo_autor?: 'comprador' | 'administrador';
  autor?: string | null;
  fecha?: string;
}

export interface OperacionVenta {
  producto_adquirido?: boolean;
  costo_adquisicion?: number;
  id: number;
  codigo: string;
  estado: EstadoOperacion;
  producto_id: number;
  cantidad?: number;
  conversacion_id: number;
  precio_publicado: number;
  precio_minimo_vendedor?: number;
  precio_final: number;
  precio: number;
  costo_envio: number;
  total_cobrado: number;
  pago_vendedor: number;
  gastos: number;
  utilidad: number;
  metodo_pago: 'qr' | 'efectivo' | 'transferencia';
  momento_pago?: 'contra_entrega' | 'anticipado' | null;
  verificar_ausencia_cobro?: boolean;
  direccion_entrega?: string | null;
  created_at?: string;
  qr_habilitado: boolean;
  qr: ConfiguracionQrOperacion | null;
  comprobante: { nombre: string; mime: string; version?: string; enviado_en: string; url: string } | null;
  pago_confirmado_en: string | null;
  producto_recibido_en: string | null;
  producto_entregado_en: string | null;
  producto_aceptado_en?: string | null;
  producto_devuelto_en?: string | null;
  reembolsado_en?: string | null;
  vendedor_pagado_en: string | null;
  ubicaciones?: {
    recoleccion: { direccion: string | null; url: string | null };
    entrega: { direccion: string | null; url: string | null };
  };
  metodo_pago_vendedor?: 'qr' | 'efectivo' | null;
  qr_vendedor?: { nombre: string; url: string; subido_en: string | null } | null;
  comprobante_pago_vendedor?: { nombre: string; url: string; enviado_en: string | null } | null;
  pago_vendedor_confirmado_en?: string | null;
  pago_vendedor_reportado_en?: string | null;
  motivo_reporte_pago_vendedor?: string | null;
  motivo_cancelacion: string | null;
  notas?: string | null;
  comprador?: { id: number; nombre: string; email: string; telefono?: string | null };
  vendedor?: { id: number; nombre: string; email: string; telefono?: string | null };
  envio?: {
    id: number;
    estado: string;
    delivery: { id: number; nombre: string } | null;
    asignado_en: string | null;
    recogido_en: string | null;
    entregado_en: string | null;
  } | null;
  movimientos?: MovimientoCaja[];
  puede_calificar_vendedor?: boolean;
  mi_calificacion_vendedor?: Pick<CalificacionVendedor, 'id' | 'puntuacion' | 'comentario'> | null;
}
