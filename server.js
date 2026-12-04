
// ==========================================
// 1. IMPORTAR DEPENDENCIAS
// ==========================================

const express = require("express");
const { MongoClient, ObjectId } = require("mongodb");
const dns = require("node:dns");

require("dotenv").config();

// Configurar DNS personalizados
if (process.env.DNS_SERVERS) {
    dns.setServers(process.env.DNS_SERVERS.split(","));
}

// Configurar Express
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static("public"));

// Configurar MongoDB
const client = new MongoClient(process.env.MONGODB_URI);

let db;

// ==========================================
// 2. FUNCIONES AUXILIARES
// ==========================================

// Validar un identificador de MongoDB
function validarId(id) {
    if (typeof id !== "string" || !ObjectId.isValid(id)) {
        throw new Error("Identificador inválido");
    }

    return new ObjectId(id);
}

// Validar campos de texto
function validarTexto(valor, campo) {
    if (typeof valor !== "string" || valor.trim() === "") {
        throw new Error("Campo obligatorio: " + campo);
    }

    return valor.trim();
}

// Validar valores numéricos positivos o cero
function validarNumero(valor, campo) {
    if (
        valor === undefined ||
        valor === null ||
        valor === "" ||
        typeof valor === "boolean" ||
        typeof valor === "object"
    ) {
        throw new Error("Número inválido: " + campo);
    }

    const numero = Number(valor);

    if (!Number.isFinite(numero) || numero < 0) {
        throw new Error("Número inválido: " + campo);
    }

    return numero;
}

// Validar valores permitidos
function validarOpcion(valor, opciones, campo) {
    if (!opciones.includes(valor)) {
        throw new Error("Valor inválido: " + campo);
    }

    return valor;
}

// Validar que una referencia exista
async function validarReferencia(coleccion, id) {
    const objectId = validarId(id);

    const documento = await db.collection(coleccion).findOne({
        _id: objectId
    });

    if (!documento) {
        throw new Error("Registro inexistente en " + coleccion);
    }

    return objectId;
}

// ==========================================
// 3. VALIDACIONES DE ENVÍOS
// ==========================================

async function validarEnvio(datos) {
    return {
        clienteId: await validarReferencia(
            "clientes",
            datos.clienteId
        ),

        repartidorId: await validarReferencia(
            "repartidores",
            datos.repartidorId
        ),

        departamento: validarTexto(
            datos.departamento,
            "departamento"
        ),

        direccion: validarTexto(
            datos.direccion,
            "direccion"
        ),

        descripcion: validarTexto(
            datos.descripcion,
            "descripcion"
        ),

        estado: validarOpcion(
            datos.estado,
            ["Pendiente", "En ruta", "Entregado", "Cancelado"],
            "estado"
        ),

        costo: validarNumero(datos.costo, "costo")
    };
}

// ==========================================
// 4. VALIDACIONES DE REPARTIDORES
// ==========================================

async function validarRepartidor(datos) {
    if (typeof datos.disponible !== "boolean") {
        throw new Error("Disponible debe ser true o false");
    }

    if (!Array.isArray(datos.zonas) || datos.zonas.length === 0) {
        throw new Error("Debe ingresar al menos una zona");
    }

    const zonas = datos.zonas.map(function (zona) {
        return validarTexto(zona, "zona");
    });

    return {
        nombre: validarTexto(datos.nombre, "nombre"),
        telefono: validarTexto(datos.telefono, "telefono"),
        disponible: datos.disponible,
        zonas: zonas
    };
}

// ==========================================
// 5. VALIDACIONES DE PAGOS
// ==========================================

async function validarPago(datos) {
    return {
        envioId: await validarReferencia(
            "envios",
            datos.envioId
        ),

        monto: validarNumero(datos.monto, "monto"),

        metodoPago: validarOpcion(
            datos.metodoPago,
            ["Efectivo", "Tarjeta", "Transferencia"],
            "metodoPago"
        ),

        estado: validarOpcion(
            datos.estado,
            ["Pendiente", "En revisión", "Aprobado", "Rechazado"],
            "estado"
        )
    };
}

// ==========================================
// 6. FUNCIÓN REUTILIZABLE PARA LOS CRUD
// ==========================================

