<template>
  <q-layout view="hHh LpR fFf" class="diseno-administracion">
    <q-header class="cabecera-administracion">
      <q-toolbar class="cabecera-administracion__contenido">
        <q-btn flat round icon="menu" aria-label="Abrir menú" @click="menuAbierto = !menuAbierto" />
        <marca-comarapa class="marca-administracion" :mostrar-ubicacion="false" />
        <span class="cabecera-administracion__seccion">Administración</span>
        <q-space />
        <boton-notificaciones ruta-todas="/administracion/notificaciones" />
        <q-chip color="green-1" text-color="primary" icon="verified_user" :aria-label="etiquetaRol">
          {{ etiquetaRol }}
        </q-chip>
      </q-toolbar>
    </q-header>

    <q-drawer v-model="menuAbierto" :show-if-above="!enMensajes" bordered :width="270" class="cajon-administracion">
      <div class="menu-administracion">
        <q-list padding>
          <q-item-label header>PRINCIPAL</q-item-label>
          <q-item
            v-if="puede('resumen')"
            clickable
            exact
            :active="esRutaActiva(['administracion'])"
            active-class="menu-administracion__activo"
            :to="{ name: 'administracion' }"
          >
            <q-item-section avatar><q-icon name="dashboard" /></q-item-section>
            <q-item-section>Resumen</q-item-section>
          </q-item>
          <q-item
            v-if="puede('publicaciones')"
            clickable
            :active="esRutaActiva(['administracion-publicaciones'])"
            active-class="menu-administracion__activo"
            :to="{ name: 'administracion-publicaciones' }"
          >
            <q-item-section avatar><q-icon name="inventory_2" /></q-item-section>
            <q-item-section>Publicaciones</q-item-section>
            <q-item-section v-if="indicadores.publicaciones" side><q-badge color="negative" :label="indicadores.publicaciones" /></q-item-section>
          </q-item>
          <q-item
            v-if="puede('publicidad')"
            clickable
            :active="esRutaActiva(['administracion-publicidad'])"
            active-class="menu-administracion__activo"
            :to="{ name: 'administracion-publicidad' }"
          >
            <q-item-section avatar><q-icon name="campaign" /></q-item-section>
            <q-item-section>Publicidad</q-item-section>
          </q-item>
          <q-item
            v-if="puede('auditoria')"
            clickable
            :active="esRutaActiva(['auditoria-administrativa'])"
            active-class="menu-administracion__activo"
            :to="{ name: 'auditoria-administrativa' }"
          >
            <q-item-section avatar><q-icon name="manage_search" /></q-item-section>
            <q-item-section>Auditoría</q-item-section>
          </q-item>
          <q-item-label header>COMUNIDAD Y OPERACIÓN</q-item-label>
          <q-item
            v-if="puede('usuarios')"
            clickable
            :active="esRutaActiva(['administracion-usuarios'])"
            active-class="menu-administracion__activo"
            :to="{ name: 'administracion-usuarios' }"
          >
            <q-item-section avatar><q-icon name="group" /></q-item-section
            ><q-item-section>Usuarios</q-item-section>
          </q-item>
          <q-expansion-item
            v-if="puede('operaciones')"
            v-model="operacionesAbierto"
            expand-separator
            :header-class="
              esRutaActiva(['administracion-operaciones'])
                ? 'menu-administracion__padre-activo'
                : undefined
            "
          >
            <template #header>
              <q-item-section avatar><q-icon name="support_agent" /></q-item-section>
              <q-item-section>Operaciones</q-item-section>
              <q-item-section v-if="pendientesOperaciones" side>
                <q-badge
                  color="negative"
                  rounded
                  aria-label="Operaciones que requieren atención"
                />
              </q-item-section>
            </template>
            <q-item
              v-for="opcion in opcionesOperaciones"
              :key="opcion.modulo"
              clickable
              class="menu-administracion__subitem"
              :active="esModuloOperaciones(opcion.modulo)"
              active-class="menu-administracion__activo"
              :to="{ name: 'administracion-operaciones', query: { modulo: opcion.modulo } }"
              @click="cerrarMenuMovil"
            >
              <q-item-section avatar><q-icon :name="opcion.icono" /></q-item-section>
              <q-item-section>{{ opcion.etiqueta }}</q-item-section>
              <q-item-section v-if="opcion.indicador && indicadores[opcion.indicador]" side>
                <q-badge color="negative" :label="indicadores[opcion.indicador]" />
              </q-item-section>
            </q-item>
          </q-expansion-item>
          <q-item
            v-if="puede('mensajes')"
            clickable
            :active="esRutaActiva(['administracion-mensajes', 'administracion-mensajes-conversacion'])"
            active-class="menu-administracion__activo"
            :to="{ name: 'administracion-mensajes' }"
            ><q-item-section avatar><q-icon name="chat_bubble_outline" /></q-item-section
            ><q-item-section>Mensajes</q-item-section>
            <q-item-section v-if="indicadores.mensajes" side><q-badge color="negative" :label="indicadores.mensajes" /></q-item-section></q-item
          >
          <q-item
            v-if="puede('envios')"
            clickable
            :active="esRutaActiva(['administracion-envios'])"
            active-class="menu-administracion__activo"
            :to="{ name: 'administracion-envios' }"
          >
            <q-item-section avatar><q-icon name="local_shipping" /></q-item-section>
            <q-item-section>Entregas</q-item-section>
          </q-item>
          <q-expansion-item
            v-if="puede('servicios')"
            v-model="serviciosAbierto"
            expand-separator
            :header-class="
              esRutaActiva(['administracion-servicios'])
                ? 'menu-administracion__padre-activo'
                : undefined
            "
          >
            <template #header>
              <q-item-section avatar><q-icon name="business_center" /></q-item-section>
              <q-item-section>Servicios especiales</q-item-section>
              <q-item-section v-if="pendientesServicios" side>
                <q-badge
                  color="negative"
                  rounded
                  aria-label="Servicios que requieren atención"
                />
              </q-item-section>
            </template>
            <q-item
              v-for="opcion in opcionesServicios"
              :key="opcion.modulo"
              clickable
              class="menu-administracion__subitem"
              :active="esModuloServicios(opcion.modulo)"
              active-class="menu-administracion__activo"
              :to="{ name: 'administracion-servicios', query: { tab: opcion.modulo } }"
              @click="cerrarMenuMovil"
            >
              <q-item-section avatar><q-icon :name="opcion.icono" /></q-item-section>
              <q-item-section>{{ opcion.etiqueta }}</q-item-section>
              <q-item-section v-if="indicadores[opcion.indicador]" side>
                <q-badge color="negative" :label="indicadores[opcion.indicador]" />
              </q-item-section>
            </q-item>
          </q-expansion-item>
          <q-item v-for="opcion in proximasOpciones" :key="opcion.etiqueta" disable>
            <q-item-section avatar><q-icon :name="opcion.icono" /></q-item-section>
            <q-item-section>{{ opcion.etiqueta }}</q-item-section>
            <q-tooltip>Disponible en una próxima etapa</q-tooltip>
          </q-item>
        </q-list>
        <q-space />
        <q-list bordered separator>
          <q-item clickable :to="{ name: 'inicio' }">
            <q-item-section avatar><q-icon name="storefront" /></q-item-section>
            <q-item-section>Volver al marketplace</q-item-section>
          </q-item>
          <q-item clickable :to="{ name: 'ajustes' }">
            <q-item-section avatar><q-icon name="contrast" /></q-item-section>
            <q-item-section>Apariencia</q-item-section>
          </q-item>
          <q-item clickable class="text-negative" @click="cerrarSesion">
            <q-item-section avatar><q-icon name="logout" /></q-item-section>
            <q-item-section>Cerrar sesión</q-item-section>
          </q-item>
        </q-list>
      </div>
    </q-drawer>

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { storeToRefs } from 'pinia';
import { useTiendaAtencion } from 'src/stores/tiendaAtencion';
import { useRoute, useRouter } from 'vue-router';
import { useTiendaAutenticacion } from 'src/stores/tiendaAutenticacion';
import { cerrarSesion as solicitarCierre } from 'src/services/servicioAutenticacion';
import BotonNotificaciones from 'components/BotonNotificaciones.vue';
import MarcaComarapa from 'components/MarcaComarapa.vue';

