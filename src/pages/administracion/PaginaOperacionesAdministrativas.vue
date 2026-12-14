<template>
  <q-page class="pagina-admin">
    <header class="encabezado-ops cabecera-gestion">
      <div>
        <span>ADMINISTRACIÓN</span>
        <div class="encabezado-ops__titulo">
          <q-icon :name="encabezado.icono" />
          <h1>{{ encabezado.titulo }}</h1>
        </div>
        <p>{{ encabezado.descripcion }}</p>
      </div>
      <q-btn
        unelevated
        round
        class="accion-secundaria"
        icon="refresh"
        aria-label="Actualizar módulo"
        :loading="refrescando"
        @click="refrescarModulo"
      />
    </header>

    <q-banner v-if="error" class="bg-red-1 text-negative q-mb-md rounded-borders">
      {{ error }}
      <template #action>
        <q-btn flat no-caps label="Reintentar" @click="cargar" />
      </template>
    </q-banner>

    <section class="panel-operaciones" :aria-label="`Módulo ${encabezado.titulo}`">
      <div v-if="moduloActual === 'soporte'">
        <q-linear-progress v-if="cargando" indeterminate />
        <div v-if="!soporte.length && !cargando" class="vacio">
          No hay solicitudes de soporte.
        </div>
        <q-list v-else-if="soporte.length" class="lista-gestion superficie-gestion" separator>
          <q-item v-for="solicitud in soporte" :key="solicitud.id" class="fila-gestion">
            <q-item-section avatar>
              <q-avatar color="blue-1" text-color="secondary" icon="support_agent" />
            </q-item-section>
            <q-item-section>
              <q-item-label class="text-weight-bold">{{ solicitud.asunto }}</q-item-label>
              <q-item-label caption>
                {{ solicitud.usuario?.name }} · Asistencia ·
                {{ horaSolicitud.format(new Date(solicitud.created_at)) }}
              </q-item-label>
              <q-item-label v-if="solicitud.producto" class="producto-vinculado">
                <q-icon name="inventory_2" /> {{ solicitud.producto.titulo }}
              </q-item-label>
              <q-item-label class="q-mt-xs" lines="2">{{ solicitud.mensaje }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-badge class="etiqueta-estado" :class="tonoAtencion(solicitud.estado)" :label="estadoAtencion(solicitud.estado)" />
              <q-btn
                class="accion-consulta"
                unelevated
                icon="reply"
                no-caps
                label="Ver detalle"
                @click="abrirAtencion({ tipo: 'soporte', registro: solicitud })"
              />
            </q-item-section>
          </q-item>
        </q-list>
      </div>

      <div v-else-if="moduloActual === 'reportes'">
        <q-linear-progress v-if="cargando" indeterminate />
        <div v-if="!reportes.length && !cargando" class="vacio">
          No hay reportes pendientes.
        </div>
        <q-list v-else-if="reportes.length" class="lista-gestion superficie-gestion" separator>
          <q-item v-for="reporte in reportes" :key="reporte.id" class="fila-gestion">
            <q-item-section avatar>
              <q-avatar color="red-1" text-color="negative" icon="flag" />
            </q-item-section>
            <q-item-section>
              <q-item-label class="text-weight-bold">
                {{ reporte.categoria }} — {{ reporte.reportante?.name }}
              </q-item-label>
              <q-item-label caption>
                {{ horaSolicitud.format(new Date(reporte.created_at)) }}
              </q-item-label>
              <q-item-label lines="2">{{ reporte.descripcion }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-badge class="etiqueta-estado" :class="tonoAtencion(reporte.estado)" :label="estadoAtencion(reporte.estado)" />
              <q-btn
                unelevated
                class="accion-consulta"
                no-caps
                label="Ver detalle"
                @click="abrirAtencion({ tipo: 'reportes', registro: reporte })"
              />
            </q-item-section>
          </q-item>
        </q-list>
      </div>

      <div v-else-if="moduloActual === 'ordenes'">
        <div v-if="resumenCaja" class="resumen-caja q-mb-md" aria-label="Indicadores de ventas">
          <article v-if="resumenCaja.cobrado_ventas !== undefined" class="dato-financiero tono-verde">
            <span>Cobrado en ventas · periodo de Caja</span>
            <strong>Bs {{ dinero(resumenCaja.cobrado_ventas) }}</strong>
          </article>
          <article v-if="resumenCaja.pendiente_cobro !== undefined" class="dato-financiero tono-ambar">
            <span>Pendiente de cobro · actual</span>
            <strong>Bs {{ dinero(resumenCaja.pendiente_cobro) }}</strong>
          </article>
          <article v-if="resumenCaja.pendiente_vendedores !== undefined" class="dato-financiero tono-ambar">
            <span>Por liquidar a vendedores · actual</span>
            <strong>Bs {{ dinero(resumenCaja.pendiente_vendedores) }}</strong>
          </article>
          <article v-if="resumenCaja.pendiente_reembolso !== undefined" class="dato-financiero tono-rojo">
            <span>Reembolsos pendientes · actual</span>
            <strong>Bs {{ dinero(resumenCaja.pendiente_reembolso) }}</strong>
          </article>
        </div>
        <div class="filtros-ordenes barra-filtros">
          <q-input
            v-model="buscarOrden"
            outlined
            dense
            maxlength="150"
            debounce="350"
            label="Código, comprador, vendedor o producto"
          />
          <q-input
            v-model="fechaOrden"
            outlined
            dense
            type="date"
            stack-label
            label="Fecha de creación"
          />
          <q-select
            v-model="filtroOrden"
            outlined
            dense
            label="Estado"
            emit-value
            map-options
            :options="filtrosOrden"
          />
        </div>
        <q-linear-progress v-if="cargandoOrdenes" indeterminate />
        <q-banner v-if="errorOrdenes" class="bg-red-1 text-negative" role="alert">
          {{ errorOrdenes }}
          <template #action>
            <q-btn flat no-caps label="Reintentar" @click="cargarOrdenes" />
          </template>
        </q-banner>
        <div v-else-if="!ordenes.length && !cargandoOrdenes" class="vacio">
          No hay operaciones para estos filtros.
        </div>
        <q-list v-else-if="ordenes.length" class="lista-gestion superficie-gestion" separator>
          <div class="cabecera-listado cabecera-ventas" aria-hidden="true">
            <span>Producto y comprador</span><span>Importe y estado</span><span>Acciones</span>
          </div>
          <q-item
            v-for="orden in ordenes"
            :key="orden.id"
            class="fila-gestion fila-venta"
            :class="{ 'venta-pendiente': orden.requiere_atencion }"
          >
            <q-item-section avatar>
              <q-avatar
                color="orange-1"
                text-color="primary"
                :icon="orden.producto?.url_imagen ? undefined : 'shopping_bag'"
              >
                <img
                  v-if="orden.producto?.url_imagen"
                  :src="orden.producto.url_imagen"
                  alt=""
                  loading="lazy"
                />
              </q-avatar>
            </q-item-section>
            <q-item-section>
              <q-item-label class="text-weight-bold">{{ orden.producto?.titulo }}</q-item-label>
              <q-item-label caption>{{ orden.codigo }} · {{ orden.comprador?.nombre }}</q-item-label>
              <q-item-label caption>
                {{ orden.producto_adquirido ? 'Producto adquirido' : 'Venta intermediada' }}
                <template v-if="orden.cantidad && orden.cantidad > 1">
                  · {{ orden.cantidad }} unidades
                </template>
              </q-item-label>
              <q-item-label v-if="etiquetaSiguienteTareaVenta(orden)" caption>
                {{ etiquetaSiguienteTareaVenta(orden) }}
              </q-item-label>
            </q-item-section>
            <q-item-section class="resumen-fila-venta">
              <q-item-label caption>Total acordado</q-item-label>
              <strong class="importe-registro">Bs {{ dinero(orden.total_cobrado) }}</strong>
              <q-badge class="etiqueta-estado tono-azul">{{ etiquetaEstadoOperacion(orden, 'admin') }}</q-badge>
            </q-item-section>
            <q-item-section side>
              <q-badge
                v-if="orden.pago_vendedor_reportado_en"
                class="etiqueta-estado tono-rojo"
                label="Reclamo pendiente"
              />
              <q-badge
                v-else-if="orden.requiere_atencion"
                class="etiqueta-estado tono-ambar"
                label="Pendiente de atención"
              />
              <q-btn
                unelevated
                class="accion-consulta"
                no-caps
                label="Ver operación"
                @click="ordenAbierta = orden.id"
              />
              <q-btn
                v-if="orden.conversacion_id"
                unelevated
                class="accion-comunicacion"
                no-caps
                icon="forum"
                label="Abrir chat"
                :to="{
                  name: 'administracion-mensajes-conversacion',
                  params: { id: orden.conversacion_id },
                }"
              />
            </q-item-section>
          </q-item>
        </q-list>
        <q-pagination
          v-if="paginasOrden > 1"
          v-model="paginaOrden"
          class="q-mt-md"
          :max="paginasOrden"
          :max-pages="5"
          boundary-numbers
        />
      </div>

      <div v-else-if="moduloActual === 'compras'">
        <compras-administrativas :key="`compras-${versionCompras}`" />
      </div>

      <div v-else-if="moduloActual === 'pagos'">
        <pagos-pendientes :key="`pagos-${versionPagos}`" />
      </div>

      <div v-else-if="moduloActual === 'caja'">
        <q-form class="filtros-ordenes barra-filtros periodo-caja" @submit="cargarCaja">
          <q-input v-model="desdeCaja" outlined dense type="date" stack-label label="Desde" />
          <q-input
            v-model="hastaCaja"
            outlined
            dense
            type="date"
            stack-label
            label="Hasta"
            :min="desdeCaja"
          />
          <q-btn
            type="submit"
            unelevated
            color="primary"
            no-caps
            label="Aplicar periodo"
            :loading="cargandoCaja"
          />
        </q-form>
        <q-banner v-if="errorCaja" class="bg-red-1 text-negative q-mb-md" role="alert">
          {{ errorCaja }}
        </q-banner>
        <q-linear-progress v-if="cargandoCaja" indeterminate />
        <div v-if="resumenCaja" class="resumen-caja" aria-label="Indicadores del periodo">
          <article class="dato-financiero tono-azul">
            <q-icon name="sell" />
            <span>Productos vendidos</span>
            <strong>{{ resumenCaja.productos_vendidos ?? 0 }}</strong>
          </article>
          <article class="dato-financiero tono-verde">
            <q-icon name="south_west" />
            <span>Ingresos</span>
            <strong>Bs {{ dinero(resumenCaja.ingresos ?? 0) }}</strong>
          </article>
          <article class="dato-financiero tono-rojo">
            <q-icon name="north_east" />
            <span>Egresos</span>
            <strong>Bs {{ dinero(resumenCaja.egresos ?? 0) }}</strong>
          </article>
          <article class="dato-financiero tono-azul">
            <q-icon name="account_balance_wallet" />
            <span>Flujo neto del periodo</span>
            <strong>Bs {{ dinero(resumenCaja.flujo_neto ?? resumenCaja.saldo) }}</strong>
          </article>
        </div>
        <div v-if="resumenCaja && (resumenCaja.pendiente_adquisiciones !== undefined || resumenCaja.pendiente_reintegros_adquisiciones !== undefined)" class="resumen-caja obligaciones-caja" aria-label="Obligaciones actuales">
          <article v-if="resumenCaja.pendiente_adquisiciones !== undefined" class="dato-financiero tono-ambar">
            <span>Compras por pagar · actual</span>
            <strong>Bs {{ dinero(resumenCaja.pendiente_adquisiciones) }}</strong>
          </article>
          <article v-if="resumenCaja.pendiente_reintegros_adquisiciones !== undefined" class="dato-financiero tono-ambar">
            <span>Reintegros por recibir · actual</span>
            <strong>Bs {{ dinero(resumenCaja.pendiente_reintegros_adquisiciones) }}</strong>
          </article>
        </div>
        <div v-if="movimientosCaja.length" class="filtros-ordenes barra-filtros q-mt-md">
          <q-input
            v-model="buscarMovimiento"
            outlined
            dense
            clearable
            label="Buscar operación, producto o concepto"
          />
          <q-select
            v-model="tipoMovimiento"
            outlined
            dense
            emit-value
            map-options
            label="Tipo"
            :options="tiposMovimiento"
          />
          <q-select
            v-model="metodoMovimiento"
            outlined
            dense
            emit-value
            map-options
            label="Método"
            :options="metodosMovimiento"
          />
        </div>
        <q-list v-if="movimientosFiltrados.length" class="lista-gestion superficie-gestion" separator>
          <div class="cabecera-listado" aria-hidden="true"><span>Movimiento de caja</span><span>Importe</span></div>
          <q-item v-for="movimiento in movimientosFiltrados" :key="movimiento.id" class="fila-gestion">
            <q-item-section avatar>
              <q-avatar
                :color="movimiento.tipo === 'ingreso' ? 'green-1' : 'red-1'"
                :text-color="movimiento.tipo === 'ingreso' ? 'positive' : 'negative'"
                :icon="movimiento.tipo === 'ingreso' ? 'add' : 'remove'"
              />
            </q-item-section>
            <q-item-section>
              <q-item-label class="text-weight-bold">
                {{ movimiento.producto || 'Movimiento de caja' }}
                <template v-if="movimiento.codigo">· {{ movimiento.codigo }}</template>
              </q-item-label>
              <q-item-label caption>
                {{ etiquetaEstado(movimiento.concepto) }} ·
                {{ fechaHora.format(new Date(movimiento.registrado_en)) }}
              </q-item-label>
              <q-item-label
                v-if="movimiento.metodo_pago || movimiento.administrador || movimiento.referencia"
                caption
              >
                {{
                  [movimiento.metodo_pago, movimiento.administrador, movimiento.referencia]
                    .filter(Boolean)
                    .join(' · ')
                }}
              </q-item-label>
            </q-item-section>
            <q-item-section side>
              <strong class="importe-registro"
                :class="{
                  'tono-verde': movimiento.tipo === 'ingreso',
                  'tono-rojo': movimiento.tipo === 'egreso',
                }"
              >
                {{ movimiento.tipo === 'ingreso' ? '+' : movimiento.tipo === 'egreso' ? '−' : '' }}
                Bs {{ dinero(movimiento.monto) }}
              </strong>
            </q-item-section>
          </q-item>
        </q-list>
        <div v-else-if="resumenCaja && !cargandoCaja" class="vacio">
          No hay movimientos de caja para estos filtros.
        </div>
      </div>

      <div v-else-if="moduloActual === 'qr'">
        <configuracion-contacto class="superficie-gestion q-mb-md" />
        <div class="configuracion-qr superficie-gestion">
          <div v-if="config" class="qr-actual">
            <q-img :src="config.url_imagen" ratio="1" fit="contain" class="imagen-qr" alt="QR de pago configurado" />
            <p>{{ config.banco }} · {{ config.titular }}</p>
          </div>
          <q-form class="form-qr" @submit="guardarQr">
            <q-input v-model="banco" outlined label="Banco" />
            <q-input v-model="titular" outlined label="Titular" />
            <q-file v-model="archivo" outlined accept="image/*" label="Imagen QR" />
            <q-btn type="submit" color="primary" unelevated label="Guardar QR" />
          </q-form>
        </div>
      </div>
    </section>

    <dialogo-detalle-solicitud
      v-if="atencion"
      id-titulo="detalle-atencion"
      tamano="mediano"
      :titulo="atencion.tipo === 'soporte' ? atencion.registro.asunto : atencion.registro.categoria"
      :referencia="`#${atencion.registro.id} · ${estadoAtencion(atencion.registro.estado)}`"
      :ocupado="guardandoAtencion"
      @cerrar="atencion = null"
    >
      <p>
        {{
          atencion.tipo === 'soporte'
            ? atencion.registro.usuario?.name
            : atencion.registro.reportante?.name
        }}
        · {{ horaSolicitud.format(new Date(atencion.registro.created_at)) }}
      </p>
      <p class="texto-atencion">
        {{
          atencion.tipo === 'soporte'
            ? atencion.registro.mensaje
            : atencion.registro.descripcion
        }}
      </p>
      <p v-if="atencion.registro.producto">
        Publicación:
        <router-link
          v-if="
            atencion.tipo === 'soporte' &&
            atencion.registro.producto?.estado_moderacion === 'aprobada' &&
            atencion.registro.producto.estado === 'activo'
          "
          :to="{ name: 'detalle-producto', params: { id: atencion.registro.producto.id } }"
        >
          {{ atencion.registro.producto.titulo }}
        </router-link>
        <router-link
          v-else
          :to="{
            name: 'administracion-publicaciones',
            query: { producto: atencion.registro.producto.id },
          }"
        >
          {{ atencion.registro.producto.titulo }}
        </router-link>
      </p>
      <p v-if="respuestaAnterior" class="texto-atencion">
        <strong>Última respuesta</strong><br />{{ respuestaAnterior }}
      </p>
      <q-expansion-item dense label="Historial de respuestas" @show="cargarRespuestas">
        <q-linear-progress v-if="cargandoRespuestas" indeterminate />
        <q-banner v-else-if="errorRespuestas" class="text-negative" role="alert">
          {{ errorRespuestas }}
          <template #action>
            <q-btn flat no-caps label="Reintentar" @click="cargarRespuestas" />
          </template>
        </q-banner>
        <p v-else-if="!respuestasAtencion.length">No hay respuestas en el historial.</p>
        <q-list v-else separator>
          <q-item v-for="respuesta in respuestasAtencion" :key="respuesta.id" class="column">
            <q-item-label caption>
              {{ horaSolicitud.format(new Date(respuesta.fecha)) }}
            </q-item-label>
            <q-item-label class="texto-atencion">{{ respuesta.texto }}</q-item-label>
          </q-item>
        </q-list>
      </q-expansion-item>
      <q-input
        v-if="!atencionFinal"
        v-model="textoAtencion"
        outlined
        type="textarea"
        autogrow
        maxlength="3000"
        label="Respuesta al usuario"
      />
      <q-banner v-if="errorAtencion" class="text-negative" role="alert">
        {{ errorAtencion }}
      </q-banner>
      <template v-if="!atencionFinal" #acciones>
        <q-btn
          flat
          no-caps
          color="primary"
          label="Responder y resolver"
          :disable="!textoAtencion.trim() || guardandoAtencion"
          @click="guardarAtencion(true)"
        />
        <q-btn
          color="primary"
          unelevated
          no-caps
          label="Enviar respuesta"
          :disable="!textoAtencion.trim()"
          :loading="guardandoAtencion"
          @click="guardarAtencion(false)"
        />
      </template>
    </dialogo-detalle-solicitud>

    <q-dialog
      :model-value="Boolean(detalleOrden)"
      @update:model-value="
        (visible) => {
          if (!visible) ordenAbierta = null;
        }
      "
    >
      <q-card v-if="detalleOrden" class="detalle-orden">
        <q-card-section class="row justify-between items-center no-wrap">
          <div>
            <small>
              {{ detalleOrden.codigo }} · {{ etiquetaEstadoOperacion(detalleOrden, 'admin') }}
            </small>
            <h2 class="text-h6 q-my-none">{{ detalleOrden.producto?.titulo }}</h2>
          </div>
          <q-btn v-close-popup flat round icon="close" aria-label="Cerrar operación" />
        </q-card-section>
        <q-card-section>
          <dl class="resumen-orden">
            <div>
              <dt>Comprador</dt>
              <dd>{{ detalleOrden.comprador?.nombre || 'Sin datos' }}</dd>
            </div>
            <div>
              <dt>Vendedor</dt>
              <dd>{{ detalleOrden.vendedor?.nombre || 'Sin datos' }}</dd>
            </div>
            <div>
              <dt>Producto + envío</dt>
              <dd>
                Bs {{ dinero(detalleOrden.precio_final) }} + Bs
                {{ dinero(detalleOrden.costo_envio) }}
              </dd>
            </div>
            <div>
              <dt>Total acordado</dt>
              <dd>Bs {{ dinero(detalleOrden.total_cobrado) }}</dd>
            </div>
            <div>
              <dt>Cobrado y registrado</dt>
              <dd>
                Bs
                {{
                  dinero(
                    detalleOrden.movimientos
                      ?.filter(({ tipo }) => tipo === 'ingreso')
                      .reduce((total, movimiento) => total + movimiento.monto, 0) ?? 0,
                  )
                }}
              </dd>
            </div>
            <div>
              <dt>Margen del producto</dt>
              <dd>Bs {{ dinero(detalleOrden.precio_final - detalleOrden.pago_vendedor) }}</dd>
            </div>
            <div>
              <dt>Liquidación acordada</dt>
              <dd>
                Bs {{ dinero(detalleOrden.pago_vendedor) }} ·
                {{ detalleOrden.vendedor_pagado_en ? 'Pagada' : 'Sin pago registrado' }}
              </dd>
            </div>
          </dl>
          <q-expansion-item label="Logística y seguimiento" icon="local_shipping" dense>
            <p v-if="detalleOrden.ubicaciones?.recoleccion.direccion" class="q-ma-sm">
              Recojo: {{ detalleOrden.ubicaciones.recoleccion.direccion }}
            </p>
            <p v-if="detalleOrden.ubicaciones?.entrega.direccion" class="q-ma-sm">
              Entrega: {{ detalleOrden.ubicaciones.entrega.direccion }}
            </p>
            <seguimiento-operacion :orden="detalleOrden" vista="admin" />
          </q-expansion-item>
          <q-expansion-item label="Movimientos registrados" icon="receipt_long" dense>
            <q-list v-if="detalleOrden.movimientos?.length" dense separator>
              <q-item v-for="movimiento in detalleOrden.movimientos" :key="movimiento.id">
                <q-item-section>
                  <q-item-label>{{ etiquetaEstado(movimiento.concepto) }}</q-item-label>
                  <q-item-label caption>
                    {{ fechaHora.format(new Date(movimiento.registrado_en)) }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side>
                  {{ movimiento.tipo === 'ingreso' ? '+' : movimiento.tipo === 'egreso' ? '−' : '' }}
                  Bs {{ dinero(movimiento.monto) }}
                </q-item-section>
              </q-item>
            </q-list>
            <p v-else class="q-ma-sm">Sin movimientos registrados.</p>
          </q-expansion-item>
        </q-card-section>
        <q-card-actions>
          <q-btn
            v-if="detalleOrden.comprobante"
            flat
            no-caps
            label="Comprobante del comprador"
            @click="verComprobante(detalleOrden, 'comprador')"
          />
          <q-btn
            v-if="detalleOrden.comprobante_pago_vendedor"
            flat
            no-caps
            label="Comprobante del vendedor"
            @click="verComprobante(detalleOrden, 'vendedor')"
          />
          <q-btn
            v-if="detalleOrden.conversacion_id"
            color="primary"
            unelevated
            no-caps
            icon="forum"
            label="Gestionar en el chat"
            :to="{
              name: 'administracion-mensajes-conversacion',
              params: { id: detalleOrden.conversacion_id },
            }"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
    <vista-comprobante-operacion :comprobante="comprobante" @cerrar="comprobante = null" />
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import ConfiguracionContacto from 'src/components/ConfiguracionContacto.vue';
import SeguimientoOperacion from 'src/components/SeguimientoOperacion.vue';
import VistaComprobanteOperacion from 'src/components/VistaComprobanteOperacion.vue';
import ComprasAdministrativas from 'src/components/ComprasAdministrativas.vue';
import PagosPendientes from 'src/components/PagosPendientes.vue';
import DialogoDetalleSolicitud from 'src/components/DialogoDetalleSolicitud.vue';
import { horaSolicitud } from 'src/utils/presentacionSolicitud';
import { useTiendaAtencion } from 'src/stores/tiendaAtencion';
import { obtenerMensajeError } from 'src/services/servicioApi';
import { etiquetaEstadoOperacion, etiquetaSiguienteTareaVenta } from 'src/utils/estadoOperacion';
import {
  actualizarSoporte,
  guardarConfiguracionPago,
  listarOrdenesAdminPaginadas,
  listarReportesAdmin,
  listarRespuestasAtencion,
  listarSoporteAdmin,
  obtenerConfiguracionPago,
  obtenerResumenCaja,
  resolverReporte,
  type ConfiguracionQr,
  type MovimientoCajaAdmin,
  type Orden,
  type ReporteAdmin,
  type RespuestaAtencion,
  type ResumenCaja,
  type SolicitudSoporte,
} from 'src/services/servicioOperaciones';

