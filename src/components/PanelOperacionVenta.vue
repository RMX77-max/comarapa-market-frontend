<template>
  <aside class="panel-operacion" :class="{ 'panel-operacion--comprador': !esAdministrador, 'panel-operacion--compacta': compacta }">
    <section v-if="esAdministrador && !operacion" class="producto-operacion">
      <q-img
        v-if="conversacion.producto.url_imagen"
        :src="conversacion.producto.url_imagen"
        :alt="conversacion.producto.titulo"
        ratio="1.45"
      />
      <div>
        <span>PRODUCTO CONSULTADO</span>
        <h2>{{ conversacion.producto.titulo }}</h2>
        <div class="precios-producto">
          <div>
            <small>PRECIO PUBLICADO</small
            ><strong>Bs {{ dinero(conversacion.producto.precio) }}</strong>
          </div>
          <div>
            <small>PRECIO MÍNIMO</small
            ><strong>Bs {{ dinero(conversacion.producto.precio_minimo ?? 0) }}</strong>
          </div>
        </div>
        <p><q-icon name="place" /> {{ conversacion.producto.ubicacion }}</p>
        <p v-if="conversacion.producto.estado_producto" class="estado-producto">
          <q-icon name="verified" />
          {{ formatearEstadoProducto(conversacion.producto.estado_producto) }}
        </p>
        <div class="recojo-producto">
          <small v-if="conversacion.vendedor">VENDEDOR</small>
          <b v-if="conversacion.vendedor">{{ conversacion.vendedor.nombre }}</b>
          <small>REFERENCIAS DE RECOJO</small>
          <b>{{ conversacion.producto.direccion_recoleccion || 'Sin referencias registradas' }}</b>
          <q-btn
            v-if="conversacion.producto.ubicacion_recoleccion_url"
            :href="conversacion.producto.ubicacion_recoleccion_url"
            target="_blank"
            flat
            dense
            no-caps
            color="primary"
            icon="map"
            label="Abrir ubicación de recojo"
          />
        </div>
      </div>
    </section>

    <template v-if="esAdministrador">
      <disponibilidad-comercial v-if="!operacion && conversacion.producto.id && conversacion.vendedor"
        :conversacion="conversacion" @confirmado="disponible = $event" @actualizada="emitir('actualizada')" />
      <section v-if="!operacion && puedeCrearOperacion" class="crear-operacion">
        <q-btn color="primary" unelevated no-caps label="Confirmar venta" :disable="!disponible" @click="mostrarFormulario = true" />
        <dialogo-detalle-solicitud v-if="mostrarFormulario" id-titulo="confirmar-venta" titulo="Confirmar venta" tamano="mediano"
          :ocupado="procesando" @cerrar="mostrarFormulario = false">
        <q-form id="form-confirmar-venta" class="crear-operacion" @submit="crear">
        <q-select v-if="propuestas.length > 1" v-model="propuestaSeleccionada" :options="opcionesPropuesta" emit-value map-options outlined dense label="Solicitud de origen" />
        <q-input v-if="!propuestas.length" v-model.number="cantidad" outlined dense type="number"
          min="1" max="9999" step="1" label="Cantidad" :rules="[validarCantidad]" hide-bottom-space />
        <q-input
          v-model.number="precioFinal"
          outlined
          dense
          hide-bottom-space
          type="number"
          min="0.01"
          step="0.01"
          prefix="Bs"
          :label="cantidadOperacion > 1 ? 'Precio final negociado por unidad' : 'Precio final negociado'"
          :readonly="propuestas.length > 0"
        />
        <q-input v-model.number="importeVendedor" outlined dense type="number" min="0.01" step="0.01"
           prefix="Bs" :label="`Importe acordado con vendedor${cantidadOperacion > 1 ? ' por unidad' : ''} (mínimo Bs ${dinero(precioVendedor ?? 0)})`" />
        <q-input
          v-model.number="costoEnvio"
          outlined
          dense
          hide-bottom-space
          type="number"
          min="0"
          step="0.01"
          prefix="Bs"
           label="Envío cobrado al comprador"
        />
         <q-input
           v-if="!ubicacionEntregaUrl || editarDireccion"
           v-model="direccionEntrega"
          outlined
          dense
          hide-bottom-space
          label="Dirección de entrega"
        />
         <div v-if="ubicacionEntregaUrl"
          class="ubicacion-comprador"
          :class="{ 'ubicacion-comprador--lista': ubicacionEntregaUrl }"
        >
          <q-icon :name="ubicacionEntregaUrl ? 'location_on' : 'location_off'" />
          <div>
            <strong>{{
              ubicacionEntregaUrl
                ? 'Ubicación del comprador recibida'
                : 'Falta ubicación del comprador'
            }}</strong>
            <small>{{
              ubicacionEntregaUrl
                ? 'Se usará como punto de entrega.'
                : 'Puedes registrar la dirección o referencia acordada.'
            }}</small>
          </div>
           <q-btn
            v-if="ubicacionEntregaUrl"
            :href="ubicacionEntregaUrl"
            target="_blank"
            flat
            round
            icon="open_in_new"
             aria-label="Abrir ubicación del comprador"
           />
           <q-btn flat dense no-caps label="Añadir referencia" @click="editarDireccion = true" />
        </div>
        <q-select
          v-model="modalidadCobro"
          outlined
          dense
          hide-bottom-space
          emit-value
          map-options
          :options="modalidades"
          label="Modalidad de cobro"
        />
        <q-input
          v-model="notas"
          outlined
          dense
          hide-bottom-space
          type="textarea"
          rows="2"
          label="Notas internas (opcional)"
        />
        <dl class="resumen-creacion">
           <div><dt>Total comprador</dt><dd>Bs {{ dinero(Number(precioFinal || 0) * cantidadOperacion + Number(costoEnvio || 0)) }}</dd></div>
           <div><dt>Margen del producto</dt><dd>Bs {{ dinero((Number(precioFinal || 0) - Number(importeVendedor || precioVendedor || 0)) * cantidadOperacion) }}</dd></div>
        </dl>
        <p v-if="precioInvalido" class="text-negative">El precio debe estar entre el mínimo y el publicado.</p>
        </q-form>
        <template #acciones><q-btn
          color="primary"
          unelevated
          no-caps
          icon="point_of_sale"
           label="Confirmar venta"
          :loading="procesando"
          type="submit"
           form="form-confirmar-venta"
             :disable="precioInvalido || (!direccionEntrega.trim() && !ubicacionEntregaUrl)"
         /></template>
        </dialogo-detalle-solicitud>
      </section>

      <q-banner v-else-if="!operacion" class="bg-grey-2 text-dark rounded-borders">
        Esta conversación no tiene un producto disponible para iniciar otra venta.
      </q-banner>
      <section v-else class="detalle-operacion">
        <div class="row q-gutter-xs">
          <q-btn v-if="operacion.qr" flat dense no-caps icon="download" label="Descargar QR vigente" @click="descargarQr" />
          <q-btn v-if="operacion.qr" flat dense no-caps icon="qr_code" label="Ver QR vigente" @click="mostrarQrAdmin = true" />
          <q-btn v-if="permiteAdjuntoExterno" flat dense no-caps icon="attach_file" label="Adjuntar comprobante externo" @click="mostrarExterno = true" />
        </div>
        <q-expansion-item v-if="operacion.comprobante" dense label="Historial de comprobantes" @show="cargarVersiones">
          <q-item v-for="version in versiones" :key="version.id">
            <q-item-section>
              <q-item-label>{{ version.nombre }}</q-item-label>
              <q-item-label caption>{{ version.estado.replace('_', ' ') }} · {{ version.origen }}<template v-if="version.motivo_rechazo"> · {{ version.motivo_rechazo }}</template></q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-btn flat round icon="download" :aria-label="`Descargar ${version.nombre}`" @click="descargarVersion(version)" />
            </q-item-section>
          </q-item>
        </q-expansion-item>
        <div class="detalle-operacion__cabecera">
          <div>
            <span>{{ operacion.producto_adquirido ? 'REVENTA' : 'VENTA' }}</span>
            <h3>{{ conversacion.producto.titulo }}</h3>
             <small>{{ operacion.codigo }}<template v-if="operacion.cantidad && operacion.cantidad > 1"> · {{ operacion.cantidad }} unidades</template></small>
          </div>
          <q-badge :color="colorEstado" :label="etiquetaEstado" />
        </div>
        <calificacion-vendedor :orden="operacion" @actualizada="emitir('actualizada')" />
        <section v-if="!finalizada" class="asignacion-delivery">
          <template v-if="operacion.envio?.delivery">
            <div class="asignacion-delivery__estado">
              <q-icon name="local_shipping" size="26px" />
              <div>
                <small>DELIVERY ASIGNADO</small>
                <strong>{{ operacion.envio.delivery.nombre }}</strong>
                <span>{{ etiquetaEnvio(operacion.envio.estado) }}</span>
              </div>
            </div>
            <q-btn flat dense no-caps color="primary" icon="open_in_new" label="Ver entregas" :to="{ name: 'administracion-envios' }" />
          </template>
          <template v-else>
            <div class="asignacion-delivery__estado asignacion-delivery__estado--pendiente">
              <q-icon name="person_pin_circle" size="26px" />
              <div><small>LOGÍSTICA</small><strong>Falta asignar un delivery</strong><span>Asígnalo antes de iniciar el recojo.</span></div>
            </div>
            <q-btn color="primary" unelevated no-caps icon="person_add" label="Asignar delivery" @click="abrirAsignacion" />
          </template>
        </section>
        <div v-if="operacion.comprobante" class="resumen-comprobante">
          <q-icon name="receipt_long" size="23px" />
          <div>
            <strong>Comprobante del comprador</strong>
            <span>{{ operacion.comprobante.nombre }}</span>
          </div>
          <q-btn
            v-if="!comprobantePendiente"
            flat
            round
            icon="visibility"
            aria-label="Ver comprobante del comprador"
            @click="mostrarComprobante = true"
          />
        </div>
        <div class="acciones-operacion">
          <q-btn
            v-if="siguienteAccion"
            color="primary"
            unelevated
            no-caps
            :label="siguienteAccion.etiqueta"
            :loading="procesando"
            @click="siguienteAccion.ejecutar()"
          />
          <p v-else-if="!finalizada" class="paso-operacion">
            {{
              operacion.estado === 'devolucion_pendiente'
                ? 'Devolución en curso.'
                : operacion.estado === 'comprobante_rechazado'
                ? 'Esperando un nuevo comprobante.'
                : 'Esperando el comprobante del comprador.'
            }}
          </p>
          <q-btn
            v-if="accionesSecundarias.length"
            flat
            round
            icon="more_horiz"
            aria-label="Más acciones de la operación"
            :disable="procesando"
          >
            <q-menu>
              <q-list>
                <q-item
                  v-for="opcion in accionesSecundarias"
                  :key="opcion.etiqueta"
                  v-close-popup
                  clickable
                  @click="opcion.ejecutar()"
                >
                  <q-item-section>{{ opcion.etiqueta }}</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </div>
        <q-banner
          v-if="operacion.pago_vendedor_reportado_en"
          class="bg-orange-1 text-dark rounded-borders"
        >
          <strong>Reclamo de pago del vendedor</strong>
          <div>{{ operacion.motivo_reporte_pago_vendedor }}</div>
        </q-banner>
        <div v-if="operacion.estado === 'devolucion_pendiente' && !operacion.producto_adquirido" class="estado-devolucion">
          <p>{{ operacion.motivo_cancelacion }}</p>
          <div v-if="operacion.producto_recibido_en">
            {{ operacion.producto_devuelto_en ? 'Producto devuelto al vendedor' : 'Pendiente: devolver el producto al vendedor' }}
          </div>
          <div v-if="operacion.pago_confirmado_en">
            {{ operacion.reembolsado_en ? 'Reembolso registrado' : 'Pendiente: reembolsar al comprador' }}
          </div>
          <div v-else>Sin cobro al comprador.</div>
        </div>
        <p v-else-if="finalizada && operacion.motivo_cancelacion">{{ operacion.motivo_cancelacion }}</p>
        <q-expansion-item label="Importes y ruta" icon="receipt_long">
          <dl>
            <div v-if="!operacion.producto_adquirido">
              <dt>Precio publicado</dt>
              <dd>Bs {{ dinero(operacion.precio_publicado) }}</dd>
            </div>
            <div v-if="!operacion.producto_adquirido">
              <dt>Precio mínimo</dt>
              <dd>Bs {{ dinero(operacion.precio_minimo_vendedor ?? 0) }}</dd>
            </div>
            <div>
              <dt>Precio final</dt>
              <dd>Bs {{ dinero(operacion.precio_final) }}</dd>
            </div>
            <div>
              <dt>Envío</dt>
              <dd>Bs {{ dinero(operacion.costo_envio) }}</dd>
            </div>
            <div>
              <dt>Total de la operación</dt>
              <dd>Bs {{ dinero(operacion.total_cobrado) }}</dd>
            </div>
            <div>
              <dt>Método de cobro</dt>
              <dd>{{ etiquetaMetodoPago }}</dd>
            </div>
            <div v-if="!operacion.producto_adquirido">
              <dt>Pago acordado al vendedor</dt>
              <dd>Bs {{ dinero(operacion.pago_vendedor) }}</dd>
            </div>
            <div v-if="!operacion.producto_adquirido && operacion.vendedor_pagado_en">
              <dt>Pago al vendedor</dt>
              <dd>{{ operacion.pago_vendedor_confirmado_en ? 'Confirmado por el vendedor' : 'Registrado' }}</dd>
            </div>
            <div v-if="operacion.gastos">
              <dt>Gastos</dt>
              <dd>Bs {{ dinero(operacion.gastos) }}</dd>
            </div>
            <div v-if="!operacion.producto_adquirido" class="utilidad">
              <dt>Utilidad actual</dt>
              <dd>Bs {{ dinero(operacion.utilidad) }}</dd>
            </div>
          </dl>

          <div v-if="operacion.ubicaciones" class="ubicaciones-operacion">
            <div v-if="!operacion.producto_adquirido">
              <small>RECOJO</small>
              <strong>{{ operacion.ubicaciones.recoleccion.direccion }}</strong>
              <a
                v-if="operacion.ubicaciones.recoleccion.url"
                :href="operacion.ubicaciones.recoleccion.url"
                target="_blank"
              >
                Abrir mapa
              </a>
            </div>
            <div>
              <small>ENTREGA</small>
              <strong>{{ operacion.ubicaciones.entrega.direccion }}</strong>
              <a
                v-if="operacion.ubicaciones.entrega.url"
                :href="operacion.ubicaciones.entrega.url"
                target="_blank"
              >
                Abrir mapa
              </a>
            </div>
          </div>
        </q-expansion-item>
        <q-expansion-item label="Seguimiento" icon="timeline">
          <seguimiento-operacion :orden="operacion" vista="admin" />
        </q-expansion-item>
      </section>
    </template>

    <dialogo-detalle-solicitud v-if="mostrarAsignacion && operacion" id-titulo="asignar-delivery"
      titulo="Asignar delivery" :referencia="operacion.codigo" tamano="pequeno" :ocupado="asignandoDelivery"
      @cerrar="mostrarAsignacion = false">
      <div class="formulario-asignacion">
        <p>Selecciona a la persona responsable del recojo, cobro cuando corresponda y entrega.</p>
        <q-select v-model="deliverySeleccionado" :options="opcionesDelivery" emit-value map-options outlined
          label="Delivery disponible" :loading="cargandoDeliveries" />
      </div>
      <template #acciones>
        <q-btn flat no-caps label="Cancelar" @click="mostrarAsignacion = false" />
        <q-btn color="primary" unelevated no-caps icon="local_shipping" label="Confirmar asignación"
          :disable="!deliverySeleccionado" :loading="asignandoDelivery" @click="guardarAsignacion" />
      </template>
    </dialogo-detalle-solicitud>

    <section v-if="!esAdministrador && operacion" class="pago-resumen">
      <div>
        <h3>{{ etiquetaEstado }}</h3>
         <small v-if="!compacta">{{ operacion.codigo }} · {{ conversacion.producto.titulo }}</small>
         <small v-if="operacion.cantidad && operacion.cantidad > 1">{{ operacion.cantidad }} unidades</small>
        <strong>Bs {{ dinero(operacion.total_cobrado) }} · {{ etiquetaMetodoPago }}</strong>
        <p v-if="!compacta">{{ descripcionCompra(operacion) }}</p>
        <router-link v-if="!compacta || !puedeAbrirPago" :to="{ name: 'ordenes', query: { orden: operacion.id } }">Ver seguimiento</router-link>
      </div>
      <q-btn
        v-if="puedeAbrirPago"
        color="primary"
        unelevated
        no-caps
        icon="qr_code_2"
        :label="operacion.estado === 'comprobante_rechazado' ? 'Reenviar comprobante' : 'Pagar por QR'"
        @click="mostrarPago = true"
      />
      <q-icon v-else-if="operacion.estado === 'reembolsada'" name="currency_exchange" color="primary" />
      <q-icon v-else-if="operacion.estado === 'cancelada'" name="cancel" color="negative" />
      <q-icon v-else-if="operacion.pago_confirmado_en" name="check_circle" color="positive" />
      <q-icon v-else name="hourglass_top" color="primary" />
    </section>

    <dialogo-detalle-solicitud v-if="esAdministrador && mostrarComprobante && operacion?.comprobante"
      id-titulo="revisar-comprobante-venta" titulo="Comprobante de cobro" :referencia="operacion.codigo"
      tamano="mediano" :ocupado="procesando" @cerrar="mostrarComprobante = false">
        <div class="vista-comprobante">
          <p>{{ operacion.comprobante.nombre }} · Total esperado: <strong>Bs {{ dinero(operacion.total_cobrado) }}</strong></p>
          <q-spinner v-if="cargandoComprobante" color="primary" size="32px" aria-label="Cargando comprobante" />
          <img
            v-else-if="urlComprobante && operacion.comprobante.mime.startsWith('image/')"
            :src="urlComprobante"
            alt="Comprobante de cobro"
          />
          <q-btn
            v-else-if="urlComprobante && operacion.comprobante.mime === 'application/pdf'"
            outline
            no-caps
            color="primary"
            icon="picture_as_pdf"
            label="Abrir PDF"
            :href="urlComprobante"
            target="_blank"
            rel="noopener noreferrer"
          />
          <p v-else>No se pudo mostrar la vista previa. Puedes intentar descargar el archivo.</p>
          <q-btn flat no-caps color="primary" icon="download" label="Descargar archivo" @click="descargarComprobante" />
        </div>
        <template v-if="comprobantePendiente" #acciones>
          <q-btn flat no-caps color="negative" label="Rechazar" :disable="procesando || !versionLeida" @click="rechazarComprobante" />
          <q-btn unelevated no-caps color="primary" label="Confirmar cobro" :disable="!versionLeida" :loading="procesando" @click="confirmarCobro" />
        </template>
    </dialogo-detalle-solicitud>

    <dialogo-detalle-solicitud v-if="!esAdministrador && mostrarPago && puedeAbrirPago && operacion?.qr"
      id-titulo="pagar-compra-qr" titulo="Pagar por QR" :referencia="operacion.codigo" tamano="mediano"
      :ocupado="procesando" @cerrar="mostrarPago = false">
        <div class="modal-pago__contenido">
          <p>Total pendiente: <strong>Bs {{ dinero(operacion.total_cobrado) }}</strong>. Revisaremos el comprobante antes de confirmar el pago.</p>
          <div class="pago-comprador__qr">
            <imagen-privada :src="`/ordenes/${operacion.id}/qr`" alt="QR para realizar el pago" />
          </div>
          <contacto-whatsapp institucional etiqueta="Solicitar QR por WhatsApp" :referencia="operacion.codigo"
            :mensaje="`Hola, equipo de Comarapa Market. ¿Podrían enviarme el QR para pagar ${conversacion.producto.titulo}? Total pendiente: Bs ${dinero(operacion.total_cobrado)}.`" />
          <q-btn
            class="pago-comprador__descarga"
            outline
            color="primary"
            no-caps
            icon="download"
            label="Descargar QR"
            :loading="descargando"
            @click="descargarQr"
          />
          <div class="carga-comprobante">
            <q-file
              v-model="archivo"
              outlined
              clearable
              accept="image/jpeg,image/png,image/webp,application/pdf"
              label="Seleccionar comprobante"
              max-file-size="6291456"
            >
              <template #prepend><q-icon name="attach_file" /></template>
            </q-file>
          </div>
        </div>
        <template #acciones><q-btn
              color="primary"
              unelevated
              no-caps
              icon="upload"
              label="Subir comprobante"
              :disable="!archivo"
              :loading="procesando"
              @click="enviarComprobante"
            /></template>
    </dialogo-detalle-solicitud>
    <dialogo-detalle-solicitud v-if="mostrarExterno && operacion" id-titulo="adjuntar-comprobante-externo"
      titulo="Adjuntar comprobante externo" :referencia="operacion.codigo" tamano="mediano" :ocupado="procesando" @cerrar="mostrarExterno = false">
      <q-form id="form-comprobante-externo" class="crear-operacion" @submit="adjuntarExterno">
        <p>El archivo quedará en revisión. Confirma el cobro después de verificar el ingreso.</p>
        <q-select v-model="origenExterno" outlined emit-value map-options :options="canalesComerciales.slice(1)" label="Recibido por" />
        <q-file v-model="archivoExterno" outlined accept="image/jpeg,image/png,image/webp,application/pdf" :max-file-size="6291456" label="Comprobante" />
        <q-input v-model="fechaRecepcion" outlined type="datetime-local" stack-label label="Fecha de recepción en Bolivia (opcional)" />
        <q-input v-model="observacionExterna" outlined label="Observación (opcional)" maxlength="1000" />
      </q-form>
      <template #acciones><q-btn color="primary" no-caps label="Adjuntar para revisión" type="submit" form="form-comprobante-externo"
        :disable="!origenExterno || !archivoExterno" :loading="procesando" /></template>
    </dialogo-detalle-solicitud>
    <dialogo-detalle-solicitud v-if="mostrarQrAdmin && operacion?.qr" id-titulo="qr-vigente-admin"
      titulo="QR institucional vigente" :referencia="operacion.codigo" tamano="mediano" @cerrar="mostrarQrAdmin = false">
      <div class="pago-comprador__qr">
        <imagen-privada :src="`/ordenes/${operacion.id}/qr`" alt="QR institucional vigente" />
      </div>
      <p>Descarga el archivo para enviarlo manualmente al comprador.</p>
      <template #acciones>
        <q-btn flat no-caps label="Descargar QR" icon="download" @click="descargarQr" />
        <q-btn v-if="archivoQrCompartible" flat no-caps label="Compartir archivo" icon="share" @click="compartirQr" />
      </template>
    </dialogo-detalle-solicitud>
    <dialogo-detalle-solicitud v-if="cobro && operacion" id-titulo="confirmar-cobro-real"
      :titulo="cobro.entrega ? 'Registrar cobro y entrega' : 'Registrar cobro'" :referencia="operacion.codigo" tamano="mediano" :ocupado="procesando" @cerrar="cobro = null">
      <q-form id="form-confirmar-cobro" class="crear-operacion" @submit="registrarCobro">
        <p>{{ conversacion.producto.titulo }} · {{ etiquetaMetodoPago }} · Pendiente: Bs {{ dinero(operacion.total_cobrado) }}</p>
         <p v-if="operacion.comprobante && cobro.version">Comprobante revisado: {{ operacion.comprobante.nombre }}</p>
         <q-expansion-item dense label="Registrar un cobro anterior">
           <q-input v-model="cobro.fecha" outlined type="datetime-local" stack-label label="Fecha efectiva en Bolivia" />
         </q-expansion-item>
        <q-input v-model="cobro.notas" outlined label="Observación (opcional)" maxlength="3000" />
        <q-input v-if="cobro.conciliacion" v-model="cobro.referencia" outlined label="Referencia bancaria" maxlength="120" />
        <q-checkbox v-model="cobro.confirmado" label="Confirmo que verifiqué el ingreso efectivo del importe" />
        <q-checkbox v-if="cobro.entrega" v-model="cobro.entregaConfirmada" label="Confirmo que entregué el producto" />
        <q-select v-if="cobro.entrega && !operacion.producto_aceptado_en" v-model="cobro.canalAceptacion" outlined emit-value map-options
          :options="canalesComerciales" label="Canal por el que el comprador confirmó su aceptación" />
      </q-form>
      <template #acciones><q-btn color="primary" no-caps label="Confirmar cobro" type="submit" form="form-confirmar-cobro"
         :disable="!cobro.confirmado || cobro.monto !== operacion.total_cobrado || (cobro.conciliacion && !cobro.referencia.trim())
          || (cobro.entrega && (!cobro.entregaConfirmada || (!operacion.producto_aceptado_en && !cobro.canalAceptacion)))" :loading="procesando" /></template>
    </dialogo-detalle-solicitud>
    <dialogo-detalle-solicitud v-if="confirmacion && operacion" id-titulo="confirmar-evento-venta"
      :titulo="confirmacion.titulo" :referencia="operacion.codigo" tamano="pequeno"
      :ocupado="procesando" @cerrar="confirmacion = null">
      <p>{{ confirmacion.mensaje }}</p>
      <q-select v-if="confirmacion.campo && confirmacion.campo !== 'motivo'" v-model="datoConfirmacion"
        outlined emit-value map-options :options="canalesComerciales" label="Canal confirmado" />
      <q-input v-else-if="confirmacion.campo === 'motivo'" v-model="datoConfirmacion"
        outlined type="textarea" autogrow maxlength="3000" label="Motivo" />
      <template #acciones><q-btn color="primary" unelevated no-caps label="Confirmar"
        :disable="Boolean(confirmacion.campo) && !datoConfirmacion.trim()" :loading="procesando" @click="guardarConfirmacion" /></template>
    </dialogo-detalle-solicitud>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import SeguimientoOperacion from './SeguimientoOperacion.vue';
