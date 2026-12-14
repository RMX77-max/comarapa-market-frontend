<template>
  <q-tabs v-model="seccion" align="left" dense no-caps active-color="primary" outside-arrows mobile-arrows aria-label="Secciones del préstamo">
    <q-tab name="resumen" label="Resumen" />
    <q-tab name="cuotas" label="Cuotas" />
    <q-tab name="pagos" label="Pagos" />
    <q-tab name="garantia" label="Garantía" />
    <q-tab name="historial" label="Actividad" />
  </q-tabs>
  <section v-if="seccion === 'resumen'" class="seccion-prestamo">
    <resumen-solicitud :datos="resumen" />
    <p v-if="prestamo.vencido" class="dato-financiero tono-rojo">Vencido: <strong>{{ importePrestamo(prestamo.vencido) }}</strong></p>
    <p v-if="prestamo.proximo_vencimiento">
      <strong>{{ prestamo.vencido ? 'Vencida desde' : 'Próximo vencimiento' }}:</strong> {{ fechaVencimiento(prestamo.proximo_vencimiento) }}
      <template v-if="primeraPendiente"> · {{ importePrestamo(saldoCuota(primeraPendiente)) }} pendientes en esa cuota</template>
    </p>
    <p><strong>Garantía:</strong> {{ ESTADOS_PRESTAMO[prestamo.estado_garantia] }}</p>
    <q-expansion-item label="Condiciones acordadas" icon="description" class="condiciones-prestamo">
      <p>{{ prestamo.condiciones }}</p>
      <p>Interés acordado: {{ importePrestamo(prestamo.interes) }}</p>
      <p v-if="prestamo.fecha">Entrega efectiva: {{ fechaVencimiento(prestamo.fecha) }}</p>
      <p v-if="prestamo.porcentaje">{{ prestamo.porcentaje }} % · {{ prestamo.base_calculo }} · {{ prestamo.periodicidad }}</p>
      <p>{{ prestamo.modalidad === 'unico' ? 'Pago único' : 'Cuotas' }} · {{ prestamo.permite_anticipos ? 'Admite anticipos' : 'Sin anticipos' }}</p>
      <p>{{ prestamo.aceptado_en ? 'Aceptación registrada' : prestamo.comunicado_en ? 'Comunicado · sin aceptación registrada' : 'Condiciones aún sin comunicar' }}</p>
    </q-expansion-item>
  </section>
  <section v-else-if="seccion === 'cuotas'" class="seccion-prestamo">
    <article v-for="(cuota, i) in prestamo.cuotas" :key="cuota.id" class="registro-prestamo">
      <strong>Cuota {{ i + 1 }} · {{ fechaVencimiento(cuota.vence_el) }} · {{ estadoCuota(cuota) }}</strong>
      <span>{{ importePrestamo(cuota.capital + cuota.interes) }} acordados · {{ importePrestamo(cuota.capital + cuota.interes - saldoCuota(cuota)) }} pagados</span>
      <span>{{ importePrestamo(saldoCuota(cuota)) }} pendientes</span>
    </article>
  </section>
  <section v-else-if="seccion === 'pagos'" class="seccion-prestamo">
    <h3>Pagos registrados</h3>
    <p v-if="!pagos.length">Todavía no hay pagos registrados.</p>
    <article v-for="pago in pagos" :key="pago.id" class="registro-prestamo">
      <strong>{{ EVENTOS_PRESTAMO[pago.tipo] }} · {{ fechaVencimiento(pago.fecha) }}</strong>
      <span>{{ importePrestamo(pago.capital + pago.interes) }} · {{ pago.metodo }}<template v-if="revertidos.has(pago.id)"> · Revertido</template></span>
      <archivos-prestamo :archivos="pago.archivos" etiqueta="Comprobante" />
    </article>
  </section>
  <section v-else-if="seccion === 'garantia'" class="seccion-prestamo">
    <h3>{{ prestamo.garantia?.objeto ?? prestamo.garantia_acordada }}</h3>
    <p>{{ ESTADOS_PRESTAMO[prestamo.estado_garantia] }}</p>
    <template v-if="prestamo.garantia">
      <p>{{ prestamo.garantia.descripcion }}</p>
      <p v-if="prestamo.garantia.conservacion">Conservación: {{ prestamo.garantia.conservacion }}</p>
      <p v-if="prestamo.garantia.serie">Serie: {{ prestamo.garantia.serie }}</p>
      <p v-if="prestamo.garantia.custodia">Custodia: {{ prestamo.garantia.custodia }}</p>
      <p>Recibida: {{ fechaVencimiento(prestamo.garantia.recibida_en) }}</p>
      <p v-if="prestamo.garantia.responsable_recepcion">Responsable: {{ prestamo.garantia.responsable_recepcion }}</p>
      <p v-if="prestamo.garantia.devuelta_en">Devuelta: {{ fechaVencimiento(prestamo.garantia.devuelta_en) }}</p>
      <galeria-solicitud :imagenes="fotos" privada />
      <archivos-prestamo :archivos="constanciasGarantia" etiqueta="Ver constancia" />
    </template>
  </section>
  <section v-else class="seccion-prestamo">
    <p v-if="!prestamo.eventos.length">Todavía no hay acontecimientos registrados.</p>
    <article v-for="evento in prestamo.eventos" :key="evento.id" class="registro-prestamo">
      <strong>{{ EVENTOS_PRESTAMO[evento.tipo] }}</strong>
      <span>{{ fechaVencimiento(evento.fecha) }}<template v-if="evento.responsable"> · {{ evento.responsable }}</template></span>
      <span v-if="evento.datos.vence_el">Nuevo vencimiento: {{ fechaVencimiento(evento.datos.vence_el) }}</span>
      <span v-if="evento.datos.recibido_por">Recibido por: {{ evento.datos.recibido_por }}</span>
      <p v-if="evento.datos.motivo || evento.datos.observacion">{{ evento.datos.motivo || evento.datos.observacion }}</p>
      <archivos-prestamo :archivos="evento.archivos.filter(a => !a.foto)" etiqueta="Ver constancia" />
    </article>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import GaleriaSolicitud from './GaleriaSolicitud.vue';
