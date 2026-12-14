<template>
  <q-page class="contenedor-pagina">
    <div v-if="usuario" class="editor-perfil">
      <header class="cabecera-gestion justify-start">
        <q-btn flat round icon="arrow_back" aria-label="Volver" @click="enrutador.back()" />
        <h1 class="titulo-pagina">Editar perfil</h1>
      </header>

      <q-form class="formulario-perfil" @submit="guardarPerfil">
        <div class="imagenes-perfil superficie-gestion">
        <section class="editor-portada">
          <img v-if="vistaPreviaPortada" :src="vistaPreviaPortada" alt="Vista previa de portada" />
          <div v-else class="portada-predeterminada"><q-icon name="landscape" /></div>
          <div class="acciones-portada">
            <q-btn
              outline
              color="primary"
              no-caps
              icon="image"
              label="Cambiar portada"
              @click="entradaPortada?.click()"
            />
            <q-btn
              v-if="vistaPreviaPortada"
              flat
              color="negative"
              no-caps
              icon="delete_outline"
              label="Quitar"
              @click="quitarPortada"
            />
          </div>
        </section>
        <input
          ref="entradaPortada"
          class="entrada-foto"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          @change="seleccionarPortada"
        />
        <button
          class="foto-perfil"
          type="button"
          aria-label="Cambiar foto"
          @click="entradaFoto?.click()"
        >
          <avatar-usuario :nombre="nombre || usuario.nombre" :url="vistaPrevia" tamano="92px" />
          <span><q-icon name="photo_camera" /> Cambiar foto</span>
        </button>
        <input
          ref="entradaFoto"
          class="entrada-foto"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          @change="seleccionarFoto"
        />
        </div>
        <div class="datos-perfil superficie-gestion">
        <q-input
          v-model="nombre"
          class="campo-formulario"
          label="Nombre"
          outlined
          lazy-rules
          :rules="[(v) => Boolean(v.trim()) || 'El nombre es obligatorio.']"
        />
        <q-input
          v-model="biografia"
          class="campo-formulario"
          type="textarea"
          autogrow
          counter
          maxlength="300"
          label="Biografía"
          hint="Una presentación breve para tu perfil público."
          outlined
        />
        <q-input
          v-model="ubicacion"
          class="campo-formulario"
          label="Ubicación"
          outlined
          lazy-rules
          :rules="[(v) => Boolean(v.trim()) || 'La ubicación es obligatoria.']"
        />
        <q-btn
          class="boton-principal"
          color="primary"
          label="Guardar cambios"
          type="submit"
          unelevated
          :loading="guardando"
        />
        </div>
      </q-form>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import AvatarUsuario from 'components/AvatarUsuario.vue';
import { actualizarPerfil } from 'src/services/servicioPerfil';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { useTiendaAutenticacion } from 'src/stores/tiendaAutenticacion';
import { useQuasar } from 'quasar';

const enrutador = useRouter();
const autenticacion = useTiendaAutenticacion();
const usuario = computed(() => autenticacion.usuario);
const nombre = ref(usuario.value?.nombre ?? '');
const ubicacion = ref(usuario.value?.ubicacion ?? 'Comarapa');
const biografia = ref(usuario.value?.biografia ?? '');
const vistaPrevia = ref<string | null>(usuario.value?.url_foto_perfil ?? null);
const vistaPreviaPortada = ref<string | null>(usuario.value?.url_foto_portada ?? null);
const entradaFoto = ref<HTMLInputElement | null>(null);
const entradaPortada = ref<HTMLInputElement | null>(null);
const guardando = ref(false);
const foto = ref<File>();
const portada = ref<File>();
const eliminarPortada = ref(false);
const q = useQuasar();

function seleccionarFoto(evento: Event): void {
  const archivo = (evento.target as HTMLInputElement).files?.[0];
  if (!archivo) return;
  if (archivo.size > 5 * 1024 * 1024) return;
  foto.value = archivo;

  const lector = new FileReader();
  lector.addEventListener('load', () => {
    vistaPrevia.value = typeof lector.result === 'string' ? lector.result : null;
  });
  lector.readAsDataURL(archivo);
}

function seleccionarPortada(evento: Event): void {
  const archivo = (evento.target as HTMLInputElement).files?.[0];
  if (!archivo || archivo.size > 5 * 1024 * 1024) return;
  portada.value = archivo;
  eliminarPortada.value = false;
  const lector = new FileReader();
  lector.addEventListener('load', () => {
    vistaPreviaPortada.value = typeof lector.result === 'string' ? lector.result : null;
  });
  lector.readAsDataURL(archivo);
}
function quitarPortada(): void {
  portada.value = undefined;
  vistaPreviaPortada.value = null;
  eliminarPortada.value = true;
}

async function guardarPerfil(): Promise<void> {
  if (!usuario.value) return;
  guardando.value = true;
  try {
    const actualizado = await actualizarPerfil({
      nombre: nombre.value.trim(),
      ubicacion: ubicacion.value.trim(),
      biografia: biografia.value.trim(),
      ...(foto.value ? { foto: foto.value } : {}),
      ...(portada.value ? { portada: portada.value } : {}),
      ...(eliminarPortada.value ? { eliminarPortada: true } : {}),
    });
    autenticacion.actualizarUsuario(actualizado);
    await enrutador.replace({ name: 'perfil' });
  } catch (error) {
    q.notify({ type: 'negative', message: obtenerMensajeError(error) });
  } finally {
    guardando.value = false;
  }
}
</script>

<style scoped lang="scss">
.editor-perfil { width: min(100%, 68rem); margin-inline: auto; }
.imagenes-perfil, .datos-perfil { display: grid; align-content: start; gap: .875rem; padding: var(--espacio-panel); min-width: 0; }
@media (min-width: 52rem) {
  .formulario-perfil { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; }
}
.formulario-perfil {
  display: grid;
  gap: 18px;
}
.editor-portada {
  display: grid;
  gap: 12px;
}
.editor-portada > img,
.portada-predeterminada {
  width: 100%;
  height: clamp(150px, 30vw, 230px);
  border-radius: 18px;
  object-fit: cover;
}
.portada-predeterminada {
  display: grid;
  color: #409951;
  background: linear-gradient(135deg, #edf3eb, #9bdf9d);
  font-size: 54px;
  place-items: center;
}
.acciones-portada {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.foto-perfil {
  display: grid;
  gap: 10px;
  justify-self: center;
  padding: 8px;
  border: 0;
  background: transparent;
  color: var(--verde-principal);
  cursor: pointer;
  place-items: center;
}
.foto-perfil span {
  font-size: 0.82rem;
  font-weight: 500;
}
.entrada-foto {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
</style>
