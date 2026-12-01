const { Sequelize } = require('sequelize');

require('dotenv').config();

const sequelize = new Sequelize(
    process.env.DB_NAME || 'veterinaria2.0',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || '',
    {
        host: process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT || 3306),
        dialect: 'mariadb',
        logging: false,

        // Colombia: UTC-5
        timezone: '-05:00'
    }
);

module.exports = sequelize;
