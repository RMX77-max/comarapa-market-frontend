<template>
  <aside class="panel-solicitud" :aria-label="esContextoCompra ? 'Compra administrativa' : 'Venta de la solicitud'">
    <q-linear-progress v-if="cargando" indeterminate />
    <q-banner v-if="error" class="bg-red-1 text-negative" role="alert">
      {{ error }} <template #action><q-btn flat no-caps label="Reintentar" @click="cargar" /></template>
    </q-banner>
    <template v-if="contexto">
      <div class="solicitud-ficha">
        <imagen-privada v-if="fotoPrincipal" :src="fotoPrincipal" :alt="contexto.foto_adquisicion ? 'Producto adquirido' : 'Referencia de la solicitud'" />
        <div>
          <router-link :to="rutaSolicitud"><small>Solicitud #{{ contexto.solicitud.id }}</small></router-link>
          <h2 v-if="esContextoCompra">{{ conversacion.producto.titulo }}</h2>
          <h2 v-else-if="!compra && !conversacion.operacion">{{ contexto.solicitud.nombre }}</h2>
        </div>
        <q-btn class="actualizar-solicitud" flat round dense icon="refresh" aria-label="Actualizar información comercial" :loading="cargando" @click="cargar" />
      </div>
        <section v-if="esContextoCompra" class="referencia-solicitud" aria-label="Información de la solicitud">
          <p v-if="conversacion.producto.ubicacion" class="localidad-solicitud">
            <q-icon name="place" aria-hidden="true" /> {{ conversacion.producto.ubicacion }}
          </p>
          <p class="descripcion-solicitud">{{ conversacion.producto.descripcion }}</p>
          <dl v-if="preciosSolicitud.length" class="resumen-financiero">
            <div v-for="precio in preciosSolicitud" :key="precio.etiqueta">
              <dt>{{ precio.etiqueta }}</dt>
              <dd>{{ importeSolicitud(precio.valor) }}</dd>
            </div>
          </dl>
          <galeria-solicitud :imagenes="contexto.solicitud.imagenes" privada />
        </section>
        <div v-if="esContextoCompra" class="seccion">
         <template v-if="compra && chatDeCompra">
           <resumen-adquisicion :compra="compra" />
            <p v-if="compra.pagado_en && !compra.cancelado_en">{{ compra.pago_confirmado_proveedor_en ? 'El proveedor confirmó la recepción del pago.' : 'Confirmación de recepción del proveedor pendiente.' }}</p>
            <q-btn v-if="!compra.cancelado_en && !compra.pagado_en" unelevated no-caps color="primary" label="Registrar pago" @click="abrir('pagar')" />
            <q-btn v-if="!compra.cancelado_en && !compra.recogido_en" outline no-caps color="primary" label="Registrar recojo" @click="abrir('recoger')" />
            <q-btn v-if="!compra.cancelado_en && !compra.pagado_en" flat no-caps label="Solicitar QR por chat" :loading="guardando" @click="solicitarQr" />
            <contacto-whatsapp v-if="!compra.cancelado_en && !compra.pagado_en" compacto :telefono="conversacion.otra_persona.telefono"
              etiqueta="Solicitar QR por WhatsApp" :referencia="compra.codigo" mensaje="Hola, ¿podrías enviarnos tu código QR actualizado para realizar el pago acordado?" />
            <q-btn v-if="compra.pagado_en && !compra.cancelado_en && !compra.pago_confirmado_proveedor_en"
              flat no-caps label="Registrar confirmación del proveedor" @click="abrir('confirmar_recepcion')" />
            <q-btn v-if="!compra.cancelado_en && !compra.ventas.some(ventaVigente)" flat no-caps label="Cancelar compra" @click="abrir('cancelar')" />
            <q-btn v-if="compra.cancelado_en && compra.pagado_en && !compra.reintegrado_en" outline no-caps label="Registrar reintegro recibido" @click="abrir('reintegrar')" />
            <q-btn v-if="compra.cancelado_en && compra.recogido_en && !compra.devuelto_en" outline no-caps label="Registrar devolución al proveedor" @click="abrir('devolver')" />
          </template>
          <q-expansion-item v-if="contexto.historial_compra.length" dense label="Historial de la compra">
            <q-item v-for="evento in contexto.historial_compra" :key="evento.id">
              <q-item-section>
                <q-item-label>{{ etiquetasHistorial[evento.accion] ?? evento.accion.replaceAll('_', ' ') }}</q-item-label>
                <q-item-label caption>{{ horaSolicitud.format(new Date(evento.created_at)) }}<template v-if="evento.actor"> · {{ evento.actor.name }}</template></q-item-label>
              </q-item-section>
            </q-item>
           </q-expansion-item>
           <q-btn v-if="venta?.conversacion_id" flat no-caps icon="forum" label="Ver venta vinculada" :to="rutaChat(venta.conversacion_id, true)" />
           <template v-else-if="disponible">
             <q-btn flat no-caps icon="forum" label="Gestionar venta con el solicitante" :loading="guardando" @click="contactar()" />
             <q-btn flat no-caps label="Contactar a otro comprador" @click="abrir('contactar')" />
         </template>
         <q-btn v-else-if="compra && !compra.cancelado_en" flat no-caps icon="forum" color="primary" label="Ir al proveedor seleccionado" :to="rutaChat(compra.conversacion_id)" />
        <p v-else>Sin compra registrada.</p>
        <q-btn v-if="puedeComprar" unelevated no-caps color="primary" label="Confirmar compra" @click="abrir('comprar')" />
      </div>
      <div v-else class="seccion">
         <panel-operacion-venta v-if="conversacion.operacion || conversacion.tipo === 'consulta_producto'" :conversacion="conversacion" es-administrador compacta @actualizada="actualizar" />
         <template v-else-if="compra">
           <h3>{{ compra.producto.titulo }}</h3>
           <template v-if="venta">
             <p>Venta vinculada: {{ venta.codigo }}</p>
             <q-btn v-if="venta.conversacion_id && venta.conversacion_id !== conversacion.id" flat no-caps color="primary" icon="forum" label="Ir al chat de la venta" :to="rutaChat(venta.conversacion_id, true)" />
          </template>
          <p v-else-if="!disponible">El producto todavía no está disponible para registrar una venta.</p>
          <template v-else>
             <q-btn v-if="esSolicitante && vigente && !propuestaPendiente" outline no-caps color="primary" label="Avisar al solicitante" @click="abrir('proponer')" />
            <p v-if="esSolicitante && propuestaPendiente">Esperando respuesta a la propuesta.</p>
             <q-btn v-if="conversacion.tipo === 'compra_solicitud' && vigente" color="primary" unelevated no-caps label="Confirmar venta" @click="abrir('vender')" />
          </template>
        </template>
      </div>
    </template>
    <dialogo-detalle-solicitud v-if="accion && contexto" id-titulo="titulo-gestion-adquisicion" :referencia="`Solicitud #${contexto.solicitud.id}`" :titulo="titulos[accion]" :ocupado="guardando" @cerrar="accion = null">
      <q-form id="gestion-adquisicion" class="formulario" @submit="guardar">
        <template v-if="accion === 'comprar'">
          <q-input v-model="nombre" outlined dense label="Producto adquirido" maxlength="150" :rules="[requerido]" />
          <q-input v-model.number="monto" outlined dense type="number" step="0.01" min="0.01" prefix="Bs" label="Precio acordado" :rules="[positivo]" />
          <q-input v-model="referencia" outlined dense label="Referencia de recojo (opcional)" maxlength="255" />
          <q-file v-model="imagen" outlined dense clearable label="Foto del producto (opcional)" accept=".jpg,.jpeg,.png,.webp" :max-file-size="5242880" @update:model-value="mensajeFoto = null" />
          <template v-if="contexto.fotos_proveedor.length">
            <p>O usa una foto que el proveedor compartió en este chat.</p>
            <div class="fotos-proveedor">
              <button v-for="(foto, i) in contexto.fotos_proveedor" :key="foto.id" type="button" :aria-label="`Usar fotografía ${i + 1} del proveedor`" :aria-pressed="mensajeFoto === foto.id" @click="mensajeFoto = mensajeFoto === foto.id ? null : foto.id; imagen = null">
                <imagen-privada :src="foto.url" alt="" />
              </button>
            </div>
          </template>
          <q-input v-model="motivo" outlined dense label="Observaciones internas (opcional)" maxlength="1500" />
          <q-checkbox v-model="pagado" label="El pago ya se realizó" />
          <q-checkbox v-model="recogido" label="El producto ya fue recogido" />
        </template>
         <template v-if="(accion === 'comprar' && pagado) || accion === 'pagar' || accion === 'reintegrar' || accion === 'vender'">
           <q-select v-model="metodo" outlined dense emit-value map-options :options="accion === 'vender' ? cobros : metodos" :label="accion === 'vender' ? 'Método de cobro' : 'Método de pago'" :rules="[requerido]" />
          <template v-if="accion === 'pagar' || (accion === 'comprar' && pagado)">
            <imagen-privada v-if="metodo === 'qr' && compra && contexto.qr_proveedor" class="foto-adquirida" :src="`/administracion/adquisiciones/${compra.id}/qr`" alt="QR guardado del proveedor" />
            <q-file v-model="comprobante" outlined dense clearable label="Comprobante" accept=".jpg,.jpeg,.png,.webp,.pdf" :max-file-size="6291456" :rules="metodo === 'qr' ? [(archivo) => Boolean(archivo) || 'Adjunta el comprobante del pago real.'] : []" />
          </template>
        </template>
        <template v-if="accion === 'vender' || accion === 'proponer'">
           <q-input v-model.number="monto" outlined dense type="number" step="0.01" min="0.01" prefix="Bs" label="Precio para el comprador" :rules="[positivo]" />
            <q-input v-model.number="envio" outlined dense type="number" step="0.01" min="0" prefix="Bs" label="Envío cobrado al comprador" />
            <q-input v-if="accion === 'vender'" v-model="referencia" outlined dense label="Dirección o referencia de entrega" maxlength="255" :rules="conversacion.ubicacion_compartida_comprador ? [] : [requerido]" />
            <template v-if="accion === 'vender'">
              <q-btn v-if="conversacion.ubicacion_compartida_comprador" flat no-caps icon="place" label="Ver ubicación compartida" :href="conversacion.ubicacion_compartida_comprador" target="_blank" rel="noopener noreferrer" />
              <p>Total: <strong>{{ importeSolicitud(Number(monto || 0) + Number(envio || 0)) }}</strong></p>
              <p v-if="compra">Margen del producto: <strong>{{ importeSolicitud(Number(monto || 0) - Number(compra.costo)) }}</strong></p>
           </template>
           <contacto-whatsapp v-else-if="monto && compra" :telefono="conversacion.otra_persona.telefono"
             :mensaje="`Hola, encontramos una alternativa: ${compra.producto.titulo}. El precio ofrecido es Bs ${monto}. Comunícate con nosotros para coordinar la compra.`" />
          <q-input v-else v-model="motivo" outlined dense label="Condiciones para el comprador" maxlength="1000" />
        </template>
        <q-input v-if="accion === 'contactar'" v-model.number="comprador" outlined dense type="number" min="1" label="Identificador del comprador" :rules="[positivo]" />
        <q-input v-if="accion === 'cancelar'" v-model="motivo" outlined dense autogrow type="textarea" label="Motivo de cancelación" maxlength="1500" :rules="[requerido]" />
        <p v-if="accion === 'recoger'">Confirma que el equipo ya tiene físicamente el producto.</p>
         <q-expansion-item v-if="accion === 'pagar'" dense label="Registrar un pago anterior">
           <q-input v-model="fechaEvento" outlined dense type="datetime-local" stack-label label="Fecha efectiva (Bolivia)" />
         </q-expansion-item>
        <p v-if="accion === 'devolver'">Confirma que el proveedor ya recibió el producto de vuelta.</p>
        <template v-if="accion === 'confirmar_recepcion'">
          <p>Registra esta confirmación únicamente si el proveedor indicó que recibió el pago.</p>
          <q-select v-model="canalAcuerdo" outlined emit-value map-options :options="canalesComerciales" label="Canal de confirmación" :rules="[requerido]" />
          <q-input v-model="fechaEvento" outlined type="datetime-local" stack-label label="Fecha de confirmación en Bolivia (opcional)" />
        </template>
        <p v-if="compra && ['pagar', 'reintegrar'].includes(accion)">Importe: <strong>{{ importeSolicitud(compra.costo) }}</strong></p>
      </q-form>
      <template #acciones>
        <q-btn v-close-popup flat no-caps label="Volver" :disable="guardando" />
         <q-btn type="submit" form="gestion-adquisicion" unelevated no-caps color="primary" :label="titulos[accion]" :loading="guardando" />
      </template>
    </dialogo-detalle-solicitud>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import type { Conversacion } from 'src/models/Conversacion';
