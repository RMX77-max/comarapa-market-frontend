import type { RespuestaApi } from 'src/models/Api';
import type { Conversacion } from 'src/models/Conversacion';
import type { ArchivoPrestamo } from './servicioPrestamos';
import { servicioApi } from './servicioApi';
export interface PropuestaProducto {
  id: number;
  producto_id: number;
  conversacion_id?: number | null;
  titulo: string;
  precio: number | string;
  observacion: string | null;
  respuesta_usuario: string | null;
  estado: 'enviada' | 'interes' | 'cambios_solicitados' | 'rechazada' | 'retirada';
  created_at?: string;
  url_imagen?: string | null;
  detalle_adquirido?: { descripcion: string; disponible: boolean; foto: string | null } | null;
  envio_ofrecido?: string | null;
}

export interface SolicitudProductoEspecial {
  usuario_id?: number;
  compra_vinculada?: { id: number; codigo: string; conversacion_id: number; pagado_en: string | null; recogido_en: string | null } | null;
  venta_vinculada?: { codigo: string; conversacion_id: number; estado: string } | null;
  chat_solicitante_id?: number | null;
  chat_proveedor_id?: number | null;
  orden?: { id: number; codigo: string } | null;
  contenido_publico?: { nombre: string; ciudad: string; descripcion: string; mostrar_fotos: boolean } | null;
  ofertas_count?: number;
  imagenes_referencia?: string[];
  id: number;
  nombre: string;
  ciudad: string;
  presupuesto: number | null;
  descripcion: string;
  estado: string;
  respuesta: string | null;
  aclaracion_usuario?: string | null;
  created_at?: string;
  updated_at?: string;
  propuestas?: PropuestaProducto[];
  usuario?: { name: string; email: string; telefono?: string | null };
}
export interface SolicitudPrestamo {
  id: number;
  nombre: string;
  ciudad: string;
  monto_solicitado: number;
  frecuencia_pago?: 'mensual' | 'trimestral' | 'pago_unico' | null;
  forma_pago_capital?: 'capital_e_interes' | 'solo_interes_y_capital_final' | null;
  objeto_garantia: string;
  descripcion_garantia?: string | null;
  version_revision?: number;
  campos_correccion?: string[] | null;
  prestamo_id?: number | null;
  documentos?: ArchivoPrestamo[];
  imagenes_garantia: string[];
  estado: string;
  respuesta: string | null;
  aclaracion_usuario?: string | null;
  created_at?: string;
  updated_at?: string;
  usuario?: { name: string; email: string };
}
export interface Inmueble {
  id: number;
  titulo: string;
  ciudad: string;
  zona: string | null;
  tipo_inmueble: string;
  tipo_operacion: string;
  precio: number;
  precio_solicitado: number;
  precio_publico?: number | null;
  descripcion: string;
  imagenes: string[];
  estado: string;
  motivo_revision: string | null;
  condicion_servicio?: string;
  porcentaje_servicio_venta?: number;
  cargo_servicio_alquiler?: number;
  resultado_cierre?: string | null;
  precio_cierre?: number | null;
  monto_servicio_cobrado?: number | null;
  comision_pendiente?: number;
  movimientos_comision?: { id: number; monto: string; metodo_pago: string | null; registrado_en: string }[];
  conversacion_cierre_id?: number | null;
  cerrado_en?: string | null;
  conversaciones_count?: number;
  proxima_cita?: string | null;
  created_at?: string;
  updated_at?: string;
  usuario?: { id?: number; name: string; email: string | null; telefono?: string | null };
}
export async function crearSolicitudProducto(
  datos: Pick<SolicitudProductoEspecial, 'nombre' | 'ciudad' | 'presupuesto' | 'descripcion'> & { clave_creacion: string },
  imagenes: File[],
): Promise<SolicitudProductoEspecial> {
  const formulario = new FormData();
  for (const [campo, valor] of Object.entries(datos)) {
    if (valor !== null) formulario.append(campo, String(valor));
  }
  imagenes.forEach((imagen) => formulario.append('imagenes[]', imagen));
  return (await servicioApi.post<RespuestaApi<{ solicitud: SolicitudProductoEspecial }>>('/solicitudes-productos', formulario)).data.datos.solicitud;
}
export async function misSolicitudesProductos(): Promise<SolicitudProductoEspecial[]> {
  return (
    await servicioApi.get<RespuestaApi<{ solicitudes: SolicitudProductoEspecial[] }>>(
      '/solicitudes-productos',
    )
  ).data.datos.solicitudes;
}
export type NecesidadPublica = Pick<SolicitudProductoEspecial, 'id' | 'nombre' | 'ciudad' | 'descripcion' | 'presupuesto' | 'created_at' | 'imagenes_referencia'>;

export async function abrirOferta(id: number): Promise<Conversacion> {
  return (await servicioApi.post<RespuestaApi<{ conversacion: Conversacion }>>(`/necesidades-productos/${id}/ofrecer`)).data.datos.conversacion;
}

