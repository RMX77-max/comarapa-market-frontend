export type PermisoAdministrativo =
  | 'resumen'
  | 'publicaciones'
  | 'usuarios'
  | 'operaciones'
  | 'mensajes'
  | 'envios'
  | 'servicios'
  | 'publicidad'
  | 'auditoria';

export interface Usuario {
  id: number;
  nombre: string;
  email?: string;
  telefono?: string | null;
  telefono_verificado?: boolean;
  ubicacion: string;
  url_foto_perfil: string | null;
  url_foto_portada?: string | null;
  biografia?: string | null;
  fecha_registro?: string;
  rol: 'usuario' | 'delivery' | 'administrador' | 'superadministrador';
  permisos_administrativos?: PermisoAdministrativo[];
  estado_cuenta?: 'activo' | 'suspendido' | 'bloqueado';
  calificacion?: ResumenCalificacionVendedor;
}

export interface ResumenCalificacionVendedor {
  promedio: number | null;
  total: number;
}

export interface ResumenUsuario {
  id: number;
  nombre: string;
  ubicacion?: string;
  url_foto_perfil: string | null;
  url_foto_portada?: string | null;
  biografia?: string | null;
  telefono_verificado?: boolean;
  calificacion?: ResumenCalificacionVendedor;
}