import ContactoWhatsapp from './ContactoWhatsapp.vue';
import DialogoDetalleSolicitud from './DialogoDetalleSolicitud.vue';
import DisponibilidadComercial from './DisponibilidadComercial.vue';
import ImagenPrivada from './ImagenPrivada.vue';
import CalificacionVendedor from './CalificacionVendedor.vue';
import type { Conversacion } from 'src/models/Conversacion';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { asignarEnvio, listarDeliveries } from 'src/services/servicioEnvios';
import type { DeliveryDisponible } from 'src/models/Envio';
import { formatearEstadoProducto } from 'src/utils/estadoProducto';
import { descripcionCompra, etiquetaEstadoOperacion, operacionFinalizada, puedePagarPorQr, siguienteTareaVenta, etiquetasTareasVenta } from 'src/utils/estadoOperacion';
import {
  actualizarOperacion,
  canalesComerciales,
  crearOperacionDesdeConversacion,
  descargarArchivoOperacion,
  descargarComprobanteHistorico,
  obtenerArchivoOperacion,
  historialComprobantes,
  type VersionComprobante,
  subirComprobante,
} from 'src/services/servicioOperaciones';

const props = defineProps<{
  conversacion: Conversacion;
  esAdministrador: boolean;
  compacta?: boolean;
}>();
const emitir = defineEmits<{ actualizada: [] }>();
const q = useQuasar();
const operacion = computed(() => props.conversacion.operacion);
const deliveries = ref<DeliveryDisponible[]>([]);
const deliverySeleccionado = ref<number | null>(null);
const mostrarAsignacion = ref(false);
const cargandoDeliveries = ref(false);
const asignandoDelivery = ref(false);
const opcionesDelivery = computed(() => deliveries.value.map((delivery) => ({
  label: delivery.nombre,
  value: delivery.id,
})));
const puedeCrearOperacion = computed(() =>
  props.conversacion.puede_responder && props.conversacion.producto.estado === 'activo',
);
const propuestas = computed(() => props.conversacion.propuestas_confirmadas ?? []);
const propuestaSeleccionada = ref<number | null>(null);
const propuesta = computed(() => propuestas.value.length === 1
  ? propuestas.value[0]
  : propuestas.value.find(({ id }) => id === propuestaSeleccionada.value));
