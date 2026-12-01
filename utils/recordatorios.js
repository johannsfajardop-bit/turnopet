const cron = require('node-cron');
const { Op } = require('sequelize');
const { Cita, Cliente, Mascota } = require('../models');
const { enviarCorreoRecordatorioCita } = require('./email');

let procesoEnEjecucion = false;

async function revisarCitasParaRecordatorio() {
  if (procesoEnEjecucion) return;
  procesoEnEjecucion = true;

  try {
    const ahora = Date.now();
    const minutosAntes = Number(
      process.env.RECORDATORIO_ANTELACION_MINUTOS || 360
    );
    const toleranciaMinutos = Number(
      process.env.RECORDATORIO_TOLERANCIA_MINUTOS || 5
    );

    const objetivoMs = ahora + minutosAntes * 60 * 1000;

    // El margen permite recuperar una ejecución retrasada hasta cinco minutos.
    // En condiciones normales, el proceso revisa cada minuto.
    const inicioVentana = new Date(
      objetivoMs - toleranciaMinutos * 60 * 1000
    );
    const finVentana = new Date(objetivoMs);

    const citas = await Cita.findAll({
      where: {
        estado: 'Pendiente',
        recordatorio_enviado: false,
        fecha_cita: {
          [Op.gte]: inicioVentana,
          [Op.lte]: finVentana
        }
      },
      include: [
        { model: Cliente, as: 'cliente' },
        { model: Mascota, as: 'mascota' }
      ]
    });

    for (const cita of citas) {
      const fechaCitaMs = new Date(cita.fecha_cita).getTime();
      const fechaRegistroMs = new Date(cita.fecha_registro).getTime();
      const momentoRecordatorioMs =
        fechaCitaMs - minutosAntes * 60 * 1000;

      // No enviar si no se conoce la fecha de registro o si la cita
      // fue solicitada después del momento en que correspondía el aviso.
      if (
        !Number.isFinite(fechaRegistroMs) ||
        fechaRegistroMs > momentoRecordatorioMs
      ) {
        continue;
      }

      if (!cita.cliente || !cita.mascota || !cita.cliente.correo) {
        console.error(
          `No se envió el recordatorio de la cita ${cita.radicado}: falta cliente, mascota o correo.`
        );
        continue;
      }

      // Volver a comprobar el estado por si fue cancelada mientras se
      // procesaba la lista de citas.
      const citaActual = await Cita.findOne({
        where: {
          radicado: cita.radicado,
          estado: 'Pendiente',
          recordatorio_enviado: false
        }
      });

      if (!citaActual) continue;

      try {
        await enviarCorreoRecordatorioCita({
          correo: cita.cliente.correo,
          nombres: `${cita.cliente.nombres} ${cita.cliente.apellidos}`,
          mascota: cita.mascota.nombre,
          radicado: cita.radicado,
          tipo: cita.tipo,
          fecha_cita: cita.fecha_cita
        });

        await citaActual.update({ recordatorio_enviado: true });

        console.log(
          `Recordatorio enviado para la cita ${cita.radicado}.`
        );
      } catch (errorCorreo) {
        console.error(
          `No se pudo enviar el recordatorio de la cita ${cita.radicado}:`,
          errorCorreo.message
        );
      }
    }
  } catch (error) {
    console.error('Error al revisar los recordatorios de citas:', error);
  } finally {
    procesoEnEjecucion = false;
  }
}

function iniciarRecordatoriosCitas() {
  cron.schedule(
    '* * * * *',
    revisarCitasParaRecordatorio,
    { timezone: 'America/Bogota' }
  );

  // Revisar también al iniciar el servidor.
  revisarCitasParaRecordatorio();

  console.log('✓ Recordatorios de citas programados cada minuto.');
}

module.exports = { iniciarRecordatoriosCitas };
