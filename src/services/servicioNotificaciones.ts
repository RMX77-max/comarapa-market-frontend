import type { RespuestaApi } from 'src/models/Api';
import type { Notificacion } from 'src/models/Notificacion';
import { servicioApi } from './servicioApi';

export async function listarNotificaciones(): Promise<{
  notificaciones: Notificacion[];
  no_leidas: number;
}> {
  const respuesta = await servicioApi.get<
    RespuestaApi<{ notificaciones: Notificacion[]; no_leidas: number }>
  >('/notificaciones');
  const datos = respuesta.data.datos;
  if (process.env.PRESTAMOS_HABILITADOS === 'true') return datos;
  const notificaciones = datos.notificaciones.filter(({ tipo, ruta, datos: detalle }) =>
    !tipo.includes('prestamo') && !ruta?.includes('prestamo') &&
    !detalle?.prestamo_id && !detalle?.solicitud_prestamo_id,
  );
  return { notificaciones, no_leidas: notificaciones.filter((notificacion) => !notificacion.leida).length };
}

export async function marcarNotificacionLeida(id: number): Promise<void> {
  await servicioApi.patch(`/notificaciones/${id}/leer`);
  window.dispatchEvent(new Event('comarapa-market:notificacion-recibida'));
}

export async function marcarTodasLeidas(): Promise<void> {
  await servicioApi.patch('/notificaciones/leer-todas');
  window.dispatchEvent(new Event('comarapa-market:notificacion-recibida'));
}
