import { describe, expect, it, vi } from 'vitest';
import { servicioApi } from './servicioApi';
import { crearProducto } from './servicioProductos';

describe('crearProducto', () => {
  it('envía el QR con el campo que espera la API antes de publicar', async () => {
    const post = vi.spyOn(servicioApi, 'post');
    post.mockResolvedValueOnce({ data: { datos: { preferencias: { tiene_qr: true } } } });
    post.mockResolvedValueOnce({ data: { datos: { producto: { id: 1 } } } });
    const qr = new File(['qr'], 'mi-qr.jpeg', { type: 'image/jpeg' });

    try {
      await expect(crearProducto({
        titulo: 'Bicicleta',
        precio: 100,
        precio_minimo: 90,
        categoria_id: 1,
        descripcion: 'Bicicleta en buen estado',
        estado_producto: 8,
        ubicacion: 'Comarapa',
        direccion_recoleccion: 'Casa esquina',
        ubicacion_recoleccion_url: 'https://www.google.com/maps?q=-17.91,-64.53',
        metodo_pago_vendedor: 'qr',
        qr_pago: qr,
        imagenes: [new File(['foto'], 'bicicleta.jpeg', { type: 'image/jpeg' })],
      })).resolves.toEqual({ id: 1 });

      expect(post.mock.calls.map(([ruta]) => ruta)).toEqual(['/perfil/preferencias-venta', '/productos']);
      expect((post.mock.calls[0]?.[1] as FormData).get('qr_pago')).toEqual(qr);
      expect((post.mock.calls[1]?.[1] as FormData).has('qr_pago')).toBe(false);
    } finally {
      post.mockRestore();
    }
  });
});
