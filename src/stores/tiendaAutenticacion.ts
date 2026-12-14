import { defineStore } from 'pinia';
import type { PermisoAdministrativo, Usuario } from 'src/models/Usuario';
import {
  cargarSesionPersistida,
  eliminarSesionPersistida,
  guardarSesionPersistida,
} from 'src/services/servicioAlmacenamientoSesion';

export const useTiendaAutenticacion = defineStore('autenticacion', {
  state: () => ({
    usuario: null as Usuario | null,
    token: '',
    sesionInicializada: false,
  }),
  getters: {
    estaAutenticado: (estado) => Boolean(estado.token),
    esAdministrador: (estado) =>
      estado.usuario?.rol === 'administrador' || estado.usuario?.rol === 'superadministrador',
    esSuperadministrador: (estado) => estado.usuario?.rol === 'superadministrador',
    esDelivery: (estado) => estado.usuario?.rol === 'delivery',
    tienePermisoAdministrativo: (estado) => (permiso: string) => {
      const usuario = estado.usuario;
      if (!usuario) return false;
      if (usuario.rol === 'superadministrador') return true;
      return usuario.rol === 'administrador' &&
        (usuario.permisos_administrativos === undefined ||
          usuario.permisos_administrativos.includes(permiso as PermisoAdministrativo));
    },
  },
  actions: {
    async inicializarSesion() {
      if (this.sesionInicializada) return;
      const sesion = await cargarSesionPersistida();
      this.usuario = sesion?.usuario ?? null;
      this.token = sesion?.token ?? '';
      this.sesionInicializada = true;
    },
    establecerSesion(usuario: Usuario, token: string) {
      this.usuario = usuario;
      this.token = token;
      this.persistir();
    },
    actualizarUsuario(usuario: Usuario) {
      this.usuario = usuario;
      this.persistir();
    },
    limpiarSesion() {
      this.usuario = null;
      this.token = '';
      eliminarSesionPersistida();
    },
    persistir() {
      if (this.usuario && this.token) {
        guardarSesionPersistida({ usuario: this.usuario, token: this.token });
      }
    },
  },
});
