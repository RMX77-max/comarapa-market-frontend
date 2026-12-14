export interface RemitenteMensaje {
  id: number;
  nombre: string;
}

export interface Mensaje {
  id: number;
  mensaje: string;
  imagen?: string;
  evento_comercial?:
    | { tipo: 'cita_inmobiliaria'; id: number; version: number }
    | { tipo: 'propuesta_producto'; id: number; solicitud_id: number };
  remitente: RemitenteMensaje;
  fecha_envio: string;
}
