<template>
  <q-page class="pagina-admin">
    <header class="cabecera cabecera-gestion">
      <div>
        <p>ADMINISTRACIÓN</p>
        <h1>Publicidad</h1>
        <span class="cabecera__resumen">
          Banners del carrusel de Inicio y avisos entre publicaciones.
        </span>
      </div>
      <q-btn
        color="primary"
        unelevated
        no-caps
        icon="add"
        label="Nuevo anuncio"
        @click="abrirFormulario()"
      />
    </header>

    <div class="filtros barra-filtros">
      <q-btn-toggle
        v-model="filtroUbicacion"
        no-caps
        unelevated
        toggle-color="primary"
        color="transparent"
        text-color="inherit"
        :options="opcionesFiltro"
        @update:model-value="recargar"
      />
    </div>

    <estado-contenido v-if="cargando" tipo="cargando" mensaje="Cargando anuncios…" />
    <estado-contenido
      v-else-if="error"
      tipo="error"
      titulo="No pudimos cargar la publicidad"
      :mensaje="error"
      etiqueta-accion="Reintentar"
      @accion="cargar"
    />
    <estado-contenido
      v-else-if="!anuncios.length"
      icono="campaign"
      titulo="Aún no hay anuncios"
      mensaje="Crea el primer banner para mostrarlo en el inicio del marketplace."
      etiqueta-accion="Crear anuncio"
      @accion="abrirFormulario()"
    />

    <template v-else>
      <div class="rejilla-anuncios">
        <article v-for="anuncio in anuncios" :key="anuncio.id" class="anuncio superficie-gestion">
          <div class="anuncio__vista">
            <img :src="anuncio.imagen" :alt="anuncio.nombre" loading="lazy" />
            <span class="anuncio__ubicacion etiqueta-estado" :class="anuncio.ubicacion === 'carrusel' ? 'tono-verde' : 'tono-azul'">{{ etiquetaUbicacion(anuncio.ubicacion) }}</span>
            <span v-if="!anuncio.vigente" class="anuncio__fuera">Fuera de vigencia</span>
          </div>

          <div class="anuncio__cuerpo">
            <div class="anuncio__titulo">
              <strong>{{ anuncio.nombre }}</strong>
              <q-badge class="etiqueta-estado" :class="{ 'tono-verde': anuncio.activo }" :label="anuncio.activo ? 'Activo' : 'Inactivo'" />
            </div>

            <span class="anuncio__meta">
              Orden {{ anuncio.orden }} ·
              {{
                anuncio.fecha_inicio || anuncio.fecha_fin
                  ? `${anuncio.fecha_inicio || 'Sin inicio'} → ${anuncio.fecha_fin || 'Sin fin'}`
                  : 'Sin fechas límite'
              }}
            </span>
            <span v-if="anuncio.enlace" class="anuncio__enlace">
              <q-icon name="link" />{{ anuncio.enlace }}
            </span>

            <div class="anuncio__acciones">
              <q-toggle
                :model-value="anuncio.activo"
                color="primary"
                :label="anuncio.activo ? 'Visible' : 'Oculto'"
                @update:model-value="(valor) => alternarEstado(anuncio, Boolean(valor))"
              />
              <q-space />
              <q-btn unelevated no-caps class="accion-consulta" icon="edit" label="Editar" @click="abrirFormulario(anuncio)" />
              <q-btn
                flat
                dense
                no-caps
                color="negative"
                icon="archive"
                label="Archivar"
                @click="confirmarArchivo(anuncio)"
              />
            </div>
          </div>
        </article>
      </div>

      <q-pagination
        v-if="paginacion && paginacion.ultima_pagina > 1"
        v-model="pagina"
        class="paginacion"
        color="primary"
        :max="paginacion.ultima_pagina"
        :max-pages="6"
        boundary-numbers
        @update:model-value="cargar"
      />
    </template>

    <q-dialog v-model="dialogoAbierto" persistent>
      <q-card class="dialogo-anuncio">
        <q-card-section class="dialogo-anuncio__cabecera">
          <div>
            <span class="dialogo-anuncio__etiqueta">Publicidad</span>
            <h2>{{ editando ? 'Editar anuncio' : 'Nuevo anuncio' }}</h2>
          </div>
          <q-btn flat round dense icon="close" aria-label="Cerrar" @click="cerrarFormulario" />
        </q-card-section>

        <q-card-section class="dialogo-anuncio__cuerpo">
          <div class="dialogo-anuncio__campos">
            <q-input
              v-model="formulario.nombre"
              outlined
              dense
              label="Nombre interno"
              hint="Solo lo ve el equipo administrativo"
              :error="Boolean(errores.nombre)"
              :error-message="errores.nombre"
            />

            <q-select
              v-model="formulario.ubicacion"
              outlined
              dense
              emit-value
              map-options
              label="Ubicación"
              :options="opcionesUbicacion"
            />

            <q-input
              v-model="formulario.enlace"
              outlined
              dense
              clearable
              label="Enlace (opcional)"
              hint="Ruta interna (/buscar) o URL https://…"
              :error="Boolean(errores.enlace)"
              :error-message="errores.enlace"
            />

            <div class="dialogo-anuncio__fechas">
              <q-input
                v-model="formulario.fecha_inicio"
                outlined
                dense
                clearable
                type="date"
                label="Desde"
                :error="Boolean(errores.fecha_inicio)"
                :error-message="errores.fecha_inicio"
              />
              <q-input
                v-model="formulario.fecha_fin"
                outlined
                dense
                clearable
                type="date"
                label="Hasta"
                :error="Boolean(errores.fecha_fin)"
                :error-message="errores.fecha_fin"
              />
            </div>

            <div class="dialogo-anuncio__fila">
              <q-input
                v-model.number="formulario.orden"
                outlined
                dense
                type="number"
                min="0"
                label="Orden"
                hint="Menor número aparece primero"
              />
              <q-toggle v-model="formulario.activo" color="primary" label="Visible en el inicio" />
            </div>

            <div class="dialogo-anuncio__ayuda" aria-label="Tamaños recomendados de las imágenes">
              <strong>Tamaños recomendados</strong>
              <ul>
                <li v-if="formulario.ubicacion === 'carrusel'">
                  <q-icon name="desktop_windows" />
                  Imagen para escritorio: {{ medidas.carruselEscritorio }}
                </li>
                <li v-if="formulario.ubicacion === 'carrusel'">
                  <q-icon name="smartphone" />
                  Imagen para móvil: {{ medidas.carruselMovil }}
                </li>
                <li v-if="formulario.ubicacion === 'intercalado'">
                  <q-icon name="view_carousel" />
                  Entre publicaciones: {{ medidas.intercaladoEscritorio }}
                </li>
              </ul>
              <small>
                Las imágenes se muestran completas, sin recortes. Si no coinciden con la
                proporción, se centran sobre un fondo sólido discreto.
              </small>
            </div>

            <q-file
              v-model="formulario.imagen"
              outlined
              dense
              accept="image/png,image/jpeg,image/webp"
              label="Imagen principal"
              :hint="`${medidas.principal} · JPG, PNG o WebP hasta 5 MB`"
              :error="Boolean(errores.imagen)"
              :error-message="errores.imagen"
              @update:model-value="revisarPrincipal"
            >
              <template #prepend><q-icon name="image" /></template>
            </q-file>
            <small v-if="advertencias.escritorio" class="dialogo-anuncio__aviso" role="status">
              La imagen seleccionada tiene una proporción diferente a la recomendada. El carrusel llenará todo el espacio y podría recortar parte de sus bordes.
            </small>

            <q-file
              v-model="formulario.imagen_movil"
              outlined
              dense
              accept="image/png,image/jpeg,image/webp"
              label="Imagen para celular (opcional)"
              :hint="`${medidas.movil} · Si falta se usa la principal.`"
              @update:model-value="revisarMovil"
            >
              <template #prepend><q-icon name="smartphone" /></template>
            </q-file>
            <small v-if="advertencias.movil" class="dialogo-anuncio__aviso" role="status">
              {{ vistaMovil ? 'La imagen para móvil' : 'La imagen principal que se reutilizará en móvil' }}
              tiene una proporción diferente a la recomendada. Podrían aparecer espacios alrededor del anuncio.
            </small>
          </div>

          <aside class="dialogo-anuncio__vista-previa">
            <span>Así se verá</span>
            <template v-for="vista in vistas" :key="vista.dispositivo">
              <small v-if="formulario.ubicacion === 'carrusel'">{{ vista.etiqueta }}</small>
              <div class="vista-previa" :style="{ aspectRatio: `${vista.medidas.ancho} / ${vista.medidas.alto}` }">
                <img
                  v-if="vista.imagen"
                  :key="vista.imagen"
                  :src="vista.imagen"
                  alt="Vista previa del anuncio"
                  @load="medirVista(vista.dispositivo, $event)"
                />
                <div v-else class="vista-previa__vacia">
                  <q-icon name="image" />
                  <small>Sin imagen</small>
                </div>
                <em>Publicidad</em>
              </div>
            </template>
            <small v-if="!vistaMovil">En celular se reutiliza la imagen principal.</small>
            <small v-else-if="formulario.ubicacion === 'intercalado'">En celular se mostrará la imagen móvil.</small>
          </aside>
        </q-card-section>

        <q-card-actions class="dialogo-anuncio__pie">
          <q-btn flat no-caps label="Cancelar" @click="cerrarFormulario" />
          <q-btn
            color="primary"
            unelevated
            no-caps
            :loading="guardando"
            :label="editando ? 'Guardar cambios' : 'Publicar anuncio'"
            @click="guardar"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { useQuasar } from 'quasar';
