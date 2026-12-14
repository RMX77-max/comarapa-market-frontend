/**
 * Configuración central de la publicidad.
 * Ajustar aquí la frecuencia, las proporciones y el ritmo de las secciones.
 */
export const INTERVALO_CARRUSEL = 5000;

export interface ProporcionPublicidad {
  ancho: number;
  alto: number;
  etiqueta: string;
}

/**
 * Proporciones recomendadas para preparar los banners.
 * El carrusel usa 5:1 en escritorio, 4:1 en tablet y 3:1 en móvil.
 * La publicidad intercalada mantiene el mismo criterio panorámico.
 */
export const PROPORCIONES_PUBLICIDAD = {
  carrusel: {
    escritorio: {
      ancho: 1200,
      alto: 240,
      etiqueta: '1200 × 240 px (5:1)',
    },
    tablet: {
      ancho: 1200,
      alto: 300,
      etiqueta: '1200 × 300 px (4:1)',
    },
    movil: {
      ancho: 1200,
      alto: 400,
      etiqueta: '1200 × 400 px (3:1)',
    },
  },
  intercalado: {
    escritorio: {
      ancho: 1200,
      alto: 240,
      etiqueta: '1200 × 240 px (5:1)',
    },
    tablet: {
      ancho: 1200,
      alto: 300,
      etiqueta: '1200 × 300 px (4:1)',
    },
    movil: {
      ancho: 1200,
      alto: 400,
      etiqueta: '1200 × 400 px (3:1)',
    },
  },
} as const;

export function columnasPublicaciones(ancho: number): number {
  if (ancho >= 1220) return 5;
  if (ancho >= 900) return 4;
  if (ancho >= 600) return 3;
  return 2;
}

export function columnasAgrupaciones(ancho: number): number {
  if (ancho >= 1200) return 3;
  if (ancho >= 768) return 2;
  return 1;
}

export function limitePublicacionesRecientes(ancho: number): number {
  return columnasPublicaciones(ancho);
}

export function pasoAnuncios(ancho: number): number {
  const columnas = columnasPublicaciones(ancho);
  const filas = columnas <= 2 ? 3 : 2;
  return columnas * filas;
}
