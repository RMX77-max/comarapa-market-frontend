<template>
  <q-expansion-item icon="chat" label="Contacto institucional por WhatsApp" @show="cargar">
    <q-form v-if="contacto" class="q-pa-md q-gutter-y-sm" @submit="guardar">
      <q-input v-model="contacto.nombre" outlined label="Nombre comercial" maxlength="100" />
      <q-input v-model="contacto.telefono" outlined type="tel" label="Número institucional" maxlength="40" />
      <q-input v-model="contacto.mensaje" outlined type="textarea" label="Mensaje general" maxlength="400" />
      <q-toggle v-model="contacto.habilitado" label="Canal habilitado" />
      <q-btn type="submit" color="primary" no-caps label="Guardar contacto" :loading="guardando" />
    </q-form>
    <q-banner v-if="error" class="text-negative" role="alert">{{ error }}</q-banner>
  </q-expansion-item>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useQuasar } from 'quasar';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { guardarContactoInstitucional, obtenerContactoInstitucional, type ContactoInstitucional } from 'src/services/servicioContacto';

const contacto = ref<ContactoInstitucional>();
const error = ref('');
const guardando = ref(false);
const q = useQuasar();
async function cargar() {
  if (contacto.value) return;
  error.value = '';
  try { contacto.value = await obtenerContactoInstitucional(); }
  catch (causa) { error.value = obtenerMensajeError(causa); }
}
async function guardar() {
  if (!contacto.value || guardando.value) return;
  guardando.value = true;
  error.value = '';
  try {
    contacto.value = await guardarContactoInstitucional(contacto.value);
    q.notify({ type: 'positive', message: 'Contacto actualizado.' });
  } catch (causa) {
    error.value = obtenerMensajeError(causa);
  } finally {
    guardando.value = false;
  }
}
</script>
