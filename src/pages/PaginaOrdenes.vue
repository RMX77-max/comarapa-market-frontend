<template>
  <q-page class="contenedor-pagina pagina-compras" :class="{ 'pagina-compras--comprador': vista === 'compras' }">
    <header class="cabecera-gestion"><h1>Mi actividad</h1><q-icon name="shopping_bag" /></header>
    <q-tabs v-model="vista" class="selector-vista" dense no-caps active-color="primary" indicator-color="primary">
      <q-tab name="compras" label="Compras" /><q-tab name="ventas" label="Ventas" />
      <q-tab name="solicitudes" label="Solicitudes" />
    </q-tabs>
    <div v-if="vista === 'compras' && ordenes.length" class="filtros-compras">
      <q-input v-model="buscarCompra" outlined dense clearable label="Buscar producto o código">
        <template #prepend><q-icon name="search" /></template>
      </q-input>
      <q-select v-model="filtroCompras" outlined dense emit-value map-options label="Estado" :options="filtrosCompras" />
    </div>
    <q-select
      v-if="vista === 'ventas'"
      v-model="filtroVentas"
      class="filtro-ventas"
      label="Filtrar ventas"
      outlined dense emit-value map-options
      :options="filtrosVentas"
    />
    <mis-solicitudes v-if="vista === 'solicitudes'" />
    <q-skeleton v-else-if="cargando" class="q-mt-lg" type="rect" height="160px" />
    <q-banner v-else-if="error" class="bg-red-1 text-negative rounded-borders q-mt-lg">
      {{ error }}
      <template #action><q-btn flat no-caps label="Reintentar" @click="cargar()" /></template>
    </q-banner>
    <div v-else-if="!ordenesVisibles.length" class="compras-vacias">
      <strong>{{ vista === 'ventas' ? 'No hay ventas para este filtro' : ordenes.length ? 'No encontramos compras' : 'Aún no tienes compras' }}</strong>
      <span>{{ vista === 'ventas' ? 'Aquí podrás seguir el estado de tus ventas y cobros.' : ordenes.length ? 'Prueba con otro nombre, código o estado.' : 'Aquí podrás seguir el pago y la entrega de tus compras.' }}</span>
      <q-btn v-if="vista === 'compras' && ordenes.length" flat no-caps color="primary" label="Limpiar filtros" @click="limpiarFiltros" />
      <q-btn v-else color="primary" no-caps unelevated label="Explorar productos" :to="{ name: 'buscar' }" />
    </div>
    <div v-else-if="vista === 'compras'" class="lista-compras">
      <article v-for="orden in ordenesVisibles" :key="orden.id" class="tarjeta-compra">
        <q-img v-if="orden.producto?.url_imagen" class="tarjeta-compra__imagen" :src="orden.producto.url_imagen" ratio="1" fit="cover" :alt="orden.producto.titulo" />
        <div v-else class="tarjeta-compra__imagen tarjeta-compra__alternativa" aria-hidden="true"><q-icon name="inventory_2" size="26px" /></div>
        <div class="tarjeta-compra__informacion">
          <div class="tarjeta-compra__titulo">
            <h2>{{ orden.producto?.titulo || 'Producto' }}</h2>
            <q-badge rounded :color="colorEstado(orden.estado)" :label="etiquetaEstadoOperacion(orden, 'compras')" />
          </div>
          <small>{{ orden.codigo }}<template v-if="orden.created_at"> · {{ fecha.format(new Date(orden.created_at)) }}</template></small>
          <div class="tarjeta-compra__precio"><strong>{{ moneda(orden.total_cobrado) }}</strong><span>{{ etiquetaImporte(orden) }}</span></div>
        </div>
        <div class="tarjeta-compra__acciones">
          <q-btn color="primary" unelevated no-caps :label="operacionFinalizada(orden) || orden.producto_entregado_en ? 'Ver detalles' : 'Ver seguimiento'" @click="abrirDetalle(orden.id)" />
          <q-btn v-if="puedePagarPorQr(orden) && orden.conversacion_id" flat no-caps color="primary" label="Ir al pago" :to="rutaChat(orden, true)" />
          <q-btn flat round icon="more_horiz" aria-label="Más acciones de la compra">
            <q-menu>
              <q-list>
                <q-item v-if="orden.conversacion_id" clickable v-close-popup :to="rutaChat(orden)"><q-item-section>Mensajes</q-item-section></q-item>
                <q-item v-if="orden.comprobante" clickable v-close-popup @click="verComprobante(orden, 'comprador')"><q-item-section>Ver comprobante</q-item-section></q-item>
                <q-item clickable v-close-popup :to="{ name: 'soporte' }"><q-item-section>Soporte</q-item-section></q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </div>
      </article>
    </div>
    <div v-else class="lista-compras">
      <article v-for="orden in ordenesVisibles" :key="orden.id" class="compra">
        <q-img v-if="orden.producto?.url_imagen" class="compra__imagen" :src="orden.producto.url_imagen" ratio="1" fit="cover" />
        <div v-else class="compra__imagen compra__imagen--vacia"><q-icon name="inventory_2" /></div>
        <div class="compra__contenido">
          <div class="compra__cabecera">
            <div><small>{{ orden.codigo }}<template v-if="orden.created_at"> · {{ fecha.format(new Date(orden.created_at)) }}</template></small><h2>{{ orden.producto?.titulo || 'Producto' }}</h2></div>
            <q-badge rounded :color="colorEstado(orden.estado)" :label="etiquetaEstadoOperacion(orden, vista)" />
          </div>
          <strong class="compra__precio">{{
            ['cancelada', 'reembolsada', 'devolucion_pendiente', 'devuelta'].includes(orden.estado)
              ? 'Sin pago al vendedor'
              : moneda(orden.pago_vendedor)
          }}</strong>
          <p>{{ descripcionVenta(orden) }}</p>
          <q-expansion-item
            :default-opened="String(ruta.query.orden ?? '') === String(orden.id)"
            label="Detalle y seguimiento" icon="timeline" dense
          >
             <seguimiento-operacion :orden="orden" vista="ventas" />
          </q-expansion-item>
          <div class="compra__acciones">
              <q-file v-if="puedeEnviarQr(orden)" v-model="archivosQr[orden.id]" dense outlined accept="image/jpeg,image/png,image/webp" label="Tu QR" class="archivo-qr" />
              <q-btn v-if="puedeEnviarQr(orden)" outline color="primary" no-caps icon="qr_code" label="Enviar QR" :disable="!archivosQr[orden.id]" @click="enviarQr(orden)" />
               <q-btn v-if="orden.comprobante_pago_vendedor" outline color="primary" no-caps icon="receipt_long" label="Ver comprobante" @click="verComprobante(orden, 'vendedor')" />
              <q-btn v-if="orden.vendedor_pagado_en && !orden.pago_vendedor_confirmado_en" color="positive" unelevated no-caps label="Confirmar pago" @click="responderPago(orden,'confirmar')" />
               <div v-if="orden.vendedor_pagado_en">
                 <p>¿Tienes algún problema con el pago?</p>
                 <contacto-whatsapp institucional :referencia="orden.codigo"
                   mensaje="Hola, necesito ayuda con el pago de mi venta." />
                 <q-btn flat no-caps color="primary" label="Consultar a Soporte" :to="{ name: 'soporte' }" />
               </div>
               <contacto-whatsapp institucional compacto :referencia="orden.codigo" :alternativa="{ name: 'mensajes' }" />
          </div>
        </div>
      </article>
    </div>
    <q-banner v-if="detalleNoDisponible" class="bg-orange-1 text-dark q-mt-md rounded-borders">
      No encontramos esa compra en tu historial.
      <template #action><q-btn flat no-caps label="Cerrar aviso" @click="cerrarDetalle" /></template>
    </q-banner>
    <q-dialog :model-value="Boolean(detalleCompra)" @update:model-value="(visible) => { if (!visible) cerrarDetalle(); }">
      <q-card v-if="detalleCompra" class="detalle-compra">
        <q-card-section class="detalle-compra__cabecera">
          <div>
            <small>{{ detalleCompra.codigo }}</small>
            <h2>{{ detalleCompra.producto?.titulo || 'Detalle de la compra' }}</h2>
            <q-badge rounded :color="colorEstado(detalleCompra.estado)" :label="etiquetaEstadoOperacion(detalleCompra, 'compras')" />
          </div>
          <q-btn v-close-popup flat round icon="close" aria-label="Cerrar seguimiento" />
        </q-card-section>
        <q-card-section>
          <p>{{ descripcionCompra(detalleCompra) }}</p>
          <dl class="detalle-compra__datos">
            <div><dt>Producto</dt><dd>{{ moneda(detalleCompra.precio_final) }}</dd></div>
            <div><dt>Envío</dt><dd>{{ moneda(detalleCompra.costo_envio) }}</dd></div>
            <div><dt>{{ etiquetaImporte(detalleCompra) }}</dt><dd><strong>{{ moneda(detalleCompra.total_cobrado) }}</strong></dd></div>
            <div><dt>Forma de pago</dt><dd>{{ modalidadPago(detalleCompra) }}</dd></div>
            <div v-if="detalleCompra.direccion_entrega"><dt>Entrega</dt><dd>{{ detalleCompra.direccion_entrega }}</dd></div>
          </dl>
          <h3>Seguimiento</h3>
          <seguimiento-operacion :orden="detalleCompra" vista="compras" />
          <calificacion-vendedor :orden="detalleCompra" @actualizada="cargar(true)" />
        </q-card-section>
        <q-card-section v-if="puedePagarPorQr(detalleCompra) && detalleCompra.qr" class="detalle-compra__qr">
          <img :src="detalleCompra.qr.url_imagen" alt="Código QR de Comarapa Market" />
        </q-card-section>
        <q-card-actions class="detalle-compra__acciones">
          <q-btn v-if="puedePagarPorQr(detalleCompra) && detalleCompra.conversacion_id" color="primary" unelevated no-caps label="Ir al pago" :to="rutaChat(detalleCompra, true)" />
          <contacto-whatsapp v-if="puedePagarPorQr(detalleCompra)" institucional etiqueta="Solicitar QR por WhatsApp"
            :referencia="detalleCompra.codigo" :mensaje="`Hola, equipo de Comarapa Market. ¿Podrían enviarme el QR para pagar ${detalleCompra.producto?.titulo ?? 'mi compra'}? Total pendiente: Bs ${detalleCompra.total_cobrado}.`" />
          <contacto-whatsapp v-else institucional :referencia="detalleCompra.codigo" />
          <q-btn v-if="detalleCompra.conversacion_id" flat color="primary" no-caps label="Mensajes" :to="rutaChat(detalleCompra)" />
          <q-btn v-if="puedePagarPorQr(detalleCompra)" flat color="primary" no-caps icon="download" label="Descargar QR" @click="descargarQr(detalleCompra)" />
          <q-btn v-if="detalleCompra.comprobante" flat color="primary" no-caps label="Ver comprobante" @click="verComprobante(detalleCompra, 'comprador')" />
          <q-btn flat color="primary" no-caps label="Soporte" :to="{ name: 'soporte' }" />
        </q-card-actions>
      </q-card>
    </q-dialog>
    <vista-comprobante-operacion :comprobante="comprobante" @cerrar="comprobante = null" />
  </q-page>
