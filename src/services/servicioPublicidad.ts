import type { Paginacion, RespuestaApi } from 'src/models/Api';
import type { AnuncioAdministracion, DatosAnuncio } from 'src/models/Publicidad';
import type { UbicacionPublicidad } from 'src/models/PublicacionInicio';
import { servicioApi } from './servicioApi';

export async function listarAnunciosAdministracion(parametros: {
  pagina?: number;
  ubicacion?: UbicacionPublicidad | '';
}): Promise<{ anuncios: AnuncioAdministracion[]; paginacion: Paginacion }> {
  const respuesta = await servicioApi.get<
    RespuestaApi<{ anuncios: AnuncioAdministracion[]; paginacion: Paginacion }>
  >('/administracion/publicidad', {
    params: {
      pagina: parametros.pagina,
      ubicacion: parametros.ubicacion || undefined,
    },
  });
  return respuesta.data.datos;
}

function aFormulario(datos: DatosAnuncio): FormData {
  const formulario = new FormData();
  formulario.append('nombre', datos.nombre);
  formulario.append('ubicacion', datos.ubicacion);
  formulario.append('orden', String(datos.orden ?? 0));
  formulario.append('activo', datos.activo ? '1' : '0');
  formulario.append('enlace', datos.enlace ?? '');
  formulario.append('fecha_inicio', datos.fecha_inicio ?? '');
  formulario.append('fecha_fin', datos.fecha_fin ?? '');
  if (datos.imagen) formulario.append('imagen', datos.imagen);
  if (datos.imagen_movil) formulario.append('imagen_movil', datos.imagen_movil);
  return formulario;
}

export async function crearAnuncio(datos: DatosAnuncio): Promise<AnuncioAdministracion> {
  const respuesta = await servicioApi.post<RespuestaApi<{ anuncio: AnuncioAdministracion }>>(
    '/administracion/publicidad',
    aFormulario(datos),
  );
  return respuesta.data.datos.anuncio;
}

export async function actualizarAnuncio(
  id: number,
  datos: DatosAnuncio,
): Promise<AnuncioAdministracion> {
  // Laravel no procesa archivos con PUT; se envía como POST con _method.
  const formulario = aFormulario(datos);
  formulario.append('_method', 'PUT');
  const respuesta = await servicioApi.post<RespuestaApi<{ anuncio: AnuncioAdministracion }>>(
    `/administracion/publicidad/${id}`,
    formulario,
  );
  return respuesta.data.datos.anuncio;
}

export async function cambiarEstadoAnuncio(
  id: number,
  activo: boolean,
): Promise<AnuncioAdministracion> {
  const respuesta = await servicioApi.patch<RespuestaApi<{ anuncio: AnuncioAdministracion }>>(
    `/administracion/publicidad/${id}/estado`,
    { activo },
  );
  return respuesta.data.datos.anuncio;
}

export async function archivarAnuncio(id: number): Promise<void> {
  await servicioApi.delete(`/administracion/publicidad/${id}`);
}
