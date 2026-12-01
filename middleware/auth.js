function loginRequired(role = null) {
  return (req, res, next) => {
    if (!req.session.user_id) {
      req.flash('Debes iniciar sesión para continuar.', 'error');
      return res.redirect('/login');
    }

    if (role && req.session.tipo !== role) {
      req.flash('No tienes permisos para acceder a esta sección.', 'error');
      return res.redirect('/login');
    }

    next();
  };
}

module.exports = { loginRequired };
