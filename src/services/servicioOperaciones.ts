import { servicioApi } from './servicioApi';
import type { RespuestaApi } from 'src/models/Api';
import type { Producto } from 'src/models/Producto';
import type { CalificacionVendedor, MovimientoCaja, OperacionVenta } from 'src/models/OperacionVenta';
export const canalesComerciales = [
  { label: 'Mensajes de la aplicación', value: 'aplicacion' },
  { label: 'WhatsApp', value: 'whatsapp' },
  { label: 'Presencial', value: 'presencial' },
  { label: 'Otro', value: 'otro' },
];

export interface VerificacionDisponibilidad {
  vigente?: boolean;
  id: number;
  resultado: 'confirmada' | 'no_disponible';
  canal: string;
  registrado_en: string;
  observacion: string | null;
}

export async function abrirNegociacion(producto: number, comprador: number) {
  return (await servicioApi.post<RespuestaApi<{ conversacion_id: number }>>(`/administracion/productos/${producto}/negociacion`, {
    comprador_id: comprador,
  })).data.datos.conversacion_id;
}

export async function consultarDisponibilidad(id: number, verificacion?: {
  resultado: VerificacionDisponibilidad['resultado']; canal?: string; observacion?: string; retirar?: boolean;
}) {
  const ruta = `/administracion/conversaciones/${id}/disponibilidad`;
  const respuesta = verificacion
    ? await servicioApi.post<RespuestaApi<{ verificaciones: VerificacionDisponibilidad[] }>>(ruta, verificacion)
    : await servicioApi.get<RespuestaApi<{ verificaciones: VerificacionDisponibilidad[] }>>(ruta);
  return respuesta.data.datos.verificaciones;
}
export interface SolicitudSoporte {
  id: number;
  asunto: string;
  mensaje: string;
  estado: string;
  respuesta: string | null;
  created_at: string;
  usuario?: { name: string; email: string };
  producto?: Pick<Producto, 'id' | 'titulo' | 'estado' | 'estado_moderacion'> | null;
}
export interface ReporteAdmin {
  id: number;
  categoria: string;
  descripcion: string;
  estado: string;
  created_at: string;
  resolucion?: string | null;
  producto?: { id: number; titulo: string } | null;
  reportante?: { name: string };
}
export interface RespuestaAtencion {
  id: number;
  fecha: string;
  texto: string;
}
export async function listarRespuestasAtencion(tipo: 'soporte' | 'reportes', id: number): Promise<RespuestaAtencion[]> {
  return (await servicioApi.get<RespuestaApi<{ respuestas: RespuestaAtencion[] }>>(`/administracion/${tipo}/${id}/respuestas`)).data.datos.respuestas;
}
export interface ConfiguracionQr {
  banco: string;
  titular: string;
  moneda: string;
  url_imagen: string;
}
export type Orden = OperacionVenta & {
  producto?: { id: number; titulo: string; estado: string; url_imagen: string | null };
};
export interface ResumenCaja {
  pendiente_adquisiciones?: number;
  pendiente_reintegros_adquisiciones?: number;
  desde: string;
  hasta: string;
  productos_vendidos: number;
  ingresos: number;
  egresos: number;
  saldo: number;
  flujo_neto?: number;
  cobrado_ventas?: number;
  pendiente_cobro?: number;
  pendiente_vendedores?: number;
  pendiente_reembolso?: number;
  pagado_vendedores: number;
  gastos: number;
}
export interface MovimientoCajaAdmin extends MovimientoCaja {
  orden_id: number | null;
  inmueble_id?: number | null;
  administrador?: string | null;
  codigo: string | null;
  producto: string | null;
}
export interface RecuperacionManual {
  solicitud_id: number;
  secreto: string;
}
export async function solicitarRecuperacion(telefono: string): Promise<RecuperacionManual> {
  return (
    await servicioApi.post<RespuestaApi<RecuperacionManual>>('/recuperar-contrasena', { telefono })
  ).data.datos;
}
export async function verificarCodigoRecuperacion(
  solicitud_id: number,
  secreto: string,
  codigo: string,
): Promise<void> {
  await servicioApi.post('/recuperar-contrasena/verificar', { solicitud_id, secreto, codigo });
}
export async function consultarRecuperacion(
  solicitud_id: number,
  secreto: string,
): Promise<boolean> {
  return (
    await servicioApi.post<RespuestaApi<{ aprobada: boolean }>>('/recuperar-contrasena/estado', {
      solicitud_id,
      secreto,
    })
  ).data.datos.aprobada;
}
export async function restablecerContrasena(datos: Record<string, string>): Promise<void> {
  await servicioApi.post('/restablecer-contrasena', datos);
}
export async function crearSoporte(datos: {
  asunto: string;
  mensaje: string;
  producto_id?: number | null;
}): Promise<void> {
  await servicioApi.post('/soporte', datos);
}
export async function listarSoportePropio(): Promise<SolicitudSoporte[]> {
  return (await servicioApi.get<RespuestaApi<{ solicitudes: SolicitudSoporte[] }>>('/soporte')).data
    .datos.solicitudes;
}
export async function listarPublicacionesActivasSoporte(): Promise<Producto[]> {
  return (
    await servicioApi.get<RespuestaApi<{ productos: Producto[] }>>('/soporte/publicaciones-activas')
  ).data.datos.productos;
}
export async function listarSoporteAdmin(): Promise<SolicitudSoporte[]> {
  return (
    await servicioApi.get<RespuestaApi<{ solicitudes: SolicitudSoporte[] }>>(
      '/administracion/soporte',
    )
  ).data.datos.solicitudes;
}
export async function actualizarSoporte(id: number, datos: object): Promise<void> {
  await servicioApi.patch(`/administracion/soporte/${id}`, datos);
}
export async function crearReporte(datos: object): Promise<void> {
  await servicioApi.post('/reportes', datos);
}
export async function listarReportesAdmin(): Promise<ReporteAdmin[]> {
  return (
    await servicioApi.get<RespuestaApi<{ reportes: ReporteAdmin[] }>>('/administracion/reportes')
  ).data.datos.reportes;
}
export async function resolverReporte(id: number, datos: object): Promise<void> {
  await servicioApi.patch(`/administracion/reportes/${id}`, datos);
}
export async function listarOrdenes(): Promise<Orden[]> {
  return (await servicioApi.get<RespuestaApi<{ ordenes: Orden[] }>>('/ordenes')).data.datos.ordenes;
}
export async function listarVentas(): Promise<Orden[]> {
  return (await servicioApi.get<RespuestaApi<{ ordenes: Orden[] }>>('/ventas')).data.datos.ordenes;
}
export async function guardarCalificacionVendedor(ordenId: number, datos: { puntuacion: number; comentario?: string }): Promise<CalificacionVendedor> {
  return (await servicioApi.put<RespuestaApi<{ calificacion: CalificacionVendedor }>>(`/ordenes/${ordenId}/calificacion-vendedor`, datos)).data.datos.calificacion;
}
export async function listarCalificacionesVendedor(ordenId: number): Promise<CalificacionVendedor[]> {
  return (await servicioApi.get<RespuestaApi<{ calificaciones: CalificacionVendedor[] }>>(`/ordenes/${ordenId}/calificaciones-vendedor`)).data.datos.calificaciones;
}
export async function listarOrdenesAdmin(): Promise<Orden[]> {
  return (await servicioApi.get<RespuestaApi<{ ordenes: Orden[] }>>('/administracion/ordenes')).data
    .datos.ordenes;
}
export async function listarOrdenesAdminPaginadas(params: { page: number; buscar: string; fecha: string; filtro: string; priorizar_pendientes?: 1 }) {
  return (await servicioApi.get<RespuestaApi<{
    ordenes: (Orden & { requiere_atencion?: boolean })[];
    paginacion?: { ultima_pagina: number; total: number };
  }>>('/administracion/ordenes', { params })).data.datos;
}
export async function obtenerResumenCaja(params?: { desde: string; hasta: string }): Promise<{
  resumen: ResumenCaja;
  movimientos: MovimientoCajaAdmin[];
}> {
  return (
    await servicioApi.get<
      RespuestaApi<{ resumen: ResumenCaja; movimientos: MovimientoCajaAdmin[] }>
    >('/administracion/caja/resumen', { params })
  ).data.datos;
}
export async function obtenerConfiguracionPago(): Promise<ConfiguracionQr | null> {
  return (
    await servicioApi.get<RespuestaApi<{ configuracion: ConfiguracionQr | null }>>(
      '/administracion/configuracion-pago',
    )
  ).data.datos.configuracion;
}
export async function guardarConfiguracionPago(datos: FormData): Promise<void> {
  await servicioApi.post('/administracion/configuracion-pago', datos);
}

