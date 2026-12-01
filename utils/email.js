const nodemailer = require('nodemailer');
const path = require('node:path');

function escaparHtml(valor = '') {
  return String(valor).replace(/[&<>"']/g, caracter => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[caracter]);
}

function crearTransportador() {
  const { SMTP_USER, SMTP_PASS } = process.env;

  if (!SMTP_USER || !SMTP_PASS) {
    throw new Error('Faltan las variables SMTP_USER o SMTP_PASS.');
  }

  const port = Number(process.env.SMTP_PORT || 587);

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.office365.com',
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    },
    tls: {
      minVersion: 'TLSv1.2'
    }
  });
}



async function enviarCorreoRegistro({ correo, nombres, apellidos }) {
  if (!correo) {
    throw new Error('El destinatario no tiene un correo registrado.');
  }

  const appUrl = process.env.APP_URL || 'http://127.0.0.1:3000';
  const loginUrl = new URL('/login', appUrl ).toString();
  const nombre = [nombres, apellidos].filter(Boolean).join(' ').trim() || 'usuario';
  const nombreHtml = escaparHtml(nombre);

  const transporter = crearTransportador();

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `"TurnoPet" <${process.env.SMTP_USER}>`,
    to: correo,
    subject: '¡Bienvenido a TurnoPet! Tu registro fue exitoso',

    text: [
      `Hola ${nombre}:`,
      '',
      'Tu registro en TurnoPet se realizó correctamente.',
      'Inicia sesión para registrar a tus mascotas y solicitar citas veterinarias.',
      'Podrás elegir entre los horarios disponibles el día y la hora que mejor se adapten a tu disponibilidad.',
      '',
      `Inicia sesión aquí: ${loginUrl}`,
      '',
      'Gracias por confiar en TurnoPet.',
      'Equipo TurnoPet'
    ].join('\n'),

    html: `
      <!doctype html>
      <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Bienvenido a TurnoPet</title>
        </head>

        <body style="margin:0;padding:0;background-color:#e8f5e9;font-family:Arial,Helvetica,sans-serif;color:#263238;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
            style="background-color:#e8f5e9;padding:28px 12px;">
            <tr>
              <td align="center">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0"
                  style="width:100%;max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;">

                  <tr>
                    <td align="center" style="padding:30px 24px 16px;">
                      <img
                        src="cid:turnopet-logo"
                        alt="TurnoPet - Gestión veterinaria"
                        width="190"
                        style="display:block;width:190px;max-width:100%;height:auto;border:0;">
                    </td>
                  </tr>

                  <tr>
                    <td style="padding:8px 32px 32px;">
                      <h1 style="margin:0 0 18px;text-align:center;color:#0f766e;font-size:25px;">
                        ¡Bienvenido a TurnoPet!
                      </h1>

                      <p style="font-size:16px;line-height:1.6;">
                        Hola ${nombreHtml},
                      </p>

                      <p style="font-size:16px;line-height:1.6;">
                        <strong>Tu registro se realizó correctamente.</strong>
                      </p>

                      <p style="font-size:16px;line-height:1.6;">
                        Inicia sesión para registrar a tus mascotas y solicitar citas veterinarias.
                        Podrás elegir entre los horarios disponibles el día y la hora que mejor se
                        adapten a tu disponibilidad.
                      </p>

                      <table role="presentation" cellpadding="0" cellspacing="0" align="center"
                        style="margin:26px auto;">
                        <tr>
                          <td align="center" bgcolor="#0f766e" style="border-radius:9px;">
                            <a href="${loginUrl}"
                              style="display:inline-block;padding:14px 26px;color:#ffffff;
                                font-size:16px;font-weight:bold;text-decoration:none;">
                              Iniciar sesión
                            </a>
                          </td>
                        </tr>
                      </table>

                      <p style="font-size:15px;line-height:1.6;">
                        Gracias por confiar en TurnoPet para el cuidado de tus mascotas.
                      </p>

                      <p style="margin-bottom:0;font-size:15px;line-height:1.6;">
                        Atentamente,  

                        <strong>Equipo TurnoPet</strong>
                      </p>
                    </td>
                  </tr>

                  <tr>
                    <td align="center"
                      style="padding:16px 24px;background-color:#f4faf5;color:#64748b;font-size:12px;">
                      Si no realizaste este registro, puedes ignorar este mensaje.
                    </td>
                  </tr>

                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,

    attachments: [
      {
        filename: 'logo_turnopet.png',
        path: path.join(__dirname, '../public/img/logo_turnopet.png'),
        cid: 'turnopet-logo',
        contentDisposition: 'inline'
      }
    ]
  });
}

function formatoFechaCita(fecha) {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(new Date(fecha));
}

async function enviarCorreoEstadoCita({
  correo,
  nombres,
  radicado,
  mascota,
  tipo,
  fecha_cita,
  cancelada
}) {
  if (!correo) {
    throw new Error('El cliente no tiene un correo registrado.');
  }

  const nombre = escaparHtml(nombres || 'cliente');
  const nombreMascota = escaparHtml(mascota || 'tu mascota');
  const tipoCita = escaparHtml(tipo || 'Cita veterinaria');
  const fechaLegible = escaparHtml(formatoFechaCita(fecha_cita));
  const numeroRadicado = escaparHtml(radicado ?? '');

  const titulo = cancelada
    ? 'Tu cita fue cancelada'
    : 'Tu solicitud de cita fue registrada';

  const detalle = cancelada
    ? 'La cita indicada quedó cancelada en TurnoPet.'
    : 'La cita indicada quedó registrada en TurnoPet con estado pendiente.';

  const appUrl = process.env.APP_URL || 'http://127.0.0.1:3000';
  const loginUrl = new URL('/login', appUrl ).toString();
  const transporter = crearTransportador();

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `"TurnoPet" <${process.env.SMTP_USER}>`,
    to: correo,
    subject: cancelada
      ? 'Confirmación de cancelación de cita - TurnoPet'
      : 'Solicitud de cita registrada - TurnoPet',

    text: [
      `Hola ${nombres || 'cliente'}:`,
      '',
      detalle,
      `Mascota: ${mascota || 'No especificada'}`,
      `Servicio: ${tipo || 'Cita veterinaria'}`,
      `Fecha y hora: ${formatoFechaCita(fecha_cita)}`,
      `Radicado: ${radicado ?? ''}`,
      '',
      `Inicia sesión en TurnoPet: ${loginUrl}`,
      '',
      'Equipo TurnoPet'
    ].join('\n'),

    html: `
      <!doctype html>
      <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${titulo}</title>
        </head>
        <body style="margin:0;padding:0;background-color:#e8f5e9;font-family:Arial,Helvetica,sans-serif;color:#263238;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
            style="background-color:#e8f5e9;padding:28px 12px;">
            <tr>
              <td align="center">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0"
                  style="width:100%;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;">
                  <tr>
                    <td align="center" style="padding:30px 24px 16px;">
                      <img src="cid:turnopet-logo"
                        alt="TurnoPet - Gestión veterinaria"
                        width="190"
                        style="display:block;width:190px;max-width:100%;height:auto;border:0;">
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:8px 32px 32px;">
                      <h1 style="margin:0 0 18px;text-align:center;color:#0f766e;font-size:24px;">
                        ${titulo}
                      </h1>

                      <p style="font-size:16px;line-height:1.6;">Hola ${nombre},</p>
                      <p style="font-size:16px;line-height:1.6;">${detalle}</p>

                      <div style="margin:22px 0;padding:18px;background:#f4faf5;border-radius:10px;font-size:15px;line-height:1.8;">
                        <strong>Mascota:</strong> ${nombreMascota}  

                        <strong>Servicio:</strong> ${tipoCita}  

                        <strong>Fecha y hora:</strong> ${fechaLegible}  

                        <strong>Radicado:</strong> ${numeroRadicado}
                      </div>

                      <p style="font-size:15px;line-height:1.6;">
                        Puedes consultar los detalles de tus citas desde tu cuenta de TurnoPet.
                      </p>

                      <table role="presentation" cellpadding="0" cellspacing="0" align="center"
                        style="margin:24px auto;">
                        <tr>
                          <td align="center" bgcolor="#0f766e" style="border-radius:9px;">
                            <a href="${loginUrl}"
                              style="display:inline-block;padding:14px 26px;color:#ffffff;font-size:16px;font-weight:bold;text-decoration:none;">
                              Iniciar sesión
                            </a>
                          </td>
                        </tr>
                      </table>

                      <p style="margin-bottom:0;font-size:15px;line-height:1.6;">
                        Atentamente,  
<strong>Equipo TurnoPet</strong>
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td align="center"
                      style="padding:16px 24px;background:#f4faf5;color:#64748b;font-size:12px;">
                      Si no reconoces esta actividad, comunícate con la clínica.
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,

    attachments: [
      {
        filename: 'logo_turnopet.png',
        path: path.join(__dirname, '../public/img/logo_turnopet.png'),
        cid: 'turnopet-logo',
        contentDisposition: 'inline'
      }
    ]
  });
}

