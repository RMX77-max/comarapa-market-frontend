<template>
  <div class="accion-aclaracion">
    <q-btn
      v-if="solicitud.estado === 'requiere_informacion' && solicitud.updated_at"
      unelevated no-caps color="primary" label="Enviar aclaración"
      @click="dialogo = true"
    />
    <dialogo-detalle-solicitud
      v-if="dialogo"
      id-titulo="titulo-aclaracion-solicitud"
      :referencia="`Solicitud #${solicitud.id}`"
      titulo="Enviar aclaración"
      :ocupado="enviando"
      @cerrar="dialogo = false"
    >
      <q-form id="formulario-aclaracion" class="respuesta-solicitud" @submit="enviar">
        <p v-if="solicitud.respuesta">{{ solicitud.respuesta }}</p>
        <q-input v-model="aclaracion" outlined type="textarea" autogrow label="Información solicitada" maxlength="3000" :rules="[(valor) => Boolean(valor?.trim()) || 'Escribe una aclaración.']" />
      </q-form>
      <template #acciones>
        <q-btn v-close-popup flat no-caps label="Cancelar" :disable="enviando" />
        <q-btn type="submit" form="formulario-aclaracion" unelevated color="primary" no-caps label="Enviar" :loading="enviando" />
      </template>
    </dialogo-detalle-solicitud>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useQuasar } from 'quasar';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { aclararSolicitud, type SolicitudPrestamo, type SolicitudProductoEspecial } from 'src/services/servicioServiciosEspeciales';
import DialogoDetalleSolicitud from './DialogoDetalleSolicitud.vue';

const props = defineProps<{ tipo: 'prestamos' | 'productos'; solicitud: SolicitudPrestamo | SolicitudProductoEspecial }>();
const emitir = defineEmits<{ actualizada: [] }>();
const q = useQuasar();
const dialogo = ref(false);
const aclaracion = ref('');
const enviando = ref(false);

async function enviar() {
  const { id, updated_at: version, estado } = props.solicitud;
  if (!version || estado !== 'requiere_informacion' || enviando.value || !aclaracion.value.trim()) return;
  enviando.value = true;
  try {
    await aclararSolicitud(props.tipo, id, aclaracion.value.trim(), version, 'version_revision' in props.solicitud ? props.solicitud.version_revision : undefined);
    dialogo.value = false;
    aclaracion.value = '';
    emitir('actualizada');
    q.notify({ type: 'positive', message: 'Aclaración enviada para revisión.' });
  } catch (error) {
    q.notify({ type: 'negative', message: obtenerMensajeError(error) });
    emitir('actualizada');
  } finally {
    enviando.value = false;
  }
}
</script>

<style scoped>
.respuesta-solicitud p { margin: 0 0 10px; white-space: pre-wrap; }
</style>
