import { isAxiosError } from 'axios';
import type { RespuestaApi } from 'src/models/Api';
import type { SolicitudPrestamo } from './servicioServiciosEspeciales';
import { obtenerMensajeError, servicioApi } from './servicioApi';
import { descargarBlob } from './servicioOperaciones';

export interface ArchivoPrestamo { nombre: string; url: string; foto: boolean }
export interface EventoPrestamo {
  id: number;
  tipo: string;
  fecha: string;
  metodo: string | null;
  capital: number;
  interes: number;
  entregado: number;
  revierte_id: number | null;
  responsable?: string;
  solicitante?: string;
  prestamo_id?: number;
  sentido?: 'entrada' | 'salida' | 'correccion';
  importe?: number;
  datos: { observacion?: string; motivo?: string; recibido_por?: string; vence_el?: string; imputaciones?: { cuota_id: number; capital: number; interes: number }[] };
  archivos: ArchivoPrestamo[];
}
export interface CuotaPrestamo {
  id: number;
  vence_el: string;
  capital: number;
  interes: number;
  capital_pendiente: number;
  interes_pendiente: number;
  vencido: number;
}
export interface ResumenPrestamo {
  id: number;
  codigo: string;
  solicitud_id: number | null;
  fecha?: string | null;
  whatsapp?: string | null;
  solicitante: string;
  capital: number;
  interes: number;
  total: number;
  capital_entregado: number;
  capital_recuperado: number;
  interes_recibido: number;
  capital_pendiente: number;
  interes_pendiente: number;
  total_pendiente: number;
  vencido: number;
  proximo_vencimiento: string | null;
  estado: string;
  estado_garantia: string;
  garantia_acordada: string;
}
export interface Prestamo extends ResumenPrestamo {
  condiciones: string;
  porcentaje?: string | null;
  base_calculo?: string | null;
  periodicidad?: string | null;
  modalidad: 'unico' | 'cuotas';
  permite_anticipos: boolean;
  comunicado_en: string | null;
  aceptado_en: string | null;
  entregado_en: string | null;
  version: number;
  imputacion_automatica: boolean;
  puede_ajustar: boolean;
  conversacion_id: number | null;
  garantia: null | {
    objeto: string; descripcion: string; serie?: string; conservacion: string; custodia?: string;
    recibida_en: string; devuelta_en: string | null; responsable_recepcion?: string;
  };
  cuotas: CuotaPrestamo[];
  eventos: EventoPrestamo[];
}
export interface ContextoPrestamo {
  solicitud: SolicitudPrestamo;
  prestamo: Prestamo | null;
  formalizacion_habilitada: boolean;
  puede_ajustar: boolean;
  telefono_solicitante?: string | null;
}
interface Pagina<T> { data: T[]; last_page: number }
export interface ClientePrestamo { id: number; nombre: string; telefono: string | null; cedula?: string; localidad?: string | null }
export interface SolicitudAdministrativaPrestamo extends SolicitudPrestamo { prestamo_id: number | null; telefono: string | null }
type Totales = Record<string, number>;
export interface FinanzasPrestamo {
  acumulado: Totales;
  periodo: Totales;
  desde: string;
  hasta: string;
  movimientos: Pagina<EventoPrestamo>;
}

export const bolivianosPrestamo = new Intl.NumberFormat('es-BO', { style: 'currency', currency: 'BOB' });
export const importePrestamo = (centavos: number) => bolivianosPrestamo.format(centavos / 100);
export const decimalPrestamo = (centavos: number) => `${Math.trunc(centavos / 100)}.${String(centavos % 100).padStart(2, '0')}`;
export const montoParaApi = (valor: string) => valor.trim().replace(',', '.');
export function centavosPrestamo(valor: string): number {
  const normalizado = montoParaApi(valor);
  if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(normalizado)) return NaN;
  const [entero, decimal = ''] = normalizado.split('.');
  return Number(entero) * 100 + Number(decimal.padEnd(2, '0'));
}
const formatoFecha = new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium', timeZone: 'America/La_Paz' });
export const fechaVencimiento = (fecha: string) => formatoFecha.format(new Date(fecha.length === 10 ? `${fecha}T12:00:00-04:00` : fecha.replace(' ', 'T') + (fecha.includes('T') ? '' : 'Z')));
export const CAMPOS_CORRECCION: Record<string, string> = {
  nombre: 'Nombre', ciudad: 'Localidad', monto_solicitado: 'Monto solicitado',
  objeto_garantia: 'Objeto ofrecido', descripcion_garantia: 'Descripción', imagenes: 'Fotografías',
  documentos: 'Documentos de evaluación',
};
export const ESTADOS_PRESTAMO: Record<string, string> = {
  por_formalizar: 'Acuerdo pendiente', activo: 'Al día', vencido: 'Vencido',
  pagado: 'Pagado · garantía pendiente', finalizado: 'Finalizado', cancelado: 'Cancelado',
  pendiente_recepcion: 'Pendiente de recepción', en_custodia: 'En custodia',
  pendiente_devolucion: 'Pendiente de devolución', devuelta: 'Devuelta',
};
export const EVENTOS_PRESTAMO: Record<string, string> = {
  condiciones: 'Condiciones registradas', condiciones_comunicadas: 'Condiciones comunicadas',
  acuerdo_aceptado: 'Acuerdo aceptado', garantia_recibida: 'Garantía recibida', dinero_entregado: 'Capital entregado',
  pago_recibido: 'Pago recibido', reversion_pago: 'Reversión de pago', garantia_devuelta: 'Garantía devuelta',
  custodia_resuelta: 'Custodia resuelta', cancelado: 'Acuerdo cancelado', cuota_reprogramada: 'Cuota reprogramada',
};
export const METODOS_PRESTAMO = [{ label: 'Efectivo', value: 'efectivo' }, { label: 'QR', value: 'qr' }, { label: 'Transferencia', value: 'transferencia' }];

