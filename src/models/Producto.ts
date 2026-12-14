import type { Categoria } from './Categoria';
import type { ResumenUsuario } from './Usuario';

export type EstadoProducto = 'activo' | 'reservado' | 'vendido' | 'eliminado';
export type EstadoModeracion = 'pendiente' | 'aprobada' | 'rechazada' | 'correccion' | 'oculta';

export interface Producto {
  id: number;
  titulo: string;
  precio: number;
  precio_solicitado?: number | null;
  precio_minimo?: number | null;
  direccion_recoleccion?: string | null;
  ubicacion_recoleccion_url?: string | null;
  descripcion: string;
  estado_producto?: number | null;
  ubicacion: string;
  url_imagen: string | null;
  imagenes?: string[];
  estado: EstadoProducto;
  tiene_republicacion?: boolean;
  estado_moderacion: EstadoModeracion;
  motivo_moderacion: string | null;
  actualizacion_pendiente?: boolean;
  campos_actualizacion?: string[];
  valores_actualizacion?: Record<string, unknown> | null;
  actualizacion_solicitada_en?: string | null;
  categoria: Categoria;
  vendedor: ResumenUsuario;
  fecha_publicacion: string;
}
