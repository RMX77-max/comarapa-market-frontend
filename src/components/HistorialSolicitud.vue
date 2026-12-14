<template>
  <section class="historial-solicitud" aria-label="Seguimiento">
    <respuesta-equipo-solicitud v-if="!gestion && respuesta" :texto="respuesta" :fecha="ultimaRespuesta?.fecha" />
    <q-linear-progress v-if="cargando" indeterminate aria-label="Cargando historial" />
    <q-banner v-else-if="error" dense class="bg-red-1 text-negative" role="alert">
      {{ error }}
      <template #action><q-btn flat no-caps label="Reintentar" @click="cargar" /></template>
    </q-banner>
    <template v-else>
      <component v-if="anteriores.length || aclaracionSinEvento" :is="gestion ? 'div' : 'details'">
        <summary v-if="!gestion">Historial de respuestas</summary>
        <ol class="eventos">
          <li v-if="aclaracionSinEvento" class="evento">
            <q-icon name="chat_bubble_outline" />
            <div><strong>Tu aclaración</strong><p>{{ aclaracion }}</p></div>
          </li>
          <li v-for="evento in anteriores" :key="evento.id" class="evento">
            <q-icon :name="iconoEvento(evento)" aria-hidden="true" />
            <div>
              <strong>{{ rotulo(evento) }}</strong>
              <div class="evento__meta">
                <span>{{ evento.origen === 'equipo' ? 'Equipo Comarapa Market' : 'Solicitante' }}</span>
                <time v-if="evento.fecha" :datetime="evento.fecha">{{ horaSolicitud.format(new Date(evento.fecha)) }}</time>
              </div>
              <p v-if="evento.texto && evento.id !== ultimaRespuesta?.id">{{ evento.texto }}</p>
            </div>
          </li>
        </ol>
      </component>
      <p v-if="gestion && !anteriores.length" class="sin-eventos">Todavía no hay actividad registrada.</p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { historialSolicitud, type EventoSolicitud } from 'src/services/servicioServiciosEspeciales';
import { etiquetaSolicitud, horaSolicitud } from 'src/utils/presentacionSolicitud';
import RespuestaEquipoSolicitud from './RespuestaEquipoSolicitud.vue';

const props = defineProps<{
  id: number;
  tipo: 'prestamos' | 'productos';
  respuesta?: string | null;
  aclaracion?: string | null;
  revision?: string | number;
  gestion?: boolean;
}>();
const eventos = ref<EventoSolicitud[]>([]);
const cargando = ref(false);
const error = ref('');
let carga = 0;

const ultimaRespuesta = computed(() => props.gestion || !props.respuesta ? undefined :
  eventos.value.find((evento) => evento.origen === 'equipo' && evento.texto === props.respuesta));
const anteriores = computed(() => eventos.value.filter((evento) =>
  evento.id !== ultimaRespuesta.value?.id || evento.cambio_estado)
  .sort((a, b) => a.id - b.id));
const aclaracionSinEvento = computed(() => !props.gestion && props.aclaracion &&
  !eventos.value.some((evento) => evento.origen === 'solicitante' && evento.texto === props.aclaracion));

function rotulo(evento: EventoSolicitud) {
  if (evento.tipo === 'oferta') return `Oferta · ${etiquetaSolicitud(evento.estado)}`;
  if (evento.tipo === 'propuesta') return evento.estado === 'enviada' ? 'Propuesta enviada' : `Propuesta · ${etiquetaSolicitud(evento.estado)}`;
  if (evento.cambio_estado || !evento.texto) return `Estado: ${etiquetaSolicitud(evento.estado, !props.gestion)}`;
  return evento.origen === 'equipo' ? 'Respuesta' : 'Aclaración';
}
function iconoEvento(evento: EventoSolicitud) {
  if (evento.tipo === 'oferta') return 'local_offer';
  if (evento.tipo === 'propuesta') return 'inventory_2';
  return evento.cambio_estado ? 'swap_horiz' : 'chat_bubble_outline';
}
async function cargar() {
  const solicitud = ++carga;
  cargando.value = true;
  error.value = '';
  try {
    const respuesta = await historialSolicitud(props.tipo, props.id, props.gestion && props.tipo === 'productos');
    if (solicitud === carga) eventos.value = respuesta;
  } catch (causa) {
    if (solicitud === carga) error.value = obtenerMensajeError(causa);
  } finally {
    if (solicitud === carga) cargando.value = false;
  }
}
watch(() => [props.id, props.revision], () => void cargar(), { immediate: true });
</script>

<style scoped>
.historial-solicitud { display: grid; gap: 8px; }
.historial-solicitud:empty { display: none; }
summary { cursor: pointer; padding: 8px 3px; color: var(--verde-principal); font-weight: 600; }
.evento { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 9px; align-items: start; }
.evento .q-icon { color: var(--verde-principal); }
time, .evento__meta, .sin-eventos { color: var(--texto-secundario); font-size: .78rem; }
p { white-space: pre-wrap; margin: 5px 0 0; }
.eventos { list-style: none; padding: 0; margin: 6px 0 0; }
.evento { padding: 10px 1px; border-block-end: 1px solid var(--borde); }
.evento:last-child { border-block-end: 0; }
.evento__meta { display: flex; gap: 2px 8px; flex-wrap: wrap; }
</style>
