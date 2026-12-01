require('dotenv').config();

const { enviarCorreoRegistro } = require('./utils/email');

const destinatario = 'sachifajardo@gmail.com'; // Reemplázalo por tu correo

enviarCorreoRegistro({
  correo: destinatario,
  nombres: 'Prueba',
  apellidos: 'TurnoPet'
})
  .then(() => {
    console.log('Correo de prueba enviado correctamente a:', destinatario);
  })
  .catch(error => {
    console.error('No se pudo enviar el correo:', error.message);
    process.exitCode = 1;
  });
