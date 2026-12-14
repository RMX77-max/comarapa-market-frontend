import type { RespuestaApi } from 'src/models/Api';
import type { DeliveryDisponible, Envio } from 'src/models/Envio';
import { servicioApi } from './servicioApi';

export async function listarEnviosAdministracion(params?: { estado?: string; buscar?: string }): Promise<Envio[]> {
  return (await servicioApi.get<RespuestaApi<{ envios: Envio[] }>>('/administracion/envios', { params })).data.datos.envios;
}

export async function listarDeliveries(): Promise<DeliveryDisponible[]> {
  return (await servicioApi.get<RespuestaApi<{ deliveries: DeliveryDisponible[] }>>('/administracion/deliverys')).data.datos.deliveries;
}

export async function asignarEnvio(ordenId: number, deliveryId: number, observacion?: string): Promise<Envio> {
  return (await servicioApi.post<RespuestaApi<{ envio: Envio }>>(`/administracion/ordenes/${ordenId}/envio`, {
    delivery_id: deliveryId, observacion,
  })).data.datos.envio;
}

export async function confirmarRendicion(envioId: number, monto: number, notas?: string): Promise<Envio> {
  return (await servicioApi.post<RespuestaApi<{ envio: Envio }>>(`/administracion/envios/${envioId}/confirmar-rendicion`, {
    monto, notas,
  })).data.datos.envio;
}

export async function listarMisEnvios(): Promise<Envio[]> {
  return (await servicioApi.get<RespuestaApi<{ envios: Envio[] }>>('/delivery/envios')).data.datos.envios;
}

export async function actualizarMiEnvio(envioId: number, accion: string, datos: { monto?: number; observacion?: string } = {}): Promise<Envio> {
  return (await servicioApi.patch<RespuestaApi<{ envio: Envio }>>(`/delivery/envios/${envioId}`, { accion, ...datos })).data.datos.envio;
}
