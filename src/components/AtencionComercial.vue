<template>
  <section aria-labelledby="titulo-atencion-comercial">
    <h2 id="titulo-atencion-comercial">Requieren atención</h2>
    <q-tabs v-model="grupo" align="left" outside-arrows mobile-arrows dense no-caps>
      <q-tab v-for="opcion in grupos" :key="opcion.id" :name="opcion.id" :label="opcion.etiqueta" />
    </q-tabs>
    <q-linear-progress v-if="cargando" indeterminate />
    <q-banner v-else-if="error" class="text-negative" role="alert">
      {{ error }} <q-btn flat no-caps label="Reintentar" @click="cargar" />
    </q-banner>
    <p v-else-if="!tareas.length">No hay pendientes en este grupo.</p>
    <q-list v-else separator>
      <q-item v-for="tarea in tareas" :key="tarea.id" clickable :to="tarea.ruta">
        <q-item-section>
          <q-item-label class="text-weight-medium">{{ tarea.producto }}</q-item-label>
          <q-item-label caption>{{ tarea.participante }}<template v-if="tarea.importe"> · {{ tarea.importe }}</template></q-item-label>
          <q-item-label caption>{{ tarea.situacion }} · {{ tarea.accion }}</q-item-label>
        </q-item-section>
        <q-item-section side><q-icon name="chevron_right" /></q-item-section>
      </q-item>
    </q-list>
    <q-btn flat no-caps color="primary" label="Ver listado" :to="rutaGrupo" />
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { RouteLocationRaw } from 'vue-router';
import { listarOrdenesAdminPaginadas } from 'src/services/servicioOperaciones';
import { listarAdquisiciones } from 'src/services/servicioAdquisiciones';
import { listarServiciosAdmin } from 'src/services/servicioServiciosEspeciales';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { etiquetaEstadoOperacion, etiquetaSiguienteTareaVenta } from 'src/utils/estadoOperacion';
import { importeSolicitud, etiquetaSolicitud } from 'src/utils/presentacionSolicitud';

const grupos = [
  { id: 'comprobante', etiqueta: 'Comprobantes' },
  { id: 'cobro', etiqueta: 'Cobros' },
  { id: 'entrega', etiqueta: 'Entregas' },
  { id: 'vendedor', etiqueta: 'Pagos a vendedores' },
  { id: 'pago', etiqueta: 'Pagos a proveedores' },
  { id: 'recojo', etiqueta: 'Recojos de compras' },
  { id: 'disponibles', etiqueta: 'Adquiridos disponibles' },
  { id: 'solicitudes', etiqueta: 'Solicitudes' },
] as const;
type Grupo = typeof grupos[number]['id'];
interface Tarea {
  id: number;
  producto: string;
  participante: string;
  importe: string;
  situacion: string;
  accion: string;
  ruta: RouteLocationRaw;
}
const grupo = ref<Grupo>('comprobante');
const cargando = ref(false);
const error = ref('');
const tareas = ref<Tarea[]>([]);
const compras = (id: Grupo) => id === 'pago' || id === 'recojo' || id === 'disponibles';
const rutaGrupo = computed(() => grupo.value === 'solicitudes'
  ? { name: 'administracion-servicios', query: { tab: 'productos' } }
  : grupo.value === 'vendedor' ? { name: 'administracion-operaciones', query: { tab: 'pagos' } }
  : { name: 'administracion-operaciones', query: { tab: compras(grupo.value) ? 'compras' : 'ordenes', filtro: grupo.value } });
const chat = (id: number) => ({ name: 'administracion-mensajes-conversacion', params: { id }, query: { detalle: '1' } });
let revision = 0;
async function cargar() {
  const intento = ++revision;
  const actual = grupo.value;
  tareas.value = [];
  error.value = '';
  cargando.value = true;
  try {
    const resultado = await cargarGrupo(actual);
    if (intento === revision) tareas.value = resultado;
  } catch (causa) {
    if (intento === revision) error.value = obtenerMensajeError(causa);
  } finally {
    if (intento === revision) cargando.value = false;
  }
}
async function cargarGrupo(id: Grupo): Promise<Tarea[]> {
  if (id === 'solicitudes') {
    const { productos } = await listarServiciosAdmin(false);
    return productos.filter(s => ['pendiente', 'en_revision', 'en_busqueda'].includes(s.estado)).slice(0, 4).map(s => ({
      id: s.id, producto: s.nombre, participante: s.usuario?.name ?? 'Solicitante',
      importe: s.presupuesto == null ? '' : importeSolicitud(s.presupuesto), situacion: etiquetaSolicitud(s.estado),
      accion: 'Revisar solicitud',
      ruta: { name: 'administracion-servicios', query: { tab: 'productos', solicitud: s.id } },
    }));
  }
  if (compras(id)) {
    const datos = await listarAdquisiciones(id, 1);
    return datos.data.slice(0, 4).map(c => ({
      id: c.id, producto: c.producto.titulo, participante: c.proveedor.name, importe: importeSolicitud(c.costo),
      situacion: c.codigo, accion: id === 'pago' ? 'Registrar pago' : id === 'recojo' ? 'Registrar recojo' : 'Gestionar reventa',
      ruta: chat(c.conversacion_id),
    }));
  }
  const { ordenes } = await listarOrdenesAdminPaginadas({ page: 1, filtro: id, buscar: '', fecha: '' });
  return ordenes.slice(0, 4).map(o => ({
    id: o.id, producto: o.producto?.titulo ?? o.codigo,
    participante: (id === 'vendedor' ? o.vendedor?.nombre : o.comprador?.nombre) ?? 'Participante',
    importe: importeSolicitud(id === 'vendedor' ? o.pago_vendedor ?? 0 : o.total_cobrado),
    situacion: etiquetaEstadoOperacion(o, 'admin'), accion: etiquetaSiguienteTareaVenta(o) || 'Ver detalle',
    ruta: id === 'vendedor' ? { name: 'administracion-operaciones', query: { tab: 'pagos', codigo: o.codigo } }
      : o.conversacion_id ? chat(o.conversacion_id) : rutaGrupo.value,
  }));
}
watch(grupo, () => void cargar(), { immediate: true });
</script>

<style scoped>
h2 { font-size: var(--tam-titulo-seccion); line-height: 1.25; margin: 0 0 8px; }
.q-item { overflow-wrap: anywhere; }
</style>
