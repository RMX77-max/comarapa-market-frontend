<template>
  <article class="respuesta-equipo">
    <q-icon name="support_agent" size="20px" aria-hidden="true" />
    <div>
      <h3>Equipo Comarapa Market</h3>
      <time v-if="fecha" :datetime="fecha">{{ horaSolicitud.format(new Date(fecha)) }}</time>
      <p>{{ texto }}</p>
    </div>
  </article>
</template>

<script setup lang="ts">
import { horaSolicitud } from 'src/utils/presentacionSolicitud';
defineProps<{ texto: string; fecha?: string | null | undefined }>();
</script>

<style scoped>
.respuesta-equipo { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: start; gap: 9px; background: var(--superficie-suave); border-radius: var(--radio-pequeno); padding: 12px; }
h3 { font-size: .9rem; line-height: 1.3; margin: 0; color: var(--verde-principal); }
.q-icon { color: var(--verde-principal); }
time { color: var(--texto-secundario); font-size: .78rem; }
p { white-space: pre-wrap; margin: 5px 0 0; }
</style>