const menuAbierto = ref(false);
const autenticacion = useTiendaAutenticacion();
const enrutador = useRouter();
const ruta = useRoute();
const q = useQuasar();
const operacionesAbierto = ref(false);
const serviciosAbierto = ref(false);
const opcionesOperaciones = [
  { modulo: 'soporte', etiqueta: 'Soporte', icono: 'support_agent', indicador: 'soporte' },
  { modulo: 'reportes', etiqueta: 'Reportes', icono: 'flag', indicador: 'reportes' },
  { modulo: 'ventas', etiqueta: 'Ventas', icono: 'shopping_bag', indicador: 'ventas' },
  { modulo: 'compras', etiqueta: 'Compras', icono: 'inventory_2', indicador: 'compras' },
  { modulo: 'pagos', etiqueta: 'Pagos', icono: 'payments', indicador: 'pagos' },
  { modulo: 'caja', etiqueta: 'Caja', icono: 'account_balance_wallet', indicador: null },
  { modulo: 'qr', etiqueta: 'QR de pago', icono: 'qr_code_2', indicador: null },
] as const;
const opcionesServicios = [
  { modulo: 'productos', etiqueta: 'Productos solicitados', icono: 'manage_search', indicador: 'productos' },
  { modulo: 'inmuebles', etiqueta: 'Inmuebles', icono: 'apartment', indicador: 'inmuebles' },
  ...(process.env.PRESTAMOS_HABILITADOS === 'true'
    ? [{ modulo: 'prestamos' as const, etiqueta: 'Préstamos', icono: 'request_quote', indicador: 'prestamos' as const }]
    : []),
] as const;
const atencion = useTiendaAtencion();
const { indicadores } = storeToRefs(atencion);
const pendientesOperaciones = computed(() => ['ventas', 'compras', 'pagos', 'soporte', 'reportes']
  .some(clave => Boolean(indicadores.value[clave as keyof typeof indicadores.value])));
