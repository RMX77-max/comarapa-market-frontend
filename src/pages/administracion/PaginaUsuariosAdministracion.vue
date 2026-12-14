<template>
  <q-page class="pagina-admin"
    ><header class="cabecera-gestion">
      <div>
      <p>ADMINISTRACIÓN</p>
      <h1>Usuarios</h1>
      </div>
      <q-icon name="groups" />
    </header>
    <div class="filtros barra-filtros">
      <q-input
        v-model="buscar"
        outlined
        dense
        clearable
        debounce="400"
        placeholder="Nombre, celular o correo"
        @update:model-value="recargar"
      /><q-select
        v-model="estado"
        outlined
        dense
        emit-value
        map-options
        :options="estados"
        @update:model-value="recargar"
      />
    </div>
    <section v-if="verificaciones.length" class="verificaciones">
      <h2>Verificaciones pendientes</h2>
      <article v-for="v in verificaciones" :key="v.id">
        <div>
          <strong>{{ v.usuario.nombre }}</strong
          ><span
            >{{ v.telefono }} ·
            {{ v.tipo === 'recuperacion' ? 'Recuperar contraseña' : 'Verificar celular' }}</span
          >
        </div>
        <div class="acciones-verificacion">
          <q-btn flat color="negative" no-caps label="Rechazar" @click="rechazar(v)" />
          <q-btn
            color="primary"
            unelevated
            no-caps
            icon="send"
            :label="v.codigo_enviado_en ? 'Reenviar código' : 'Enviar código'"
            @click="enviarCodigo(v)"
          />
        </div>
      </article>
    </section>
    <estado-contenido v-if="cargando" tipo="cargando" /><estado-contenido
      v-else-if="error"
      tipo="error"
      :mensaje="error"
      etiqueta-accion="Reintentar"
      @accion="cargar" />
    <q-list v-else separator class="lista-gestion superficie-gestion">
      <div class="cabecera-listado cabecera-usuarios" aria-hidden="true">
        <span>Identidad y contacto</span><span>Rol y publicaciones</span><span>Estado y acciones</span>
      </div>
      <q-item v-for="usuario in usuarios" :key="usuario.id" class="fila-gestion fila-usuario"
        ><q-item-section avatar
          ><q-avatar color="blue-1" text-color="secondary">{{
            usuario.nombre.charAt(0)
          }}</q-avatar></q-item-section
        ><q-item-section
          ><q-item-label class="nombre-usuario">{{ usuario.nombre }}</q-item-label
          ><q-item-label caption>
            {{ usuario.telefono || usuario.email || 'Sin datos de contacto' }}
            <q-icon
              v-if="usuario.telefono_verificado"
              name="verified"
              color="positive"
              size="15px"
              title="Celular verificado"
            /> </q-item-label
           ><q-item-label caption v-if="usuario.motivo">{{
            usuario.motivo
          }}</q-item-label></q-item-section
         ><q-item-section class="actividad-usuario">
           <q-item-label>{{ usuario.rol }}</q-item-label>
           <q-item-label caption>{{ usuario.publicaciones }} publicaciones</q-item-label>
         </q-item-section
         ><q-item-section side
          ><div class="acciones">
            <q-badge
               class="etiqueta-estado"
               :class="
                 usuario.estado === 'activo'
                   ? 'tono-verde'
                   : usuario.estado === 'suspendido'
                     ? 'tono-ambar'
                     : 'tono-rojo'
              "
              >{{ usuario.estado }}</q-badge
             ><q-btn flat round icon="more_vert" aria-label="Acciones del usuario"
              ><q-menu anchor="bottom right" self="top right"
                ><q-list class="menu-acciones"
                  ><q-item
                    v-if="usuario.estado !== 'activo'"
                    clickable
                    v-close-popup
                    @click="accion(usuario, 'activo')"
                    ><q-item-section avatar
                      ><q-icon name="check_circle" color="positive" /></q-item-section
                    ><q-item-section>Reactivar</q-item-section></q-item
                  ><q-item clickable v-close-popup @click="accion(usuario, 'suspendido')"
                    ><q-item-section avatar
                      ><q-icon name="pause_circle" color="warning" /></q-item-section
                    ><q-item-section>Suspender</q-item-section></q-item
                  ><q-item clickable v-close-popup @click="accion(usuario, 'bloqueado')"
                    ><q-item-section avatar><q-icon name="block" color="negative" /></q-item-section
                    ><q-item-section>Bloquear</q-item-section></q-item
                  ><q-separator v-if="auth.esSuperadministrador" /><q-item
                    v-if="auth.esSuperadministrador && usuario.rol === 'usuario'"
                    clickable
                    v-close-popup
                    @click="rol(usuario, 'administrador')"
                    ><q-item-section avatar><q-icon name="admin_panel_settings" /></q-item-section
                    ><q-item-section>Hacer administrador</q-item-section></q-item
                  ><q-item
                    v-if="auth.esSuperadministrador && usuario.rol === 'usuario'"
                    clickable
                    v-close-popup
                    @click="rol(usuario, 'delivery')"
                    ><q-item-section avatar><q-icon name="local_shipping" /></q-item-section
                    ><q-item-section>Hacer delivery</q-item-section></q-item
                  ><q-item
                    v-if="auth.esSuperadministrador && ['administrador', 'delivery'].includes(usuario.rol)"
                    clickable
                    v-close-popup
                    @click="rol(usuario, 'usuario')"
                    ><q-item-section avatar><q-icon name="person" /></q-item-section
                    ><q-item-section>Volver a usuario</q-item-section></q-item
                  ><q-item
                    v-if="auth.esSuperadministrador && usuario.rol === 'administrador'"
                    clickable
                    v-close-popup
                    @click="abrirPermisos(usuario)"
                    ><q-item-section avatar><q-icon name="tune" /></q-item-section
                    ><q-item-section>Configurar permisos</q-item-section></q-item
                  ></q-list
                ></q-menu
              ></q-btn
            >
          </div></q-item-section
        ></q-item
      ></q-list
    >
    <q-dialog v-model="dialogoPermisos">
      <q-card class="dialogo-permisos">
        <q-card-section>
          <div class="text-h6">Permisos administrativos</div>
          <p class="q-mb-none text-grey-7">
            Elige las áreas que podrá gestionar {{ administradorSeleccionado?.nombre }}.
          </p>
        </q-card-section>
        <q-separator />
        <q-card-section class="lista-permisos">
          <div v-for="permiso in permisosDisponibles" :key="permiso.clave" class="opcion-permiso">
            <q-toggle
              v-model="permisosEditados"
              :val="permiso.clave"
              color="primary"
              :label="permiso.etiqueta"
              :disable="permiso.clave === 'mensajes' && mensajesRequeridos"
            />
            <small>{{ permiso.descripcion }}</small>
          </div>
        </q-card-section>
        <q-separator />
        <q-card-actions align="right">
          <q-btn flat no-caps label="Cancelar" v-close-popup />
          <q-btn
            unelevated
            no-caps
            color="primary"
            label="Guardar permisos"
            :loading="guardandoPermisos"
            @click="guardarPermisos"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
    <q-pagination
      v-if="paginas > 1"
      v-model="pagina"
      :max="paginas"
      class="paginacion"
      @update:model-value="cargar"
  /></q-page>
