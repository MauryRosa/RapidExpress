
// ==========================================
// 1. VARIABLES GENERALES
// ==========================================

const API = "/api";

const vista = document.getElementById("vista");
const modal = document.getElementById("modal");
const formulario = document.getElementById("formulario");

let coleccionActual = "";
let idEdicion = null;

let clientes = [];
let repartidores = [];
let envios = [];

const departamentos = [
    "Ahuachapán",
    "Santa Ana",
    "Sonsonate",
    "Chalatenango",
    "La Libertad",
    "San Salvador",
    "Cuscatlán",
    "La Paz",
    "Cabañas",
    "San Vicente",
    "Usulután",
    "San Miguel",
    "Morazán",
    "La Unión"
];

const nombres = {
    envios: "Envíos",
    repartidores: "Repartidores",
    pagos: "Pagos"
};

// ==========================================
// 2. FUNCIONES AUXILIARES
// ==========================================

// Realizar peticiones HTTP a la API
async function peticion(ruta, metodo = "GET", datos = null) {

    const opciones = {
        method: metodo,
        headers: {
            "Content-Type": "application/json"
        }
    };

    if (datos !== null) {
        opciones.body = JSON.stringify(datos);
    }

    const respuesta = await fetch(API + ruta, opciones);
    const resultado = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(resultado.error || "Error en la petición");
    }

    return resultado;
}

