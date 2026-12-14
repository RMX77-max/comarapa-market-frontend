<template>
  <dialogo-detalle-solicitud id-titulo="titulo-evento-prestamo" :titulo="titulo" :tamano="accion === 'condiciones' ? 'grande' : 'mediano'" :ocupado="guardando" @cerrar="emit('cerrar')">
    <q-form id="form-evento-prestamo" class="form-prestamo" @submit="guardar">
      <div v-if="p && ['pagar', 'devolver_garantia'].includes(accion)">
        <strong>{{ p.solicitante }} · {{ p.codigo }}</strong>
        <template v-if="accion === 'pagar'">
           <div class="dato-financiero tono-ambar q-mt-sm"><span>Saldo pendiente</span><strong class="block">{{ importePrestamo(p.total_pendiente) }}</strong></div>
          <p v-if="proxima">Cuota: {{ importePrestamo(proxima.capital_pendiente + proxima.interes_pendiente) }} · {{ fechaVencimiento(proxima.vence_el) }}</p>
        </template>
        <p v-else>Garantía: {{ p.garantia?.objeto ?? p.garantia_acordada }}</p>
      </div>
      <template v-if="accion === 'condiciones'">
        <div class="campos-prestamo">
          <q-input v-model="capital" outlined label="Capital acordado (Bs)" inputmode="decimal" />
          <q-input v-model="interes" outlined label="Interés acordado (Bs)" inputmode="decimal" />
          <q-select v-model="modalidad" outlined label="Devolución" :options="modalidades" emit-value map-options />
          <q-input v-model="garantiaAcordada" outlined label="Garantía acordada" maxlength="255" />
        </div>
        <q-input v-model="condiciones" outlined type="textarea" autogrow label="Condiciones y observaciones del acuerdo" maxlength="3000" />
        <q-expansion-item label="Porcentaje negociado (opcional)" icon="percent">
          <div class="campos-prestamo q-pt-sm">
            <q-input v-model="porcentaje" outlined label="Porcentaje" inputmode="decimal" />
            <q-input v-model="base" outlined label="Base de cálculo" />
            <q-input v-model="periodicidad" outlined label="Periodicidad" />
          </div>
        </q-expansion-item>
        <q-checkbox v-model="anticipos" label="El acuerdo permite pagos anticipados" />
        <h3>Obligaciones acordadas</h3>
        <p>Indica importes en bolivianos. El capital y el interés de las obligaciones deben sumar los importes del acuerdo.</p>
        <div v-for="(cuota, i) in plan" :key="cuota.clave" class="obligacion-prestamo">
          <strong>Obligación {{ i + 1 }}</strong>
          <div class="campos-prestamo">
            <q-input v-model="cuota.vence_el" outlined type="date" stack-label label="Vencimiento" />
            <q-input v-if="modalidad === 'cuotas'" v-model="cuota.capital" outlined label="Capital (Bs)" inputmode="decimal" />
            <q-input v-if="modalidad === 'cuotas'" v-model="cuota.interes" outlined label="Interés (Bs)" inputmode="decimal" />
          </div>
          <q-btn v-if="modalidad === 'cuotas' && plan.length > 2" flat no-caps label="Quitar obligación" @click="plan.splice(i, 1)" />
        </div>
        <q-btn v-if="modalidad === 'cuotas' && plan.length < 120" flat no-caps color="primary" label="Añadir obligación" @click="agregarCuota" />
        <template v-if="p?.aceptado_en || p?.garantia">
          <p>La corrección exige nueva comunicación y aceptación antes de registrar la entrega.</p>
          <q-input v-model="motivo" outlined type="textarea" label="Motivo de la corrección" maxlength="1500" />
        </template>
      </template>
      <template v-if="recibeGarantia">
        <q-input v-model="objeto" outlined label="Objeto recibido" maxlength="255" />
        <q-input v-model="descripcion" outlined type="textarea" autogrow label="Descripción del objeto" maxlength="3000" />
        <div class="campos-prestamo">
          <q-input v-model="serie" outlined label="Número de serie (opcional)" />
          <q-input v-model="conservacion" outlined label="Estado de conservación" />
          <q-input v-model="custodia" outlined label="Ubicación interna (opcional)" />
        </div>
        <q-file v-model="fotos" outlined multiple append use-chips clearable accept="image/jpeg,image/png,image/webp" :max-files="6" :max-file-size="5242880" label="Fotografías de recepción" @rejected="archivoRechazado" />
      </template>
       <q-input v-if="requiereFecha" v-model="fecha" outlined type="datetime-local" stack-label :label="recibeGarantia ? 'Fecha de recepción · Bolivia' : 'Fecha real · Bolivia'" />
      <q-input v-if="accion === 'formalizar'" v-model="fechaEntrega" outlined type="datetime-local" stack-label label="Fecha de entrega de dinero · Bolivia" />
      <div v-if="mueveDinero" class="campos-prestamo">
         <q-input v-model="importe" outlined :label="accion === 'pagar' ? 'Importe recibido (Bs)' : 'Importe real (Bs)'" inputmode="decimal" />
         <q-select v-model="metodo" outlined :label="accion === 'pagar' ? 'Método de pago' : 'Método externo'" :options="METODOS_PRESTAMO" emit-value map-options />
      </div>
       <p v-if="accion === 'pagar' && saldoNuevo !== null"><strong>Nuevo saldo: {{ importePrestamo(saldoNuevo) }}</strong></p>
        <q-expansion-item v-if="accion === 'pagar' && p && !p.imputacion_automatica" label="Distribución del acuerdo anterior" default-opened>
          <p>Indica cuánto se aplicó a capital e interés en cada cuota. Deja en blanco las cuotas que no corresponden.</p>
          <div v-for="cuota in cuotasPendientes" :key="cuota.id" class="obligacion-prestamo">
            <strong>{{ fechaVencimiento(cuota.vence_el) }} · {{ importePrestamo(cuota.capital_pendiente + cuota.interes_pendiente) }} pendientes</strong>
            <div class="campos-prestamo">
              <q-input v-model="imputaciones[cuota.id]!.capital" outlined :label="`Capital · máx. ${importePrestamo(cuota.capital_pendiente)}`" inputmode="decimal" />
              <q-input v-model="imputaciones[cuota.id]!.interes" outlined :label="`Interés · máx. ${importePrestamo(cuota.interes_pendiente)}`" inputmode="decimal" />
            </div>
          </div>
       </q-expansion-item>
       <p v-if="accion === 'devolver_garantia'">Recibe la garantía: <strong>{{ receptor }}</strong></p>
       <q-input v-else-if="accion === 'resolver_sin_desembolso'" v-model="receptor" outlined label="Persona autorizada que recibió el bien" />
      <q-select v-if="accion === 'revertir_pago'" v-model="eventoId" outlined emit-value map-options :options="pagosReversibles" label="Pago que se corrige" />
      <template v-if="accion === 'reprogramar'">
        <q-select v-model="cuotaId" outlined emit-value map-options :options="cuotasPendientes.map(c => ({ label: `${fechaVencimiento(c.vence_el)} · #${c.id}`, value: c.id }))" label="Cuota pendiente" />
        <q-input v-model="vencimiento" outlined type="date" stack-label label="Nuevo vencimiento acordado" />
      </template>
      <q-input v-if="['cancelar', 'revertir_pago', 'reprogramar'].includes(accion)" v-model="motivo" outlined type="textarea" autogrow label="Motivo" maxlength="1500" />
       <q-input v-else-if="!['condiciones', 'pagar', 'devolver_garantia'].includes(accion)" v-model="observacion" outlined type="textarea" autogrow label="Observaciones (opcional)" maxlength="1500" />
        <q-file v-if="mostrarDocumento" v-model="documento" outlined clearable accept="application/pdf,image/jpeg,image/png,image/webp" :max-file-size="6291456" :label="accion === 'formalizar' ? 'Constancia de recepción de garantía' : accion === 'pagar' ? 'Comprobante del pago' : 'Constancia o comprobante'" @rejected="archivoRechazado" />
       <p v-if="requiereComprobante">Al registrar el pago, confirmas que verificaste el abono en la cuenta bancaria.</p>
      <q-file v-if="accion === 'formalizar'" v-model="constanciaEntrega" outlined clearable accept="application/pdf,image/jpeg,image/png,image/webp" :max-file-size="6291456" label="Constancia de entrega de dinero" @rejected="archivoRechazado" />
        <template v-if="!['condiciones', 'pagar', 'devolver_garantia'].includes(accion)">
        <q-checkbox v-if="accion === 'formalizar'" v-model="garantiaConfirmada" label="Confirmo que el bien fue recibido físicamente" />
        <q-checkbox v-if="accion === 'formalizar'" v-model="entregaConfirmada" label="Confirmo que el dinero fue entregado fuera de la plataforma" />
         <q-checkbox v-model="confirmado" :label="accion === 'devolver_garantia' ? 'Confirmo que la garantía ya fue devuelta' : mueveDinero ? 'Confirmo que este registro refleja un hecho externo' : 'Confirmo este registro'" />
       </template>
      <q-banner v-if="error" class="text-negative" role="alert">{{ error }}</q-banner>
    </q-form>
    <template #acciones>
       <q-btn type="submit" form="form-evento-prestamo" unelevated no-caps color="primary" :label="accion === 'pagar' || accion === 'devolver_garantia' ? titulo : 'Guardar registro'" :loading="guardando" />
    </template>
  </dialogo-detalle-solicitud>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import DialogoDetalleSolicitud from './DialogoDetalleSolicitud.vue';
