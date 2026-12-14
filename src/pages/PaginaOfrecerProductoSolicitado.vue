<template>
  <q-page class="contenedor-pagina q-pa-md">
    <estado-contenido v-if="cargando" tipo="cargando" mensaje="Abriendo conversación…" />
    <q-banner v-if="error" class="bg-red-1 text-negative" role="alert">
      {{ error }}
      <template #action>
        <q-btn flat no-caps label="Reintentar" @click="abrir" />
        <q-btn flat no-caps label="Volver al inicio" :to="{ name: 'inicio' }" />
      </template>
    </q-banner>
  </q-page>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import EstadoContenido from 'components/EstadoContenido.vue';
import { abrirOferta } from 'src/services/servicioServiciosEspeciales';
import { obtenerMensajeError } from 'src/services/servicioApi';
const ruta = useRoute();
const router = useRouter();
const cargando = ref(false);
const error = ref('');
let intento = 0;
async function abrir() {
  const actual = ++intento;
  const destino = ruta.fullPath;
  cargando.value = true;
  error.value = '';
  try {
    const chat = await abrirOferta(Number(ruta.params.id));
    if (actual === intento && ruta.fullPath === destino) await router.replace({ name: 'conversacion', params: { id: chat.id } });
  } catch (causa) {
    if (actual === intento) error.value = obtenerMensajeError(causa);
  } finally {
    if (actual === intento) cargando.value = false;
  }
}
watch(() => ruta.params.id, (id) => { if (id && ruta.name === 'ofrecer-producto-solicitado') void abrir(); }, { immediate: true });
</script>
