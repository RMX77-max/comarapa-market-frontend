import { defineStore } from 'pinia';
import type { Conversacion } from 'src/models/Conversacion';
import type { Mensaje } from 'src/models/Mensaje';
import {
  enviarMensaje,
  obtenerConversacion,
} from 'src/services/servicioMensajes';
import { obtenerMensajeError } from 'src/services/servicioApi';

export const useTiendaMensajes = defineStore('mensajes', {
  state: () => ({
    conversacionActual: null as Conversacion | null,
    mensajes: [] as Mensaje[],
    hayMensajesAnteriores: false,
    idCargaConversacion: 0,
    cargando: false,
    error: '',
  }),
  actions: {
    async cargarConversacion(id: number) {
      const solicitud = ++this.idCargaConversacion;
      this.cargando = true;
      this.error = '';
      this.conversacionActual = null;
      this.mensajes = [];
      this.hayMensajesAnteriores = false;
      try {
        const datos = await obtenerConversacion(id);
        if (solicitud !== this.idCargaConversacion) return;
        this.conversacionActual = datos.conversacion;
        this.mensajes = datos.mensajes;
        this.hayMensajesAnteriores = datos.paginacion.ultima_pagina > 1;
      } catch (error) {
        if (solicitud === this.idCargaConversacion) this.error = obtenerMensajeError(error);
      } finally {
        if (solicitud === this.idCargaConversacion) this.cargando = false;
      }
    },
    async refrescarConversacion(id: number, marcarLeida = false): Promise<boolean> {
      const carga = this.idCargaConversacion;
      try {
        const datos = await obtenerConversacion(id, undefined, !marcarLeida);
        if (carga !== this.idCargaConversacion || this.conversacionActual?.id !== id) return false;
        const ultimoActual = this.mensajes.at(-1)?.id ?? 0;
        const ultimoRecibido = datos.mensajes.at(-1)?.id ?? 0;
        const huboCambios =
          ultimoActual !== ultimoRecibido ||
          this.conversacionActual?.operacion?.estado !== datos.conversacion.operacion?.estado;
        this.conversacionActual = datos.conversacion;
        this.incorporarMensajes(datos.mensajes);
        return huboCambios;
      } catch {
        return false;
      }
    },
    async cargarMensajesAnteriores(id: number): Promise<void> {
      const carga = this.idCargaConversacion;
      const primero = this.mensajes[0];
      if (!primero || !this.hayMensajesAnteriores) return;
      const datos = await obtenerConversacion(id, primero.id);
      if (carga !== this.idCargaConversacion || this.conversacionActual?.id !== id) return;
      this.incorporarMensajes(datos.mensajes);
      this.hayMensajesAnteriores = datos.paginacion.ultima_pagina > 1;
    },
    incorporarMensajes(nuevos: Mensaje[]): void {
      const mensajes = new Map(this.mensajes.map((mensaje) => [mensaje.id, mensaje]));
      nuevos.forEach((mensaje) => mensajes.set(mensaje.id, mensaje));
      this.mensajes = [...mensajes.values()].sort((a, b) => a.id - b.id);
    },
    async enviar(id: number, contenido: string, imagen?: File) {
      const nuevo = await enviarMensaje(id, contenido, imagen);
      if (this.conversacionActual?.id === id) this.incorporarMensajes([nuevo]);
      return nuevo;
    },
  },
});
