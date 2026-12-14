<template>
  <div
    v-if="!fallida"
    class="banner-publicitario"
    :class="{ 'banner-publicitario--enlace': anuncio.enlace }"
    :role="anuncio.enlace ? 'link' : undefined"
    :tabindex="anuncio.enlace ? 0 : undefined"
    @click="abrir"
    @keydown.enter.prevent="abrir"
    @keydown.space.prevent="abrir"
  >
    <img :src="imagen" :alt="anuncio.nombre" loading="lazy" @error="fallida = true" @load="alCargar" />
    <span class="banner-publicitario__etiqueta">Publicidad</span>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useRouter } from 'vue-router';
import type { AnuncioPublico } from 'src/models/PublicacionInicio';
import { PROPORCIONES_PUBLICIDAD } from 'src/config/publicidad';

const props = defineProps<{ anuncio: AnuncioPublico }>();
const q = useQuasar();
const enrutador = useRouter();
const fallida = ref(false);
const proporcionEscritorio =
  PROPORCIONES_PUBLICIDAD.intercalado.escritorio.ancho
  / PROPORCIONES_PUBLICIDAD.intercalado.escritorio.alto;
const proporcionTablet =
  PROPORCIONES_PUBLICIDAD.intercalado.tablet.ancho
  / PROPORCIONES_PUBLICIDAD.intercalado.tablet.alto;
const proporcionMovil =
  PROPORCIONES_PUBLICIDAD.intercalado.movil.ancho
  / PROPORCIONES_PUBLICIDAD.intercalado.movil.alto;

const imagen = computed(
  () => (q.screen.lt.sm && props.anuncio.imagen_movil) || props.anuncio.imagen,
);

function alCargar(evento: Event): void {
  const elemento = evento.target as HTMLImageElement;
  if (elemento.naturalWidth < 8 || elemento.naturalHeight < 8) fallida.value = true;
}

function abrir(): void {
  const enlace = props.anuncio.enlace?.trim();
  if (!enlace) return;
  if (/^https?:\/\//i.test(enlace)) {
    window.open(enlace, '_blank', 'noopener,noreferrer');
    return;
  }
  if (enlace.startsWith('/')) void enrutador.push(enlace);
}

watch(imagen, () => {
  fallida.value = false;
});
</script>

<style scoped lang="scss">
.banner-publicitario {
  position: relative;
  grid-column: 1 / -1;
  overflow: hidden;
  border-radius: 14px;
  background: var(--superficie-calida);
  aspect-ratio: v-bind(proporcionMovil);

  &--enlace {
    cursor: pointer;
  }

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    // Conserva el encabezado del arte; si hace falta recortar, se prioriza la
    // parte superior y se pierde únicamente contenido de la zona inferior.
    object-position: center top;
  }

  &__etiqueta {
    position: absolute;
    top: 8px;
    right: 8px;
    padding: 2px 8px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--marca-institucional) 85%, transparent);
    color: var(--sobre-marca);
    font-size: 0.6rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
}

@media (min-width: 600px) {
  .banner-publicitario {
    aspect-ratio: v-bind(proporcionTablet);
  }
}

@media (min-width: 1100px) {
  .banner-publicitario {
    aspect-ratio: v-bind(proporcionEscritorio);
  }
}

</style>
