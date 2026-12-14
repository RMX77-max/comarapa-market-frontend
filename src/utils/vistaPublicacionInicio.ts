import type { PublicacionInicio } from 'src/models/PublicacionInicio';
import { clavePublicacion } from 'src/models/PublicacionInicio';
import { resolverUrlArchivo } from 'src/services/servicioApi';
import { formatearPrecio } from 'src/utils/formatearPrecio';
import { formatearEstadoProducto } from 'src/utils/estadoProducto';

export interface VistaPublicacionInicio {
  clave: string;
  titulo: string;
  precio: number | null;
  precioTexto: string;
  localidad: string;
  descripcion: string;
  imagen: string | null;
  icono: string;
  etiqueta: string;
  operacion: string;
  condicion: string;
}

/**
 * Normaliza los tres tipos del feed de Inicio para que las tarjetas
 * compartan títulos, precios, imágenes y textos sin duplicar reglas.
 */
export function crearVistaPublicacionInicio(item: PublicacionInicio): VistaPublicacionInicio {
  if (item.tipo === 'producto') {
    const producto = item.publicacion;
    return {
      clave: clavePublicacion(item),
      titulo: producto.titulo,
      precio: producto.precio,
      precioTexto: formatearPrecio(producto.precio),
      localidad: producto.ubicacion,
      descripcion: '',
      imagen: producto.url_imagen || producto.imagenes?.[0] || null,
      icono: 'image',
      etiqueta: '',
      operacion: '',
      condicion: producto.estado_producto
        ? formatearEstadoProducto(producto.estado_producto)
        : '',
    };
  }

  if (item.tipo === 'inmueble') {
    const inmueble = item.publicacion;
    return {
      clave: clavePublicacion(item),
      titulo: inmueble.titulo,
      precio: inmueble.precio,
      precioTexto: formatearPrecio(inmueble.precio),
      localidad: [inmueble.ciudad, inmueble.zona].filter(Boolean).join(', '),
      descripcion: inmueble.descripcion,
      imagen: inmueble.url_imagen || inmueble.imagenes?.[0] || null,
      icono: 'holiday_village',
      etiqueta: 'Inmueble',
      operacion: inmueble.tipo_operacion === 'alquiler' ? 'Alquiler' : 'Venta',
      condicion: '',
    };
  }

  const busqueda = item.publicacion;
  const referencia = busqueda.imagenes_referencia?.[0];
  return {
    clave: clavePublicacion(item),
    titulo: busqueda.nombre,
    precio: null,
    precioTexto: '',
    localidad: busqueda.ciudad,
    descripcion: busqueda.descripcion,
    imagen: referencia ? resolverUrlArchivo(referencia) : null,
    icono: 'campaign',
    etiqueta: 'Se busca',
    operacion: '',
    condicion: '',
  };
}
