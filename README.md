
<p align="center">
  <img src="./docs/images/logo_turnopet.png" alt="Logo TurnoPet" width="250"/>
</p>

# TurnoPet

Sistema web para la gestión integral de citas veterinarias, diseñado para optimizar la atención entre propietarios de mascotas, veterinarios y personal administrativo.

TurnoPet centraliza la programación de consultas, la administración de historiales clínicos y la gestión de mascotas mediante una plataforma intuitiva y organizada.

---

## Características principales

- Registro e inicio de sesión de usuarios.
- Gestión de mascotas.
- Agendamiento de citas veterinarias.
- Consulta de disponibilidad de horarios.
- Historial clínico de mascotas.
- Gestión de usuarios según roles.
- Panel para clientes.
- Panel para veterinarios.
- Panel para recepcionistas.
- Administración de citas y seguimientos.
- Envío automático de correos electrónicos al registrar una mascota.
- Notificación por correo cuando un cliente solicita una cita.
- Notificación por correo cuando una cita es cancelada.
- Notificación por correo cuando una mascota es atendida por un veterinario.

---

## Arquitectura del proyecto

```text
turnopet/
│
├── config/
├── docs/
│   ├── images/
│   └── turnopet_documentacion.docx
├── middleware/
├── models/
├── public/
├── routes/
├── utils/
├── views/
│
├── package.json
├── package-lock.json
├── server.js
└── veterinaria2_0.sql
```

El proyecto utiliza una arquitectura modular basada en Express.js, permitiendo una separación clara entre la lógica de negocio, enrutamiento, modelos de datos y presentación.

---

## Roles del sistema

### Cliente

- Registrar mascotas.
- Gestionar información personal.
- Solicitar citas.
- Consultar historial de citas.
- Consultar historial clínico.

### Veterinario

- Consultar agenda asignada.
- Registrar diagnósticos.
- Actualizar historiales clínicos.
- Consultar información de pacientes.

### Recepcionista

- Gestionar agenda general.
- Consultar citas programadas.
- Apoyar la administración del sistema.

---

## Capturas del sistema

### Inicio de sesión
![Pantalla de inicio de sesión](docs/images/login.png)

### Panel del cliente
![Panel del cliente](docs/images/dashboard-cliente.png)

### Panel del veterinario
![Panel del veterinario](docs/images/dashboard-veterinario.png)


---

## Tecnologías utilizadas

### Backend

- Node.js
- Express.js
- Sequelize ORM
- MySQL / MariaDB
- bcryptjs
- dotenv

### Frontend

- HTML5
- CSS3
- JavaScript
- Nunjucks
- Tailwind CSS

### Herramientas

- Git
- GitHub
- Visual Studio Code

---

## Instalación

### 1. Clonar el repositorio

```bash
git clone https://github.com/johannsfajardop-bit/turnopet.git
cd turnopet
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

Crear un archivo `.env` en la raíz del proyecto:

```env
DB_HOST=localhost
DB_USER=usuario
DB_PASSWORD=contraseña
DB_NAME=turnopet
PORT=3000
SESSION_SECRET=mi_clave_secreta
```

### 4. Importar la base de datos

Importar el archivo:

```text
veterinaria2_0.sql
```

en MySQL o MariaDB.

### 5. Ejecutar la aplicación

```bash
npm start
```

o

```bash
node server.js
```

---

## Base de datos

La base de datos permite gestionar:

- Usuarios
- Clientes
- Veterinarios
- Recepcionistas
- Mascotas
- Citas
- Historiales clínicos

Toda la información se encuentra estructurada para garantizar la correcta relación entre pacientes, propietarios y profesionales veterinarios.

---

## Documentación

La documentación funcional y técnica completa del proyecto se encuentra disponible en:

[Ver o descargar documentación en PDF](docs/turnopet_documentacion.docx)

Incluye:

- Planteamiento del problema.
- Objetivos generales y específicos.
- Requisitos funcionales.
- Requisitos no funcionales.
- Casos de uso.
- Diagramas UML.
- Modelo de datos.
- Arquitectura del sistema.
- Validación de funcionalidades.

---

## Evolución del proyecto

TurnoPet tuvo una primera implementación desarrollada en Flask (Python) durante las etapas iniciales del proyecto.

Posteriormente fue migrado a Node.js y Express.js para facilitar el mantenimiento, la escalabilidad y la evolución de la plataforma utilizando JavaScript de manera unificada tanto en el frontend como en el backend.

---

## Futuras mejoras

- Recuperación de contraseña mediante correo electrónico.
- Dashboard administrativo con métricas e indicadores.
- Historial médico avanzado con adjuntos.
- API REST para integraciones futuras.

---

## Autores

- Johann Santiago Fajardo
- Helmer Castiblanco
- Diana Cabrera

Proyecto académico desarrollado para la Universidad ECCI.

---

## Licencia

Este proyecto fue desarrollado con fines académicos y de aprendizaje.