
// Importar las dependencias
const { MongoClient, ObjectId } = require("mongodb");
const dns = require("node:dns");

require("dotenv").config();

// Configurar DNS personalizados
if (process.env.DNS_SERVERS) {
    dns.setServers(process.env.DNS_SERVERS.split(","));
}

// Crear la conexión con MongoDB Atlas
const client = new MongoClient(process.env.MONGODB_URI);

// Función para insertar los datos de prueba
async function insertarDatos() {
    try {
        // Conectar con MongoDB Atlas
        await client.connect();

        const db = client.db(process.env.DB_NAME);

        console.log("Conectado a MongoDB Atlas");

        // Verificar que estamos utilizando la base correcta
        if (db.databaseName !== "RapidExpress") {
            throw new Error("La base de datos debe ser RapidExpress");
        }

        // Evitar duplicar datos al ejecutar nuevamente el script
        const colecciones = [
            "clientes",
            "repartidores",
            "envios",
            "pagos"
        ];

        for (const nombre of colecciones) {
            const cantidad = await db.collection(nombre).countDocuments();

            if (cantidad > 0) {
                console.log("La colección " + nombre + " ya contiene datos.");
                console.log("Se canceló la inserción para evitar duplicados.");
                return;
            }
        }

        // ==========================================
        // 1. INSERTAR CLIENTES
        // ==========================================

        const clientes = [
            {
                _id: new ObjectId(),
                nombre: "Cliente de prueba 1",
                telefono: "0000-0001",
                departamento: "San Miguel",
                direccion: "Colonia de prueba 1"
            },
            {
                _id: new ObjectId(),
                nombre: "Cliente de prueba 2",
                telefono: "0000-0002",
                departamento: "San Salvador",
                direccion: "Colonia de prueba 2"
            },
            {
                _id: new ObjectId(),
                nombre: "Cliente de prueba 3",
                telefono: "0000-0003",
                departamento: "Santa Ana",
                direccion: "Colonia de prueba 3"
            },
            {
                _id: new ObjectId(),
                nombre: "Cliente de prueba 4",
                telefono: "0000-0004",
                departamento: "La Unión",
                direccion: "Colonia de prueba 4"
            },
            {
                _id: new ObjectId(),
                nombre: "Cliente de prueba 5",
                telefono: "0000-0005",
                departamento: "Usulután",
                direccion: "Colonia de prueba 5"
            }
        ];

        await db.collection("clientes").insertMany(clientes);

        console.log("5 clientes insertados");

        // ==========================================
        // 2. INSERTAR REPARTIDORES
        // ==========================================

        const repartidores = [
            {
                _id: new ObjectId(),
                nombre: "Repartidor de prueba 1",
                telefono: "0000-0011",
                disponible: true,
                zonas: ["San Miguel", "La Unión"]
            },
            {
                _id: new ObjectId(),
                nombre: "Repartidor de prueba 2",
                telefono: "0000-0012",
                disponible: true,
                zonas: ["San Salvador", "Santa Ana"]
            },
            {
                _id: new ObjectId(),
                nombre: "Repartidor de prueba 3",
                telefono: "0000-0013",
                disponible: false,
                zonas: ["Usulután", "San Miguel"]
            },
            {
                _id: new ObjectId(),
                nombre: "Repartidor de prueba 4",
                telefono: "0000-0014",
                disponible: true,
                zonas: ["Santa Ana", "San Salvador"]
            },
            {
                _id: new ObjectId(),
                nombre: "Repartidor de prueba 5",
                telefono: "0000-0015",
                disponible: false,
                zonas: ["La Unión", "Usulután"]
            }
        ];

        await db.collection("repartidores").insertMany(repartidores);

        console.log("5 repartidores insertados");

        // ==========================================
        // 3. INSERTAR ENVÍOS
        // ==========================================

        // Función para construir un documento de envío
        function crearEnvio(cliente, repartidor, descripcion, estado, costo) {
            return {
                _id: new ObjectId(),
                clienteId: clientes[cliente]._id,
                repartidorId: repartidores[repartidor]._id,
                departamento: clientes[cliente].departamento,
                direccion: clientes[cliente].direccion,
                descripcion: descripcion,
                estado: estado,
                costo: costo,
                fecha: new Date()
            };
        }

        const envios = [
            crearEnvio(0, 0, "Documentos", "Pendiente", 5.00),
            crearEnvio(1, 1, "Ropa", "En ruta", 8.50),
            crearEnvio(2, 3, "Calzado", "Entregado", 12.00),
            crearEnvio(3, 0, "Accesorios", "Pendiente", 6.50),
            crearEnvio(4, 2, "Libros", "En ruta", 9.00),
            crearEnvio(0, 0, "Computadora", "Entregado", 25.00),
            crearEnvio(0, 0, "Monitor", "Entregado", 18.00),
            crearEnvio(1, 1, "Repuestos", "Entregado", 15.00),
            crearEnvio(1, 1, "Herramientas", "Entregado", 20.00),
            crearEnvio(2, 3, "Papelería", "Pendiente", 4.50),
            crearEnvio(3, 4, "Electrodomésticos", "Entregado", 30.00),
            crearEnvio(4, 2, "Material de oficina", "Cancelado", 7.00),
            crearEnvio(0, 0, "Teléfono", "Entregado", 14.00),
            crearEnvio(1, 1, "Impresora", "En ruta", 22.00),
            crearEnvio(3, 4, "Paquete personal", "Entregado", 10.00)
        ];

        await db.collection("envios").insertMany(envios);

        console.log("15 envíos insertados");

        // ==========================================
        // 4. INSERTAR PAGOS
        // ==========================================

        // Función para construir un documento de pago
        function crearPago(envio, metodoPago, estado) {
            return {
                _id: new ObjectId(),
                envioId: envios[envio]._id,
                monto: envios[envio].costo,
                metodoPago: metodoPago,
                estado: estado,
                fecha: new Date()
            };
        }

        const pagos = [
            crearPago(0, "Efectivo", "Pendiente"),
            crearPago(1, "Tarjeta", "En revisión"),
            crearPago(2, "Transferencia", "Aprobado"),
            crearPago(3, "Transferencia", "En revisión"),
            crearPago(4, "Efectivo", "Pendiente"),
            crearPago(5, "Tarjeta", "Aprobado"),
            crearPago(6, "Transferencia", "En revisión"),
            crearPago(7, "Efectivo", "Aprobado"),
            crearPago(8, "Tarjeta", "En revisión"),
            crearPago(9, "Efectivo", "Pendiente"),
            crearPago(10, "Transferencia", "En revisión"),
            crearPago(11, "Tarjeta", "Rechazado"),
            crearPago(12, "Efectivo", "Aprobado"),
            crearPago(13, "Tarjeta", "En revisión"),
            crearPago(14, "Transferencia", "Aprobado")
        ];

        await db.collection("pagos").insertMany(pagos);

        console.log("15 pagos insertados");

        // Mostrar el resultado final
        console.log("\nDatos insertados correctamente");
        console.log("Base de datos: " + db.databaseName);
        console.log("Total de documentos: 40");

    } catch (error) {
        console.error("Error al insertar datos:", error.message);

    } finally {
        // Cerrar la conexión con MongoDB
        await client.close();
        console.log("Conexión cerrada");
    }
}

// Ejecutar la función principal
insertarDatos();