type TabOperaciones = 'soporte' | 'reportes' | 'ordenes' | 'compras' | 'pagos' | 'caja' | 'qr';

const route = useRoute();
const bandejaAtencion = useTiendaAtencion();

const mapaModulos: Record<string, TabOperaciones> = {
  soporte: 'soporte',
  reportes: 'reportes',
  ventas: 'ordenes',
  ordenes: 'ordenes',
  compras: 'compras',
  pagos: 'pagos',
  caja: 'caja',
  qr: 'qr',
};

const moduloActual = computed<TabOperaciones>(
  () =>
    mapaModulos[String(route.query.modulo ?? '')] ??
    mapaModulos[String(route.query.tab ?? '')] ??
    'soporte',
);

const encabezados: Record<
  TabOperaciones,
  { titulo: string; descripcion: string; icono: string }
> = {
  soporte: {
    titulo: 'Soporte',
    descripcion: 'Consultas, asistencia y seguimiento de solicitudes.',
    icono: 'support_agent',
  },
  reportes: {
    titulo: 'Reportes',
    descripcion: 'Contenido denunciado y casos pendientes de revisión.',
    icono: 'flag',
  },
  ordenes: {
    titulo: 'Ventas',
    descripcion: 'Operaciones administradas, cobros y seguimiento de entregas.',
    icono: 'shopping_bag',
  },
  compras: {
    titulo: 'Compras administrativas',
    descripcion: 'Adquisiciones, pagos a proveedores y recojos.',
    icono: 'inventory_2',
  },
  pagos: {
    titulo: 'Pagos pendientes',
    descripcion: 'Obligaciones pendientes con vendedores.',
    icono: 'payments',
  },
  caja: {
    titulo: 'Caja',
    descripcion: 'Ingresos, egresos y movimientos del periodo.',
    icono: 'account_balance_wallet',
  },
  qr: {
    titulo: 'QR de pago',
    descripcion: 'Cuenta de cobro y contacto institucional.',
    icono: 'qr_code_2',
  },
};

