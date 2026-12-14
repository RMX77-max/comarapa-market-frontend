import { defineStore } from 'pinia';
import { ref } from 'vue';
import { obtenerIndicadoresAtencion, type IndicadoresAtencion } from 'src/services/servicioAdministracion';

export const useTiendaAtencion = defineStore('atencion-administrativa', () => {
  const indicadores = ref<Partial<IndicadoresAtencion>>({});
  let enCurso = false;
  let actualizarDeNuevo = false;

  async function actualizar() {
    if (enCurso) {
      actualizarDeNuevo = true;
      return;
    }
    enCurso = true;
    try {
      indicadores.value = await obtenerIndicadoresAtencion();
    } catch {
      // Conserva los últimos recuentos disponibles hasta la siguiente actualización.
    } finally {
      enCurso = false;
      if (actualizarDeNuevo) {
        actualizarDeNuevo = false;
        void actualizar();
      }
    }
  }
  return { indicadores, actualizar };
});
