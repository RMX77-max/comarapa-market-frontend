<template>
  <dialogo-detalle-solicitud id-titulo="titulo-registro-prestamo" :titulo="solicitud ? 'Registrar préstamo' : 'Nuevo préstamo'"
    tamano="grande" :ocupado="guardando" @cerrar="emit('cerrar')">
    <q-form id="registro-prestamo" class="formulario" @submit="guardar">
      <section class="formulario">
        <h3>Cliente</h3>
        <strong v-if="solicitud">{{ solicitud.nombre }} · SP-{{ solicitud.id }}</strong>
        <template v-else>
          <div class="row items-center q-gutter-sm">
            <strong v-if="seleccion">{{ seleccion.datos.nombre }} · {{ seleccion.datos.cedula || seleccion.datos.telefono || 'Cuenta' }}</strong>
            <q-btn v-if="seleccion || nuevo" flat no-caps label="Buscar otro cliente" @click="seleccion = null; nuevo = false; historial = []" />
          </div>
          <template v-if="!seleccion && !nuevo">
            <div class="campos">
              <q-input v-model="busqueda" outlined dense label="Nombre, cédula o teléfono" @keydown.enter.prevent="buscar()" />
               <q-btn unelevated no-caps class="accion-consulta" icon="search" label="Buscar" :loading="buscando" @click="buscar()" />
            </div>
            <q-list v-if="resultados.length" bordered separator>
              <q-item v-for="r in resultados" :key="`${r.tipo}-${r.datos.id}`" clickable @click="seleccionar(r)">
                <q-item-section>
                  <q-item-label>{{ r.datos.nombre }}</q-item-label>
                  <q-item-label caption>{{ r.tipo === 'cliente_id' ? 'Cliente' : 'Cuenta' }} · {{ r.datos.cedula }} {{ r.datos.telefono }}</q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
            <p v-else-if="buscado">No se encontraron coincidencias.</p>
            <q-btn unelevated no-caps color="primary" text-color="white" label="Registrar nuevo cliente" @click="nuevo = true" />
          </template>
          <div v-else-if="nuevo" class="campos">
            <q-input v-model="cliente.nombre" outlined dense maxlength="150" label="Nombre completo" />
            <q-input v-model="cliente.cedula" outlined dense maxlength="30" label="Cédula de identidad" />
            <q-input v-model="cliente.telefono" outlined dense maxlength="16" type="tel" label="Teléfono" />
            <q-input v-model="cliente.localidad" outlined dense maxlength="150" label="Localidad (opcional)" />
          </div>
          <q-expansion-item v-if="seleccion" label="Préstamos de este cliente" icon="history" @show="cargarHistorial(1)">
            <q-linear-progress v-if="cargandoHistorial" indeterminate />
            <p v-if="!cargandoHistorial && !historial.length">Sin préstamos anteriores.</p>
            <p v-for="p in historial" :key="p.id">{{ p.codigo }} · {{ ESTADOS_PRESTAMO[p.estado] }} · {{ importePrestamo(p.total_pendiente) }} pendientes</p>
            <q-pagination v-if="paginasHistorial > 1" :model-value="paginaHistorial" :max="paginasHistorial" @update:model-value="cargarHistorial" />
          </q-expansion-item>
        </template>
      </section>
      <section class="formulario">
        <h3>Garantía recibida</h3>
        <div class="campos">
          <q-input v-model="objeto" outlined dense maxlength="255" label="Objeto" />
          <q-input v-model="descripcion" outlined dense maxlength="3000" label="Descripción" />
        </div>
        <template v-if="reutilizarFotos && solicitud">
          <p>Se usarán las fotos de la solicitud si no adjuntas otras.</p>
          <galeria-solicitud :imagenes="solicitud.imagenes_garantia" privada />
        </template>
        <q-file v-model="fotos" outlined dense multiple use-chips clearable accept="image/jpeg,image/png,image/webp"
          :max-files="6" :max-file-size="5242880" :label="solicitud?.imagenes_garantia.length ? 'Reemplazar fotos de la garantía' : 'Fotos de la garantía'" @rejected="archivoRechazado" />
      </section>
      <section class="formulario">
        <h3>Condiciones</h3>
        <div class="campos">
          <q-input v-model="capital" outlined dense inputmode="decimal" label="Dinero prestado (Bs)" />
          <q-select v-model="modalidad" outlined dense label="Devolución" :options="modalidades" emit-value map-options />
          <q-input v-if="modalidad === 'unico'" v-model="vencimiento" outlined dense type="date" stack-label label="Vencimiento" />
        </div>
        <template v-if="modalidad === 'cuotas'">
          <div class="campos">
            <q-input v-model.number="cantidad" outlined dense type="number" min="2" max="120" label="Cantidad de cuotas" />
            <q-select v-model="frecuencia" outlined dense label="Frecuencia" :options="frecuencias" emit-value map-options />
            <q-input v-if="frecuencia !== 'personalizada'" v-model="primera" outlined dense type="date" stack-label label="Primera cuota" />
          </div>
          <div v-for="(cuota, i) in cuotas" :key="i" class="campos">
            <q-input :model-value="cuota.vence_el" outlined dense type="date" stack-label :label="`Cuota ${i + 1}`"
              @update:model-value="editarCuota(i, 'vence_el', $event)" />
            <q-input :model-value="cuota.importe" outlined dense inputmode="decimal" label="Importe (Bs)"
              @update:model-value="editarCuota(i, 'importe', $event)" />
          </div>
          <q-btn v-if="cuotas.length && Object.keys(ajustesCuotas).length" flat no-caps color="primary" label="Restablecer calendario" @click="ajustesCuotas = {}" />
        </template>
        <div class="campos">
          <q-select v-model="metodo" outlined dense emit-value map-options :options="METODOS_PRESTAMO" label="Método de entrega" />
          <q-input v-model="porcentaje" outlined dense inputmode="decimal" label="Tasa acordada (%)"
            hint="Porcentaje total sobre el capital. Déjala vacía si no hay interés." />
        </div>
        <div v-if="enCentavos > 0 && totalCentavos >= enCentavos" class="resumen-alta-prestamo">
          <strong>{{ importePrestamo(enCentavos) }} prestados · {{ importePrestamo(totalCentavos) }} a devolver</strong>
          <p v-if="modalidad === 'cuotas' && cuotas.length">{{ cuotas.length }} cuotas · {{ importePrestamo(programado) }} programados</p>
          <p v-if="primeraFecha">Primer vencimiento: {{ fechaVencimiento(primeraFecha) }}</p>
          <small>Interés total: {{ importePrestamo(totalCentavos - enCentavos) }}</small>
        </div>
      </section>
      <p>Registra el préstamo después de entregar el dinero y recibir la garantía.</p>
    </q-form>
    <template #acciones>
      <p v-if="habilitado !== true" class="aviso-alta-prestamo" role="status">
        {{ habilitado === false ? 'El guardado de desembolsos está deshabilitado en el servidor. Este formulario no se guarda como borrador.'
          : 'No se ha confirmado si el servidor permite guardar desembolsos.' }}
      </p>
      <p v-if="error" class="aviso-alta-prestamo text-negative" role="alert">{{ error }}</p>
      <q-btn form="registro-prestamo" type="submit" unelevated no-caps color="primary" label="Registrar préstamo" :disable="habilitado !== true" :loading="guardando" />
    </template>
  </dialogo-detalle-solicitud>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import DialogoDetalleSolicitud from './DialogoDetalleSolicitud.vue';
