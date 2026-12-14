<template>
  <q-dialog
    v-model="visible"
    class="modal-solicitud"
    :persistent="ocupado"
    :maximized="grande && $q.screen.width < 600"
    :aria-labelledby="idTitulo"
    no-route-dismiss
    transition-show="fade"
    transition-hide="fade"
    @hide="emit('cerrar')"
  >
    <q-card class="detalle-dialogo" :class="`detalle-dialogo--${tamano ?? (amplio ? 'grande' : 'mediano')}`">
      <header class="detalle-dialogo__cabecera">
        <div>
          <p v-if="referencia" class="detalle-dialogo__referencia">{{ referencia }}</p>
          <h2 :id="idTitulo">{{ titulo }}</h2>
        </div>
        <div v-if="$slots.estado" class="detalle-dialogo__estado"><slot name="estado" /></div>
        <q-btn v-close-popup flat round icon="close" aria-label="Cerrar detalle" autofocus :disable="ocupado" />
      </header>
      <div ref="cuerpo" class="detalle-dialogo__cuerpo" tabindex="0" role="region" :aria-labelledby="idTitulo">
        <slot />
      </div>
      <footer v-if="$slots.acciones" class="detalle-dialogo__acciones">
        <slot name="acciones" />
      </footer>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

const props = defineProps<{ idTitulo: string; referencia?: string; titulo: string; amplio?: boolean; ocupado?: boolean; tamano?: 'pequeno' | 'mediano' | 'grande' }>();
const grande = computed(() => props.tamano ? props.tamano === 'grande' : props.amplio);
const emit = defineEmits<{ cerrar: [] }>();
const visible = ref(true);
const cuerpo = ref<HTMLElement | null>(null);
function irInicio() { cuerpo.value?.scrollTo(0, 0); }
function enfocarCuerpo() {
  irInicio();
  cuerpo.value?.focus({ preventScroll: true });
}
defineExpose({ enfocarCuerpo, irInicio });
</script>

<style scoped>
.detalle-dialogo {
  --ancho-modal: 600px;
  --espacio-modal: clamp(14px, 3vw, 22px);
  display: flex;
  flex-direction: column;
  width: var(--ancho-modal);
  max-width: min(var(--ancho-modal), calc(100vw - 32px));
  max-height: min(850px, calc(100dvh - 36px));
  overflow: hidden !important;
  border-radius: var(--radio-panel);
  background: var(--fondo);
  color: var(--texto-principal);
  overflow-wrap: anywhere;
  font-size: .9rem;
}
.detalle-dialogo--pequeno { --ancho-modal: 440px; }
.detalle-dialogo--grande { --ancho-modal: 1000px; }
.detalle-dialogo__cabecera {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 8px;
  flex: none;
  padding: 13px var(--espacio-modal);
  border-bottom: 1px solid var(--borde);
  background: linear-gradient(105deg, var(--panel-verde), var(--panel-neutro));
}
.detalle-dialogo__cabecera .q-btn { grid-column: -2; align-self: start; min-width: 44px; min-height: 44px; }
.detalle-dialogo__referencia { color: var(--texto-secundario); font-size: .77rem; font-weight: 600; margin: 0 0 4px; }
.detalle-dialogo__cabecera h2 { color: var(--azul-marino); font: 600 var(--tam-titulo-dialogo)/1.25 var(--fuente-titulos); margin: 0; }
.detalle-dialogo__cuerpo { min-height: 0; overflow: auto; overscroll-behavior: contain; padding: var(--espacio-modal); }
.detalle-dialogo__cuerpo:focus-visible { outline: 2px solid var(--verde-secundario); outline-offset: -2px; }
.detalle-dialogo__acciones {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 10px var(--espacio-modal) max(10px, env(safe-area-inset-bottom));
  border-top: 1px solid var(--borde);
  background: var(--panel-neutro);
}
.detalle-dialogo__acciones :deep(.q-btn) { min-height: 44px; max-width: 100%; }
.detalle-dialogo__cabecera, .detalle-dialogo__cuerpo, .detalle-dialogo__acciones {
  padding-inline: max(var(--espacio-modal), env(safe-area-inset-left)) max(var(--espacio-modal), env(safe-area-inset-right));
}
@media (max-width: 599px) {
  :global(.modal-solicitud .q-dialog__inner--minimized) { padding: 10px; }
  .detalle-dialogo { max-width: calc(100vw - 20px); max-height: calc(100dvh - 24px); }
  .detalle-dialogo--grande .detalle-dialogo__cabecera { padding-top: max(12px, env(safe-area-inset-top)); }
}
@media (max-width: 430px) {
  .detalle-dialogo__cabecera { grid-template-columns: minmax(0, 1fr) auto; }
  .detalle-dialogo__cabecera .q-btn { grid-row: 1; }
  .detalle-dialogo__estado { grid-column: 1 / -1; justify-self: start; }
}
</style>