function crearCRUD(nombreColeccion, validarDatos) {

    const ruta = "/api/" + nombreColeccion;

    // --------------------------------------
    // READ: Obtener todos los documentos
    // --------------------------------------

    app.get(ruta, async (req, res) => {
        try {
            const documentos = await db
                .collection(nombreColeccion)
                .find()
                .toArray();

            res.json(documentos);

        } catch (error) {
            res.status(500).json({
                error: "Error al obtener los registros"
            });
        }
    });

    // --------------------------------------
    // READ: Obtener un documento por ID
    // --------------------------------------

    app.get(ruta + "/:id", async (req, res) => {
        try {
            const id = validarId(req.params.id);

            const documento = await db
                .collection(nombreColeccion)
                .findOne({ _id: id });

            if (!documento) {
                return res.status(404).json({
                    error: "Registro no encontrado"
                });
            }

            res.json(documento);

        } catch (error) {
            res.status(400).json({
                error: error.message
            });
        }
    });

    // --------------------------------------
    // CREATE: Insertar un documento
    // --------------------------------------

    app.post(ruta, async (req, res) => {
        try {
            const datos = await validarDatos(req.body);

            if (nombreColeccion !== "repartidores") {
                datos.fecha = new Date();
            }

            const resultado = await db
                .collection(nombreColeccion)
                .insertOne(datos);

            res.status(201).json({
                mensaje: "Registro creado correctamente",
                id: resultado.insertedId
            });

        } catch (error) {
            res.status(400).json({
                error: error.message
            });
        }
    });

    // --------------------------------------
    // UPDATE: Actualizar un documento
    // --------------------------------------

    app.put(ruta + "/:id", async (req, res) => {
        try {
            const id = validarId(req.params.id);

            const datos = await validarDatos(req.body);

            const resultado = await db
                .collection(nombreColeccion)
                .updateOne(
                    { _id: id },
                    { $set: datos }
                );

            if (resultado.matchedCount === 0) {
                return res.status(404).json({
                    error: "Registro no encontrado"
                });
            }

            res.json({
                mensaje: "Registro actualizado correctamente"
            });

        } catch (error) {
            res.status(400).json({
                error: error.message
            });
        }
    });

    // --------------------------------------
    // DELETE: Eliminar un documento
    // --------------------------------------

    app.delete(ruta + "/:id", async (req, res) => {
        try {
            const id = validarId(req.params.id);

            // Evitar eliminar repartidores con envíos
            if (nombreColeccion === "repartidores") {
                const envio = await db.collection("envios")
                    .findOne({ repartidorId: id });

                if (envio) {
                    return res.status(409).json({
                        error: "El repartidor tiene envíos asociados"
                    });
                }
            }

            // Evitar eliminar envíos con pagos
            if (nombreColeccion === "envios") {
                const pago = await db.collection("pagos")
                    .findOne({ envioId: id });

                if (pago) {
                    return res.status(409).json({
                        error: "El envío tiene pagos asociados"
                    });
                }
            }

            const resultado = await db
                .collection(nombreColeccion)
                .deleteOne({ _id: id });

            if (resultado.deletedCount === 0) {
                return res.status(404).json({
                    error: "Registro no encontrado"
                });
            }

            res.json({
                mensaje: "Registro eliminado correctamente"
            });

        } catch (error) {
            res.status(400).json({
                error: error.message
            });
        }
    });
}

// ==========================================
// 7. CREAR LOS TRES CRUD
// ==========================================

crearCRUD("envios", validarEnvio);
crearCRUD("repartidores", validarRepartidor);
crearCRUD("pagos", validarPago);

// ==========================================
// 8. OBTENER CLIENTES
// ==========================================

app.get("/api/clientes", async (req, res) => {
    try {
        const clientes = await db.collection("clientes")
            .find()
            .toArray();

        res.json(clientes);

    } catch (error) {
        res.status(500).json({
            error: "Error al obtener los clientes"
        });
    }
});

// ==========================================
// 9. BÚSQUEDA 1: ENVÍOS PENDIENTES O EN RUTA
// ==========================================

app.get("/api/busquedas/envios", async (req, res) => {
    try {
        const { departamento, costoMin, costoMax } = req.query;

        const filtro = {
            estado: {
                $in: ["Pendiente", "En ruta"]
            }
        };

        // Filtrar por departamento
        if (departamento) {
            filtro.departamento = departamento;
        }

        // Filtrar por costo mínimo y máximo
        if (costoMin !== undefined || costoMax !== undefined) {
            filtro.costo = {};

            if (costoMin !== undefined) {
                filtro.costo.$gte = validarNumero(
                    costoMin,
                    "costoMin"
                );
            }

            if (costoMax !== undefined) {
                filtro.costo.$lte = validarNumero(
                    costoMax,
                    "costoMax"
                );
            }
        }

        const envios = await db.collection("envios")
            .find(filtro)
            .sort({ costo: 1 })
            .toArray();

        res.json(envios);

    } catch (error) {
        res.status(400).json({
            error: error.message
        });
    }
});

// ==========================================
// 10. BÚSQUEDA 2: REPARTIDORES DISPONIBLES
// ==========================================

app.get("/api/busquedas/repartidores", async (req, res) => {
    try {
        const { zona, disponible } = req.query;

        const filtro = {
            disponible: true
        };

        // Filtrar por disponibilidad
        if (disponible !== undefined) {
            if (!["true", "false"].includes(disponible)) {
                throw new Error("Disponibilidad inválida");
            }

            filtro.disponible = disponible === "true";
        }

        // Filtrar por zona asignada
        if (zona) {
            filtro.zonas = zona;
        }

        const repartidores = await db
            .collection("repartidores")
            .find(filtro)
            .toArray();

        res.json(repartidores);

    } catch (error) {
        res.status(400).json({
            error: error.message
        });
    }
});

