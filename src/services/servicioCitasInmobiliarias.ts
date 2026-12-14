import type { RespuestaApi } from 'src/models/Api';
import { servicioApi } from './servicioApi';

export interface CitaInmobiliaria {
  id: number;
  conversacion_id: number;
  inicio: string;
  fin: string;
  lugar: string;
  estado: 'pendiente' | 'confirmada' | 'cancelada' | 'realizada' | 'inasistencia' | 'reprogramacion_solicitada';
  version: number;
  inmueble?: { titulo: string };
  conversacion?: { usuario?: { name: string } };
}

export interface HorarioCita {
  inicio: string;
  duracion?: number;
  lugar?: string;
}

export async function listarCitas(conversacionId: number): Promise<CitaInmobiliaria[]> {
  const respuesta = await servicioApi.get<RespuestaApi<{ citas: CitaInmobiliaria[] }>>(`/conversaciones/${conversacionId}/citas`);
  return respuesta.data.datos.citas;
}

export async function agendarCita(conversacionId: number, horario: HorarioCita, clave: string): Promise<void> {
  await servicioApi.post(`/administracion/conversaciones/${conversacionId}/citas`, { ...horario, clave });
}

export async function actualizarCita(cita: CitaInmobiliaria, accion: string, datos: Partial<HorarioCita> & { motivo?: string }): Promise<void> {
  await servicioApi.patch(`/conversaciones/${cita.conversacion_id}/citas/${cita.id}`, { ...datos, accion, version: cita.version });
}

export async function listarAgenda(page: number, filtro: string, inmuebleId?: number): Promise<{ data: CitaInmobiliaria[]; last_page: number }> {
  const respuesta = await servicioApi.get<RespuestaApi<{ agenda: { data: CitaInmobiliaria[]; last_page: number } }>>('/administracion/citas-inmobiliarias', { params: { page, filtro, inmueble_id: inmuebleId } });
  return respuesta.data.datos.agenda;
}
