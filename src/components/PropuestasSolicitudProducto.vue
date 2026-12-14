<template>
  <section v-if="solicitud.propuestas?.length" class="propuestas-solicitud" aria-label="Propuestas">
    <h3 v-if="!administrador" class="titulo-propuestas">Propuestas recibidas</h3>
    <article v-for="propuesta in solicitud.propuestas" :key="propuesta.id">
      <header>
        <imagen-privada v-if="propuesta.detalle_adquirido?.foto" class="propuesta-foto" :src="propuesta.detalle_adquirido.foto" alt="Producto adquirido" />
        <q-img v-else-if="propuesta.url_imagen" class="propuesta-foto" :src="propuesta.url_imagen" :ratio="1" alt="" />
        <div class="propuesta-titulo">
          <strong>{{ propuesta.titulo }}</strong>
          <time v-if="propuesta.created_at" :datetime="propuesta.created_at">{{ fechaSolicitud.format(new Date(propuesta.created_at)) }}</time>
        </div>
        <estado-solicitud :estado="propuesta.estado" />
      </header>
      <p class="precio"><span>{{ administrador ? 'Precio al solicitante' : 'Precio ofrecido' }}</span><strong>{{ importeSolicitud(propuesta.precio) }}</strong></p>
      <p v-if="propuesta.envio_ofrecido != null">Envío: {{ importeSolicitud(propuesta.envio_ofrecido) }} · Total: <strong>{{ importeSolicitud(Number(propuesta.precio) + Number(propuesta.envio_ofrecido)) }}</strong></p>
      <p v-if="propuesta.detalle_adquirido?.descripcion">{{ propuesta.detalle_adquirido.descripcion }}</p>
      <p v-if="propuesta.detalle_adquirido"><span>{{ propuesta.detalle_adquirido.disponible ? 'Disponible' : 'Sin disponibilidad actual' }}</span></p>
      <p v-if="propuesta.observacion"><span>Condiciones</span>{{ propuesta.observacion }}</p>
      <p v-if="propuesta.respuesta_usuario"><span>{{ administrador ? 'Respuesta del solicitante' : 'Tu respuesta' }}</span>{{ propuesta.respuesta_usuario }}</p>
      <div class="propuesta-acciones">
        <q-btn v-if="propuesta.conversacion_id" flat dense no-caps icon="forum" label="Abrir conversación" :to="{ name: administrador ? 'administracion-mensajes-conversacion' : 'conversacion', params: { id: propuesta.conversacion_id } }" />
        <q-btn v-else-if="!administrador && propuesta.estado === 'interes'" unelevated dense no-caps color="primary" icon="forum" label="Conversar con el equipo" :loading="abriendo === propuesta.id" @click="abrirConversacion(propuesta)" />
        <q-btn v-if="!propuesta.detalle_adquirido && propuesta.estado !== 'retirada'" flat dense no-caps label="Ver publicación" :to="{ name: 'detalle-producto', params: { id: propuesta.producto_id } }" />
        <template v-if="!administrador && propuesta.estado === 'enviada' && solicitud.estado === 'propuesta_enviada'">
          <q-btn unelevated dense no-caps color="primary" label="Me interesa" @click="preparar(propuesta, 'interes')" />
          <q-btn flat round dense icon="more_vert" aria-label="Más opciones de la propuesta">
            <q-menu auto-close>
              <q-list>
                <q-item clickable @click="preparar(propuesta, 'cambios_solicitados')"><q-item-section>Solicitar cambios</q-item-section></q-item>
                <q-item clickable @click="preparar(propuesta, 'rechazada')"><q-item-section>Rechazar</q-item-section></q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </template>
      </div>
    </article>
    <q-dialog :model-value="Boolean(respuesta)" :persistent="guardando" @update:model-value="(visible) => { if (!visible) respuesta = null; }">
      <q-card v-if="respuesta" class="dialogo-propuesta">
        <q-form @submit="guardar">
          <q-card-section>
             <div class="text-h6">{{ etiquetaSolicitud(respuesta.estado) }}</div>
            <p>{{ respuesta.propuesta.titulo }}</p>
            <p v-if="respuesta.estado === 'interes'">Avisaremos al equipo para continuar la negociación.</p>
            <q-input v-if="respuesta.estado === 'cambios_solicitados'" v-model="observacion" outlined type="textarea" autogrow maxlength="1000" label="Qué necesitas cambiar" :rules="[(valor) => Boolean(valor.trim()) || 'Describe los cambios solicitados.']" />
          </q-card-section>
          <q-card-actions align="right">
            <q-btn v-close-popup flat no-caps label="Cancelar" :disable="guardando" />
            <q-btn type="submit" color="primary" unelevated no-caps label="Confirmar" :loading="guardando" />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
  </section>
  <p v-else-if="administrador" class="sin-propuestas"><q-icon name="description" /> Todavía no hay propuestas enviadas.</p>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { abrirConversacionDePropuesta } from 'src/services/servicioMensajes';