import EstadoContenido from 'components/EstadoContenido.vue';
import { PROPORCIONES_PUBLICIDAD } from 'src/config/publicidad';
import type { Paginacion } from 'src/models/Api';
import type { AnuncioAdministracion, DatosAnuncio } from 'src/models/Publicidad';
import { UBICACIONES_PUBLICIDAD } from 'src/models/Publicidad';
import type { UbicacionPublicidad } from 'src/models/PublicacionInicio';
import { obtenerMensajeError } from 'src/services/servicioApi';
import {
  actualizarAnuncio,
  archivarAnuncio,
  cambiarEstadoAnuncio,
  crearAnuncio,
  listarAnunciosAdministracion,
} from 'src/services/servicioPublicidad';

const q = useQuasar();

const anuncios = ref<AnuncioAdministracion[]>([]);
const paginacion = ref<Paginacion | null>(null);
const pagina = ref(1);
const filtroUbicacion = ref<UbicacionPublicidad | ''>('');
const cargando = ref(false);
const error = ref('');

const dialogoAbierto = ref(false);
const editando = ref<AnuncioAdministracion | null>(null);
const guardando = ref(false);
const errores = reactive<Record<string, string>>({});

const formulario = reactive<{
  nombre: string;
  ubicacion: UbicacionPublicidad;
  enlace: string;
  fecha_inicio: string;
  fecha_fin: string;
  orden: number;
  activo: boolean;
  imagen: File | null;
  imagen_movil: File | null;
}>({
  nombre: '',
  ubicacion: 'carrusel',
  enlace: '',
  fecha_inicio: '',
  fecha_fin: '',
  orden: 0,
  activo: true,
  imagen: null,
  imagen_movil: null,
});

