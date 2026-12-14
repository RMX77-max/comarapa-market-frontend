<template>
  <div v-if="archivos.length" class="archivos-prestamo">
    <q-btn v-for="archivo in archivos" :key="archivo.url" flat no-caps color="primary" icon="download" :label="etiqueta ?? archivo.nombre" :aria-label="`Descargar ${archivo.nombre}`" @click="descargar(archivo)" />
    <p v-if="error" role="alert" class="text-negative">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { descargarArchivoPrestamo, type ArchivoPrestamo } from 'src/services/servicioPrestamos';
defineProps<{ archivos: ArchivoPrestamo[]; etiqueta?: string }>();
const error = ref('');
async function descargar(archivo: ArchivoPrestamo) {
  error.value = '';
  try { await descargarArchivoPrestamo(archivo); } catch (e) { error.value = obtenerMensajeError(e); }
}
</script>

<style scoped>
.archivos-prestamo { display: flex; gap: 4px; flex-wrap: wrap; min-width: 0; }
.q-btn { min-height: 44px; max-width: 100%; overflow-wrap: anywhere; }
</style>
