<template>
  <q-page class="pagina-admin"
    ><header class="cabecera-gestion">
      <div>
        <span>GESTIÓN</span>
        <h1>{{ opcionActiva.etiqueta }}</h1>
        <p>{{ opcionActiva.descripcion }}</p>
      </div>
      <q-btn unelevated round class="accion-secundaria" icon="refresh" aria-label="Actualizar gestiones" :loading="cargando" @click="cargar" />
    </header>
    <q-linear-progress v-if="cargando" indeterminate class="q-mb-sm" />
     <q-banner v-if="errorCarga && tab !== 'prestamos'" class="bg-red-1 text-negative q-mb-sm" role="alert">
      {{ errorCarga }}
      <template #action><q-btn flat label="Reintentar" @click="cargar" /></template>
    </q-banner>
     <q-tab-panels v-if="!errorCarga || tab === 'prestamos'" v-model="tab" animated class="panel-servicios">
      <q-tab-panel name="productos">
        <div class="filtros-servicios barra-filtros">
          <q-input v-model="buscarProducto" outlined dense clearable label="Buscar solicitud o persona" />
          <q-select v-model="estadoProducto" outlined dense emit-value map-options :options="filtrosProducto" label="Estado" />
        </div>
          <div v-if="productosFiltrados.length" class="lista-admin">
            <article v-for="producto in productosFiltrados" :key="producto.id" class="item-admin superficie-gestion">
              <div class="miniatura-admin">
                <imagen-privada v-if="producto.imagenes_referencia?.[0]" :src="producto.imagenes_referencia[0]" alt="Fotografía de referencia" />
                <q-icon v-else name="inventory_2" size="24px" aria-hidden="true" />
              </div>
              <div class="datos-producto-admin">
                <strong>{{ producto.nombre }}</strong>
                <div class="ficha-metadatos">
                  <small>#{{ producto.id }}</small><small>{{ producto.ciudad }}</small>
                  <small v-if="producto.created_at">{{ fechaSolicitud.format(new Date(producto.created_at)) }}</small>
                  <small v-if="producto.usuario">{{ producto.usuario.name }}</small>
                  <small v-if="producto.ofertas_count">{{ producto.ofertas_count }} ofertas</small>
                </div>
                <q-badge class="etiqueta-estado tono-azul">{{ etiquetaEstado(producto.estado) }}</q-badge>
              </div>
              <div v-if="producto.presupuesto != null" class="precio-producto-admin dato-financiero tono-ambar">
                <small>Presupuesto privado</small>
                <strong>Bs {{ formatearNumero(producto.presupuesto) }}</strong>
              </div>
              <div class="acciones-producto-admin">
                <q-btn class="accion-consulta" unelevated no-caps label="Ver información" @click="abrirProducto(producto.id, 'informacion')" />
                <div v-if="estadosModerables.includes(producto.estado)" class="moderacion-producto-admin">
                  <q-btn v-for="decision in decisionesProducto.filter(({ valor }) => valor !== producto.estado)" :key="decision.valor"
                    unelevated no-caps color="primary" :label="decision.etiqueta" @click="abrirProducto(producto.id, decision.valor)" />
                </div>
              </div>
            </article>
          </div>
          <p v-else class="vacio">No existen registros.</p>
      </q-tab-panel>
      <q-tab-panel name="inmuebles">
        <q-tabs v-model="vistaInmuebles" dense no-caps active-color="primary" class="q-mb-md" align="left">
          <q-tab name="publicaciones" label="Publicaciones" />
          <q-tab name="citas" label="Citas" />
        </q-tabs>
        <agenda-inmobiliaria v-if="vistaInmuebles === 'citas'" />
        <template v-else>
        <div class="filtros-servicios barra-filtros">
          <q-input v-model="buscarInmueble" outlined dense clearable label="Buscar por inmueble, ubicación o propietario" />
          <q-select v-model="estadoInmueble" outlined dense emit-value map-options :options="filtrosInmueble" label="Estado" />
        </div>
        <div v-if="inmueblesFiltrados.length" class="lista-inmuebles-admin">
          <article v-for="inmueble in inmueblesFiltrados" :key="inmueble.id" class="resumen-inmueble superficie-gestion">
            <q-img :src="inmueble.imagenes[0]" ratio="1.35" />
            <div class="resumen-inmueble__contenido">
              <div class="resumen-inmueble__estado">
                <q-badge :color="colorEstado(inmueble.estado)">{{ etiquetaEstado(inmueble.estado) }}</q-badge>
                <span>{{ inmueble.tipo_operacion }} · {{ inmueble.tipo_inmueble }}</span>
              </div>
              <h2>{{ inmueble.titulo }}</h2>
              <strong>Bs {{ formatearNumero(inmueble.precio_solicitado) }}</strong>
              <p><q-icon name="place" /> {{ inmueble.ciudad }}{{ inmueble.zona ? ` · ${inmueble.zona}` : '' }}</p>
              <small>{{ inmueble.usuario?.name }}</small>
              <small>{{ inmueble.conversaciones_count ?? 0 }} consultas<template v-if="inmueble.proxima_cita"> · {{ fechaCita.format(new Date(inmueble.proxima_cita)) }}</template></small>
                <div class="acciones-inmueble">
                  <q-btn class="accion-consulta" no-caps icon="visibility" label="Ver información" unelevated @click="abrirRevision(inmueble, 'informacion')" />
                  <q-btn v-if="inmueble.conversaciones_count" class="accion-secundaria" unelevated no-caps label="Interesados" @click="abrirRevision(inmueble, 'interesados')" />
                  <q-btn v-if="['pendiente', 'requiere_cambios'].includes(inmueble.estado)" color="primary" unelevated no-caps label="Moderar" @click="abrirRevision(inmueble, 'trato')" />
                  <q-btn v-if="inmueble.estado === 'cerrado'" flat no-caps :label="inmueble.comision_pendiente ? 'Registrar comisión' : 'Ver cierre'" @click="abrirRevision(inmueble, 'trato')" />
                </div>
            </div>
          </article>
        </div>
        <p v-else class="vacio">No hay inmuebles para estos filtros.</p>
        </template>
      </q-tab-panel>
        <q-tab-panel v-if="prestamosHabilitados" name="prestamos">
         <administracion-prestamos :key="versionPrestamos" />
      </q-tab-panel>
    </q-tab-panels>
     <dialogo-detalle-solicitud v-if="dialogoRevision && inmuebleSeleccionado"
       id-titulo="detalle-inmueble-admin" :titulo="seccionInmueble === 'informacion' ? inmuebleSeleccionado.titulo : seccionInmueble === 'interesados' ? 'Interesados' : inmuebleSeleccionado.estado === 'cerrado' ? 'Cierre y comisión' : 'Moderar inmueble'"
       :referencia="`#${inmuebleSeleccionado.id} · ${etiquetaEstado(inmuebleSeleccionado.estado)}`"
       :tamano="seccionInmueble === 'informacion' ? 'grande' : 'mediano'" :ocupado="guardandoRevision" @cerrar="dialogoRevision = false">
         <div v-if="seccionInmueble === 'informacion'" class="dialogo-revision__cuerpo">
           <div class="galeria-revision">
              <galeria-solicitud destacada :imagenes="inmuebleSeleccionado.imagenes" />
          </div>
          <div class="ficha-revision">
            <div class="datos-clave">
              <div><span>Operación</span><strong>{{ inmuebleSeleccionado.tipo_operacion }}</strong></div>
              <div><span>Tipo</span><strong>{{ inmuebleSeleccionado.tipo_inmueble }}</strong></div>
               <div><span>Precio solicitado</span><strong>Bs {{ formatearNumero(inmuebleSeleccionado.precio_solicitado) }}</strong></div>
               <div v-if="inmuebleSeleccionado.precio_publico"><span>Precio publicado</span><strong>Bs {{ formatearNumero(inmuebleSeleccionado.precio_publico) }}</strong></div>
              <div><span>Ubicación</span><strong>{{ inmuebleSeleccionado.ciudad }}{{ inmuebleSeleccionado.zona ? ` · ${inmuebleSeleccionado.zona}` : '' }}</strong></div>
            </div>
            <section><h3>Descripción</h3><p>{{ inmuebleSeleccionado.descripcion }}</p></section>
             <section class="propietario"><h3>Propietario</h3><strong>{{ inmuebleSeleccionado.usuario?.name }}</strong><span>{{ inmuebleSeleccionado.usuario?.telefono || inmuebleSeleccionado.usuario?.email || 'Sin contacto registrado' }}</span></section>
           </div>
         </div>
         <div v-else-if="seccionInmueble === 'interesados'">
               <p v-if="!inmuebleSeleccionado.conversaciones_count">Todavía no hay interesados.</p>
               <q-linear-progress v-if="cargandoInteresados" indeterminate />
               <q-banner v-if="errorInteresados" class="bg-red-1 text-negative">{{ errorInteresados }}<template #action><q-btn flat label="Reintentar" @click="cargarInteresados(paginaInteresados)" /></template></q-banner>
               <q-list dense>
                 <q-item v-for="interesado in interesados" :key="interesado.id" clickable :to="{ name: 'administracion-mensajes-conversacion', params: { id: interesado.id }, query: { cita: 'agenda' } }">
                   <q-item-section>{{ interesado.nombre || 'Interesado' }}</q-item-section>
                   <q-item-section side><q-icon name="event" aria-label="Abrir conversación y citas" /></q-item-section>
                 </q-item>
               </q-list>
               <q-pagination v-if="paginasInteresados > 1" :model-value="paginaInteresados" :max="paginasInteresados" :max-pages="5" @update:model-value="cargarInteresados" />
         </div>
         <div v-else class="ficha-revision">
             <template v-if="inmuebleSeleccionado.estado !== 'cerrado'">
               <q-input v-model.number="precioPublico" outlined type="number" min="1" prefix="Bs" label="Precio que se mostrará al público" />
               <q-input v-model="observacionRevision" outlined type="textarea" autogrow label="Observación para el propietario" hint="Obligatoria para solicitar cambios o rechazar" />
             </template>
             <section v-else>
                <h3>Trato cerrado</h3>
                <p v-if="inmuebleSeleccionado.resultado_cierre">Resultado: {{ etiquetaEstado(inmuebleSeleccionado.resultado_cierre) }}</p>
               <p v-if="inmuebleSeleccionado.cerrado_en">{{ fechaCita.format(new Date(inmuebleSeleccionado.cerrado_en)) }}</p>
               <q-btn v-if="inmuebleSeleccionado.conversacion_cierre_id" flat dense no-caps color="primary" label="Chat del cierre" :to="{ name: 'administracion-mensajes-conversacion', params: { id: inmuebleSeleccionado.conversacion_cierre_id } }" />
               <p v-if="inmuebleSeleccionado.precio_cierre">Precio acordado: Bs {{ formatearNumero(inmuebleSeleccionado.precio_cierre) }}</p>
                <p v-if="inmuebleSeleccionado.monto_servicio_cobrado">Comisión registrada: Bs {{ formatearNumero(inmuebleSeleccionado.monto_servicio_cobrado) }}</p>
                <q-list v-if="inmuebleSeleccionado.movimientos_comision?.length" bordered separator>
                  <q-item v-for="movimiento in inmuebleSeleccionado.movimientos_comision" :key="movimiento.id">
                    <q-item-section>
                      <q-item-label>Movimiento de Caja #{{ movimiento.id }} · Bs {{ formatearNumero(Number(movimiento.monto)) }}</q-item-label>
                      <q-item-label caption>{{ fechaCita.format(new Date(movimiento.registrado_en)) }}<template v-if="movimiento.metodo_pago"> · {{ movimiento.metodo_pago.toUpperCase() }}</template></q-item-label>
                    </q-item-section>
                  </q-item>
                </q-list>
                <p v-else-if="inmuebleSeleccionado.monto_servicio_cobrado">Registro histórico sin movimiento de Caja vinculado.</p>
               <q-form v-if="inmuebleSeleccionado.comision_pendiente" class="q-gutter-sm q-mt-sm" @submit="registrarComision">
                 <p>Comisión pendiente: Bs {{ formatearNumero(inmuebleSeleccionado.comision_pendiente) }}</p>
                 <q-select v-model="metodoComision" :options="opcionesComision" outlined dense emit-value map-options label="Método del cobro recibido" :rules="[(metodo) => Boolean(metodo) || 'Selecciona el método de cobro.']" />
                 <q-input v-model="referenciaComision" outlined dense maxlength="120" label="Referencia (opcional)" />
                 <q-btn type="submit" color="primary" unelevated no-caps label="Confirmar comisión recibida" :loading="guardandoRevision" />
               </q-form>
             </section>
         </div>
         <template v-if="seccionInmueble === 'trato' && inmuebleSeleccionado.estado !== 'cerrado'" #acciones>
          <q-btn outline color="negative" no-caps icon="cancel" label="Rechazar" :loading="guardandoRevision" @click="resolverRevision('rechazado')" />
          <q-btn outline color="warning" no-caps icon="edit_note" label="Solicitar cambios" :loading="guardandoRevision" @click="resolverRevision('requiere_cambios')" />
          <q-btn color="positive" no-caps icon="verified" label="Aprobar y publicar" unelevated :loading="guardandoRevision" @click="resolverRevision('aprobado')" />
         </template>
     </dialogo-detalle-solicitud>
    <detalle-producto-solicitado-admin
      v-if="productoEnDetalle"
       :key="`${productoEnDetalle.id}-${modoProducto}`"
       :solicitud="productoEnDetalle"
       :recargar="cargar"
        :decision-inicial="modoProducto === 'informacion' ? undefined : modoProducto"
      @cerrar="cerrarDetalleProducto"
    />
  </q-page>
