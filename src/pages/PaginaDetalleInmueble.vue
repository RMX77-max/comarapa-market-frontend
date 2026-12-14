<template>
  <q-page class="detalle-inmueble">
    <q-btn flat no-caps icon="arrow_back" label="Volver" :to="{ name: 'inmuebles' }" />

    <estado-contenido v-if="cargando" tipo="cargando" mensaje="Cargando inmueble…" />
    <estado-contenido
      v-else-if="error"
      tipo="error"
      icono="home_work"
      titulo="No pudimos mostrar este inmueble"
      :mensaje="error"
    />
    <div v-else-if="inmueble" class="ficha-inmueble">
      <section class="galeria">
        <q-img class="galeria__principal" :src="imagenSeleccionada" ratio="1.55" />
        <div v-if="inmueble.imagenes.length > 1" class="galeria__miniaturas">
          <button
            v-for="imagen in inmueble.imagenes"
            :key="imagen"
            type="button"
            :class="{ activa: imagenSeleccionada === imagen }"
            @click="imagenSeleccionada = imagen"
          >
            <img :src="imagen" alt="Fotografía del inmueble" />
          </button>
        </div>
      </section>

      <section class="informacion superficie-gestion">
        <span class="tipo">{{ etiquetaTipo(inmueble.tipo_inmueble) }} · {{ etiquetaOperacion(inmueble.tipo_operacion) }}</span>
        <h1>{{ inmueble.titulo }}</h1>
        <strong class="precio">Bs {{ formatearNumero(inmueble.precio) }}</strong>
        <p class="ubicacion"><q-icon name="place" /> {{ inmueble.ciudad }}{{ inmueble.zona ? ` · ${inmueble.zona}` : '' }}</p>

        <div class="descripcion">
          <h2>Descripción</h2>
          <p>{{ inmueble.descripcion }}</p>
        </div>

        <q-form v-if="!esPropietario" class="consulta-inmueble" @submit="consultar(mensaje)">
          <q-input v-model="mensaje" outlined dense label="Mensaje" maxlength="2000" />
          <q-btn color="primary" icon="send" label="Consultar" no-caps unelevated type="submit" :loading="enviando" :disable="!mensaje.trim()" />
          <q-btn flat color="primary" icon="event" label="Solicitar visita" no-caps type="button" :disable="enviando" @click="consultar('Hola, quisiera coordinar una visita a este inmueble.')" />
        </q-form>
        <q-banner v-else class="gestion"><q-icon name="storefront" /> Este inmueble fue publicado por ti.</q-banner>

        <q-banner class="gestion">
          <q-icon name="verified_user" size="24px" />
          <div><strong>Publicación revisada</strong><span>La información y cualquier futura consulta serán gestionadas por Comarapa Market.</span></div>
        </q-banner>
      </section>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import EstadoContenido from 'src/components/EstadoContenido.vue';
import { obtenerInmueble, type Inmueble } from 'src/services/servicioServiciosEspeciales';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { crearConversacionInmueble } from 'src/services/servicioMensajes';
import { useTiendaAutenticacion } from 'src/stores/tiendaAutenticacion';

const ruta = useRoute();
const router = useRouter();
const q = useQuasar();
const autenticacion = useTiendaAutenticacion();
const inmueble = ref<Inmueble | null>(null);
const imagenSeleccionada = ref('');
const cargando = ref(true);
const error = ref('');
const mensaje = ref('Hola, me interesa este inmueble. ¿Sigue disponible?');
const enviando = ref(false);
const esPropietario = computed(() => Boolean(autenticacion.usuario && inmueble.value?.usuario?.id === autenticacion.usuario.id));

async function consultar(texto: string): Promise<void> {
  if (!inmueble.value || !texto.trim() || enviando.value) return;
  if (!autenticacion.estaAutenticado) {
    await router.push({ name: 'iniciar-sesion', query: { redireccion: ruta.fullPath } });
    return;
  }
  enviando.value = true;
  try {
    const conversacion = await crearConversacionInmueble(inmueble.value.id, texto.trim());
    await router.push({ name: 'conversacion', params: { id: conversacion.id } });
  } catch (e) {
    q.notify({ type: 'negative', message: obtenerMensajeError(e) });
  } finally { enviando.value = false; }
}

const tipos: Record<string, string> = { casa: 'Casa', terreno: 'Terreno', departamento: 'Departamento', local: 'Local comercial', quinta: 'Quinta', otro: 'Otro' };
const operaciones: Record<string, string> = { venta: 'En venta', alquiler: 'En alquiler', anticretico: 'Anticrético' };
const etiquetaTipo = (valor: string) => tipos[valor] ?? valor;
const etiquetaOperacion = (valor: string) => operaciones[valor] ?? valor;
const formatearNumero = (valor: number) => new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 }).format(valor);

onMounted(async () => {
  try {
    inmueble.value = await obtenerInmueble(String(ruta.params.id));
    imagenSeleccionada.value = inmueble.value.imagenes[0] ?? '';
  } catch (e) {
    error.value = obtenerMensajeError(e);
  } finally {
    cargando.value = false;
  }
});
</script>

<style scoped lang="scss">
.detalle-inmueble { width:min(100%, 86rem); margin:auto; padding:var(--espacio-pagina) var(--espacio-pagina) 7rem; }
.ficha-inmueble { display:grid; gap:var(--espacio-panel); align-items:start; margin-block-start:.75rem; }
.ficha-inmueble > * { min-width:0; }
.galeria__principal { overflow:hidden; border-radius:var(--radio-medio); background:var(--panel-verde); }
.galeria__miniaturas { display:flex; gap:9px; padding:12px 0; overflow-x:auto; }
.galeria__miniaturas button { flex:0 0 84px; padding:0; overflow:hidden; border:2px solid transparent; border-radius:12px; background:none; cursor:pointer; }
.galeria__miniaturas button.activa { border-color:var(--verde-principal); }
.galeria__miniaturas img { display:block; width:100%; aspect-ratio:1; object-fit:cover; }
.informacion { padding:var(--espacio-panel); overflow-wrap:anywhere; }
.tipo { color:var(--verde-principal); font-weight:800; }
h1 { margin:7px 0; color:var(--texto-principal); font-size:var(--tam-titulo-pagina); line-height:var(--interlinea-titulo); }
.precio { color:var(--verde-principal); font-size:var(--tam-financiero); }
.ubicacion { color:var(--texto-secundario); font-size:1rem; }
.descripcion { margin-top:28px; }
.descripcion h2 { margin-bottom:8px; font-size:var(--tam-titulo-seccion); line-height:var(--interlinea-titulo); }
.descripcion p { color:var(--texto-principal); font-size:var(--tam-texto); line-height:1.65; white-space:pre-line; }
.gestion { display:flex; margin-top:24px; border:1px solid var(--borde); border-radius:16px; background:var(--superficie-suave); color:var(--texto-principal); }
.gestion div { display:grid; gap:3px; }
.gestion span { color:var(--texto-secundario); }
.consulta-inmueble { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:10px; margin-top:24px; }
@media (max-width:520px) { .consulta-inmueble { grid-template-columns:1fr; } }
@media (min-width: 52rem) { .ficha-inmueble { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); } }
</style>
