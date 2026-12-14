import type { Paginacion, RespuestaApi } from 'src/models/Api';
import type { AccionConversacion, Conversacion, FiltroConversaciones } from 'src/models/Conversacion';
import type { Mensaje } from 'src/models/Mensaje';
import { servicioApi } from './servicioApi';

export async function crearConversacion(
  productoId: number,
  mensaje?: string,
): Promise<Conversacion> {
  return abrirConversacion({ producto_id: productoId }, mensaje);
}

export async function abrirConversacionDePropuesta(productoId: number, propuestaId: number): Promise<Conversacion> {
  const respuesta = await servicioApi.post<RespuestaApi<{ conversacion: Conversacion }>>('/conversaciones', {
    producto_id: productoId,
    propuesta_id: propuestaId,
  });
  return respuesta.data.datos.conversacion;
}

export async function crearConversacionInmueble(
  inmuebleId: number,
  mensaje?: string,
): Promise<Conversacion> {
  return abrirConversacion({ inmueble_id: inmuebleId }, mensaje);
}

async function abrirConversacion(publicacion: { producto_id: number } | { inmueble_id: number }, mensaje?: string): Promise<Conversacion> {
  const respuesta = await servicioApi.post<RespuestaApi<{ conversacion: Conversacion }>>(
    '/conversaciones',
    { ...publicacion, mensaje },
  );
  const conversacion = respuesta.data.datos.conversacion;
  if (respuesta.status === 200 && mensaje) await enviarMensaje(conversacion.id, mensaje);
  return conversacion;
}

export async function listarConversaciones(
  page = 1,
  opciones?: { buscar: string; filtro: FiltroConversaciones; priorizar: boolean },
): Promise<{ conversaciones: Conversacion[]; paginacion: Paginacion }> {
  const respuesta = await servicioApi.get<
    RespuestaApi<{ conversaciones: Conversacion[]; paginacion: Paginacion }>
  >(opciones ? '/administracion/conversaciones' : '/conversaciones', {
    params: { page, ...opciones, priorizar: opciones ? Number(opciones.priorizar) : undefined },
  });
  const datos = respuesta.data.datos;
  if (process.env.PRESTAMOS_HABILITADOS === 'true') return datos;
  return {
    ...datos,
    conversaciones: datos.conversaciones.filter((conversacion) => !conversacion.solicitud_prestamo_id),
  };
}

export async function obtenerConversacion(
  id: number,
  antesDe?: number,
  silencioso = false,
): Promise<{
  conversacion: Conversacion;
  mensajes: Mensaje[];
  paginacion: Paginacion;
}> {
  const respuesta = await servicioApi.get<
    RespuestaApi<{ conversacion: Conversacion; mensajes: Mensaje[]; paginacion: Paginacion }>
  >(`/conversaciones/${id}`, {
    params: { antes_de: antesDe, silencioso: Number(silencioso), actualizacion: Date.now() },
    headers: { 'Cache-Control': 'no-cache' },
  });
  if (process.env.PRESTAMOS_HABILITADOS !== 'true' && respuesta.data.datos.conversacion.solicitud_prestamo_id) {
    throw new Error('Esta conversación no está disponible en esta versión.');
  }
  return respuesta.data.datos;
}

export async function gestionarConversacion(id: number, accion: AccionConversacion, administradorId?: number): Promise<void> {
  await servicioApi.patch(`/administracion/conversaciones/${id}`, { accion, administrador_id: administradorId });
}

export async function listarAdministradoresAsignables(): Promise<{ id: number; nombre: string }[]> {
  const respuesta = await servicioApi.get<RespuestaApi<{ administradores: { id: number; nombre: string }[] }>>('/administracion/conversaciones/asignables');
  return respuesta.data.datos.administradores;
}

export async function enviarMensaje(id: number, mensaje: string, imagen?: File): Promise<Mensaje> {
  const formulario = new FormData();
  if (imagen) {
    formulario.append('imagen', imagen);
    if (mensaje) formulario.append('mensaje', mensaje);
  }
  const respuesta = await servicioApi.post<RespuestaApi<{ mensaje: Mensaje }>>(
    `/conversaciones/${id}/mensajes`,
    imagen ? formulario : { mensaje },
  );
  return respuesta.data.datos.mensaje;
}