const encabezado = computed(() => encabezados[moduloActual.value]);

const soporte = ref<SolicitudSoporte[]>([]);
const reportes = ref<ReporteAdmin[]>([]);
const ordenes = ref<(Orden & { requiere_atencion?: boolean })[]>([]);
const resumenCaja = ref<ResumenCaja | null>(null);
const movimientosCaja = ref<MovimientoCajaAdmin[]>([]);
const config = ref<ConfiguracionQr | null>(null);
const banco = ref('');
const titular = ref('');
const archivo = ref<File | null>(null);
const cargando = ref(false);
const error = ref('');
const refrescando = ref(false);
const versionCompras = ref(0);
const versionPagos = ref(0);

const buscarOrden = ref('');
const fechaOrden = ref('');
const filtroOrden = ref('todas');
const paginaOrden = ref(1);
const paginasOrden = ref(1);
const cargandoOrdenes = ref(false);
const errorOrdenes = ref('');
let solicitudOrdenes = 0;

const filtrosOrden = [
  { label: 'Todas', value: 'todas' },
  { label: 'Activas', value: 'activas' },
  { label: 'Pendientes de entrega', value: 'entrega' },
  { label: 'Cobro pendiente', value: 'cobro' },
  { label: 'Comprobantes en revisión', value: 'comprobante' },
  { label: 'Pendientes de pagar al vendedor', value: 'vendedor' },
  { label: 'Pago pendiente de confirmación', value: 'confirmacion' },
  { label: 'Finalizadas', value: 'finalizadas' },
  { label: 'Canceladas', value: 'canceladas' },
  { label: 'Devoluciones', value: 'devoluciones' },
  { label: 'Con incidencias', value: 'incidencia' },
];