const urlPrincipal = ref('');
const urlMovil = ref('');

const opcionesFiltro = [
  { label: 'Todos', value: '' },
  { label: 'Carrusel', value: 'carrusel' },
  { label: 'Entre publicaciones', value: 'intercalado' },
];

const opcionesUbicacion = UBICACIONES_PUBLICIDAD.map((opcion) => ({
  label: opcion.etiqueta,
  value: opcion.valor,
}));

const vistaPrincipal = computed(() => urlPrincipal.value || editando.value?.imagen || '');
const vistaMovil = computed(() => urlMovil.value || editando.value?.imagen_movil || '');
const { carrusel, intercalado } = PROPORCIONES_PUBLICIDAD;
type DispositivoVista = 'escritorio' | 'movil';
const dimensiones = reactive<Partial<Record<DispositivoVista, {
  origen: string;
  ancho: number;
  alto: number;
}>>>({});

const vistas = computed(() => {
  const principal = {
    dispositivo: 'escritorio' as const,
    etiqueta: 'Escritorio',
    imagen: vistaPrincipal.value,
    medidas: formulario.ubicacion === 'carrusel' ? carrusel.escritorio : intercalado.escritorio,
  };
  if (formulario.ubicacion !== 'carrusel') return [principal];
  return [principal, {
    dispositivo: 'movil' as const,
    etiqueta: 'Celular',
    imagen: vistaMovil.value || vistaPrincipal.value,
    medidas: carrusel.movil,
  }];
});

