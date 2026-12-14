<template>
  <q-page class="contenedor-pagina detalle-producto">
    <q-btn
      class="boton-volver"
      rounded
      no-caps
      unelevated
      icon="arrow_back_ios_new"
      label="Volver"
      @click="enrutador.back()"
    />
    <estado-contenido v-if="tienda.cargando" tipo="cargando" />
    <estado-contenido
      v-else-if="!producto"
      tipo="error"
      titulo="Producto no disponible"
      mensaje="La publicación no existe o fue eliminada."
      etiqueta-accion="Volver al inicio"
      @accion="enrutador.push({ name: 'inicio' })"
    />
    <template v-else>
      <article class="detalle-producto__contenido">
        <div class="detalle-producto__imagen">
          <q-carousel
            v-if="imagenesProducto.length"
            v-model="indiceImagen"
            animated
            arrows
            navigation
            swipeable
            infinite
            class="detalle-producto__carrusel"
          >
            <q-carousel-slide
              v-for="(imagen, indice) in imagenesProducto"
              :key="imagen"
              :name="indice"
              :img-src="imagen"
            />
          </q-carousel>
          <imagen-producto-vacia v-else />
        </div>
        <div class="detalle-producto__informacion superficie-gestion">
          <span class="detalle-producto__categoria">{{ producto.categoria.nombre }}</span>
          <h1>{{ producto.titulo }}</h1>
          <div class="detalle-producto__precio">{{ formatearPrecio(producto.precio) }}</div>
          <div
            v-if="producto.estado_producto"
            class="detalle-producto__estado"
            :class="`detalle-producto__estado--${nivelEstadoProducto}`"
          >
            <q-icon name="verified" />
            <div>
              <small>Estado del producto</small
              ><strong>{{ formatearEstadoProducto(producto.estado_producto) }}</strong>
            </div>
          </div>
          <section class="detalle-producto__descripcion">
            <h2>Descripción</h2>
            <p>{{ producto.descripcion }}</p>
          </section>
          <div class="detalle-producto__ubicacion">
            <q-icon name="place" /> {{ producto.ubicacion }}
          </div>

          <q-form v-if="!esPropietario" class="consulta-rapida" @submit="contactar">
            <q-input
              v-model="mensajeConsulta"
              outlined
              dense
              aria-label="Mensaje para consultar por el producto"
            />
            <q-btn
              color="primary"
              icon="send"
              label="Enviar"
              unelevated
              no-caps
              type="submit"
              :loading="contactando"
              :disable="!mensajeConsulta.trim()"
            />
          </q-form>
          <div v-if="!esPropietario" class="acciones-producto">
            <contacto-whatsapp v-if="autenticacion.usuario" institucional
              :mensaje="`Hola, equipo de Comarapa Market. Quisiera consultar por ${producto.titulo}.`" />
            <q-btn outline color="primary" icon="share" label="Compartir" no-caps>
              <q-menu auto-close
                ><q-list class="menu-compartir" separator>
                  <q-item v-if="puedeCompartir" clickable @click="compartirNativo"
                    ><q-item-section avatar><q-icon name="ios_share" /></q-item-section
                    ><q-item-section>Compartir con...</q-item-section></q-item
                  >
                  <q-item clickable @click="compartirWhatsApp"
                    ><q-item-section avatar><q-icon name="chat" /></q-item-section
                    ><q-item-section>WhatsApp</q-item-section></q-item
                  >
                  <q-item clickable @click="compartirFacebook"
                    ><q-item-section avatar><q-icon name="facebook" /></q-item-section
                    ><q-item-section>Facebook</q-item-section></q-item
                  >
                  <q-item clickable @click="copiarEnlace"
                    ><q-item-section avatar><q-icon name="link" /></q-item-section
                    ><q-item-section>Copiar enlace</q-item-section></q-item
                  >
                </q-list></q-menu
              >
            </q-btn>
            <q-btn
              outline
              color="primary"
              :icon="guardado ? 'bookmark' : 'bookmark_border'"
              :label="guardado ? 'Guardado' : 'Guardar'"
              no-caps
              @click="cambiarGuardado"
            />
            <q-btn flat color="negative" icon="flag" label="Reportar" no-caps @click="reportar" />
          </div>
          <q-banner v-else class="aviso-propietario rounded-borders"
            ><q-icon name="storefront" size="24px" /> Esta es tu publicación.</q-banner
          >

          <router-link
            class="perfil-vendedor"
            :to="{ name: 'perfil-vendedor', params: { id: producto.vendedor.id } }"
          >
            <q-avatar size="56px"
              ><img
                v-if="producto.vendedor.url_foto_perfil"
                :src="producto.vendedor.url_foto_perfil"
                alt=""
              /><span v-else>{{ producto.vendedor.nombre.charAt(0).toUpperCase() }}</span></q-avatar
            >
            <div>
              <small>Publicado por</small><strong>{{ producto.vendedor.nombre }}</strong
              ><span>Ver perfil y otras publicaciones</span>
            </div>
            <q-icon name="chevron_right" />
          </router-link>
        </div>
      </article>

      <section v-if="relacionados.length" class="productos-relacionados">
        <h2>También te puede interesar</h2>
        <div class="productos-relacionados__rejilla">
          <tarjeta-producto
            v-for="relacionado in relacionados"
            :key="relacionado.id"
            :producto="relacionado"
            @abrir="abrirRelacionado"
          />
        </div>
      </section>
    </template>
    <dialogo-detalle-solicitud v-if="reportando && producto" id-titulo="reportar-publicacion"
      titulo="Reportar publicación" :referencia="producto.titulo" tamano="mediano"
      :ocupado="enviandoReporte" @cerrar="reportando = false">
      <q-form id="form-reportar-publicacion" @submit="enviarReporte">
        <q-input v-model="descripcionReporte" outlined type="textarea" autogrow maxlength="3000" label="Describe el problema" />
        <q-banner v-if="errorReporte" class="text-negative" role="alert">{{ errorReporte }}</q-banner>
      </q-form>
      <template #acciones><q-btn color="negative" unelevated no-caps type="submit" form="form-reportar-publicacion"
        label="Enviar reporte" :disable="!descripcionReporte.trim()" :loading="enviandoReporte" /></template>
    </dialogo-detalle-solicitud>
  </q-page>