watch(
  () => route.query.filtro,
  (valor) => {
    if (
      typeof valor === 'string' &&
      filtrosOrden.some((filtro) => filtro.value === valor)
    ) {
      filtroOrden.value = valor;
    }
  },
  { immediate: true },
);

const ordenAbierta = ref<number | null>(null);
const detalleOrden = computed(() =>
  ordenes.value.find((orden) => orden.id === ordenAbierta.value),
);
const comprobante = ref<{
  ordenId: number;
  nombre: string;
  origen: 'comprador' | 'vendedor';
} | null>(null);

function verComprobante(orden: Orden, origen: 'comprador' | 'vendedor') {
  const archivoComprobante =
    origen === 'comprador' ? orden.comprobante : orden.comprobante_pago_vendedor;
  if (archivoComprobante) {
    comprobante.value = {
      ordenId: orden.id,
      nombre: archivoComprobante.nombre,
      origen,
    };
  }
}

const desdeCaja = ref('');
const hastaCaja = ref('');
const cargandoCaja = ref(false);
const errorCaja = ref('');
const fechaHora = new Intl.DateTimeFormat('es-BO', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/La_Paz',
});
const buscarMovimiento = ref<string | null>('');
const tipoMovimiento = ref('todos');
const metodoMovimiento = ref('todos');
const tiposMovimiento = [
  { label: 'Todos', value: 'todos' },
  { label: 'Ingresos', value: 'ingreso' },
  { label: 'Egresos', value: 'egreso' },
  { label: 'Ajustes', value: 'ajuste' },
];

