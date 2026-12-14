<template>
  <section v-if="orden.puede_calificar_vendedor" class="calificacion-vendedor">
    <div><strong>{{ calificacion ? 'Tu evaluación del vendedor' : 'Califica al vendedor' }}</strong><p>Valora su disponibilidad, respuesta y cumplimiento en esta venta.</p></div>
    <q-rating v-model="puntuacion" :max="5" size="30px" color="amber-7" icon="star_border" icon-selected="star" />
    <q-input v-model="comentario" outlined dense autogrow maxlength="500" label="Comentario (opcional)" />
    <q-btn color="primary" unelevated no-caps :loading="guardando" :label="calificacion ? 'Actualizar calificación' : 'Enviar calificación'" @click="guardar" />
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import type { OperacionVenta } from 'src/models/OperacionVenta';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { guardarCalificacionVendedor } from 'src/services/servicioOperaciones';
const props = defineProps<{ orden: OperacionVenta }>();
const emitir = defineEmits<{ actualizada: [] }>();
const q = useQuasar();
const puntuacion = ref(0);
const comentario = ref('');
const guardando = ref(false);
const calificacion = ref(props.orden.mi_calificacion_vendedor ?? null);
watch(() => props.orden.mi_calificacion_vendedor, (valor) => {
  calificacion.value = valor ?? null; puntuacion.value = valor?.puntuacion ?? 0; comentario.value = valor?.comentario ?? '';
}, { immediate: true });
async function guardar(): Promise<void> {
  if (!puntuacion.value) { q.notify({ type: 'warning', message: 'Selecciona de 1 a 5 estrellas.' }); return; }
  guardando.value = true;
  try {
    const texto = comentario.value.trim();
    calificacion.value = await guardarCalificacionVendedor(props.orden.id, {
      puntuacion: puntuacion.value,
      ...(texto ? { comentario: texto } : {}),
    });
    q.notify({ type: 'positive', message: 'Calificación guardada.' }); emitir('actualizada');
  } catch (error) { q.notify({ type: 'negative', message: obtenerMensajeError(error) }); }
  finally { guardando.value = false; }
}
</script>

<style scoped>
.calificacion-vendedor { display: grid; gap: 10px; margin-top: 14px; padding: 14px; border: 1px solid var(--borde); border-radius: 16px; background: var(--fondo-secundario); }
.calificacion-vendedor p { margin: 3px 0 0; color: var(--texto-secundario); font-size: .82rem; }
.calificacion-vendedor .q-btn { justify-self: start; }
</style>
