<template>
  <q-btn flat no-caps color="primary" label="Gestionar venta externa" @click="abierto = true" />
  <dialogo-detalle-solicitud v-if="abierto" id-titulo="negociacion-registrada" titulo="Gestionar venta externa" :referencia="titulo"
    tamano="mediano" :ocupado="ocupado" @cerrar="abierto = false">
    <q-form class="q-gutter-y-sm" @submit="buscar">
      <q-input v-model="consulta" outlined label="Nombre, celular o correo del comprador" />
      <q-btn type="submit" flat no-caps color="primary" label="Buscar" :loading="buscando" :disable="consulta.trim().length < 2" />
    </q-form>
    <q-select v-if="usuarios.length" v-model="comprador" outlined emit-value map-options
      option-label="nombre" option-value="id" :options="usuarios" label="Comprador registrado" />
    <q-banner v-if="mensaje" role="status">{{ mensaje }}</q-banner>
    <template #acciones>
      <q-btn color="primary" no-caps label="Continuar al acuerdo" :disable="!comprador" :loading="ocupado" @click="abrir" />
    </template>
  </dialogo-detalle-solicitud>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { listarUsuariosAdministracion, type UsuarioAdministrado } from 'src/services/servicioAdministracion';
import { abrirNegociacion } from 'src/services/servicioOperaciones';
import { obtenerMensajeError } from 'src/services/servicioApi';
import DialogoDetalleSolicitud from './DialogoDetalleSolicitud.vue';

const props = defineProps<{ producto: number; titulo: string }>();
const router = useRouter();
const abierto = ref(false);
const ocupado = ref(false);
const buscando = ref(false);
const comprador = ref<number | null>(null);
const consulta = ref('');
const mensaje = ref('');
const usuarios = ref<UsuarioAdministrado[]>([]);

async function buscar() {
  if (buscando.value || consulta.value.trim().length < 2) return;
  comprador.value = null;
  buscando.value = true;
  mensaje.value = '';
  try {
    const datos = await listarUsuariosAdministracion({ buscar: consulta.value.trim(), estado: 'activo' });
    usuarios.value = datos.usuarios.filter(usuario => usuario.rol === 'usuario');
    if (!usuarios.value.length) mensaje.value = 'No encontramos un comprador registrado.';
  } catch (causa) {
    usuarios.value = [];
    mensaje.value = obtenerMensajeError(causa);
  } finally {
    buscando.value = false;
  }
}
async function abrir() {
  if (!comprador.value || ocupado.value) return;
  ocupado.value = true;
  mensaje.value = '';
  try {
    const id = await abrirNegociacion(props.producto, comprador.value);
    await router.push({ name: 'administracion-mensajes-conversacion', params: { id }, query: { detalle: '1' } });
    abierto.value = false;
  } catch (causa) {
    mensaje.value = obtenerMensajeError(causa);
  } finally {
    ocupado.value = false;
  }
}
</script>