function medirVista(dispositivo: DispositivoVista, evento: Event): void {
  const imagen = evento.currentTarget as HTMLImageElement;
  dimensiones[dispositivo] = {
    origen: imagen.getAttribute('src') ?? '',
    ancho: imagen.naturalWidth,
    alto: imagen.naturalHeight,
  };
}

function proporcionDistinta(dispositivo: DispositivoVista, origen: string): boolean {
  const medida = dimensiones[dispositivo];
  if (formulario.ubicacion !== 'carrusel' || !origen || medida?.origen !== origen) return false;
  const { ancho, alto } = carrusel[dispositivo];
  const proporcionEsperada = ancho / alto;
  const proporcionReal = medida.ancho / medida.alto;
  return Math.abs(proporcionReal - proporcionEsperada) / proporcionEsperada > 0.01;
}

const advertencias = computed(() => ({
  escritorio: proporcionDistinta('escritorio', vistaPrincipal.value),
  movil: proporcionDistinta('movil', vistaMovil.value || vistaPrincipal.value),
}));

const medidas = computed(() => {
  return {
    carruselEscritorio: carrusel.escritorio.etiqueta,
    carruselMovil: carrusel.movil.etiqueta,
    intercaladoEscritorio: intercalado.escritorio.etiqueta,
    principal:
      formulario.ubicacion === 'carrusel'
        ? `${carrusel.escritorio.etiqueta} para escritorio`
        : intercalado.escritorio.etiqueta,
    movil:
      formulario.ubicacion === 'carrusel'
        ? carrusel.movil.etiqueta
        : intercalado.movil.etiqueta,
  };
});

function etiquetaUbicacion(ubicacion: UbicacionPublicidad): string {
  return ubicacion === 'carrusel' ? 'Carrusel de Inicio' : 'Entre publicaciones';
}

function limpiarErrores(): void {
  Object.keys(errores).forEach((clave) => delete errores[clave]);
}

async function cargar(): Promise<void> {
  cargando.value = true;
  error.value = '';
  try {
    const datos = await listarAnunciosAdministracion({
      pagina: pagina.value,
      ubicacion: filtroUbicacion.value,
    });
    anuncios.value = datos.anuncios;
    paginacion.value = datos.paginacion;
  } catch (e) {
    error.value = obtenerMensajeError(e);
  } finally {
    cargando.value = false;
  }
}

function recargar(): void {
  pagina.value = 1;
  void cargar();
}

function liberarVistas(): void {
  if (urlPrincipal.value) URL.revokeObjectURL(urlPrincipal.value);
  if (urlMovil.value) URL.revokeObjectURL(urlMovil.value);
  urlPrincipal.value = '';
  urlMovil.value = '';
}

function abrirFormulario(anuncio?: AnuncioAdministracion): void {
  limpiarErrores();
  liberarVistas();
  editando.value = anuncio ?? null;

  if (anuncio) {
    formulario.nombre = anuncio.nombre;
    formulario.ubicacion = anuncio.ubicacion;
    formulario.enlace = anuncio.enlace ?? '';
    formulario.fecha_inicio = anuncio.fecha_inicio ?? '';
    formulario.fecha_fin = anuncio.fecha_fin ?? '';
    formulario.orden = anuncio.orden;
    formulario.activo = anuncio.activo;
  } else {
    formulario.nombre = '';
    formulario.ubicacion = filtroUbicacion.value || 'carrusel';
    formulario.enlace = '';
    formulario.fecha_inicio = '';
    formulario.fecha_fin = '';
    formulario.orden = 0;
    formulario.activo = true;
  }

  formulario.imagen = null;
  formulario.imagen_movil = null;
  dialogoAbierto.value = true;
}

function cerrarFormulario(): void {
  dialogoAbierto.value = false;
  liberarVistas();
}

function revisarPrincipal(archivo: File | null): void {
  if (urlPrincipal.value) URL.revokeObjectURL(urlPrincipal.value);
  urlPrincipal.value = archivo ? URL.createObjectURL(archivo) : '';
}