import GaleriaSolicitud from './GaleriaSolicitud.vue';
import type { SolicitudPrestamo } from 'src/services/servicioServiciosEspeciales';
import {
  buscarClientesPrestamo, centavosPrestamo, decimalPrestamo, ESTADOS_PRESTAMO, fechaVencimiento, importePrestamo, listarPrestamos,
  METODOS_PRESTAMO, montoParaApi, obtenerErrorPrestamo, registrarPrestamo, type ClientePrestamo, type Prestamo, type ResumenPrestamo,
} from 'src/services/servicioPrestamos';

const props = defineProps<{ solicitud: SolicitudPrestamo | null; habilitado: boolean | undefined }>();
const emit = defineEmits<{ cerrar: []; guardado: [Prestamo] }>();
type Seleccion = { tipo: 'cliente_id' | 'usuario_id'; datos: ClientePrestamo };
const clave = crypto.randomUUID();
const busqueda = ref('');
const buscando = ref(false);
const buscado = ref(false);
const resultados = ref<Seleccion[]>([]);
const seleccion = ref<Seleccion | null>(null);
const historial = ref<ResumenPrestamo[]>([]);
const paginaHistorial = ref(1);
const paginasHistorial = ref(1);
const cargandoHistorial = ref(false);
const nuevo = ref(false);
const cliente = ref({ nombre: '', cedula: '', telefono: '', localidad: '' });
const objeto = ref(props.solicitud?.objeto_garantia ?? '');
const descripcion = ref(props.solicitud?.descripcion_garantia ?? '');
const fotos = ref<File[] | null>(null);
const reutilizarFotos = computed(() => Boolean(props.solicitud?.imagenes_garantia.length && !fotos.value?.length));
const capital = ref(props.solicitud?.monto_solicitado == null ? '' : String(props.solicitud.monto_solicitado));
const modalidad = ref('unico');
const modalidades = [{ label: 'Pago único', value: 'unico' }, { label: 'Cuotas', value: 'cuotas' }];
const frecuencia = ref('mensual');
const frecuencias = [{ label: 'Semanal', value: 'semanal' }, { label: 'Quincenal', value: 'quincenal' },
  { label: 'Mensual', value: 'mensual' }, { label: 'Personalizada', value: 'personalizada' }];
