const {
  Cliente, Empleado, UsuarioCliente, UsuarioEmpleado,
  Mascota, Cita, HistorialClinico, sequelize
} = require('../models');
const { loginRequired } = require('../middleware/auth');
const { verifyPassword } = require('../utils/helpers');
const { enviarCorreoRegistro } = require('../utils/email');
const {enviarCorreoCitaSolicitada,enviarCorreoCitaCancelada,enviarNotificacionCitaAdmin} = require('../utils/email');
const { enviarCorreoHistorialClinico } = require('../utils/email');



const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const {
  fechaHoyBogota,
  rangoDiaBogota: rangoDiaPorFechaBogota,
  fechaHoraBogota,
  duracionCita,
  calcularSlotsDisponibles
} = require('../utils/agenda');
 
const tiposVeterinarios = ['Vacunacion', 'Consulta General'];
 
function setEndpoint(req, endpoint) {
  req.currentEndpoint = endpoint;
}
 
async function obtenerClienteActual(req) {
  const documento = req.session.documento_id;
  if (!documento) return null;
  return Cliente.findByPk(documento);
}
 
async function obtenerEmpleadoActual(req) {
  const documento = req.session.documento_id;
  if (!documento) return null;
  return Empleado.findByPk(documento);
}
 
function rangoDiaBogota() {
  return rangoDiaPorFechaBogota(fechaHoyBogota());
}

async function obtenerDisponibilidadVeterinaria(fecha, tipo, { transaction = null, mascotaId = null } = {}) {
  const opcionesBloqueo = transaction
    ? { transaction, lock: transaction.LOCK.UPDATE }
    : {};

  // Bloquear las filas de los veterinarios serializa las reservas concurrentes.
  const veterinarios = await Empleado.findAll({
    where: { cargo: { [Op.like]: '%Veterin%' } },
    order: [['documento_id', 'ASC']],
    ...opcionesBloqueo
  });

  if (!veterinarios.length) return { veterinarios: [], slots: [] };

  const rango = rangoDiaPorFechaBogota(fecha);
  if (!rango) return { veterinarios, slots: [] };

  const documentos = veterinarios.map(veterinario => veterinario.documento_id);
  const whereBase = {
    estado: { [Op.in]: ['Pendiente', 'Atendida'] },
    fecha_cita: { [Op.gte]: rango.inicio, [Op.lt]: rango.fin }
  };
  const citasVeterinarios = await Cita.findAll({
    where: { ...whereBase, documento_empleado: { [Op.in]: documentos } },
    attributes: ['documento_empleado', 'tipo', 'estado', 'fecha_cita'],
    ...opcionesBloqueo
  });

  let citasMascota = [];
  if (mascotaId) {
    citasMascota = await Cita.findAll({
      where: { ...whereBase, id_mascota: mascotaId },
      attributes: ['tipo', 'estado', 'fecha_cita'],
      ...opcionesBloqueo
    });
  }

  return {
    veterinarios,
    slots: calcularSlotsDisponibles({
      fecha,
      tipo,
      veterinarios,
      citas: citasVeterinarios,
      citasMascota
    })
  };
}
 