const opcionesPropuesta = computed(() => propuestas.value.map(({ id, solicitud_id, precio }) => ({
  value: id, label: `Solicitud #${solicitud_id} · Bs ${dinero(precio)}`,
})));
const precioInicial = computed(() => propuesta.value?.precio ?? props.conversacion.producto.precio);
const precioVendedor = computed(() => propuesta.value?.precio_vendedor ?? props.conversacion.producto.precio_minimo);
const precioFinal = ref(precioInicial.value);
const cantidad = ref<number | ''>(1);
const cantidadOperacion = computed(() => propuestas.value.length ? 1 : Number(cantidad.value));
const validarCantidad = (valor: number | string) =>
  (Number.isInteger(Number(valor)) && Number(valor) >= 1 && Number(valor) <= 9999)
  || 'Indica una cantidad entera entre 1 y 9.999.';
const costoEnvio = ref(0);
const direccionEntrega = ref('');
const ubicacionEntregaUrl = computed(() => props.conversacion.ubicacion_compartida_comprador ?? '');
const mostrarFormulario = ref(false);
const disponible = ref(false);
const importeVendedor = ref<number | null>(null);
const editarDireccion = ref(false);
const mostrarExterno = ref(false);
const mostrarQrAdmin = ref(false);
const archivoQrCompartible = ref<File>();
const versiones = ref<VersionComprobante[]>([]);
watch(() => [mostrarQrAdmin.value, operacion.value?.qr?.url_imagen] as const, async ([mostrar, url], _, cancelar) => {
  archivoQrCompartible.value = undefined;
  if (!mostrar || !url || !operacion.value || !navigator.canShare) return;
  let vigente = true;
  cancelar(() => { vigente = false; });
  try {
    const datos = await obtenerArchivoOperacion(operacion.value.id, 'qr');
    const extension = datos.type === 'image/jpeg' ? 'jpg' : datos.type === 'image/webp' ? 'webp' : 'png';
    const archivo = new File([datos], `qr-comarapa-market.${extension}`, { type: datos.type });
    if (vigente && navigator.canShare({ files: [archivo] })) archivoQrCompartible.value = archivo;
  } catch {
    // La descarga sigue disponible si el dispositivo no permite compartir archivos.
  }
});
async function compartirQr() {
  if (!archivoQrCompartible.value) return;
  try { await navigator.share({ files: [archivoQrCompartible.value] }); }
  catch (causa) {
    if (!(causa instanceof DOMException && causa.name === 'AbortError')) {
      q.notify({ type: 'info', message: 'Descarga el QR para enviarlo manualmente.' });
    }
  }
}
async function cargarVersiones() {
  const id = operacion.value?.id;
  if (!id) return;
  versiones.value = [];
  try {
    const resultado = await historialComprobantes(id);
    if (operacion.value?.id === id) versiones.value = resultado;
  } catch (causa) { q.notify({ type: 'negative', message: obtenerMensajeError(causa) }); }
}
async function descargarVersion(version: VersionComprobante) {
  if (!operacion.value) return;
  try { await descargarComprobanteHistorico(operacion.value.id, version); }
  catch (causa) { q.notify({ type: 'negative', message: obtenerMensajeError(causa) }); }
}
const origenExterno = ref('');
const fechaRecepcion = ref('');
const observacionExterna = ref('');
const archivoExterno = ref<File | null>(null);
const cobro = ref<{
  monto: number; fecha: string; notas: string; confirmado: boolean; version?: string | undefined;
  entrega: boolean; entregaConfirmada: boolean; canalAceptacion: string;
  conciliacion: boolean; referencia: string;
} | null>(null);
const permiteAdjuntoExterno = computed(() => {
  const orden = operacion.value;
  return orden?.metodo_pago === 'qr' && !operacionFinalizada(orden) && orden.estado !== 'devolucion_pendiente'
    && !orden.pago_confirmado_en && (orden.momento_pago !== 'contra_entrega' || !!orden.producto_aceptado_en);
});
const modalidadCobro = ref<'efectivo' | 'qr_entrega' | 'qr_anticipado'>('efectivo');
const modalidades = [
  { label: 'Efectivo contra entrega', value: 'efectivo' },
  { label: 'QR contra entrega', value: 'qr_entrega' },
  { label: 'QR anticipado (a pedido del comprador)', value: 'qr_anticipado' },
];
const precioInvalido = computed(() => {
  const minimo = precioVendedor.value;
  const precio = Number(precioFinal.value);
  return (propuestas.value.length > 1 && !propuesta.value) || minimo == null || !Number.isFinite(precio) || precio < minimo || precio > props.conversacion.producto.precio || precio <= 0;
});
const notas = ref('');
const archivo = ref<File | null>(null);
const procesando = ref(false);
const descargando = ref(false);
const mostrarPago = ref(false);
const mostrarComprobante = ref(false);
const versionLeida = ref('');
const urlComprobante = ref('');
const cargandoComprobante = ref(false);
const ruta = useRoute();
const enrutador = useRouter();
const metodos = [
  { label: 'QR', value: 'qr' },
  { label: 'Efectivo', value: 'efectivo' },
];
const etiquetaMetodoPago = computed(() => {
  const metodo = operacion.value?.metodo_pago;
  return metodo === 'transferencia'
    ? 'Transferencia'
    : metodos.find(({ value }) => value === metodo)?.label;
});
const etiquetaEstado = computed(
  () => operacion.value ? etiquetaEstadoOperacion(operacion.value, props.esAdministrador ? 'admin' : 'compras') : 'Sin operación',
);
const colorEstado = computed(() =>
  ['cancelada', 'reembolsada', 'devuelta', 'devolucion_pendiente'].includes(operacion.value?.estado ?? '')
    ? 'negative'
    : operacion.value?.estado === 'completada'
      ? 'positive'
      : 'primary',
);
const finalizada = computed(() =>
  Boolean(operacion.value && operacionFinalizada(operacion.value)),
);
const comprobantePendiente = computed(() => operacion.value?.estado === 'comprobante_enviado');
const siguienteAccion = computed(() => {
  const orden = operacion.value;
  if (!orden) return null;
  const tarea = siguienteTareaVenta(orden);
  if (orden.envio && ['recoger', 'cobrar', 'entregar'].includes(tarea ?? '')) return null;
  if (!orden.envio && tarea === 'recoger') return { etiqueta: 'Asignar delivery', ejecutar: () => { void abrirAsignacion(); } };
  switch (tarea) {
    case 'reclamo': return { etiqueta: etiquetasTareasVenta.reclamo, ejecutar: resolverReclamo };
    case 'devolver': return {
      etiqueta: etiquetasTareasVenta.devolver,
      ejecutar: () => confirmar('confirmar_devolucion', orden.producto_adquirido
        ? '¿Comarapa Market recibió el producto de vuelta?' : '¿El vendedor recibió el producto de vuelta?'),
    };
    case 'reembolsar': return accionReembolsar;
    case 'recoger': return accionRecoger;
    case 'aceptar': return { etiqueta: etiquetasTareasVenta.aceptar, ejecutar: aceptarProducto };
    case 'habilitar_qr': return { etiqueta: etiquetasTareasVenta.habilitar_qr, ejecutar: () => void accion('habilitar_qr') };
    case 'revisar': return { etiqueta: etiquetasTareasVenta.revisar, ejecutar: () => { mostrarComprobante.value = true; } };
    case 'cobrar': return { etiqueta: etiquetasTareasVenta.cobrar, ejecutar: confirmarCobro };
    case 'entregar': return { etiqueta: etiquetasTareasVenta.entregar, ejecutar: () => confirmar('confirmar_entrega', '¿Ya entregaste el producto al comprador?') };
    case 'pagar': return { etiqueta: 'Ir a pagos pendientes', ejecutar: () => {
      void enrutador.push({ name: 'administracion-operaciones', query: { tab: 'pagos', codigo: orden.codigo } });
    } };
    case 'confirmar_recepcion_pago': return { etiqueta: 'Registrar confirmación del vendedor', ejecutar: confirmarRecepcionVendedor };
    default: return null;
  }
});

