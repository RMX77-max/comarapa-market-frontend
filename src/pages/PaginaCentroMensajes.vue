<template>
  <q-page ref="pagina" class="centro-mensajes" :class="{ 'centro-mensajes--chat': id }" :style="{ height: altura }">
    <aside class="bandeja" aria-label="Bandeja de conversaciones">
      <header class="bandeja__cabecera">
        <h1>Mensajes</h1>
        <p>{{ administracion ? 'Atención al cliente' : 'Equipo Comarapa Market' }}</p>
        <q-input
          v-if="administracion"
          v-model="buscar"
          :debounce="300"
          maxlength="120"
          dense
          outlined
          placeholder="Comprador, producto o código"
          aria-label="Buscar conversaciones"
        >
          <template #prepend><q-icon name="search" /></template>
        </q-input>
        <div v-if="administracion" class="bandeja__filtros">
          <q-select v-model="filtro" :options="filtros" emit-value map-options dense outlined aria-label="Filtrar conversaciones" />
          <q-btn
            flat round
            :color="priorizar ? 'primary' : undefined"
            icon="priority_high"
            aria-label="Priorizar atención pendiente"
            :aria-pressed="priorizar"
            @click="priorizar = !priorizar"
          ><q-tooltip>Priorizar pendientes</q-tooltip></q-btn>
        </div>
      </header>
      <div class="bandeja__lista" :aria-busy="cargando">
        <estado-contenido v-if="cargando" tipo="cargando" />
        <estado-contenido v-else-if="error" tipo="error" :mensaje="error" etiqueta-accion="Reintentar" @accion="cargar()" />
        <estado-contenido v-else-if="!conversaciones.length" titulo="Sin conversaciones" :mensaje="administracion ? 'Prueba otra búsqueda o cambia el filtro.' : 'Cuando consultes por un producto, encontrarás aquí tu conversación con el equipo.'" icono="forum" />
        <q-list v-else>
          <elemento-conversacion v-for="item in conversaciones" :key="item.id" :conversacion="item" :seleccionada="item.id === id" />
        </q-list>
      </div>
      <q-pagination
        v-if="ultimaPagina > 1"
        v-model="paginaActual"
        class="bandeja__paginas"
        :max="ultimaPagina"
        :max-pages="3"
        direction-links
        aria-label="Páginas de conversaciones"
      />
    </aside>
    <pagina-conversacion
      v-if="id"
      :key="id"
      integrada
      @bandeja-actualizada="cargar(true)"
    />
    <div v-else class="centro-mensajes__vacio">
      <estado-contenido titulo="Selecciona una conversación" :mensaje="administracion ? 'Aquí podrás responder al comprador y gestionar su operación.' : 'Consulta al equipo y sigue el estado de tu compra.'" icono="forum" />
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import ElementoConversacion from 'components/ElementoConversacion.vue';
import EstadoContenido from 'components/EstadoContenido.vue';
import PaginaConversacion from './PaginaConversacion.vue';
import type { Conversacion, FiltroConversaciones } from 'src/models/Conversacion';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { listarConversaciones } from 'src/services/servicioMensajes';

const ruta = useRoute();
const administracion = computed(() => ruta.path.startsWith('/administracion/'));
const id = computed(() => Number(ruta.params.id) || 0);
const pagina = ref<{ $el: HTMLElement }>();
const altura = ref('calc(100dvh - 70px)');
const buscar = ref('');
const filtro = ref<FiltroConversaciones>('todas');
const priorizar = ref(false);
const conversaciones = ref<Conversacion[]>([]);
const paginaActual = ref(1);
const ultimaPagina = ref(1);
const cargando = ref(true);
const error = ref('');
let solicitud = 0;
let refrescando = false;
let intervalo: ReturnType<typeof setInterval>;

const filtros: { label: string; value: FiltroConversaciones }[] = [
  { label: 'Todas', value: 'todas' },
  { label: 'No leídas', value: 'no_leidas' },
  { label: 'Sin responder', value: 'sin_responder' },
  { label: 'En negociación', value: 'negociacion' },
  { label: 'Operaciones activas', value: 'activas' },
  { label: 'Pendientes de atención', value: 'pendientes' },
  { label: 'Finalizadas', value: 'finalizadas' },
  { label: 'Archivadas', value: 'archivadas' },
];