function enviarCorreoCitaSolicitada(datos) {
  return enviarCorreoEstadoCita({ ...datos, cancelada: false });
}

function enviarCorreoCitaCancelada(datos) {
  return enviarCorreoEstadoCita({ ...datos, cancelada: true });
}

async function enviarNotificacionCitaAdmin({
  evento,
  correoCliente,
  nombres,
  radicado,
  mascota,
  tipo,
  fecha_cita
}) {
  const destinatario =
    process.env.SMTP_ADMIN_EMAIL || 'turnopet@agustinos.co';

  const fueCancelada = evento === 'cancelada';
  const fechaLegible = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(new Date(fecha_cita));

  const titulo = fueCancelada
    ? 'Un cliente canceló una cita'
    : 'Un cliente solicitó una cita';

  const detalle = [
    `Evento: ${titulo}`,
    `Cliente: ${nombres || 'No especificado'}`,
    `Correo del cliente: ${correoCliente || 'No registrado'}`,
    `Mascota: ${mascota || 'No especificada'}`,
    `Servicio: ${tipo || 'No especificado'}`,
    `Fecha y hora: ${fechaLegible}`,
    `Radicado: ${radicado ?? ''}`
  ].join('\n');

  const transporter = crearTransportador();

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `"TurnoPet" <${process.env.SMTP_USER}>`,
    to: destinatario,
    replyTo: correoCliente || undefined,
    subject: `${titulo} - TurnoPet`,
    text: detalle,
    html: `
      <!doctype html>
      <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin:0;padding:24px;background:#e8f5e9;font-family:Arial,Helvetica,sans-serif;color:#263238;">
          <div style="max-width:600px;margin:0 auto;padding:28px;background:#ffffff;border-radius:14px;">
            <h2 style="margin-top:0;color:#0f766e;">${escaparHtml(titulo)}</h2>
            <p>Se registró el siguiente movimiento en TurnoPet:</p>
            <div style="padding:16px;background:#f4faf5;border-radius:10px;line-height:1.8;">
              <strong>Cliente:</strong> ${escaparHtml(nombres || 'No especificado')}  

              <strong>Correo:</strong> ${escaparHtml(correoCliente || 'No registrado')}  

              <strong>Mascota:</strong> ${escaparHtml(mascota || 'No especificada')}  

              <strong>Servicio:</strong> ${escaparHtml(tipo || 'No especificado')}  

              <strong>Fecha y hora:</strong> ${escaparHtml(fechaLegible)}  

              <strong>Radicado:</strong> ${escaparHtml(radicado ?? '')}
            </div>
            <p style="margin-bottom:0;color:#64748b;font-size:13px;">
              Notificación automática de TurnoPet.
            </p>
          </div>
        </body>
      </html>
    `
  });
}

