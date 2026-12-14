<template>
  <q-page class="contenedor-pagina">
    <div class="publicacion-nueva">
      <header class="cabecera-gestion"><h1 class="titulo-pagina">{{ esRepublicacion ? 'Solicitar republicación' : 'Nueva publicación' }}</h1><q-icon name="add_a_photo" /></header>
      <q-linear-progress v-if="cargandoOrigen" indeterminate aria-label="Cargando publicación vendida" />
      <formulario-producto
        v-else-if="!esRepublicacion || origen"
        :key="origen?.id ?? 0"
        :categorias="categorias"
        :producto="origen"
        :etiqueta-boton="esRepublicacion ? 'Enviar a revisión' : 'Publicar'"
        :guardando="guardando"
        @guardar="crearPublicacion"
      />
      <q-banner v-if="error" class="bg-red-1 text-negative q-mt-md" role="alert">{{
        error
      }}</q-banner>
      <q-btn v-if="esRepublicacion && !cargandoOrigen && !origen" flat no-caps
        label="Volver a Mis publicaciones" :to="{ name: 'mis-publicaciones' }" />
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import FormularioProducto from 'components/FormularioProducto.vue';
import type { DatosFormularioProducto } from 'src/models/FormularioProducto';
import type { Producto } from 'src/models/Producto';
import { crearProducto, prepararRepublicacion } from 'src/services/servicioProductos';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { useTiendaProductos } from 'src/stores/tiendaProductos';
import { useQuasar } from 'quasar';

const enrutador = useRouter();
const ruta = useRoute();
const tienda = useTiendaProductos();
const categorias = computed(() => tienda.categorias);
const guardando = ref(false);
const error = ref('');
const origen = ref<Producto | null>(null);
const esRepublicacion = computed(() => ruta.query.republicar !== undefined);
const cargandoOrigen = ref(false);
const q = useQuasar();

watch(() => ruta.query.republicar, async (valor, _, limpiar) => {
  origen.value = null;
  error.value = '';
  cargandoOrigen.value = false;
  if (valor === undefined) return;
  const id = typeof valor === 'string' ? Number(valor) : 0;
  if (!Number.isSafeInteger(id) || id < 1) {
    error.value = 'La publicación de origen no es válida.';
    return;
  }
  let vigente = true;
  limpiar(() => { vigente = false; });
  cargandoOrigen.value = true;
  try {
    const producto = await prepararRepublicacion(id);
    if (vigente) origen.value = producto;
  } catch (causa) {
    if (vigente) error.value = obtenerMensajeError(causa);
  } finally {
    if (vigente) cargandoOrigen.value = false;
  }
}, { immediate: true });

async function crearPublicacion(datos: DatosFormularioProducto): Promise<void> {
  if (guardando.value || (esRepublicacion.value && !origen.value)) return;
  const origenId = origen.value?.id;
  guardando.value = true;
  error.value = '';
  try {
    await crearProducto(datos, origenId);
    q.notify({
      type: 'positive',
      message: origenId ? 'Republicación enviada. La revisaremos antes de mostrarla en el marketplace.'
        : 'Publicación enviada. La revisaremos antes de mostrarla en el marketplace.',
    });
    await enrutador.replace({ name: 'mis-publicaciones' });
  } catch (causa) {
    error.value = obtenerMensajeError(causa);
  } finally {
    guardando.value = false;
  }
}
onMounted(() => void tienda.cargarCategorias());
</script>

<style scoped>
.publicacion-nueva { width: min(100%, 1140px); margin-inline: auto; }
</style>