import { contactarSolicitante, contextoSolicitud, eventoAdquisicion, registrarCompra, type ContextoSolicitud, type Reventa } from 'src/services/servicioAdquisiciones';
 import { canalesComerciales, crearOperacionDesdeConversacion } from 'src/services/servicioOperaciones';
 import ContactoWhatsapp from './ContactoWhatsapp.vue';
import { enviarPropuestaProducto } from 'src/services/servicioServiciosEspeciales';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { horaSolicitud, importeSolicitud } from 'src/utils/presentacionSolicitud';
import DialogoDetalleSolicitud from './DialogoDetalleSolicitud.vue';
import ImagenPrivada from './ImagenPrivada.vue';
import GaleriaSolicitud from './GaleriaSolicitud.vue';
import ResumenAdquisicion from './ResumenAdquisicion.vue';
import PanelOperacionVenta from './PanelOperacionVenta.vue';

const props = defineProps<{ conversacion: Conversacion }>();
const emit = defineEmits<{ actualizada: [] }>();
const router = useRouter();
const ruta = useRoute();
const q = useQuasar();
const contexto = ref<ContextoSolicitud | null>(null);
const esContextoCompra = computed(() => props.conversacion.tipo === 'oferta_solicitud');
const error = ref('');
const cargando = ref(false);
const guardando = ref(false);
const compra = computed(() => contexto.value?.compra);
const chatDeCompra = computed(() => compra.value?.conversacion_id === props.conversacion.id);
const fotoPrincipal = computed(() => {
  if (esContextoCompra.value) return chatDeCompra.value ? contexto.value?.foto_adquisicion : null;
  return contexto.value?.foto_adquisicion ?? contexto.value?.solicitud.imagenes[0];
});
const preciosSolicitud = computed(() => {
  const presupuesto = contexto.value?.solicitud.presupuesto;
  const ofrecido = contexto.value?.oferta?.precio_pretendido;
  const negociado = contexto.value?.oferta?.precio_negociado;
  return [
    ...(presupuesto != null ? [{ etiqueta: 'Presupuesto del solicitante', valor: presupuesto }] : []),
    ...(ofrecido != null ? [{ etiqueta: 'Precio del proveedor', valor: ofrecido }] : []),
    ...(negociado != null ? [{ etiqueta: 'Precio negociado', valor: negociado }] : []),
  ];
});
const esSolicitante = computed(() => props.conversacion.id === contexto.value?.chat_solicitante_id);
const vigente = computed(() => !['atendida', 'cerrada', 'rechazada', 'en_operacion', 'operacion_no_concretada'].includes(contexto.value?.solicitud.estado ?? 'cerrada'));
const puedeComprar = computed(() => props.conversacion.tipo === 'oferta_solicitud' && vigente.value && (!compra.value || compra.value.cancelado_en));
const disponible = computed(() => compra.value?.producto.estado === 'activo' && !!compra.value.recogido_en && !compra.value.cancelado_en);
const ventaVigente = (venta: Reventa) => !['cancelada', 'devuelta', 'reembolsada'].includes(venta.estado);
const venta = computed(() => compra.value?.ventas.find(ventaVigente));
const propuesta = computed(() => contexto.value?.propuestas.find((p) => p.producto_id === compra.value?.producto.id));
const propuestaPendiente = computed(() => esSolicitante.value && propuesta.value?.estado === 'enviada');
const rutaSolicitud = computed(() => ({ name: 'administracion-servicios', query: { tab: 'productos', solicitud: contexto.value?.solicitud.id } }));
const rutaChat = (id: number, venta = false) => ({ name: 'administracion-mensajes-conversacion', params: { id }, query: { detalle: '1', ...(venta ? { gestion: 'venta' } : {}) } });
const titulos = {
  comprar: 'Confirmar compra', pagar: 'Registrar pago', recoger: 'Registrar recojo', cancelar: 'Cancelar adquisición',
  reintegrar: 'Registrar reintegro', devolver: 'Registrar devolución', proponer: 'Enviar propuesta',
  vender: 'Confirmar venta', contactar: 'Contactar a otro comprador',
  confirmar_recepcion: 'Confirmar recepción del pago',
};
const etiquetasHistorial: Record<string, string> = {
  compra_acordada: 'Compra acordada', pago_adquisicion: 'Pago al proveedor', recojo_adquisicion: 'Producto recogido',
  cancelacion_adquisicion: 'Compra cancelada', reintegro_adquisicion: 'Reintegro recibido', devolucion_adquisicion: 'Producto devuelto',
  recepcion_pago_adquisicion: 'Recepción del pago confirmada',
};
type Accion = keyof typeof titulos;
const accion = ref<Accion | null>(null);
const nombre = ref('');
const monto = ref<number | null>(null);
const envio = ref(0);
const referencia = ref('');
const motivo = ref('');
const pagado = ref(false);
const canalAcuerdo = ref('');
const recogido = ref(false);
const fechaEvento = ref('');
const metodo = ref('');
const comprador = ref<number | null>(null);
const imagen = ref<File | null>(null);
const mensajeFoto = ref<number | null>(null);
const comprobante = ref<File | null>(null);
const clave = ref('');
const metodos = [{ label: 'Efectivo', value: 'efectivo' }, { label: 'QR', value: 'qr' }];
const cobros = [{ label: 'Efectivo contra entrega', value: 'efectivo' }, { label: 'QR contra entrega', value: 'qr' }, { label: 'QR anticipado', value: 'anticipado' }];
const requerido = (v: string) => Boolean(v?.trim()) || 'Completa este campo.';
const positivo = (v: number) => Number(v) > 0 || 'Indica un valor mayor a cero.';
let revision = 0;