export function obtenerErrorPrestamo(error: unknown): string {
  if (isAxiosError<{ errores?: Record<string, string[]> }>(error)) {
    const primerError = Object.values(error.response?.data?.errores ?? {}).flat().find(Boolean);
    if (primerError) return primerError;
  }
  return obtenerMensajeError(error);
}

export async function contextoPrestamo(id: number) {
  return (await servicioApi.get<RespuestaApi<ContextoPrestamo>>(`/solicitudes-prestamos/${id}/contexto`)).data.datos;
}
export async function verPrestamo(id: number) {
  return (await servicioApi.get<RespuestaApi<{ prestamo: Prestamo }>>(`/prestamos/${id}`)).data.datos.prestamo;
}
export async function listarSolicitudesPrestamo(params: object) {
  return (await servicioApi.get<RespuestaApi<{ solicitudes: Pagina<SolicitudAdministrativaPrestamo> }>>('/administracion/solicitudes-prestamos', { params })).data.datos.solicitudes;
}
export async function listarPrestamos(params: object) {
  return (await servicioApi.get<RespuestaApi<{ prestamos: Pagina<ResumenPrestamo>; formalizacion_habilitada: boolean; totales: { prestado: number; cobrado: number; pendiente: number } }>>('/administracion/prestamos', { params })).data.datos;
}
export async function listarPrestamosPropios(page = 1) {
  return (await servicioApi.get<RespuestaApi<{ prestamos: Pagina<ResumenPrestamo> }>>('/prestamos-propios', { params: { page } })).data.datos.prestamos;
}
export async function buscarClientesPrestamo(buscar: string) {
  return (await servicioApi.get<RespuestaApi<{ clientes: ClientePrestamo[]; usuarios: ClientePrestamo[] }>>('/administracion/clientes-prestamos', { params: { buscar } })).data.datos;
}
export async function registrarPrestamo(datos: FormData) {
  return (await servicioApi.post<RespuestaApi<{ prestamo: Prestamo }>>('/administracion/prestamos', datos)).data.datos.prestamo;
}
export async function conversarSolicitudPrestamo(id: number) {
  const respuesta = await servicioApi.post<RespuestaApi<{ conversacion_id: number }>>(`/solicitudes-prestamos/${id}/conversacion`);
  return respuesta.data.datos.conversacion_id;
}
export async function finanzasPrestamos(params: object) {
  return (await servicioApi.get<RespuestaApi<FinanzasPrestamo>>('/administracion/prestamos/finanzas', { params })).data.datos;
}
export async function guardarCondiciones(id: number, datos: FormData) {
  await servicioApi.post(`/administracion/solicitudes-prestamos/${id}/condiciones`, datos);
}
export async function responderCondicionesPrestamo(id: number, datos: { accion: 'aceptar' | 'solicitar_cambios' | 'rechazar'; comentario?: string; version: number }) {
  return (await servicioApi.post<RespuestaApi<{ prestamo: Prestamo }>>(`/solicitudes-prestamos/${id}/respuesta-condiciones`, datos)).data.datos.prestamo;
}
export async function registrarEventoPrestamo(id: number, accion: string, datos: FormData) {
  await servicioApi.post(`/administracion/prestamos/${id}/eventos/${accion}`, datos);
}
export async function corregirSolicitudPrestamo(id: number, datos: FormData) {
  await servicioApi.post(`/solicitudes-prestamos/${id}/correcciones`, datos);
}
export async function descargarArchivoPrestamo(archivo: ArchivoPrestamo) {
  const { data } = await servicioApi.get<Blob>(archivo.url, { responseType: 'blob' });
  descargarBlob(data, archivo.nombre);
}
