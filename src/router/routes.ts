import type { RouteLocationNormalized, RouteRecordRaw } from 'vue-router';

const prestamosHabilitados = process.env.PRESTAMOS_HABILITADOS === 'true';

const routes: RouteRecordRaw[] = [
  {
    path: '/delivery',
    component: () => import('layouts/DisenoDelivery.vue'),
    meta: { requiereAutenticacion: true, requiereDelivery: true },
    children: [
      { path: '', name: 'delivery-envios', component: () => import('pages/delivery/PaginaEnviosDelivery.vue'), meta: { titulo: 'Entregas' } },
      { path: 'notificaciones', name: 'delivery-notificaciones', component: () => import('pages/PaginaNotificaciones.vue'), meta: { titulo: 'Notificaciones' } },
    ],
  },
  {
    path: '/iniciar-sesion',
    component: () => import('layouts/DisenoAutenticacion.vue'),
    meta: { soloInvitados: true },
    children: [
      {
        path: '',
        name: 'iniciar-sesion',
        component: () => import('pages/PaginaInicioSesion.vue'),
      },
    ],
  },
  {
    path: '/registro',
    component: () => import('layouts/DisenoAutenticacion.vue'),
    meta: { soloInvitados: true },
    children: [
      {
        path: '',
        name: 'registro',
        component: () => import('pages/PaginaRegistro.vue'),
      },
    ],
  },
  {
    path: '/recuperar-contrasena',
    component: () => import('layouts/DisenoAutenticacion.vue'),
    meta: { soloInvitados: true },
    children: [
      {
        path: '',
        name: 'recuperar-contrasena',
        component: () => import('pages/PaginaRecuperarContrasena.vue'),
      },
    ],
  },
  {
    path: '/restablecer-contrasena',
    component: () => import('layouts/DisenoAutenticacion.vue'),
    meta: { soloInvitados: true },
    children: [
      {
        path: '',
        name: 'restablecer-contrasena',
        component: () => import('pages/PaginaRestablecerContrasena.vue'),
      },
    ],
  },
  {
    path: '/administracion',
    component: () => import('layouts/DisenoAdministracion.vue'),
    meta: { requiereAutenticacion: true, requiereAdministrador: true },
    children: [
      {
        path: '',
        name: 'administracion',
        component: () => import('pages/administracion/PaginaPanelAdministrativo.vue'),
        meta: { titulo: 'Panel administrativo', permisoAdministrativo: 'resumen' },
      },
      {
        path: 'notificaciones',
        name: 'administracion-notificaciones',
        component: () => import('pages/PaginaNotificaciones.vue'),
        meta: { titulo: 'Notificaciones' },
      },
      {
        path: 'publicaciones',
        name: 'administracion-publicaciones',
        component: () => import('pages/administracion/PaginaModeracionPublicaciones.vue'),
        meta: { titulo: 'Moderación de publicaciones', permisoAdministrativo: 'publicaciones' },
      },
      {
        path: 'publicidad',
        name: 'administracion-publicidad',
        component: () => import('pages/administracion/PaginaPublicidadAdministracion.vue'),
        meta: { titulo: 'Publicidad', permisoAdministrativo: 'publicidad' },
      },
      {
        path: 'usuarios',
        name: 'administracion-usuarios',
        component: () => import('pages/administracion/PaginaUsuariosAdministracion.vue'),
        meta: { titulo: 'Usuarios', permisoAdministrativo: 'usuarios' },
      },
      {
        path: 'operaciones',
        name: 'administracion-operaciones',
        component: () => import('pages/administracion/PaginaOperacionesAdministrativas.vue'),
        meta: { titulo: 'Centro de operaciones', permisoAdministrativo: 'operaciones' },
      },
      {
        path: 'envios',
        name: 'administracion-envios',
        component: () => import('pages/administracion/PaginaEnviosAdministracion.vue'),
        meta: { titulo: 'Entregas', permisoAdministrativo: 'envios' },
      },
      {
        path: 'mensajes',
        name: 'administracion-mensajes',
        component: () => import('pages/PaginaCentroMensajes.vue'),
        meta: { titulo: 'Mensajes', permisoAdministrativo: 'mensajes' },
      },
      {
        path: 'mensajes/:id',
        name: 'administracion-mensajes-conversacion',
        component: () => import('pages/PaginaCentroMensajes.vue'),
        meta: { titulo: 'Mensaje', permisoAdministrativo: 'mensajes' },
      },
      {
        path: 'servicios',
        name: 'administracion-servicios',
        component: () => import('pages/administracion/PaginaServiciosEspecialesAdministracion.vue'),
        meta: { titulo: 'Servicios especiales', permisoAdministrativo: 'servicios' },
      },
      {
        path: 'soporte',
        redirect: { name: 'administracion-operaciones', query: { tab: 'soporte' } },
      },
      {
        path: 'reportes',
        redirect: { name: 'administracion-operaciones', query: { tab: 'reportes' } },
      },
      {
        path: 'auditoria',
        name: 'auditoria-administrativa',
        component: () => import('pages/administracion/PaginaAuditoriaAdministrativa.vue'),
        meta: { titulo: 'Auditoría', requiereAdministrador: true, permisoAdministrativo: 'auditoria' },
      },
    ],
  },
  {
    path: '/',
    component: () => import('layouts/DisenoPrincipal.vue'),
    children: [
      {
        path: '',
        redirect: '/inicio',
      },
      {
        path: 'notificaciones',
        name: 'notificaciones',
        component: () => import('pages/PaginaNotificaciones.vue'),
        meta: { requiereAutenticacion: true, titulo: 'Notificaciones' },
      },
      {
        path: 'soporte',
        name: 'soporte',
        component: () => import('pages/PaginaSoporte.vue'),
        meta: { requiereAutenticacion: true },
      },
      {
        path: 'compras',
        redirect: (ruta) => ({ name: 'ordenes', query: ruta.query }),
      },
      {
        path: 'ordenes',
        name: 'ordenes',
        component: () => import('pages/PaginaOrdenes.vue'),
        meta: { requiereAutenticacion: true },
      },
      {
        path: 'solicitar-producto',
        name: 'solicitar-producto',
        beforeEnter: (to) => to.query.solicitud ? { name: 'ordenes', query: { tab: 'solicitudes', tipo: 'productos', solicitud: to.query.solicitud } } : true,
        component: () => import('pages/PaginaSolicitarProducto.vue'),
        meta: { requiereAutenticacion: true },
      },
      {
        path: 'necesidades/:id/ofrecer',
        name: 'ofrecer-producto-solicitado',
        component: () => import('pages/PaginaOfrecerProductoSolicitado.vue'),
        meta: { requiereAutenticacion: true },
      },
      ...(prestamosHabilitados
        ? [
            {
              path: 'solicitar-prestamo',
              name: 'solicitar-prestamo',
              beforeEnter: (to: RouteLocationNormalized) => to.query.solicitud ? { name: 'ordenes', query: { tab: 'solicitudes', tipo: 'prestamos', solicitud: to.query.solicitud } } : true,
              component: () => import('pages/PaginaPrestamosRedisenada.vue'),
              meta: { requiereAutenticacion: true },
            },
          ]
         : [{
             path: 'solicitar-prestamo',
              redirect: { name: 'inicio' },
           }]),
      {
        path: 'inmuebles',
        name: 'inmuebles',
        component: () => import('pages/PaginaInmueblesRedisenada.vue'),
      },
      {
        path: 'inmuebles/:id',
        name: 'detalle-inmueble',
        component: () => import('pages/PaginaDetalleInmueble.vue'),
      },
      {
        path: 'inicio',
        name: 'inicio',
        component: () => import('pages/PaginaInicio.vue'),
      },
      {
        path: 'buscar',
        name: 'buscar',
        component: () => import('pages/PaginaBuscar.vue'),
        meta: { titulo: 'Buscar' },
      },
      {
        path: 'productos/:id',
        name: 'detalle-producto',
        component: () => import('pages/PaginaDetalleProducto.vue'),
        meta: { titulo: 'Detalle del producto' },
      },
      {
        path: 'vendedores/:id',
        name: 'perfil-vendedor',
        component: () => import('pages/PaginaPerfilVendedor.vue'),
        meta: { titulo: 'Perfil del vendedor' },
      },
      {
        path: 'guardados',
        name: 'guardados',
        component: () => import('pages/PaginaGuardados.vue'),
        meta: { requiereAutenticacion: true, titulo: 'Guardados' },
      },
      {
        path: 'publicar',
        name: 'publicar',
        component: () => import('pages/PaginaNuevaPublicacion.vue'),
        meta: { requiereAutenticacion: true, titulo: 'Nueva publicación' },
      },
      {
        path: 'mensajes',
        name: 'mensajes',
        component: () => import('pages/PaginaCentroMensajes.vue'),
        meta: { requiereAutenticacion: true, titulo: 'Mensajes' },
      },
      {
        path: 'mensajes/:id',
        name: 'conversacion',
        component: () => import('pages/PaginaCentroMensajes.vue'),
        meta: { requiereAutenticacion: true, titulo: 'Conversación', ocultarNavegacion: true },
      },
      {
        path: 'perfil',
        name: 'perfil',
        component: () => import('pages/PaginaPerfil.vue'),
        meta: { requiereAutenticacion: true, titulo: 'Perfil' },
      },
      {
        path: 'perfil/editar',
        name: 'editar-perfil',
        component: () => import('pages/PaginaEditarPerfil.vue'),
        meta: { requiereAutenticacion: true, titulo: 'Editar perfil' },
      },
      {
        path: 'ajustes',
        name: 'ajustes',
        component: () => import('pages/PaginaAjustes.vue'),
        meta: { requiereAutenticacion: true, titulo: 'Apariencia' },
      },
      {
        path: 'mis-publicaciones',
        name: 'mis-publicaciones',
        component: () => import('pages/PaginaMisPublicaciones.vue'),
        meta: { requiereAutenticacion: true, titulo: 'Mis publicaciones' },
      },
      {
        path: 'publicaciones/:id/editar',
        name: 'editar-publicacion',
        component: () => import('pages/PaginaEditarPublicacion.vue'),
        meta: { requiereAutenticacion: true, titulo: 'Editar publicación' },
      },
    ],
  },

  {
    path: '/:catchAll(.*)*',
    name: 'no-encontrada',
    component: () => import('pages/PaginaNoEncontrada.vue'),
  },
];

export default routes;
