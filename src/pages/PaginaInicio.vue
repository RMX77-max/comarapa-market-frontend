<template>
  <q-page class="pagina-inicio">
    <carrusel-inicio :anuncios="anunciosCarrusel" />

    <div class="contenido-inicio">
      <section aria-labelledby="titulo-categorias">
        <div class="cabecera-categorias">
          <h2 id="titulo-categorias">Categorías</h2>
          <button type="button" class="cabecera-categorias__ver" @click="verTodas">
            Ver todas
            <q-icon name="arrow_forward" />
          </button>
        </div>
        <div class="categorias-inicio">
          <button
            v-for="categoria in categorias"
            :key="categoria.id"
            type="button"
            class="categoria-item"
            :class="`tono-categoria--${categoria.slug}`"
            @click="abrirCategoria(categoria.id)"
          >
            <span class="categoria-item__icono">
              <q-icon :name="iconoCategoria(categoria.slug)" />
            </span>
            <span class="categoria-item__nombre">{{ categoria.nombre }}</span>
          </button>
        </div>
      </section>

      <section class="servicios-inicio" aria-label="Servicios especiales">
        <button
          type="button"
          class="servicio-card servicio-card--inmobiliaria"
          @click="irA('inmuebles')"
        >
          <span class="servicio-card__icono"><q-icon name="holiday_village" /></span>
          <span class="servicio-card__texto">
            <strong>Inmobiliaria</strong>
            <small>Casas, terrenos y alquileres en Comarapa.</small>
          </span>
          <q-icon name="chevron_right" class="servicio-card__flecha" />
        </button>

        <button
          v-if="prestamosHabilitados"
          type="button"
          class="servicio-card servicio-card--prestamos"
          @click="irA('solicitar-prestamo')"
        >
          <span class="servicio-card__icono"><q-icon name="savings" /></span>
          <span class="servicio-card__texto">
            <strong>Préstamos</strong>
            <small>Opciones de financiamiento cerca de ti.</small>
          </span>
          <q-icon name="chevron_right" class="servicio-card__flecha" />
        </button>

        <button
          type="button"
          class="servicio-card servicio-card--solicitar"
          @click="irA('solicitar-producto')"
        >
          <span class="servicio-card__icono"><q-icon name="travel_explore" /></span>
          <span class="servicio-card__texto">
            <strong>
              <span class="servicio-card__titulo-escritorio">¿Buscas algo?</span>
              <span class="servicio-card__titulo-movil">Solicitar producto</span>
            </strong>
            <small>Cuéntanos y te ayudamos a encontrarlo.</small>
          </span>
          <q-icon name="chevron_right" class="servicio-card__flecha" />
        </button>
      </section>

      <section aria-labelledby="titulo-recientes">
        <div class="encabezado-recientes">
          <h2 id="titulo-recientes">Publicaciones recientes</h2>
          <q-btn flat no-caps dense class="enlace-ver-todas" @click="verTodas">
            <span class="enlace-ver-todas__largo">Ver todas las publicaciones</span>
            <span class="enlace-ver-todas__corto">Ver todas</span>
            <q-icon name="arrow_forward" class="enlace-ver-todas__icono" />
          </q-btn>
        </div>

        <div class="filtros-inicio" role="tablist" aria-label="Filtrar publicaciones">
          <button
            v-for="opcion in filtros"
            :key="opcion.valor"
            type="button"
            role="tab"
            class="filtro-chip"
            :class="{ 'filtro-chip--activo': filtro === opcion.valor }"
            :aria-selected="filtro === opcion.valor"
            @click="cambiarFiltro(opcion.valor)"
          >
            {{ opcion.etiqueta }}
          </button>
        </div>

        <estado-contenido v-if="cargando" tipo="cargando" />
        <estado-contenido
          v-else-if="error"
          tipo="error"
          titulo="No pudimos cargar las publicaciones"
          :mensaje="error"
          etiqueta-accion="Reintentar"
          @accion="cargarFeed"
        />
        <estado-contenido
          v-else-if="publicacionesFeed.length === 0"
          titulo="Todavía no hay publicaciones"
          mensaje="Vuelve pronto para descubrir novedades en Comarapa."
          icono="storefront"
        />
        <div v-else class="rejilla-publicaciones">
          <tarjeta-publicacion
            v-for="publicacion in publicacionesRecientes"
            :key="clavePublicacion(publicacion)"
            :publicacion="publicacion"
            @abrir="abrirPublicacion"
          />
        </div>
      </section>

      <section
        v-if="filasAgrupaciones.length"
        class="seccion-agrupaciones"
        aria-labelledby="titulo-agrupaciones"
      >
        <div class="encabezado-recientes">
          <h2 id="titulo-agrupaciones">Explora por categoría</h2>
          <q-btn flat no-caps dense class="enlace-ver-todas" @click="verTodas">
            <span class="enlace-ver-todas__largo">Ver todo el catálogo</span>
            <span class="enlace-ver-todas__corto">Ver todas</span>
            <q-icon name="arrow_forward" class="enlace-ver-todas__icono" />
          </q-btn>
        </div>

        <template v-for="(fila, indiceFila) in primerasFilasAgrupaciones" :key="`fila-inicial-${indiceFila}`">
          <div class="rejilla-agrupaciones">
            <agrupacion-comercial
              v-for="grupo in fila"
              :key="grupo.clave"
              :grupo="grupo"
              :icono="iconoCategoria(grupo.categoria.slug)"
              @ver-mas="abrirCategoria(grupo.categoria.id)"
              @abrir="abrirPublicacion"
            />
          </div>
        </template>

        <banner-publicitario
          v-if="anuncioEntreCategorias"
          :anuncio="anuncioEntreCategorias"
          class="anuncio-inicio"
        />

        <div
          v-for="(fila, indiceFila) in filasAgrupacionesRestantes"
          :key="`fila-restante-${indiceFila}`"
          class="rejilla-agrupaciones"
        >
          <agrupacion-comercial
            v-for="grupo in fila"
            :key="grupo.clave"
            :grupo="grupo"
            :icono="iconoCategoria(grupo.categoria.slug)"
            @ver-mas="abrirCategoria(grupo.categoria.id)"
            @abrir="abrirPublicacion"
          />
        </div>
      </section>

      <section v-if="filasCatalogo.length" class="seccion-catalogo" aria-labelledby="titulo-catalogo">
        <div class="encabezado-recientes">
          <h2 id="titulo-catalogo">Todos los productos</h2>
          <q-btn flat no-caps dense class="enlace-ver-todas" @click="verTodas">
            <span class="enlace-ver-todas__largo">Ver todo el catálogo</span>
            <span class="enlace-ver-todas__corto">Ver todas</span>
            <q-icon name="arrow_forward" class="enlace-ver-todas__icono" />
          </q-btn>
        </div>

        <template v-for="(fila, indiceFila) in filasCatalogo" :key="`fila-catalogo-${indiceFila}`">
          <div class="rejilla-publicaciones">
            <tarjeta-publicacion
              v-for="publicacion in fila"
              :key="clavePublicacion(publicacion)"
              :publicacion="publicacion"
              @abrir="abrirPublicacion"
            />
          </div>
          <banner-publicitario
            v-if="anuncioCatalogoPara(indiceFila)"
            :anuncio="anuncioCatalogoPara(indiceFila)!"
            class="anuncio-inicio"
          />
        </template>
      </section>

      <q-infinite-scroll
        :disable="!puedeCargarMasFeed"
        :offset="700"
        @load="cargarSiguienteFeed"
      >
        <template #loading>
          <div class="carga-adicional"><q-spinner color="primary" size="32px" /> Cargando más publicaciones…</div>
        </template>
      </q-infinite-scroll>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { useRouter } from 'vue-router';