import type { Prestamo } from 'src/services/servicioPrestamos';
import type { SolicitudPrestamo } from 'src/services/servicioServiciosEspeciales';
import { centavosPrestamo, decimalPrestamo, fechaVencimiento, guardarCondiciones, importePrestamo, METODOS_PRESTAMO, montoParaApi, obtenerErrorPrestamo, registrarEventoPrestamo } from 'src/services/servicioPrestamos';

const props = defineProps<{ accion: string; titulo: string; prestamo: Prestamo | null; solicitud?: SolicitudPrestamo | undefined }>();
const emit = defineEmits<{ cerrar: []; guardado: [] }>();
const p = props.prestamo;
const clave = crypto.randomUUID();
const modalidades = [{ label: 'Pago único', value: 'unico' }, { label: 'Cuotas', value: 'cuotas' }];
const capital = ref(p ? decimalPrestamo(p.capital) : String(props.solicitud?.monto_solicitado ?? ''));
const interes = ref(p ? decimalPrestamo(p.interes) : '');
const condiciones = ref(p?.condiciones ?? '');
const porcentaje = ref(p?.porcentaje ?? '');
const base = ref(p?.base_calculo ?? '');
const periodicidad = ref(p?.periodicidad ?? '');
const modalidad = ref(p?.modalidad ?? 'unico');
const anticipos = ref(p?.permite_anticipos ?? false);
const garantiaAcordada = ref(p?.garantia_acordada ?? props.solicitud?.objeto_garantia ?? '');
const plan = ref((p?.cuotas ?? []).map(c => ({ clave: crypto.randomUUID(), vence_el: c.vence_el, capital: decimalPrestamo(c.capital), interes: decimalPrestamo(c.interes) })));
function agregarCuota() {
  plan.value.push({ clave: crypto.randomUUID(), vence_el: '', capital: '', interes: '' });
}
if (!plan.value.length) agregarCuota();
watch(modalidad, valor => {
  if (valor === 'unico') plan.value.splice(1);
  else if (plan.value.length === 1) agregarCuota();
});
const objeto = ref(garantiaAcordada.value);
const descripcion = ref(props.solicitud?.descripcion_garantia ?? '');
const serie = ref('');
const conservacion = ref('');
const custodia = ref('');
const fecha = ref('');
const fechaEntrega = ref('');
const cuotasPendientes = (p?.cuotas ?? []).filter(c => c.capital_pendiente + c.interes_pendiente > 0);
const proxima = cuotasPendientes[0];
const importe = ref(props.accion === 'pagar' && proxima ? decimalPrestamo(proxima.capital_pendiente + proxima.interes_pendiente)
  : props.accion !== 'pagar' && p ? decimalPrestamo(p.capital) : '');
