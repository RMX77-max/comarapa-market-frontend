import type { Mensaje } from './Mensaje';
import type { EstadoProducto } from './Producto';
import type { OperacionVenta } from './OperacionVenta';

export interface ProductoConversacion {
  id: number;
  titulo: string;
  url_imagen: string | null;
  estado: EstadoProducto;
  precio: number;
  precio_minimo?: number | null;
  estado_producto?: number | null;
  descripcion: string;
  ubicacion: string;
  direccion_recoleccion?: string | null;
  ubicacion_recoleccion_url?: string | null;
}

export interface PersonaConversacion {
  id: number;
  nombre: string;
  telefono?: string | null;
  url_foto_perfil: string | null;
}

export interface Conversacion {
  id: number;
  producto: ProductoConversacion;
  otra_persona: PersonaConversacion;
  ultimo_mensaje: Mensaje | null;
  fecha_ultima_actividad: string;
  estado: 'nueva' | 'en_atencion' | 'resuelta' | 'cerrada' | 'archivada';
  tipo: 'consulta_producto' | 'consulta_inmueble' | 'historial_directo' | 'oferta_solicitud' | 'compra_solicitud' | 'prestamo';
  solicitud_id?: number;
  solicitud_prestamo_id?: number | null;
  mi_solicitud_id?: number;
  mi_adquisicion?: { id: number; codigo: string; costo: string; pagado_en: string | null; recogido_en: string | null; cancelado_en: string | null; comprobante_nombre: string | null };
  tipo_publicacion?: 'producto' | 'inmueble' | 'solicitud' | 'prestamo';
  inmueble?: {
    id: number;
    tipo_inmueble: string;
    tipo_operacion: string;
    estado?: string;
    ciudad: string;
    zona?: string | null;
    precio_solicitado?: number | null;
  } | null;
  puede_responder: boolean;
  no_leida?: boolean;
  no_leidos?: number;
  estado_atencion?: Conversacion['estado'] | 'pendiente';
  administrador_asignado?: { id: number; nombre: string } | null;
  ubicacion_compartida_comprador?: string | null;
  propuestas_confirmadas?: { id: number; solicitud_id: number; precio: number; precio_vendedor: number | null }[];
  vendedor?: { id: number; nombre: string; email: string; telefono?: string | null };
  operacion: OperacionVenta | null;
}

export type FiltroConversaciones = 'todas' | 'no_leidas' | 'sin_responder' | 'negociacion' | 'activas' | 'pendientes' | 'finalizadas' | 'archivadas';
export type AccionConversacion = 'leer' | 'no_leida' | 'pendiente' | 'resuelta' | 'archivar' | 'restaurar' | 'asignarme' | 'asignar';
