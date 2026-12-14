const etiquetas: Record<string, string> = {
  pendiente: 'Pendiente', en_revision: 'En revisión', requiere_informacion: 'Información solicitada',
  requiere_correcciones: 'Correcciones solicitadas',
  requiere_cambios: 'Requiere cambios', aprobada: 'Aprobada', rechazada: 'Rechazada', cerrada: 'Cerrada',
  en_busqueda: 'En búsqueda', publicada: 'Publicada en Inicio', atendida: 'Resuelta',
  propuesta_enviada: 'Propuesta enviada', en_operacion: 'Compra en curso',
  operacion_no_concretada: 'Compra no concretada', nueva: 'Nueva', en_atencion: 'En atención',
  resuelta: 'Resuelta', archivada: 'Archivada',
  enviada: 'Pendiente de respuesta', interes: 'Interés confirmado', cambios_solicitados: 'Cambios solicitados',
  retirada: 'Retirada', en_negociacion: 'En negociación', acordada: 'Acordada', descartada: 'Descartada',
};

export function etiquetaSolicitud(estado: string, personal = false): string {
  if (personal && estado === 'propuesta_enviada') return 'Propuesta recibida';
  if (personal && estado === 'publicada') return 'Publicada';
  return etiquetas[estado] ?? estado.replaceAll('_', ' ');
}

const moneda = new Intl.NumberFormat('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const importeSolicitud = (importe: number | string) => `Bs ${moneda.format(Number(importe))}`;
export const fechaSolicitud = new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium', timeZone: 'America/La_Paz' });
export const horaSolicitud = new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/La_Paz' });