async function cargar(silenciosa = false): Promise<void> {
  if (silenciosa && (cargando.value || refrescando || document.hidden)) return;
  const actual = ++solicitud;
  if (silenciosa) refrescando = true;
  else {
    cargando.value = true;
    error.value = '';
  }
  try {
    const resultado = await listarConversaciones(paginaActual.value, administracion.value ? {
      buscar: buscar.value.trim(), filtro: filtro.value, priorizar: priorizar.value,
    } : undefined);
    if (actual !== solicitud) return;
    ultimaPagina.value = resultado.paginacion.ultima_pagina;
    if (paginaActual.value > ultimaPagina.value) paginaActual.value = ultimaPagina.value;
    else conversaciones.value = resultado.conversaciones;
  } catch (causa) {
    if (!silenciosa && actual === solicitud) error.value = obtenerMensajeError(causa);
  } finally {
    if (silenciosa) refrescando = false;
    if (actual === solicitud) cargando.value = false;
  }
}

function ajustarAltura(): void {
  const elemento = pagina.value?.$el;
  if (!elemento) return;
  const viewport = window.visualViewport;
  const limite = viewport ? viewport.height + viewport.offsetTop : innerHeight;
  const barraInferior = elemento.closest('.q-layout')?.querySelector('.barra-inferior');
  const pie = barraInferior?.getBoundingClientRect();
  const limiteContenido = pie && pie.height > 0 ? Math.min(limite, pie.top) : limite;
  altura.value = `${Math.max(0, limiteContenido - elemento.getBoundingClientRect().top)}px`;
}

watch([buscar, filtro, priorizar], () => {
  if (paginaActual.value === 1) void cargar();
  else paginaActual.value = 1;
});
watch(paginaActual, () => void cargar());
watch(id, () => requestAnimationFrame(ajustarAltura));
onMounted(() => {
  ajustarAltura();
  window.addEventListener('resize', ajustarAltura);
  window.visualViewport?.addEventListener('resize', ajustarAltura);
  window.visualViewport?.addEventListener('scroll', ajustarAltura);
  void cargar();
  intervalo = setInterval(() => void cargar(true), 5000);
});
onBeforeUnmount(() => {
  solicitud++;
  clearInterval(intervalo);
  window.removeEventListener('resize', ajustarAltura);
  window.visualViewport?.removeEventListener('resize', ajustarAltura);
  window.visualViewport?.removeEventListener('scroll', ajustarAltura);
});
</script>

<style scoped lang="scss">
.centro-mensajes {
  display: grid;
  grid-template-columns: clamp(14.5rem, 24%, 21rem) minmax(0, 1fr);
  min-height: 0 !important;
  overflow: hidden;
  background: var(--panel-base);
}
.bandeja {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  border-right: 1px solid var(--borde);
  background: var(--fondo);
}
.bandeja__cabecera {
  display: grid;
  gap: 8px;
  padding: var(--espacio-panel);
  border-bottom: 1px solid var(--borde);
  background: linear-gradient(120deg, var(--panel-azul), var(--panel-neutro));
}
.bandeja__cabecera h1 { margin: 0; color: var(--texto-panel-azul); font-size: var(--tam-titulo-pagina); line-height: var(--interlinea-titulo); }
.bandeja__cabecera p { margin: 0; color: var(--texto-secundario); }
.bandeja__filtros { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px; }
.bandeja__lista { min-height: 0; flex: 1; overflow-y: auto; }
.bandeja__paginas { align-self: center; padding: 4px; }
.centro-mensajes__vacio { display: grid; place-items: center; min-width: 0; padding: var(--espacio-panel); background: var(--panel-base); }
.centro-mensajes__vacio .estado-contenido { max-width: 26rem; }
@media (max-width: 767px) {
  .centro-mensajes { grid-template-columns: minmax(0, 1fr); }
  .centro-mensajes__vacio, .centro-mensajes--chat .bandeja { display: none; }
  .bandeja { border-right: 0; }
}
</style>