const metodo = ref('');
const requiereComprobante = computed(() => props.accion === 'pagar' && Boolean(metodo.value) && metodo.value !== 'efectivo');
const mostrarDocumento = computed(() => !['comunicar', 'cancelar'].includes(props.accion)
  && (props.accion !== 'pagar' || requiereComprobante.value)
  && (props.accion !== 'devolver_garantia' || !p?.imputacion_automatica));
const saldoNuevo = computed(() => {
  const pago = centavosPrestamo(importe.value);
  return p && pago > 0 && pago <= p.total_pendiente ? p.total_pendiente - pago : null;
});
const receptor = ref(p?.solicitante ?? '');
const observacion = ref('');
const motivo = ref('');
const documento = ref<File | null>(null);
const constanciaEntrega = ref<File | null>(null);
const fotos = ref<File[] | null>(null);
const confirmado = ref(false);
const garantiaConfirmada = ref(false);
const entregaConfirmada = ref(false);
const cuotaId = ref<number | null>(null);
const eventoId = ref<number | null>(null);
const vencimiento = ref('');
const guardando = ref(false);
const error = ref('');
const recibeGarantia = ['recibir_garantia', 'formalizar'].includes(props.accion);
const mueveDinero = ['entregar', 'formalizar', 'pagar'].includes(props.accion);
const requiereFecha = recibeGarantia || ['entregar', 'resolver_sin_desembolso', 'revertir_pago'].includes(props.accion);
const imputaciones = ref(Object.fromEntries(cuotasPendientes.map(c => [c.id, { capital: '', interes: '' }])));
const pagosReversibles = computed(() => (p?.eventos ?? [])
  .filter(e => e.tipo === 'pago_recibido' && !p?.eventos.some(r => r.revierte_id === e.id))
  .map(e => ({ label: `#${e.id} · ${importePrestamo(e.capital + e.interes)}`, value: e.id })));