const metodosMovimiento = computed(() => [
  { label: 'Todos', value: 'todos' },
  ...[...new Set(movimientosCaja.value.map((movimiento) => movimiento.metodo_pago))].map(
    (metodo) => ({
      label: metodo === 'qr' ? 'QR' : metodo ? etiquetaEstado(metodo) : 'Sin especificar',
      value: metodo ?? 'sin_metodo',
    }),
  ),
]);

const movimientosFiltrados = computed(() => {
  const buscar = buscarMovimiento.value?.trim().toLocaleLowerCase() ?? '';
  return movimientosCaja.value.filter(
    (movimiento) =>
      (tipoMovimiento.value === 'todos' || tipoMovimiento.value === movimiento.tipo) &&
      (metodoMovimiento.value === 'todos' ||
        metodoMovimiento.value === (movimiento.metodo_pago ?? 'sin_metodo')) &&
      [
        movimiento.codigo,
        movimiento.producto,
        etiquetaEstado(movimiento.concepto),
        movimiento.administrador,
        movimiento.referencia,
      ].some((campo) => campo?.toLocaleLowerCase().includes(buscar)),
  );
});

async function cargarOrdenes() {
  const solicitud = ++solicitudOrdenes;
  cargandoOrdenes.value = true;
  errorOrdenes.value = '';
  try {
    const resultado = await listarOrdenesAdminPaginadas({
      page: paginaOrden.value,
      buscar: buscarOrden.value.trim(),
      fecha: fechaOrden.value,
      filtro: filtroOrden.value,
      priorizar_pendientes: 1,
    });
    if (solicitud !== solicitudOrdenes) return;
    ordenes.value = resultado.ordenes;
    paginasOrden.value = resultado.paginacion?.ultima_pagina ?? 1;
  } catch (causa) {
    if (solicitud === solicitudOrdenes) {
      errorOrdenes.value = obtenerMensajeError(causa);
    }
  } finally {
    if (solicitud === solicitudOrdenes) cargandoOrdenes.value = false;
  }
}

