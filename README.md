# RapidExpress

Sistema web de gestión de envíos, repartidores y pagos, desarrollado para el Parcial 3 de Programación de Bases de Datos.

## Información académica

- Universidad de Oriente (UNIVO).
- Asignatura: Programación de Bases de Datos.
- Evaluación: Parcial 3.
- Estudiantes: Mauricio Antonio Bustillo Rosales, Henry Fernando Portillo Luna
- Códigos de estudiantes: U20240840 y U20240848.
- Año: 2026.

## Descripción del proyecto

RapidExpress permite administrar las operaciones de una empresa de distribución de paquetes mediante una API REST conectada a MongoDB Atlas y una interfaz web desarrollada con HTML, CSS y JavaScript.

## Tecnologías utilizadas

- HTML5.
- CSS3.
- JavaScript.
- Node.js.
- Express.js.
- MongoDB Atlas.
- Docker.
- Docker Compose.
- Ubuntu Server.
- Microsoft Azure.
- Git y GitHub.

## Base de datos

Nombre: RapidExpress.

Colecciones:

- clientes
- repartidores
- envios
- pagos

## Funcionalidades

### Operaciones CRUD

- Registro, consulta, actualización y eliminación de envíos.
- Registro, consulta, actualización y eliminación de repartidores.
- Registro, consulta, actualización y eliminación de pagos.

### Consultas avanzadas

1. Envíos pendientes o en ruta, filtrados por departamento y costo.
2. Repartidores filtrados por disponibilidad y zonas asignadas.
3. Pagos filtrados por estado, monto y método de pago.
4. Clientes con mayor cantidad de envíos y costos acumulados.
5. Repartidores con mayor cantidad de entregas realizadas.

## Instalación local

Clonar el repositorio:

```bash
git clone https://github.com/MauryRosa/RapidExpress.git
cd RapidExpress
```

Instalar las dependencias:

```bash
npm install
```

Crear un archivo .env tomando como referencia el archivo .env.example y configurar las credenciales propias de MongoDB Atlas.

Para insertar datos ficticios en una base de datos vacía:

```bash
npm run seed
```

Iniciar la aplicación:

```bash
npm start
```

Dirección local:

http://localhost:3000

## Despliegue con Docker

```bash
docker compose up -d --build
```

Configuración del despliegue:

- Servidor: Ubuntu Server en Microsoft Azure.
- Contenedor: U20240840-U20240848.
- Puerto interno: 3000.
- Puerto externo: 9026.

Dirección del despliegue académico:

http://20.220.125.231:9026

## Seguridad

Las credenciales de MongoDB Atlas se administran mediante variables de entorno y no se incluyen en el repositorio.

La aplicación utiliza datos ficticios con fines académicos. No incorpora autenticación de usuarios finales y no está destinada a entornos de producción.

## Repositorio

https://github.com/MauryRosa/RapidExpress