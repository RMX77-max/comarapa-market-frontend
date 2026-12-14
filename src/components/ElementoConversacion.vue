<template>
  <q-item
    clickable
    :to="{ name: rutaConversacion, params: { id: conversacion.id } }"
    class="elemento-conversacion"
    :class="{ 'elemento-conversacion--no-leida': conversacion.no_leida, 'elemento-conversacion--activa': seleccionada }"
  >
    <q-item-section avatar>
      <avatar-usuario
        :nombre="conversacion.otra_persona.nombre"
        :url="conversacion.otra_persona.url_foto_perfil"
      />
    </q-item-section>
    <q-item-section>
      <q-item-label
        lines="1"
        :class="{
          'text-weight-bold': conversacion.no_leida,
          'text-weight-medium': !conversacion.no_leida,
        }"
        >{{ conversacion.otra_persona.nombre }}</q-item-label
      >
      <q-item-label v-if="conversacion.solicitud_id" caption lines="1">#{{ conversacion.solicitud_id }} · {{ conversacion.tipo === 'oferta_solicitud' ? 'Proveedor' : 'Comprador' }}</q-item-label>
      <q-item-label v-else-if="estadoAtencion" caption lines="1">{{ estadoAtencion }}</q-item-label>
      <q-item-label class="elemento-conversacion__producto" lines="1">{{
        conversacion.producto.titulo
      }}</q-item-label>
      <q-item-label
        caption
        lines="1"
        :class="{ 'elemento-conversacion__mensaje--no-leido': conversacion.no_leida }"
        >{{ conversacion.ultimo_mensaje?.mensaje || (conversacion.ultimo_mensaje?.imagen ? 'Imagen adjunta' : 'Conversación iniciada') }}</q-item-label
      >
    </q-item-section>
    <q-item-section side top>
      <div class="elemento-conversacion__lateral">
        <q-img
          v-if="conversacion.producto.url_imagen"
          :src="conversacion.producto.url_imagen"
          :alt="conversacion.producto.titulo"
        />
        <span class="elemento-conversacion__fecha">{{
          formatearFechaCorta(conversacion.fecha_ultima_actividad)
        }}</span>
        <q-badge v-if="conversacion.no_leida" rounded color="primary" :label="conversacion.no_leidos || undefined" aria-label="Sin leer" />
      </div>
    </q-item-section>
  </q-item>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import AvatarUsuario from './AvatarUsuario.vue';
import type { Conversacion } from 'src/models/Conversacion';
import { formatearFechaCorta } from 'src/utils/formatearFecha';
import { etiquetaEstadoOperacion } from 'src/utils/estadoOperacion';

const props = defineProps<{ conversacion: Conversacion; seleccionada?: boolean }>();
const ruta = useRoute();
const estadoAtencion = computed(() => {
  const estado = props.conversacion.estado_atencion;
  if (!estado) return '';
  if (estado === 'pendiente') return 'Atención pendiente';
  if (estado === 'archivada') return 'Archivada';
  if (props.conversacion.operacion) return etiquetaEstadoOperacion(props.conversacion.operacion, 'admin');
  if (props.conversacion.solicitud_prestamo_id && estado === 'en_atencion') return 'En atención';
  return ({ nueva: 'Nueva', en_atencion: 'En negociación', resuelta: 'Resuelta', cerrada: 'Cerrada' })[estado];
});
const rutaConversacion = computed(() =>
  ruta.path.startsWith('/administracion/')
    ? 'administracion-mensajes-conversacion'
    : 'conversacion',
);
</script>

<style scoped lang="scss">
.elemento-conversacion {
  min-height: 72px;
  padding: 10px;
  border-inline-start: 3px solid transparent;
  border-bottom: 1px solid var(--borde);
  transition:
    border-color 0.18s ease,
    background 0.18s ease;

  &--no-leida {
    background: var(--panel-azul);
  }
  &--activa { background: var(--panel-verde); border-inline-start-color: var(--marca-activa); }
  > .q-item__section--avatar { min-width: 0; padding-inline-end: .5rem; }
  > .q-item__section--main { min-width: 0; overflow-wrap: anywhere; }
  > .q-item__section--side:last-child { padding-inline-start: .5rem; white-space: nowrap; }

  &__fecha {
    color: var(--texto-secundario);
    font-size: var(--tam-texto-secundario);
  }
  &__producto {
    margin-top: 2px;
    color: var(--azul-marino);
    font-size: 0.75rem;
    font-weight: 600;
  }
  &__mensaje--no-leido {
    color: var(--texto-principal) !important;
    font-weight: 700;
  }

  &__lateral {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: center;

    .q-img {
      width: 32px;
      height: 32px;
      border-radius: 10px;
    }
  }
}
</style>
