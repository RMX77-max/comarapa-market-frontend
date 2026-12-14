<template>
  <dialogo-detalle-solicitud
    id-titulo="titulo-producto-solicitado-admin"
    :referencia="`Producto solicitado · #${solicitud.id}`"
    :titulo="solicitud.nombre"
    tamano="mediano"
    :ocupado="guardando"
    @cerrar="emit('cerrar')"
  >
    <template #estado><estado-solicitud :estado="solicitud.estado" /></template>
    <resumen-solicitud class="resumen-producto" :datos="resumen" />
    <div v-if="!accion" class="informacion">
      <p>{{ solicitud.descripcion }}</p>
      <galeria-solicitud v-if="solicitud.imagenes_referencia?.length" :imagenes="solicitud.imagenes_referencia" privada destacada />
    </div>
    <q-form v-else id="accion-producto-solicitado" class="formulario" @submit="guardar">
      <h3>{{ titulos[accion] }}</h3>
      <template v-if="accion === 'publicada'">
        <p>Revisa la ficha de Inicio y retira cualquier dato privado del texto público.</p>
        <q-input v-model="fichaPublica.nombre" outlined dense label="Título público" maxlength="150" :rules="[requerido]" />
        <q-input v-model="fichaPublica.ciudad" outlined dense label="Localidad pública" maxlength="120" :rules="[requerido]" />
        <q-input v-model="fichaPublica.descripcion" outlined type="textarea" autogrow label="Descripción pública" maxlength="3000" :rules="[requerido]" />
        <q-checkbox v-if="solicitud.imagenes_referencia?.length" v-model="fichaPublica.mostrar_fotos" label="Mostrar las fotos revisadas en Inicio" />
      </template>
      <q-input
        v-model="respuesta"
        outlined type="textarea" autogrow
        :label="accion === 'requiere_informacion' ? '¿Qué información necesitas?' : 'Respuesta para el solicitante'"
        :maxlength="3000"
        :disable="guardando"
        :rules="accion !== 'publicada' ? [requerido] : []"
      />
    </q-form>
    <template v-if="accion" #acciones>
      <q-btn flat no-caps label="Cancelar" :disable="guardando" @click="emit('cerrar')" />
      <q-btn type="submit" form="accion-producto-solicitado" unelevated color="primary" no-caps label="Confirmar" :loading="guardando" />
    </template>
  </dialogo-detalle-solicitud>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQuasar } from 'quasar';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { revisarSolicitudProducto, type SolicitudProductoEspecial } from 'src/services/servicioServiciosEspeciales';
import { fechaSolicitud, importeSolicitud } from 'src/utils/presentacionSolicitud';
import DialogoDetalleSolicitud from './DialogoDetalleSolicitud.vue';
import EstadoSolicitud from './EstadoSolicitud.vue';
import ResumenSolicitud from './ResumenSolicitud.vue';
import GaleriaSolicitud from './GaleriaSolicitud.vue';

const titulos = {
  publicada: 'Aprobar y publicar',
  rechazada: 'Rechazar',
  requiere_informacion: 'Solicitar información',
};
const props = defineProps<{
  solicitud: SolicitudProductoEspecial;
  recargar: () => Promise<void>;
  decisionInicial?: keyof typeof titulos | undefined;
}>();
const emit = defineEmits<{ cerrar: [] }>();
const q = useQuasar();
const accion = ref(props.decisionInicial);
const guardando = ref(false);
const respuesta = ref('');
const { contenido_publico, nombre, ciudad, descripcion } = props.solicitud;
const fichaPublica = ref(contenido_publico ? { ...contenido_publico } : { nombre, ciudad, descripcion, mostrar_fotos: false });
const requerido = (valor: string | null) => Boolean(valor?.trim()) || 'Completa este campo.';
const resumen = computed(() => {
  const { usuario, created_at, ciudad, presupuesto } = props.solicitud;
  const datos = [];
  if (usuario?.name) datos.push({ etiqueta: 'Solicitante', valor: usuario.name, icono: 'person' });
  if (ciudad) datos.push({ etiqueta: 'Localidad', valor: ciudad, icono: 'place' });
  if (created_at) datos.push({ etiqueta: 'Fecha de solicitud', valor: fechaSolicitud.format(new Date(created_at)), icono: 'event' });
  if (presupuesto != null) datos.push({ etiqueta: 'Presupuesto privado', valor: importeSolicitud(presupuesto), icono: 'lock', importe: true });
  return datos;
});

async function guardar() {
  const seleccion = accion.value;
  if (!seleccion || guardando.value) return;
  const texto = respuesta.value.trim();
  guardando.value = true;
  try {
    await revisarSolicitudProducto(props.solicitud.id, {
      estado_esperado: props.solicitud.estado,
      estado: seleccion,
      ...(texto ? { respuesta: texto } : {}),
      ...(seleccion === 'publicada' ? { contenido_publico: fichaPublica.value } : {}),
    });
    await props.recargar();
    accion.value = undefined;
    q.notify({ type: 'positive', message: 'Solicitud actualizada.' });
  } catch (causa) {
    q.notify({ type: 'negative', message: obtenerMensajeError(causa) });
  } finally {
    guardando.value = false;
  }
}
</script>

<style scoped>
.resumen-producto {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 130px), 1fr));
  gap: 8px 12px;
  padding: 10px;
}
.resumen-producto > :deep(div) { min-width: 0; }
.informacion { display: grid; gap: 8px; margin-top: 10px; }
.informacion :deep(.galeria-solicitud) {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 88px), 1fr));
  gap: 8px;
}
.informacion :deep(.galeria-solicitud--unica) { grid-template-columns: minmax(0, 180px); }
h3 { color: var(--azul-marino); font-size: 1rem; line-height: 1.3; margin: 0; }
p { white-space: pre-wrap; margin: 0; }
.formulario { display: grid; gap: 10px; margin-top: 12px; }
@media (max-width: 480px) {
  .resumen-producto { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
