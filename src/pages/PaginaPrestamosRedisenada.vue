<template>
  <q-page class="prestamos"
    ><section class="hero-prestamo">
      <div>
        <span class="sobrelinea">SOLICITUD PRIVADA</span>
        <h1>Un respaldo cuando lo necesitas</h1>
        <p>
          Solicita una evaluación dejando un objeto como garantía. Solo el equipo administrativo
          podrá revisar tus datos.
        </p>
        <div class="confianza">
          <span><q-icon name="lock" /> Información privada</span
          ><span><q-icon name="verified_user" /> Revisión administrativa</span>
        </div>
      </div>
      <button v-if="!solicitudEnviada" type="button" @click="irFormulario">
         <q-icon name="request_quote" /><strong>Solicitar ahora</strong><span>Completa tu solicitud</span
        ><q-icon name="arrow_forward" />
      </button>
    </section>
    <section v-if="solicitudEnviada" ref="confirmacion" tabindex="-1" class="q-pa-lg q-mt-md">
       <h2 class="titulo-confirmacion">¡Solicitud enviada!</h2>
       <p>Tu solicitud fue enviada correctamente. Nuestro equipo revisará la información y se comunicará contigo.</p>
      <div class="row q-gutter-sm">
         <q-btn color="primary" unelevated no-caps label="Ver mi solicitud" :to="{ name: 'ordenes', query: { tab: 'solicitudes', tipo: 'prestamos', solicitud: solicitudEnviada } }" />
        <q-btn flat no-caps label="Volver al inicio" :to="{ name: 'inicio' }" />
      </div>
    </section>
    <section v-else ref="formulario" class="contenido-prestamo">
      <div class="pasos">
        <span class="sobrelinea">¿CÓMO FUNCIONA?</span>
        <h2>Una solicitud sencilla</h2>
        <ol>
          <li>
            <b>1</b>
            <div>
              <strong>Completa tus datos</strong><span>Nombre, ciudad, monto y garantía.</span>
            </div>
          </li>
          <li>
            <b>2</b>
            <div>
              <strong>Revisamos tu solicitud</strong
              ><span>Un administrador evalúa la información.</span>
            </div>
          </li>
          <li>
            <b>3</b>
            <div>
              <strong>Recibe una respuesta</strong
              ><span>Te notificaremos dentro de la aplicación.</span>
            </div>
          </li>
        </ol>
      </div>
      <q-card flat bordered class="tarjeta-solicitud"
        ><q-card-section
          ><div class="titulo-form">
            <q-avatar color="green-1" text-color="primary" icon="description" />
            <div>
              <h2>Nueva solicitud</h2>
               <p>Usa tus datos actuales. Puedes corregirlos antes de enviar.</p>
            </div>
          </div>
          <q-form class="column q-gutter-md" @submit="enviar"
            ><q-input v-model="nombre" outlined lazy-rules maxlength="150" autocomplete="name" label="Nombre completo" :rules="[requerido]"
              ><template #prepend><q-icon name="person_outline" /></template></q-input
             ><q-input v-model="ciudad" outlined lazy-rules maxlength="120" label="Localidad" :rules="[requerido]"
              ><template #prepend><q-icon name="location_on" /></template></q-input
            ><q-input
               v-model.number="monto"
               outlined
               lazy-rules
               type="number"
               min="0.01"
               step="0.01"
              prefix="Bs"
              label="Cantidad que necesita"
              :rules="[(v) => Number(v) > 0 || 'Ingresa un monto válido']"
              ><template #prepend><q-icon name="payments" /></template></q-input
            ><div class="campos-preferencias">
              <q-select
                v-model="frecuenciaPago"
                outlined emit-value map-options
                label="¿Cada cuánto desea pagar?"
                :options="frecuencias"
                :rules="[requerido]"
              />
              <q-select
                v-model="formaPagoCapital"
                outlined emit-value map-options
                label="¿Cómo desea devolver el capital?"
                :options="formasPago"
                :rules="[requerido]"
              />
            </div
            ><q-input
               v-model="garantia"
               outlined
               lazy-rules
               maxlength="255"
               label="Objeto que dejará como garantía"
               hint="Por ejemplo: bicicleta, herramienta o instrumento"
               :rules="[requerido]" />
             <q-input v-model="descripcion" outlined type="textarea" autogrow maxlength="3000" label="Descripción del objeto" hint="Marca, modelo, estado y otras características" :rules="[requerido]" />
            <q-file
               v-model="imagenes"
               outlined
               lazy-rules
               multiple append clearable
               accept="image/jpeg,image/png,image/webp"
               :max-files="6"
               :max-file-size="5242880"
              label="Fotografías de la garantía (1 a 6)"
              hint="Cada fotografía puede pesar hasta 5 MB"
              :rules="[validarImagenes]"
               @update:model-value="actualizarVistasPrevias"
               @rejected="q.notify({ type: 'negative', message: 'Usa hasta seis fotos JPG, PNG o WebP de hasta 5 MB.' })"
            >
              <template #prepend><q-icon name="add_photo_alternate" /></template>
            </q-file>
            <div v-if="vistasPrevias.length" class="vistas-garantia">
               <div
                 v-for="(vista, indice) in vistasPrevias"
                 :key="vista"
                 class="vista-garantia"
               >
                 <q-img :src="vista" :alt="`Fotografía ${indice + 1} de la garantía`" ratio="1" fit="cover" />
                 <q-btn round dense color="dark" icon="close" type="button" :aria-label="`Quitar fotografía ${indice + 1}`" @click="quitarImagen(indice)" />
               </div>
            </div>
            <q-btn
              type="submit"
              color="primary"
              icon="lock"
              label="Enviar solicitud privada"
              :loading="enviando"
              unelevated /></q-form></q-card-section
      ></q-card>
    </section>
    </q-page
  >
