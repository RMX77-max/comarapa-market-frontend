<template>
  <q-header class="encabezado-principal" :class="{ 'encabezado-principal--compacto': compacto }">
    <q-toolbar class="encabezado-principal__contenido">
      <marca-comarapa :mostrar-ubicacion="false" />
      <q-space />
      <nav class="navegacion-escritorio" aria-label="Navegación principal">
        <q-btn
          v-for="opcion in opciones"
          :key="opcion.nombre"
          :icon="opcion.icono"
          :label="opcion.etiqueta"
          :to="{ name: opcion.nombre }"
          :class="{ 'navegacion-escritorio__activa': ruta.name === opcion.nombre }"
          flat
          no-caps
        />
      </nav>
      <div class="encabezado-principal__acciones">
        <q-btn
          v-if="ruta.name !== 'inicio' || compacto"
          class="encabezado-principal__buscar"
          flat
          round
          icon="search"
          aria-label="Buscar"
          @click="irABuscar"
        />
        <boton-notificaciones
          class="encabezado-principal__notificaciones"
          ruta-todas="/notificaciones"
        />
      </div>
    </q-toolbar>
    <div v-if="mostrarBuscadorInicio" class="encabezado-principal__buscador">
      <button
        type="button"
        class="buscador-acceso"
        aria-label="Buscar publicaciones en Comarapa Market"
        @click="irABuscar"
      >
        <q-icon name="search" class="buscador-acceso__icono" />
        <span class="buscador-acceso__texto">¿Qué estás buscando?</span>
      </button>
    </div>
  </q-header>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import MarcaComarapa from './MarcaComarapa.vue';
import { useRoute, useRouter } from 'vue-router';
import BotonNotificaciones from './BotonNotificaciones.vue';

const ruta = useRoute();
const enrutador = useRouter();
const compacto = ref(false);
const mostrarBuscadorInicio = computed(() => ruta.name === 'inicio');
const rutasConEncabezadoDinamico = new Set(['inicio', 'buscar']);
const opciones = [
  { nombre: 'inicio', etiqueta: 'Inicio', icono: 'home' },
  { nombre: 'buscar', etiqueta: 'Buscar', icono: 'search' },
  { nombre: 'publicar', etiqueta: 'Vender', icono: 'add_circle' },
  { nombre: 'mensajes', etiqueta: 'Mensajes', icono: 'chat_bubble_outline' },
  { nombre: 'perfil', etiqueta: 'Perfil', icono: 'person_outline' },
] as const;

function actualizarEncabezado(): void {
  compacto.value =
    typeof ruta.name === 'string' &&
    rutasConEncabezadoDinamico.has(ruta.name) &&
    window.scrollY > 54;
}
function irABuscar(): void {
  if (ruta.name === 'buscar') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  void enrutador.push({ name: 'buscar' });
}
onMounted(() => {
  actualizarEncabezado();
  window.addEventListener('scroll', actualizarEncabezado, { passive: true });
});
onBeforeUnmount(() => window.removeEventListener('scroll', actualizarEncabezado));
watch(() => ruta.name, actualizarEncabezado);
</script>

<style scoped lang="scss">
.encabezado-principal {
  border-bottom: 0;
  background: var(--marca-institucional);
  color: var(--sobre-marca);
  box-shadow: 0 8px 28px rgb(0 70 40 / 18%);
  backdrop-filter: blur(10px);
  transition: box-shadow 180ms ease;

  &__contenido {
    width: 100%;
    max-width: 1920px;
    min-height: 72px;
    margin: 0 auto;
    padding: 4px clamp(16px, 2vw, 28px);
    transition: min-height 180ms ease;
  }

  :deep(.marca-comarapa__logo) {
    width: 205px;
    height: 48px;
  }

  &--compacto {
    box-shadow: 0 6px 22px rgb(0 70 40 / 10%);

    .encabezado-principal__contenido {
      min-height: 62px;
    }
    .encabezado-principal__buscar {
      opacity: 1;
      width: 40px;
      pointer-events: auto;
    }
    :deep(.marca-comarapa__logo) {
      width: 184px;
      height: 42px;
    }
  }

  &__acciones {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  &__buscador {
    max-height: 60px;
    padding: 0 10px 9px;
    overflow: hidden;
    transition:
      max-height 180ms ease,
      padding 180ms ease,
      opacity 180ms ease;
  }

  &--compacto &__buscador {
    max-height: 0;
    padding-bottom: 0;
    opacity: 0;
    pointer-events: none;
  }

  .buscador-acceso {
    display: flex;
    gap: 8px;
    align-items: center;
    width: 100%;
    min-height: 42px;
    padding: 0 14px;
    border: 0;
    border-radius: 999px;
    background: var(--fondo);
    color: var(--texto-secundario);
    font-family: var(--fuente-texto);
    font-size: 0.84rem;
    text-align: left;
    cursor: pointer;
    box-shadow: 0 4px 14px rgb(0 35 20 / 16%);

    &__icono {
      flex: 0 0 auto;
      color: var(--primario-oscuro);
      font-size: 20px;
    }

    &__texto {
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
  }

  &__buscar {
    width: 0;
    opacity: 0;
    overflow: hidden;
    pointer-events: none;
    transition: all 180ms ease;
    color: var(--sobre-marca);
  }
  &__notificaciones {
    margin-left: 3px;
    color: var(--sobre-marca);
    background: transparent;
  }

  :deep(.encabezado-principal__notificaciones.q-btn) {
    color: var(--sobre-marca) !important;
  }
}

@media (min-width: 600px) {
  .encabezado-principal__buscador {
    display: none;
  }
}

@media (max-width: 899px) {
  .encabezado-principal {
    &__contenido {
      min-height: 58px;
      padding: 3px 10px;
    }

    :deep(.marca-comarapa__logo) {
      width: 174px;
      height: 42px;
    }

    &--compacto {
      .encabezado-principal__contenido {
        min-height: 58px;
      }

      :deep(.marca-comarapa__logo) {
        width: 158px;
        height: 38px;
      }
    }
  }
}

.navegacion-escritorio {
  display: none;
  gap: 4px;

  &__activa {
    color: var(--sobre-marca);
    background: var(--primario);
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / 18%);
  }
}

@media (min-width: 1100px) {
  .encabezado-principal {
    border: 0;
    border-radius: 0 0 14px 14px;
    &__contenido {
      min-height: 74px;
    }

    :deep(.marca-comarapa__logo) {
      width: 218px;
      height: 50px;
    }

    &__notificaciones {
      margin-left: 18px;
      padding-left: 18px;
      border-left: 1px solid rgb(255 255 255 / 30%);
      border-radius: 0;
      color: var(--sobre-marca);
    }
  }

  .navegacion-escritorio {
    display: flex;
    gap: 14px;

    .q-btn {
      min-height: 46px;
      padding-inline: 16px;
      border-radius: 999px;
      color: var(--sobre-marca);
      transition:
        background 160ms ease,
        color 160ms ease;

      &:hover {
        background: rgb(255 255 255 / 10%);
      }
    }

    &__activa {
      background: var(--primario) !important;
      color: var(--sobre-marca);
      box-shadow: 0 6px 16px rgb(0 0 0 / 18%);

      &:hover {
        background: var(--primario) !important;
      }
    }
  }
  .encabezado-principal__buscar {
    display: none;
  }
  .encabezado-principal__buscador {
    display: none;
  }
}
</style>