import AgrupacionComercial from 'components/AgrupacionComercial.vue';
import CarruselInicio from 'components/CarruselInicio.vue';
import BannerPublicitario from 'components/BannerPublicitario.vue';
import EstadoContenido from 'components/EstadoContenido.vue';
import TarjetaPublicacion from 'components/TarjetaPublicacion.vue';
import type {
  AnuncioPublico,
  DescubrimientoInicio,
  FiltroInicio,
  GrupoComercialInicio,
  PublicacionInicio,
} from 'src/models/PublicacionInicio';
import type { Paginacion } from 'src/models/Api';
import { clavePublicacion } from 'src/models/PublicacionInicio';
import {
  columnasAgrupaciones,
  limitePublicacionesRecientes,
} from 'src/config/publicidad';
import { obtenerMensajeError } from 'src/services/servicioApi';
import {
  listarFeedInicio,
  listarPublicidad,
  obtenerDescubrimientoInicio,
} from 'src/services/servicioInicio';
import { useTiendaProductos } from 'src/stores/tiendaProductos';

const prestamosHabilitados = process.env.PRESTAMOS_HABILITADOS === 'true';
const enrutador = useRouter();
const q = useQuasar();
const tienda = useTiendaProductos();

const categorias = computed(() => tienda.categorias);