</template>

<script setup lang="ts">
import ContactoWhatsapp from 'components/ContactoWhatsapp.vue';
import DialogoDetalleSolicitud from 'components/DialogoDetalleSolicitud.vue';
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import EstadoContenido from 'components/EstadoContenido.vue';
import ImagenProductoVacia from 'components/ImagenProductoVacia.vue';
import TarjetaProducto from 'components/TarjetaProducto.vue';
import type { Producto } from 'src/models/Producto';
import { formatearPrecio } from 'src/utils/formatearPrecio';
import { formatearEstadoProducto } from 'src/utils/estadoProducto';
import { useTiendaProductos } from 'src/stores/tiendaProductos';
import { useTiendaAutenticacion } from 'src/stores/tiendaAutenticacion';
import { crearConversacion } from 'src/services/servicioMensajes';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { crearReporte } from 'src/services/servicioOperaciones';
import { listarProductos } from 'src/services/servicioProductos';
import { alternarGuardado, estaGuardado } from 'src/services/servicioGuardados';

const ruta = useRoute(),
  enrutador = useRouter(),
  tienda = useTiendaProductos(),
  autenticacion = useTiendaAutenticacion(),
  q = useQuasar();
const producto = computed(() => tienda.productoActual);
const imagenesProducto = computed(() => [
  ...new Set(
    producto.value?.imagenes?.length
      ? producto.value.imagenes
      : producto.value?.url_imagen
        ? [producto.value.url_imagen]
        : [],
  ),
]);
const esPropietario = computed(() =>
  Boolean(autenticacion.usuario && producto.value?.vendedor.id === autenticacion.usuario.id),
);
const indiceImagen = ref(0),
  contactando = ref(false),
  mensajeConsulta = ref('Hola, me interesa. ¿Sigue disponible?'),
  guardado = ref(false),
  relacionados = ref<Producto[]>([]);
const puedeCompartir = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
const nivelEstadoProducto = computed(() => {
  const estado = producto.value?.estado_producto ?? 0;
  if (estado <= 3) return 'bajo';
  if (estado <= 6) return 'medio';
  return 'alto';
});

