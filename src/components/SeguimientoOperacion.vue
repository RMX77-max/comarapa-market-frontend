<template>
  <ol class="seguimiento">
    <li v-for="paso in pasos" :key="paso.nombre">
      <q-icon :name="paso.fecha ? 'check_circle' : 'radio_button_unchecked'" :color="paso.fecha ? 'positive' : 'grey-7'" />
      <div>
        <strong>{{ paso.nombre }}</strong>
        <time v-if="paso.fecha" :datetime="paso.fecha">{{ fecha.format(new Date(paso.fecha)) }}</time>
        <small v-else>Pendiente</small>
      </div>
    </li>
  </ol>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { OperacionVenta } from 'src/models/OperacionVenta';

const props = defineProps<{ orden: OperacionVenta; vista: 'compras' | 'ventas' | 'admin' }>();
const fecha = new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/La_Paz' });
const pasos = computed(() => {
  const orden = props.orden;
  const registro = { nombre: 'Operación registrada', fecha: orden.created_at };
  const cobro = { nombre: 'Cobro confirmado', fecha: orden.pago_confirmado_en };
  const recojo = orden.producto_adquirido ? [] : [{ nombre: 'Producto recogido', fecha: orden.producto_recibido_en }];
  const aceptacion = orden.momento_pago ? [{ nombre: 'Producto aceptado', fecha: orden.producto_aceptado_en }] : [];
  const entrega = { nombre: 'Producto entregado', fecha: orden.producto_entregado_en };
  const pasosVenta = props.vista === 'compras' || orden.producto_adquirido ? [] : [
    { nombre: 'Pago al vendedor registrado', fecha: orden.vendedor_pagado_en },
    { nombre: 'Pago recibido por el vendedor', fecha: orden.pago_vendedor_confirmado_en },
  ];
  if (['cancelada', 'reembolsada', 'devuelta', 'devolucion_pendiente'].includes(orden.estado)) {
    return [
      registro,
      ...[...recojo, ...aceptacion, cobro].filter((paso) => paso.fecha),
      ...(!orden.producto_adquirido && orden.producto_recibido_en ? [{ nombre: 'Devolución al vendedor', fecha: orden.producto_devuelto_en }] : []),
      ...(orden.pago_confirmado_en ? [{ nombre: 'Reembolso al comprador', fecha: orden.reembolsado_en }] : []),
    ];
  }
  return orden.momento_pago === 'contra_entrega'
    ? [registro, ...recojo, ...aceptacion, cobro, entrega, ...pasosVenta]
    : [registro, cobro, ...recojo, ...aceptacion, entrega, ...pasosVenta];
});
</script>

<style scoped>
.seguimiento { display: grid; gap: 11px; margin: 0; padding: 12px; list-style: none; }
.seguimiento li { display: flex; gap: 9px; align-items: start; }
.seguimiento .q-icon { margin-top: 3px; }
.seguimiento strong, .seguimiento time, .seguimiento small { display: block; }
.seguimiento time, .seguimiento small { color: var(--texto-secundario); font-size: .78rem; }
</style>