const filtros = [
  { valor: 'todo', etiqueta: 'Todo' },
  { valor: 'productos', etiqueta: 'Productos' },
  { valor: 'busquedas', etiqueta: 'Se busca' },
  { valor: 'inmuebles', etiqueta: 'Inmuebles' },
] as const;

const filtro = ref<FiltroInicio>('todo');
const publicacionesFeed = ref<PublicacionInicio[]>([]);
const descubrimiento = ref<DescubrimientoInicio | null>(null);
const cargando = ref(false);
const cargandoMas = ref(false);
const error = ref('');
const paginacionFeed = ref<Paginacion | null>(null);
const anunciosCarrusel = ref<AnuncioPublico[]>([]);
const anunciosIntercalados = ref<AnuncioPublico[]>([]);
let idCarga = 0;

const limiteRecientes = computed(() =>
  limitePublicacionesRecientes(q.screen.width || 1024),
);

const publicacionesRecientes = computed(() =>
  publicacionesFeed.value.slice(0, limiteRecientes.value),
);

const publicacionesCatalogo = computed(() =>
  publicacionesFeed.value.slice(limiteRecientes.value),
);

const puedeCargarMasFeed = computed(() => Boolean(
  !cargando.value
  && !cargandoMas.value
  && paginacionFeed.value
  && paginacionFeed.value.pagina_actual < paginacionFeed.value.ultima_pagina,
));

const filasCatalogo = computed<PublicacionInicio[][]>(() => {
  const filas: PublicacionInicio[][] = [];
  const columnas = limiteRecientes.value;
  for (let indice = 0; indice < publicacionesCatalogo.value.length; indice += columnas) {
    filas.push(publicacionesCatalogo.value.slice(indice, indice + columnas));
  }
  return filas;
});

const gruposComerciales = computed<GrupoComercialInicio[]>(() => {
  if (!descubrimiento.value) return [];

  const porCategoria = new Map<number, Map<string, PublicacionInicio>>();
  const { agrupaciones, secciones } = descubrimiento.value;
  const categoriasDescubrimiento = new Map(
    [...agrupaciones, ...secciones]
      .filter((grupo) => grupo.categoria)
      .map((grupo) => [grupo.categoria!.id, grupo.categoria!]),
  );
  for (const { publicaciones } of [...agrupaciones, ...secciones]) {
    for (const publicacion of publicaciones) {
      if (publicacion.tipo !== 'producto' || !publicacion.publicacion.categoria) continue;
      const categoriaId = publicacion.publicacion.categoria.id;
      const lista = porCategoria.get(categoriaId) ?? new Map<string, PublicacionInicio>();
      lista.set(clavePublicacion(publicacion), publicacion);
      porCategoria.set(categoriaId, lista);
    }
  }

  const clavesRecientes = new Set(publicacionesRecientes.value.map(clavePublicacion));
  const grupos: GrupoComercialInicio[] = [];

  const categoriasDisponibles = categorias.value.length
    ? categorias.value
    : [...categoriasDescubrimiento.values()];

  for (const categoria of categoriasDisponibles) {
    const candidatas = [...(porCategoria.get(categoria.id)?.values() ?? [])].sort((a, b) => {
      const repeticion = Number(clavesRecientes.has(clavePublicacion(a)))
        - Number(clavesRecientes.has(clavePublicacion(b)));
      return repeticion || (b.publicado_en ?? '').localeCompare(a.publicado_en ?? '');
    });

    const seleccion = candidatas.slice(0, 2);
    if (!seleccion.length) continue;

    grupos.push({
      clave: categoria.slug,
      categoria,
      publicaciones: seleccion,
    });
  }

  return grupos;
});

