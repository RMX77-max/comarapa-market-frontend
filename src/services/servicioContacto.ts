import { servicioApi } from './servicioApi';
import type { RespuestaApi } from 'src/models/Api';

export interface ContactoInstitucional {
  nombre: string;
  telefono: string | null;
  habilitado: boolean;
  mensaje: string;
}

let consulta: Promise<ContactoInstitucional> | undefined;

export function obtenerContactoInstitucional() {
  consulta ??= servicioApi.get<RespuestaApi<ContactoInstitucional>>('/contacto-institucional')
    .then(({ data }) => data.datos)
    .finally(() => { consulta = undefined; });
  return consulta;
}

export async function guardarContactoInstitucional(contacto: ContactoInstitucional) {
  const { data } = await servicioApi.put<RespuestaApi<ContactoInstitucional>>('/administracion/contacto-institucional', contacto);
  return data.datos;
}

export function enlaceWhatsapp(telefono: string | null | undefined, mensaje: string) {
  if (!telefono || !/^[1-9]\d{7,14}$/.test(telefono)) return null;
  return `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
}
