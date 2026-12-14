<template>
  <section class="finanzas-prestamos">
    <h2>Finanzas de préstamos</h2>
    <p>Cifras del registro independiente de préstamos. El capital recuperado se muestra separado de los intereses.</p>
    <q-form class="filtros-finanzas" @submit="cargar(1)">
      <q-input v-model="desde" outlined dense type="date" stack-label label="Desde" />
      <q-input v-model="hasta" outlined dense type="date" stack-label label="Hasta" />
      <q-select v-model="tipo" outlined dense emit-value map-options clearable :options="tipos" label="Concepto" />
      <q-select v-model="metodo" outlined dense emit-value map-options clearable :options="METODOS_PRESTAMO" label="Método" />
      <q-input v-model="prestamo" outlined dense type="number" min="1" label="Número de préstamo" />
      <q-input v-model="usuario" outlined dense label="Solicitante" maxlength="150" />
      <q-btn type="submit" unelevated no-caps color="primary" label="Filtrar" :loading="cargando" />
    </q-form>
    <q-banner v-if="error" role="alert" class="text-negative">{{ error }}</q-banner>
    <template v-if="finanzas">
      <section>
         <h3>Acumulados</h3>
         <resumen-solicitud class="indicadores-finanzas" :datos="indicadores(finanzas.acumulado, etiquetas)" />
       </section>
       <section>
         <h3>Obligaciones pendientes</h3>
         <resumen-solicitud class="indicadores-finanzas" :datos="indicadores(finanzas.acumulado, etiquetasPendientes)" />
      </section>
      <section>
        <h3>Periodo · {{ fechaVencimiento(finanzas.desde) }} a {{ fechaVencimiento(finanzas.hasta) }}</h3>
         <resumen-solicitud class="indicadores-finanzas" :datos="indicadores(finanzas.periodo, etiquetasPeriodo)" />
      </section>
      <section class="finanzas-prestamos">
        <h3>Movimientos del periodo</h3>
        <p v-if="!finanzas.movimientos.data.length">No se encontraron movimientos.</p>
        <article v-for="evento in finanzas.movimientos.data" :key="evento.id" class="fila-finanzas">
          <div>
            <strong>{{ EVENTOS_PRESTAMO[evento.tipo] }} · PR-{{ evento.prestamo_id }}</strong>
            <p>{{ fechaVencimiento(evento.fecha) }} · {{ evento.solicitante }} · {{ evento.metodo }}</p>
            <p>Registrado por {{ evento.responsable }}</p>
          </div>
          <div><strong>{{ importePrestamo(evento.importe ?? 0) }}</strong><p>{{ evento.sentido === 'correccion' ? 'Corrección' : evento.sentido === 'salida' ? 'Salida' : 'Entrada' }}</p></div>
          <div>
            <q-btn v-if="evento.prestamo_id" flat no-caps label="Ver préstamo" @click="emit('abrir', evento.prestamo_id)" />
            <archivos-prestamo :archivos="evento.archivos" etiqueta="Comprobante" />
          </div>
        </article>
        <q-pagination v-if="finanzas.movimientos.last_page > 1" :model-value="pagina" :max="finanzas.movimientos.last_page" direction-links @update:model-value="cargar" />
      </section>
    </template>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import ResumenSolicitud from './ResumenSolicitud.vue';
import ArchivosPrestamo from './ArchivosPrestamo.vue';
import { EVENTOS_PRESTAMO, fechaVencimiento, finanzasPrestamos, importePrestamo, METODOS_PRESTAMO, type FinanzasPrestamo } from 'src/services/servicioPrestamos';
import { obtenerMensajeError } from 'src/services/servicioApi';
const emit = defineEmits<{ abrir: [id: number] }>();
const desde = ref('');
const hasta = ref('');
const tipo = ref<string | null>(null);
const metodo = ref<string | null>(null);
const prestamo = ref('');
const usuario = ref('');
const pagina = ref(1);
const error = ref('');
const cargando = ref(false);
const finanzas = ref<FinanzasPrestamo | null>(null);
const tipos = ['dinero_entregado', 'pago_recibido', 'reversion_pago'].map(value => ({ value, label: EVENTOS_PRESTAMO[value] }));
const etiquetas = {
  capital_entregado: 'Capital entregado', capital_recuperado: 'Capital recuperado', interes_recibido: 'Intereses recibidos',
};
const etiquetasPendientes = {
  capital_pendiente: 'Capital pendiente', interes_pendiente: 'Intereses pendientes', total_pendiente: 'Total por cobrar', vencido: 'Importe vencido',
};
const etiquetasPeriodo = {
  capital_entregado: 'Capital entregado', capital_recuperado: 'Capital recuperado', interes_recibido: 'Intereses recibidos', flujo_neto: 'Flujo neto del periodo (con correcciones)',
};
function indicadores(valores: Record<string, number>, nombres: Record<string, string>) {
  return Object.entries(nombres).map(([clave, etiqueta]) => ({ etiqueta, valor: importePrestamo(valores[clave] ?? 0), importe: true }));
}
async function cargar(page: number) {
  if (cargando.value) return;
  cargando.value = true;
  error.value = '';
  try {
    finanzas.value = await finanzasPrestamos({ page, desde: desde.value || undefined, hasta: hasta.value || undefined,
      tipo: tipo.value || undefined, metodo: metodo.value || undefined, prestamo: prestamo.value || undefined, usuario: usuario.value || undefined });
    pagina.value = page;
    desde.value = finanzas.value.desde;
    hasta.value = finanzas.value.hasta;
  } catch (e) { error.value = obtenerMensajeError(e); } finally { cargando.value = false; }
}
onMounted(() => void cargar(1));
</script>

<style scoped>
.finanzas-prestamos, .filtros-finanzas, .fila-finanzas { display: grid; gap: 12px; min-width: 0; }
.filtros-finanzas { grid-template-columns: repeat(auto-fit, minmax(min(100%, 155px), 1fr)); }
.indicadores-finanzas { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 155px), 1fr)); overflow-wrap: anywhere; }
.fila-finanzas { grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; border: 1px solid var(--borde); padding: 12px; border-radius: var(--radio-medio); overflow-wrap: anywhere; }
h2, h3, p { margin: 0; }
h2, h3 { color: var(--azul-marino); font-size: var(--tam-titulo-seccion); line-height: 1.35; }
@media (max-width: 630px) { .fila-finanzas { grid-template-columns: 1fr; } }
</style>