function revisarMovil(archivo: File | null): void {
  if (urlMovil.value) URL.revokeObjectURL(urlMovil.value);
  urlMovil.value = archivo ? URL.createObjectURL(archivo) : '';
}

function validarFormulario(): boolean {
  limpiarErrores();

  if (!formulario.nombre.trim()) errores.nombre = 'Indica un nombre interno.';
  if (!editando.value && !formulario.imagen) errores.imagen = 'Selecciona la imagen del anuncio.';
  if (
    formulario.fecha_inicio &&
    formulario.fecha_fin &&
    formulario.fecha_fin < formulario.fecha_inicio
  ) {
    errores.fecha_fin = 'La fecha final no puede ser anterior al inicio.';
  }

  const enlace = formulario.enlace.trim();
  if (enlace && !enlace.startsWith('/') && !/^https?:\/\/[^\s]+$/i.test(enlace)) {
    errores.enlace = 'Usa una ruta interna (/buscar) o una URL http(s).';
  }

  return Object.keys(errores).length === 0;
}

async function guardar(): Promise<void> {
  if (!validarFormulario() || guardando.value) return;

  guardando.value = true;
  const datos: DatosAnuncio = {
    nombre: formulario.nombre.trim(),
    ubicacion: formulario.ubicacion,
    enlace: formulario.enlace.trim() || null,
    fecha_inicio: formulario.fecha_inicio || null,
    fecha_fin: formulario.fecha_fin || null,
    orden: Number(formulario.orden) || 0,
    activo: formulario.activo,
    imagen: formulario.imagen,
    imagen_movil: formulario.imagen_movil,
  };

  try {
    if (editando.value) {
      await actualizarAnuncio(editando.value.id, datos);
    } else {
      await crearAnuncio(datos);
    }
    q.notify({
      type: 'positive',
      message: editando.value ? 'Anuncio actualizado.' : 'Anuncio publicado.',
    });
    dialogoAbierto.value = false;
    liberarVistas();
    await cargar();
  } catch (e) {
    q.notify({ type: 'negative', message: obtenerMensajeError(e) });
  } finally {
    guardando.value = false;
  }
}

async function alternarEstado(anuncio: AnuncioAdministracion, activo: boolean): Promise<void> {
  try {
    const actualizado = await cambiarEstadoAnuncio(anuncio.id, activo);
    Object.assign(anuncio, actualizado);
  } catch (e) {
    q.notify({ type: 'negative', message: obtenerMensajeError(e) });
  }
}

function confirmarArchivo(anuncio: AnuncioAdministracion): void {
  q.dialog({
    title: 'Archivar anuncio',
    message: `“${anuncio.nombre}” dejará de mostrarse. ¿Deseas archivarlo?`,
    cancel: { label: 'Cancelar', flat: true, noCaps: true },
    ok: { label: 'Archivar', color: 'negative', unelevated: true, noCaps: true },
    persistent: true,
  }).onOk(() => {
    void (async () => {
      try {
        await archivarAnuncio(anuncio.id);
        q.notify({ type: 'positive', message: 'Anuncio archivado.' });
        await cargar();
      } catch (e) {
        q.notify({ type: 'negative', message: obtenerMensajeError(e) });
      }
    })();
  });
}

onMounted(cargar);
onBeforeUnmount(liberarVistas);
</script>

<style scoped lang="scss">
.cabecera {
  p {
    color: var(--texto-panel-verde);
    font-size: var(--tam-etiqueta);
    font-weight: 600;
    letter-spacing: 0.09em;
  }

  &__resumen {
    display: block;
    max-width: 520px;
    margin-top: 4px;
    color: var(--texto-secundario);
    font-size: 0.9rem;
  }
}

.filtros {
  margin-bottom: 18px;
  overflow-x: auto;

  :deep(.q-btn-toggle) {
    border: 1px solid var(--borde);
    border-radius: 999px;
  }
}

.rejilla-anuncios {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr));
  gap: 16px;
}

