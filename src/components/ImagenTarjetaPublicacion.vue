<template>
  <img
    v-if="src && !fallida"
    :src="src"
    class="imagen-tarjeta"
    alt=""
    loading="lazy"
    decoding="async"
    @load="validarImagen"
    @error="fallida = true"
  />
  <slot v-else />
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';

const props = defineProps<{ src?: string | null | undefined }>();
const fallida = ref(false);

watch(() => props.src, () => { fallida.value = false; });

function validarImagen(evento: Event): void {
  const imagen = evento.currentTarget as HTMLImageElement;
  // Las imágenes mínimas de publicaciones antiguas son marcadores, no fotos.
  fallida.value = imagen.naturalWidth < 8 || imagen.naturalHeight < 8;
}
</script>

<style scoped>
.imagen-tarjeta {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
