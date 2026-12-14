<template>
  <q-btn flat round icon="event" aria-label="Citas inmobiliarias" @click="abrir()" />
  <dialogo-detalle-solicitud v-if="visible" id-titulo="visitas-inmueble-chat" titulo="Visitas al inmueble" tamano="mediano"
    :ocupado="guardando" @cerrar="visible = false">
        <q-linear-progress v-if="cargando" indeterminate />
        <q-banner v-if="error" class="bg-red-1 text-negative q-mb-sm" role="alert">
          {{ error }}
          <template #action><q-btn flat label="Actualizar" @click="cargar" /></template>
        </q-banner>
        <q-btn v-if="administrador && disponible && !formulario" color="primary" unelevated no-caps icon="event" label="Agendar cita" @click="preparar('agendar')" />
        <q-form v-if="formulario" class="form-cita q-my-md" @submit="guardar">
          <strong>{{ formulario.etiqueta }}</strong>
          <template v-if="usaHorario">
            <q-input v-model="horario.inicio" type="datetime-local" outlined stack-label label="Fecha y hora de Bolivia" :rules="[requerido]" />
          </template>
          <q-input v-if="formulario.accion === 'cancelar' || formulario.accion === 'solicitar_reprogramacion'" v-model="motivo" outlined type="textarea" autogrow maxlength="300" label="Motivo" :rules="[requerido]" />
          <div class="row justify-end q-gutter-sm">
            <q-btn flat no-caps label="Volver" :disable="guardando" @click="formulario = null" />
            <q-btn type="submit" color="primary" unelevated no-caps label="Confirmar" :loading="guardando" />
          </div>
        </q-form>
        <p v-if="!citas.length && !cargando && !error" class="q-mt-md">Todavía no hay visitas agendadas.</p>
        <article v-for="cita in citasVisibles" :key="cita.id" class="ficha-cita q-mt-sm">
           <strong><time :datetime="cita.inicio">{{ fechaCita.format(new Date(cita.inicio)) }}</time></strong>
           <span>{{ estadoCita[cita.estado] }}<template v-if="Date.parse(cita.inicio) < Date.now()"> · Anterior</template><template v-if="cita.lugar"> · {{ cita.lugar }}</template></span>
          <div v-if="!formulario" class="row q-gutter-xs">
             <q-btn v-for="accion in acciones(cita)" :key="accion" unelevated no-caps :class="accion === 'cancelar' ? 'accion-revision' : 'accion-secundaria'" :label="etiquetas[accion]" @click="preparar(accion, cita)" />
          </div>
        </article>
  </dialogo-detalle-solicitud>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { agendarCita, actualizarCita, listarCitas, type CitaInmobiliaria, type HorarioCita } from 'src/services/servicioCitasInmobiliarias';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { estadoCita, fechaCita } from 'src/utils/citasInmobiliarias';
import DialogoDetalleSolicitud from './DialogoDetalleSolicitud.vue';

const props = defineProps<{ conversacionId: number; administrador: boolean; disponible: boolean; citaEnRuta?: string }>();
const etiquetas = {
  agendar: 'Agendar cita', cancelar: 'Cancelar visita',
  reprogramar: 'Reprogramar', solicitar_reprogramacion: 'Solicitar otro horario',
  realizada: 'Registrar visita', inasistencia: 'Registrar inasistencia',
};
type Accion = keyof typeof etiquetas;
const visible = ref(false);
const citas = ref<CitaInmobiliaria[]>([]);
const citaSeleccionada = ref<number | null>(null);
const citasVisibles = computed(() => {
  const seleccionada = citas.value.find((cita) => cita.id === citaSeleccionada.value);
  return seleccionada ? [seleccionada, ...citas.value.filter((cita) => cita.id !== seleccionada.id)] : citas.value;
});
const cargando = ref(false);
const guardando = ref(false);
const error = ref('');
const formulario = ref<{ accion: Accion; etiqueta: string; cita?: CitaInmobiliaria } | null>(null);
const horario = ref<HorarioCita>({ inicio: '' });
const motivo = ref('');
const clave = ref('');
const requerido = (valor: string) => Boolean(valor.trim()) || 'Campo obligatorio.';
const usaHorario = computed(() => formulario.value?.accion === 'agendar' || formulario.value?.accion === 'reprogramar');

function acciones(cita: CitaInmobiliaria): Accion[] {
  if (!['pendiente', 'confirmada', 'reprogramacion_solicitada'].includes(cita.estado)) return [];
  const permitidas: Accion[] = ['cancelar'];
  const futura = Date.parse(cita.inicio) > Date.now();
  if (props.disponible && props.administrador) permitidas.push('reprogramar');
  if (props.disponible && !props.administrador && futura && cita.estado !== 'reprogramacion_solicitada') permitidas.push('solicitar_reprogramacion');
  if (props.administrador && !futura && cita.estado !== 'reprogramacion_solicitada') permitidas.push('realizada', 'inasistencia');
  return permitidas;
}

function preparar(accion: Accion, cita?: CitaInmobiliaria) {
  formulario.value = { accion, etiqueta: etiquetas[accion], ...(cita ? { cita } : {}) };
  horario.value = { inicio: '' };
  motivo.value = '';
  if (accion === 'agendar') clave.value = crypto.randomUUID();
}

async function cargar() {
  if (cargando.value) return;
  cargando.value = true;
  error.value = '';
  try {
    citas.value = await listarCitas(props.conversacionId);
  } catch (causa) {
    error.value = obtenerMensajeError(causa);
  } finally {
    cargando.value = false;
  }
}

function abrir(id?: number) {
  citaSeleccionada.value = id ?? null;
  formulario.value = null;
  visible.value = true;
  void cargar();
}

async function guardar() {
  const accion = formulario.value;
  if (!accion || guardando.value) return;
  guardando.value = true;
  error.value = '';
  try {
    if (accion.accion === 'agendar') await agendarCita(props.conversacionId, horario.value, clave.value);
    else if (accion.cita) {
      await actualizarCita(accion.cita, accion.accion, usaHorario.value ? horario.value : { motivo: motivo.value.trim() });
    }
    formulario.value = null;
    await cargar();
  } catch (causa) {
    error.value = obtenerMensajeError(causa);
  } finally {
    guardando.value = false;
  }
}

defineExpose({ abrir });
watch(() => props.citaEnRuta, (cita) => { if (cita) abrir(Number(cita) || undefined); }, { immediate: true });
</script>

<style scoped>
.ficha-cita, .form-cita { display: grid; gap: .5rem; padding: var(--espacio-panel); border: 1px solid var(--borde); border-radius: var(--radio-panel); background: var(--panel-neutro); }
.ficha-cita time { font-size: var(--tam-titulo-tarjeta); color: var(--texto-panel-azul); }
.ficha-cita .q-btn, .form-cita .q-btn { min-height: var(--alto-tactil); }
</style>
