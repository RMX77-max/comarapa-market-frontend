import type { CitaInmobiliaria } from 'src/services/servicioCitasInmobiliarias';

export const estadoCita: Record<CitaInmobiliaria['estado'], string> = {
  pendiente: 'Pendiente de confirmación',
  confirmada: 'Confirmada',
  reprogramacion_solicitada: 'Otro horario solicitado',
  cancelada: 'Cancelada',
  realizada: 'Realizada',
  inasistencia: 'No asistió',
};

export const fechaCita = new Intl.DateTimeFormat('es-BO', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/La_Paz',
});