async function cargar() {
  const version = ++revision;
  cargando.value = true;
  error.value = '';
  try {
    const datos = await contextoSolicitud(props.conversacion.id, Number(ruta.query.compra) || undefined);
    if (version === revision) contexto.value = datos;
  } catch (causa) {
    if (version === revision) error.value = obtenerMensajeError(causa);
  } finally {
    if (version === revision) cargando.value = false;
  }
}
watch(() => props.conversacion.id, () => {
  contexto.value = null;
  accion.value = null;
  void cargar();
}, { immediate: true });

function abrir(valor: Accion) {
  accion.value = valor;
  nombre.value = contexto.value?.solicitud.nombre ?? '';
  monto.value = valor === 'vender' && esSolicitante.value && propuesta.value?.estado === 'interes' ? Number(propuesta.value.precio) : valor === 'comprar' ? contexto.value?.oferta?.precio_negociado ?? null : null;
  referencia.value = '';
  motivo.value = '';
  pagado.value = recogido.value = false;
  canalAcuerdo.value = '';
  fechaEvento.value = '';
  imagen.value = comprobante.value = null;
  mensajeFoto.value = null;
  envio.value = valor === 'vender' && esSolicitante.value ? Number(propuesta.value?.envio_ofrecido ?? 0) : 0;
  metodo.value = valor === 'pagar' ? compra.value?.metodo_pago ?? '' : '';
  comprador.value = null;
  clave.value = crypto.randomUUID();
}
async function actualizar() {
  await cargar();
  emit('actualizada');
}
async function contactar(id?: number) {
  if (!contexto.value) return;
  const chat = await contactarSolicitante(contexto.value.solicitud.id, id).catch((causa: unknown) => {
    q.notify({ type: 'negative', message: obtenerMensajeError(causa) });
    return null;
  });
  if (chat) {
    accion.value = null;
    if (chat !== props.conversacion.id) await router.push(rutaChat(chat, true));
  }
}
async function enviarEvento(tipo: string) {
  if (!compra.value) return;
  const form = new FormData();
  form.set('accion', tipo);
  if (metodo.value) form.set('metodo_pago', metodo.value);
  if (motivo.value) form.set('motivo', motivo.value);
  if (comprobante.value) form.set('comprobante', comprobante.value);
  if (fechaEvento.value && ['pagar', 'recoger', 'confirmar_recepcion'].includes(tipo)) form.set('fecha_evento', fechaEvento.value);
  if (tipo === 'confirmar_recepcion') form.set('canal_recepcion_pago', canalAcuerdo.value);
  await eventoAdquisicion(compra.value.id, form);
}
async function solicitarQr() {
  if (guardando.value) return;
  guardando.value = true;
  try {
    metodo.value = '';
    motivo.value = '';
    comprobante.value = null;
    await enviarEvento('solicitar_qr');
    await actualizar();
  } catch (causa) {
    q.notify({ type: 'negative', message: obtenerMensajeError(causa) });
  } finally { guardando.value = false; }
}
async function guardar() {
  const tipo = accion.value;
  if (!tipo || !contexto.value || guardando.value) return;
  guardando.value = true;
  try {
    if (tipo === 'contactar') {
      if (comprador.value) await contactar(comprador.value);
      return;
    }
    if (tipo === 'comprar') {
      const formulario = new FormData();
      for (const [campo, valor] of Object.entries({
        clave: clave.value, nombre: nombre.value, costo: monto.value, metodo_pago: pagado.value ? metodo.value : '',
        referencia_recojo: referencia.value, observaciones: motivo.value,
        pagado: Number(pagado.value), recogido: Number(recogido.value),
        mensaje_foto_id: mensajeFoto.value,
      })) {
        if (valor != null && valor !== '') formulario.set(campo, String(valor));
      }
      if (imagen.value) formulario.set('foto', imagen.value);
      if (pagado.value && comprobante.value) formulario.set('comprobante', comprobante.value);
      await registrarCompra(props.conversacion.id, formulario);
    } else if (tipo === 'proponer' && compra.value && monto.value) {
      await enviarPropuestaProducto(contexto.value.solicitud.id, {
        producto_id: compra.value.producto.id, observacion: motivo.value.trim(), precio_propuesto: monto.value, envio_ofrecido: envio.value || 0, conversacion_oferta_id: null,
      });
    } else if (tipo === 'vender' && compra.value && monto.value) {
      await crearOperacionDesdeConversacion(props.conversacion.id, {
        adquisicion_id: compra.value.id, precio_final: monto.value, costo_envio: envio.value || 0,
        ...(referencia.value.trim() ? { direccion_entrega: referencia.value.trim() } : {}),
        ...(props.conversacion.ubicacion_compartida_comprador ? { ubicacion_entrega_url: props.conversacion.ubicacion_compartida_comprador } : {}),
        metodo_pago: metodo.value === 'efectivo' ? 'efectivo' : 'qr',
        acuerdo_confirmado: true,
        ...(metodo.value === 'efectivo' ? {} : { momento_pago: metodo.value === 'anticipado' ? 'anticipado' : 'contra_entrega' }),
      });
    } else {
      await enviarEvento(tipo);
    }
    accion.value = null;
    await actualizar();
  } catch (causa) { q.notify({ type: 'negative', message: obtenerMensajeError(causa) }); }
  finally { guardando.value = false; }
}
</script>