// ==========================================
// 11. BÚSQUEDA 3: PAGOS EN REVISIÓN
// ==========================================

app.get("/api/busquedas/pagos", async (req, res) => {
    try {
        const {
            estado,
            montoMin,
            montoMax,
            metodoPago
        } = req.query;

        const filtro = {
            estado: "En revisión"
        };

        // Filtrar por estado
        if (estado) {
            filtro.estado = validarOpcion(
                estado,
                ["Pendiente", "En revisión", "Aprobado", "Rechazado"],
                "estado"
            );
        }

        // Filtrar por método de pago
        if (metodoPago) {
            filtro.metodoPago = validarOpcion(
                metodoPago,
                ["Efectivo", "Tarjeta", "Transferencia"],
                "metodoPago"
            );
        }

        // Filtrar por monto
        if (montoMin !== undefined || montoMax !== undefined) {
            filtro.monto = {};

            if (montoMin !== undefined) {
                filtro.monto.$gte = validarNumero(
                    montoMin,
                    "montoMin"
                );
            }

            if (montoMax !== undefined) {
                filtro.monto.$lte = validarNumero(
                    montoMax,
                    "montoMax"
                );
            }
        }

        const pagos = await db.collection("pagos")
            .find(filtro)
            .sort({ monto: -1 })
            .toArray();

        res.json(pagos);

    } catch (error) {
        res.status(400).json({
            error: error.message
        });
    }
});

// ==========================================
// 12. BÚSQUEDA 4: CLIENTES CON MÁS ENVÍOS
// ==========================================

app.get("/api/busquedas/clientes-frecuentes", async (req, res) => {
    try {
        const minimo = validarNumero(
            req.query.minimo || 1,
            "minimo"
        );

        const clientes = await db.collection("envios")
            .aggregate([
                {
                    $group: {
                        _id: "$clienteId",
                        totalEnvios: { $sum: 1 },
                        costoAcumulado: { $sum: "$costo" }
                    }
                },
                {
                    $match: {
                        totalEnvios: { $gte: minimo }
                    }
                },
                {
                    $lookup: {
                        from: "clientes",
                        localField: "_id",
                        foreignField: "_id",
                        as: "cliente"
                    }
                },
                {
                    $unwind: "$cliente"
                },
                {
                    $project: {
                        _id: 0,
                        clienteId: "$_id",
                        nombre: "$cliente.nombre",
                        departamento: "$cliente.departamento",
                        totalEnvios: 1,
                        costoAcumulado: {
                            $round: ["$costoAcumulado", 2]
                        }
                    }
                },
                {
                    $sort: {
                        totalEnvios: -1,
                        costoAcumulado: -1
                    }
                }
            ])
            .toArray();

        res.json(clientes);

    } catch (error) {
        res.status(400).json({
            error: error.message
        });
    }
});

// ==========================================
// 13. BÚSQUEDA 5: REPARTIDORES CON MÁS ENTREGAS
// ==========================================

app.get("/api/busquedas/repartidores-activos", async (req, res) => {
    try {
        const minimo = validarNumero(
            req.query.minimo || 1,
            "minimo"
        );

        const repartidores = await db.collection("envios")
            .aggregate([
                {
                    $match: {
                        estado: "Entregado"
                    }
                },
                {
                    $group: {
                        _id: "$repartidorId",
                        totalEntregas: { $sum: 1 }
                    }
                },
                {
                    $match: {
                        totalEntregas: { $gte: minimo }
                    }
                },
                {
                    $lookup: {
                        from: "repartidores",
                        localField: "_id",
                        foreignField: "_id",
                        as: "repartidor"
                    }
                },
                {
                    $unwind: "$repartidor"
                },
                {
                    $project: {
                        _id: 0,
                        repartidorId: "$_id",
                        nombre: "$repartidor.nombre",
                        zonas: "$repartidor.zonas",
                        disponible: "$repartidor.disponible",
                        totalEntregas: 1
                    }
                },
                {
                    $sort: {
                        totalEntregas: -1
                    }
                }
            ])
            .toArray();

        res.json(repartidores);

    } catch (error) {
        res.status(400).json({
            error: error.message
        });
    }
});

// ==========================================
// 14. CONECTAR E INICIAR EL SERVIDOR
// ==========================================

async function iniciarServidor() {
    try {
        await client.connect();

        db = client.db(process.env.DB_NAME);

        await db.command({ ping: 1 });

        console.log("Conectado a MongoDB Atlas");
        console.log("Base de datos: " + db.databaseName);

        app.listen(PORT, "0.0.0.0", () => {
            console.log("Servidor ejecutándose en puerto " + PORT);
        });

    } catch (error) {
        console.error("Error de conexión:", error);
        await client.close();
        process.exitCode = 1;
    }
}

// Ejecutar el servidor
iniciarServidor();