const columnasGrupos = computed(() => columnasAgrupaciones(q.screen.width || 1024));

const filasAgrupaciones = computed<GrupoComercialInicio[][]>(() => {
  const filas: GrupoComercialInicio[][] = [];
  const columnas = columnasGrupos.value;

  for (let indice = 0; indice < gruposComerciales.value.length; indice += columnas) {
    filas.push(gruposComerciales.value.slice(indice, indice + columnas));
  }

  return filas;
});

const primerasFilasAgrupaciones = computed(() => filasAgrupaciones.value.slice(0, 1));
const filasAgrupacionesRestantes = computed(() => filasAgrupaciones.value.slice(1));
const anuncioEntreCategorias = computed(() => anunciosIntercalados.value[0] ?? null);

function anuncioCatalogoPara(indiceFila: number): AnuncioPublico | null {
  const anuncios = anunciosIntercalados.value;
  // Una pausa publicitaria cada dos filas. Si hay varios anuncios, se rotan;
  // si solo existe uno, se reutiliza sin saturar cada fila del catálogo.
  if (!anuncios.length || (indiceFila + 1) % 2 !== 0) return null;
  const turno = Math.floor(indiceFila / 2) + 1;
  return anuncios[turno % anuncios.length] ?? null;
}

const iconosCategoria: Record<string, string> = {
  vehiculos: 'directions_car',
  tecnologia: 'devices',
  hogar: 'home',
  ropa: 'checkroom',
  inmuebles: 'holiday_village',
  otros: 'more_horiz',
};

function iconoCategoria(slug: string): string {
  return iconosCategoria[slug] ?? 'category';
}

function irA(nombre: string): void {
  void enrutador.push({ name: nombre });
}

function abrirCategoria(categoria: number): void {
  void enrutador.push({ name: 'buscar', query: { categoria } });
}

function verTodas(): void {
  void enrutador.push({ name: 'buscar' });
}

function abrirPublicacion(publicacion: PublicacionInicio): void {
  if (publicacion.tipo === 'producto') {
    void enrutador.push({ name: 'detalle-producto', params: { id: publicacion.publicacion.id } });
    return;
  }
  if (publicacion.tipo === 'inmueble') {
    void enrutador.push({ name: 'detalle-inmueble', params: { id: publicacion.publicacion.id } });
    return;
  }
  void enrutador.push({
    name: 'ofrecer-producto-solicitado',
    params: { id: publicacion.publicacion.id },
  });
}

async function cargarFeed(): Promise<void> {
  const marca = ++idCarga;
  cargando.value = true;
  error.value = '';
  publicacionesFeed.value = [];
  paginacionFeed.value = null;

  try {
    const datos = await listarFeedInicio(filtro.value, 1, 24);
    if (marca !== idCarga) return;
    publicacionesFeed.value = datos.publicaciones;
    paginacionFeed.value = datos.paginacion;
  } catch (e) {
    if (marca === idCarga) error.value = obtenerMensajeError(e);
  } finally {
    if (marca === idCarga) cargando.value = false;
  }
}

async function cargarSiguienteFeed(_indice: number, listo: () => void): Promise<void> {
  const paginacion = paginacionFeed.value;
  if (cargandoMas.value || !paginacion || paginacion.pagina_actual >= paginacion.ultima_pagina) {
    listo();
    return;
  }

  const marca = idCarga;
  cargandoMas.value = true;
  try {
    const datos = await listarFeedInicio(filtro.value, paginacion.pagina_actual + 1, 24);
    if (marca !== idCarga) return;
    const clavesExistentes = new Set(publicacionesFeed.value.map(clavePublicacion));
    publicacionesFeed.value.push(
      ...datos.publicaciones.filter((publicacion) => !clavesExistentes.has(clavePublicacion(publicacion))),
    );
    paginacionFeed.value = datos.paginacion;
  } catch (e) {
    if (marca === idCarga) {
      q.notify({ type: 'negative', message: obtenerMensajeError(e) });
    }
  } finally {
    if (marca === idCarga) cargandoMas.value = false;
    listo();
  }
}