const pendientesServicios = computed(() => indicadores.value.productos || indicadores.value.inmuebles
  || (process.env.PRESTAMOS_HABILITADOS === 'true' && indicadores.value.prestamos));
let refresco: ReturnType<typeof setInterval>;
function actualizarAtencion() {
  if (!document.hidden && puede('resumen')) void atencion.actualizar();
}
onMounted(() => {
  actualizarAtencion();
  refresco = setInterval(actualizarAtencion, 30000);
  window.addEventListener('comarapa-market:notificacion-recibida', actualizarAtencion);
  document.addEventListener('visibilitychange', actualizarAtencion);
});
onUnmounted(() => {
  clearInterval(refresco);
  window.removeEventListener('comarapa-market:notificacion-recibida', actualizarAtencion);
  document.removeEventListener('visibilitychange', actualizarAtencion);
});
watch(() => ruta.fullPath, actualizarAtencion);
const enMensajes = computed(() => esRutaActiva(['administracion-mensajes', 'administracion-mensajes-conversacion']));
watch(enMensajes, (activo) => { if (activo) menuAbierto.value = false; });
const etiquetaRol = computed(() =>
  autenticacion.esSuperadministrador ? 'Superadministrador' : 'Administrador',
);
const proximasOpciones: { etiqueta: string; icono: string }[] = [];

function puede(permiso: string): boolean {
  return autenticacion.tienePermisoAdministrativo(permiso);
}

function esRutaActiva(nombres: string[]): boolean {
  return typeof ruta.name === 'string' && nombres.includes(ruta.name);
}

function esModuloOperaciones(modulo: string): boolean {
  const mapa: Record<string, string> = {
    soporte: 'soporte',
    reportes: 'reportes',
    ventas: 'ventas',
    ordenes: 'ventas',
    compras: 'compras',
    pagos: 'pagos',
    caja: 'caja',
    qr: 'qr',
  };
  const actual = String(ruta.query.modulo ?? ruta.query.tab ?? 'soporte');
  return esRutaActiva(['administracion-operaciones']) && (mapa[actual] ?? actual) === modulo;
}