watch(
  [buscarOrden, fechaOrden, filtroOrden],
  () => {
    paginaOrden.value = 1;
  },
  { flush: 'sync' },
);

watch([buscarOrden, fechaOrden, filtroOrden, paginaOrden], () => void cargarOrdenes(), {
  immediate: true,
});

async function cargar() {
  cargando.value = true;
  error.value = '';
  const resultados = await Promise.allSettled([
    listarSoporteAdmin(),
    listarReportesAdmin(),
    obtenerConfiguracionPago(),
    cargarCaja(),
  ]);
  if (resultados[0].status === 'fulfilled') soporte.value = resultados[0].value;
  if (resultados[1].status === 'fulfilled') reportes.value = resultados[1].value;
  if (resultados[2].status === 'fulfilled') config.value = resultados[2].value;
  const fallo = resultados.find((resultado) => resultado.status === 'rejected');
  if (fallo?.status === 'rejected') error.value = obtenerMensajeError(fallo.reason);
  cargando.value = false;
}

async function cargarCaja() {
  if (cargandoCaja.value) return;
  if (
    (desdeCaja.value || hastaCaja.value) &&
    (!desdeCaja.value || !hastaCaja.value || desdeCaja.value > hastaCaja.value)
  ) {
    errorCaja.value = 'Indica una fecha de inicio y una fecha de fin válidas.';
    return;
  }
  cargandoCaja.value = true;
  errorCaja.value = '';
  try {
    const periodo =
      desdeCaja.value && hastaCaja.value
        ? { desde: desdeCaja.value, hasta: hastaCaja.value }
        : undefined;
    const datos = await obtenerResumenCaja(periodo);
    resumenCaja.value = datos.resumen;
    movimientosCaja.value = datos.movimientos;
  } catch (causaCaja) {
    errorCaja.value = obtenerMensajeError(causaCaja);
  } finally {
    cargandoCaja.value = false;
  }
}

