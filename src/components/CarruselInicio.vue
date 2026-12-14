<template>
  <section class="carrusel-inicio" aria-label="Publicidad destacada">
    <div class="carrusel-inicio__marco">
      <div
        class="carrusel-inicio__respaldo"
        v-if="!anuncios.length"
      >
        <div class="carrusel-inicio__respaldo-texto">
          <span class="carrusel-inicio__etiqueta">Promoción de la semana</span>
          <h2>Encuentra ofertas<br />cerca de ti</h2>
          <p>Productos, servicios e inmuebles en Comarapa</p>
        </div>
        <span class="carrusel-inicio__hoja" aria-hidden="true">
          <q-icon name="storefront" />
        </span>
      </div>

      <q-carousel
        v-if="anuncios.length"
        v-model="diapositiva"
        class="carrusel-inicio__pista"
        :arrows="hayVarios && !esMovil"
        :navigation="hayVarios && !esMovil"
        :autoplay="reproducir"
        :animated="!movimientoReducido"
        :transition-prev="'slide-right'"
        :transition-next="'slide-left'"
        swipeable
        infinite
        height="100%"
        @mouseenter="pausarConPuntero"
        @mouseleave="reanudar"
        @focusin="pausar"
        @focusout="reanudar"
        @touchstart.passive="pausar"
        @touchend="reanudar"
        @touchcancel="reanudar"
      >
        <q-carousel-slide
          v-for="(anuncio, indice) in anuncios"
          :key="anuncio.id"
          :name="indice"
          class="carrusel-inicio__slide"
          :class="{ 'carrusel-inicio__slide--enlace': anuncio.enlace }"
          :role="anuncio.enlace ? 'link' : undefined"
          :tabindex="anuncio.enlace ? 0 : undefined"
          @click="abrirAnuncio(anuncio)"
          @keydown.enter.prevent="abrirAnuncio(anuncio)"
          @keydown.space.prevent="abrirAnuncio(anuncio)"
        >
          <img
            :src="imagenPara(anuncio)"
            :alt="anuncio.nombre"
            class="carrusel-inicio__imagen"
            loading="eager"
            decoding="async"
          />
          <span class="carrusel-inicio__marca">Publicidad</span>
        </q-carousel-slide>
      </q-carousel>
    </div>

    <div
      v-if="hayVarios && esMovil"
      class="carrusel-inicio__indicadores"
      role="tablist"
      aria-label="Anuncios de la publicidad"
    >
      <button
        v-for="(anuncio, indice) in anuncios"
        :key="`punto-${anuncio.id}`"
        type="button"
        role="tab"
        class="carrusel-inicio__punto"
        :class="{ 'carrusel-inicio__punto--activo': diapositiva === indice }"
        :aria-selected="diapositiva === indice"
        :aria-label="`Anuncio ${indice + 1}: ${anuncio.nombre}`"
        @click="diapositiva = indice"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useRouter } from 'vue-router';
import type { AnuncioPublico } from 'src/models/PublicacionInicio';
import { INTERVALO_CARRUSEL, PROPORCIONES_PUBLICIDAD } from 'src/config/publicidad';

const props = withDefaults(defineProps<{ anuncios?: AnuncioPublico[] }>(), { anuncios: () => [] });
const q = useQuasar();
const enrutador = useRouter();
const diapositiva = ref(0);
const pausado = ref(false);
const movimientoReducido = ref(false);

const hayVarios = computed(() => props.anuncios.length > 1);
const esMovil = computed(() => q.screen.lt.sm);
const { escritorio, tablet, movil } = PROPORCIONES_PUBLICIDAD.carrusel;
const proporcionEscritorio = escritorio.ancho / escritorio.alto;
const proporcionTablet = tablet.ancho / tablet.alto;
const proporcionMovil = movil.ancho / movil.alto;

const reproducir = computed(() =>
  hayVarios.value && !pausado.value ? INTERVALO_CARRUSEL : false,
);

let consultaMovimiento: MediaQueryList | null = null;

function leerMovimiento(): void {
  movimientoReducido.value = consultaMovimiento?.matches ?? false;
}

onMounted(() => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
  consultaMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
  leerMovimiento();
  consultaMovimiento.addEventListener('change', leerMovimiento);
});

onBeforeUnmount(() => {
  consultaMovimiento?.removeEventListener('change', leerMovimiento);
});

watch(
  () => props.anuncios.length,
  (total) => {
    if (total && diapositiva.value > total - 1) diapositiva.value = 0;
  },
);

function imagenPara(anuncio: AnuncioPublico): string {
  return (esMovil.value && anuncio.imagen_movil) || anuncio.imagen;
}

function pausar(): void {
  pausado.value = true;
}

function reanudar(): void {
  pausado.value = false;
}

// En pantallas táctiles el "mouseenter" sintético podría dejar la pausa fija.
function pausarConPuntero(): void {
  if (!q.platform.has.touch) pausar();
}

function abrirAnuncio(anuncio: AnuncioPublico): void {
  const enlace = anuncio.enlace?.trim();
  if (!enlace) return;
  if (/^https?:\/\//i.test(enlace)) {
    window.open(enlace, '_blank', 'noopener,noreferrer');
    return;
  }
  if (enlace.startsWith('/')) void enrutador.push(enlace);
}
</script>