import { responderPropuestaProducto, type PropuestaProducto, type SolicitudProductoEspecial } from 'src/services/servicioServiciosEspeciales';
import { etiquetaSolicitud, fechaSolicitud, importeSolicitud } from 'src/utils/presentacionSolicitud';
import EstadoSolicitud from './EstadoSolicitud.vue';
import ImagenPrivada from './ImagenPrivada.vue';

const props = defineProps<{ solicitud: SolicitudProductoEspecial; administrador?: boolean }>();
const emitir = defineEmits<{ actualizada: [] }>();
const q = useQuasar();
const router = useRouter();
type Respuesta = 'interes' | 'cambios_solicitados' | 'rechazada';
const respuesta = ref<{ propuesta: PropuestaProducto; estado: Respuesta } | null>(null);
const observacion = ref('');
const guardando = ref(false);
const abriendo = ref<number | null>(null);
async function abrirConversacion(propuesta: PropuestaProducto) {
  if (abriendo.value !== null) return;
  abriendo.value = propuesta.id;
  try {
    const conversacion = await abrirConversacionDePropuesta(propuesta.producto_id, propuesta.id);
    await router.push({ name: 'conversacion', params: { id: conversacion.id } });
  } catch (error) {
    q.notify({ type: 'negative', message: obtenerMensajeError(error) });
  } finally {
    abriendo.value = null;
  }
}
function preparar(propuesta: PropuestaProducto, estado: Respuesta) {
  respuesta.value = { propuesta, estado };
  observacion.value = '';
}
async function guardar() {
  const elegida = respuesta.value;
  if (!elegida || guardando.value) return;
  guardando.value = true;
  try {
    await responderPropuestaProducto(props.solicitud.id, elegida.propuesta.id, elegida.estado, observacion.value.trim());
    respuesta.value = null;
    emitir('actualizada');
    q.notify({ type: 'positive', message: 'Respuesta enviada.' });
  } catch (error) {
    q.notify({ type: 'negative', message: obtenerMensajeError(error) });
  } finally {
    guardando.value = false;
  }
}
</script>

<style scoped>
.propuestas-solicitud { display: grid; gap: 8px; }
.titulo-propuestas { margin: 0; font-size: .95rem; line-height: 1.3; }
.propuestas-solicitud article { display: grid; gap: 8px; border: 1px solid var(--borde); border-radius: var(--radio-pequeno); padding: 12px; }
.propuestas-solicitud header { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.propuesta-foto { width: 54px; height: 54px; flex: 0 0 54px; border-radius: 8px; }
.propuesta-titulo { flex: 1 1 105px; min-width: 0; }
.propuesta-titulo time, .propuestas-solicitud p span { display: block; color: var(--texto-secundario); font-size: .8rem; }
.propuestas-solicitud p { margin: 0; white-space: pre-wrap; }
.precio strong { color: var(--verde-principal); }
.propuesta-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 6px; }
.propuesta-acciones .q-btn { min-height: 38px; padding-inline: 7px; }
.sin-propuestas { margin: 0; color: var(--texto-secundario); }
.dialogo-propuesta { width: min(100%, 430px); }
</style>