async function enviarCorreoHistorialClinico({
  correo,
  nombres,
  mascota,
  radicado,
  veterinario,
  fecha_cita,
  diagnostico,
  tratamiento,
  observaciones
}) {
  if (!correo) {
    throw new Error('El cliente no tiene un correo registrado.');
  }

  const fechaLegible = fecha_cita
    ? new Intl.DateTimeFormat('es-CO', {
        timeZone: 'America/Bogota',
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }).format(new Date(fecha_cita))
    : 'No especificada';

  const nombreSeguro = escaparHtml(nombres || 'cliente');
  const mascotaSegura = escaparHtml(mascota || 'tu mascota');
  const veterinarioSeguro = escaparHtml(veterinario || 'No especificado');
  const fechaSegura = escaparHtml(fechaLegible);
  const radicadoSeguro = escaparHtml(radicado ?? '');

  const diagnosticoSeguro = escaparHtml(diagnostico || 'Sin diagnóstico registrado')
    .replace(/\r?\n/g, '');

  const tratamientoSeguro = escaparHtml(tratamiento || 'Sin tratamiento registrado')
    .replace(/\r?\n/g, '');

  const observacionesSeguro = escaparHtml(observaciones || 'Sin observaciones')
    .replace(/\r?\n/g, '');

  const appUrl = process.env.APP_URL || 'http://127.0.0.1:3000';
  const historialUrl = new URL('/cliente/historiales', appUrl ).toString();
  const transporter = crearTransportador();

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `"TurnoPet" <${process.env.SMTP_USER}>`,
    to: correo,
    subject: `Historial clínico de ${mascota || 'tu mascota'} - TurnoPet`,

    text: [
      `Hola ${nombres || 'cliente'}:`,
      '',
      `El veterinario registró el historial clínico de ${mascota || 'tu mascota'}.`,
      `Fecha de atención: ${fechaLegible}`,
      `Radicado: ${radicado ?? ''}`,
      `Veterinario: ${veterinario || 'No especificado'}`,
      '',
      `Diagnóstico: ${diagnostico || 'Sin diagnóstico registrado'}`,
      `Tratamiento: ${tratamiento || 'Sin tratamiento registrado'}`,
      `Observaciones: ${observaciones || 'Sin observaciones'}`,
      '',
      `Consulta tus historiales iniciando sesión en: ${historialUrl}`,
      '',
      'Equipo TurnoPet'
    ].join('\n'),

    html: `
      <!doctype html>
      <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Historial clínico - TurnoPet</title>
        </head>

        <body style="margin:0;padding:24px;background-color:#e8f5e9;font-family:Arial,Helvetica,sans-serif;color:#263238;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
            style="background-color:#e8f5e9;padding:12px;">
            <tr>
              <td align="center">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0"
                  style="width:100%;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;">

                  <tr>
                    <td align="center" style="padding:28px 24px 16px;">
                      <img
                        src="cid:turnopet-logo"
                        alt="TurnoPet - Gestión veterinaria"
                        width="190"
                        style="display:block;width:190px;max-width:100%;height:auto;border:0;">
                    </td>
                  </tr>

                  <tr>
                    <td style="padding:8px 32px 32px;">
                      <h1 style="margin:0 0 18px;text-align:center;color:#0f766e;font-size:24px;">
                        Historial clínico registrado
                      </h1>

                      <p style="font-size:16px;line-height:1.6;">
                        Hola ${nombreSeguro},
                      </p>

                      <p style="font-size:16px;line-height:1.6;">
                        El veterinario finalizó la atención y registró el historial clínico
                        de <strong>${mascotaSegura}</strong>.
                      </p>

                      <div style="margin:22px 0;padding:18px;background:#f4faf5;border-radius:10px;line-height:1.8;">
                        <strong>Fecha de atención:</strong> ${fechaSegura}  

                        <strong>Radicado:</strong> ${radicadoSeguro}  

                        <strong>Veterinario:</strong> ${veterinarioSeguro}
                      </div>

                      <h2 style="color:#0f766e;font-size:18px;">Diagnóstico</h2>
                      <p style="font-size:15px;line-height:1.7;">${diagnosticoSeguro}</p>

                      <h2 style="color:#0f766e;font-size:18px;">Tratamiento</h2>
                      <p style="font-size:15px;line-height:1.7;">${tratamientoSeguro}</p>

                      <h2 style="color:#0f766e;font-size:18px;">Observaciones</h2>
                      <p style="font-size:15px;line-height:1.7;">${observacionesSeguro}</p>

                      <table role="presentation" cellpadding="0" cellspacing="0" align="center"
                        style="margin:26px auto;">
                        <tr>
                          <td align="center" bgcolor="#0f766e" style="border-radius:9px;">
                            <a href="${historialUrl}"
                              style="display:inline-block;padding:14px 24px;color:#ffffff;font-size:16px;font-weight:bold;text-decoration:none;">
                              Ver mis historiales
                            </a>
                          </td>
                        </tr>
                      </table>

                      <p style="margin-bottom:0;font-size:15px;line-height:1.6;">
                        Atentamente,  
<strong>Equipo TurnoPet</strong>
                      </p>
                    </td>
                  </tr>

                  <tr>
                    <td align="center"
                      style="padding:16px 24px;background:#f4faf5;color:#64748b;font-size:12px;">
                      Este mensaje contiene información de la atención veterinaria de tu mascota.
                    </td>
                  </tr>

                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,

    attachments: [
      {
        filename: 'logo_turnopet.png',
        path: path.join(__dirname, '../public/img/logo_turnopet.png'),
        cid: 'turnopet-logo',
        contentDisposition: 'inline'
      }
    ]
  });
}

async function enviarCorreoRecordatorioCita({
  correo,
  nombres,
  mascota,
  radicado,
  tipo,
  fecha_cita
}) {
  if (!correo) {
    throw new Error('El cliente no tiene un correo registrado.');
  }

  const fechaLegible = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(new Date(fecha_cita));

  const nombreSeguro = escaparHtml(nombres || 'cliente');
  const mascotaSegura = escaparHtml(mascota || 'tu mascota');
  const tipoSeguro = escaparHtml(tipo || 'Cita veterinaria');
  const fechaSegura = escaparHtml(fechaLegible);
  const radicadoSeguro = escaparHtml(radicado ?? '');

  const appUrl = process.env.APP_URL || 'http://127.0.0.1:3000';
  const citasUrl = new URL('/cliente/citas', appUrl ).toString();

  const transporter = crearTransportador();

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `"TurnoPet" <${process.env.SMTP_USER}>`,
    to: correo,
    subject: 'Recordatorio: tienes una cita pendiente en TurnoPet',

    text: [
      `Hola ${nombres || 'cliente'}:`,
      '',
      `Te recordamos que tienes una cita pendiente para ${mascota || 'tu mascota'}.`,
      `Servicio: ${tipo || 'Cita veterinaria'}`,
      `Fecha y hora: ${fechaLegible}`,
      `Radicado: ${radicado ?? ''}`,
      '',
      'Si no puedes asistir, inicia sesión en TurnoPet y cancela la cita desde Mis citas.',
      `Ingresa aquí: ${citasUrl}`,
      '',
      'Equipo TurnoPet'
    ].join('\n'),

    html: `
      <!doctype html>
      <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Recordatorio de cita - TurnoPet</title>
        </head>
        <body style="margin:0;padding:24px;background:#e8f5e9;font-family:Arial,Helvetica,sans-serif;color:#263238;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
            style="background:#e8f5e9;padding:12px;">
            <tr>
              <td align="center">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0"
                  style="width:100%;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;">
                  <tr>
                    <td align="center" style="padding:28px 24px 16px;">
                      <img src="cid:turnopet-logo"
                        alt="TurnoPet - Gestión veterinaria"
                        width="190"
                        style="display:block;width:190px;max-width:100%;height:auto;border:0;">
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:8px 32px 32px;">
                      <h1 style="margin:0 0 18px;text-align:center;color:#0f766e;font-size:24px;">
                        Recordatorio de cita
                      </h1>

                      <p style="font-size:16px;line-height:1.6;">
                        Hola ${nombreSeguro},
                      </p>

                      <p style="font-size:16px;line-height:1.6;">
                        Te recordamos que tienes una cita pendiente para
                        <strong>${mascotaSegura}</strong>.
                      </p>

                      <div style="margin:22px 0;padding:18px;background:#f4faf5;border-radius:10px;line-height:1.8;">
                        <strong>Servicio:</strong> ${tipoSeguro}  

                        <strong>Fecha y hora:</strong> ${fechaSegura}  

                        <strong>Radicado:</strong> ${radicadoSeguro}
                      </div>

                      <p style="font-size:15px;line-height:1.6;">
                        Si no puedes asistir, inicia sesión en TurnoPet y cancela la cita
                        desde la sección <strong>Mis citas</strong>.
                      </p>

                      <table role="presentation" cellpadding="0" cellspacing="0" align="center"
                        style="margin:24px auto;">
                        <tr>
                          <td align="center" bgcolor="#0f766e" style="border-radius:9px;">
                            <a href="${citasUrl}"
                              style="display:inline-block;padding:14px 24px;color:#ffffff;font-size:16px;font-weight:bold;text-decoration:none;">
                              Revisar mis citas
                            </a>
                          </td>
                        </tr>
                      </table>

                      <p style="margin-bottom:0;font-size:15px;line-height:1.6;">
                        Atentamente,  
<strong>Equipo TurnoPet</strong>
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,

    attachments: [
      {
        filename: 'logo_turnopet.png',
        path: path.join(__dirname, '../public/img/logo_turnopet.png'),
        cid: 'turnopet-logo',
        contentDisposition: 'inline'
      }
    ]
  });
}

module.exports = {
  enviarCorreoRegistro,
  enviarCorreoCitaSolicitada,
  enviarCorreoCitaCancelada,
  enviarNotificacionCitaAdmin,
  enviarCorreoHistorialClinico,
  enviarCorreoRecordatorioCita
};