function cambiarFiltro(nuevo: FiltroInicio): void {
  if (filtro.value === nuevo) return;
  filtro.value = nuevo;
  void cargarFeed();
}

async function cargarPublicidad(): Promise<void> {
  try {
    const [carrusel, intercalado] = await Promise.all([
      listarPublicidad('carrusel'),
      listarPublicidad('intercalado'),
    ]);
    anunciosCarrusel.value = carrusel;
    anunciosIntercalados.value = intercalado;
  } catch {
    // Sin publicidad configurada se mantiene el respaldo institucional del carrusel.
  }
}

async function cargarDescubrimiento(): Promise<void> {
  try {
    descubrimiento.value = await obtenerDescubrimientoInicio();
  } catch {
    // Las agrupaciones son complementarias: si fallan, Inicio sigue disponible.
    descubrimiento.value = null;
  }
}

onMounted(() => {
  void tienda.cargarCategorias().catch(() => undefined);
  void cargarFeed();
  void cargarPublicidad();
  void cargarDescubrimiento();
});
</script>

<style scoped lang="scss">
.pagina-inicio {
  --tam-titulo-inicio: clamp(1.375rem, 1.1rem + 0.75vw, 1.75rem);

  width: 100%;
  max-width: none;
  margin: 0;
  padding: 0;
  background: var(--fondo-azulado);
}

.contenido-inicio {
  width: 100%;
  max-width: 1920px;
  margin: 0 auto;
  padding: 0 clamp(16px, 2vw, 28px) 24px;
}

.cabecera-categorias {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
  margin: 18px 2px 10px;

  h2 {
    min-width: 0;
    margin: 0;
    color: var(--primario-oscuro);
    font-family: var(--fuente-titulos);
    font-size: var(--tam-titulo-inicio);
    font-weight: 800;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }

  &__ver {
    display: inline-flex;
    flex: 0 0 auto;
    gap: 2px;
    align-items: center;
    min-height: 36px;
    padding: 2px 4px;
    border: 0;
    background: transparent;
    color: var(--primario);
    font-family: var(--fuente-texto);
    font-size: 0.875rem;
    font-weight: 700;
    cursor: pointer;

    .q-icon {
      font-size: 17px;
    }

    &:hover {
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    &:focus-visible {
      outline: 2px solid var(--primario);
      outline-offset: 2px;
    }
  }
}

.categorias-inicio {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  margin-top: 0;
}

.categoria-item {
  display: flex;
  gap: 10px;
  align-items: center;
  min-width: 0;
  min-height: 64px;
  padding: 10px 14px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: color-mix(
    in srgb,
    var(--tono-fondo, var(--panel-neutro)) 84%,
    var(--tono-texto, var(--texto-principal)) 16%
  );
  color: var(--tono-texto, var(--texto-principal));
  font-family: var(--fuente-titulos);
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    box-shadow 160ms ease,
    transform 160ms ease;

  &:hover {
    box-shadow: var(--sombra-suave);
    transform: translateY(-1px);
  }

  &:focus-visible {
    outline: 2px solid var(--primario);
    outline-offset: 2px;
  }

  &__icono {
    display: grid;
    flex: 0 0 auto;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--superficie-calida) 88%, currentcolor 12%);
    color: inherit;
    font-size: 22px;
    box-shadow: var(--sombra-panel);
    place-items: center;
  }

  &__nombre {
    min-width: 0;
    overflow-wrap: anywhere;
  }

}

.servicios-inicio {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 12px;
}

