import { defineRouter } from '#q-app/wrappers';
import {
  createMemoryHistory,
  createRouter,
  createWebHashHistory,
  createWebHistory,
} from 'vue-router';
import routes from './routes';
import { useTiendaAutenticacion } from 'src/stores/tiendaAutenticacion';
import { obtenerUsuarioAutenticado } from 'src/services/servicioAutenticacion';

/*
 * If not building with SSR mode, you can
 * directly export the Router instantiation;
 *
 * The function below can be async too; either use
 * async/await or return a Promise which resolves
 * with the Router instance.
 */

export default defineRouter(async function ({ store }) {
  const autenticacion = useTiendaAutenticacion(store);
  await autenticacion.inicializarSesion();
  if (autenticacion.estaAutenticado) {
    try {
      autenticacion.actualizarUsuario(await obtenerUsuarioAutenticado());
    } catch {
      // El interceptor gestiona sesiones vencidas; un fallo de red no elimina una sesión válida.
    }
  }

  const createHistory = process.env.SERVER
    ? createMemoryHistory
    : process.env.VUE_ROUTER_MODE === 'history'
      ? createWebHistory
      : createWebHashHistory;

  const Router = createRouter({
    scrollBehavior: () => ({ left: 0, top: 0 }),
    routes,

    // Leave this as is and make changes in quasar.conf.js instead!
    // quasar.conf.js -> build -> vueRouterMode
    // quasar.conf.js -> build -> publicPath
    history: createHistory(process.env.VUE_ROUTER_BASE),
  });

  Router.beforeEach((to) => {
    const estaAutenticado = autenticacion.estaAutenticado;

    if (to.meta.requiereAutenticacion && !estaAutenticado) {
      return {
        name: 'iniciar-sesion',
        query: { redireccion: to.fullPath },
      };
    }

    if (to.meta.soloInvitados && estaAutenticado) return { name: 'inicio' };

    if (to.meta.requiereAdministrador && !autenticacion.esAdministrador) {
      return { name: 'inicio' };
    }

    const permisoAdministrativo = to.meta.permisoAdministrativo;
    if (
      typeof permisoAdministrativo === 'string' &&
      !autenticacion.tienePermisoAdministrativo(permisoAdministrativo)
    ) {
      const rutasPorPermiso: Record<string, string> = {
        resumen: 'administracion',
        publicaciones: 'administracion-publicaciones',
        usuarios: 'administracion-usuarios',
        operaciones: 'administracion-operaciones',
        mensajes: 'administracion-mensajes',
        envios: 'administracion-envios',
        servicios: 'administracion-servicios',
        publicidad: 'administracion-publicidad',
        auditoria: 'auditoria-administrativa',
      };
      const permisoDisponible = Object.keys(rutasPorPermiso).find((permiso) =>
        autenticacion.tienePermisoAdministrativo(permiso),
      );
      return permisoDisponible
        ? { name: rutasPorPermiso[permisoDisponible] }
        : { name: 'inicio' };
    }

    if (to.meta.requiereSuperadministrador && !autenticacion.esSuperadministrador) {
      return { name: 'administracion' };
    }

    if (to.meta.requiereDelivery && !autenticacion.esDelivery) {
      return autenticacion.esAdministrador ? { name: 'administracion' } : { name: 'inicio' };
    }

    return true;
  });

  return Router;
});
