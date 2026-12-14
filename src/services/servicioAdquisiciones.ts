import type { RespuestaApi } from 'src/models/Api';
import type { PropuestaProducto } from './servicioServiciosEspeciales';
import { servicioApi } from './servicioApi';
import { descargarBlob } from './servicioOperaciones';

export interface Reventa {
  id: number;
  codigo: string;
  conversacion_id: number;
  estado: string;
  precio_final: string;
  costo_envio: string;
  total_cobrado: string;
  gastos: string | null;
  pago_confirmado_en: string | null;
  producto_entregado_en: string | null;
  reembolsado_en: string | null;
  comprador?: { name: string };
}

export interface Adquisicion {
  id: number;
  codigo: string;
  solicitud_producto_id: number;
  conversacion_id: number;
  costo: string;
  metodo_pago: 'qr' | 'efectivo' | null;
  referencia_recojo: string | null;
  observaciones: string | null;
  comprobante_nombre: string | null;
  created_at: string;
  pagado_en: string | null;
  pago_confirmado_proveedor_en?: string | null;
  recogido_en: string | null;
  cancelado_en: string | null;
  devuelto_en: string | null;
  reintegrado_en: string | null;
  producto: { id: number; titulo: string; estado: string; descripcion?: string };
  proveedor: { name: string; telefono?: string | null };
  ventas: Reventa[];
}

export interface ContextoSolicitud {
  solicitud: { id: number; nombre: string; descripcion: string; estado: string; presupuesto: string | null; solicitante: string; imagenes: string[] };
  chats: { id: number; tipo: string; usuario: { id: number; name: string } }[];
  compra: Adquisicion | null;
  oferta: { descripcion?: string; precio_pretendido?: number | string | null; precio_negociado?: number } | null;
  propuestas: PropuestaProducto[];
  foto_adquisicion: string | null;
  qr_proveedor?: boolean;
  chat_solicitante_id: number | null;
  historial_compra: { id: number; accion: string; actor?: { name: string } | null; created_at: string }[];
  fotos_proveedor: { id: number; url: string }[];
}

export async function contextoSolicitud(chat: number, compra?: number) {
  return (await servicioApi.get<RespuestaApi<ContextoSolicitud>>(`/administracion/conversaciones/${chat}/solicitud`, { params: { compra } })).data.datos;
}
export async function contactarSolicitante(id: number, comprador?: number) {
  const { data } = await servicioApi.post<RespuestaApi<{ conversacion_id: number }>>(`/administracion/solicitudes-productos/${id}/contactar`, comprador ? { comprador_id: comprador } : {});
  return data.datos.conversacion_id;
}
export async function registrarCompra(chat: number, formulario: FormData) {
  await servicioApi.post(`/administracion/conversaciones/${chat}/adquisiciones`, formulario);
}
export async function eventoAdquisicion(id: number, formulario: FormData) {
  await servicioApi.post(`/administracion/adquisiciones/${id}/eventos`, formulario);
}
export async function listarAdquisiciones(filtro: string, page: number) {
  const { data } = await servicioApi.get<RespuestaApi<{ compras: { data: Adquisicion[]; last_page: number } }>>('/administracion/adquisiciones', { params: { filtro, page } });
  return data.datos.compras;
}
export async function comprobanteAdquisicion(id: number, nombre: string) {
  const { data } = await servicioApi.get<Blob>(`/adquisiciones/${id}/comprobante`, { responseType: 'blob' });
  descargarBlob(data, nombre);
}
