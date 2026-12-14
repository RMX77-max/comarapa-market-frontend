<template>
  <q-expansion-item v-model="abierto" dense label="Historial de respuestas" icon="history">
    <historial-solicitud v-if="abierto" :id="solicitud" tipo="prestamos" gestion />
  </q-expansion-item>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import HistorialSolicitud from './HistorialSolicitud.vue';
defineProps<{ solicitud: number }>();
const abierto = ref(false);
</script>
