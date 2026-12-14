<template>
  <section class="agenda-inmobiliaria">
    <div class="barra-filtros"><q-select v-model="filtro" outlined dense emit-value map-options label="Citas" :options="filtros" /></div>
    <q-linear-progress v-if="cargando" indeterminate />
    <q-banner v-if="error" class="bg-red-1 text-negative" role="alert">
      {{ error }}
      <template #action><q-btn flat label="Reintentar" @click="cargar" /></template>
    </q-banner>
    <q-list v-else-if="citas.length" class="lista-gestion superficie-gestion" separator>
      <q-item v-for="cita in citas" :key="cita.id" class="fila-cita" clickable :to="{ name: 'administracion-mensajes-conversacion', params: { id: cita.conversacion_id }, query: { cita: cita.id } }">
        <q-item-section avatar><q-icon name="event" /></q-item-section>
        <q-item-section>
          <q-item-label class="text-weight-bold"><time :datetime="cita.inicio">{{ fechaCita.format(new Date(cita.inicio)) }}</time></q-item-label>
          <q-item-label>{{ cita.inmueble?.titulo }} · {{ cita.conversacion?.usuario?.name }}</q-item-label>
          <q-item-label caption>{{ estadoCita[cita.estado] }}</q-item-label>
        </q-item-section>
        <q-item-section side><q-icon name="forum" aria-label="Abrir conversación" /></q-item-section>
      </q-item>
    </q-list>
    <p v-else-if="!cargando">No hay citas para este filtro.</p>
    <q-pagination v-if="paginas > 1" v-model="pagina" :max="paginas" :max-pages="5" boundary-numbers />
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { listarAgenda, type CitaInmobiliaria } from 'src/services/servicioCitasInmobiliarias';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { estadoCita, fechaCita } from 'src/utils/citasInmobiliarias';
const props = defineProps<{ inmuebleId?: number }>();

const filtros = [
  { label: 'Próximas citas', value: 'proximas' },
  { label: 'Citas de hoy', value: 'hoy' },
  { label: 'Pendientes', value: 'pendientes' },
  { label: 'Realizadas', value: 'realizadas' },
  { label: 'Canceladas', value: 'canceladas' },
  { label: 'Todas', value: 'todas' },
];
const filtro = ref('proximas');
const pagina = ref(1);
const paginas = ref(1);
const citas = ref<CitaInmobiliaria[]>([]);
const cargando = ref(false);
const error = ref('');
let solicitud = 0;

async function cargar() {
  const actual = ++solicitud;
  cargando.value = true;
  error.value = '';
  try {
    const agenda = await listarAgenda(pagina.value, filtro.value, props.inmuebleId);
    if (actual !== solicitud) return;
    citas.value = agenda.data;
    paginas.value = agenda.last_page;
  } catch (causa) {
    if (actual === solicitud) error.value = obtenerMensajeError(causa);
  } finally {
    if (actual === solicitud) cargando.value = false;
  }
}
watch(filtro, () => { pagina.value = 1; }, { flush: 'sync' });
watch([filtro, pagina], () => void cargar(), { immediate: true });
</script>

<style scoped>
.agenda-inmobiliaria { display: grid; gap: 10px; overflow-wrap: anywhere; }
.barra-filtros .q-field { width: min(100%, 19rem); }
.fila-cita { padding: var(--espacio-panel); }
.fila-cita time { color: var(--texto-panel-azul); font-size: var(--tam-titulo-tarjeta); }
</style>