async function abrirAsignacion(): Promise<void> {
  mostrarAsignacion.value = true;
  deliverySeleccionado.value = null;
  cargandoDeliveries.value = true;
  try {
    deliveries.value = await listarDeliveries();
    if (!deliveries.value.length) q.notify({ type: 'warning', message: 'No existen cuentas delivery activas.' });
  } catch (causa) {
    q.notify({ type: 'negative', message: obtenerMensajeError(causa) });
  } finally {
    cargandoDeliveries.value = false;
  }
}

async function guardarAsignacion(): Promise<void> {
  if (!operacion.value || !deliverySeleccionado.value || asignandoDelivery.value) return;
  asignandoDelivery.value = true;
  try {
    await asignarEnvio(operacion.value.id, deliverySeleccionado.value);
    mostrarAsignacion.value = false;
    q.notify({ type: 'positive', message: 'Delivery asignado y notificado.' });
    emitir('actualizada');
  } catch (causa) {
    q.notify({ type: 'negative', message: obtenerMensajeError(causa) });
  } finally {
    asignandoDelivery.value = false;
  }
}

function etiquetaEnvio(estado: string): string {
  return ({
    asignado: 'Asignado, pendiente de iniciar recojo',
    en_camino_recoleccion: 'En camino al recojo',
    recogido: 'Producto recogido',
    en_camino_entrega: 'En camino a la entrega',
    entregado: 'Producto entregado',
    entrega_fallida: 'Entrega con incidencia',
    cancelado: 'Envío cancelado',
  } as Record<string, string>)[estado] ?? 'Pendiente de asignación';
}
const accionRecoger = {
  etiqueta: 'Registrar recojo',
  ejecutar: () => confirmar('confirmar_recepcion', '¿Ya recogiste el producto del vendedor?'),
};
const accionReembolsar = { etiqueta: 'Registrar reembolso total', ejecutar: registrarReembolso };