.anuncio {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
  overflow-wrap: anywhere;

  &__vista {
    position: relative;
    aspect-ratio: 16 / 5;
    overflow: hidden;
    background: var(--superficie-suave);

    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
  }

  &__ubicacion {
    position: absolute;
    top: 8px;
    left: 8px;
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 0.65rem;
    font-weight: 700;
    text-transform: uppercase;
  }

  &__fuera {
    position: absolute;
    right: 8px;
    bottom: 8px;
    padding: 3px 10px;
    border-radius: 999px;
    background: rgb(214 51 108 / 90%);
    color: #fff;
    font-size: 0.65rem;
    font-weight: 700;
  }

  &__cuerpo {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 5px;
    padding: 12px 14px 8px;
  }

  &__titulo {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
    justify-content: space-between;

    strong {
      color: var(--texto-principal);
      font-family: var(--fuente-titulos);
      font-size: var(--tam-titulo-tarjeta);
    }
  }

  &__meta,
  &__enlace {
    color: var(--texto-secundario);
    font-size: 0.78rem;
    word-break: break-word;
  }

  &__enlace {
    display: inline-flex;
    gap: 4px;
    align-items: center;
  }

  &__acciones {
    display: flex;
    flex-wrap: wrap;
    gap: 2px;
    align-items: center;
    margin-top: auto;
    border-top: 1px solid var(--borde);
    padding-top: 4px;
  }
}

.paginacion {
  justify-content: center;
  margin-top: 22px;
}

.dialogo-anuncio {
  width: min(96vw, 920px);
  max-width: 920px;
  border-radius: 20px;

  &__cabecera {
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    padding-bottom: 4px;

    h2 {
      margin: 2px 0 0;
      color: var(--primario-oscuro);
      font-family: var(--fuente-titulos);
      font-size: var(--tam-titulo-dialogo);
      line-height: var(--interlinea-titulo);
    }
  }

  &__etiqueta {
    color: var(--primario);
    font-size: 0.7rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  &__cuerpo {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
    gap: 22px;
  }

  &__campos {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }

  &__fechas {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  &__fila {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    align-items: center;

    :deep(.q-field) {
      max-width: 160px;
    }
  }

  &__ayuda {
    display: grid;
    gap: 5px;
    padding: 10px 12px;
    border: 1px solid var(--borde);
    border-radius: 12px;
    background: var(--superficie-calida);

    strong {
      color: var(--primario-oscuro);
      font-size: 0.8rem;
    }

    ul {
      display: grid;
      gap: 3px;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: flex;
      gap: 6px;
      align-items: center;
      color: var(--texto-secundario);
      font-size: 0.75rem;
      line-height: 1.35;
    }

    .q-icon {
      flex: 0 0 auto;
      color: var(--primario);
      font-size: 17px;
    }

    small {
      color: var(--texto-secundario);
      font-size: 0.72rem;
      line-height: 1.4;
    }
  }

  &__aviso {
    padding: 6px 8px;
    border-radius: 6px;
    background: var(--indicador-ambar);
    color: var(--indicador-texto-ambar);
  }

  &__vista-previa {
    display: flex;
    flex-direction: column;
    gap: 8px;

    > span {
      color: var(--texto-secundario);
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    > small {
      color: var(--texto-secundario);
      font-size: 0.75rem;
      line-height: 1.35;
    }
  }

  &__pie {
    justify-content: flex-end;
    gap: 6px;
    padding: 14px 24px 20px;
  }
}

.vista-previa {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--borde);
  border-radius: 14px;
  background: var(--superficie-calida);

  img {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  &__vacia {
    position: absolute;
    inset: 0;
    display: grid;
    color: var(--texto-secundario);
    place-items: center;
    align-content: center;
    gap: 4px;

    .q-icon {
      font-size: 34px;
    }
  }

  em {
    position: absolute;
    top: 8px;
    right: 8px;
    padding: 2px 8px;
    border-radius: 999px;
    background: rgb(0 0 0 / 35%);
    color: #fff;
    font-size: 0.6rem;
    font-style: normal;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
}

@media (max-width: 767px) {
  .dialogo-anuncio {
    &__cuerpo {
      grid-template-columns: minmax(0, 1fr);
    }

    &__vista-previa {
      order: -1;
    }

  }

  .rejilla-anuncios {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 440px) {
  .dialogo-anuncio__fechas { grid-template-columns: minmax(0, 1fr); }
  .dialogo-anuncio__pie { padding-inline: .75rem; }
}
</style>