function archivoRechazado() { error.value = 'Revisa el formato, el tamaño y el número de archivos.'; }

async function guardar() {
  if (guardando.value) return;
  guardando.value = true;
  error.value = '';
  const datos = new FormData();
  const poner = (pares: Record<string, string | number | boolean | File | null>) => {
    for (const [campo, valor] of Object.entries(pares)) {
      if (valor !== null) datos.append(campo, valor instanceof File ? valor : typeof valor === 'boolean' ? (valor ? '1' : '0') : String(valor));
    }
  };
  poner({ clave, version: p?.version ?? 0, documento: mostrarDocumento.value ? documento.value : null });
  try {
    if (props.accion === 'condiciones' && props.solicitud) {
      poner({ capital: montoParaApi(capital.value), interes: montoParaApi(interes.value), condiciones: condiciones.value, porcentaje: montoParaApi(porcentaje.value),
        base_calculo: base.value, periodicidad: periodicidad.value, modalidad: modalidad.value, permite_anticipos: anticipos.value,
        garantia_acordada: garantiaAcordada.value, motivo: motivo.value });
      plan.value.forEach((c, i) => poner({
        [`cuotas[${i}][vence_el]`]: c.vence_el,
        [`cuotas[${i}][capital]`]: montoParaApi(modalidad.value === 'unico' ? capital.value : c.capital),
        [`cuotas[${i}][interes]`]: montoParaApi(modalidad.value === 'unico' ? interes.value : c.interes),
      }));
      await guardarCondiciones(props.solicitud.id, datos);
    } else if (p) {
      poner({ confirmado: ['pagar', 'devolver_garantia'].includes(props.accion) || confirmado.value,
        observacion: ['pagar', 'devolver_garantia'].includes(props.accion) ? null : observacion.value });
      if (requiereFecha) {
        if (!fecha.value) throw new Error('Selecciona la fecha efectiva.');
        poner({ fecha: fecha.value });
      }
      if (mueveDinero) poner({ importe: montoParaApi(importe.value), metodo: metodo.value });
      if (recibeGarantia) {
        poner({ objeto: objeto.value, descripcion: descripcion.value, serie: serie.value, conservacion: conservacion.value, custodia: custodia.value });
        fotos.value?.forEach(foto => datos.append('fotos[]', foto));
      }
      if (props.accion === 'formalizar') poner({ fecha_entrega: fechaEntrega.value, constancia_entrega: constanciaEntrega.value,
        confirmar_garantia: garantiaConfirmada.value, confirmar_entrega: entregaConfirmada.value });
      if (requiereComprobante.value) {
        if (!documento.value) throw new Error('Adjunta el comprobante del pago.');
        poner({ verificacion_bancaria: true });
      }
      if (props.accion === 'pagar' && !p.imputacion_automatica) {
        const filas = Object.entries(imputaciones.value).filter(([, c]) => c.capital || c.interes);
        if (!filas.length) throw new Error('Indica la distribución del pago.');
        filas.forEach(([id, c], i) => poner({
          [`imputaciones[${i}][cuota_id]`]: id, [`imputaciones[${i}][capital]`]: montoParaApi(c.capital) || '0', [`imputaciones[${i}][interes]`]: montoParaApi(c.interes) || '0',
        }));
      }
      if (['devolver_garantia', 'resolver_sin_desembolso'].includes(props.accion)) poner({ recibido_por: receptor.value });
      if (['cancelar', 'revertir_pago', 'reprogramar'].includes(props.accion)) poner({ motivo: motivo.value });
      if (props.accion === 'revertir_pago') poner({ evento_id: eventoId.value });
      if (props.accion === 'reprogramar') poner({ cuota_id: cuotaId.value, vence_el: vencimiento.value });
      await registrarEventoPrestamo(p.id, props.accion, datos);
    }
    emit('guardado');
  } catch (e) {
    error.value = obtenerErrorPrestamo(e);
  } finally {
    guardando.value = false;
  }
}
</script>

<style scoped>
.form-prestamo, .obligacion-prestamo { display: grid; gap: 12px; }
.campos-prestamo { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr)); gap: 10px; }
.obligacion-prestamo { border: 1px solid var(--borde); border-radius: var(--radio-medio); padding: 12px; }
h3 { color: var(--azul-marino); font-size: var(--tam-titulo-seccion); line-height: 1.3; margin: 0; }
p { margin: 0; }
</style>
