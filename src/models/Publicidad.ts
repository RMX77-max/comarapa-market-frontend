import type { UbicacionPublicidad } from './PublicacionInicio';

export interface AnuncioAdministracion {
  id: number;
  nombre: string;
  ubicacion: UbicacionPublicidad;
  imagen: string;
  imagen_movil: string | null;
  enlace: string | null;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  orden: number;
  activo: boolean;
  vigente: boolean;
  creado_en: string | null;
}

export interface DatosAnuncio {
  nombre: string;
  ubicacion: UbicacionPublicidad;
  enlace: string | null;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  orden: number;
  activo: boolean;
  imagen?: File | null;
  imagen_movil?: File | null;
}

export const UBICACIONES_PUBLICIDAD: { valor: UbicacionPublicidad; etiqueta: string }[] = [
  { valor: 'carrusel', etiqueta: 'Carrusel de Inicio' },
  { valor: 'intercalado', etiqueta: 'Entre publicaciones' },
];
