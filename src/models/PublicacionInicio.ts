import type { Categoria } from './Categoria';
import type { Producto } from './Producto';

export type FiltroInicio = 'todo' | 'productos' | 'busquedas' | 'inmuebles';

export interface BusquedaInicio {
  id: number;
  nombre: string;
  ciudad: string;
  descripcion: string;
  created_at?: string;
  imagenes_referencia?: string[];
}

export interface InmuebleInicio {
  id: number;
  titulo: string;
  ciudad: string;
  zona?: string | null;
  tipo_inmueble: string;
  tipo_operacion: string;
  precio: number;
  descripcion: string;
  imagenes?: string[];
  url_imagen?: string | null;
  usuario?: { id: number; nombre: string } | null;
}

export type PublicacionInicio =
  | { tipo: 'producto'; publicado_en: string | null; publicacion: Producto }
  | { tipo: 'busqueda'; publicado_en: string | null; publicacion: BusquedaInicio }
  | { tipo: 'inmueble'; publicado_en: string | null; publicacion: InmuebleInicio };

export type UbicacionPublicidad = 'carrusel' | 'intercalado';

export interface AnuncioPublico {
  id: number;
  nombre: string;
  ubicacion: UbicacionPublicidad;
  imagen: string;
  imagen_movil?: string | null;
  enlace?: string | null;
}

export interface GrupoComercialInicio {
  clave: string;
  categoria: Categoria;
  publicaciones: PublicacionInicio[];
}

export interface SeccionComercialInicio {
  clave: string;
  categoria: Categoria | null;
  publicaciones: PublicacionInicio[];
}

export interface DescubrimientoInicio {
  agrupaciones: GrupoComercialInicio[];
  secciones: SeccionComercialInicio[];
}

export function clavePublicacion(publicacion: PublicacionInicio): string {
  return `${publicacion.tipo}-${publicacion.publicacion.id}`;
}
