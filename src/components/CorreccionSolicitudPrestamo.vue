<template>
  <q-btn unelevated no-caps color="primary" label="Corregir datos" @click="abrir" />
  <dialogo-detalle-solicitud v-if="visible" id-titulo="titulo-corregir-prestamo" titulo="Corregir solicitud" :ocupado="guardando" @cerrar="visible = false">
    <q-form id="form-corregir-prestamo" class="correccion-prestamo" @submit="guardar">
      <p>{{ solicitud.respuesta }}</p>
      <template v-for="campo in solicitud.campos_correccion" :key="campo">
        <q-file v-if="campo === 'imagenes'" v-model="fotos" outlined multiple append use-chips clearable accept="image/jpeg,image/png,image/webp" :max-files="6" :max-file-size="5242880" label="Fotografías nuevas (reemplazan las anteriores)" @rejected="error = 'Revisa el formato, peso y cantidad de fotografías.'" />
        <q-file v-else-if="campo === 'documentos'" v-model="documentos" outlined multiple append use-chips clearable accept="application/pdf,image/jpeg,image/png,image/webp" :max-files="3" :max-file-size="6291456" label="Documentos para evaluación" @rejected="error = 'Selecciona hasta tres archivos PDF o imágenes de hasta 6 MB.'" />
        <q-input v-else v-model="valores[campo]" outlined :type="campo === 'descripcion_garantia' ? 'textarea' : 'text'" :label="CAMPOS_CORRECCION[campo] ?? campo" />
      </template>
      <q-input v-model="aclaracion" outlined type="textarea" autogrow label="Aclaración (opcional)" maxlength="3000" />
      <q-banner v-if="error" class="text-negative" role="alert">{{ error }}</q-banner>
    </q-form>
    <template #acciones><q-btn type="submit" form="form-corregir-prestamo" unelevated color="primary" no-caps label="Enviar corrección" :loading="guardando" /></template>
  </dialogo-detalle-solicitud>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import DialogoDetalleSolicitud from './DialogoDetalleSolicitud.vue';
import { CAMPOS_CORRECCION, corregirSolicitudPrestamo, montoParaApi, obtenerErrorPrestamo } from 'src/services/servicioPrestamos';
import type { SolicitudPrestamo } from 'src/services/servicioServiciosEspeciales';
const props = defineProps<{ solicitud: SolicitudPrestamo }>();
const emit = defineEmits<{ actualizada: [] }>();
const visible = ref(false);
const guardando = ref(false);
const valores = ref<Record<string, string>>({});
const fotos = ref<File[] | null>(null);
const documentos = ref<File[] | null>(null);
const aclaracion = ref('');
const error = ref('');
const version = ref<number | undefined>();
function abrir() {
  version.value = props.solicitud.version_revision;
  valores.value = Object.fromEntries(Object.entries(props.solicitud)
    .filter(([campo]) => props.solicitud.campos_correccion?.includes(campo) && campo !== 'documentos' && campo !== 'imagenes')
    .map(([campo, valor]) => [campo, String(valor ?? '')]));
  fotos.value = null;
  documentos.value = null;
  aclaracion.value = '';
  error.value = '';
  visible.value = true;
}
async function guardar() {
  if (guardando.value || !version.value) return;
  guardando.value = true;
  error.value = '';
  try {
    const formulario = new FormData();
    formulario.append('version', String(version.value));
    formulario.append('aclaracion', aclaracion.value);
    Object.entries(valores.value).forEach(([campo, valor]) => formulario.append(campo, campo === 'monto_solicitado' ? montoParaApi(valor) : valor));
    fotos.value?.forEach(foto => formulario.append('imagenes[]', foto));
    documentos.value?.forEach(documento => formulario.append('documentos[]', documento));
    await corregirSolicitudPrestamo(props.solicitud.id, formulario);
    visible.value = false;
    emit('actualizada');
  } catch (e) { error.value = obtenerErrorPrestamo(e); } finally { guardando.value = false; }
}
</script>

<style scoped>
.correccion-prestamo { display: grid; gap: 12px; }
p { white-space: pre-wrap; margin: 0; }
</style>
