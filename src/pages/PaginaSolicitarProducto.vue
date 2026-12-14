<template>
  <q-page class="solicitar-producto contenedor-pagina">
    <header class="cabecera-gestion"><h1>¿Qué producto estás buscando?</h1><q-icon name="manage_search" /></header>
    <q-card flat bordered class="superficie-gestion">
      <q-card-section>
        <div v-if="enviada">
          <h2 class="text-h6">¡Solicitud enviada!</h2>
          <p>Te avisaremos cuando el equipo tenga una respuesta.</p>
          <q-btn color="primary" unelevated no-caps label="Ver mi solicitud" :to="{ name: 'ordenes', query: { tab: 'solicitudes', tipo: 'productos', solicitud: enviada } }" />
        </div>
        <q-form v-else class="formulario-solicitud" @submit="enviar">
          <q-input v-model="nombre" outlined label="Producto que necesitas" maxlength="150" lazy-rules :rules="[requerido]" />
          <q-input v-model="ciudad" outlined label="Localidad" maxlength="120" lazy-rules :rules="[requerido]" />
          <q-input v-model="descripcion" outlined type="textarea" autogrow label="Descripción y características" maxlength="3000" lazy-rules :rules="[requerido]" />
          <q-file v-model="imagenes" outlined multiple clearable accept="image/jpeg,image/png,image/webp" :max-files="4" :max-file-size="5242880" label="Fotografías de referencia (opcional)" hint="Hasta cuatro fotos de 5 MB. Evita datos personales; las fotos pueden publicarse en Inicio." @rejected="q.notify({ type: 'negative', message: 'Selecciona hasta cuatro fotos JPG, PNG o WEBP de máximo 5 MB.' })" />
          <div v-if="vistas.length" class="row q-gutter-sm">
            <div v-for="(vista, indice) in vistas" :key="vista" class="foto-referencia">
              <q-img :src="vista" ratio="1" alt="Fotografía de referencia" />
              <q-btn round dense color="dark" icon="close" type="button" :aria-label="`Quitar foto ${indice + 1}`" @click="imagenes = imagenes?.filter((_, i) => i !== indice) ?? null" />
            </div>
          </div>
          <q-input v-model.number="presupuesto" outlined type="number" min="0.01" step="0.01" prefix="Bs" label="Presupuesto aproximado (opcional)" hint="Tu presupuesto es privado y solamente será utilizado por el equipo de Comarapa Market para gestionar y negociar alternativas." />
          <q-btn type="submit" color="primary" no-caps unelevated label="Enviar solicitud" :loading="enviando" />
        </q-form>
      </q-card-section>
    </q-card>
    <q-btn v-if="!enviada" class="q-mt-sm" flat no-caps label="Mis solicitudes" :to="{ name: 'ordenes', query: { tab: 'solicitudes', tipo: 'productos' } }" />
  </q-page>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { crearSolicitudProducto } from 'src/services/servicioServiciosEspeciales';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { useTiendaAutenticacion } from 'src/stores/tiendaAutenticacion';

const q = useQuasar();
const auth = useTiendaAutenticacion();
const nombre = ref('');
const ciudad = ref(auth.usuario?.ubicacion ?? 'Comarapa');
const descripcion = ref('');
const presupuesto = ref<number | null>(null);
const imagenes = ref<File[] | null>(null);
const vistas = ref<string[]>([]);
const enviando = ref(false);
const enviada = ref<number | null>(null);
const requerido = (valor: string) => Boolean(valor?.trim()) || 'Campo obligatorio';
let clave: string | undefined;
watch(imagenes, (archivos, _, limpiar) => {
  const urls = (archivos ?? []).map((archivo) => URL.createObjectURL(archivo));
  vistas.value = urls;
  limpiar(() => urls.forEach((url) => URL.revokeObjectURL(url)));
});

async function enviar() {
  if (enviando.value) return;
  enviando.value = true;
  try {
    clave ??= crypto.randomUUID();
    const solicitud = await crearSolicitudProducto({
      nombre: nombre.value, ciudad: ciudad.value, descripcion: descripcion.value,
      presupuesto: presupuesto.value ? Number(presupuesto.value) : null, clave_creacion: clave,
    }, imagenes.value ?? []);
    enviada.value = solicitud.id;
    imagenes.value = null;
  } catch (error) {
    q.notify({ type: 'negative', message: obtenerMensajeError(error) });
  } finally {
    enviando.value = false;
  }
}
</script>

<style scoped>
.solicitar-producto { width: min(100%, 62rem); padding-bottom: 100px; }
.formulario-solicitud { display: grid; gap: .75rem; }
.formulario-solicitud .q-btn[type='submit'] { min-height: var(--alto-tactil); justify-self: end; }
@media (min-width: 44rem) {
  .formulario-solicitud { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .formulario-solicitud > :nth-child(n+3) { grid-column: 1 / -1; }
}
.solicitar-producto h1, .solicitar-producto h2 { color: var(--azul-marino); }
.solicitar-producto :deep(.q-field__bottom) { position: static; }
.foto-referencia { position: relative; width: 76px; }
.foto-referencia .q-btn { position: absolute; top: 2px; right: 2px; }
</style>