</template>

<script setup lang="ts">
import ContactoWhatsapp from 'components/ContactoWhatsapp.vue';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import SeguimientoOperacion from 'components/SeguimientoOperacion.vue';
import VistaComprobanteOperacion from 'components/VistaComprobanteOperacion.vue';
import MisSolicitudes from 'components/MisSolicitudes.vue';
import CalificacionVendedor from 'components/CalificacionVendedor.vue';
import type { EstadoOperacion } from 'src/models/OperacionVenta';
import { useQuasar } from 'quasar';
import { descargarArchivoOperacion, listarOrdenes, listarVentas, responderPagoVendedor, subirQrVendedor, type Orden } from 'src/services/servicioOperaciones';
import { obtenerMensajeError } from 'src/services/servicioApi';
import {
  coincideEstadoCompra, descripcionCompra, descripcionVenta, etiquetaEstadoOperacion,
  operacionFinalizada, puedePagarPorQr, type FiltroCompras,
} from 'src/utils/estadoOperacion';

const ordenes = ref<Orden[]>([]);
const q=useQuasar();
const ruta = useRoute();
const enrutador = useRouter();
const vistaDeRuta = () => ruta.query.tab === 'ventas' || ruta.query.tab === 'solicitudes' ? ruta.query.tab : 'compras';
const vista = ref<'compras' | 'ventas' | 'solicitudes'>(vistaDeRuta());
const archivosQr=ref<Record<number,File|null>>({});
const cargando = ref(false);
const error = ref('');
const buscarCompra = ref<string | null>('');
const filtroCompras = ref<FiltroCompras>('todas');
const filtrosCompras: { label: string; value: FiltroCompras }[] = [
  { label: 'Todas', value: 'todas' },
  { label: 'En proceso', value: 'proceso' },
  { label: 'Entregadas', value: 'entregadas' },
  { label: 'Canceladas', value: 'canceladas' },
  { label: 'Devoluciones', value: 'devoluciones' },
];
const comprobante = ref<{ ordenId: number; nombre: string; origen: 'comprador' | 'vendedor' } | null>(null);
const detalleCompra = computed(() => vista.value === 'compras' && !cargando.value && !error.value
  ? ordenes.value.find((orden) => String(orden.id) === ruta.query.orden)
  : undefined);