function aceptarProducto() {
  confirmar('registrar_aceptacion', 'Selecciona cómo confirmó el comprador que acepta el producto.',
    { titulo: 'Registrar aceptación del comprador', campo: 'canal_aceptacion' });
}

function confirmarRecepcionVendedor() {
  confirmar('confirmar_recepcion_vendedor', 'Selecciona el canal por el que el vendedor confirmó la recepción.',
    { titulo: 'Confirmar recepción del pago', campo: 'canal_recepcion_pago' });
}

const accionesSecundarias = computed(() => {
  const orden = operacion.value;
  const opciones: { etiqueta: string; ejecutar: () => void }[] = [];
  if (!orden) return opciones;
  if (orden.ubicaciones?.recoleccion.url || orden.ubicaciones?.entrega.url) {
    opciones.push({ etiqueta: 'Compartir ruta', ejecutar: compartirUbicaciones });
  }
  if (orden.producto_adquirido && orden.estado === 'completada') opciones.push({ etiqueta: 'Iniciar devolución', ejecutar: iniciarDevolucion });
  if (finalizada.value) return opciones;
  if (orden.estado === 'devolucion_pendiente') {
    if (orden.producto_recibido_en && !orden.producto_devuelto_en && orden.pago_confirmado_en && !orden.reembolsado_en) {
      opciones.push(accionReembolsar);
    }
    return opciones;
  }
  if (!orden.pago_confirmado_en && (!orden.producto_recibido_en || orden.producto_adquirido) && !comprobantePendiente.value) {
    if (!orden.verificar_ausencia_cobro) opciones.push({ etiqueta: 'Cancelar operación', ejecutar: cancelar });
  }
  if (((orden.producto_recibido_en && !orden.producto_adquirido) || orden.pago_confirmado_en) && !orden.producto_entregado_en &&
    !orden.vendedor_pagado_en && !comprobantePendiente.value && !orden.verificar_ausencia_cobro) {
    opciones.push({ etiqueta: 'Iniciar devolución', ejecutar: iniciarDevolucion });
  }
  if (orden.momento_pago && orden.producto_recibido_en && orden.metodo_pago === 'efectivo' && !orden.producto_entregado_en && !orden.pago_confirmado_en) {
    opciones.push({ etiqueta: 'Registrar cobro y entrega', ejecutar: () => abrirCobro(true) });
  }
  if (orden.verificar_ausencia_cobro && !comprobantePendiente.value) {
    opciones.push({
      etiqueta: 'Verificar que no ingresó un pago',
      ejecutar: () => confirmar('verificar_sin_cobro', 'Confirma solo si revisaste la cuenta y no ingresó un pago. Se deshabilitará el QR.'),
    });
    opciones.push({ etiqueta: 'Registrar ingreso QR verificado', ejecutar: verificarIngresoQr });
  }
  if (orden.producto_recibido_en && !orden.producto_entregado_en && orden.estado !== 'en_camino' && !orden.producto_aceptado_en) {
    opciones.push({
      etiqueta: 'Avisar salida (opcional)',
      ejecutar: () => confirmar('marcar_en_camino', '¿El producto ya salió para la entrega?'),
    });
  }
  return opciones;
});
const puedeAbrirPago = computed(() => Boolean(operacion.value && puedePagarPorQr(operacion.value)));
type CampoConfirmacion = 'motivo' | 'canal_aceptacion' | 'canal_recepcion_pago';
const confirmacion = ref<{
  id: number; nombre: string; mensaje: string; titulo: string; campo?: CampoConfirmacion;
  extras: Record<string, unknown>;
} | null>(null);
const datoConfirmacion = ref('');

