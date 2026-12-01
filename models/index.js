const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Cliente = sequelize.define('Cliente', {
  documento_id: { type: DataTypes.STRING(20), primaryKey: true },
  nombres: { type: DataTypes.STRING(50), allowNull: false },
  apellidos: { type: DataTypes.STRING(50), allowNull: false },
  numero_cel: { type: DataTypes.STRING(15), allowNull: false },
  correo: { type: DataTypes.STRING(100), unique: true, allowNull: true },
  fecha_registro: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { tableName: 'clientes', timestamps: false });

const Empleado = sequelize.define('Empleado', {
  documento_id: { type: DataTypes.STRING(20), primaryKey: true },
  nombres: { type: DataTypes.STRING(50), allowNull: false },
  apellidos: { type: DataTypes.STRING(50), allowNull: false },
  numero_cel: { type: DataTypes.STRING(15), allowNull: false },
  correo: { type: DataTypes.STRING(100), allowNull: false },
  cargo: { type: DataTypes.STRING(50), allowNull: false }
}, { tableName: 'empleados', timestamps: false });

const UsuarioCliente = sequelize.define('UsuarioCliente', {
  id_usuario: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  usuario: { type: DataTypes.STRING(25), unique: true, allowNull: false },
  contrasena: { type: DataTypes.STRING(255), allowNull: false },
  documento_id: { type: DataTypes.STRING(20), allowNull: false }
}, { tableName: 'usuarios_clientes', timestamps: false });

const UsuarioEmpleado = sequelize.define('UsuarioEmpleado', {
  id_usuario: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  usuario: { type: DataTypes.STRING(25), unique: true, allowNull: false },
  contrasena: { type: DataTypes.STRING(255), allowNull: false },
  documento_id: { type: DataTypes.STRING(20), allowNull: false }
}, { tableName: 'usuarios_empleados', timestamps: false });

const Mascota = sequelize.define('Mascota', {
  id_mascota: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  nombre: { type: DataTypes.STRING(50), allowNull: false },
  edad: { type: DataTypes.INTEGER, allowNull: false },
  especie: { type: DataTypes.STRING(25), allowNull: false },
  raza: { type: DataTypes.STRING(25), allowNull: false },
  fecha_registro: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  documento_id: { type: DataTypes.STRING(20), allowNull: false }
}, { tableName: 'mascotas', timestamps: false });

const Cita = sequelize.define('Cita', {
  radicado: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  tipo: { type: DataTypes.ENUM('Baño y Peluqueria','Vacunacion','Consulta General'), allowNull: false },
  estado: { type: DataTypes.ENUM('Pendiente','Atendida','Cancelada'), defaultValue: 'Pendiente' },
  id_mascota: { type: DataTypes.INTEGER, allowNull: false },
  documento_cliente: { type: DataTypes.STRING(20), allowNull: false },
  documento_empleado: { type: DataTypes.STRING(20), allowNull: false },
  fecha_cita: { type: DataTypes.DATE, allowNull: false },
  fecha_registro: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  recordatorio_enviado: {type: DataTypes.BOOLEAN,allowNull: false,defaultValue: false
},

}, { tableName: 'citas', timestamps: false });

const HistorialClinico = sequelize.define('HistorialClinico', {
  id_historial: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  radicado: { type: DataTypes.INTEGER, allowNull: false },
  id_mascota: { type: DataTypes.INTEGER, allowNull: false },
  veterinario: { type: DataTypes.STRING(100), allowNull: false },
  diagnostico: { type: DataTypes.TEXT, allowNull: false },
  tratamiento: { type: DataTypes.TEXT, allowNull: false },
  observaciones: { type: DataTypes.TEXT },
  fecha_registro: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { tableName: 'historial_clinico', timestamps: false });

// Relaciones equivalentes a SQLAlchemy
Cliente.hasMany(Mascota, { foreignKey: 'documento_id', sourceKey: 'documento_id', as: 'mascotas' });
Mascota.belongsTo(Cliente, { foreignKey: 'documento_id', targetKey: 'documento_id', as: 'cliente' });

Cliente.hasOne(UsuarioCliente, { foreignKey: 'documento_id', sourceKey: 'documento_id', as: 'usuario' });
UsuarioCliente.belongsTo(Cliente, { foreignKey: 'documento_id', targetKey: 'documento_id', as: 'cliente' });

Empleado.hasOne(UsuarioEmpleado, { foreignKey: 'documento_id', sourceKey: 'documento_id', as: 'usuario' });
UsuarioEmpleado.belongsTo(Empleado, { foreignKey: 'documento_id', targetKey: 'documento_id', as: 'empleado' });

Empleado.hasMany(Cita, { foreignKey: 'documento_empleado', sourceKey: 'documento_id', as: 'citas' });
Cita.belongsTo(Empleado, { foreignKey: 'documento_empleado', targetKey: 'documento_id', as: 'empleado' });

Mascota.hasMany(Cita, { foreignKey: 'id_mascota', sourceKey: 'id_mascota', as: 'citas' });
Cita.belongsTo(Mascota, { foreignKey: 'id_mascota', targetKey: 'id_mascota', as: 'mascota' });

Cliente.hasMany(Cita, { foreignKey: 'documento_cliente', sourceKey: 'documento_id', as: 'citas' });
Cita.belongsTo(Cliente, { foreignKey: 'documento_cliente', targetKey: 'documento_id', as: 'cliente' });

Cita.hasMany(HistorialClinico, { foreignKey: 'radicado', sourceKey: 'radicado', as: 'historiales' });
HistorialClinico.belongsTo(Cita, { foreignKey: 'radicado', targetKey: 'radicado', as: 'cita' });

Mascota.hasMany(HistorialClinico, { foreignKey: 'id_mascota', sourceKey: 'id_mascota', as: 'historiales' });
HistorialClinico.belongsTo(Mascota, { foreignKey: 'id_mascota', targetKey: 'id_mascota', as: 'mascota' });

module.exports = {
  sequelize, Cliente, Empleado, UsuarioCliente, UsuarioEmpleado,
  Mascota, Cita, HistorialClinico
};
