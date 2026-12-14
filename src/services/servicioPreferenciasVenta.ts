import type { RespuestaApi } from 'src/models/Api';
import { servicioApi } from './servicioApi';

export interface PreferenciasVenta {
  metodo_pago: 'efectivo' | 'qr' | null;
  tiene_qr: boolean;
  direccion_recoleccion: string | null;
  ubicacion_recoleccion_url: string | null;
}

export async function obtenerPreferenciasVenta(): Promise<PreferenciasVenta> {
  return (await servicioApi.get<RespuestaApi<{ preferencias: PreferenciasVenta }>>('/perfil/preferencias-venta')).data.datos.preferencias;
}

export async function guardarPreferenciasVenta(datos: { metodo_pago: 'efectivo' | 'qr'; direccion_recoleccion: string; ubicacion_recoleccion_url: string; qr?: File }): Promise<PreferenciasVenta> {
  const formulario = new FormData();
  formulario.append('metodo_pago', datos.metodo_pago);
  formulario.append('direccion_recoleccion', datos.direccion_recoleccion);
  formulario.append('ubicacion_recoleccion_url', datos.ubicacion_recoleccion_url);
  if (datos.qr) formulario.append('qr_pago', datos.qr);
  return (await servicioApi.post<RespuestaApi<{ preferencias: PreferenciasVenta }>>('/perfil/preferencias-venta', formulario)).data.datos.preferencias;
}
