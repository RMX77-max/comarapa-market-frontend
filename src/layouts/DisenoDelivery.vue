<template>
  <q-layout view="hHh lpR fFf" class="diseno-delivery">
    <q-header class="cabecera-delivery">
      <q-toolbar>
        <marca-comarapa :mostrar-ubicacion="false" />
        <span class="seccion">Entregas</span><q-space />
        <q-btn class="volver-marketplace" flat no-caps icon="storefront" label="Marketplace" :to="{ name: 'inicio' }" />
        <boton-notificaciones ruta-todas="/delivery/notificaciones" />
        <q-btn flat round icon="logout" aria-label="Cerrar sesión" @click="salir" />
      </q-toolbar>
    </q-header>
    <q-page-container><router-view /></q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import MarcaComarapa from 'components/MarcaComarapa.vue';
import BotonNotificaciones from 'components/BotonNotificaciones.vue';
import { cerrarSesion } from 'src/services/servicioAutenticacion';
import { useTiendaAutenticacion } from 'src/stores/tiendaAutenticacion';
const router = useRouter(), auth = useTiendaAutenticacion();
async function salir() { try { await cerrarSesion(); } finally { auth.limpiarSesion(); } await router.replace({ name: 'iniciar-sesion' }); }
</script>

<style scoped>
.diseno-delivery { background: var(--panel-base); }
.cabecera-delivery { background: var(--marca-institucional); color: var(--sobre-marca); box-shadow: var(--sombra-panel); }
.cabecera-delivery .q-toolbar { min-height: 68px; max-width: 1050px; margin: auto; padding-inline: 16px; }
.cabecera-delivery :deep(.marca-comarapa__logo) { width: 185px; max-width: 44vw; height: 44px; }
.seccion { margin-left: 10px; padding-left: 10px; border-left: 1px solid rgb(255 255 255 / 35%); font-size: .78rem; }
.cabecera-delivery :deep(.q-toolbar > .q-btn) { min-width: var(--alto-tactil); min-height: var(--alto-tactil); color: var(--sobre-marca) !important; }
@media (max-width: 600px) {
  .seccion { display: none; }
  .volver-marketplace :deep(.q-btn__content span) { display: none; }
  .volver-marketplace :deep(.q-icon) { margin: 0; }
}
</style>
