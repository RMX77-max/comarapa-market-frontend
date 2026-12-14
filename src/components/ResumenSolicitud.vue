<template>
  <dl class="resumen-solicitud">
    <div v-for="dato in datos" :key="dato.etiqueta" :class="{ importe: dato.importe }">
      <dt><q-icon v-if="dato.icono" :name="dato.icono" aria-hidden="true" /> {{ dato.etiqueta }}</dt>
      <dd>{{ dato.valor }}</dd>
    </div>
    <div v-if="estado">
      <dt>Estado</dt>
      <dd><estado-solicitud :estado="estado" personal /></dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
import EstadoSolicitud from './EstadoSolicitud.vue';
defineProps<{ datos: { etiqueta: string; valor: string; icono?: string; importe?: boolean }[]; estado?: string }>();
</script>

<style scoped>
.resumen-solicitud { display: flex; flex-wrap: wrap; gap: 12px 20px; margin: 0; padding: var(--espacio-panel); background: var(--panel-neutro); border: 1px solid var(--borde); border-radius: var(--radio-panel); overflow-wrap: anywhere; }
.resumen-solicitud > div { min-width: min(90px, 100%); max-width: 100%; }
dt { color: var(--texto-secundario); font-size: var(--tam-etiqueta); margin-bottom: 3px; }
dd { margin: 0; color: var(--texto-principal); font-weight: 600; }
.importe dd { color: var(--verde-principal); font: 600 var(--tam-importe)/1.2 var(--fuente-titulos); font-variant-numeric: tabular-nums; }
</style>