<style scoped lang="scss">
.carrusel-inicio {
  --alto-indicadores: 21px;

  position: relative;
  margin: 0 10px;
  background: transparent;

  &__marco {
    position: relative;
    width: 100%;
    aspect-ratio: v-bind(proporcionMovil);
    overflow: hidden;
    border-radius: 14px;
    background: var(--superficie-calida);
  }

  &__pista {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: transparent;
  }

  // QCarousel incorpora varios paneles internos. Todos deben heredar el alto
  // calculado por el aspect-ratio del marco para evitar que Quasar recupere su
  // altura predeterminada y vuelva a centrar el anuncio dentro de otra caja.
  :deep(.q-carousel__slides-container),
  :deep(.q-panel),
  :deep(.q-carousel__slide) {
    width: 100%;
    height: 100%;
  }

  :deep(.q-carousel__arrow .q-btn) {
    width: 44px;
    height: 44px;
    min-width: 44px;
    min-height: 44px;
    color: var(--sobre-marca);

    &::before {
      inset: 8px;
      background: color-mix(in srgb, var(--navegacion-admin) 68%, transparent);
      box-shadow: 0 2px 8px rgb(0 0 0 / 14%);
    }

    .q-icon {
      font-size: 20px;
    }
  }

  :deep(.q-carousel__prev-arrow--horizontal) {
    left: 6px;
  }

  :deep(.q-carousel__next-arrow--horizontal) {
    right: 6px;
  }

  :deep(.q-carousel__navigation .q-btn) {
    background: var(--navegacion-admin);
    color: var(--sobre-marca);
  }

  &__slide {
    position: relative;
    height: 100%;
    padding: 0;
    overflow: hidden;

    &--enlace {
      cursor: pointer;
    }
  }

  &__imagen {
    display: block;
    width: 100%;
    max-width: none;
    height: 100%;
    background: var(--superficie-calida);
    // Llena todo el marco. Las imágenes antiguas con otra proporción se
    // recortan por los bordes en vez de producir franjas vacías.
    object-fit: cover;
    // Prioriza el encabezado y los textos situados en la parte superior del
    // arte publicitario. Si la proporción no coincide, el recorte ocurre abajo.
    object-position: center top;
  }

  &__marca {
    position: absolute;
    z-index: 2;
    top: 8px;
    right: 8px;
    padding: 2px 8px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--marca-institucional) 85%, transparent);
    color: var(--sobre-marca);
    font-size: 0.62rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  &__indicadores {
    position: absolute;
    inset: auto 0 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2px;
    height: var(--alto-indicadores);
    padding-top: 5px;
  }

  &__punto {
    display: grid;
    width: 16px;
    height: 16px;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
    place-items: center;

    &::before {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: var(--borde);
      content: '';
      transition:
        width 160ms ease,
        background 160ms ease;
    }

    &--activo::before {
      width: 16px;
      background: var(--primario);
    }

    &:focus-visible {
      outline: 2px solid var(--primario);
      outline-offset: 1px;
    }
  }

  &__respaldo {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px clamp(16px, 4vw, 56px);
    overflow: auto;
    background:
      radial-gradient(circle at 82% 24%, var(--panel-verde-claro), transparent 42%),
      linear-gradient(120deg, var(--superficie-calida) 0%, var(--panel-verde-claro) 55%, var(--panel-verde) 100%);

  }

  &__respaldo-texto {
    position: relative;
    z-index: 1;
    max-width: 640px;

    h2 {
      margin: 6px 0 6px;
      color: var(--primario-oscuro);
      font-family: var(--fuente-titulos);
      font-size: clamp(1.35rem, 2.6vw, 2.15rem);
      font-weight: 800;
      line-height: 1.1;
    }

    p {
      margin: 0;
      color: var(--texto-secundario);
      font-size: clamp(0.82rem, 1.4vw, 1rem);
    }
  }

  &__etiqueta {
    display: inline-flex;
    align-items: center;
    padding: 3px 10px;
    border-radius: 999px;
    background: var(--primario);
    color: var(--sobre-marca);
    font-size: 0.68rem;
    font-weight: 800;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  &__hoja {
    display: grid;
    flex: 0 0 auto;
    width: clamp(84px, 13vw, 150px);
    height: clamp(84px, 13vw, 150px);
    margin-left: 18px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--sobre-marca) 55%, transparent);
    color: var(--primario);
    font-size: clamp(44px, 7vw, 76px);
    place-items: center;

    .q-icon {
      font-size: inherit;
    }
  }
}

:global(body.body--dark .carrusel-inicio .carrusel-inicio__respaldo) {
  background:
    radial-gradient(circle at 82% 24%, rgb(155 223 157 / 14%), transparent 42%),
    linear-gradient(120deg, var(--panel-verde), var(--fondo) 75%);
}

:global(body.body--dark .carrusel-inicio .carrusel-inicio__respaldo-texto h2) {
  color: var(--primario-claro);
}

:global(body.body--dark .carrusel-inicio .carrusel-inicio__hoja) {
  background: rgb(255 255 255 / 8%);
  color: var(--primario-claro);
}

@media (min-width: 600px) {
  .carrusel-inicio {
    margin: 0;

    &__marco {
      aspect-ratio: v-bind(proporcionTablet);
      border-radius: 0;
    }
  }
}

@media (min-width: 1100px) {
  .carrusel-inicio__marco {
    aspect-ratio: v-bind(proporcionEscritorio);
  }
}

@media (max-width: 599px) {
  .carrusel-inicio {
    padding-bottom: var(--alto-indicadores);

    &__respaldo-texto h2 {
      font-size: 1.15rem;
    }

    &__respaldo-texto p {
      font-size: 0.76rem;
    }

    &__hoja {
      width: 66px;
      height: 66px;
      font-size: 34px;
    }

    &__etiqueta {
      font-size: 0.6rem;
    }
  }
}
</style>
