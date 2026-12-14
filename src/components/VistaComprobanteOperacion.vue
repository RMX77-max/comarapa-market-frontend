<template>
  <q-dialog :model-value="Boolean(comprobante)" @update:model-value="(visible) => { if (!visible) emitir('cerrar'); }">
    <q-card v-if="comprobante" class="visor-comprobante">
      <q-card-section class="visor-comprobante__cabecera">
        <div>
          <h2>Comprobante de pago</h2>
          <small>{{ comprobante.nombre }}</small>
        </div>
        <q-btn v-close-popup flat round icon="close" aria-label="Cerrar comprobante" />
      </q-card-section>
      <q-card-section class="visor-comprobante__archivo" :aria-busy="cargando">
        <q-spinner v-if="cargando" color="primary" size="32px" aria-label="Cargando comprobante" />
        <img v-else-if="url && tipo.startsWith('image/')" :src="url" alt="Comprobante de pago" @error="error = 'No se pudo mostrar la imagen.'" />
        <object v-else-if="url && tipo === 'application/pdf'" :data="url" type="application/pdf" aria-label="Comprobante de pago PDF">
          <p>Este navegador no muestra PDF dentro del diálogo.</p>
        </object>
        <p v-else-if="!error">Este archivo no admite vista previa.</p>
        <p v-if="error" role="alert">{{ error }}</p>
      </q-card-section>
      <q-card-actions align="right">
        <q-btn v-if="error && !url" flat no-caps label="Reintentar" @click="reintentos++" />
        <q-btn v-if="url && tipo === 'application/pdf'" flat no-caps label="Abrir PDF" :href="url" target="_blank" rel="noopener noreferrer" />
        <q-btn v-if="url" flat no-caps color="primary" icon="download" label="Descargar" :href="url" :download="comprobante.nombre" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { obtenerArchivoOperacion, obtenerArchivoVendedor } from 'src/services/servicioOperaciones';

const props = defineProps<{
  comprobante: { ordenId: number; nombre: string; origen: 'comprador' | 'vendedor' } | null;
}>();
const emitir = defineEmits<{ cerrar: [] }>();
const url = ref('');
const tipo = ref('');
const error = ref('');
const cargando = ref(false);
const reintentos = ref(0);

watch([() => props.comprobante, reintentos], async ([comprobante], _, limpiar) => {
  if (!comprobante) return;
  let vigente = true;
  limpiar(() => {
    vigente = false;
    if (url.value) URL.revokeObjectURL(url.value);
    url.value = '';
  });
  error.value = '';
  cargando.value = true;
  try {
    const archivo = comprobante.origen === 'vendedor'
      ? await obtenerArchivoVendedor(comprobante.ordenId, 'comprobante-pago-vendedor')
      : await obtenerArchivoOperacion(comprobante.ordenId, 'comprobante');
    if (!vigente) return;
    tipo.value = archivo.type;
    url.value = URL.createObjectURL(archivo);
  } catch {
    if (vigente) error.value = 'No pudimos abrir el comprobante. Inténtalo de nuevo.';
  } finally {
    if (vigente) cargando.value = false;
  }
}, { immediate: true });
</script>

<style scoped>
.visor-comprobante { width: min(640px, 100%); max-width: calc(100vw - 32px); }
.visor-comprobante__cabecera { display: flex; justify-content: space-between; align-items: start; gap: 8px; }
.visor-comprobante__cabecera h2 { margin: 0 0 4px; font-size: 1.1rem; line-height: 1.3; }
.visor-comprobante__cabecera small { overflow-wrap: anywhere; color: var(--texto-secundario); }
.visor-comprobante__archivo { display: grid; justify-items: center; gap: 8px; }
.visor-comprobante__archivo img { max-width: 100%; max-height: 60dvh; object-fit: contain; }
.visor-comprobante__archivo object { width: 100%; height: 55dvh; }
.visor-comprobante__archivo p { margin: 0; }
</style>
