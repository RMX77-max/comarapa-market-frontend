<template>
  <aside class="panel-inmueble">
    <q-img v-if="conversacion.producto.url_imagen" :src="conversacion.producto.url_imagen" ratio="1.55" />
    <div class="panel-inmueble__contenido">
      <span>INMUEBLE CONSULTADO</span>
      <h2>{{ conversacion.producto.titulo }}</h2>
      <strong>Bs {{ formato(conversacion.producto.precio) }}</strong>
      <p><q-icon name="place" /> {{ conversacion.producto.ubicacion }}</p>
      <p class="descripcion">{{ conversacion.producto.descripcion }}</p>
      <div v-if="conversacion.inmueble" class="datos">
        <div><small>Operación</small><b>{{ conversacion.inmueble.tipo_operacion }}</b></div>
        <div><small>Tipo</small><b>{{ conversacion.inmueble.tipo_inmueble }}</b></div>
        <div v-if="conversacion.inmueble.precio_solicitado"><small>Precio propietario</small><b>Bs {{ formato(conversacion.inmueble.precio_solicitado) }}</b></div>
      </div>
      <q-btn v-if="puedeCerrar" color="primary" icon="handshake" label="Cerrar trato" no-caps unelevated @click="abrirCierre" />
      <q-badge v-else-if="tratoCerrado || estadoInmueble === 'cerrado'" color="blue-grey" label="Trato cerrado" />
    </div>

    <q-dialog v-model="dialogo" :persistent="guardando">
      <q-card class="dialogo-cierre">
        <q-card-section><h3>Registrar cierre del inmueble</h3><p>Confirma el resultado y el precio acordado.</p></q-card-section>
        <q-card-section class="campos">
          <div>Resultado: <strong>{{ resultado?.etiqueta }}</strong></div>
          <div>Interesado: {{ conversacion.otra_persona.nombre }}</div>
          <q-input v-if="resultado?.valor === 'vendido'" v-model.number="precio" outlined type="number" min="0.01" step="0.01" prefix="Bs" label="Precio final" :disable="guardando" />
          <q-input v-model="observacion" outlined autogrow type="textarea" maxlength="3000" label="Observación para el propietario (opcional)" :disable="guardando" />
        </q-card-section>
        <q-card-actions align="right"><q-btn v-close-popup flat label="Cancelar" :disable="guardando" /><q-btn color="primary" label="Confirmar cierre" unelevated :disable="!puedeConfirmar" :loading="guardando" @click="cerrar" /></q-card-actions>
      </q-card>
    </q-dialog>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQuasar } from 'quasar';
import type { Conversacion } from 'src/models/Conversacion';
import { revisarInmueble } from 'src/services/servicioServiciosEspeciales';
import { obtenerMensajeError } from 'src/services/servicioApi';

const props = defineProps<{ conversacion: Conversacion; esAdministrador: boolean }>();
const emit = defineEmits<{ actualizada: [] }>();
const q = useQuasar();
const dialogo = ref(false);
const guardando = ref(false);
const tratoCerrado = ref(false);
const precio = ref<number | null>(null);
const observacion = ref('');
const estadoInmueble = computed(() => props.conversacion.inmueble?.estado ?? String(props.conversacion.producto.estado));
const resultados = {
  venta: { etiqueta: 'Vendido', valor: 'vendido' },
  alquiler: { etiqueta: 'Alquilado', valor: 'alquilado' },
  anticretico: { etiqueta: 'Anticrético', valor: 'anticretico' },
} as const;
const resultado = computed(() => {
  const tipo = props.conversacion.inmueble?.tipo_operacion;
  return tipo === 'venta' || tipo === 'alquiler' || tipo === 'anticretico'
    ? resultados[tipo]
    : undefined;
});
const puedeCerrar = computed(() =>
  props.esAdministrador && estadoInmueble.value === 'aprobado' &&
  Boolean(resultado.value) && !tratoCerrado.value,
);
const puedeConfirmar = computed(() =>
  puedeCerrar.value && (resultado.value?.valor !== 'vendido' || Number(precio.value) > 0),
);
const formato = (valor:number) => new Intl.NumberFormat('es-BO',{maximumFractionDigits:2}).format(valor);
function abrirCierre() {
  precio.value = props.conversacion.producto.precio;
  observacion.value = '';
  dialogo.value = true;
}
async function cerrar() {
  const id = props.conversacion.inmueble?.id;
  const resultadoCierre = resultado.value?.valor;
  if (!id || !resultadoCierre || !puedeConfirmar.value || guardando.value) return;
  guardando.value = true;
  try {
    await revisarInmueble(id, {
      estado: 'cerrado',
      resultado_cierre: resultadoCierre,
      precio_cierre: resultadoCierre === 'vendido' ? precio.value : null,
      conversacion_cierre_id: props.conversacion.id,
      motivo_revision: observacion.value.trim() || null,
    });
    tratoCerrado.value = true;
    dialogo.value=false;
    q.notify({type:'positive',message:'Trato registrado y propietario notificado.'});
    emit('actualizada');
  } catch(e) {
    q.notify({type:'negative',message:obtenerMensajeError(e)});
    emit('actualizada');
  }
  finally { guardando.value=false; }
}
</script>

<style scoped lang="scss">
.panel-inmueble{height:100%;overflow-y:auto;border-left:1px solid var(--borde);background:var(--fondo);}.panel-inmueble__contenido{display:grid;gap:10px;padding:16px}.panel-inmueble span{color:var(--verde-principal);font-size:.68rem;font-weight:800;letter-spacing:.08em}.panel-inmueble h2{margin:0;color:var(--texto-principal);font-size:1.2rem}.panel-inmueble strong{color:var(--verde-principal);font-size:1.25rem}.panel-inmueble p{margin:0;color:var(--texto-secundario)}.descripcion{line-height:1.5}.datos{display:grid;grid-template-columns:1fr 1fr;gap:8px}.datos div{display:grid;padding:10px;border:1px solid var(--borde);border-radius:12px}.datos small{color:var(--texto-secundario)}.dialogo-cierre{width:min(92vw,480px)}.dialogo-cierre h3{margin:0}.dialogo-cierre p{color:var(--texto-secundario)}.campos{display:grid;gap:12px}
</style>
