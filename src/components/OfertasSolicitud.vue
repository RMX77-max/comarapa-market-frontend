<template>
  <q-linear-progress v-if="cargando" indeterminate aria-label="Cargando ofertas" />
  <q-banner v-if="error" dense class="bg-red-1 text-negative" role="alert">
    {{ error }}
    <template #action><q-btn flat no-caps label="Reintentar" @click="cargar" /></template>
  </q-banner>
  <p v-else-if="!cargando && !ofertas.length" class="sin-ofertas"><q-icon name="local_offer" /> Todavía no hay ofertas.</p>
  <article v-for="item in ofertas" :key="item.id" class="oferta">
    <header class="oferta__cabecera">
      <q-img v-if="item.publicacion?.url_imagen" class="oferta__foto" :src="item.publicacion.url_imagen" :ratio="1" alt="" />
      <div v-else class="oferta__foto oferta__marcador"><q-icon name="inventory_2" size="20px" aria-hidden="true" /></div>
      <div class="oferta__titulo">
        <h3>{{ item.publicacion?.titulo || (item.oferta ? 'Producto ofrecido' : 'Contacto de vendedor') }}</h3>
        <span>{{ item.vendedor }}</span>
      </div>
      <estado-solicitud v-if="item.oferta" :estado="item.oferta.estado" />
    </header>
    <template v-if="item.oferta">
      <p>{{ item.oferta.descripcion }}</p>
      <dl class="oferta__datos">
        <div v-if="item.oferta.estado_producto"><dt>Estado del producto</dt><dd>{{ item.oferta.estado_producto }}</dd></div>
        <div v-if="item.oferta.precio_pretendido != null"><dt>Precio pretendido</dt><dd>{{ importeSolicitud(item.oferta.precio_pretendido) }}</dd></div>
        <div v-if="item.oferta.precio_negociado != null"><dt>Precio negociado</dt><dd>{{ importeSolicitud(item.oferta.precio_negociado) }}</dd></div>
      </dl>
    </template>
    <div class="oferta__acciones">
      <q-btn flat no-caps color="primary" icon="forum" label="Abrir conversación" :to="{ name: 'administracion-mensajes-conversacion', params: { id: item.id } }" />
      <q-btn v-if="editable" flat no-caps :label="item.oferta ? 'Editar oferta' : 'Registrar oferta'" @click="editar(item)" />
      <q-btn v-if="editable && solicitud.estado !== 'propuesta_enviada' && item.oferta?.estado === 'acordada' && item.oferta.producto_id && (item.publicacion === undefined || item.publicacion?.disponible)" flat no-caps color="primary" label="Preparar propuesta" @click="emit('proponer', item.id, item.oferta.producto_id)" />
    </div>
    <q-expansion-item v-if="item.historial.length > 1" dense label="Versiones anteriores">
      <q-list separator>
        <q-item v-for="revision in item.historial.slice(1)" :key="revision.id">
          <q-item-section>
            <q-item-label caption>{{ fecha.format(new Date(revision.fecha)) }} · {{ etiquetaSolicitud(revision.oferta.estado) }}</q-item-label>
            <q-item-label>{{ revision.oferta.descripcion }}</q-item-label>
            <q-item-label caption>Pretendido: Bs {{ revision.oferta.precio_pretendido }}<template v-if="revision.oferta.precio_negociado"> · Acordado: Bs {{ revision.oferta.precio_negociado }}</template></q-item-label>
          </q-item-section>
        </q-item>
      </q-list>
    </q-expansion-item>
  </article>
  <q-dialog v-model="dialogo" :persistent="guardando">
    <q-card style="width: min(100%, 460px)">
      <q-form @submit="guardar">
        <q-card-section class="column q-gutter-sm">
          <h3 class="text-h6 q-my-none">Oferta del vendedor</h3>
          <q-input v-model="datos.descripcion" outlined type="textarea" autogrow maxlength="1500" label="Descripción" :rules="[(v) => !!v.trim() || 'Describe el producto.']" />
          <q-input v-model="datos.estado_producto" outlined maxlength="120" label="Estado del producto" />
          <q-input v-model.number="datos.precio_pretendido" outlined type="number" min="0.01" step="0.01" label="Precio pretendido (Bs)" :rules="[(v) => Number(v) > 0 || 'Indica el precio.']" />
          <q-input v-model.number="datos.precio_negociado" outlined type="number" min="0.01" step="0.01" label="Precio acordado (Bs)" :rules="[(valor) => datos.estado !== 'acordada' || Number(valor) > 0 || 'Indica el importe acordado.']" />
          <q-input v-model.number="datos.producto_id" outlined type="number" min="1" label="ID de publicación existente (opcional)" />
          <q-select v-model="datos.estado" outlined emit-value map-options :options="estados" label="Estado de negociación" />
        </q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat no-caps label="Cancelar" :disable="guardando" />
          <q-btn type="submit" unelevated color="primary" no-caps label="Guardar" :loading="guardando" />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { guardarOferta, listarOfertas, type OfertaSolicitud, type SolicitudProductoEspecial } from 'src/services/servicioServiciosEspeciales';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { etiquetaSolicitud, horaSolicitud as fecha, importeSolicitud } from 'src/utils/presentacionSolicitud';