</template>
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import EstadoContenido from 'components/EstadoContenido.vue';
import { useTiendaAutenticacion } from 'src/stores/tiendaAutenticacion';
import {
  cambiarPermisosAdministrador,
  cambiarEstadoUsuario,
  cambiarRolUsuario,
  listarUsuariosAdministracion,
  listarVerificacionesTelefono,
  prepararEnvioCodigo,
  revisarVerificacionTelefono,
  type UsuarioAdministrado,
  type VerificacionTelefonoAdmin,
} from 'src/services/servicioAdministracion';
import type { PermisoAdministrativo } from 'src/models/Usuario';
import { obtenerMensajeError } from 'src/services/servicioApi';
const q = useQuasar(),
  auth = useTiendaAutenticacion(),
  usuarios = ref<UsuarioAdministrado[]>([]),
  verificaciones = ref<VerificacionTelefonoAdmin[]>([]),
  buscar = ref(''),
  estado = ref(''),
  pagina = ref(1),
  paginas = ref(1),
  cargando = ref(true),
  error = ref('');
const dialogoPermisos = ref(false);
const guardandoPermisos = ref(false);
const administradorSeleccionado = ref<UsuarioAdministrado | null>(null);
const permisosEditados = ref<PermisoAdministrativo[]>([]);
const permisosDisponibles: { clave: PermisoAdministrativo; etiqueta: string; descripcion: string }[] = [
  { clave: 'resumen', etiqueta: 'Resumen y estadísticas', descripcion: 'Indicadores generales del negocio.' },
  { clave: 'publicaciones', etiqueta: 'Publicaciones y moderación', descripcion: 'Revisar, aprobar, rechazar y gestionar precios.' },
  { clave: 'usuarios', etiqueta: 'Usuarios y verificaciones', descripcion: 'Gestionar cuentas y solicitudes de verificación.' },
  { clave: 'operaciones', etiqueta: 'Ventas completas', descripcion: 'Negociar, crear operaciones, cobrar, pagar al vendedor y asignar delivery. Incluye Mensajes.' },
  { clave: 'mensajes', etiqueta: 'Mensajes y conversaciones', descripcion: 'Responder consultas sin gestionar cobros ni ventas.' },
  { clave: 'envios', etiqueta: 'Entregas y delivery', descripcion: 'Asignar entregas, seguir recorridos y confirmar rendiciones.' },
  {
    clave: 'servicios',
    etiqueta: 'Servicios especiales',
    descripcion: process.env.PRESTAMOS_HABILITADOS === 'true'
      ? 'Productos solicitados, inmuebles y préstamos. Incluye Mensajes.'
      : 'Productos solicitados e inmuebles. Incluye Mensajes.',
  },
  { clave: 'publicidad', etiqueta: 'Publicidad', descripcion: 'Crear y administrar los banners del inicio.' },
  { clave: 'auditoria', etiqueta: 'Auditoría', descripcion: 'Consultar el historial de acciones administrativas.' },
];
const mensajesRequeridos = computed(() =>
  permisosEditados.value.includes('operaciones') || permisosEditados.value.includes('servicios'),
);
watch(permisosEditados, (permisos) => {
  if (
    (permisos.includes('operaciones') || permisos.includes('servicios')) &&
    !permisos.includes('mensajes')
  ) {
    permisosEditados.value = [...permisos, 'mensajes'];
  }
}, { deep: true });
const estados = [
  { label: 'Todos', value: '' },
  { label: 'Activos', value: 'activo' },
  { label: 'Suspendidos', value: 'suspendido' },
  { label: 'Bloqueados', value: 'bloqueado' },
];
async function cargar() {
  cargando.value = true;
  try {
    const r = await listarUsuariosAdministracion({
      pagina: pagina.value,
      buscar: buscar.value || undefined,
      estado: estado.value || undefined,
    });
    usuarios.value = r.usuarios;
    verificaciones.value = await listarVerificacionesTelefono();
    paginas.value = r.paginacion.ultima_pagina;
  } catch (e) {
    error.value = obtenerMensajeError(e);
  } finally {
    cargando.value = false;
  }
}
async function enviarCodigo(v: VerificacionTelefonoAdmin): Promise<void> {
  const ventanaWhatsApp = window.open('about:blank', '_blank');
  try {
    const envio = await prepararEnvioCodigo(v.id);
    if (ventanaWhatsApp) ventanaWhatsApp.location.href = envio.whatsapp_url;
    else window.location.href = envio.whatsapp_url;
    q.notify({ type: 'positive', message: 'WhatsApp preparado. Confirma el envío del mensaje.' });
    await cargar();
  } catch (e) {
    ventanaWhatsApp?.close();
    q.notify({ type: 'negative', message: obtenerMensajeError(e) });
  }
}
function rechazar(v: VerificacionTelefonoAdmin): void {
  q.dialog({
    title: 'Rechazar solicitud',
    message: `¿Deseas rechazar la solicitud de ${v.usuario.nombre}?`,
    cancel: true,
  }).onOk(() => void confirmarRechazo(v));
}
async function confirmarRechazo(v: VerificacionTelefonoAdmin): Promise<void> {
  try {
    await revisarVerificacionTelefono(v.id, 'rechazar');
    q.notify({ type: 'positive', message: 'Solicitud rechazada.' });
    await cargar();
  } catch (e) {
    q.notify({ type: 'negative', message: obtenerMensajeError(e) });
  }
}
function recargar() {
  pagina.value = 1;
  void cargar();
}
async function accion(u: UsuarioAdministrado, e: string) {
  const motivo = e === 'activo' ? undefined : window.prompt(`Motivo para ${e}:`)?.trim();
  if (e !== 'activo' && !motivo) return;
  try {
    await cambiarEstadoUsuario(u.id, e, motivo);
    await cargar();
  } catch (x) {
    q.notify({ type: 'negative', message: obtenerMensajeError(x) });
  }
}
async function rol(u: UsuarioAdministrado, r: string) {
  if (!window.confirm('Este cambio cerrará sus sesiones. ¿Continuar?')) return;
  try {
    await cambiarRolUsuario(u.id, r);
    await cargar();
  } catch (x) {
    q.notify({ type: 'negative', message: obtenerMensajeError(x) });
  }
}
function abrirPermisos(usuario: UsuarioAdministrado): void {
  administradorSeleccionado.value = usuario;
  permisosEditados.value = [...usuario.permisos_administrativos];
  dialogoPermisos.value = true;
}
async function guardarPermisos(): Promise<void> {
  if (!administradorSeleccionado.value) return;
  guardandoPermisos.value = true;
  try {
    const permisos = await cambiarPermisosAdministrador(
      administradorSeleccionado.value.id,
      normalizarPermisos(permisosEditados.value),
    );
    administradorSeleccionado.value.permisos_administrativos = permisos;
    q.notify({ type: 'positive', message: 'Permisos actualizados correctamente.' });
    dialogoPermisos.value = false;
  } catch (e) {
    q.notify({ type: 'negative', message: obtenerMensajeError(e) });
  } finally {
    guardandoPermisos.value = false;
  }
}
function normalizarPermisos(permisos: PermisoAdministrativo[]): PermisoAdministrativo[] {
  const resultado = new Set(permisos);
  if (resultado.has('operaciones') || resultado.has('servicios')) resultado.add('mensajes');
  return [...resultado];
}
onMounted(cargar);
</script>
<style scoped lang="scss">
header p {
  margin: 0;
  color: var(--texto-panel-verde);
  font-size: var(--tam-etiqueta);
  font-weight: 600;
  letter-spacing: 0.09em;
}
.filtros {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(10rem, 15rem);
  gap: 12px;
  margin-bottom: 18px;
}
.fila-usuario, .cabecera-usuarios {
  display: grid;
  grid-template-columns: 2.5rem minmax(0, 2fr) minmax(0, 1fr) minmax(9rem, auto);
}
.cabecera-usuarios > :first-child { grid-column: span 2; }
.fila-usuario > .q-item__section--avatar { min-width: 0; }
.actividad-usuario { margin-inline: 0 !important; }
.nombre-usuario {
  font-weight: 700;
}
.acciones {
  display: flex;
  align-items: center;
  gap: 6px;
}
.acciones-verificacion {
  display: flex !important;
  align-items: center;
  gap: 6px;
}
.menu-acciones {
  min-width: 230px;
}
.dialogo-permisos {
  width: min(92vw, 520px);
  border-radius: 18px;
}
.lista-permisos {
  display: grid;
  gap: 10px;
}
.opcion-permiso {
  display: grid;
  padding: 8px 10px;
  border: 1px solid var(--borde);
  border-radius: 12px;
}
.opcion-permiso small {
  padding-left: 48px;
  color: var(--texto-secundario);
}
.paginacion {
  justify-content: center;
  margin-top: 20px;
}
.verificaciones {
  display: grid;
  gap: 10px;
  margin-bottom: 18px;
  padding: 16px;
  border: 1px solid var(--borde);
  border-radius: 16px;
  background: var(--indicador-ambar);
}
.verificaciones h2 {
  margin: 0;
  font-size: 1.1rem;
}
.verificaciones article {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px;
  border-radius: 12px;
  background: var(--fondo-secundario);
}
.verificaciones article div {
  display: grid;
}
.verificaciones span {
  color: var(--texto-secundario);
  font-size: 0.78rem;
}
@container pagina-admin (max-width: 38rem) {
  .cabecera-usuarios { display: none; }
  .filtros {
    grid-template-columns: 1fr;
  }
  .fila-usuario { grid-template-columns: auto minmax(0, 1fr); }
  .actividad-usuario { grid-column: 2; }
}
</style>