<style scoped>
.panel-solicitud { padding: 13px; min-width: 0; min-height: 0; overflow: auto; background: var(--fondo); border-left: 1px solid var(--borde); overflow-wrap: anywhere; font-size: .87rem; }
.solicitud-ficha { display: flex; gap: 9px; align-items: flex-start; }
.solicitud-ficha :deep(.imagen-privada) { width: 60px; height: 60px; min-height: 0; border-radius: 8px; flex: none; }
.actualizar-solicitud { margin-inline-start: auto; }
h2, h3 { font-size: 1rem; line-height: 1.25; margin: 3px 0 6px; }
p { margin: 6px 0; }
.referencia-solicitud { display: grid; gap: 8px; margin: 6px 0 8px; padding: 10px; border: 1px solid var(--borde); border-radius: var(--radio-pequeno); background: var(--fondo-secundario); }
.referencia-solicitud p, .referencia-solicitud :deep(.galeria-solicitud) { margin: 0; }
.localidad-solicitud { color: var(--texto-secundario); }
.descripcion-solicitud { white-space: pre-wrap; }
.seccion, .formulario { display: grid; gap: 8px; padding-top: 8px; }
.seccion > .q-btn { justify-self: start; max-width: 100%; min-height: 40px; }
.foto-adquirida { width: min(100%, 185px); max-height: 185px; object-fit: contain; }
.fotos-proveedor { display: flex; flex-wrap: wrap; gap: 6px; }
.fotos-proveedor button { width: 60px; height: 60px; padding: 0; border: 2px solid var(--borde); border-radius: 8px; overflow: hidden; cursor: pointer; }
.fotos-proveedor button[aria-pressed='true'] { border-color: var(--verde-principal); outline: 2px solid var(--verde-secundario); }
.resumen-financiero { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 7px; margin: 0; }
dt { color: var(--texto-secundario); font-size: .76rem; }
dd { margin: 0; font-weight: 600; }
</style>