import EstadoSolicitud from './EstadoSolicitud.vue';
const props = defineProps<{ solicitud: SolicitudProductoEspecial }>();
const emit = defineEmits<{ proponer: [chat: number, producto: number] }>();
const q = useQuasar();
const editable = computed(() => !['en_operacion', 'atendida', 'rechazada', 'cerrada', 'operacion_no_concretada'].includes(props.solicitud.estado));
const ofertas = ref<Awaited<ReturnType<typeof listarOfertas>>>([]);
const cargando = ref(true);
const guardando = ref(false);
const dialogo = ref(false);
const error = ref('');
const chat = ref<number | null>(null);
const vacia = (): OfertaSolicitud => ({ descripcion: '', estado_producto: null, precio_pretendido: null, precio_negociado: null, producto_id: null, estado: 'en_negociacion' });
const datos = ref<OfertaSolicitud>(vacia());
const estados = [{ value: 'en_negociacion', label: 'En negociación' }, { value: 'acordada', label: 'Acordada' }, { value: 'descartada', label: 'Descartada' }];
async function cargar() {
  cargando.value = true;
  error.value = '';
  try { ofertas.value = await listarOfertas(props.solicitud.id); }
  catch (causa) { error.value = obtenerMensajeError(causa); }
  finally { cargando.value = false; }
}
onMounted(() => void cargar());
function editar(item: (typeof ofertas.value)[number]) {
  chat.value = item.id;
  datos.value = item.oferta ? { ...item.oferta } : vacia();
  dialogo.value = true;
}
async function guardar() {
  if (!chat.value || guardando.value) return;
  guardando.value = true;
  try {
    await guardarOferta(props.solicitud.id, chat.value, datos.value);
    dialogo.value = false;
    await cargar();
  } catch (causa) { q.notify({ type: 'negative', message: obtenerMensajeError(causa) }); }
  finally { guardando.value = false; }
}
</script>

<style scoped>
.oferta { border: 1px solid var(--borde); border-radius: var(--radio-pequeno); margin-bottom: 10px; padding: 12px; }
.oferta:last-of-type { margin-bottom: 0; }
.oferta__cabecera { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }
.oferta__foto { width: 54px; flex: 0 0 54px; border-radius: 8px; }
.oferta__marcador { display: grid; aspect-ratio: 1; place-items: center; background: var(--superficie-suave); color: var(--verde-principal); }
.oferta__titulo { flex: 1 1 110px; min-width: 0; }
.oferta__titulo h3 { color: var(--azul-marino); margin: 0; font-size: .92rem; line-height: 1.25; }
.oferta__titulo span, .oferta dt, .sin-ofertas { color: var(--texto-secundario); font-size: .8rem; }
.oferta p { margin: 8px 0 0; white-space: pre-wrap; }
.oferta__datos { display: flex; flex-wrap: wrap; gap: 7px 18px; margin: 9px 0 0; }
.oferta dd { margin: 0; font-weight: 600; }
.oferta__acciones { display: flex; flex-wrap: wrap; gap: 2px 4px; margin-top: 5px; }
.oferta__acciones .q-btn { min-height: 40px; padding-inline: 8px; }
</style>