async function refrescarModulo() {
  if (refrescando.value) return;
  refrescando.value = true;
  error.value = '';
  try {
    switch (moduloActual.value) {
      case 'soporte':
        soporte.value = await listarSoporteAdmin();
        break;
      case 'reportes':
        reportes.value = await listarReportesAdmin();
        break;
      case 'ordenes':
        await cargarOrdenes();
        break;
      case 'compras':
        versionCompras.value += 1;
        break;
      case 'pagos':
        versionPagos.value += 1;
        break;
      case 'caja':
        await cargarCaja();
        break;
      case 'qr':
        config.value = await obtenerConfiguracionPago();
        break;
    }
  } catch (causa) {
    error.value = obtenerMensajeError(causa);
  } finally {
    refrescando.value = false;
  }
}

type Atencion =
  | { tipo: 'soporte'; registro: SolicitudSoporte }
  | { tipo: 'reportes'; registro: ReporteAdmin };
const atencion = ref<Atencion | null>(null);
const textoAtencion = ref('');
const errorAtencion = ref('');
const guardandoAtencion = ref(false);
const respuestasAtencion = ref<RespuestaAtencion[]>([]);
const cargandoRespuestas = ref(false);
const errorRespuestas = ref('');

const atencionFinal = computed(() =>
  ['resuelta', 'cerrada', 'resuelto', 'descartado'].includes(
    atencion.value?.registro.estado ?? '',
  ),
);

const respuestaAnterior = computed(() =>
  atencion.value?.tipo === 'soporte'
    ? atencion.value.registro.respuesta
    : atencion.value?.registro.resolucion,
);

function estadoAtencion(estado: string) {
  if (['resuelta', 'resuelto', 'cerrada', 'descartado'].includes(estado)) return 'Resuelto';
  return ['en_proceso', 'en_revision'].includes(estado) ? 'En revisión' : 'Pendiente';
}

function tonoAtencion(estado: string) {
  const etiqueta = estadoAtencion(estado);
  if (etiqueta === 'Resuelto') return 'tono-verde';
  return etiqueta === 'Pendiente' ? 'tono-ambar' : 'tono-azul';
}

function abrirAtencion(datos: Atencion) {
  textoAtencion.value = '';
  errorAtencion.value = '';
  respuestasAtencion.value = [];
  cargandoRespuestas.value = false;
  errorRespuestas.value = '';
  atencion.value = datos;
}

async function cargarRespuestas() {
  const caso = atencion.value;
  if (!caso || cargandoRespuestas.value) return;
  cargandoRespuestas.value = true;
  errorRespuestas.value = '';
  try {
    const respuestas = await listarRespuestasAtencion(caso.tipo, caso.registro.id);
    if (caso === atencion.value) respuestasAtencion.value = respuestas;
  } catch (causa) {
    if (caso === atencion.value) errorRespuestas.value = obtenerMensajeError(causa);
  } finally {
    if (caso === atencion.value) cargandoRespuestas.value = false;
  }
}

