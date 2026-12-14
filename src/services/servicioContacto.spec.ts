import { describe, expect, it } from 'vitest';
import { enlaceWhatsapp } from './servicioContacto';

describe('enlaces a WhatsApp', () => {
  it('solo usa destinos normalizados y codifica caracteres del mensaje', () => {
    const numeroPrueba = '12025550100';
    const enlace = enlaceWhatsapp(numeroPrueba, '¿QR de la operación #1?');
    expect(enlace).toBe(`https://wa.me/${numeroPrueba}?text=%C2%BFQR%20de%20la%20operaci%C3%B3n%20%231%3F`);
    for (const telefono of [undefined, null, '', '+12025550100', '123', '59170000000?otro=1']) {
      expect(enlaceWhatsapp(telefono, 'Hola')).toBeNull();
    }
  });
});