.servicio-card {
  display: flex;
  gap: 14px;
  align-items: center;
  min-width: 0;
  min-height: 88px;
  padding: 14px 18px;
  border: 0;
  border-radius: 14px;
  background: var(--navegacion-admin);
  color: var(--sobre-marca);
  text-align: left;
  cursor: pointer;
  transition:
    box-shadow 160ms ease,
    filter 160ms ease,
    transform 160ms ease;

  &:hover {
    box-shadow: 0 12px 26px rgb(0 35 20 / 16%);
    filter: brightness(1.04);
    transform: translateY(-1px);
  }

  &:focus-visible {
    outline: 2px solid var(--primario);
    outline-offset: 2px;
  }

  &--prestamos {
    background: var(--indicador-verde);
  }

  &--solicitar {
    background: var(--ambar-comercial);
  }

  &__icono {
    display: grid;
    flex: 0 0 auto;
    width: 48px;
    height: 48px;
    border-radius: 12px;
    background: rgb(255 255 255 / 16%);
    color: var(--sobre-marca);
    font-size: 28px;
    place-items: center;
  }

  &__texto {
    display: grid;
    flex: 1;
    min-width: 0;
    gap: 1px;

    strong {
      color: var(--sobre-marca);
      font-family: var(--fuente-titulos);
      font-size: clamp(1rem, 0.95rem + 0.15vw, 1.0625rem);
      font-weight: 700;
      line-height: 1.2;
      overflow-wrap: anywhere;
    }

    small {
      display: -webkit-box;
      overflow: hidden;
      color: rgb(255 255 255 / 80%);
      font-size: 0.78rem;
      line-height: 1.3;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
    }
  }

  &__flecha {
    flex: 0 0 auto;
    color: var(--sobre-marca);
    font-size: 22px;
    opacity: 0.82;
  }

  &__titulo-movil {
    display: none;
  }
}

.encabezado-recientes {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  margin: 24px 0 10px;

  h2 {
    min-width: 0;
    margin: 0;
    color: var(--primario-oscuro);
    font-family: var(--fuente-titulos);
    font-size: var(--tam-titulo-inicio);
    font-weight: 800;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }
}

.enlace-ver-todas {
  flex: 0 0 auto;
  color: var(--primario-oscuro);
  font-size: 0.875rem;
  font-weight: 700;

  &__corto {
    display: none;
  }

  &__icono {
    margin-left: 4px;
    font-size: 18px;
  }
}

.filtros-inicio {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}

.filtro-chip {
  flex: 0 0 auto;
  padding: 6px 16px;
  border: 1px solid var(--borde);
  border-radius: 999px;
  background: var(--fondo);
  color: var(--texto-secundario);
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    background 150ms ease,
    color 150ms ease,
    border-color 150ms ease;

  &:hover {
    border-color: var(--primario);
    color: var(--primario-oscuro);
  }

  &--activo {
    border-color: var(--indicador-verde);
    background: var(--indicador-verde);
    color: var(--sobre-marca);
  }
}

