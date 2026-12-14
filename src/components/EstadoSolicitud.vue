<template>
  <q-badge class="etiqueta-estado" :class="tono" :label="etiquetaSolicitud(estado, personal)" />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { etiquetaSolicitud } from 'src/utils/presentacionSolicitud';

const props = defineProps<{ estado: string; personal?: boolean }>();
const tono = computed(() => {
  if (['aprobada', 'publicada', 'atendida', 'acordada', 'interes'].includes(props.estado)) return 'tono-verde';
  if (['rechazada', 'descartada'].includes(props.estado)) return 'tono-rojo';
  if (['pendiente', 'requiere_informacion', 'requiere_correcciones', 'requiere_cambios', 'cambios_solicitados', 'enviada'].includes(props.estado)) return 'tono-ambar';
  return 'tono-azul';
});
</script>
