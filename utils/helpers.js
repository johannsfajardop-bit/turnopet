const bcrypt = require('bcryptjs');

const routes = {
  login: '/login',
  registro_cliente: '/registro',
  logout: '/logout',
  dashboard_cliente: '/cliente',
  registrar_mascota: '/cliente/registrar',
  mis_mascotas: '/cliente/mascotas',
  editar_mascota: ({ id_mascota }) => `/cliente/mascota/editar/${encodeURIComponent(id_mascota)}`,
  eliminar_mascota: ({ id_mascota }) => `/cliente/mascota/eliminar/${encodeURIComponent(id_mascota)}`,
  mi_perfil: '/cliente/perfil',
  pedir_consulta: '/cliente/consulta',
  citas_asignadas: '/cliente/citas',
  historiales_cliente: '/cliente/historiales',
  cancelar_cita: ({ id_cita }) => `/cliente/citas/cancelar/${encodeURIComponent(id_cita)}`,
  dashboard_doctor: '/doctor',
  asignar_turnos: '/doctor/asignar',
  cancelar_cita_empleado: ({ id_cita }) => `/doctor/cita/cancelar/${encodeURIComponent(id_cita)}`,
  atender_cita: ({ id_cita }) => `/doctor/atender/${encodeURIComponent(id_cita)}`,
  historiales_clinicos: '/doctor/historiales',
  dashboard_recepcionista: '/recepcionista/control'
};

function urlFor(name, params = {}) {
  const route = routes[name];
  if (!route) return '#';
  return typeof route === 'function' ? route(params) : route;
}

function staticUrl(filename) {
  return `/static/${filename}`;
}

function formatDate(value) {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).format(d).replace(',', '');
}

async function verifyPassword(input, stored, userModel, userRecord) {
  if (!stored) return false;

  if (stored.startsWith('$2a$') || stored.startsWith('$2b$') || stored.startsWith('$2y$')) {
    return bcrypt.compare(input, stored);
  }

  // Compatibilidad con las contraseñas antiguas en texto plano.
  if (input === stored) {
    const hash = await bcrypt.hash(input, 12);
    await userRecord.update({ contrasena: hash });
    return true;
  }

  return false;
}

module.exports = { urlFor, staticUrl, formatDate, verifyPassword };
