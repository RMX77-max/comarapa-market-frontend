<template>
  <div v-if="imagenes.length" class="galeria-solicitud" :class="{ 'galeria-solicitud--destacada': destacada, 'galeria-solicitud--unica': imagenes.length === 1 }">
    <button v-for="(imagen, indice) in imagenes" :key="imagen" type="button" :aria-label="`Ampliar fotografía ${indice + 1}`" @click="abrir(indice, $event)">
      <imagen-privada v-if="privada" :src="imagen" alt="" />
      <img v-else :src="imagen" alt="" loading="lazy" />
    </button>
    <q-dialog v-model="visorAbierto" @hide="cerrarVisor">
      <q-card v-if="actual && seleccion !== null" class="visor-foto" @keydown.left.prevent="navegar(-1)" @keydown.right.prevent="navegar(1)">
        <q-card-section class="row justify-between items-center">
          <strong aria-live="polite">Fotografía {{ seleccion + 1 }} de {{ imagenes.length }}</strong>
          <q-btn v-close-popup flat round icon="close" aria-label="Cerrar fotografía" autofocus />
        </q-card-section>
        <imagen-privada v-if="privada" :src="actual" alt="Fotografía ampliada" />
        <img v-else :src="actual" alt="Fotografía ampliada" />
        <q-card-actions v-if="imagenes.length > 1" align="between">
          <q-btn flat no-caps icon="chevron_left" label="Anterior" :disable="seleccion === 0" @click="navegar(-1)" />
          <q-btn flat no-caps icon-right="chevron_right" label="Siguiente" :disable="seleccion === imagenes.length - 1" @click="navegar(1)" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import ImagenPrivada from './ImagenPrivada.vue';
const props = defineProps<{ imagenes: string[]; privada?: boolean; destacada?: boolean }>();
const seleccion = ref<number | null>(null);
const visorAbierto = ref(false);
const actual = computed(() => seleccion.value === null ? undefined : props.imagenes[seleccion.value]);
let origen: HTMLElement | null = null;
function abrir(indice: number, evento: MouseEvent) {
  origen = evento.currentTarget instanceof HTMLElement ? evento.currentTarget : null;
  seleccion.value = indice;
  visorAbierto.value = true;
}
function cerrarVisor() {
  seleccion.value = null;
  origen?.focus({ preventScroll: true });
  origen = null;
}
function navegar(paso: number) {
  if (seleccion.value !== null) seleccion.value = Math.max(0, Math.min(props.imagenes.length - 1, seleccion.value + paso));
}
</script>

<style scoped>
.galeria-solicitud { display: flex; flex-wrap: wrap; gap: 8px; margin-block: 12px; }
.galeria-solicitud button { width: 76px; aspect-ratio: 1; padding: 0; overflow: hidden; border-radius: 8px; border: 1px solid var(--borde); background: var(--superficie-suave); cursor: zoom-in; }
.galeria-solicitud img { width: 100%; height: 100%; object-fit: cover; }
.galeria-solicitud--destacada { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 108px), 1fr)); max-width: 560px; gap: 10px; margin: 0; }
.galeria-solicitud--destacada button { width: 100%; max-width: 185px; aspect-ratio: 4 / 3; }
.galeria-solicitud--unica.galeria-solicitud--destacada button { max-width: 252px; }
.galeria-solicitud button:focus-visible { outline: 2px solid var(--verde-secundario); outline-offset: 2px; }
.visor-foto { width: min(100%, 680px); background: var(--fondo); color: var(--texto-principal); }
.visor-foto > img { display: block; width: 100%; height: min(55dvh, 480px); object-fit: contain; background: var(--superficie-suave); }
.visor-foto > :deep(.imagen-privada) { height: min(55dvh, 480px); object-fit: contain; }
</style>