const detalleNoDisponible = computed(() =>
  vista.value === 'compras' && Boolean(ruta.query.orden) && !cargando.value && !error.value && !detalleCompra.value,
);
const filtroVentas = ref('todas');
const filtrosVentas = [
  { label: 'Todas', value: 'todas' },
  { label: 'En proceso', value: 'proceso' },
  { label: 'Pendientes de pago', value: 'pago' },
  { label: 'Pendientes de confirmación', value: 'confirmacion' },
  { label: 'Completadas', value: 'completadas' },
  { label: 'Devueltas', value: 'devueltas' },
  { label: 'Con incidencias', value: 'incidencias' },
];
const ordenesVisibles = computed(() => ordenes.value.filter((orden) => {
  if (vista.value === 'compras') {
    const busqueda = buscarCompra.value?.trim().toLocaleLowerCase() ?? '';
    if (busqueda && ![orden.codigo, orden.producto?.titulo].some((campo) => campo?.toLocaleLowerCase().includes(busqueda))) return false;
    return coincideEstadoCompra(orden, filtroCompras.value);
  }
  switch (filtroVentas.value) {
    case 'proceso': return !operacionFinalizada(orden);
    case 'pago': return Boolean(orden.producto_entregado_en && !orden.vendedor_pagado_en);
    case 'confirmacion': return Boolean(orden.vendedor_pagado_en && !orden.pago_vendedor_confirmado_en && !orden.pago_vendedor_reportado_en);
    case 'completadas': return orden.estado === 'completada' && Boolean(orden.pago_vendedor_confirmado_en);
    case 'devueltas': return ['devuelta', 'reembolsada'].includes(orden.estado);
    case 'incidencias': return Boolean(orden.pago_vendedor_reportado_en || orden.estado === 'devolucion_pendiente');
    default: return true;
  }
}));
const fecha = new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium' });
const moneda = (valor: number): string => `Bs ${Number(valor).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const colorEstado = (estado: EstadoOperacion): string =>
  ['completada', 'producto_entregado'].includes(estado) ? 'positive'
    : ['cancelada', 'comprobante_rechazado', 'reembolsada', 'devolucion_pendiente', 'devuelta'].includes(estado) ? 'negative'
    : ['pago_confirmado', 'producto_recibido', 'en_camino'].includes(estado) ? 'secondary' : 'primary';
function puedeEnviarQr(orden: Orden): boolean {
  return !orden.vendedor_pagado_en && orden.estado !== 'devolucion_pendiente' && !operacionFinalizada(orden);
}
function limpiarFiltros(): void {
  buscarCompra.value = '';
  filtroCompras.value = 'todas';
}
function etiquetaImporte(orden: Orden): string {
  if (orden.reembolsado_en || orden.estado === 'reembolsada') return 'Total reembolsado';
  return orden.pago_confirmado_en ? 'Total pagado' : 'Total acordado';
}
function modalidadPago(orden: Orden): string {
  if (orden.metodo_pago === 'efectivo') return 'Efectivo';
  if (orden.metodo_pago === 'transferencia') return 'Transferencia';
  if (orden.momento_pago === 'contra_entrega') return 'QR contra entrega';
  return orden.momento_pago === 'anticipado' ? 'QR anticipado' : 'QR';
}
function rutaChat(orden: Orden, pago = false) {
  return { name: 'conversacion', params: { id: orden.conversacion_id }, query: pago ? { pago: '1' } : {} };
}
function abrirDetalle(id: number): void {
  void enrutador.replace({ query: { ...ruta.query, orden: id } });
}
function cerrarDetalle(): void {
  void enrutador.replace({ query: { ...ruta.query, orden: undefined } });
}
function verComprobante(orden: Orden, origen: 'comprador' | 'vendedor'): void {
  const archivo = origen === 'comprador' ? orden.comprobante : orden.comprobante_pago_vendedor;
  if (archivo) comprobante.value = { ordenId: orden.id, nombre: archivo.nombre, origen };
}
let solicitudActual = 0;
async function cargar(silencioso = false): Promise<void> {
  if (silencioso && (cargando.value || error.value)) return;
  const solicitud = ++solicitudActual;
  if (vista.value === 'solicitudes') return;
  if (!silencioso) { cargando.value = true; error.value = ''; }
  try {
    const resultado = vista.value === 'ventas' ? await listarVentas() : await listarOrdenes();
    if (solicitud === solicitudActual) ordenes.value = resultado;
  } catch (e) {
    if (solicitud === solicitudActual && !silencioso) error.value = obtenerMensajeError(e);
  } finally {
    if (solicitud === solicitudActual) cargando.value = false;
  }
}
async function enviarQr(orden:Orden):Promise<void>{const archivo=archivosQr.value[orden.id];if(!archivo)return;try{await subirQrVendedor(orden.id,archivo);q.notify({type:'positive',message:'QR enviado.'});await cargar()}catch(e){q.notify({type:'negative',message:obtenerMensajeError(e)})}}
async function responderPago(orden:Orden,accion:'confirmar'|'reportar',motivo?:string):Promise<void>{try{await responderPagoVendedor(orden.id,accion,motivo);await cargar()}catch(e){q.notify({type:'negative',message:obtenerMensajeError(e)})}}
async function descargarQr(orden: Orden): Promise<void> {
  try {
    await descargarArchivoOperacion(orden.id, 'qr', `qr-${orden.codigo}.png`);
  } catch (causa) {
    q.notify({ type: 'negative', message: obtenerMensajeError(causa) });
  }
}
watch(() => ruta.query.tab, () => { vista.value = vistaDeRuta(); });
watch(vista, (tab) => {
  if (tab !== vistaDeRuta()) {
    void enrutador.replace({ query: { ...ruta.query, tab, orden: undefined, solicitud: undefined, tipo: undefined } });
  }
  void cargar();
}, { immediate: true });
let intervalo = 0;
let actualizando = false;
async function refrescarVisible() {
  if (document.hidden || actualizando || vista.value === 'solicitudes') return;
  actualizando = true;
  try { await cargar(true); }
  finally { actualizando = false; }
}
const alCambiarVisibilidad = () => { void refrescarVisible(); };
onMounted(() => {
  intervalo = window.setInterval(() => void refrescarVisible(), 15000);
  document.addEventListener('visibilitychange', alCambiarVisibilidad);
});
onUnmounted(() => {
  window.clearInterval(intervalo);
  document.removeEventListener('visibilitychange', alCambiarVisibilidad);
});
</script>

<style scoped lang="scss">
.pagina-compras { width: min(100%, 1160px); padding-bottom: 100px; }
.pagina-compras--comprador { width: min(100%, 1160px); padding-bottom: calc(96px + env(safe-area-inset-bottom)); }
.lista-compras { display: grid; gap: 14px; margin-top: 18px; }
.filtros-compras { display: grid; grid-template-columns: minmax(0, 1fr) minmax(160px, 220px); gap: 10px; margin-top: 14px; }
.tarjeta-compra {
  display: grid;
  grid-template-columns: 78px minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
  padding: 12px;
  border: 1px solid var(--borde);
  border-radius: 16px;
  background: var(--fondo);
  box-shadow: 0 3px 12px rgb(0 70 40 / 5%);
  min-width: 0;
}
.tarjeta-compra__imagen { width: 100%; aspect-ratio: 1; overflow: hidden; border-radius: 10px; }
.tarjeta-compra__alternativa { display: grid; place-items: center; background: var(--fondo-secundario); color: var(--texto-secundario); }
.tarjeta-compra__titulo { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 9px; }
.tarjeta-compra h2 { margin: 0; font-size: 1.02rem; line-height: 1.25; color: var(--azul-marino); overflow-wrap: anywhere; }
.tarjeta-compra small, .tarjeta-compra__precio span { color: var(--texto-secundario); font-size: .75rem; overflow-wrap: anywhere; }
.tarjeta-compra__precio { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 7px; margin-top: 5px; }
.tarjeta-compra__precio strong { color: var(--verde-principal); font-size: 1.04rem; }
.tarjeta-compra__acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 3px; }
.tarjeta-compra__acciones .q-btn { min-height: 40px; }
.detalle-compra { width: min(540px, 100%); max-width: calc(100vw - 24px); }
.detalle-compra__cabecera { display: flex; justify-content: space-between; gap: 8px; align-items: start; }
.detalle-compra h2, .detalle-compra h3 { margin: 4px 0 8px; font-size: 1.1rem; line-height: 1.25; overflow-wrap: anywhere; }
.detalle-compra__datos { display: grid; gap: 8px; margin: 12px 0 18px; }
.detalle-compra__datos > div { display: flex; justify-content: space-between; gap: 12px; }
.detalle-compra__datos dd { margin: 0; text-align: right; overflow-wrap: anywhere; min-width: 0; }
.detalle-compra__acciones { gap: 4px; }
.detalle-compra__qr { display: grid; justify-items: center; }
.detalle-compra__qr img { width: min(100%, 180px); height: auto; }
.selector-vista{margin-top:12px;border-bottom:1px solid var(--borde)}
.filtro-ventas { margin-top: 14px; width: min(100%, 320px); }
.archivo-qr{min-width:180px;max-width:260px}
.compra { display: grid; grid-template-columns: 132px minmax(0, 1fr); gap: 18px; padding: 16px; border: 1px solid var(--borde); border-radius: 20px; background: var(--fondo); box-shadow: 0 8px 24px rgb(0 70 40 / 6%); }
.compra__imagen { width: 132px; overflow: hidden; border-radius: 15px; }
.compra__imagen--vacia { display: grid; background: var(--fondo-pagina); color: var(--texto-secundario); font-size: 34px; place-items: center; }
.compra__cabecera { display: flex; gap: 12px; align-items: flex-start; justify-content: space-between; }
.compra small { color: var(--texto-secundario); font-size: .7rem; font-weight: 700; }
.compra h2 { margin: 2px 0 5px; color: var(--azul-marino); font-size: 1.08rem; }
.compra__precio { color: var(--coral); font-size: 1.08rem; }
.compra p { margin: 7px 0 12px; color: var(--texto-secundario); font-size: .82rem; }
.compra__acciones { display: flex; flex-wrap: wrap; gap: 8px; }
.compras-vacias { display: grid; gap: 9px; margin-top: 20px; padding: 42px 22px; border: 1px dashed var(--borde); border-radius: 20px; color: var(--texto-secundario); text-align: center; place-items: center; }
.compras-vacias > .q-icon { color: var(--coral); font-size: 52px; }
.compras-vacias strong { color: var(--azul-marino); font-family: var(--fuente-titulos); font-size: 1.1rem; }
.compras-vacias span { max-width: 460px; }
@media (max-width: 600px) {
  .pagina-compras { padding-inline: 14px; }
  .compra { grid-template-columns: 82px minmax(0, 1fr); gap: 12px; padding: 12px; }
  .compra__imagen { width: 82px; height: 82px; }
  .compra__cabecera { align-items: flex-start; flex-direction: column-reverse; gap: 5px; }
  .compra__contenido { min-width: 0; }
  .compra h2 { font-size: .95rem; overflow-wrap: anywhere; }
  .compra__acciones .q-btn { flex: 1; font-size: .75rem; }
  .tarjeta-compra { grid-template-columns: 54px minmax(0, 1fr); column-gap: 10px; row-gap: 8px; }
  .tarjeta-compra__acciones { grid-column: 1 / -1; }
  .tarjeta-compra__acciones > .q-btn:first-child { flex: 1 1 auto; }
}
@media (max-width: 420px) {
  .filtros-compras { grid-template-columns: minmax(0, 1fr); gap: 6px; }
}
</style>
