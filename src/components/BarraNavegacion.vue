<template>
  <q-footer v-if="!ocultarNavegacion && !tecladoVisible" class="barra-inferior">
    <nav class="barra-inferior__contenido" aria-label="Navegación principal">
      <q-btn
        v-for="opcion in opciones"
        :key="opcion.nombre"
        :class="[
          'barra-inferior__opcion',
          { 'barra-inferior__opcion--activa': ruta.name === opcion.nombre },
          { 'barra-inferior__opcion--vender': opcion.nombre === 'publicar' },
        ]"
        :icon="opcion.icono"
        :label="opcion.etiqueta"
        :to="{ name: opcion.nombre }"
        flat
        no-caps
        stack
      />
    </nav>
  </q-footer>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useTiendaAutenticacion } from 'src/stores/tiendaAutenticacion';

const ruta = useRoute();
const autenticacion = useTiendaAutenticacion();
const ocultarNavegacion = computed(() => Boolean(ruta.meta.ocultarNavegacion));
const tecladoVisible = ref(false);

function esCampoDeTexto(elemento: EventTarget | null): boolean {
  if (!(elemento instanceof HTMLElement)) return false;
  if (elemento instanceof HTMLTextAreaElement || elemento.isContentEditable) return true;
  if (!(elemento instanceof HTMLInputElement)) return false;
  return ![
    'button',
    'checkbox',
    'color',
    'file',
    'hidden',
    'radio',
    'range',
    'reset',
    'submit',
  ].includes(elemento.type);
}
function alEnfocar(evento: FocusEvent): void {
  if (window.innerWidth < 1100 && esCampoDeTexto(evento.target)) tecladoVisible.value = true;
}
function alDesenfocar(): void {
  window.setTimeout(() => {
    tecladoVisible.value = window.innerWidth < 1100 && esCampoDeTexto(document.activeElement);
  }, 100);
}
onMounted(() => {
  document.addEventListener('focusin', alEnfocar);
  document.addEventListener('focusout', alDesenfocar);
});
onBeforeUnmount(() => {
  document.removeEventListener('focusin', alEnfocar);
  document.removeEventListener('focusout', alDesenfocar);
});

const opcionesAutenticadas = [
  { nombre: 'inicio', etiqueta: 'Inicio', icono: 'home' },
  { nombre: 'buscar', etiqueta: 'Buscar', icono: 'search' },
  { nombre: 'publicar', etiqueta: 'Vender', icono: 'add_circle' },
  { nombre: 'mensajes', etiqueta: 'Mensajes', icono: 'chat_bubble_outline' },
  { nombre: 'perfil', etiqueta: 'Perfil', icono: 'person_outline' },
] as const;
const opcionesPublicas = [
  opcionesAutenticadas[0],
  opcionesAutenticadas[1],
  opcionesAutenticadas[2],
  opcionesAutenticadas[3],
  { nombre: 'perfil', etiqueta: 'Perfil', icono: 'person' },
] as const;
const opciones = computed(() =>
  autenticacion.estaAutenticado ? opcionesAutenticadas : opcionesPublicas,
);
</script>

<style scoped lang="scss">
.barra-inferior {
  overflow: visible;
  border-top: 1px solid var(--borde);
  background: var(--fondo);
  color: var(--texto-secundario);
  backdrop-filter: blur(12px);

  &__contenido {
    display: grid;
    grid-template-columns: repeat(v-bind('opciones.length'), minmax(0, 1fr));
    align-items: stretch;
    width: min(100%, 720px);
    min-height: 72px;
    margin: 0 auto;
    padding: 4px 4px env(safe-area-inset-bottom);
  }

  &__opcion {
    min-width: 0;
    min-height: 68px;
    padding: 4px 0 6px;
    border-radius: 0;
    color: var(--texto-secundario);
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.1;
    transition: color 150ms ease;

    :deep(.q-btn__content) {
      display: grid;
      grid-template-rows: 38px auto;
      align-content: center;
      justify-items: center;
      align-items: center;
      gap: 2px;
    }

    :deep(.q-btn__content > span) {
      max-width: 100%;
      overflow-wrap: anywhere;
    }

    :deep(.q-icon) {
      font-size: 24px;
    }

    &--activa {
      color: var(--texto-panel-verde);

      :deep(.q-icon) {
        padding: 2px 9px;
        border-radius: 999px;
        background: var(--panel-verde);
        font-size: 24px;
      }
    }

    &--vender {
      color: var(--primario-oscuro);

      :deep(.q-icon) {
        padding: 7px;
        border-radius: 50%;
        background: var(--primario-oscuro);
        color: var(--sobre-marca);
        font-size: 24px;
        box-shadow: 0 7px 18px rgb(0 70 40 / 28%);
      }
    }
  }
}

:global(body.body--dark .barra-inferior) {
  border-top-color: var(--borde);
  background: var(--fondo);
  color: var(--texto-secundario);
}

:global(body.body--dark .barra-inferior .barra-inferior__opcion) {
  color: var(--texto-secundario);
}

:global(body.body--dark .barra-inferior .barra-inferior__opcion--activa) {
  color: var(--primario-claro);
}

:global(body.body--dark .barra-inferior .barra-inferior__opcion--vender) {
  color: var(--primario-claro);
}

:global(body.body--dark .barra-inferior .barra-inferior__opcion--vender .q-icon) {
  background: var(--indicador-verde);
  color: var(--sobre-marca);
}

@media (min-width: 1100px) {
  .barra-inferior {
    display: none;
  }
}
</style>
