<template>
  <section
    class="agrupacion-comercial"
    :class="`tono-categoria--${grupo.categoria.slug}`"
    :aria-labelledby="`titulo-agrupacion-${grupo.clave}`"
  >
    <header class="agrupacion-comercial__cabecera">
      <span class="agrupacion-comercial__icono" aria-hidden="true">
        <q-icon :name="icono" />
      </span>
      <div class="agrupacion-comercial__identidad">
        <h3 :id="`titulo-agrupacion-${grupo.clave}`">{{ grupo.categoria.nombre }}</h3>
        <span>
          {{ grupo.publicaciones.length }}
          {{ grupo.publicaciones.length === 1 ? 'publicación' : 'publicaciones' }}
        </span>
      </div>
      <button type="button" class="agrupacion-comercial__ver" @click="$emit('verMas')">
        Ver más
        <q-icon name="arrow_forward" />
      </button>
    </header>

    <div
      class="agrupacion-comercial__productos"
      :class="{ 'agrupacion-comercial__productos--compactos': grupo.publicaciones.length === 1 }"
    >
      <tarjeta-publicacion
        v-for="publicacion in grupo.publicaciones"
        :key="clavePublicacion(publicacion)"
        :publicacion="publicacion"
        variante="grupo"
        @abrir="$emit('abrir', $event)"
      />

    </div>
  </section>
</template>

<script setup lang="ts">
import TarjetaPublicacion from 'components/TarjetaPublicacion.vue';
import type { GrupoComercialInicio, PublicacionInicio } from 'src/models/PublicacionInicio';
import { clavePublicacion } from 'src/models/PublicacionInicio';

defineProps<{
  grupo: GrupoComercialInicio;
  icono: string;
}>();

defineEmits<{
  abrir: [publicacion: PublicacionInicio];
  verMas: [];
}>();

</script>

<style scoped lang="scss">
.agrupacion-comercial {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 10px;
  border-radius: 16px;
  background: color-mix(
    in srgb,
    var(--tono-fondo, var(--panel-neutro)) 84%,
    var(--tono-texto, var(--texto-principal)) 16%
  );
  color: var(--tono-texto, var(--texto-principal));

  &__cabecera {
    display: flex;
    gap: 8px;
    align-items: center;
    min-width: 0;
    padding: 0 2px 10px;
  }

  &__icono {
    display: grid;
    flex: 0 0 auto;
    width: 34px;
    height: 34px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--superficie-calida) 88%, currentcolor 12%);
    color: var(--tono-texto);
    font-size: 20px;
    box-shadow: var(--sombra-panel);
    place-items: center;
  }

  &__identidad {
    display: grid;
    flex: 1;
    min-width: 0;
    gap: 1px;

    h3 {
      margin: 0;
      overflow-wrap: anywhere;
      color: var(--tono-texto);
      font-family: var(--fuente-titulos);
      font-size: clamp(1.125rem, 1rem + 0.35vw, 1.375rem);
      font-weight: 700;
      line-height: 1.2;
    }

    span {
      color: var(--tono-texto);
      font-size: 0.72rem;
      font-weight: 600;
      opacity: 0.82;
    }
  }

  &__ver {
    display: inline-flex;
    flex: 0 0 auto;
    gap: 1px;
    align-items: center;
    min-height: 40px;
    padding: 0 4px;
    border: 0;
    background: transparent;
    color: var(--tono-texto);
    font-family: var(--fuente-texto);
    font-size: 0.875rem;
    font-weight: 700;
    cursor: pointer;

    .q-icon {
      font-size: 16px;
    }

    &:hover {
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    &:focus-visible {
      outline: 2px solid var(--primario);
      outline-offset: 2px;
    }
  }

  &__productos {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    min-width: 0;
  }

  &__productos--compactos {
    grid-template-columns: minmax(0, 14rem);
  }
}

@media (max-width: 599px) {
  .agrupacion-comercial {
    padding: 9px;
    border-radius: 14px;

    &__cabecera {
      gap: 7px;
      padding-bottom: 8px;
    }

    &__icono {
      width: 30px;
      height: 30px;
      border-radius: 9px;
      font-size: 18px;
    }

    &__identidad h3 {
      font-size: 1.0625rem;
    }

    &__ver {
      font-size: 0.8125rem;
    }

    &__productos {
      gap: 7px;
    }

  }
}

</style>
