const DURACION_CITA_MINUTOS = Object.freeze({
  'Vacunacion': 30,
  'Consulta General': 60
});

const HORA_APERTURA_MINUTOS = 8 * 60;
const HORA_CIERRE_MINUTOS = 20 * 60;
const INTERVALO_MINUTOS = 30;

function partesFecha(fecha) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fecha || ''));
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const validacion = new Date(Date.UTC(year, month - 1, day));
  if (validacion.getUTCFullYear() !== year || validacion.getUTCMonth() !== month - 1 || validacion.getUTCDate() !== day) {
    return null;
  }

  return { year, month, day };
}

function fechaHoyBogota(now = new Date()) {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Bogota',
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now);
  const fecha = Object.fromEntries(partes.map(({ type, value }) => [type, value]));
  return `${fecha.year}-${fecha.month}-${fecha.day}`;
}

function rangoDiaBogota(fecha) {
  const partes = partesFecha(fecha);
  if (!partes) return null;

  // Colombia usa UTC-05:00; convertir medianoche local a su instante UTC.
  const inicio = new Date(Date.UTC(partes.year, partes.month - 1, partes.day, 5, 0, 0));
  const fin = new Date(inicio.getTime() + 24 * 60 * 60 * 1000);
  return { inicio, fin };
}

function fechaHoraBogota(fecha, hora) {
  const partes = partesFecha(fecha);
  const match = /^(\d{2}):(\d{2})$/.exec(String(hora || ''));
  if (!partes || !match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || ![0, 30].includes(minutes)) return null;

  return new Date(Date.UTC(partes.year, partes.month - 1, partes.day, hours + 5, minutes));
}

function duracionCita(tipo) {
  return DURACION_CITA_MINUTOS[tipo] || null;
}

function estadoReserva(estado) {
  return estado === 'Pendiente' || estado === 'Atendida';
}

function ocupaciones(citas) {
  return (citas || []).filter(cita => estadoReserva(cita.estado)).map(cita => {
    const inicio = new Date(cita.fecha_cita).getTime();
    const duracion = duracionCita(cita.tipo);
    if (!Number.isFinite(inicio) || !duracion) return null;
    return { inicio, fin: inicio + duracion * 60 * 1000 };
  }).filter(Boolean);
}

function hayCruce(inicio, fin, rangos) {
  return rangos.some(rango => inicio < rango.fin && rango.inicio < fin);
}

function calcularSlotsDisponibles({ fecha, tipo, veterinarios, citas, citasMascota = [], ahora = new Date() }) {
  const partes = partesFecha(fecha);
  const duracion = duracionCita(tipo);
  if (!partes || !duracion || !Array.isArray(veterinarios) || veterinarios.length === 0) return [];

  const tiempoActual = ahora instanceof Date ? ahora.getTime() : Number(ahora);
  const ocupacionesPorVeterinario = new Map();
  for (const veterinario of veterinarios) {
    const documento = String(veterinario.documento_id);
    ocupacionesPorVeterinario.set(documento, ocupaciones(
      (citas || []).filter(cita => String(cita.documento_empleado) === documento)
    ));
  }
  const ocupacionesMascota = ocupaciones(citasMascota);
  const slots = [];

  for (let minuto = HORA_APERTURA_MINUTOS; minuto + duracion <= HORA_CIERRE_MINUTOS; minuto += INTERVALO_MINUTOS) {
    const hora = `${String(Math.floor(minuto / 60)).padStart(2, '0')}:${String(minuto % 60).padStart(2, '0')}`;
    const inicio = new Date(Date.UTC(partes.year, partes.month - 1, partes.day, Math.floor(minuto / 60) + 5, minuto % 60)).getTime();
    const fin = inicio + duracion * 60 * 1000;

    if (inicio <= tiempoActual || hayCruce(inicio, fin, ocupacionesMascota)) continue;

    const veterinarioDisponible = veterinarios.find(veterinario => {
      const ocupadas = ocupacionesPorVeterinario.get(String(veterinario.documento_id)) || [];
      return !hayCruce(inicio, fin, ocupadas);
    });

    if (veterinarioDisponible) {
      slots.push({ hora, documento_empleado: veterinarioDisponible.documento_id });
    }
  }

  return slots;
}

module.exports = {
  DURACION_CITA_MINUTOS,
  fechaHoyBogota,
  rangoDiaBogota,
  fechaHoraBogota,
  duracionCita,
  calcularSlotsDisponibles
};