// Escapar texto antes de insertarlo en HTML
function escapar(valor) {
    return String(valor ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

// Mostrar mensajes
function mostrarMensaje(texto, tipo = "exito") {

    const mensaje = document.getElementById("mensaje");

    mensaje.textContent = texto;
    mensaje.className = tipo;
    mensaje.hidden = false;

    clearTimeout(mostrarMensaje.temporizador);

    mostrarMensaje.temporizador = setTimeout(() => {
        mensaje.hidden = true;
    }, 5000);
}

// Cambiar título de la página
function cambiarTitulo(titulo) {
    document.getElementById("titulo").textContent = titulo;
}

// Formatear cantidades monetarias
function moneda(valor) {
    return "$" + Number(valor).toFixed(2);
}

// Formatear fechas
function fecha(valor) {
    return new Date(valor).toLocaleDateString("es-SV");
}

// Obtener nombre de cliente
function nombreCliente(id) {

    const cliente = clientes.find(c => c._id === id);

    return cliente ? cliente.nombre : id;
}

// Obtener nombre de repartidor
function nombreRepartidor(id) {

    const repartidor = repartidores.find(r => r._id === id);

    return repartidor ? repartidor.nombre : id;
}

// Obtener descripción de envío
function nombreEnvio(id) {

    const envio = envios.find(e => e._id === id);

    return envio ? envio.descripcion : id;
}

// Mostrar estado con color
function mostrarEstado(estado) {

    let clase = "";

    if (["Entregado", "Aprobado", "Disponible"].includes(estado)) {
        clase = "estado-verde";
    }

    if (["Pendiente", "En revisión"].includes(estado)) {
        clase = "estado-amarillo";
    }

    if (estado === "En ruta") {
        clase = "estado-azul";
    }

    if (["Cancelado", "Rechazado", "No disponible"].includes(estado)) {
        clase = "estado-rojo";
    }

    return `
        <span class="estado ${clase}">
            ${escapar(estado)}
        </span>
    `;
}

// Cargar colecciones relacionadas
async function cargarReferencias() {

    [clientes, repartidores, envios] = await Promise.all([
        peticion("/clientes"),
        peticion("/repartidores"),
        peticion("/envios")
    ]);
}

// ==========================================
// 3. PANEL DE CONTROL
// ==========================================

async function mostrarInicio() {

    try {
        cambiarTitulo("Panel de control");

        await cargarReferencias();

        const pagos = await peticion("/pagos");

        const pendientes = envios.filter(
            e => e.estado === "Pendiente"
        ).length;

        const enRuta = envios.filter(
            e => e.estado === "En ruta"
        ).length;

        const entregados = envios.filter(
            e => e.estado === "Entregado"
        ).length;

        const cancelados = envios.filter(
            e => e.estado === "Cancelado"
        ).length;

        vista.innerHTML = `
            <div class="tarjetas">

                <div class="tarjeta">
                    <h3>Clientes</h3>
                    <strong>${clientes.length}</strong>
                </div>

                <div class="tarjeta">
                    <h3>Repartidores</h3>
                    <strong>${repartidores.length}</strong>
                </div>

                <div class="tarjeta">
                    <h3>Envíos</h3>
                    <strong>${envios.length}</strong>
                </div>

                <div class="tarjeta">
                    <h3>Pagos</h3>
                    <strong>${pagos.length}</strong>
                </div>

            </div>

            <div class="panel">

                <h2>Resumen de envíos</h2>

                <p>🟡 Pendientes: ${pendientes}</p>
                <p>🔵 En ruta: ${enRuta}</p>
                <p>🟢 Entregados: ${entregados}</p>
                <p>🔴 Cancelados: ${cancelados}</p>

            </div>

            <div class="panel">

                <h2>Bienvenido a RapidExpress</h2>

                <p>
                    Administra los envíos, repartidores y pagos
                    registrados en MongoDB Atlas.
                </p>

            </div>
        `;

    } catch (error) {
        mostrarMensaje(error.message, "error");
    }
}

// ==========================================
// 4. GENERAR TABLAS
// ==========================================

function generarTabla(columnas, filas) {

    let encabezado = "";
    let contenido = "";

    for (const columna of columnas) {
        encabezado += `<th>${escapar(columna)}</th>`;
    }

    for (const fila of filas) {

        contenido += "<tr>";

        for (const valor of fila) {
            contenido += `<td>${valor}</td>`;
        }

        contenido += "</tr>";
    }

    if (filas.length === 0) {
        contenido = `
            <tr>
                <td colspan="${columnas.length}">
                    No se encontraron registros.
                </td>
            </tr>
        `;
    }

    return `
        <div class="tabla-contenedor">
            <table>
                <thead>
                    <tr>${encabezado}</tr>
                </thead>

                <tbody>${contenido}</tbody>
            </table>
        </div>
    `;
}

// Generar botones de edición y eliminación
function botonesRegistro(id) {

    // Los identificadores deben ser ObjectId válidos
    if (!/^[a-f0-9]{24}$/i.test(id)) {
        return "";
    }

    return `
        <button class="btn-editar"
                onclick="editarRegistro('${id}')">
            Editar
        </button>

        <button class="btn-eliminar"
                onclick="eliminarRegistro('${id}')">
            Eliminar
        </button>
    `;
}

// ==========================================
// 5. MOSTRAR LOS TRES CRUD
// ==========================================

async function mostrarCRUD(coleccion) {

    try {
        coleccionActual = coleccion;

        cambiarTitulo("Gestión de " + nombres[coleccion]);

        await cargarReferencias();

        const registros = await peticion("/" + coleccion);

        let columnas = [];
        let filas = [];

        // Tabla de envíos
        if (coleccion === "envios") {

            columnas = [
                "Descripción",
                "Cliente",
                "Repartidor",
                "Departamento",
                "Dirección",
                "Estado",
                "Costo",
                "Fecha",
                "Acciones"
            ];

            filas = registros.map(e => [
                escapar(e.descripcion),
                escapar(nombreCliente(e.clienteId)),
                escapar(nombreRepartidor(e.repartidorId)),
                escapar(e.departamento),
                escapar(e.direccion),
                mostrarEstado(e.estado),
                moneda(e.costo),
                fecha(e.fecha),
                botonesRegistro(e._id)
            ]);
        }

        // Tabla de repartidores
        if (coleccion === "repartidores") {

            columnas = [
                "Nombre",
                "Teléfono",
                "Disponibilidad",
                "Zonas",
                "Acciones"
            ];

            filas = registros.map(r => [
                escapar(r.nombre),
                escapar(r.telefono),
                mostrarEstado(
                    r.disponible ? "Disponible" : "No disponible"
                ),
                escapar(r.zonas.join(", ")),
                botonesRegistro(r._id)
            ]);
        }

        // Tabla de pagos
        if (coleccion === "pagos") {

            columnas = [
                "Envío",
                "Monto",
                "Método de pago",
                "Estado",
                "Fecha",
                "Acciones"
            ];

            filas = registros.map(p => [
                escapar(nombreEnvio(p.envioId)),
                moneda(p.monto),
                escapar(p.metodoPago),
                mostrarEstado(p.estado),
                fecha(p.fecha),
                botonesRegistro(p._id)
            ]);
        }

        vista.innerHTML = `
            <div class="panel">

                <div class="barra-herramientas">

                    <h2>
                        ${nombres[coleccion]}
                        (${registros.length})
                    </h2>

                    <button class="btn-primario"
                            onclick="nuevoRegistro()">
                        + Nuevo registro
                    </button>

                </div>

                ${generarTabla(columnas, filas)}

            </div>
        `;

    } catch (error) {
        mostrarMensaje(error.message, "error");
    }
}

// ==========================================
// 6. GENERAR CAMPOS DE FORMULARIOS
// ==========================================

// Crear un campo input
function campoInput(
    nombre,
    etiqueta,
    tipo = "text",
    valor = "",
    obligatorio = true
) {

    return `
        <div class="campo">

            <label for="${nombre}">
                ${escapar(etiqueta)}
            </label>

            <input
                id="${nombre}"
                name="${nombre}"
                type="${tipo}"
                value="${escapar(valor)}"
                ${tipo === "number" ? 'min="0" step="0.01"' : ""}
                ${obligatorio ? "required" : ""}
            >

        </div>
    `;
}

// Crear un campo select
function campoSelect(
    nombre,
    etiqueta,
    opciones,
    valor = "",
    obligatorio = true
) {

    let contenido = `
        <option value="">
            Seleccione una opción
        </option>
    `;

    for (const opcion of opciones) {

        const seleccionado =
            String(opcion.valor) === String(valor)
                ? "selected"
                : "";

        contenido += `
            <option value="${escapar(opcion.valor)}"
                    ${seleccionado}>

                ${escapar(opcion.texto)}

            </option>
        `;
    }

    return `
        <div class="campo">

            <label for="${nombre}">
                ${escapar(etiqueta)}
            </label>

            <select id="${nombre}"
                    name="${nombre}"
                    ${obligatorio ? "required" : ""}>

                ${contenido}

            </select>

        </div>
    `;
}

// Convertir arreglo de textos en opciones
function opcionesTexto(arreglo) {

    return arreglo.map(valor => ({
        valor: valor,
        texto: valor
    }));
}

// ==========================================
// 7. FORMULARIOS DE LOS CRUD
// ==========================================

function generarFormulario(datos = {}) {

    let campos = "";

    // Formulario de envíos
    if (coleccionActual === "envios") {

        campos += campoSelect(
            "clienteId",
            "Cliente",
            clientes.map(c => ({
                valor: c._id,
                texto: c.nombre
            })),
            datos.clienteId
        );

        campos += campoSelect(
            "repartidorId",
            "Repartidor",
            repartidores.map(r => ({
                valor: r._id,
                texto: r.nombre
            })),
            datos.repartidorId
        );

        campos += campoSelect(
            "departamento",
            "Departamento",
            opcionesTexto(departamentos),
            datos.departamento
        );

        campos += campoInput(
            "direccion",
            "Dirección",
            "text",
            datos.direccion
        );

        campos += campoInput(
            "descripcion",
            "Descripción del envío",
            "text",
            datos.descripcion
        );

        campos += campoSelect(
            "estado",
            "Estado",
            opcionesTexto([
                "Pendiente",
                "En ruta",
                "Entregado",
                "Cancelado"
            ]),
            datos.estado || "Pendiente"
        );

        campos += campoInput(
            "costo",
            "Costo ($)",
            "number",
            datos.costo
        );
    }

    // Formulario de repartidores
    if (coleccionActual === "repartidores") {

        campos += campoInput(
            "nombre",
            "Nombre completo",
            "text",
            datos.nombre
        );

        campos += campoInput(
            "telefono",
            "Teléfono",
            "tel",
            datos.telefono
        );

        campos += campoSelect(
            "disponible",
            "Disponibilidad",
            [
                { valor: "true", texto: "Disponible" },
                { valor: "false", texto: "No disponible" }
            ],
            String(datos.disponible ?? true)
        );

        campos += campoInput(
            "zonas",
            "Zonas asignadas (separadas por comas)",
            "text",
            datos.zonas ? datos.zonas.join(", ") : ""
        );
    }

    // Formulario de pagos
    if (coleccionActual === "pagos") {

        campos += campoSelect(
            "envioId",
            "Envío",
            envios.map(e => ({
                valor: e._id,
                texto: e.descripcion + " - " + moneda(e.costo)
            })),
            datos.envioId
        );

        campos += campoInput(
            "monto",
            "Monto ($)",
            "number",
            datos.monto
        );

        campos += campoSelect(
            "metodoPago",
            "Método de pago",
            opcionesTexto([
                "Efectivo",
                "Tarjeta",
                "Transferencia"
            ]),
            datos.metodoPago
        );

        campos += campoSelect(
            "estado",
            "Estado del pago",
            opcionesTexto([
                "Pendiente",
                "En revisión",
                "Aprobado",
                "Rechazado"
            ]),
            datos.estado || "Pendiente"
        );
    }

    document.getElementById("camposFormulario").innerHTML =
        campos;
}

// ==========================================
// 8. CREAR REGISTROS
// ==========================================

async function nuevoRegistro() {

    try {
        await cargarReferencias();

        idEdicion = null;

        document.getElementById("tituloModal").textContent =
            "Nuevo registro - " + nombres[coleccionActual];

        generarFormulario();

        modal.showModal();

    } catch (error) {
        mostrarMensaje(error.message, "error");
    }
}

// ==========================================
// 9. EDITAR REGISTROS
// ==========================================

async function editarRegistro(id) {

    try {
        await cargarReferencias();

        const registro = await peticion(
            "/" + coleccionActual + "/" + id
        );

        idEdicion = id;

        document.getElementById("tituloModal").textContent =
            "Editar registro - " + nombres[coleccionActual];

        generarFormulario(registro);

        modal.showModal();

    } catch (error) {
        mostrarMensaje(error.message, "error");
    }
}

// ==========================================
// 10. GUARDAR REGISTROS
// ==========================================

formulario.addEventListener("submit", async function (evento) {

    evento.preventDefault();

    const datos = Object.fromEntries(
        new FormData(formulario)
    );

    // Convertir el costo a número
    if (coleccionActual === "envios") {
        datos.costo = Number(datos.costo);
    }

    // Convertir disponibilidad y zonas
    if (coleccionActual === "repartidores") {

        datos.disponible = datos.disponible === "true";

        datos.zonas = datos.zonas
            .split(",")
            .map(zona => zona.trim())
            .filter(zona => zona !== "");
    }

    // Convertir el monto a número
    if (coleccionActual === "pagos") {
        datos.monto = Number(datos.monto);
    }

    try {

        let resultado;

        if (idEdicion) {

            resultado = await peticion(
                "/" + coleccionActual + "/" + idEdicion,
                "PUT",
                datos
            );

        } else {

            resultado = await peticion(
                "/" + coleccionActual,
                "POST",
                datos
            );
        }

        cerrarModal();

        mostrarMensaje(resultado.mensaje);

        await mostrarCRUD(coleccionActual);

    } catch (error) {
        alert(error.message);
    }
});

// ==========================================
// 11. ELIMINAR REGISTROS
// ==========================================

async function eliminarRegistro(id) {

    const confirmar = confirm(
        "¿Está seguro de eliminar este registro?"
    );

    if (!confirmar) {
        return;
    }

    try {

        const resultado = await peticion(
            "/" + coleccionActual + "/" + id,
            "DELETE"
        );

        mostrarMensaje(resultado.mensaje);

        await mostrarCRUD(coleccionActual);

    } catch (error) {
        mostrarMensaje(error.message, "error");
    }
}

// Cerrar formulario modal
function cerrarModal() {
    modal.close();
    idEdicion = null;
}

// ==========================================
// 12. SECCIÓN DE CONSULTAS
// ==========================================

function mostrarConsultas() {

    cambiarTitulo("Consultas avanzadas");

    vista.innerHTML = `
        <div class="panel">

            <h2>Búsquedas de RapidExpress</h2>

            <div class="campo">

                <label>Seleccione una consulta</label>

                <select id="tipoConsulta"
                        onchange="mostrarFiltros()">

                    <option value="envios">
                        1. Envíos pendientes o en ruta
                    </option>

                    <option value="repartidores">
                        2. Repartidores por disponibilidad y zona
                    </option>

                    <option value="pagos">
                        3. Pagos por estado, monto y método
                    </option>

                    <option value="clientes-frecuentes">
                        4. Clientes con más envíos
                    </option>

                    <option value="repartidores-activos">
                        5. Repartidores con más entregas
                    </option>

                </select>

            </div>

            <form id="formConsulta">

                <div id="filtrosConsulta"
                     class="filtros">
                </div>

                <button type="submit"
                        class="btn-primario">
                    Ejecutar búsqueda
                </button>

            </form>

        </div>

        <div class="panel">

            <h2>Resultados</h2>

            <div id="resultadosConsulta">
                Seleccione los filtros y ejecute la búsqueda.
            </div>

        </div>
    `;

    document.getElementById("formConsulta")
        .addEventListener("submit", ejecutarConsulta);

    mostrarFiltros();
}

// ==========================================
// 13. FILTROS DE LAS CINCO CONSULTAS
// ==========================================

function mostrarFiltros() {

    const tipo = document.getElementById("tipoConsulta").value;

    let campos = "";

    // Consulta 1: Envíos
    if (tipo === "envios") {

        campos += campoSelect(
            "departamento",
            "Departamento",
            opcionesTexto(departamentos),
            "",
            false
        );

        campos += campoInput(
            "costoMin",
            "Costo mínimo ($)",
            "number",
            "",
            false
        );

        campos += campoInput(
            "costoMax",
            "Costo máximo ($)",
            "number",
            "",
            false
        );
    }

    // Consulta 2: Repartidores
    if (tipo === "repartidores") {

        campos += campoSelect(
            "disponible",
            "Disponibilidad",
            [
                { valor: "true", texto: "Disponible" },
                { valor: "false", texto: "No disponible" }
            ],
            "true"
        );

        campos += campoSelect(
            "zona",
            "Zona asignada",
            opcionesTexto(departamentos),
            "",
            false
        );
    }

    // Consulta 3: Pagos
    if (tipo === "pagos") {

        campos += campoSelect(
            "estado",
            "Estado",
            opcionesTexto([
                "Pendiente",
                "En revisión",
                "Aprobado",
                "Rechazado"
            ]),
            "En revisión"
        );

        campos += campoSelect(
            "metodoPago",
            "Método de pago",
            opcionesTexto([
                "Efectivo",
                "Tarjeta",
                "Transferencia"
            ]),
            "",
            false
        );

        campos += campoInput(
            "montoMin",
            "Monto mínimo ($)",
            "number",
            "",
            false
        );

        campos += campoInput(
            "montoMax",
            "Monto máximo ($)",
            "number",
            "",
            false
        );
    }

    // Consulta 4: Clientes frecuentes
    if (tipo === "clientes-frecuentes") {

        campos += campoInput(
            "minimo",
            "Cantidad mínima de envíos",
            "number",
            1
        );
    }

    // Consulta 5: Repartidores activos
    if (tipo === "repartidores-activos") {

        campos += campoInput(
            "minimo",
            "Cantidad mínima de entregas",
            "number",
            1
        );
    }

    document.getElementById("filtrosConsulta").innerHTML =
        campos;

    document.getElementById("resultadosConsulta").textContent =
        "Ejecute la búsqueda para visualizar los resultados.";
}

// ==========================================
// 14. EJECUTAR CONSULTAS
// ==========================================

async function ejecutarConsulta(evento) {

    evento.preventDefault();

    const tipo = document.getElementById("tipoConsulta").value;

    const datos = new FormData(evento.target);

    const parametros = new URLSearchParams();

    // Agregar únicamente los filtros completados
    for (const [clave, valor] of datos.entries()) {

        if (valor !== "") {
            parametros.append(clave, valor);
        }
    }

    try {

        await cargarReferencias();

        const resultados = await peticion(
            "/busquedas/" + tipo + "?" + parametros.toString()
        );

        mostrarResultados(tipo, resultados);

    } catch (error) {
        mostrarMensaje(error.message, "error");
    }
}

// ==========================================
// 15. MOSTRAR RESULTADOS DE LAS CONSULTAS
// ==========================================

function mostrarResultados(tipo, registros) {

    let columnas = [];
    let filas = [];

    // Consulta 1
    if (tipo === "envios") {

        columnas = [
            "Descripción",
            "Cliente",
            "Departamento",
            "Estado",
            "Costo"
        ];

        filas = registros.map(e => [
            escapar(e.descripcion),
            escapar(nombreCliente(e.clienteId)),
            escapar(e.departamento),
            mostrarEstado(e.estado),
            moneda(e.costo)
        ]);
    }

    // Consulta 2
    if (tipo === "repartidores") {

        columnas = [
            "Nombre",
            "Teléfono",
            "Disponibilidad",
            "Zonas"
        ];

        filas = registros.map(r => [
            escapar(r.nombre),
            escapar(r.telefono),
            mostrarEstado(
                r.disponible ? "Disponible" : "No disponible"
            ),
            escapar(r.zonas.join(", "))
        ]);
    }

    // Consulta 3
    if (tipo === "pagos") {

        columnas = [
            "Envío",
            "Monto",
            "Método de pago",
            "Estado"
        ];

        filas = registros.map(p => [
            escapar(nombreEnvio(p.envioId)),
            moneda(p.monto),
            escapar(p.metodoPago),
            mostrarEstado(p.estado)
        ]);
    }

    // Consulta 4
    if (tipo === "clientes-frecuentes") {

        columnas = [
            "Cliente",
            "Departamento",
            "Total de envíos",
            "Costo acumulado"
        ];

        filas = registros.map(c => [
            escapar(c.nombre),
            escapar(c.departamento),
            escapar(c.totalEnvios),
            moneda(c.costoAcumulado)
        ]);
    }

    // Consulta 5
    if (tipo === "repartidores-activos") {

        columnas = [
            "Repartidor",
            "Zonas",
            "Disponibilidad",
            "Total de entregas"
        ];

        filas = registros.map(r => [
            escapar(r.nombre),
            escapar(r.zonas.join(", ")),
            mostrarEstado(
                r.disponible ? "Disponible" : "No disponible"
            ),
            escapar(r.totalEntregas)
        ]);
    }

    document.getElementById("resultadosConsulta").innerHTML = `
        <p>
            <strong>
                ${registros.length} registros encontrados
            </strong>
        </p>

        ${generarTabla(columnas, filas)}
    `;
}

// ==========================================
// 16. INICIAR LA APLICACIÓN
// ==========================================

mostrarInicio();
