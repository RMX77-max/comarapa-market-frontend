<template>
  <section class="q-pa-sm">
     <p><strong>{{ ultima?.resultado === 'no_disponible' ? 'No disponible' : ultima?.vigente ? 'Disponibilidad confirmada' : 'Pendiente de verificar' }}</strong></p>
     <small v-if="ultima">{{ horaSolicitud.format(new Date(ultima.registrado_en)) }}<template v-if="ultima.canal !== 'no_registrado'"> · {{ ultima.canal }}</template><template v-if="ultima.observacion"> · {{ ultima.observacion }}</template></small>
    <div class="row items-center q-gutter-xs">
      <contacto-whatsapp compacto :telefono="conversacion.vendedor?.telefono" etiqueta="Consultar al vendedor"
        :destinatario="conversacion.vendedor?.nombre"
        :mensaje="`Hola, ${conversacion.vendedor?.nombre ?? ''}. Somos Comarapa Market. Tenemos un cliente interesado en ${conversacion.producto.titulo}. ¿Sigue disponible en las condiciones publicadas?`" />
      <q-btn flat no-caps label="Registrar verificación" @click="abierto = true" />
    </div>
    <q-banner v-if="error" class="text-negative" role="alert">{{ error }}</q-banner>
  </section>
  <dialogo-detalle-solicitud v-if="abierto" id-titulo="verificar-disponibilidad" titulo="Verificar disponibilidad" tamano="pequeno"
    :ocupado="guardando" @cerrar="abierto = false">
    <p>¿El propietario confirmó que todavía tiene disponible el producto?</p>
    <q-checkbox v-model="retirar" label="Si no está disponible, retirar del catálogo" />
    <q-banner v-if="error" class="text-negative" role="alert">{{ error }}</q-banner>
    <template #acciones>
      <q-btn flat no-caps label="No está disponible" :disable="guardando" @click="guardar('no_disponible')" />
      <q-btn color="primary" no-caps label="Sí, está disponible" :disable="guardando" @click="guardar('confirmada')" />
    </template>
  </dialogo-detalle-solicitud>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import type { Conversacion } from 'src/models/Conversacion';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { consultarDisponibilidad, type VerificacionDisponibilidad } from 'src/services/servicioOperaciones';
import { horaSolicitud } from 'src/utils/presentacionSolicitud';
import ContactoWhatsapp from './ContactoWhatsapp.vue';
import DialogoDetalleSolicitud from './DialogoDetalleSolicitud.vue';

const props = defineProps<{ conversacion: Conversacion }>();
const emit = defineEmits<{ confirmado: [boolean]; actualizada: [] }>();
const ultima = ref<VerificacionDisponibilidad>();
const abierto = ref(false);
const guardando = ref(false);
const error = ref('');
const retirar = ref(false);

watch(() => props.conversacion.id, async (id, _, cancelar) => {
  let vigente = true;
  cancelar(() => { vigente = false; });
  ultima.value = undefined;
  error.value = '';
  emit('confirmado', false);
  try {
    const [registro] = await consultarDisponibilidad(id);
    if (!vigente) return;
    ultima.value = registro;
    emit('confirmado', registro?.vigente === true);
  } catch (causa) {
    if (vigente) error.value = obtenerMensajeError(causa);
  }
}, { immediate: true });

async function guardar(resultado: VerificacionDisponibilidad['resultado']) {
  if (guardando.value) return;
  guardando.value = true;
  error.value = '';
  try {
    const [registro] = await consultarDisponibilidad(props.conversacion.id, {
      resultado, retirar: resultado === 'no_disponible' && retirar.value,
    });
    ultima.value = registro;
    emit('confirmado', registro?.vigente === true);
    emit('actualizada');
    abierto.value = false;
    retirar.value = false;
  } catch (causa) {
    error.value = obtenerMensajeError(causa);
  } finally {
    guardando.value = false;
  }
}
</script>
