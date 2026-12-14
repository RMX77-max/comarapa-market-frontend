<template>
  <q-btn v-if="enlace" :href="enlace" target="_blank" rel="noopener noreferrer"
    flat no-caps :dense="compacto" color="primary" icon="chat" :label="soloIcono ? undefined : etiqueta"
    :aria-label="destinatario ? `${etiqueta}: ${destinatario}` : etiqueta" />
  <q-btn v-else-if="!cargando && alternativa" :to="alternativa" flat no-caps :dense="compacto"
    color="primary" icon="forum" label="Mensajes" />
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { RouteLocationRaw } from 'vue-router';
import { enlaceWhatsapp, obtenerContactoInstitucional, type ContactoInstitucional } from 'src/services/servicioContacto';

const props = withDefaults(defineProps<{
  institucional?: boolean;
  telefono?: string | null | undefined;
  destinatario?: string | undefined;
  mensaje?: string | undefined;
  referencia?: string | undefined;
  etiqueta?: string;
  compacto?: boolean;
  soloIcono?: boolean;
  alternativa?: RouteLocationRaw | undefined;
}>(), { etiqueta: 'Contactar por WhatsApp' });
const contacto = ref<ContactoInstitucional>();
const cargando = ref(false);
watch(() => props.institucional, async (institucional, _, cancelar) => {
  let vigente = true;
  cancelar(() => { vigente = false; });
  cargando.value = institucional;
  if (!institucional) return;
  try {
    const datos = await obtenerContactoInstitucional();
    if (vigente) contacto.value = datos;
  } catch {
    if (vigente) contacto.value = undefined;
  } finally {
    if (vigente) cargando.value = false;
  }
}, { immediate: true });
const enlace = computed(() => {
  const numero = props.institucional ? (contacto.value?.habilitado ? contacto.value.telefono : null) : props.telefono;
  const texto = props.mensaje ?? contacto.value?.mensaje ?? 'Hola.';
  return enlaceWhatsapp(numero, props.referencia ? `${texto} Referencia: ${props.referencia}.` : texto);
});
</script>