.rejilla-publicaciones {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.anuncio-inicio {
  margin-top: 16px;
}

.seccion-agrupaciones {
  display: grid;
  gap: 12px;
  margin-top: 20px;

  > .encabezado-recientes {
    margin: 0;
  }

  > .anuncio-inicio {
    margin-top: 0;
  }
}

.seccion-catalogo {
  display: grid;
  gap: 14px;
  margin-top: 22px;

  > .encabezado-recientes {
    margin: 0;
  }

  > .anuncio-inicio {
    margin-top: 0;
  }
}

.carga-adicional {
  display: flex;
  gap: 10px;
  align-items: center;
  justify-content: center;
  min-height: 76px;
  color: var(--texto-secundario);
  font-size: .875rem;
}

.rejilla-agrupaciones {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}

@media (min-width: 600px) {
  .rejilla-publicaciones {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px;
  }
}

@media (min-width: 768px) {
  .rejilla-agrupaciones {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }
}

@media (min-width: 900px) {
  .rejilla-publicaciones {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (min-width: 1024px) {
  .contenido-inicio {
    padding-bottom: 56px;
  }
}

@media (min-width: 1200px) {
  .rejilla-agrupaciones {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
  }
}

@media (min-width: 1220px) {
  .rejilla-publicaciones {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 16px;
  }
}

@media (min-width: 600px) and (max-width: 899px) {
  .categorias-inicio {
    gap: 8px;
  }

  .categoria-item {
    flex-direction: column;
    gap: 4px;
    align-items: center;
    justify-content: center;
    min-height: 76px;
    padding: 7px 4px;
    border-radius: 12px;
    font-family: var(--fuente-texto);
    font-size: 0.8125rem;
    line-height: 1.15;
    text-align: center;

    &:hover {
      box-shadow: none;
      transform: none;
    }

    &__icono {
      width: auto;
      height: auto;
      border-radius: 0;
      background: transparent;
      box-shadow: none;
      font-size: 28px;
    }

    &__nombre {
      white-space: normal;
    }
  }
}

@media (max-width: 599px) {
  .contenido-inicio {
    padding: 0 10px 16px;
  }

  .cabecera-categorias {
    gap: 8px;
    margin: 12px 2px 8px;

    h2 {
      font-size: 1.125rem;
    }

    &__ver {
      min-height: 32px;
      padding: 2px;
      font-size: 0.8125rem;
    }
  }

  .categorias-inicio {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 6px;
    margin: 0;
    padding: 0;
    overflow: visible;
  }

  .categoria-item {
    flex-direction: column;
    gap: 4px;
    align-items: center;
    justify-content: center;
    height: auto;
    min-height: 72px;
    padding: 6px 2px;
    border: 0;
    border-radius: 12px;
    font-family: var(--fuente-texto);
    font-size: clamp(0.75rem, 2.8vw, 0.8125rem);
    font-weight: 600;
    line-height: 1.15;
    text-align: center;

    &:hover {
      box-shadow: none;
      transform: none;
    }

    &__icono {
      width: auto;
      height: auto;
      border-radius: 0;
      background: transparent;
      box-shadow: none;
      font-size: clamp(24px, 6.6vw, 28px);
    }

    &__nombre {
      white-space: normal;
    }
  }

  .servicios-inicio {
    gap: 6px;
    margin-top: 10px;
  }

  .servicio-card {
    flex-direction: column;
    gap: 3px;
    align-items: center;
    justify-content: center;
    min-height: 80px;
    padding: 8px 6px;
    border-radius: 12px;
    text-align: center;

    &:hover {
      box-shadow: none;
      filter: none;
      transform: none;
    }

    &__icono {
      width: auto;
      height: auto;
      border-radius: 0;
      background: transparent;
      font-size: clamp(26px, 7.2vw, 30px);
    }

    &__texto {
      gap: 1px;

      strong {
        font-family: var(--fuente-texto);
        font-size: clamp(0.75rem, 3.1vw, 0.875rem);
        line-height: 1.15;
      }

      small {
        display: none;
      }
    }

    &__flecha {
      display: none;
    }

    &__titulo-escritorio {
      display: none;
    }

    &__titulo-movil {
      display: inline;
    }
  }

  .encabezado-recientes {
    gap: 8px;
    margin: 12px 0 8px;

    h2 {
      font-size: 1.125rem;
      line-height: 1.2;
    }
  }

  .enlace-ver-todas {
    flex: 0 0 auto;
    min-height: 32px;
    padding-inline: 2px;
    font-size: 0.8125rem;

    &__largo {
      display: none;
    }

    &__corto {
      display: inline;
    }

    &__icono {
      font-size: 16px;
    }
  }

  .filtros-inicio {
    gap: 6px;
    margin-bottom: 10px;
  }

  .filtro-chip {
    padding: 5px 12px;
    font-size: 0.8125rem;
  }

  .rejilla-publicaciones {
    gap: 10px;
  }

  .anuncio-inicio {
    margin-top: 12px;
  }

  .seccion-agrupaciones {
    margin-top: 14px;
  }

  .seccion-catalogo {
    gap: 10px;
    margin-top: 16px;
  }

  .rejilla-agrupaciones {
    gap: 10px;
  }
}

@media (max-width: 359px) {
  .contenido-inicio {
    padding-inline: 10px;
  }

  .encabezado-recientes {
    gap: 6px;
  }
}
</style>