function dinero(valor: number): string {
  return Number(valor || 0).toLocaleString('es-BO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
async function ejecutar(tarea: () => Promise<unknown>): Promise<boolean> {
  if (procesando.value) return false;
  procesando.value = true;
  try {
    await tarea();
    emitir('actualizada');
    return true;
  } catch (error) {
    q.notify({ type: 'negative', message: obtenerMensajeError(error) });
    return false;
  } finally {
    procesando.value = false;
  }
}
async function crear(): Promise<void> {
  if (precioInvalido.value || (!direccionEntrega.value.trim() && !ubicacionEntregaUrl.value) || !Number.isFinite(Number(costoEnvio.value)) || Number(costoEnvio.value) < 0) {
    q.notify({ type: 'warning', message: 'Completa el precio y la dirección de entrega.' });
    return;
  }
   if (!disponible.value) return;
   const creado = await ejecutar(() =>
    crearOperacionDesdeConversacion(props.conversacion.id, {
       precio_final: precioFinal.value,
       cantidad: cantidadOperacion.value,
      ...(propuesta.value ? { propuesta_id: propuesta.value.id } : {}),
      costo_envio: costoEnvio.value || 0,
      ...(direccionEntrega.value.trim() ? { direccion_entrega: direccionEntrega.value.trim() } : {}),
      ...(ubicacionEntregaUrl.value.trim()
        ? { ubicacion_entrega_url: ubicacionEntregaUrl.value.trim() }
        : {}),
      metodo_pago: modalidadCobro.value === 'efectivo' ? 'efectivo' : 'qr',
      ...(modalidadCobro.value !== 'efectivo'
        ? { momento_pago: modalidadCobro.value === 'qr_anticipado' ? 'anticipado' : 'contra_entrega' } : {}),
       ...(notas.value ? { notas: notas.value } : {}),
       ...(importeVendedor.value ? { importe_vendedor: importeVendedor.value } : {}),
    }),
   );
   if (creado) mostrarFormulario.value = false;
}
async function accion(nombre: string, extras: Record<string, unknown> = {}): Promise<void> {
  if (!operacion.value) return;
  await ejecutar(() => actualizarOperacion(operacion.value!.id, { accion: nombre, ...extras }));
}
function confirmar(nombre: string, mensaje: string, opciones?: {
  titulo?: string; campo?: CampoConfirmacion; extras?: Record<string, unknown>;
}): void {
  if (!operacion.value) return;
  datoConfirmacion.value = '';
  confirmacion.value = {
    id: operacion.value.id, nombre, mensaje, titulo: opciones?.titulo ?? 'Confirmar acción',
    ...(opciones?.campo ? { campo: opciones.campo } : {}), extras: opciones?.extras ?? {},
  };
}
async function guardarConfirmacion() {
  const actual = confirmacion.value;
  const valor = datoConfirmacion.value.trim();
  if (!actual || actual.id !== operacion.value?.id || (actual.campo && !valor)) return;
  const guardado = await ejecutar(() => actualizarOperacion(actual.id, {
    accion: actual.nombre, ...actual.extras, ...(actual.campo ? { [actual.campo]: valor } : {}),
  }));
  if (guardado) confirmacion.value = null;
}
function confirmarCobro(): void {
  abrirCobro(false);
}
function abrirCobro(entrega: boolean, conciliacion = false): void {
  if (!operacion.value) return;
  const version = versionLeida.value;
  if (operacion.value.metodo_pago === 'qr' && !conciliacion && !version) return;
  mostrarComprobante.value = false;
  cobro.value = { monto: operacion.value.total_cobrado, fecha: '', notas: '', confirmado: false,
    version, entrega, entregaConfirmada: false, canalAceptacion: '', conciliacion, referencia: '' };
}
async function registrarCobro() {
  const datos = cobro.value;
  if (!operacion.value || !datos?.confirmado || datos.monto !== operacion.value.total_cobrado
    || (datos.conciliacion && !datos.referencia.trim())
    || (datos.entrega && (!datos.entregaConfirmada || (!operacion.value.producto_aceptado_en && !datos.canalAceptacion)))) return;
  const guardado = await ejecutar(() => actualizarOperacion(operacion.value!.id, {
    accion: datos.conciliacion ? 'confirmar_ingreso_qr' : datos.entrega ? 'confirmar_cobro_y_entrega' : 'confirmar_pago',
     monto: datos.monto, ...(datos.fecha ? { fecha_evento: datos.fecha } : {}), notas: datos.notas, ingreso_verificado: true,
    ...(datos.entrega && datos.canalAceptacion ? { aceptacion_confirmada: true, canal_aceptacion: datos.canalAceptacion } : {}),
    ...(datos.conciliacion ? { referencia: datos.referencia.trim() } : datos.version ? { version_comprobante: datos.version } : {}),
  }));
  if (guardado) cobro.value = null;
}
async function adjuntarExterno() {
  const archivo = archivoExterno.value;
  if (!operacion.value || !archivo || !origenExterno.value) return;
  const guardado = await ejecutar(() => subirComprobante(operacion.value!.id, archivo, origenExterno.value, fechaRecepcion.value, observacionExterna.value));
  if (guardado) {
    mostrarExterno.value = false;
    archivoExterno.value = null;
    origenExterno.value = '';
    fechaRecepcion.value = '';
    observacionExterna.value = '';
  }
}
function verificarIngresoQr(): void {
  abrirCobro(false, true);
}
function rechazarComprobante(): void {
  const version = versionLeida.value;
  if (!version) return;
  confirmar('rechazar_comprobante', 'Indica el motivo para el comprador.',
    { titulo: 'Rechazar comprobante', campo: 'motivo', extras: { version_comprobante: version } });
  mostrarComprobante.value = false;
}
function cancelar(): void {
  confirmar('cancelar', 'Indica el motivo de cancelación.', { titulo: 'Cancelar operación', campo: 'motivo' });
}
function iniciarDevolucion(): void {
  confirmar('iniciar_devolucion', 'Indica por qué se devuelve el producto. Si hubo un cobro, registra el reembolso por separado.',
    { titulo: 'Iniciar devolución', campo: 'motivo' });
}
function registrarReembolso(): void {
  if (!operacion.value) return;
  confirmar('registrar_reembolso', `Confirma solo si ya devolviste Bs ${dinero(operacion.value.total_cobrado)} al comprador.`,
    { titulo: 'Registrar reembolso total' });
}
function resolverReclamo(): void {
  confirmar('resolver_reclamo_vendedor', 'Indica cómo atendiste el problema. El vendedor recibirá tu respuesta.',
    { titulo: 'Resolver reclamo del vendedor', campo: 'motivo' });
}
async function enviarComprobante(): Promise<void> {
  if (!operacion.value || !archivo.value) return;
  const enviado = await ejecutar(() => subirComprobante(operacion.value!.id, archivo.value!));
  if (enviado) {
    archivo.value = null;
    mostrarPago.value = false;
    q.notify({ type: 'positive', message: 'Comprobante enviado para revisión.' });
  }
}
async function descargarQr(): Promise<void> {
  if (!operacion.value) return;
  descargando.value = true;
  try {
    await descargarArchivoOperacion(operacion.value.id, 'qr', `qr-${operacion.value.codigo}.png`);
    q.notify({ type: 'positive', message: 'QR descargado correctamente.' });
  } catch (error) {
    q.notify({ type: 'negative', message: obtenerMensajeError(error) });
  } finally {
    descargando.value = false;
  }
}
async function descargarComprobante(): Promise<void> {
  if (!operacion.value) return;
  try {
    await descargarArchivoOperacion(
      operacion.value.id,
      'comprobante',
      operacion.value.comprobante?.nombre ?? 'comprobante',
    );
  } catch (error) {
    q.notify({ type: 'negative', message: obtenerMensajeError(error) });
  }
}
function compartirUbicaciones(): void {
  const ubicaciones = operacion.value?.ubicaciones;
  if (!ubicaciones) return;
  const texto = [
    `Recojo: ${ubicaciones.recoleccion.direccion ?? '-'}`,
    ubicaciones.recoleccion.url,
    `Entrega: ${ubicaciones.entrega.direccion ?? '-'}`,
    ubicaciones.entrega.url,
  ]
    .filter(Boolean)
    .join('\n');
  window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener,noreferrer');
}
watch(
  precioInicial,
  (valor) => {
    if (!operacion.value) precioFinal.value = valor;
  },
);
watch(
  [
    mostrarComprobante,
    () => operacion.value?.id,
    () => operacion.value?.comprobante?.version,
  ],
  async ([visible, id, version], _, alLimpiar) => {
    if (!visible || !id || !version) return;
    let activo = true;
    alLimpiar(() => {
      activo = false;
      if (urlComprobante.value) URL.revokeObjectURL(urlComprobante.value);
      urlComprobante.value = '';
      versionLeida.value = '';
    });
    cargandoComprobante.value = true;
    try {
      const archivo = await obtenerArchivoOperacion(id, 'comprobante', version);
      if (activo) {
        urlComprobante.value = URL.createObjectURL(archivo);
        versionLeida.value = version;
      }
    } catch (error) {
      if (activo) q.notify({ type: 'negative', message: obtenerMensajeError(error) });
    } finally {
      if (activo) cargandoComprobante.value = false;
    }
  },
);
watch(comprobantePendiente, (pendiente) => {
  if (!pendiente) mostrarComprobante.value = false;
});
watch([puedeAbrirPago, () => ruta.query.pago], ([disponible, solicitado]) => {
  if (!disponible) mostrarPago.value = false;
  if (!props.esAdministrador && disponible && solicitado === '1') {
    mostrarPago.value = true;
    void enrutador.replace({ query: { ...ruta.query, pago: undefined } });
  }
}, { immediate: true });

</script>

<style scoped lang="scss">
.panel-operacion {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  min-height: 0;
  height: 100%;
  padding: 10px;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: var(--panel-neutro);
  overflow-wrap: anywhere;
}
.producto-operacion,
.crear-operacion,
.detalle-operacion,
.pago-comprador {
  overflow: hidden;
  border: 1px solid var(--borde);
  border-radius: var(--radio-panel);
  background: var(--fondo);
  box-shadow: var(--sombra-panel);
}
.producto-operacion {
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr);
  flex: 0 0 auto;
  min-height: 92px;
}
.producto-operacion > .q-img {
  width: 92px;
  height: 100%;
}
.producto-operacion > div,
.crear-operacion,
.detalle-operacion,
.pago-comprador {
  padding: 12px;
}
.producto-operacion span,
.detalle-operacion__cabecera span {
  color: var(--primario);
  font-size: var(--tam-etiqueta);
  font-weight: 600;
  letter-spacing: 0.08em;
}
.producto-operacion h2 {
  margin: 2px 0;
  font-size: var(--tam-titulo-tarjeta);
  line-height: 1.2;
}
.producto-operacion strong {
  color: var(--primario-oscuro);
  font-size: 0.98rem;
}
.producto-operacion p {
  margin: 3px 0 0;
  color: var(--texto-secundario);
  font-size: 0.72rem;
}
.producto-operacion .estado-producto {
  color: var(--verde-principal);
  font-weight: 700;
}
.precios-producto {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  margin-top: 8px;
}
.precios-producto > div {
  display: grid;
  gap: 1px;
  padding: 7px;
  border-radius: 9px;
  background: var(--panel-azul);
}
.precios-producto small,
.recojo-producto > small {
  color: var(--texto-secundario);
  font-size: var(--tam-etiqueta);
  font-weight: 600;
  letter-spacing: 0.04em;
}
.precios-producto strong {
  font-size: 0.78rem;
}
.recojo-producto {
  display: grid;
  gap: 4px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--borde);
}
.recojo-producto b {
  font-size: 0.7rem;
  line-height: 1.3;
}
.recojo-producto .q-btn {
  justify-self: start;
  font-size: 0.68rem;
}
.ubicacion-comprador {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px;
  border: 1px solid var(--borde);
  border-radius: 10px;
  background: var(--fondo-secundario);
}
.ubicacion-comprador--lista {
  border-color: color-mix(in srgb, var(--primario) 50%, var(--borde));
  background: color-mix(in srgb, var(--primario) 6%, var(--fondo));
}
.ubicacion-comprador > .q-icon {
  color: var(--primario);
  font-size: 24px;
}
.ubicacion-comprador > div {
  display: grid;
  min-width: 0;
  flex: 1;
}
.ubicacion-comprador strong {
  font-size: 0.72rem;
}
.ubicacion-comprador small {
  color: var(--texto-secundario);
  font-size: 0.64rem;
}
.crear-operacion {
  display: grid;
  gap: 8px;
  flex: 0 0 auto;
}
.resumen-creacion { display: grid; gap: 6px; margin: 4px 0; padding: 10px; background: var(--fondo-secundario); border-radius: 10px; }
.resumen-creacion > div { display: flex; justify-content: space-between; gap: 8px; }
.resumen-creacion dd { margin: 0; font-weight: 700; }
.crear-operacion h3,
.crear-operacion p {
  margin: 0;
}
.crear-operacion h3 {
  font-size: 1.25rem;
  line-height: 1.12;
}
.crear-operacion p {
  color: var(--texto-secundario);
  font-size: 0.74rem;
  line-height: 1.35;
}
.crear-operacion :deep(.q-field__control) {
  min-height: 42px;
}
.crear-operacion :deep(textarea) {
  min-height: 40px !important;
}
.detalle-operacion__cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.detalle-operacion__cabecera h3 {
  margin: 2px 0;
  font-size: 1.05rem;
}
.detalle-operacion dl {
  display: grid;
  gap: 7px;
  margin: 16px 0;
}
.detalle-operacion dl div {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 10px;
  font-size: 0.82rem;
}
.detalle-operacion dt {
  color: var(--texto-secundario);
}
.detalle-operacion dd {
  margin: 0;
  font-weight: 700;
  text-align: end;
  font-variant-numeric: tabular-nums;
}
.detalle-operacion .utilidad {
  padding-top: 8px;
  border-top: 1px solid var(--borde);
  color: var(--primario-oscuro);
}
.acciones-operacion {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.acciones-operacion > :first-child:not(:last-child) {
  flex: 1;
}
.paso-operacion {
  margin: 0;
  color: var(--texto-secundario);
}
.estado-devolucion {
  margin: 12px 0;
  color: var(--texto-secundario);
}
.resumen-comprobante {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 12px 0;
  padding: 10px;
  border: 1px solid var(--borde);
  border-radius: 12px;
}
.resumen-comprobante > div {
  flex: 1;
  min-width: 0;
}
.resumen-comprobante span {
  display: block;
  overflow-wrap: anywhere;
  color: var(--texto-secundario);
  font-size: 0.8rem;
}
.modal-comprobante {
  width: min(620px, 90vw);
}
.vista-comprobante {
  display: grid;
  justify-items: center;
  gap: 12px;
}
.vista-comprobante img {
  max-width: 100%;
  max-height: 55dvh;
  object-fit: contain;
}
.estado-comprobante {
  display: flex;
  gap: 10px;
  align-items: center;
  margin: 12px 0;
  padding: 11px;
  border-radius: 12px;
  background: var(--coral-suave);
}
.ubicaciones-operacion {
  display: grid;
  gap: 8px;
  margin: 12px 0;
  padding: 10px;
  border: 1px solid var(--borde);
  border-radius: 12px;
}
.ubicaciones-operacion > div {
  display: grid;
  gap: 2px;
}
.ubicaciones-operacion small {
  color: var(--texto-secundario);
  font-size: 0.6rem;
  font-weight: 800;
}
.ubicaciones-operacion strong {
  font-size: 0.78rem;
}
.ubicaciones-operacion a {
  color: var(--primario);
  font-size: 0.72rem;
}
.aviso-qr {
  margin: 0;
  color: var(--texto-secundario);
  font-size: 0.82rem;
}
.panel-operacion--comprador {
  height: auto;
  padding: 0;
  overflow: visible;
  background: transparent;
}
.pago-resumen {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--borde);
  border-radius: 16px;
  background: var(--fondo);
  box-shadow: var(--sombra-suave);
}
.pago-resumen > div {
  display: grid;
  gap: 2px;
}
.pago-resumen h3 {
  margin: 0;
  color: var(--texto-oscuro);
  font-size: 0.9rem;
}
.pago-resumen strong {
  color: var(--primario-oscuro);
  font-size: 0.86rem;
}
.pago-resumen > .q-icon {
  font-size: 28px;
}
.panel-operacion--compacta .pago-resumen {
  padding: 7px 10px;
  border-radius: 0;
  border: 0;
  box-shadow: none;
}
.panel-operacion--compacta .pago-resumen .q-btn { flex-shrink: 0; }
.panel-operacion--compacta .pago-resumen h3 { line-height: 1.25; }
.qr-vendedor { display: grid; justify-items: center; gap: 6px; text-align: center; }
.qr-vendedor img {
  display: block;
  width: min(100%, 290px);
  max-height: min(35dvh, 290px);
  object-fit: contain;
  padding: 10px;
  background: #fff;
  border-radius: 10px;
}
.qr-vendedor p { margin: 0; color: var(--texto-secundario); }
.modal-pago {
  width: min(92vw, 430px);
  max-height: 90dvh;
  overflow: auto;
  border-radius: 22px;
  background: var(--fondo);
}
.modal-pago__cabecera {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px;
  border-bottom: 1px solid var(--borde);
}
.modal-pago__cabecera > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 18px;
  min-width: 0;
  flex: 1;
}
.modal-pago__cabecera h3 {
  margin: 0;
  color: var(--texto-oscuro);
  font-size: 1.05rem;
}
.modal-pago__cabecera strong {
  color: var(--primario-oscuro);
  font-size: 1rem;
  white-space: nowrap;
}
.modal-pago__contenido {
  display: grid;
  gap: 14px;
  padding: 16px;
}
.pago-comprador__qr {
  display: grid;
  width: min(100%, 260px);
  margin: auto;
  padding: 10px;
  border: 1px solid var(--borde);
  border-radius: 16px;
  background: #fff;
  place-items: center;
}
.pago-comprador__qr img {
  display: block;
  width: 100%;
  height: auto;
  object-fit: contain;
}
.pago-comprador__descarga {
  width: min(100%, 260px);
  margin: auto;
}
.carga-comprobante {
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 2px solid color-mix(in srgb, var(--primario) 32%, var(--borde));
  border-radius: 14px;
  background: color-mix(in srgb, var(--primario) 7%, var(--fondo));
}
.carga-comprobante :deep(.q-field__control) {
  background: var(--fondo);
}
.estado-comprobante--correcto {
  color: var(--primario-oscuro);
  background: var(--coral-suave);
}
.asignacion-delivery {
  display: grid;
  gap: 10px;
  margin: 12px 0;
  padding: 12px;
  border: 1px solid color-mix(in srgb, var(--primario) 30%, var(--borde));
  border-radius: 14px;
  background: color-mix(in srgb, var(--primario) 6%, var(--fondo));
}
.asignacion-delivery__estado {
  display: flex;
  gap: 10px;
  align-items: center;
  color: var(--primario);
}
.asignacion-delivery__estado > div { display: grid; min-width: 0; }
.asignacion-delivery__estado small { font-size: .62rem; font-weight: 800; letter-spacing: .1em; }
.asignacion-delivery__estado strong { color: var(--texto-principal); }
.asignacion-delivery__estado span { color: var(--texto-secundario); font-size: .75rem; }
.asignacion-delivery__estado--pendiente { color: #b37600; }
.formulario-asignacion { display: grid; gap: 14px; }
.formulario-asignacion p { margin: 0; color: var(--texto-secundario); }
@media (max-width: 760px) {
  .panel-operacion {
    padding: 10px;
  }
  .panel-operacion--comprador {
    padding: 0;
  }
  .producto-operacion {
    display: grid;
    grid-template-columns: 100px 1fr;
  }
  .producto-operacion .q-img {
    height: 100%;
  }
  .producto-operacion > div {
    padding: 12px;
  }
}
</style>
