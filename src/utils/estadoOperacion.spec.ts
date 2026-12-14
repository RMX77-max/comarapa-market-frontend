import { describe, expect, it } from 'vitest';
import type { OperacionVenta } from 'src/models/OperacionVenta';
import { coincideEstadoCompra, puedePagarPorQr } from './estadoOperacion';

const orden: OperacionVenta = {
  id: 1, producto_id: 1, conversacion_id: 1, codigo: 'CM-PRUEBA', estado: 'esperando_pago',
  precio_publicado: 100, precio_final: 95, precio: 95, costo_envio: 5, total_cobrado: 100,
  pago_vendedor: 90, gastos: 0, utilidad: 5, metodo_pago: 'qr', qr_habilitado: true,
  qr: { banco: 'Banco', titular: 'Comarapa Market', moneda: 'BOB', url_imagen: '/qr.png', url_descarga: '/qr' },
  comprobante: null, pago_confirmado_en: null, producto_recibido_en: null, producto_entregado_en: null,
  vendedor_pagado_en: null, motivo_cancelacion: null,
};

describe('acciones visibles de Compras', () => {
  it('ofrece QR solo si la compra espera pago o requiere un nuevo comprobante', () => {
    expect(puedePagarPorQr(orden)).toBe(true);
    expect(puedePagarPorQr({ ...orden, estado: 'comprobante_rechazado' })).toBe(true);
    expect(puedePagarPorQr({ ...orden, estado: 'comprobante_enviado' })).toBe(false);
    expect(puedePagarPorQr({ ...orden, estado: 'cancelada' })).toBe(false);
    expect(puedePagarPorQr({ ...orden, qr_habilitado: false })).toBe(false);
  });

  it('separa operaciones activas, entregadas, canceladas y devueltas', () => {
    expect(coincideEstadoCompra(orden, 'proceso')).toBe(true);
    expect(coincideEstadoCompra({ ...orden, estado: 'completada' }, 'entregadas')).toBe(true);
    expect(coincideEstadoCompra({ ...orden, estado: 'cancelada' }, 'canceladas')).toBe(true);
    expect(coincideEstadoCompra({ ...orden, estado: 'devolucion_pendiente' }, 'devoluciones')).toBe(true);
    expect(coincideEstadoCompra({ ...orden, estado: 'reembolsada' }, 'proceso')).toBe(false);
  });
});