import ResumenSolicitud from './ResumenSolicitud.vue';
import ArchivosPrestamo from './ArchivosPrestamo.vue';
import { ESTADOS_PRESTAMO, EVENTOS_PRESTAMO, fechaVencimiento, importePrestamo, type CuotaPrestamo, type Prestamo } from 'src/services/servicioPrestamos';

const props = defineProps<{ prestamo: Prestamo }>();
const seccion = ref('resumen');
const resumen = computed(() => [
  ['Total acordado', props.prestamo.total],
  ['Capital entregado', props.prestamo.capital_entregado],
  ['Importe recibido', props.prestamo.capital_recuperado + props.prestamo.interes_recibido],
  ['Saldo pendiente', props.prestamo.total_pendiente],
].map(([etiqueta, valor]) => ({ etiqueta: String(etiqueta), valor: importePrestamo(Number(valor)), importe: true })));
const fotos = computed(() => props.prestamo.eventos.flatMap(e => e.archivos.filter(a => a.foto).map(a => a.url)));
const pagos = computed(() => props.prestamo.eventos.filter(e => ['pago_recibido', 'reversion_pago'].includes(e.tipo))
  .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id));
const revertidos = computed(() => new Set(pagos.value.map(p => p.revierte_id)));
const constanciasGarantia = computed(() => props.prestamo.eventos
  .filter(e => ['garantia_recibida', 'garantia_devuelta'].includes(e.tipo)).flatMap(e => e.archivos.filter(a => !a.foto)));
const saldoCuota = (cuota: CuotaPrestamo) => cuota.capital_pendiente + cuota.interes_pendiente;
const primeraPendiente = computed(() => props.prestamo.cuotas.find(c => saldoCuota(c) > 0));
function estadoCuota(cuota: CuotaPrestamo) {
  if (saldoCuota(cuota) === 0) return 'Pagada';
  if (cuota.vencido) return 'Vencida';
  return saldoCuota(cuota) < cuota.capital + cuota.interes ? 'Parcialmente pagada' : 'Pendiente';
}
</script>

<style scoped>
.seccion-prestamo, .registro-prestamo { display: grid; gap: 8px; margin: 12px 0; }
.registro-prestamo, .condiciones-prestamo { padding: .75rem; background: var(--panel-neutro); border: 1px solid var(--borde); border-radius: var(--radio-panel); margin: 0; }
h3 { margin: 0; color: var(--azul-marino); font-size: var(--tam-titulo-seccion); line-height: 1.35; }
p { margin: 0; white-space: pre-wrap; }
</style>