const cantidad = ref(2);
const primera = ref('');
const vencimiento = ref('');
type CuotaFormulario = { vence_el: string; importe: string };
const ajustesCuotas = ref<Record<number, Partial<CuotaFormulario>>>({});
const metodo = ref('');
const porcentaje = ref('');
const guardando = ref(false);
const error = ref('');
const enCentavos = computed(() => centavosPrestamo(capital.value));
const tasa = computed(() => montoParaApi(porcentaje.value) || '0');
const totalCentavos = computed(() => {
  if (!(enCentavos.value > 0) || !/^\d{1,6}(?:\.\d{1,6})?$/.test(tasa.value)) return NaN;
  const [entero, fraccion = ''] = tasa.value.split('.');
  const factor = 100_000_000n;
  const tasaEscalada = BigInt(`${entero}${fraccion.padEnd(6, '0')}`);
  const interes = (BigInt(enCentavos.value) * tasaEscalada + factor / 2n) / factor;
  const total = BigInt(enCentavos.value) + interes;
  return total <= 999_999_999_999n ? Number(total) : NaN;
});
const cuotas = computed(() => {
  if (modalidad.value !== 'cuotas' || !Number.isInteger(cantidad.value) || cantidad.value < 2 || cantidad.value > 120
    || !(totalCentavos.value >= cantidad.value) || (frecuencia.value !== 'personalizada' && !primera.value)) return [];

  const base = Math.floor(totalCentavos.value / cantidad.value);
  const resto = totalCentavos.value % cantidad.value;
  return Array.from({ length: cantidad.value }, (_, i): CuotaFormulario => ({
    vence_el: fechaCuota(i),
    importe: decimalPrestamo(base + (i < resto ? 1 : 0)),
    ...ajustesCuotas.value[i],
  }));
});
watch([modalidad, cantidad, frecuencia, primera], () => { ajustesCuotas.value = {}; });
const programado = computed(() => cuotas.value.reduce((suma, c) => suma + (centavosPrestamo(c.importe) || 0), 0));
const primeraFecha = computed(() => modalidad.value === 'unico' ? vencimiento.value : cuotas.value.map(c => c.vence_el).filter(Boolean).sort()[0]);