</template>
<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref } from 'vue';
import { useQuasar } from 'quasar';
import { crearSolicitudPrestamo } from 'src/services/servicioServiciosEspeciales';
import { obtenerErrorPrestamo } from 'src/services/servicioPrestamos';
import { useTiendaAutenticacion } from 'src/stores/tiendaAutenticacion';
const auth = useTiendaAutenticacion(),
  q = useQuasar(),
  formulario = ref<HTMLElement | null>(null),
  nombre = ref(auth.usuario?.nombre ?? ''),
  ciudad = ref(auth.usuario?.ubicacion ?? 'Comarapa'),
  monto = ref<number | null>(null),
  frecuenciaPago = ref('mensual'),
  formaPagoCapital = ref('capital_e_interes'),
  garantia = ref(''),
  descripcion = ref(''),
  imagenes = ref<File[]>([]),
  vistasPrevias = ref<string[]>([]),
  enviando = ref(false),
  requerido = (v: string) => !!v?.trim() || 'Campo obligatorio';
const solicitudEnviada = ref<number | null>(null);
const frecuencias = [
  { label: 'Mensualmente', value: 'mensual' },
  { label: 'Cada tres meses', value: 'trimestral' },
  { label: 'Un solo pago', value: 'pago_unico' },
];
const formasPago = [
  { label: 'Capital e interés en cada pago', value: 'capital_e_interes' },
  { label: 'Solo intereses y el capital al final', value: 'solo_interes_y_capital_final' },
];
const confirmacion = ref<HTMLElement | null>(null);
const validarImagenes = (archivos: File[] | null) => {
  if (!archivos?.length) return 'Agrega al menos una fotografía de la garantía';
  if (archivos.length > 6) return 'Puedes agregar como máximo 6 fotografías';
  if (archivos.some((archivo) => archivo.size > 5 * 1024 * 1024))
    return 'Cada fotografía puede pesar como máximo 5 MB';
  if (archivos.some(archivo => !['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type))) return 'Formato de fotografía no admitido';
  return true;
};
let claveCreacion: string | undefined;
function actualizarVistasPrevias(archivos: File[] | null) {
  vistasPrevias.value.forEach((url) => URL.revokeObjectURL(url));
  vistasPrevias.value = (archivos ?? []).slice(0, 6).map((archivo) => URL.createObjectURL(archivo));
}
function quitarImagen(indice: number) {
  imagenes.value = (imagenes.value ?? []).filter((_, posicion) => posicion !== indice);
  actualizarVistasPrevias(imagenes.value);
}
function irFormulario() {
  formulario.value?.scrollIntoView({ behavior: 'smooth' });
}
async function enviar() {
  if (enviando.value || !monto.value || validarImagenes(imagenes.value) !== true) return;
  enviando.value = true;
  try {
    const datos = new FormData();
    claveCreacion ??= crypto.randomUUID();
    datos.append('clave_creacion', claveCreacion);
    datos.append('nombre', nombre.value);
    datos.append('ciudad', ciudad.value);
    datos.append('monto_solicitado', String(monto.value));
    datos.append('frecuencia_pago', frecuenciaPago.value);
    datos.append('forma_pago_capital', formaPagoCapital.value);
     datos.append('objeto_garantia', garantia.value);
     datos.append('descripcion_garantia', descripcion.value);
    imagenes.value.slice(0, 6).forEach((imagen) => datos.append('imagenes[]', imagen));
    const solicitud = await crearSolicitudPrestamo(datos);
    solicitudEnviada.value = solicitud.id;
    actualizarVistasPrevias([]);
    await nextTick();
    confirmacion.value?.focus();
  } catch (e) {
    q.notify({ type: 'negative', message: obtenerErrorPrestamo(e) });
  } finally {
    enviando.value = false;
  }
}
onBeforeUnmount(() => actualizarVistasPrevias([]));
</script>
<style scoped lang="scss">
.titulo-confirmacion { font-size: var(--tam-titulo-seccion); line-height: 1.35; color: var(--azul-marino); }
.vista-garantia { position: relative; }
.vista-garantia .q-btn { position: absolute; top: 4px; right: 4px; min-width: 44px; min-height: 44px; }
.lista-prestamos .solicitud-destacada { background: var(--superficie-suave); }
.prestamos {
  width: min(100%, 1100px);
  margin: auto;
  padding: 20px clamp(14px, 3vw, 32px) 110px;
}
.hero-prestamo {
  display: grid;
  grid-template-columns: 1fr 280px;
  gap: 28px;
  align-items: center;
  padding: clamp(1rem, 3vw, 2rem);
  border-radius: var(--radio-medio);
  background: linear-gradient(135deg, var(--marca-institucional), var(--indicador-verde));
  color: var(--sobre-marca);
  box-shadow: var(--sombra-panel);
}
.sobrelinea {
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.11em;
}
.hero-prestamo .sobrelinea {
  color: #b9ddb9;
}
.hero-prestamo h1 {
  max-width: 620px;
  margin: 8px 0;
  font-size: var(--tam-titulo-pagina);
  line-height: var(--interlinea-titulo);
}
.hero-prestamo p {
  max-width: 650px;
  color: #e2f1e7;
  font-size: 1.02rem;
}
.confianza {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 20px;
  font-size: 0.82rem;
}
.hero-prestamo button {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 4px 10px;
  align-items: center;
  padding: 24px;
  border: 0;
  border-radius: 22px;
  background: var(--fondo);
  color: var(--texto-principal);
  text-align: left;
  cursor: pointer;
}
.hero-prestamo button > .q-icon:first-child {
  grid-row: 1/3;
  font-size: 38px;
  color: var(--verde-principal);
}
.hero-prestamo button > span {
  color: var(--texto-secundario);
}
.contenido-prestamo {
  display: grid;
  grid-template-columns: 0.8fr 1.2fr;
  gap: 34px;
  align-items: start;
  padding-top: 42px;
}
.campos-preferencias { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.pasos h2,
.historial h2 {
  margin: 4px 0 18px;
  font-size: var(--tam-titulo-seccion);
}
.pasos ol {
  display: grid;
  gap: 18px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.pasos li {
  display: flex;
  gap: 12px;
}
.pasos li > b {
  display: grid;
  flex: 0 0 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--panel-verde);
  color: var(--verde-principal);
  place-items: center;
}
.pasos strong,
.pasos span {
  display: block;
}
.pasos span {
  margin-top: 3px;
  color: var(--texto-secundario);
  font-size: 0.85rem;
}
.tarjeta-solicitud {
  border-radius: var(--radio-panel);
  background: var(--fondo);
  box-shadow: var(--sombra-suave);
}
.tarjeta-solicitud .q-card__section {
  padding: clamp(20px, 4vw, 34px);
}
.vistas-garantia,
.imagenes-historial {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(76px, 1fr));
  gap: 8px;
}
.vistas-garantia .q-img,
.imagenes-historial .q-img,
.imagenes-historial .imagen-privada {
  overflow: hidden;
  border-radius: 12px;
  aspect-ratio: 1;
}
.imagenes-historial {
  max-width: 440px;
  margin-top: 8px;
}
.titulo-form {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 22px;
}
.titulo-form h2,
.titulo-form p {
  margin: 0;
}
.titulo-form h2 {
  font-size: var(--tam-titulo-seccion);
  line-height: 1.2;
}
.titulo-form p {
  color: var(--texto-secundario);
  font-size: 0.82rem;
}
.historial {
  margin-top: 42px;
}
.lista-prestamos {
  display: grid;
  gap: 10px;
}
.lista-prestamos article {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  padding: 16px;
  border: 1px solid var(--borde);
  border-radius: 16px;
  background: var(--fondo);
}
.lista-prestamos .datos {
  display: grid;
  flex: 1;
  gap: 3px;
}
.lista-prestamos .datos > strong {
  color: var(--verde-principal);
  font-size: 1.2rem;
}
.lista-prestamos .datos > span,
.lista-prestamos small {
  color: var(--texto-secundario);
}
.lista-prestamos p {
  margin: 7px 0 0;
  padding: 9px;
  border-radius: 9px;
  background: #edf7ef;
}
.sin-solicitudes {
  display: grid;
  gap: 8px;
  padding: 42px;
  border: 1px dashed var(--borde);
  border-radius: 18px;
  text-align: center;
  place-items: center;
}
.sin-solicitudes .q-icon {
  font-size: 48px;
  color: var(--verde-secundario);
}
@media (max-width: 760px) {
  .hero-prestamo {
    grid-template-columns: 1fr;
  }
  .contenido-prestamo {
    grid-template-columns: 1fr;
  }
  .campos-preferencias { grid-template-columns: 1fr; }
  .hero-prestamo button {
    width: 100%;
  }
}
@media (max-width: 430px) {
  .confianza {
    display: grid;
  }
  .hero-prestamo {
    padding: 26px 20px;
  }
  .lista-prestamos article {
    flex-wrap: wrap;
  }
  .lista-prestamos .q-badge {
    margin-left: 58px;
  }
}
</style>
