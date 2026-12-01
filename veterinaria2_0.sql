-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 23-09-2026 a las 21:53:21
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `veterinaria2.0`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `citas`
--

CREATE TABLE `citas` (
  `radicado` int(11) NOT NULL,
  `tipo` enum('Baño y Peluqueria','Vacunacion','Consulta General') NOT NULL,
  `estado` enum('Pendiente','Atendida','Cancelada') DEFAULT 'Pendiente',
  `id_mascota` int(11) NOT NULL,
  `documento_cliente` varchar(20) NOT NULL,
  `documento_empleado` varchar(20) NOT NULL,
  `fecha_cita` datetime NOT NULL,
  `fecha_registro` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `citas`
--

INSERT INTO `citas` (`radicado`, `tipo`, `estado`, `id_mascota`, `documento_cliente`, `documento_empleado`, `fecha_cita`, `fecha_registro`) VALUES
(1, 'Consulta General', 'Atendida', 1, '1001234567', '12345678', '2026-09-20 10:00:00', '2026-09-18 12:59:47'),
(2, 'Vacunacion', 'Cancelada', 2, '1034778999', '12345678', '2026-09-24 12:37:00', '2026-09-22 16:37:49'),
(3, 'Consulta General', 'Atendida', 3, '1034778999', '12345678', '2026-09-30 13:00:00', '2026-09-22 17:11:29'),
(4, 'Vacunacion', 'Atendida', 2, '1034778999', '12345678', '2026-09-23 13:00:00', '2026-09-23 16:11:03'),
(5, 'Consulta General', 'Atendida', 2, '1034778999', '12345678', '2026-09-23 15:03:00', '2026-09-23 18:04:06'),
(6, 'Vacunacion', 'Pendiente', 4, '1034778999', '12345678', '2026-09-23 15:47:00', '2026-09-23 19:48:00');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `clientes`
--

CREATE TABLE `clientes` (
  `documento_id` varchar(20) NOT NULL,
  `nombres` varchar(50) NOT NULL,
  `apellidos` varchar(50) NOT NULL,
  `numero_cel` varchar(15) NOT NULL,
  `correo` varchar(100) DEFAULT NULL,
  `fecha_registro` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `clientes`
--

INSERT INTO `clientes` (`documento_id`, `nombres`, `apellidos`, `numero_cel`, `correo`, `fecha_registro`) VALUES
('1001234567', 'Juan Carlos', 'Pérez Gómez', '3001234567', 'juan@gmail.com', '2026-09-18 11:25:47'),
('1034778999', 'Johann Santiago', 'Fajardo Peña', '3138533944', 'sachifajardo@gmail.com', '2026-09-22 13:20:01');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `empleados`
--

CREATE TABLE `empleados` (
  `documento_id` varchar(20) NOT NULL,
  `nombres` varchar(50) NOT NULL,
  `apellidos` varchar(50) NOT NULL,
  `numero_cel` varchar(15) NOT NULL,
  `correo` varchar(100) NOT NULL,
  `cargo` varchar(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `empleados`
--

INSERT INTO `empleados` (`documento_id`, `nombres`, `apellidos`, `numero_cel`, `correo`, `cargo`) VALUES
('1098765432', 'Carlos', 'Ramírez', '3001234567', 'carlos@veterinaria.com', 'Baño y Peluquería'),
('12345678', 'Andrés', 'Martínez', '3001112233', 'andres@veterinaria.com', 'Veterinario'),
('87654321', 'Laura', 'Gómez', '3104445566', 'laura@veterinaria.com', 'Recepcionista');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `historial_clinico`
--

CREATE TABLE `historial_clinico` (
  `id_historial` int(11) NOT NULL,
  `radicado` int(11) NOT NULL,
  `id_mascota` int(11) NOT NULL,
  `veterinario` varchar(100) NOT NULL,
  `diagnostico` text NOT NULL,
  `tratamiento` text NOT NULL,
  `observaciones` text DEFAULT NULL,
  `fecha_registro` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `historial_clinico`
--

INSERT INTO `historial_clinico` (`id_historial`, `radicado`, `id_mascota`, `veterinario`, `diagnostico`, `tratamiento`, `observaciones`, `fecha_registro`) VALUES
(1, 1, 1, '', 'se lastimo la pata', 'no correr', 'NA', '2026-09-22 21:30:23'),
(2, 3, 3, 'Andrés Martínez', 'bomito', 'pastas', 'na', '2026-09-23 13:52:47'),
(3, 4, 2, 'Andrés Martínez', 'parasitos', 'medicamento', 'tomar medicamento cada 8 horas', '2026-09-23 17:01:45'),
(4, 5, 2, 'Andrés Martínez', 'virus', 'medicamento', 'dar el medicamento cada 3 horas y no dejar que coma cosas del piso', '2026-09-23 18:07:58');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `mascotas`
--

CREATE TABLE `mascotas` (
  `id_mascota` int(11) NOT NULL,
  `nombre` varchar(50) NOT NULL,
  `edad` int(11) NOT NULL,
  `especie` varchar(25) NOT NULL,
  `raza` varchar(25) NOT NULL,
  `fecha_registro` datetime DEFAULT current_timestamp(),
  `documento_id` varchar(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `mascotas`
--

INSERT INTO `mascotas` (`id_mascota`, `nombre`, `edad`, `especie`, `raza`, `fecha_registro`, `documento_id`) VALUES
(1, 'Max', 5, 'Perro', 'Labrador', '2026-09-18 11:42:19', '1001234567'),
(2, 'shaggy', 1, 'Perro', 'Jack Russell', '2026-09-22 13:44:57', '1034778999'),
(3, 'Ramon', 11, 'Perro', 'Pincher', '2026-09-22 15:06:04', '1034778999'),
(4, 'Morita', 9, 'Perro', 'Pincher', '2026-09-22 15:06:24', '1034778999');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `usuarios_clientes`
--

CREATE TABLE `usuarios_clientes` (
  `id_usuario` int(11) NOT NULL,
  `usuario` varchar(25) NOT NULL,
  `contrasena` varchar(255) NOT NULL,
  `documento_id` varchar(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `usuarios_clientes`
--

INSERT INTO `usuarios_clientes` (`id_usuario`, `usuario`, `contrasena`, `documento_id`) VALUES
(1, '1001234567', '123456', '1001234567'),
(2, '1034778999', 'santi123', '1034778999');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `usuarios_empleados`
--

CREATE TABLE `usuarios_empleados` (
  `id_usuario` int(11) NOT NULL,
  `usuario` varchar(25) NOT NULL,
  `contrasena` varchar(255) NOT NULL,
  `documento_id` varchar(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `usuarios_empleados`
--

INSERT INTO `usuarios_empleados` (`id_usuario`, `usuario`, `contrasena`, `documento_id`) VALUES
(1, '12345678', '123456', '12345678');

-- --------------------------------------------------------

--
-- Estructura Stand-in para la vista `vw_mascotas_clientes`
-- (Véase abajo para la vista actual)
--
CREATE TABLE `vw_mascotas_clientes` (
`id_mascota` int(11)
,`nombre` varchar(50)
,`edad` int(11)
,`especie` varchar(25)
,`raza` varchar(25)
,`documento_id` varchar(20)
,`nombres` varchar(50)
,`apellidos` varchar(50)
);

-- --------------------------------------------------------

--
-- Estructura para la vista `vw_mascotas_clientes`
--
DROP TABLE IF EXISTS `vw_mascotas_clientes`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `vw_mascotas_clientes`  AS SELECT `m`.`id_mascota` AS `id_mascota`, `m`.`nombre` AS `nombre`, `m`.`edad` AS `edad`, `m`.`especie` AS `especie`, `m`.`raza` AS `raza`, `c`.`documento_id` AS `documento_id`, `c`.`nombres` AS `nombres`, `c`.`apellidos` AS `apellidos` FROM (`mascotas` `m` join `clientes` `c` on(`m`.`documento_id` = `c`.`documento_id`)) ;

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `citas`
--
ALTER TABLE `citas`
  ADD PRIMARY KEY (`radicado`),
  ADD KEY `fk_cita_mascota` (`id_mascota`),
  ADD KEY `fk_cita_cliente` (`documento_cliente`),
  ADD KEY `fk_cita_empleado` (`documento_empleado`);

--
-- Indices de la tabla `clientes`
--
ALTER TABLE `clientes`
  ADD PRIMARY KEY (`documento_id`),
  ADD UNIQUE KEY `correo` (`correo`);

--
-- Indices de la tabla `empleados`
--
ALTER TABLE `empleados`
  ADD PRIMARY KEY (`documento_id`),
  ADD UNIQUE KEY `correo` (`correo`);

--
-- Indices de la tabla `historial_clinico`
--
ALTER TABLE `historial_clinico`
  ADD PRIMARY KEY (`id_historial`),
  ADD KEY `radicado` (`radicado`),
  ADD KEY `id_mascota` (`id_mascota`);

--
-- Indices de la tabla `mascotas`
--
ALTER TABLE `mascotas`
  ADD PRIMARY KEY (`id_mascota`),
  ADD KEY `fk_mascota_cliente` (`documento_id`);

--
-- Indices de la tabla `usuarios_clientes`
--
ALTER TABLE `usuarios_clientes`
  ADD PRIMARY KEY (`id_usuario`),
  ADD UNIQUE KEY `usuario` (`usuario`),
  ADD KEY `fk_usuario_cliente` (`documento_id`);

--
-- Indices de la tabla `usuarios_empleados`
--
ALTER TABLE `usuarios_empleados`
  ADD PRIMARY KEY (`id_usuario`),
  ADD UNIQUE KEY `usuario` (`usuario`),
  ADD KEY `fk_usuario_empleado` (`documento_id`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `citas`
--
ALTER TABLE `citas`
  MODIFY `radicado` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT de la tabla `historial_clinico`
--
ALTER TABLE `historial_clinico`
  MODIFY `id_historial` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `mascotas`
--
ALTER TABLE `mascotas`
  MODIFY `id_mascota` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `usuarios_clientes`
--
ALTER TABLE `usuarios_clientes`
  MODIFY `id_usuario` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT de la tabla `usuarios_empleados`
--
ALTER TABLE `usuarios_empleados`
  MODIFY `id_usuario` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `citas`
--
ALTER TABLE `citas`
  ADD CONSTRAINT `fk_cita_cliente` FOREIGN KEY (`documento_cliente`) REFERENCES `clientes` (`documento_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_cita_empleado` FOREIGN KEY (`documento_empleado`) REFERENCES `empleados` (`documento_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_cita_mascota` FOREIGN KEY (`id_mascota`) REFERENCES `mascotas` (`id_mascota`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `historial_clinico`
--
ALTER TABLE `historial_clinico`
  ADD CONSTRAINT `historial_clinico_ibfk_1` FOREIGN KEY (`radicado`) REFERENCES `citas` (`radicado`),
  ADD CONSTRAINT `historial_clinico_ibfk_2` FOREIGN KEY (`id_mascota`) REFERENCES `mascotas` (`id_mascota`);

--
-- Filtros para la tabla `mascotas`
--
ALTER TABLE `mascotas`
  ADD CONSTRAINT `fk_mascota_cliente` FOREIGN KEY (`documento_id`) REFERENCES `clientes` (`documento_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `usuarios_clientes`
--
ALTER TABLE `usuarios_clientes`
  ADD CONSTRAINT `fk_usuario_cliente` FOREIGN KEY (`documento_id`) REFERENCES `clientes` (`documento_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `usuarios_empleados`
--
ALTER TABLE `usuarios_empleados`
  ADD CONSTRAINT `fk_usuario_empleado` FOREIGN KEY (`documento_id`) REFERENCES `empleados` (`documento_id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