async function buscar() {
  if (buscando.value || busqueda.value.trim().length < 2) return;
  buscando.value = true;
  error.value = '';
  try {
    const datos = await buscarClientesPrestamo(busqueda.value.trim());
    resultados.value = [...datos.clientes.map((datos): Seleccion => ({ tipo: 'cliente_id', datos })),
      ...datos.usuarios.map((datos): Seleccion => ({ tipo: 'usuario_id', datos }))];
    buscado.value = true;
  } catch (e) { error.value = obtenerErrorPrestamo(e); }
  finally { buscando.value = false; }
}
function seleccionar(opcion: Seleccion) {
  seleccion.value = opcion;
  historial.value = [];
  paginasHistorial.value = 1;
}
async function cargarHistorial(page: number) {
  const titular = seleccion.value;
  if (!titular) return;
  cargandoHistorial.value = true;
  try {
    const datos = await listarPrestamos({ [titular.tipo]: titular.datos.id, page });
    if (seleccion.value !== titular) return;
    historial.value = datos.prestamos.data;
    paginaHistorial.value = page;
    paginasHistorial.value = datos.prestamos.last_page;
  } catch (e) { error.value = obtenerErrorPrestamo(e); }
  finally { cargandoHistorial.value = false; }
}
function fechaCuota(indice: number) {
  if (frecuencia.value === 'personalizada') return '';

  const fecha = new Date(`${primera.value}T00:00:00Z`);
  if (frecuencia.value === 'mensual') {
    const dia = fecha.getUTCDate();
    fecha.setUTCMonth(fecha.getUTCMonth() + indice + 1, 0);
    fecha.setUTCDate(Math.min(dia, fecha.getUTCDate()));
  } else {
    fecha.setUTCDate(fecha.getUTCDate() + indice * (frecuencia.value === 'semanal' ? 7 : 15));
  }
  return fecha.toISOString().slice(0, 10);
}
function editarCuota(indice: number, campo: keyof CuotaFormulario, valor: string | number | null) {
  ajustesCuotas.value[indice] = { ...ajustesCuotas.value[indice], [campo]: String(valor ?? '') };
}
function archivoRechazado() { error.value = 'Revisa el formato, tamaño y cantidad de archivos.'; }

async function guardar() {
  if (guardando.value || props.habilitado !== true) return;
  if (!Number.isFinite(totalCentavos.value)) {
    error.value = 'Revisa el dinero prestado y la tasa acordada.';
    return;
  }
  const plan = modalidad.value === 'unico' ? [{ vence_el: vencimiento.value, importe: decimalPrestamo(totalCentavos.value) }] : cuotas.value;
  if (!plan.length || plan.some(c => !c.vence_el)) {
    error.value = modalidad.value === 'unico' ? 'Indica la fecha de vencimiento.' : 'Completa la cantidad de cuotas y sus fechas de vencimiento.';
    return;
  }
  if (modalidad.value === 'cuotas' && (programado.value !== totalCentavos.value || plan.some(c => !(centavosPrestamo(c.importe) > 0)))) {
    error.value = `Las cuotas deben ser positivas y sumar ${importePrestamo(totalCentavos.value)}.`;
    return;
  }
  if (!props.solicitud && !nuevo.value && !seleccion.value) {
    error.value = 'Selecciona o registra al cliente.';
    return;
  }
  const datos = new FormData();
  const campos = {
    clave, confirmado: '1', capital: montoParaApi(capital.value), porcentaje: tasa.value,
    modalidad: modalidad.value,
    objeto: objeto.value, descripcion: descripcion.value, metodo: metodo.value,
    usar_fotos_solicitud: reutilizarFotos.value ? '1' : '0',
  };
  Object.entries(campos).forEach(([nombre, valor]) => datos.append(nombre, valor));
  if (props.solicitud) datos.append('solicitud_id', String(props.solicitud.id));
  else if (seleccion.value) datos.append(seleccion.value.tipo, String(seleccion.value.datos.id));
  else Object.entries(cliente.value).forEach(([campo, valor]) => datos.append(`cliente[${campo}]`, valor));
  fotos.value?.forEach(f => datos.append('fotos[]', f));
  plan.forEach((c, i) => {
    datos.append(`cuotas[${i}][vence_el]`, c.vence_el);
    datos.append(`cuotas[${i}][importe]`, montoParaApi(c.importe));
  });
  guardando.value = true;
  error.value = '';
  try { emit('guardado', await registrarPrestamo(datos)); }
  catch (e) { error.value = obtenerErrorPrestamo(e); }
  finally { guardando.value = false; }
}
</script>

<style scoped>
.formulario, .campos { display: grid; gap: 10px; min-width: 0; }
.campos { grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr)); }
section { padding: var(--espacio-panel); border: 1px solid var(--borde); border-radius: var(--radio-panel); background: var(--panel-neutro); }
h3 { margin: 0; font-size: var(--tam-titulo-seccion); line-height: var(--interlinea-titulo); color: var(--texto-panel-azul); }
p { margin: 0; }
.resumen-alta-prestamo { display: grid; gap: 4px; padding: 10px; border-radius: var(--radio-medio); background: var(--fondo); }
.aviso-alta-prestamo { flex-basis: 100%; }
</style>