</template>
<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue';
import ImagenPrivada from 'src/components/ImagenPrivada.vue';
import GaleriaSolicitud from 'src/components/GaleriaSolicitud.vue';
import DialogoDetalleSolicitud from 'src/components/DialogoDetalleSolicitud.vue';
import { useTiendaAtencion } from 'src/stores/tiendaAtencion';
import DetalleProductoSolicitadoAdmin from 'src/components/DetalleProductoSolicitadoAdmin.vue';
import AgendaInmobiliaria from 'src/components/AgendaInmobiliaria.vue';
import { fechaCita } from 'src/utils/citasInmobiliarias';
import { etiquetaSolicitud } from 'src/utils/presentacionSolicitud';
import { useRoute, useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import {
  listarServiciosAdmin,
  interesadosInmueble,
  registrarComisionInmueble,
  revisarInmueble,
  type Inmueble,
  type SolicitudProductoEspecial,
} from 'src/services/servicioServiciosEspeciales';
import { obtenerMensajeError } from 'src/services/servicioApi';
const estadosModerables = ['pendiente', 'en_revision', 'requiere_informacion'];
const decisionesProducto = [
  { valor: 'publicada', etiqueta: 'Aprobar' },
  { valor: 'rechazada', etiqueta: 'Rechazar' },
  { valor: 'requiere_informacion', etiqueta: 'Pedir cambios' },
] as const;
type TabServicios = 'productos' | 'inmuebles' | 'prestamos';
const prestamosHabilitados = process.env.PRESTAMOS_HABILITADOS === 'true';
const AdministracionPrestamos = prestamosHabilitados
  ? defineAsyncComponent(() => import('src/components/AdministracionPrestamos.vue'))
  : null;
const route = useRoute(),
  router = useRouter(),
  q = useQuasar(),
  tabs: TabServicios[] = [
    'productos',
    'inmuebles',
     ...(prestamosHabilitados ? ['prestamos' as const] : []),
  ],
  tab = ref<TabServicios>(tabs.includes(String(route.query.tab) as TabServicios) ? String(route.query.tab) as TabServicios : 'productos'),
  cargando = ref(false),
  productos = ref<SolicitudProductoEspecial[]>([]),
   inmuebles = ref<Inmueble[]>([]);
const versionPrestamos = ref(0);
const errorCarga = ref('');
const dialogoRevision = ref(false),
  inmuebleSeleccionado = ref<Inmueble | null>(null),
  precioPublico = ref<number | null>(null),
  observacionRevision = ref(''),
  guardandoRevision = ref(false);
const seccionInmueble = ref<'informacion' | 'interesados' | 'trato'>('informacion');
const metodoComision = ref<'efectivo' | 'qr' | null>(null);
const vistaInmuebles = ref<'publicaciones' | 'citas'>('publicaciones');
const buscarInmueble = ref<string | null>('');
const estadoInmueble = ref('todas');
const filtrosInmueble = [
  ...opcionesEstado(['pendiente', 'requiere_cambios', 'aprobado', 'cerrado', 'rechazado', 'oculto']),
  { label: 'Con interesados', value: 'con_interesados' },
  { label: 'Con citas próximas', value: 'con_citas' },
];
const inmueblesFiltrados = computed(() => {
  const buscar = buscarInmueble.value?.trim().toLocaleLowerCase() ?? '';
  const estado = estadoInmueble.value;
  return inmuebles.value.filter((inmueble) =>
    (estado === 'todas' || estado === inmueble.estado ||
      (estado === 'con_interesados' && Boolean(inmueble.conversaciones_count)) ||
      (estado === 'con_citas' && Boolean(inmueble.proxima_cita))) &&
    [inmueble.titulo, inmueble.ciudad, inmueble.zona, inmueble.usuario?.name].some((campo) => campo?.toLocaleLowerCase().includes(buscar)),
  );
});
const interesados = ref<{ id: number; nombre: string | null }[]>([]);
const paginaInteresados = ref(1);
const paginasInteresados = ref(1);
const cargandoInteresados = ref(false);
const errorInteresados = ref('');
let solicitudInteresados = 0;
const referenciaComision = ref('');
const opcionesComision = [{ label: 'Efectivo', value: 'efectivo' }, { label: 'QR', value: 'qr' }];
const fechaSolicitud = new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium', timeZone: 'America/La_Paz' });
const filtrosProducto = [
  ...opcionesEstado(['pendiente', 'en_revision', 'requiere_informacion', 'en_busqueda', 'propuesta_enviada', 'en_operacion', 'operacion_no_concretada', 'publicada', 'atendida', 'rechazada', 'cerrada']),
  { value: 'con_ofertas', label: 'Con ofertas' },
];
 const buscarProducto = ref<string | null>('');
 const estadoProducto = ref('todas');
 const productosFiltrados = computed(() => filtrarSolicitudes(productos.value, buscarProducto.value, estadoProducto.value));
 const idProductoEnDetalle = ref<number | null>(null);
 const productoEnDetalle = computed(() => productos.value.find(({ id }) => id === idProductoEnDetalle.value));
const atencion = useTiendaAtencion();
const opciones = computed(() => [
   { nombre: 'productos' as const, etiqueta: 'Productos solicitados', descripcion: 'Necesidades de compradores', icono: 'manage_search', total: atencion.indicadores.productos },
   { nombre: 'inmuebles' as const, etiqueta: 'Inmuebles', descripcion: 'Propiedades por revisar', icono: 'apartment', total: atencion.indicadores.inmuebles },
   ...(prestamosHabilitados
     ? [{ nombre: 'prestamos' as const, etiqueta: 'Préstamos', descripcion: 'Solicitudes, pagos y garantías', icono: 'request_quote', total: atencion.indicadores.prestamos }]
     : []),
]);
const opcionActiva = computed(() => opciones.value.find(({ nombre }) => nombre === tab.value) ?? {
  nombre: 'productos' as const,
  etiqueta: 'Productos solicitados',
  descripcion: 'Necesidades de compradores',
  icono: 'manage_search',
  total: 0,
});
 async function cargar() {
   if (tab.value === 'prestamos') {
     versionPrestamos.value++;
     return;
   }
  if (cargando.value) return;
  cargando.value = true;
  errorCarga.value = '';
  try {
     const d = await listarServiciosAdmin(false);
    productos.value = d.productos;
    inmuebles.value = d.inmuebles;
     const id = Number(route.query.solicitud);
      if (tab.value === 'productos' && id && productos.value.some(s => s.id === id)) {
        if (idProductoEnDetalle.value !== id) abrirProducto(id, 'informacion');
      }
  } catch (e) {
    errorCarga.value = obtenerMensajeError(e);
  } finally {
    cargando.value = false;
  }
}
function opcionesEstado(estados: string[]) {
  return [{ label: 'Todas', value: 'todas' }, ...estados.map((value) => ({ label: etiquetaEstado(value), value }))];
}
function filtrarSolicitudes(registros: SolicitudProductoEspecial[], buscar: string | null, estado: string): SolicitudProductoEspecial[] {
  const termino = buscar?.trim().toLocaleLowerCase().replace(/^#/, '') ?? '';
  return registros.filter((registro) =>
    (estado === 'todas' || registro.estado === estado || (estado === 'con_ofertas' && Boolean(registro.ofertas_count))) &&
    [String(registro.id), registro.nombre, registro.usuario?.name].some((campo) => campo?.toLocaleLowerCase().includes(termino)),
  );
}
function limpiarEnlaceSolicitud() {
  if (route.query.solicitud) void router.replace({ query: { ...route.query, solicitud: undefined, gestion: undefined } });
}
const modoProducto = ref<'informacion' | typeof decisionesProducto[number]['valor']>('informacion');
function abrirProducto(id: number, modo: typeof modoProducto.value) {
  modoProducto.value = modo;
  idProductoEnDetalle.value = id;
}
function cerrarDetalleProducto() {
  modoProducto.value = 'informacion';
  idProductoEnDetalle.value = null;
  limpiarEnlaceSolicitud();
}
function abrirRevision(inmueble: Inmueble, seccion: typeof seccionInmueble.value) {
  solicitudInteresados++;
  interesados.value = [];
  errorInteresados.value = '';
  paginasInteresados.value = 1;
  cargandoInteresados.value = false;
  inmuebleSeleccionado.value = inmueble;
  seccionInmueble.value = seccion;
  precioPublico.value = inmueble.precio_publico ?? inmueble.precio_solicitado;
  observacionRevision.value = inmueble.motivo_revision ?? '';
  metodoComision.value = null;
  referenciaComision.value = '';
  dialogoRevision.value = true;
  if (seccion === 'interesados') void cargarInteresados(1);
}
async function cargarInteresados(pagina: number) {
  const id = inmuebleSeleccionado.value?.id;
  if (!id) return;
  const solicitud = ++solicitudInteresados;
  paginaInteresados.value = pagina;
  cargandoInteresados.value = true;
  errorInteresados.value = '';
  try {
    const respuesta = await interesadosInmueble(id, pagina);
    if (solicitud !== solicitudInteresados) return;
    interesados.value = respuesta.data;
    paginasInteresados.value = respuesta.last_page;
  } catch (error) {
    if (solicitud === solicitudInteresados) errorInteresados.value = obtenerMensajeError(error);
  } finally {
    if (solicitud === solicitudInteresados) cargandoInteresados.value = false;
  }
}
async function registrarComision() {
  const inmueble = inmuebleSeleccionado.value;
  const metodo = metodoComision.value;
  if (!inmueble?.comision_pendiente || !metodo || guardandoRevision.value) return;
  guardandoRevision.value = true;
  try {
    await registrarComisionInmueble(inmueble.id, { metodo_pago: metodo, referencia: referenciaComision.value.trim() });
    q.notify({ type: 'positive', message: 'Comisión registrada en caja.' });
    dialogoRevision.value = false;
    await cargar();
  } catch (error) {
    q.notify({ type: 'negative', message: obtenerMensajeError(error) });
  } finally {
    guardandoRevision.value = false;
  }
}
function formatearNumero(valor: number) {
  return new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 }).format(valor);
}
function etiquetaEstado(estado: string) {
  return ({
    aprobado: 'Aprobado', rechazado: 'Rechazado', oculto: 'Oculto', cerrado: 'Cerrado',
  } as Record<string, string>)[estado] ?? etiquetaSolicitud(estado);
}
function colorEstado(estado: string) {
  return ({ pendiente: 'orange-8', requiere_cambios: 'warning', aprobado: 'positive', rechazado: 'negative', oculto: 'grey-7', cerrado: 'blue-grey' } as Record<string, string>)[estado] ?? 'grey-7';
}
async function resolverRevision(estado: 'aprobado' | 'requiere_cambios' | 'rechazado') {
  if (!inmuebleSeleccionado.value || guardandoRevision.value) return;
  if (estado === 'aprobado' && (!precioPublico.value || precioPublico.value <= 0)) {
    q.notify({ type: 'warning', message: 'Ingresa el precio que se mostrará al público.' });
    return;
  }
  if (estado !== 'aprobado' && !observacionRevision.value.trim()) {
    q.notify({ type: 'warning', message: 'Explica al propietario el motivo de la decisión.' });
    return;
  }
  guardandoRevision.value = true;
  try {
    await revisarInmueble(inmuebleSeleccionado.value.id, {
      estado,
      precio_publico: precioPublico.value,
      motivo_revision: observacionRevision.value.trim() || null,
    });
    q.notify({ type: 'positive', message: estado === 'aprobado' ? 'Inmueble aprobado y publicado.' : 'La revisión fue enviada al propietario.' });
    dialogoRevision.value = false;
    await cargar();
  } catch (e) {
    q.notify({ type: 'negative', message: obtenerMensajeError(e) });
  } finally {
    guardandoRevision.value = false;
  }
}
onMounted(async () => {
  await router.replace({ query: { ...route.query, tab: tab.value } });
  await cargar();
});
 watch(() => [route.query.tab, route.query.solicitud], ([seccion, solicitud], [anterior]) => {
   if (typeof seccion === 'string' && tabs.includes(seccion as TabServicios)) tab.value = seccion as TabServicios;
   if (tab.value !== 'prestamos' && (solicitud || anterior === 'prestamos') && !cargando.value) void cargar();
});
</script>
<style scoped lang="scss">
.cabecera-gestion span {
  color: var(--texto-panel-verde);
  font-size: var(--tam-etiqueta);
  font-weight: 600;
}
.panel-servicios, .panel-servicios > :deep(.q-tab-panel) { background: transparent; }
.filtros-servicios { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr)); gap:10px; margin:0 0 12px; }
.q-tab-panel { padding: 0; }
.dialogo-revision__cabecera h2 { font-size: clamp(1rem, 3vw, 1.3rem); line-height: 1.25; overflow-wrap: anywhere; }
.ficha-metadatos { display:flex; flex-wrap:wrap; gap:4px 10px; color:var(--texto-secundario); }
.miniatura-admin { grid-area: imagen; width:64px; aspect-ratio:1; display:grid; place-items:center; overflow:hidden; border-radius:8px; background:var(--superficie-suave); }
.miniatura-admin :deep(.imagen-privada) { width:100%; height:100%; }
.lista-admin {
  display: grid;
  gap: 12px;
}
.item-admin {
  display: grid;
  grid-template: "imagen datos precio" "acciones acciones acciones" / auto minmax(0, 1fr) minmax(9rem, 24%);
  align-items: center;
  justify-content: space-between;
  gap: .75rem;
  padding: var(--espacio-panel);
}
.datos-producto-admin { grid-area: datos; min-width: 0; overflow-wrap: anywhere; }
.datos-producto-admin > strong { font-size: var(--tam-titulo-tarjeta); }
.precio-producto-admin { grid-area: precio; display: grid; gap: .25rem; }
.acciones-producto-admin { grid-area: acciones; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; border-top: 1px solid var(--borde); padding-top: .5rem; }
.moderacion-producto-admin, .acciones-inmueble { display: flex; flex-wrap: wrap; gap: 6px; }
.acciones-producto-admin .q-btn { min-height: 44px; }
.galeria-garantia {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
  gap: 8px;
  width: min(100%, 540px);
  margin: 10px 0;
}
.galeria-garantia img {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 12px;
  object-fit: cover;
}
.vacio {
  padding: 45px;
  text-align: center;
}
.lista-inmuebles-admin { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%, 31rem),1fr)); gap:16px; }
.resumen-inmueble { display:grid; grid-template-columns:minmax(0, 32%) minmax(0,1fr); align-items:start; gap: .75rem; padding: var(--espacio-panel); overflow:hidden; }
.resumen-inmueble > .q-img { border-radius: .5rem; }
.resumen-inmueble__contenido { display:grid; gap: .25rem; min-width: 0; overflow-wrap: anywhere; }
.resumen-inmueble__estado { display:flex; flex-wrap:wrap; gap:8px; align-items:center; color:var(--texto-secundario); font-size:var(--tam-texto-secundario); }
.resumen-inmueble h2 { margin: .25rem 0 0; font-size:var(--tam-titulo-tarjeta); line-height: var(--interlinea-titulo); }
.resumen-inmueble strong { color:var(--verde-principal); font-size:var(--tam-precio); }
.resumen-inmueble p { margin: 0; }
.resumen-inmueble p,.resumen-inmueble small { color:var(--texto-secundario); }
.acciones-inmueble { margin-block-start: .5rem; }
.dialogo-revision { width:min(96vw,980px); max-width:980px; max-height:92vh; overflow:auto; border-radius:24px; }
.dialogo-revision__cabecera { position:sticky; z-index:2; top:0; display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid var(--borde); background:var(--fondo); }
.dialogo-revision__cabecera span { color:var(--verde-principal); font-size:.7rem; font-weight:800; letter-spacing:.1em; }
.dialogo-revision__cabecera h2 { margin:3px 0; color:var(--texto-principal); }
.dialogo-revision__cuerpo { display:grid; grid-template-columns:minmax(0,270px) minmax(0,1fr); gap:16px; align-items:start; }
.dialogo-revision { width:min(94vw,740px); }
.galeria-revision>.q-img { overflow:hidden; border-radius:18px; }
.galeria-revision>div { display:flex; gap:8px; padding-top:9px; overflow-x:auto; }
.galeria-revision button { flex:0 0 70px; padding:0; overflow:hidden; border:2px solid transparent; border-radius:10px; background:none; cursor:pointer; }
.galeria-revision button.activa { border-color:var(--verde-principal); }
.galeria-revision img { display:block; width:100%; aspect-ratio:1; object-fit:cover; }
.ficha-revision { display:grid; align-content:start; gap:16px; }
.datos-clave { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
.datos-clave div { display:grid; gap:3px; padding:12px; border-radius:13px; background:var(--superficie-suave); }
.datos-clave span,.propietario span { color:var(--texto-secundario); font-size:.78rem; }
.datos-clave strong { text-transform:capitalize; }
.ficha-revision h3 { margin:0 0 5px; font-size:1rem; }
.ficha-revision p { margin:0; color:var(--texto-principal); line-height:1.55; white-space:pre-line; }
.propietario { display:grid; }
.acciones-revision { position:sticky; bottom:0; justify-content:flex-end; gap:8px; padding:14px 18px; border-top:1px solid var(--borde); background:var(--fondo); }
@media (max-width: 600px) {
  .resumen-inmueble { grid-template-columns:minmax(0, 1fr); }
  .dialogo-revision { width:100vw; max-width:none; max-height:100vh; border-radius:0; }
  .dialogo-revision__cuerpo { grid-template-columns:1fr; }
  .acciones-revision { display:grid; grid-template-columns:1fr; }
  .acciones-revision .q-btn { width:100%; }
}
@container pagina-admin (max-width: 36rem) {
  .item-admin {
    grid-template: "imagen datos" "precio precio" "acciones acciones" / auto minmax(0, 1fr);
    gap: 8px;
    padding: 12px;
  }
  .acciones-producto-admin { justify-content: flex-start; }
}
</style>