async function guardarAtencion(resolver: boolean) {
  const caso = atencion.value;
  const texto = textoAtencion.value.trim();
  if (!caso || !texto || guardandoAtencion.value || atencionFinal.value) return;
  guardandoAtencion.value = true;
  errorAtencion.value = '';
  try {
    if (caso.tipo === 'soporte') {
      await actualizarSoporte(caso.registro.id, {
        estado: resolver ? 'resuelta' : 'en_proceso',
        respuesta: texto,
      });
      soporte.value = await listarSoporteAdmin();
    } else {
      await resolverReporte(caso.registro.id, {
        estado: resolver ? 'resuelto' : 'en_revision',
        resolucion: texto,
      });
      reportes.value = await listarReportesAdmin();
    }
    atencion.value = null;
    void bandejaAtencion.actualizar();
  } catch (causa) {
    errorAtencion.value = obtenerMensajeError(causa);
  } finally {
    guardandoAtencion.value = false;
  }
}

async function guardarQr() {
  if (!archivo.value) return;
  const datos = new FormData();
  datos.append('banco', banco.value);
  datos.append('titular', titular.value);
  datos.append('moneda', 'BOB');
  datos.append('imagen_qr', archivo.value);
  await guardarConfiguracionPago(datos);
  config.value = await obtenerConfiguracionPago();
}

function dinero(valor: number) {
  return Number(valor || 0).toLocaleString('es-BO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function etiquetaEstado(estado: string) {
  return estado.replaceAll('_', ' ');
}

onMounted(async () => {
  await cargar();
});
</script>

<style scoped lang="scss">
.encabezado-ops {
  flex-wrap: nowrap;
}
.encabezado-ops__titulo {
  display: flex;
  align-items: center;
  gap: 10px;
}
.encabezado-ops__titulo .q-icon {
  color: var(--texto-panel-verde);
  font-size: var(--tam-titulo-pagina);
}
.encabezado-ops span {
  color: var(--texto-panel-verde);
  font-size: var(--tam-etiqueta);
  font-weight: 600;
  letter-spacing: 0.09em;
}
.filtros-ordenes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
  gap: 10px;
  margin-bottom: 14px;
}
.periodo-caja {
  grid-template-columns: repeat(2, minmax(0, 15rem)) max-content;
  align-items: center;
}
.detalle-orden {
  width: min(100%, 600px);
  overflow-wrap: anywhere;
}
.resumen-orden {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr));
  gap: 10px;
  margin: 0 0 12px;
}
.resumen-orden dt {
  color: var(--texto-secundario);
  font-size: 0.85rem;
}
.resumen-orden dd {
  margin: 0;
  font-weight: 600;
}
.resumen-orden > div {
  padding: .75rem;
  border-radius: var(--radio-panel);
  background: var(--panel-neutro);
  overflow-wrap: anywhere;
}
.fila-gestion :deep(.q-item__label) { overflow-wrap: anywhere; }
.fila-gestion :deep(.q-item__section--side:last-child) { gap: .375rem; }
.fila-venta, .cabecera-ventas {
  display: grid;
  grid-template-columns: 2.5rem minmax(0, 2fr) minmax(0, 1fr) 10rem;
}
.cabecera-ventas > :first-child { grid-column: span 2; }
.fila-venta > .q-item__section--avatar { min-width: 0; }
.resumen-fila-venta {
  align-items: flex-start;
  gap: .25rem;
}
.fila-venta .q-item__section--main + .q-item__section--main {
  margin-inline: 0;
}
.importe-registro {
  color: var(--tono-texto, var(--texto-principal));
  font-size: var(--tam-titulo-tarjeta);
  font-variant-numeric: tabular-nums;
}
.producto-vinculado {
  margin-top: 7px;
  color: var(--azul-marino);
  font-weight: 600;
}
.texto-atencion {
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.lista-gestion > .venta-pendiente {
  background: var(--indicador-ambar);
  box-shadow: inset 3px 0 var(--indicador-texto-ambar);
}
.vacio {
  padding: 42px;
  text-align: center;
  color: var(--texto-secundario);
  border: 1px dashed var(--borde);
  border-radius: var(--radio-panel);
  background: var(--panel-neutro);
}
.configuracion-qr {
  display: grid;
  grid-template-columns: minmax(0, 18rem) minmax(0, 32rem);
  gap: var(--espacio-panel);
  align-items: start;
  padding: var(--espacio-panel);
}
.qr-actual {
  text-align: center;
  padding: var(--espacio-panel);
  border-radius: var(--radio-panel);
  background: var(--panel-neutro);
}
.imagen-qr { width: min(100%, 12rem); background: var(--sobre-marca); }
.form-qr {
  display: grid;
  gap: 12px;
  grid-column: 2;
}
.form-qr:only-child { grid-column: 1 / -1; max-width: 32rem; }
.resumen-caja {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
  gap: 12px;
}
.resumen-caja article {
  display: grid;
  align-content: start;
  gap: 4px;
}
.resumen-caja article > .q-icon {
  font-size: 24px;
}
.resumen-caja span {
  font-size: var(--tam-texto-secundario);
}
.obligaciones-caja {
  margin-block-start: 1rem;
  padding-block-start: 1rem;
  border-block-start: 1px solid var(--borde);
}
@container pagina-admin (max-width: 38rem) {
  .cabecera-ventas { display: none; }
  .configuracion-qr { grid-template-columns: minmax(0, 1fr); }
  .fila-venta { grid-template-columns: auto minmax(0, 1fr); }
  .resumen-fila-venta, .form-qr { grid-column: 1 / -1; }
  .periodo-caja { grid-template-columns: minmax(0, 1fr); }
}
@container pagina-admin (min-width: 48rem) {
  .resumen-caja { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .obligaciones-caja { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
