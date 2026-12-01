require('dotenv').config();

const express = require('express');
const path = require('path');
const session = require('express-session');
const nunjucks = require('nunjucks');

const { iniciarRecordatoriosCitas } = require('./utils/recordatorios');
const { sequelize } = require('./models');
const { urlFor, staticUrl, formatDate } = require('./utils/helpers');
const registerRoutes = require('./routes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
  secret: process.env.SESSION_SECRET || 'turnopet-secret-cambiar',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    maxAge: 1000 * 60 * 60 * 8
  }
} ));

// Flash messages simples.
app.use((req, res, next) => {
  req.flash = (message, type = 'success') => {
    if (!req.session.flashMessages) {
      req.session.flashMessages = [];
    }

    req.session.flashMessages.push({ message, type });
  };

  res.locals.session = req.session;
  res.locals.flashMessages = req.session.flashMessages || [];
  req.session.flashMessages = [];

  res.locals.url_for = urlFor;
  res.locals.static_url = staticUrl;
  res.locals.currentEndpoint = req.currentEndpoint || '';

  next();
});

// Archivos estáticos.
app.use('/static', express.static(path.join(__dirname, 'public')));

// Configuración de Nunjucks.
const env = nunjucks.configure(path.join(__dirname, 'views'), {
  autoescape: true,
  express: app,
  noCache: process.env.NODE_ENV !== 'production'
});

env.addFilter('dateFormat', formatDate);
env.addGlobal('url_for', urlFor);
env.addGlobal('static_url', staticUrl);

// Actualizar el endpoint antes de renderizar.
app.use((req, res, next) => {
  const originalRender = res.render.bind(res);

  res.render = (view, options = {}, callback) => {
    options.currentEndpoint = req.currentEndpoint || '';
    res.locals.currentPath = req.path;
    res.locals.currentEndpoint = req.currentEndpoint || '';

    return originalRender(view, options, callback);
  };

  next();
});

registerRoutes(app);

app.use((req, res) => {
  res.status(404).render('404.html', {
    currentEndpoint: '404'
  });
});

app.use((err, req, res, next) => {
  console.error(err);

  if (res.headersSent) {
    return next(err);
  }

  res.status(500).render('404.html', {
    currentEndpoint: '500',
    errorMessage: 'Ocurrió un error interno. Revisa la consola del servidor.'
  });
});

async function start() {
  try {
    await sequelize.authenticate();
    console.log(
      '✓ Conectado a MariaDB:',
      process.env.DB_NAME || 'veterinaria2.0'
    );

    iniciarRecordatoriosCitas();
    console.log('✓ Se ejecutó la inicialización de los recordatorios.');

    // No usamos sync() porque la base de datos ya existe y contiene datos.
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`✓ TurnoPet Node ejecutándose en puerto ${PORT}`);
    });
  } catch (error) {
    console.error('✗ No se pudo iniciar TurnoPet.');
    console.error(error);
    process.exit(1);
  }
}

start();
