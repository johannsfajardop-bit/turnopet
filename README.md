# TurnoPet — Migración Flask → Node.js

Este proyecto migra la versión de TurnoPet entregada en Python/Flask a:

- Node.js
- Express
- Sequelize
- MariaDB/MySQL
- Nunjucks
- express-session
- bcryptjs
- Tailwind CSS por CDN

La base de datos que utiliza es `veterinaria2.0`.

## 1. Requisitos

Instalar:

- Node.js 18 o superior
- MariaDB/XAMPP
- phpMyAdmin (opcional, para administrar la BD)

Comprobar Node:

```bash
node -v
npm -v
```

## 2. Base de datos

El proyecto incluye `veterinaria2_0.sql`.

Si todavía no tienes la base:

1. Inicia Apache y MySQL/MariaDB en XAMPP.
2. Entra a phpMyAdmin.
3. Crea/importa la base `veterinaria2.0`.
4. Importa `veterinaria2_0.sql`.

Si ya tienes la base con los datos reales de TurnoPet, NO necesitas ejecutar el SQL nuevamente.

## 3. Configuración

Copia:

`.env.example`

como:

`.env`

Y revisa:

```env
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=veterinaria2.0
DB_USER=root
DB_PASSWORD=
SESSION_SECRET=turnopet_cambia_esta_clave
```

Si tu MariaDB tiene contraseña para `root`, escríbela en `DB_PASSWORD`.

## 4. Instalar dependencias

Desde la carpeta del proyecto:

```bash
npm install
```

## 5. Ejecutar

Para desarrollo:

```bash
npm run dev
```

O directamente:

```bash
npm start
```

Después abre:

http://127.0.0.1:3000

## 6. Usuarios de prueba de la base entregada

Cliente:

- Usuario: `1001234567`
- Contraseña original: `123456`

Otro cliente:

- Usuario: `1034778999`
- Contraseña original: `santi123`

Empleado/veterinario:

- Usuario: `12345678`
- Contraseña original: `123456`

### Seguridad de contraseñas

La base original contiene contraseñas en texto plano. Para no perder compatibilidad, TurnoPet Node permite iniciar sesión con esas contraseñas antiguas y, después de un inicio de sesión correcto, las convierte automáticamente a bcrypt.

Los nuevos registros se almacenan directamente con bcrypt.

## 7. Estructura

```text
turnopet_node/
├── config/
│   └── database.js
├── middleware/
│   └── auth.js
├── models/
│   └── index.js
├── public/
│   └── img/
│       └── logo_turnopet.png
├── routes/
│   └── index.js
├── utils/
│   └── helpers.js
├── views/
│   ├── base.html
│   ├── login.html
│   ├── registro.html
│   ├── 404.html
│   ├── cliente/
│   └── doctor/
├── .env.example
├── package.json
├── server.js
└── veterinaria2_0.sql
```

## 8. Qué se migró

### Autenticación

- Login de clientes.
- Login de empleados/veterinarios.
- Sesiones con `express-session`.
- Control de acceso por rol.
- Logout.
- Registro de clientes.
- Migración progresiva de contraseñas antiguas a bcrypt.

### Cliente

- Dashboard.
- Registro de mascotas.
- Listado de mascotas.
- Edición de mascotas.
- Eliminación de mascotas.
- Perfil.
- Solicitud de citas.
- Listado de citas.
- Cancelación de citas.

### Veterinario

- Dashboard.
- Panel de control.
- Búsqueda por radicado.
- Atención de citas.
- Creación de historial clínico.
- Consulta de historiales por cédula/mascota.
- Consulta de historiales por radicado.

### Base de datos

Los modelos Sequelize corresponden a:

- `clientes`
- `empleados`
- `usuarios_clientes`
- `usuarios_empleados`
- `mascotas`
- `citas`
- `historial_clinico`

No se utiliza `sequelize.sync()` porque la base ya existe y contiene datos reales.

## 9. Equivalencias Flask → Node

| Flask | Node.js |
|---|---|
| Flask | Express |
| SQLAlchemy | Sequelize |
| Jinja2 | Nunjucks |
| `render_template()` | `res.render()` |
| `request.form` | `req.body` |
| `request.args` | `req.query` |
| `session` | `req.session` |
| `flash()` | middleware de flash en sesión |
| `url_for()` | helper `url_for()` |
| `@login_required` | middleware `loginRequired()` |
| `app.route()` | `app.get()/app.post()` |

## 10. Importante

No cambies el nombre de la base:

```text
veterinaria2.0
```

Si MariaDB está usando otro puerto, cambia `DB_PORT`.

Si tienes problemas con el inicio de sesión, primero revisa la conexión a MariaDB en la consola de Node. El servidor debe mostrar:

```text
✓ Conectado a MariaDB: veterinaria2.0
✓ TurnoPet Node ejecutándose en http://127.0.0.1:3000
```
