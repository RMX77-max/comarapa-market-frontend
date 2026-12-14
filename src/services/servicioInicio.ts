import type { Paginacion, RespuestaApi } from 'src/models/Api';
import type {
  AnuncioPublico,
  DescubrimientoInicio,
  FiltroInicio,
  PublicacionInicio,
  UbicacionPublicidad,
} from 'src/models/PublicacionInicio';
import { servicioApi } from './servicioApi';

export async function listarFeedInicio(
  filtro: FiltroInicio = 'todo',
  page = 1,
  porPagina = 12,
): Promise<{ publicaciones: PublicacionInicio[]; paginacion: Paginacion }> {
  const respuesta = await servicioApi.get<
    RespuestaApi<{ publicaciones: PublicacionInicio[]; paginacion: Paginacion }>
  >('/inicio/feed', { params: { filtro, page, por_pagina: porPagina } });
  return respuesta.data.datos;
}

export async function listarPublicidad(ubicacion: UbicacionPublicidad): Promise<AnuncioPublico[]> {
  const respuesta = await servicioApi.get<RespuestaApi<{ anuncios: AnuncioPublico[] }>>(
    '/publicidad',
    { params: { ubicacion } },
  );
  return respuesta.data.datos.anuncios;
}

export async function obtenerDescubrimientoInicio(): Promise<DescubrimientoInicio> {
  const respuesta = await servicioApi.get<RespuestaApi<DescubrimientoInicio>>('/inicio/descubrir');
  return respuesta.data.datos;
}