export async function crearOperacionDesdeConversacion(
  conversacionId: number,
  datos: {
    precio_final: number;
    cantidad?: number;
    propuesta_id?: number;
    adquisicion_id?: number;
    costo_envio: number;
    direccion_entrega?: string;
    ubicacion_entrega_url?: string;
    metodo_pago: 'efectivo' | 'qr';
    momento_pago?: 'contra_entrega' | 'anticipado';
    notas?: string;
    canal_acuerdo?: string;
    referencia_acuerdo?: string;
    acuerdo_confirmado?: boolean;
    importe_vendedor?: number;
  },
): Promise<OperacionVenta> {
  const respuesta = await servicioApi.post<RespuestaApi<{ orden: OperacionVenta }>>(
    `/administracion/conversaciones/${conversacionId}/operacion`,
    datos,
  );
  return respuesta.data.datos.orden;
}

export async function registrarPagoVendedor(
  ordenId: number,
  metodo: 'qr' | 'efectivo',
  comprobante?: File,
): Promise<OperacionVenta> {
  const datos = new FormData();
  datos.append('metodo_pago_vendedor', metodo);
  if (comprobante) datos.append('comprobante', comprobante);
  return (
    await servicioApi.post<RespuestaApi<{ orden: OperacionVenta }>>(
      `/administracion/ordenes/${ordenId}/pago-vendedor`,
      datos,
    )
  ).data.datos.orden;
}

