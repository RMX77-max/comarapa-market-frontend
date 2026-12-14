<template>
  <dialogo-detalle-solicitud id-titulo="registrar-pago-vendedor" titulo="Registrar pago al vendedor"
    :referencia="orden.codigo" tamano="mediano" :ocupado="guardando" @cerrar="$emit('cerrar')">
    <div class="q-gutter-y-md">
      <p>{{ orden.vendedor?.nombre }} · {{ orden.producto?.titulo }}</p>
      <p>Importe pendiente: <strong>{{ importeSolicitud(orden.pago_vendedor ?? 0) }}</strong></p>
      <q-select v-model="metodo" outlined emit-value map-options :options="metodos" label="Forma de pago" />
      <template v-if="metodo === 'qr'">
        <template v-if="orden.qr_vendedor">
          <imagen-privada class="qr-vendedor" :src="`/ordenes/${orden.id}/qr-vendedor`" alt="QR registrado del vendedor" />
          <q-btn flat no-caps icon="download" label="Descargar QR" @click="descargar" />
        </template>
        <contacto-whatsapp :telefono="orden.vendedor?.telefono" :referencia="orden.codigo"
          etiqueta="Solicitar QR por WhatsApp" mensaje="Hola, ¿podrías enviarnos tu QR actualizado para realizar el pago acordado?" />
      </template>
      <q-file v-model="archivo" outlined clearable accept="image/jpeg,image/png,image/webp,application/pdf"
        :max-file-size="6 * 1024 * 1024" :label="metodo === 'qr' ? 'Comprobante del pago' : 'Comprobante (opcional)'" />
      <q-checkbox v-model="confirmado" label="Confirmo que realicé el pago al vendedor" />
      <q-banner v-if="error" class="text-negative" role="alert">{{ error }}</q-banner>
    </div>
    <template #acciones>
      <q-btn color="primary" unelevated no-caps label="Registrar pago" :loading="guardando"
        :disable="!confirmado || (metodo === 'qr' && !archivo)" @click="guardar" />
    </template>
  </dialogo-detalle-solicitud>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { descargarArchivoVendedor, registrarPagoVendedor, type Orden } from 'src/services/servicioOperaciones';
import { importeSolicitud } from 'src/utils/presentacionSolicitud';
import ContactoWhatsapp from './ContactoWhatsapp.vue';
import DialogoDetalleSolicitud from './DialogoDetalleSolicitud.vue';
import ImagenPrivada from './ImagenPrivada.vue';

const props = defineProps<{ orden: Orden }>();
const emit = defineEmits<{ cerrar: []; guardado: [] }>();
const metodos = [{ label: 'Efectivo', value: 'efectivo' }, { label: 'QR', value: 'qr' }];
const metodo = ref(props.orden.metodo_pago_vendedor ?? 'efectivo');
const archivo = ref<File | null>(null);
const confirmado = ref(false);
const guardando = ref(false);
const error = ref('');

async function descargar() {
  if (!props.orden.qr_vendedor) return;
  try {
    await descargarArchivoVendedor(props.orden.id, 'qr-vendedor', props.orden.qr_vendedor.nombre);
  } catch (causa) {
    error.value = obtenerMensajeError(causa);
  }
}

async function guardar() {
  if (guardando.value || !confirmado.value || (metodo.value === 'qr' && !archivo.value)) return;
  guardando.value = true;
  error.value = '';
  try {
    await registrarPagoVendedor(props.orden.id, metodo.value, archivo.value ?? undefined);
    emit('guardado');
  } catch (causa) {
    error.value = obtenerMensajeError(causa);
  } finally {
    guardando.value = false;
  }
}
</script>

<style scoped>
.qr-vendedor { display: block; width: min(230px, 100%); height: 230px; object-fit: contain; }
</style>