async function contactar(): Promise<void> {
  if (!producto.value || !mensajeConsulta.value.trim()) return;
  if (!autenticacion.estaAutenticado) {
    await solicitarInicioSesion();
    return;
  }
  contactando.value = true;
  try {
    const conversacion = await crearConversacion(producto.value.id, mensajeConsulta.value.trim());
    await enrutador.push({ name: 'conversacion', params: { id: conversacion.id } });
  } catch (error) {
    q.notify({ type: 'negative', message: obtenerMensajeError(error) });
  } finally {
    contactando.value = false;
  }
}
const reportando = ref(false);
const enviandoReporte = ref(false);
const descripcionReporte = ref('');
const errorReporte = ref('');
async function reportar(): Promise<void> {
  if (!producto.value) return;
  if (!autenticacion.estaAutenticado) {
    await solicitarInicioSesion();
    return;
  }
  descripcionReporte.value = '';
  errorReporte.value = '';
  reportando.value = true;
}
async function enviarReporte(): Promise<void> {
  const descripcion = descripcionReporte.value.trim();
  if (!producto.value || !descripcion || enviandoReporte.value) return;
  enviandoReporte.value = true;
  errorReporte.value = '';
  try {
    await crearReporte({
      producto_id: producto.value.id,
      usuario_reportado_id: producto.value.vendedor.id,
      categoria: 'publicacion_inadecuada',
      descripcion,
    });
    reportando.value = false;
    q.notify({ type: 'positive', message: 'Reporte enviado.' });
  } catch (error) {
    errorReporte.value = obtenerMensajeError(error);
  } finally {
    enviandoReporte.value = false;
  }
}
function datosCompartir() {
  return {
    title: producto.value?.titulo ?? 'Comarapa Market',
    text: producto.value ? `${producto.value.titulo} en Comarapa Market` : 'Comarapa Market',
    url: window.location.href,
  };
}
async function compartirNativo(): Promise<void> {
  try {
    await navigator.share(datosCompartir());
  } catch {
    /* El usuario puede cerrar el menú. */
  }
}
function compartirWhatsApp(): void {
  const datos = datosCompartir();
  window.open(
    `https://wa.me/?text=${encodeURIComponent(`${datos.text} ${datos.url}`)}`,
    '_blank',
    'noopener,noreferrer',
  );
}
function compartirFacebook(): void {
  window.open(
    `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`,
    '_blank',
    'noopener,noreferrer',
  );
}
async function copiarEnlace(): Promise<void> {
  await navigator.clipboard.writeText(window.location.href);
  q.notify({ type: 'positive', message: 'Enlace copiado.' });
}
function cambiarGuardado(): void {
  if (!producto.value) return;
  if (!autenticacion.usuario) {
    void solicitarInicioSesion();
    return;
  }
  guardado.value = alternarGuardado(autenticacion.usuario.id, producto.value.id);
  q.notify({
    message: guardado.value ? 'Publicación guardada.' : 'Publicación eliminada de Guardados.',
  });
}
async function solicitarInicioSesion(): Promise<void> {
  q.notify({ message: 'Inicia sesión para comprar, guardar o reportar publicaciones.' });
  await enrutador.push({
    name: 'iniciar-sesion',
    query: { redireccion: ruta.fullPath },
  });
}
function abrirRelacionado(relacionado: Producto): void {
  void enrutador.push({ name: 'detalle-producto', params: { id: relacionado.id } });
}
async function cargarDetalle(idProducto: number): Promise<void> {
  indiceImagen.value = 0;
  relacionados.value = [];
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  await tienda.cargarProducto(idProducto);
  if (!producto.value) return;
  guardado.value = autenticacion.usuario
    ? estaGuardado(autenticacion.usuario.id, producto.value.id)
    : false;
  try {
    const datos = await listarProductos({ categoria: producto.value.categoria.id });
    relacionados.value = datos.productos
      .filter((item) => item.id !== producto.value?.id)
      .slice(0, 2);
  } catch {
    relacionados.value = [];
  }
}
watch(
  () => ({ id: Number(ruta.params.id), nombre: ruta.name }),
  ({ id, nombre }) => {
    if (nombre !== 'detalle-producto' || !Number.isInteger(id) || id <= 0) return;
    void cargarDetalle(id);
  },
  { immediate: true },
);
</script>