export async function subirQrVendedor(ordenId: number, archivo: File): Promise<OperacionVenta> {
  const datos = new FormData();
  datos.append('qr', archivo);
  return (
    await servicioApi.post<RespuestaApi<{ orden: OperacionVenta }>>(
      `/ordenes/${ordenId}/qr-vendedor`,
      datos,
    )
  ).data.datos.orden;
}
export async function responderPagoVendedor(
  ordenId: number,
  accion: 'confirmar' | 'reportar',
  motivo?: string,
): Promise<OperacionVenta> {
  return (
    await servicioApi.patch<RespuestaApi<{ orden: OperacionVenta }>>(
      `/ordenes/${ordenId}/pago-vendedor`,
      { accion, motivo },
    )
  ).data.datos.orden;
}
export async function descargarArchivoVendedor(
  ordenId: number,
  tipo: 'qr-vendedor' | 'comprobante-pago-vendedor',
  nombre: string,
): Promise<void> {
  descargarBlob(await obtenerArchivoVendedor(ordenId, tipo), nombre);
}

export async function obtenerArchivoVendedor(
  ordenId: number,
  tipo: 'qr-vendedor' | 'comprobante-pago-vendedor',
): Promise<Blob> {
  const respuesta = await servicioApi.get<Blob>(`/ordenes/${ordenId}/${tipo}`, {
    responseType: 'blob',
  });
  return respuesta.data;
}

export async function actualizarOperacion(
  ordenId: number,
  datos: { accion: string; monto?: number; fecha_evento?: string; ingreso_verificado?: boolean; aceptacion_confirmada?: boolean; canal_aceptacion?: string; referencia?: string; notas?: string; motivo?: string; version_comprobante?: string; clave_idempotencia?: string },
): Promise<OperacionVenta> {
  const respuesta = await servicioApi.patch<RespuestaApi<{ orden: OperacionVenta }>>(
    `/administracion/ordenes/${ordenId}`,
    datos,
  );
  return respuesta.data.datos.orden;
}

export async function subirComprobante(ordenId: number, archivo: File, origen?: string, recibido?: string, observacion?: string): Promise<OperacionVenta> {
  const datos = new FormData();
  datos.append('comprobante', archivo);
  if (origen) datos.append('origen', origen);
  if (recibido) datos.append('recibido_en', recibido);
  if (observacion) datos.append('observacion', observacion);
  const respuesta = await servicioApi.post<RespuestaApi<{ orden: OperacionVenta }>>(
    `/ordenes/${ordenId}/comprobante`,
    datos,
  );
  return respuesta.data.datos.orden;
}

export interface VersionComprobante {
  id: number;
  nombre: string;
  estado: string;
  origen: string;
  registrado_en: string | null;
  motivo_rechazo: string | null;
}

export async function historialComprobantes(ordenId: number) {
  return (await servicioApi.get<RespuestaApi<{ comprobantes: VersionComprobante[] }>>(
    `/administracion/ordenes/${ordenId}/comprobantes`,
  )).data.datos.comprobantes;
}

export async function descargarComprobanteHistorico(ordenId: number, version: VersionComprobante) {
  const { data } = await servicioApi.get<Blob>(
    `/administracion/ordenes/${ordenId}/comprobantes/${version.id}`, { responseType: 'blob' },
  );
  descargarBlob(data, version.nombre);
}

export async function obtenerArchivoOperacion(ordenId: number, tipo: 'qr' | 'comprobante', version?: string): Promise<Blob> {
  const respuesta = await servicioApi.get<Blob>(`/ordenes/${ordenId}/${tipo}`, {
    responseType: 'blob',
    ...(version ? { params: { version } } : {}),
  });
  return respuesta.data;
}

export async function descargarArchivoOperacion(
  ordenId: number,
  tipo: 'qr' | 'comprobante',
  nombre: string,
): Promise<void> {
  descargarBlob(await obtenerArchivoOperacion(ordenId, tipo), nombre);
}

export function descargarBlob(archivo: Blob, nombre: string): void {
  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.style.display = 'none';
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
