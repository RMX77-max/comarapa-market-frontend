export type EstadoEnvio =
  | 'pendiente_asignacion'
  | 'asignado'
  | 'en_camino_recoleccion'
  | 'recogido'
  | 'en_camino_entrega'
  | 'entregado'
  | 'entrega_fallida'
  | 'cancelado';

export interface Envio {
  id: number;
  estado: EstadoEnvio;
  orden_id: number;
  codigo: string;
  producto: { id: number; titulo: string };
  metodo_pago: 'qr' | 'efectivo';
  cobro: {
    producto: number;
    envio: number;
    total: number;
    efectivo_esperado: number;
    efectivo_cobrado: number | null;
    cobrado_en: string | null;
    rendicion_solicitada_en: string | null;
    rendicion_confirmada_en: string | null;
  };
  recojo: ContactoEnvio;
  entrega: ContactoEnvio;
  delivery: { id: number; nombre: string; telefono: string | null } | null;
  observacion: string | null;
  incidencia: string | null;
  fechas: { asignado_en: string | null; recogido_en: string | null; entregado_en: string | null };
  eventos?: Array<{
    id: number; evento: string; estado_anterior: string | null; estado_nuevo: string;
    monto: number | null; observacion: string | null; usuario: string | null; registrado_en: string;
  }>;
}

export interface ContactoEnvio {
  nombre: string | null;
  telefono: string | null;
  direccion: string | null;
  ubicacion_url: string | null;
}

export interface DeliveryDisponible { id: number; nombre: string; telefono: string | null }