export interface OfertaSolicitud {
  descripcion: string;
  estado_producto: string | null;
  precio_pretendido: number | null;
  precio_negociado: number | null;
  producto_id: number | null;
  estado: string;
}
export async function listarOfertas(id: number) {
  return (await servicioApi.get<RespuestaApi<{ ofertas: {
    id: number;
    vendedor: string;
    oferta: OfertaSolicitud | null;
    publicacion?: { titulo: string; url_imagen: string | null; disponible: boolean } | null;
    historial: { id: number; fecha: string; oferta: OfertaSolicitud }[];
  }[] }>>(`/administracion/solicitudes-productos/${id}/ofertas`)).data.datos.ofertas;
}
export async function guardarOferta(id: number, chat: number, oferta: OfertaSolicitud) {
  await servicioApi.put(`/administracion/solicitudes-productos/${id}/ofertas/${chat}`, oferta);
}

export async function listarNecesidadesProductos(): Promise<NecesidadPublica[]> {
  return (
    await servicioApi.get<RespuestaApi<{ necesidades: NecesidadPublica[] }>>(
      '/necesidades-productos',
    )
  ).data.datos.necesidades;
}
export async function crearSolicitudPrestamo(datos: FormData): Promise<SolicitudPrestamo> {
  return (await servicioApi.post<RespuestaApi<{ solicitud: SolicitudPrestamo }>>('/solicitudes-prestamos', datos)).data.datos.solicitud;
}
export async function misSolicitudesPrestamos(): Promise<SolicitudPrestamo[]> {
  return (
    await servicioApi.get<RespuestaApi<{ solicitudes: SolicitudPrestamo[] }>>(
      '/solicitudes-prestamos',
    )
  ).data.datos.solicitudes;
}
export interface EventoSolicitud {
  id: number;
  fecha: string | null;
  estado: string;
  cambio_estado?: boolean;
  texto: string | null;
  origen: 'solicitante' | 'equipo';
  tipo?: 'seguimiento' | 'oferta' | 'propuesta';
}
export async function historialSolicitud(tipo: 'prestamos' | 'productos', id: number, gestion = false) {
  return (await servicioApi.get<RespuestaApi<{ historial: EventoSolicitud[] }>>(`/solicitudes-${tipo}/${id}/historial`, {
    params: gestion ? { gestion: 1 } : {},
  })).data.datos.historial;
}
export async function crearInmueble(datos: FormData): Promise<void> {
  await servicioApi.post('/inmuebles', datos);
}
export async function misInmuebles(): Promise<Inmueble[]> {
  return (await servicioApi.get<RespuestaApi<{ inmuebles: Inmueble[] }>>('/mis-inmuebles')).data
    .datos.inmuebles;
}
export async function listarInmuebles(): Promise<Inmueble[]> {
  return (await servicioApi.get<RespuestaApi<{ inmuebles: Inmueble[] }>>('/inmuebles')).data.datos
    .inmuebles;
}
export async function obtenerInmueble(id: number | string): Promise<Inmueble> {
  return (await servicioApi.get<RespuestaApi<{ inmueble: Inmueble }>>(`/inmuebles/${id}`)).data
    .datos.inmueble;
}
export async function listarServiciosAdmin(incluirPrestamos = true): Promise<{
  productos: SolicitudProductoEspecial[];
  inmuebles: Inmueble[];
  prestamos: SolicitudPrestamo[];
}> {
  return (
    await servicioApi.get<
      RespuestaApi<{
        productos: SolicitudProductoEspecial[];
        inmuebles: Inmueble[];
        prestamos: SolicitudPrestamo[];
      }>
    >('/administracion/servicios-especiales', {
      params: { incluir_prestamos: incluirPrestamos ? 1 : 0 },
    })
  ).data.datos;
}
export async function revisarSolicitudProducto(id: number, datos: object): Promise<void> {
  await servicioApi.patch(`/administracion/solicitudes-productos/${id}`, datos);
}
export async function enviarPropuestaProducto(id: number, datos: {
  producto_id: number;
  observacion: string;
  precio_propuesto: number | null;
  envio_ofrecido?: number | null;
  conversacion_oferta_id: number | null;
}): Promise<void> {
  await servicioApi.post(`/administracion/solicitudes-productos/${id}/propuestas`, datos);
}
export async function responderPropuestaProducto(
  solicitudId: number,
  propuestaId: number,
  estado: 'interes' | 'cambios_solicitados' | 'rechazada',
  respuesta: string,
): Promise<void> {
  await servicioApi.patch(`/solicitudes-productos/${solicitudId}/propuestas/${propuestaId}`, { estado, respuesta_usuario: respuesta });
}
export async function revisarPrestamo(id: number, datos: object): Promise<void> {
  await servicioApi.patch(`/administracion/solicitudes-prestamos/${id}`, datos);
}
export async function revisarInmueble(id: number, datos: object): Promise<void> {
  await servicioApi.patch(`/administracion/inmuebles/${id}`, datos);
}
export async function interesadosInmueble(id: number, page: number) {
  return (await servicioApi.get<RespuestaApi<{
    interesados: { data: { id: number; nombre: string | null }[]; last_page: number };
  }>>(`/administracion/inmuebles/${id}/interesados`, { params: { page } })).data.datos.interesados;
}
export async function aclararSolicitud(
  tipo: 'prestamos' | 'productos',
  id: number,
  aclaracion: string,
  version: string,
  versionRevision?: number,
): Promise<void> {
  await servicioApi.post(`/solicitudes-${tipo}/${id}/aclaracion`, { aclaracion, version, version_revision: versionRevision });
}
export async function registrarComisionInmueble(
  id: number,
  datos: { metodo_pago: 'efectivo' | 'qr'; referencia?: string },
): Promise<void> {
  await servicioApi.post(`/administracion/inmuebles/${id}/comision`, datos);
}