<style scoped lang="scss">
.detalle-producto {
  width: min(100%, 86rem);
  &__contenido {
    display: grid;
    gap: 24px;
    margin-top: 14px;
  }
  &__imagen {
    min-height: 220px;
    overflow: hidden;
    border-radius: var(--radio-medio);
    background: var(--panel-neutro);
  }
  &__imagen :deep(.q-img) {
    height: 100%;
    min-height: 220px;
  }
  &__carrusel {
    height: clamp(220px, 45vw, 540px);
    background: var(--panel-neutro);
  }
  &__informacion {
    min-width: 0;
    padding: var(--espacio-panel);
    overflow-wrap: anywhere;
  }
  &__informacion h1 {
    margin: 8px 0;
    font-size: var(--tam-titulo-pagina);
    font-weight: 600;
    line-height: 1.2;
  }
  &__descripcion {
    margin-top: 20px;
  }
  &__descripcion h2 {
    margin: 0 0 6px;
    color: var(--texto-principal);
    font-size: var(--tam-titulo-tarjeta);
    font-weight: 600;
    line-height: var(--interlinea-titulo);
    letter-spacing: 0.02em;
  }
  &__descripcion p {
    margin: 0;
    color: var(--texto-principal);
    font-size: var(--tam-texto);
    line-height: 1.65;
    opacity: 1;
  }
  &__categoria,
  &__precio {
    color: var(--verde-principal);
    font-weight: 700;
  }
  &__categoria {
    font-size: 0.82rem;
  }
  &__precio {
    font-size: var(--tam-financiero);
  }
  &__estado {
    display: flex;
    gap: 10px;
    align-items: center;
    width: fit-content;
    margin-top: 12px;
    padding: 9px 12px;
    border-radius: 12px;
    background: var(--panel-verde);
    color: var(--verde-principal);
  }
  &__estado .q-icon {
    font-size: 1.35rem;
  }
  &__estado small,
  &__estado strong {
    display: block;
  }
  &__estado small {
    color: var(--texto-secundario);
    font-size: 0.72rem;
  }
  &__ubicacion {
    margin: 16px 0;
    color: var(--texto-secundario);
  }
}
:global(body.body--dark .detalle-producto) {
  --detalle-fondo: #0d1b15;
  --detalle-panel: #10251c;
  --detalle-tarjeta: #153328;
  --detalle-borde: #315b46;
  --detalle-texto: #f5f7f5;
  --detalle-texto-secundario: #b8c9bf;
  --detalle-destacado: #a3e98c;
  --detalle-reportar: #ff7070;

  color: var(--detalle-texto);
  background: var(--detalle-fondo);
}
:global(body.body--dark .detalle-producto__informacion) {
  padding: clamp(18px, 3vw, 28px);
  border: 1px solid var(--detalle-borde);
  border-radius: 22px;
  background: var(--detalle-panel);
}
:global(body.body--dark .detalle-producto__informacion h1) {
  color: var(--detalle-texto);
  font-weight: 700;
}
:global(body.body--dark .detalle-producto__categoria) {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--detalle-destacado);
}
:global(body.body--dark .detalle-producto__categoria::before) {
  width: 3px;
  height: 17px;
  border-radius: 99px;
  background: var(--detalle-destacado);
  content: '';
}
:global(body.body--dark .detalle-producto__precio) {
  color: var(--detalle-destacado);
}
:global(body.body--dark .detalle-producto__estado) {
  --color-estado: var(--detalle-destacado);

  border: 1px solid color-mix(in srgb, var(--color-estado) 72%, var(--detalle-borde));
  background: var(--detalle-tarjeta);
  color: var(--color-estado);
  box-shadow: 0 6px 18px rgb(0 0 0 / 18%);
}
:global(body.body--dark .detalle-producto__estado--bajo) {
  --color-estado: #ff8c8c;
}
:global(body.body--dark .detalle-producto__estado--medio) {
  --color-estado: #ffd479;
}
:global(body.body--dark .detalle-producto__estado--alto) {
  --color-estado: #a3e98c;
}
:global(body.body--dark .detalle-producto__estado .q-icon) {
  align-self: stretch;
  padding-right: 10px;
  border-right: 1px solid color-mix(in srgb, var(--color-estado) 45%, transparent);
}
:global(body.body--dark .detalle-producto__estado small) {
  color: var(--detalle-texto-secundario);
}
:global(body.body--dark .detalle-producto__estado strong) {
  color: var(--color-estado);
}
:global(body.body--dark .detalle-producto__descripcion h2) {
  color: var(--detalle-texto) !important;
}
:global(body.body--dark .detalle-producto__descripcion p) {
  color: var(--detalle-texto-secundario) !important;
  opacity: 1 !important;
}
:global(body.body--dark .detalle-producto__ubicacion) {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--detalle-texto-secundario);
}
:global(body.body--dark .detalle-producto__ubicacion .q-icon) {
  color: var(--detalle-destacado);
}
:global(body.body--dark .consulta-rapida .q-field__control) {
  color: var(--detalle-borde);
  background: var(--detalle-tarjeta);
}
:global(body.body--dark .consulta-rapida .q-field__native),
:global(body.body--dark .consulta-rapida .q-field__input) {
  color: var(--detalle-texto) !important;
}
:global(body.body--dark .consulta-rapida .q-field--focused .q-field__control) {
  color: var(--detalle-destacado);
}
:global(body.body--dark .consulta-rapida .q-btn) {
  color: var(--detalle-panel) !important;
  background: var(--detalle-destacado) !important;
  font-weight: 800;
}
:global(body.body--dark .acciones-producto .q-btn.text-primary) {
  color: var(--detalle-destacado) !important;
  background: transparent;
}
:global(body.body--dark .acciones-producto .q-btn.text-primary::before) {
  border-color: var(--detalle-borde);
}
:global(body.body--dark .acciones-producto .q-btn.text-negative) {
  color: var(--detalle-reportar) !important;
}
:global(body.body--dark .perfil-vendedor) {
  border-color: var(--detalle-borde);
  background: var(--detalle-tarjeta);
  color: var(--detalle-texto);
}
:global(body.body--dark .perfil-vendedor small),
:global(body.body--dark .perfil-vendedor span) {
  color: var(--detalle-texto-secundario);
}
:global(body.body--dark .perfil-vendedor .q-icon) {
  color: var(--detalle-destacado);
}
:global(body.body--dark .aviso-propietario) {
  border: 1px solid var(--detalle-borde);
  background: var(--detalle-tarjeta);
  color: var(--detalle-texto);
}
.boton-volver {
  height: 42px;
  padding: 0 16px;
  background: var(--fondo);
  color: var(--azul-marino);
  box-shadow: 0 6px 18px rgb(19 43 91 / 12%);
}
.consulta-rapida {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  margin-top: 22px;
}
.acciones-producto {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}
.acciones-producto > .q-btn {
  flex: 1 1 auto;
}
.menu-compartir {
  min-width: 210px;
}
.perfil-vendedor {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  margin-top: 22px;
  padding: 16px;
  border: 1px solid var(--borde);
  border-radius: var(--radio-medio);
  background: var(--fondo);
  color: var(--texto-principal);
  text-decoration: none;
}
.perfil-vendedor .q-avatar {
  background: var(--azul-suave);
  color: var(--azul-marino);
  font-family: var(--fuente-titulos);
  font-size: 1.3rem;
}
.perfil-vendedor small,
.perfil-vendedor strong,
.perfil-vendedor span {
  display: block;
}
.perfil-vendedor small,
.perfil-vendedor span {
  color: var(--texto-secundario);
  font-size: 0.78rem;
}
.aviso-propietario {
  background: var(--azul-suave);
  color: var(--azul-marino);
  font-weight: 600;
  text-align: center;
}
.productos-relacionados {
  margin-top: 34px;
}
.productos-relacionados > h2 {
  margin: 0 0 14px;
  color: var(--azul-marino);
  font-size: var(--tam-titulo-seccion);
  line-height: var(--interlinea-titulo);
}
.productos-relacionados__rejilla {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
@media (min-width: 960px) {
  .detalle-producto__contenido {
    grid-template-columns: minmax(0, 1.35fr) minmax(320px, 0.65fr);
    align-items: start;
  }
  .productos-relacionados__rejilla {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
@media (max-width: 430px) {
  .consulta-rapida {
    grid-template-columns: 1fr;
  }
  .consulta-rapida .q-btn {
    width: 100%;
  }
}
</style>