function esModuloServicios(modulo: string): boolean {
  const actual = String(ruta.query.tab ?? 'productos');
  return esRutaActiva(['administracion-servicios']) && actual === modulo;
}

function cerrarMenuMovil(): void {
  if (q.screen.lt.md) menuAbierto.value = false;
}

watch(
  () => ruta.name,
  (nombre) => {
    if (nombre === 'administracion-operaciones') operacionesAbierto.value = true;
    if (nombre === 'administracion-servicios') serviciosAbierto.value = true;
  },
  { immediate: true },
);

async function cerrarSesion(): Promise<void> {
  try {
    await solicitarCierre();
  } finally {
    autenticacion.limpiarSesion();
  }
  await enrutador.replace({ name: 'iniciar-sesion' });
}
</script>

<style scoped lang="scss">
.diseno-administracion {
  background: var(--panel-base);
}
.cabecera-administracion {
  border-bottom: 0;
  background: var(--marca-institucional);
  color: var(--sobre-marca);
  box-shadow: var(--sombra-panel);
}
.cabecera-administracion__contenido {
  min-height: 60px;
  padding-inline: var(--espacio-pagina);
}
.cabecera-administracion__seccion {
  margin-left: 10px;
  padding-left: 10px;
  border-left: 1px solid rgb(255 255 255 / 35%);
  color: rgb(255 255 255 / 70%);
  font-size: 0.75rem;
}
.marca-administracion { min-width: 0; }
.cabecera-administracion :deep(.marca-comarapa__logo) { width: 205px; height: 46px; }
.cabecera-administracion :deep(.q-toolbar > .q-btn) {
  min-width: var(--alto-tactil);
  min-height: var(--alto-tactil);
  color: var(--sobre-marca) !important;
}
.cabecera-administracion .q-chip {
  background: rgb(255 255 255 / 14%) !important;
  color: #fff !important;
}
.menu-administracion {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  padding: 10px;
}
.cajon-administracion,
.menu-administracion,
.menu-administracion :deep(.q-list) {
  background: var(--navegacion-admin);
  color: var(--sobre-marca);
}
.menu-administracion > .q-list + .q-list {
  border-color: rgb(255 255 255 / 18%);
}
.menu-administracion :deep(.q-item__label--header) {
  padding-top: 18px;
  color: rgb(255 255 255 / 74%);
  font-size: var(--tam-etiqueta);
  font-weight: 600;
  letter-spacing: 0.11em;
}
.menu-administracion :deep(.q-item) {
  min-height: var(--alto-tactil);
  border-radius: .5rem;
  color: var(--sobre-marca);
  font-weight: 500;
}
.menu-administracion :deep(.q-item.text-negative) { color: #ffc0ba !important; }
.menu-administracion :deep(.q-item__section--side) { color: inherit; }
.menu-administracion :deep(.menu-administracion__activo) {
  background: var(--indicador-verde);
  font-weight: 600;
  box-shadow: inset 3px 0 var(--primario-claro);
}
.menu-administracion :deep(.menu-administracion__padre-activo) {
  background: rgb(255 255 255 / 9%);
  font-weight: 600;
}
.menu-administracion__subitem {
  min-height: 42px;
  padding-left: 46px;
  font-size: 0.86rem;
}
.menu-administracion :deep(.q-expansion-item__content) { margin-inline-start: 6px; }
@media (max-width: 480px) {
  .cabecera-administracion__contenido { min-height: 58px; padding-inline: 4px; }
  .cabecera-administracion :deep(.marca-comarapa__logo) { width: clamp(108px, 35vw, 154px); height: 38px; }
  .cabecera-administracion__seccion { display: none; }
  .cabecera-administracion .q-chip { margin-inline: 0; font-size: var(--tam-texto-secundario); }
  .cabecera-administracion .q-chip :deep(.q-chip__icon) { display: none; }
}
</style>
