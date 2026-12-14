<template>
  <div class="resumen-adquisicion">
    <strong>{{ compra.producto.titulo }}</strong>
    <small>{{ compra.codigo }} · {{ compra.proveedor.name }}</small>
    <dl>
      <div><dt>Costo acordado</dt><dd>{{ importeSolicitud(compra.costo) }}</dd></div>
      <div><dt>Pago al proveedor</dt><dd>{{ pago }}</dd><small v-if="compra.pagado_en">{{ horaSolicitud.format(new Date(compra.pagado_en)) }}</small></div>
      <div><dt>Recojo</dt><dd>{{ recojo }}</dd><small v-if="compra.recogido_en">{{ horaSolicitud.format(new Date(compra.recogido_en)) }}</small></div>
      <div><dt>Disponibilidad</dt><dd>{{ disponibilidad }}</dd></div>
    </dl>
    <p v-if="compra.referencia_recojo"><q-icon name="place" /> {{ compra.referencia_recojo }}</p>
    <p v-if="compra.observaciones">{{ compra.observaciones }}</p>
    <q-btn v-if="compra.comprobante_nombre" flat no-caps dense color="primary" icon="download" label="Comprobante del pago" @click="descargar" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useQuasar } from 'quasar';
import { comprobanteAdquisicion, type Adquisicion } from 'src/services/servicioAdquisiciones';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { horaSolicitud, importeSolicitud } from 'src/utils/presentacionSolicitud';

const props = defineProps<{ compra: Adquisicion }>();
const q = useQuasar();
const pago = computed(() => props.compra.cancelado_en
  ? props.compra.reintegrado_en ? 'Reintegro recibido' : props.compra.pagado_en ? 'Reintegro pendiente' : 'Sin pago'
  : props.compra.pagado_en ? 'Realizado' : 'Pendiente');
const recojo = computed(() => props.compra.cancelado_en
  ? props.compra.devuelto_en ? 'Devuelto' : props.compra.recogido_en ? 'Devolución pendiente' : 'Sin recojo'
  : props.compra.recogido_en ? 'Realizado' : 'Pendiente');
const disponibilidad = computed(() => {
  const compra = props.compra;
  if (compra.cancelado_en) return 'Cancelada';
  if (!compra.recogido_en) return 'Pendiente de recojo';
  if (compra.producto.estado === 'vendido') return 'Vendida';
  return compra.producto.estado === 'reservado' ? 'Reservada para venta' : 'Disponible para venta';
});
async function descargar() {
  try { await comprobanteAdquisicion(props.compra.id, props.compra.comprobante_nombre ?? 'comprobante'); }
  catch (error) { q.notify({ type: 'negative', message: obtenerMensajeError(error) }); }
}
</script>

<style scoped>
.resumen-adquisicion { display: grid; gap: 6px; overflow-wrap: anywhere; }
small, dt { color: var(--texto-secundario); font-size: .77rem; }
dl { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 8px; margin: 3px 0; }
dd, p { margin: 0; }
.q-btn { justify-self: start; }
</style>