module.exports = function registerRoutes(app) {
  // LOGIN
  const loginHandler = async (req, res) => {
    setEndpoint(req, 'login');
 
    if (req.method === 'POST') {
      const username = String(req.body.username || '').trim();
      const password = String(req.body.password || '');
 
      const usuarioCliente = await UsuarioCliente.findOne({ where: { usuario: username } });
      if (usuarioCliente && await verifyPassword(password, usuarioCliente.contrasena, UsuarioCliente, usuarioCliente)) {
        const cliente = await Cliente.findByPk(usuarioCliente.documento_id);
        req.session.regenerate(err => {
          if (err) return res.status(500).send('No se pudo iniciar la sesión.');
          req.session.user_id = usuarioCliente.id_usuario;
          req.session.documento_id = usuarioCliente.documento_id;
          req.session.tipo = 'cliente';
          if (cliente) req.session.nombre = `${cliente.nombres} ${cliente.apellidos}`;
          return res.redirect('/cliente');
        });
        return;
      }
 
      const usuarioEmpleado = await UsuarioEmpleado.findOne({ where: { usuario: username } });
      if (usuarioEmpleado && await verifyPassword(password, usuarioEmpleado.contrasena, UsuarioEmpleado, usuarioEmpleado)) {
        const empleado = await Empleado.findByPk(usuarioEmpleado.documento_id);
        const cargoNormalizado = String(empleado?.cargo || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .trim()
          .replace(/\s+/g, ' ')
          .toLowerCase();

        let tipo;
        let destino;

        if (cargoNormalizado.includes('recepcion')) {
          tipo = 'recepcionista';
          destino = '/recepcionista/control';
        } else if (cargoNormalizado.includes('bano') || cargoNormalizado.includes('peluquer')) {
          tipo = 'peluqueria';
          destino = '/peluqueria';
        } else if (cargoNormalizado.includes('veterin')) {
          tipo = 'doctor';
          destino = '/doctor';
        }

        // Nunca asignar el panel médico por defecto: un cargo desconocido debe corregirse en la BD.
        if (!empleado || !tipo) {
          req.flash('No se pudo identificar el cargo de este usuario. Verifica el cargo asociado en la base de datos.', 'error');
          return res.redirect('/login');
        }

        req.session.regenerate(err => {
          if (err) return res.status(500).send('No se pudo iniciar la sesión.');

          req.session.user_id = usuarioEmpleado.id_usuario;
          req.session.documento_id = usuarioEmpleado.documento_id;
          req.session.tipo = tipo;
          return res.redirect(destino);
        });
        return;
      }
 
      req.flash('Usuario o contraseña incorrectos.', 'error');
    }
 
    res.render('login.html');
  };
 
  app.get('/', loginHandler);
  app.get('/login', loginHandler);
  app.post('/login', loginHandler);
 
  // REGISTRO
  app.get('/registro', (req, res) => {
    setEndpoint(req, 'registro_cliente');
    res.render('registro.html');
  });
 
  app.post('/registro', async (req, res) => {
    setEndpoint(req, 'registro_cliente');
    const transaction = await sequelize.transaction();
    try {
      const { documento_id, nombres, apellidos, numero_cel, correo, usuario, contrasena } = req.body;
 
      const existente = await Cliente.findByPk(documento_id, { transaction });
      if (existente) {
        await transaction.rollback();
        req.flash('Ya existe un cliente con esa cédula.', 'error');
        return res.redirect('/registro');
      }
 
      const usuarioExistente = await UsuarioCliente.findOne({ where: { usuario }, transaction });
      if (usuarioExistente) {
        await transaction.rollback();
        req.flash('Ese nombre de usuario ya está registrado.', 'error');
        return res.redirect('/registro');
      }
 
      const cliente = await Cliente.create({ documento_id, nombres, apellidos, numero_cel, correo }, { transaction });
      const hash = await bcrypt.hash(String(contrasena), 12);
      await UsuarioCliente.create({
        usuario,
        contrasena: hash,
        documento_id: cliente.documento_id
      }, { transaction });
 
      await transaction.commit();

      let mensaje = 'Registro realizado correctamente.';

      try {
        await enviarCorreoRegistro({
          correo: cliente.correo,
          nombres: cliente.nombres,
          apellidos: cliente.apellidos
        });

        mensaje = 'Registro realizado correctamente. Te enviamos un correo de confirmación.';
      } catch (errorCorreo) {
        // El registro ya se guardó: un fallo de correo no debe impedir el acceso.
        console.error('No se pudo enviar el correo de registro:', errorCorreo.message);

        mensaje = 'Tu cuenta fue creada y puedes iniciar sesión, pero no se pudo enviar el correo de confirmación.';
      }

      req.flash(mensaje, 'success');
      return res.redirect('/login');

    } catch (error) {
      await transaction.rollback();
      console.error(error);
      req.flash('No fue posible completar el registro. Verifica los datos.', 'error');
      return res.redirect('/registro');
    }
  });
 
  // LOGOUT
  app.get('/logout', (req, res) => {
    setEndpoint(req, 'logout');
    req.session.destroy(() => res.redirect('/login'));
  });
 
  // CLIENTE DASHBOARD
  app.get('/cliente', loginRequired('cliente'), async (req, res) => {
    setEndpoint(req, 'dashboard_cliente');
    const cliente = await obtenerClienteActual(req);
    if (!cliente) {
      req.session.destroy(() => res.redirect('/login'));
      return;
    }
 
    const mascotas = await Mascota.findAll({
      where: { documento_id: cliente.documento_id },
      order: [['id_mascota', 'DESC']]
    });
 
    const citas = await Cita.findAll({
      where: { documento_cliente: cliente.documento_id },
      include: [{ model: Mascota, as: 'mascota' }],
      order: [['fecha_cita', 'DESC']]
    });
 
    const citas_pendientes = await Cita.count({ where: { documento_cliente: cliente.documento_id, estado: 'Pendiente' } });
    const citas_atendidas = await Cita.count({ where: { documento_cliente: cliente.documento_id, estado: 'Atendida' } });
 
    const proxima_cita = await Cita.findOne({
      where: { documento_cliente: cliente.documento_id, estado: 'Pendiente' },
      include: [{ model: Mascota, as: 'mascota' }],
      order: [['fecha_cita', 'ASC']]
    });
 
    res.render('cliente/dashboard.html', {
      cliente, mascotas, citas, citas_pendientes, citas_atendidas, proxima_cita
    });
  });
 
  // REGISTRAR MASCOTA
  app.get('/cliente/registrar', loginRequired('cliente'), async (req, res) => {
    setEndpoint(req, 'registrar_mascota');
    const cliente = await obtenerClienteActual(req);
    res.render('cliente/registrar.html', { cliente });
  });
 
  app.post('/cliente/registrar', loginRequired('cliente'), async (req, res) => {
    setEndpoint(req, 'registrar_mascota');
    const cliente = await obtenerClienteActual(req);
    if (!cliente) {
      req.flash('No se encontró el cliente.', 'error');
      return res.redirect('/login');
    }
 
    const nombre = String(req.body.nombre || '').trim();
    const especie = String(req.body.especie || '').trim();
    const raza = String(req.body.raza || '').trim();
    const edad = Number(req.body.edad);
 
    if (!nombre || !especie || !raza) {
      req.flash('Todos los campos son obligatorios.', 'error');
      return res.redirect('/cliente/registrar');
    }
 
    if (!Number.isInteger(edad) || edad < 0) {
      req.flash('La edad debe ser un número válido y no puede ser negativa.', 'error');
      return res.redirect('/cliente/registrar');
    }
 
    const repetida = await Mascota.findOne({ where: { documento_id: cliente.documento_id, nombre } });
    if (repetida) {
      req.flash('Ya tienes una mascota registrada con ese nombre.', 'error');
      return res.redirect('/cliente/registrar');
    }
 
    await Mascota.create({ nombre, edad, especie, raza, documento_id: cliente.documento_id });
    req.flash('Mascota registrada correctamente.', 'success');
    res.redirect('/cliente');
  });
 
  // MASCOTAS
  app.get('/cliente/mascotas', loginRequired('cliente'), async (req, res) => {
    setEndpoint(req, 'mis_mascotas');
    const cliente = await obtenerClienteActual(req);
    const mascotas = await Mascota.findAll({
      where: { documento_id: cliente.documento_id },
      order: [['id_mascota', 'DESC']]
    });
    res.render('cliente/mis_mascotas.html', { mascotas });
  });
 
  app.get('/cliente/mascota/editar/:id_mascota', loginRequired('cliente'), async (req, res) => {
    setEndpoint(req, 'editar_mascota');
    const cliente = await obtenerClienteActual(req);
    const mascota = await Mascota.findOne({
      where: { id_mascota: req.params.id_mascota, documento_id: cliente.documento_id }
    });
    if (!mascota) return res.status(404).render('404.html', { errorMessage: 'Mascota no encontrada.' });
    res.render('cliente/editar_mascota.html', { mascota });
  });
 
  app.post('/cliente/mascota/editar/:id_mascota', loginRequired('cliente'), async (req, res) => {
    setEndpoint(req, 'editar_mascota');
    const cliente = await obtenerClienteActual(req);
    const mascota = await Mascota.findOne({
      where: { id_mascota: req.params.id_mascota, documento_id: cliente.documento_id }
    });
    if (!mascota) return res.status(404).render('404.html', { errorMessage: 'Mascota no encontrada.' });
 
    const edad = Number(req.body.edad);
    if (!req.body.nombre || !req.body.especie || !req.body.raza || !Number.isInteger(edad) || edad < 0) {
      req.flash('Los datos de la mascota no son válidos.', 'error');
      return res.redirect(`/cliente/mascota/editar/${req.params.id_mascota}`);
    }
 
    await mascota.update({
      nombre: String(req.body.nombre).trim(),
      edad,
      especie: String(req.body.especie).trim(),
      raza: String(req.body.raza).trim()
    });
 
    req.flash('Mascota actualizada correctamente.', 'success');
    res.redirect('/cliente/mascotas');
  });
 
  app.get('/cliente/mascota/eliminar/:id_mascota', loginRequired('cliente'), async (req, res) => {
    setEndpoint(req, 'eliminar_mascota');
    const cliente = await obtenerClienteActual(req);
    const mascota = await Mascota.findOne({
      where: { id_mascota: req.params.id_mascota, documento_id: cliente.documento_id },
      include: [{ model: Cita, as: 'citas' }]
    });
 
    if (!mascota) return res.status(404).render('404.html', { errorMessage: 'Mascota no encontrada.' });
 
    const citasActivas = mascota.citas.filter(c => c.estado !== 'Cancelada');
    if (citasActivas.length) {
      req.flash('No puedes eliminar esta mascota porque tiene citas activas o historial de atención.', 'error');
      return res.redirect('/cliente/mascotas');
    }
 
    await mascota.destroy();
    req.flash('Mascota eliminada correctamente.', 'success');
    res.redirect('/cliente/mascotas');
  });
 
  // PERFIL
  app.get('/cliente/perfil', loginRequired('cliente'), async (req, res) => {
    setEndpoint(req, 'mi_perfil');
    const cliente = await obtenerClienteActual(req);
    res.render('cliente/perfil.html', { cliente });
  });
 
  app.post('/cliente/perfil', loginRequired('cliente'), async (req, res) => {
    setEndpoint(req, 'mi_perfil');
    const cliente = await obtenerClienteActual(req);
    await cliente.update({
      nombres: req.body.nombres,
      apellidos: req.body.apellidos,
      numero_cel: req.body.numero_cel,
      correo: req.body.correo
    });
    req.session.nombre = `${cliente.nombres} ${cliente.apellidos}`;
    req.flash('Perfil actualizado correctamente.', 'success');
    res.redirect('/cliente/perfil');
  });
 
  // SOLICITAR CITA
  app.get('/cliente/consulta', loginRequired('cliente'), async (req, res) => {
    setEndpoint(req, 'pedir_consulta');
    const cliente = await obtenerClienteActual(req);
    const mascotas = await Mascota.findAll({
      where: { documento_id: cliente.documento_id },
      order: [['nombre', 'ASC']]
    });
    res.render('cliente/consulta.html', { mascotas, cliente, fecha_hoy: fechaHoyBogota() });
  });

  app.get('/cliente/consulta/horas-disponibles', loginRequired('cliente'), async (req, res) => {
    setEndpoint(req, 'pedir_consulta');
    const cliente = await obtenerClienteActual(req);
    const fecha = String(req.query.fecha || '').trim();
    const tipo = String(req.query.tipo || '').trim();
    const mascotaId = Number(req.query.mascota);

    if (!tiposVeterinarios.includes(tipo)) {
      return res.status(400).json({ error: 'Selecciona Consulta General o Vacunación.' });
    }
    if (!Number.isInteger(mascotaId) || mascotaId < 1) {
      return res.status(400).json({ error: 'Selecciona una mascota válida.' });
    }
    if (!rangoDiaPorFechaBogota(fecha) || fecha < fechaHoyBogota()) {
      return res.status(400).json({ error: 'Selecciona una fecha válida a partir de hoy.' });
    }

    const mascota = await Mascota.findOne({
      where: { id_mascota: mascotaId, documento_id: cliente.documento_id }
    });
    if (!mascota) return res.status(400).json({ error: 'La mascota seleccionada no pertenece a tu cuenta.' });

    const disponibilidad = await obtenerDisponibilidadVeterinaria(fecha, tipo, { mascotaId });
    return res.json({
      fecha,
      duracion_minutos: duracionCita(tipo),
      horas: disponibilidad.slots.map(slot => slot.hora)
    });
  });
 
  app.post('/cliente/consulta', loginRequired('cliente'), async (req, res) => {
    setEndpoint(req, 'pedir_consulta');

    const cliente = await obtenerClienteActual(req);
    const tipo = String(req.body.tipo || '').trim();

    if (!tiposVeterinarios.includes(tipo)) {
      req.flash(
        'Por el momento solo puedes solicitar Consulta General o Vacunación.',
        'error'
      );
      return res.redirect('/cliente/consulta');
    }

    const mascota = await Mascota.findOne({
      where: {
        id_mascota: Number(req.body.mascota),
        documento_id: cliente.documento_id
      }
    });

    if (!mascota) {
      req.flash('La mascota seleccionada no pertenece a tu cuenta.', 'error');
      return res.redirect('/cliente/consulta');
    }

    const fecha = String(req.body.fecha_dia || '').trim();
    const hora = String(req.body.hora_cita || '').trim();
    const fecha_cita = fechaHoraBogota(fecha, hora);

    if (!fecha_cita || fecha < fechaHoyBogota()) {
      req.flash(
        'Selecciona una fecha y hora disponibles a partir de hoy.',
        'error'
      );
      return res.redirect('/cliente/consulta');
    }

    let citaCreada;

    try {
      citaCreada = await sequelize.transaction(async transaction => {
        const disponibilidad = await obtenerDisponibilidadVeterinaria(
          fecha,
          tipo,
          {
            transaction,
            mascotaId: mascota.id_mascota
          }
        );

        if (!disponibilidad.veterinarios.length) {
          const error = new Error(
            'No hay veterinarios registrados para asignar esta cita.'
          );
          error.code = 'SIN_VETERINARIOS';
          throw error;
        }

        const slot = disponibilidad.slots.find(item => item.hora === hora);

        if (!slot) {
          const error = new Error(
            'Ese horario ya no está disponible. Actualiza la fecha y selecciona otra hora.'
          );
          error.code = 'HORARIO_NO_DISPONIBLE';
          throw error;
        }

        return await Cita.create({
          tipo,
          estado: 'Pendiente',
          id_mascota: mascota.id_mascota,
          documento_cliente: cliente.documento_id,
          documento_empleado: slot.documento_empleado,
          fecha_cita
        }, { transaction });
      });
    } catch (error) {
      if (!['SIN_VETERINARIOS', 'HORARIO_NO_DISPONIBLE'].includes(error.code)) {
        console.error('Error al reservar la cita:', error);
        req.flash(
          'No fue posible reservar la cita. Inténtalo nuevamente.',
          'error'
        );
      } else {
        req.flash(error.message, 'error');
      }

      return res.redirect('/cliente/consulta');
    }

    let mensaje = 'Cita solicitada correctamente.';

    // Confirmación para el cliente.
    try {
      await enviarCorreoCitaSolicitada({
        correo: cliente.correo,
        nombres: `${cliente.nombres} ${cliente.apellidos}`,
        radicado: citaCreada.radicado,
        mascota: mascota.nombre,
        tipo: citaCreada.tipo,
        fecha_cita: citaCreada.fecha_cita
      });

      mensaje += ' Te enviamos una confirmación a tu correo.';
    } catch (errorCorreo) {
      console.error(
        'No se pudo enviar la confirmación al cliente:',
        errorCorreo.message
      );
      mensaje += ' No se pudo enviar el correo al cliente.';
    }

    // Aviso para TurnoPet.
    try {
      await enviarNotificacionCitaAdmin({
        evento: 'solicitada',
        correoCliente: cliente.correo,
        nombres: `${cliente.nombres} ${cliente.apellidos}`,
        radicado: citaCreada.radicado,
        mascota: mascota.nombre,
        tipo: citaCreada.tipo,
        fecha_cita: citaCreada.fecha_cita
      });
    } catch (errorCorreo) {
      console.error(
        'No se pudo enviar la notificación a TurnoPet:',
        errorCorreo.message
      );
    }

    req.flash(mensaje, 'success');
    return res.redirect('/cliente/citas');
  });

 
  // CITAS CLIENTE
  app.get('/cliente/citas', loginRequired('cliente'), async (req, res) => {
    setEndpoint(req, 'citas_asignadas');
    const cliente = await obtenerClienteActual(req);
    const citas = await Cita.findAll({
      where: { documento_cliente: cliente.documento_id },
      include: [
        { model: Mascota, as: 'mascota' },
        { model: Empleado, as: 'empleado' }
      ],
      order: [['fecha_cita', 'DESC']]
    });
    // Priorizar las pendientes y conservar el orden por fecha de las demás.
    citas.sort((a, b) => Number(b.estado === 'Pendiente') - Number(a.estado === 'Pendiente'));
    res.render('cliente/citas.html', { citas, cliente });
  });

  // HISTORIALES DEL CLIENTE: limitar siempre las consultas a sus propias mascotas.
  app.get('/cliente/historiales', loginRequired('cliente'), async (req, res) => {
    setEndpoint(req, 'historiales_cliente');
    const cliente = await obtenerClienteActual(req);
    if (!cliente) {
      req.flash('No se encontró el cliente.', 'error');
      return res.redirect('/login');
    }

    const mascotas = await Mascota.findAll({
      where: { documento_id: cliente.documento_id },
      attributes: ['id_mascota', 'nombre', 'especie', 'raza'],
      raw: true
    });

    let historiales = [];
    if (mascotas.length) {
      const mascotaIds = mascotas.map(mascota => mascota.id_mascota);
      const mascotasPorId = new Map(mascotas.map(mascota => [String(mascota.id_mascota), mascota]));
      const registros = await HistorialClinico.findAll({
        where: { id_mascota: { [Op.in]: mascotaIds } },
        order: [['fecha_registro', 'DESC']]
      });

      historiales = registros.map(registro => {
        const historial = registro.get({ plain: true });
        return { ...historial, mascota: mascotasPorId.get(String(historial.id_mascota)) };
      });
    }

    res.render('cliente/historiales.html', { historiales, cliente });
  });
 
  app.get('/cliente/citas/cancelar/:id_cita', loginRequired('cliente'), async (req, res) => {
    setEndpoint(req, 'cancelar_cita');
    const cliente = await obtenerClienteActual(req);
    const cita = await Cita.findOne({
      where: {
        radicado: req.params.id_cita,
        documento_cliente: cliente.documento_id
      },
      include: [{ model: Mascota, as: 'mascota' }]
    });
 
    if (!cita) return res.status(404).render('404.html', { errorMessage: 'Cita no encontrada.' });
 
    if (cita.estado === 'Atendida') {
      req.flash('No puedes cancelar una cita que ya fue atendida.', 'error');
      return res.redirect('/cliente/citas');
    }
    if (cita.estado === 'Cancelada') {
      req.flash('Esta cita ya está cancelada.', 'error');
      return res.redirect('/cliente/citas');
    }
 
    await cita.update({ estado: 'Cancelada' });

    const mascotaCita =
      cita.mascota || await Mascota.findByPk(cita.id_mascota);

    try {
      await enviarNotificacionCitaAdmin({
        evento: 'cancelada',
        correoCliente: cliente.correo,
        nombres: `${cliente.nombres} ${cliente.apellidos}`,
        radicado: cita.radicado,
        mascota: mascotaCita?.nombre,
        tipo: cita.tipo,
        fecha_cita: cita.fecha_cita
      });
    } catch (errorCorreo) {
      console.error(
        'No se pudo enviar la notificación de cancelación a TurnoPet:',
        errorCorreo.message
      );
    }


    let mensajeCancelacion = 'Cita cancelada correctamente.';

    try {
      await enviarCorreoCitaCancelada({
        correo: cliente.correo,
        nombres: `${cliente.nombres} ${cliente.apellidos}`,
        radicado: cita.radicado,
        mascota: cita.mascota?.nombre,
        tipo: cita.tipo,
        fecha_cita: cita.fecha_cita
      });

      mensajeCancelacion += ' Te enviamos la confirmación a tu correo.';
    } catch (errorCorreo) {
      console.error('No se pudo enviar la confirmación de cancelación:', errorCorreo.message);
      mensajeCancelacion += ' No se pudo enviar el correo de confirmación.';
    }

    req.flash(mensajeCancelacion, 'success');
    return res.redirect('/cliente/citas');

  });
 
  // DASHBOARD DOCTOR
  app.get('/doctor', loginRequired('doctor'), async (req, res) => {
    setEndpoint(req, 'dashboard_doctor');
    const empleado = await obtenerEmpleadoActual(req);
    if (!empleado) {
      req.session.destroy(() => res.redirect('/login'));
      return;
    }
 
    const { inicio, fin } = rangoDiaBogota();
    const tiposVeterinaria = { [Op.in]: ['Consulta General', 'Vacunacion'] };
    const fechaCitaHoy = { [Op.gte]: inicio, [Op.lt]: fin };
    const fechaHistorialHoy = { [Op.gte]: inicio, [Op.lt]: fin };

    // Los indicadores representan el total de la veterinaria para hoy, no el histórico.
    const pendientes = await Cita.count({
      where: { tipo: tiposVeterinaria, estado: 'Pendiente', fecha_cita: fechaCitaHoy }
    });
    const atendidas = await Cita.count({
      where: { tipo: tiposVeterinaria, estado: 'Atendida', fecha_cita: fechaCitaHoy }
    });
    const total_historiales = await HistorialClinico.count({
      where: { fecha_registro: fechaHistorialHoy }
    });

    // La última gestión se atribuye al veterinario que registró la atención.
    const ultimo_historial = await HistorialClinico.findOne({
      where: { veterinario: `${empleado.nombres} ${empleado.apellidos}`.trim() },
      order: [['fecha_registro', 'DESC'], ['id_historial', 'DESC']]
    });
 
    let mascota_ultima_atencion = null;
    if (ultimo_historial) {
      mascota_ultima_atencion = await Mascota.findByPk(ultimo_historial.id_mascota);
    }

    const citas_pendientes_hoy = await Cita.findAll({
      where: { tipo: tiposVeterinaria, estado: 'Pendiente', fecha_cita: fechaCitaHoy },
      include: [
        { model: Mascota, as: 'mascota', attributes: ['id_mascota', 'nombre'] },
        { model: Cliente, as: 'cliente', attributes: ['documento_id', 'nombres', 'apellidos'] }
      ],
      order: [['fecha_cita', 'ASC'], ['radicado', 'ASC']],
      limit: 5
    });
 
    res.render('doctor/dashboard.html', {
      empleado, pendientes, atendidas, total_historiales,
      ultimo_historial, mascota_ultima_atencion, citas_pendientes_hoy
    });
  });
 
  // ASIGNAR / PANEL DE CONTROL
  app.get('/doctor/asignar', loginRequired('doctor'), async (req, res) => {
    setEndpoint(req, 'asignar_turnos');
    let busqueda = String(req.query.radicado || '').trim().replace(/^#/, '');
 
    const where = {
      tipo: { [Op.in]: ['Consulta General', 'Vacunacion'] }
    };
 
    if (busqueda) {
      if (/^\d+$/.test(busqueda)) {
        where.radicado = Number(busqueda);
      } else {
        req.flash('El radicado debe ser un número.', 'error');
        busqueda = '';
      }
    }
 
    const citas = await Cita.findAll({
      where,
      include: [
        { model: Mascota, as: 'mascota' },
        { model: Cliente, as: 'cliente' }
      ],
      order: [['radicado', 'DESC']]
    });
 
    const datos_citas = citas.map(cita => ({
      radicado: cita.radicado,
      mascota: cita.mascota?.nombre || '',
      dueno: cita.cliente ? `${cita.cliente.nombres} ${cita.cliente.apellidos}` : cita.documento_cliente,
      telefono: cita.cliente?.numero_cel || '',
      tipo: cita.tipo,
      fecha_cita: cita.fecha_cita,
      estado: cita.estado
    }));
 
    res.render('doctor/asignar.html', { datos_citas, empleado: await obtenerEmpleadoActual(req), busqueda });
  });
 
  // CANCELAR CITA EMPLEADO
  app.get('/doctor/cita/cancelar/:id_cita', loginRequired('doctor'), async (req, res) => {
    setEndpoint(req, 'cancelar_cita_empleado');
    const empleado = await obtenerEmpleadoActual(req);
    const cita = await Cita.findByPk(req.params.id_cita);
 
    if (!cita) return res.status(404).render('404.html', { errorMessage: 'Cita no encontrada.' });
 
    if (cita.documento_empleado !== empleado.documento_id) {
      req.flash('No tienes permiso para modificar esta cita.', 'error');
      return res.redirect('/doctor');
    }
 
    if (cita.estado === 'Atendida') {
      req.flash('No puedes cancelar una cita que ya fue atendida.', 'error');
      return res.redirect('/doctor');
    }
 
    await cita.update({ estado: 'Cancelada' });
    req.flash('Cita cancelada correctamente.', 'success');
    res.redirect('/doctor');
  });
 
  // ATENDER CITA
  app.get('/doctor/atender/:id_cita', loginRequired('doctor'), async (req, res) => {
    setEndpoint(req, 'atender_cita');

    const cita = await Cita.findByPk(req.params.id_cita, {
      include: [
        {
          model: Mascota,
          as: 'mascota'
        }
      ]
    });

    if (!cita) {
      return res.status(404).render('404.html', {
        errorMessage: 'Cita no encontrada.'
      });
    }

    if (cita.estado !== 'Pendiente') {
      req.flash('Esta cita ya no está pendiente.', 'error');
      return res.redirect('/doctor/asignar');
    }

    if (!cita.mascota) {
      req.flash('No se encontró la mascota asociada a esta cita.', 'error');
      return res.redirect('/doctor/asignar');
    }

    const cliente = await Cliente.findByPk(cita.documento_cliente);

    res.render('doctor/atender_cita.html', {
      cita,
      cliente
    });
  });

 
  app.post('/doctor/atender/:id_cita', loginRequired('doctor'), async (req, res) => {
    setEndpoint(req, 'atender_cita');

    const cita = await Cita.findByPk(req.params.id_cita);

    if (!cita) {
      return res.status(404).render('404.html', {
        errorMessage: 'Cita no encontrada.'
      });
    }

    if (cita.estado !== 'Pendiente') {
      req.flash('Esta cita ya no está pendiente.', 'error');
      return res.redirect('/doctor/asignar');
    }

    const empleado = await obtenerEmpleadoActual(req);
    const cliente = await Cliente.findByPk(cita.documento_cliente);
    const mascota = await Mascota.findByPk(cita.id_mascota);

    if (!empleado || !cliente || !mascota) {
      req.flash(
        'No se encontró toda la información necesaria para registrar la atención.',
        'error'
      );
      return res.redirect('/doctor/asignar');
    }

    const diagnostico = String(req.body.diagnostico || '').trim();
    const tratamiento = String(req.body.tratamiento || '').trim();
    const observaciones = String(req.body.observaciones || '').trim();

    if (!diagnostico || !tratamiento) {
      req.flash('El diagnóstico y el tratamiento son obligatorios.', 'error');
      return res.redirect(`/doctor/atender/${req.params.id_cita}`);
    }

    const transaction = await sequelize.transaction();
    let historialCreado;

    try {
      historialCreado = await HistorialClinico.create({
        radicado: cita.radicado,
        id_mascota: cita.id_mascota,
        veterinario: `${empleado.nombres} ${empleado.apellidos}`,
        diagnostico,
        tratamiento,
        observaciones
      }, { transaction });

      await cita.update(
        { estado: 'Atendida' },
        { transaction }
      );

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      console.error('Error al registrar la atención:', error);
      req.flash('No fue posible registrar la atención.', 'error');
      return res.redirect(`/doctor/atender/${req.params.id_cita}`);
    }

    let mensaje = 'Cita atendida e historial clínico registrado.';

    try {
      await enviarCorreoHistorialClinico({
        correo: cliente.correo,
        nombres: `${cliente.nombres} ${cliente.apellidos}`,
        mascota: mascota.nombre,
        radicado: cita.radicado,
        veterinario: historialCreado.veterinario,
        fecha_cita: cita.fecha_cita,
        diagnostico: historialCreado.diagnostico,
        tratamiento: historialCreado.tratamiento,
        observaciones: historialCreado.observaciones
      });

      mensaje += ' Se envió el historial al correo del cliente.';
    } catch (errorCorreo) {
      console.error(
        'No se pudo enviar el historial clínico por correo:',
        errorCorreo.message
      );

      mensaje += ' No se pudo enviar el correo; el historial quedó guardado en TurnoPet.';
    }

    req.flash(mensaje, 'success');
    return res.redirect('/doctor/asignar');
  });

 
  // HISTORIALES
  app.get('/doctor/historiales', loginRequired('doctor'), async (req, res) => {
    setEndpoint(req, 'historiales_clinicos');
    const radicado = String(req.query.radicado || '').trim();
    let historiales = [];
    let mascotas = [];
    let mascota_seleccionada = null;
    let documento_id = '';
 
    if (radicado && /^\d+$/.test(radicado)) {
      historiales = await HistorialClinico.findAll({
        where: { radicado: Number(radicado) },
        order: [['fecha_registro', 'DESC']]
      });
    }
 
    res.render('doctor/historiales.html', {
      mascotas, mascota_seleccionada, historiales, documento_id, radicado
    });
  });
 
  app.post('/doctor/historiales', loginRequired('doctor'), async (req, res) => {
    setEndpoint(req, 'historiales_clinicos');
    const documento_id = String(req.body.documento_id || '').trim();
    const mascota_id = req.body.mascota_id ? Number(req.body.mascota_id) : null;
 
    let mascotas = [];
    let mascota_seleccionada = null;
    let historiales = [];
 
    if (documento_id) {
      mascotas = await Mascota.findAll({
        where: { documento_id },
        order: [['nombre', 'ASC']]
      });
    }
 
    if (mascota_id) {
      mascota_seleccionada = await Mascota.findByPk(mascota_id);
      historiales = await HistorialClinico.findAll({
        where: { id_mascota: mascota_id },
        order: [['fecha_registro', 'DESC']]
      });
    }
 
    res.render('doctor/historiales.html', {
      mascotas, mascota_seleccionada, historiales, documento_id, radicado: ''
    });
  });
 
  // DASHBOARD PELUQUERIA
  app.get('/peluqueria', loginRequired('peluqueria'), async (req, res) => {
 
      setEndpoint(req, 'dashboard_peluqueria');
 
      const empleado = await obtenerEmpleadoActual(req);
 
      const pendientes = await Cita.count({
          where: {
              documento_empleado: empleado.documento_id,
              tipo: 'Baño y Peluqueria',
              estado: 'Pendiente'
          }
      });
 
      const atendidas = await Cita.count({
          where: {
              documento_empleado: empleado.documento_id,
              tipo: 'Baño y Peluqueria',
              estado: 'Atendida'
          }
      });
 
      const citas = await Cita.findAll({
          where: {
              documento_empleado: empleado.documento_id,
              tipo: 'Baño y Peluqueria'
          },
          include: [
              { model: Mascota, as: 'mascota' }
          ],
          order: [['fecha_cita', 'ASC']]
      });
 
      const proxima_cita = citas.length ? citas[0] : null;
 
      res.render('peluqueria/dashboard.html', {
          empleado,
          pendientes,
          atendidas,
          citas,
          proxima_cita
      });
  });
 
  // PANEL DE CONTROL PELUQUERIA
  app.get('/peluqueria/control',
      loginRequired('peluqueria'),
      async (req, res) => {
 
      setEndpoint(req, 'control_peluqueria');
 
      let busqueda = String(
          req.query.radicado || ''
      ).trim().replace(/^#/, '');
 
      const empleado = await obtenerEmpleadoActual(req);
 
      const where = {
          tipo: 'Baño y Peluqueria',
          documento_empleado: empleado.documento_id
      };
 
      if (busqueda) {
 
          if (/^\d+$/.test(busqueda)) {
              where.radicado = Number(busqueda);
          } else {
              req.flash(
                  'El radicado debe ser un número.',
                  'error'
              );
 
              busqueda = '';
          }
      }
 
      const citas = await Cita.findAll({
          where,
          include: [
              { model: Mascota, as: 'mascota' },
              { model: Cliente, as: 'cliente' }
          ],
          order: [['radicado', 'DESC']]
      });
 
      const datos_citas = citas.map(cita => ({
          radicado: cita.radicado,
          mascota: cita.mascota?.nombre || '',
          dueno: cita.cliente
              ? `${cita.cliente.nombres} ${cita.cliente.apellidos}`
              : '',
          telefono: cita.cliente?.numero_cel || '',
          tipo: cita.tipo,
          fecha_cita: cita.fecha_cita,
          estado: cita.estado
      }));
 
      res.render(
          'peluqueria/control.html',
          {
              datos_citas,
              empleado,
              busqueda
          }
      );
  });

    // PANEL DE CONTROL RECEPCIONISTA

    app.get('/recepcionista/control',
      loginRequired('recepcionista'),
      async (req, res) => {

      setEndpoint(req, 'control_recepcionista');

      let busqueda = String(
          req.query.radicado || ''
      ).trim().replace(/^#/, '');

      const where = {};

      if (busqueda) {

          if (/^\d+$/.test(busqueda)) {
              where.radicado = Number(busqueda);
          } else {
              where.radicado = -1;
          }

      }

      const citas = await Cita.findAll({

          where,

          include: [
              {
                  model: Mascota,
                  as: 'mascota'
              },
              {
                  model: Cliente,
                  as: 'cliente'
              }
          ],

          order: [
              ['radicado', 'DESC']
          ]

      });

      const datos_citas = citas.map(cita => ({

          radicado: cita.radicado,
          mascota: cita.mascota?.nombre || '',
          dueno: cita.cliente
              ? `${cita.cliente.nombres} ${cita.cliente.apellidos}`
              : '',
          telefono: cita.cliente?.numero_cel || '',
          tipo: cita.tipo,
          fecha_cita: cita.fecha_cita,
          estado: cita.estado

      }));

      res.render(
          'recepcionista/control.html',
          {
              datos_citas,
              busqueda
          }
      );

  });

};