
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import "./AfiliacionReporte.css";

const API_URL = "http://127.0.0.1:8000/api";

interface Asesor {
    id: number;
    nombre: string;
    codigo: string;
}

interface Departamento {
    id: number;
    nombre: string;
}

interface Municipio {
    id: number;
    nombre: string;
}

interface Afiliacion {
    nombre_titular: string;
    celular: string | null;
    nombre_asesor: string;
    municipio: string;
    direccion: string;
    fecha_fin: string;
    saldo: string;
}

interface RespuestaLista {
    count: number;
    total_pages: number;
    next: string | null;
    previous: string | null;
    results: Afiliacion[];
}

interface RespuestaCatalogo<T> {
    message: string;
    data: T[];
}

function AfiliacionReporte() {

    // Datos de la tabla
    const [afiliaciones, setAfiliaciones] = useState<Afiliacion[]>([]);
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState("");

    // Catálogos
    const [asesores, setAsesores] = useState<Asesor[]>([]);
    const [departamentos, setDepartamentos] = useState<Departamento[]>([]);
    const [municipios, setMunicipios] = useState<Municipio[]>([]);

    // Filtros
    const [idAsesor, setIdAsesor] = useState("");
    const [idDepartamento, setIdDepartamento] = useState("");
    const [idMunicipio, setIdMunicipio] = useState("");
    const [estado, setEstado] = useState("");
    const [fechaInicio, setFechaInicio] = useState("");
    const [fechaFin, setFechaFin] = useState("");

    // Paginación
    const [pagina, setPagina] = useState(1);
    const [totalPaginas, setTotalPaginas] = useState(1);
    const [totalRegistros, setTotalRegistros] = useState(0);

    const obtenerToken = () => localStorage.getItem("access_token");

    // Cargar asesores y departamentos
    useEffect(() => {
        const cargarCatalogos = async () => {
            try {
                const token = obtenerToken();

                const [respuestaAsesores, respuestaDepartamentos] =
                    await Promise.all([
                        fetch(`${API_URL}/asesores/`, {
                            headers: {
                                ...(token ? { Authorization: `Bearer ${token}` } : {}),
                            },
                        }),
                        fetch(`${API_URL}/ubicaciones/`, {
                            headers: {
                                ...(token ? { Authorization: `Bearer ${token}` } : {}),
                            },
                        }),
                    ]);

                if (!respuestaAsesores.ok || !respuestaDepartamentos.ok) {
                    throw new Error("No se pudieron cargar los filtros.");
                }

                const resultadoAsesores: RespuestaCatalogo<Asesor> =
                    await respuestaAsesores.json();

                const resultadoDepartamentos: RespuestaCatalogo<Departamento> =
                    await respuestaDepartamentos.json();

                setAsesores(resultadoAsesores.data);
                setDepartamentos(resultadoDepartamentos.data);

            } catch (error) {
                const mensaje = error instanceof Error
                    ? error.message
                    : "Error al cargar los filtros.";

                toast.error(mensaje);
            }
        };

        cargarCatalogos();
    }, []);

    // Cargar municipios según el departamento
    useEffect(() => {
        if (!idDepartamento) return;

        const cargarMunicipios = async () => {
            try {
                const token = obtenerToken();

                const respuesta = await fetch(
                    `${API_URL}/ubicaciones/${idDepartamento}/`,
                    {
                        headers: {
                            ...(token ? { Authorization: `Bearer ${token}` } : {}),
                        },
                    }
                );

                if (!respuesta.ok) {
                    throw new Error("No se pudieron cargar los municipios.");
                }

                const resultado: RespuestaCatalogo<Municipio> =
                    await respuesta.json();

                setMunicipios(resultado.data);

            } catch (error) {
                const mensaje = error instanceof Error
                    ? error.message
                    : "Error al cargar municipios.";

                toast.error(mensaje);
            }
        };

        cargarMunicipios();
    }, [idDepartamento]);

    // Construir parámetros de búsqueda
    const construirParametros = (incluirPagina = true) => {
        const parametros = new URLSearchParams();

        if (incluirPagina) {
            parametros.append("page", String(pagina));
        }

        if (idAsesor) parametros.append("asesor", idAsesor);
        if (idDepartamento) parametros.append("departamento", idDepartamento);
        if (idMunicipio) parametros.append("municipio", idMunicipio);
        if (estado) parametros.append("estado", estado);
        if (fechaInicio) parametros.append("fecha_inicio", fechaInicio);
        if (fechaFin) parametros.append("fecha_fin", fechaFin);

        return parametros;
    };

    // Consultar afiliaciones
    useEffect(() => {
        const obtenerAfiliaciones = async () => {
            try {
                setCargando(true);
                setError("");

                const token = obtenerToken();
                const parametros = construirParametros();

                const respuesta = await fetch(
                    `${API_URL}/afiliaciones/reporte/?${parametros.toString()}`,
                    {
                        headers: {
                            ...(token ? { Authorization: `Bearer ${token}` } : {}),
                        },
                    }
                );

                if (!respuesta.ok) {
                    throw new Error("No se pudieron consultar las afiliaciones.");
                }

                const resultado: RespuestaLista = await respuesta.json();

                setAfiliaciones(resultado.results);
                setTotalPaginas(resultado.total_pages);
                setTotalRegistros(resultado.count);

            } catch (error) {
                const mensaje = error instanceof Error
                    ? error.message
                    : "Error al consultar afiliaciones.";

                setError(mensaje);
                toast.error(mensaje);

            } finally {
                setCargando(false);
            }
        };

        obtenerAfiliaciones();

    }, [
        pagina,
        idAsesor,
        idDepartamento,
        idMunicipio,
        estado,
        fechaInicio,
        fechaFin,
    ]);

    // Cambiar departamento
    const cambiarDepartamento = (valor: string) => {
        setIdDepartamento(valor);
        setIdMunicipio("");
        setMunicipios([]);
        setPagina(1);
    };

    // Limpiar filtros
    const limpiarFiltros = () => {
        setIdAsesor("");
        setIdDepartamento("");
        setIdMunicipio("");
        setEstado("");
        setFechaInicio("");
        setFechaFin("");
        setMunicipios([]);
        setPagina(1);
    };

    // Descargar reporte PDF
    const descargarReporte = async () => {
        try {
            const token = obtenerToken();
            const parametros = construirParametros(false);

            const respuesta = await fetch(
                `${API_URL}/afiliaciones/reporte/pdf/?${parametros.toString()}`,
                {
                    headers: {
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    },
                }
            );

            if (!respuesta.ok) {
                throw new Error("No se pudo descargar el reporte.");
            }

            const archivo = await respuesta.blob();
            const url = window.URL.createObjectURL(archivo);

            const enlace = document.createElement("a");
            enlace.href = url;
            enlace.download = "reporte-afiliaciones.pdf";

            document.body.appendChild(enlace);
            enlace.click();

            enlace.remove();
            window.URL.revokeObjectURL(url);

            toast.success("Reporte descargado correctamente.");

        } catch (error) {
            const mensaje = error instanceof Error
                ? error.message
                : "Error al descargar el reporte.";

            toast.error(mensaje);
        }
    };

    return (
        <div className="afiliacion-reporte">

            <div className="reporte-encabezado">
                <h2>Reporte de afiliaciones</h2>

                <button
                    type="button"
                    className="btn-descargar-reporte"
                    onClick={descargarReporte}
                >
                    Descargar reporte PDF
                </button>
            </div>

            {/* FILTROS */}
            <div className="filtros-reporte">

                <div className="campo-filtro">
                    <label>Asesor</label>
                    <select
                        value={idAsesor}
                        onChange={(e) => {
                            setIdAsesor(e.target.value);
                            setPagina(1);
                        }}
                    >
                        <option value="">Todos los asesores</option>
                        {asesores.map((asesor) => (
                            <option key={asesor.id} value={asesor.id}>
                                {asesor.nombre}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="campo-filtro">
                    <label>Departamento</label>
                    <select
                        value={idDepartamento}
                        onChange={(e) => cambiarDepartamento(e.target.value)}
                    >
                        <option value="">Todos los departamentos</option>
                        {departamentos.map((departamento) => (
                            <option key={departamento.id} value={departamento.id}>
                                {departamento.nombre}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="campo-filtro">
                    <label>Municipio</label>
                    <select
                        value={idMunicipio}
                        onChange={(e) => {
                            setIdMunicipio(e.target.value);
                            setPagina(1);
                        }}
                        disabled={!idDepartamento}
                    >
                        <option value="">Todos los municipios</option>
                        {municipios.map((municipio) => (
                            <option key={municipio.id} value={municipio.id}>
                                {municipio.nombre}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="campo-filtro">
                    <label>Estado</label>
                    <select
                        value={estado}
                        onChange={(e) => {
                            setEstado(e.target.value);
                            setPagina(1);
                        }}
                    >
                        <option value="">Todos los estados</option>
                        <option value="vigente">Vigente</option>
                        <option value="vencida">Vencida</option>
                    </select>
                </div>

                <div className="campo-filtro">
                    <label>Fecha inicio</label>
                    <input
                        type="date"
                        value={fechaInicio}
                        onChange={(e) => {
                            setFechaInicio(e.target.value);
                            setPagina(1);
                        }}
                    />
                </div>

                <div className="campo-filtro">
                    <label>Fecha fin</label>
                    <input
                        type="date"
                        value={fechaFin}
                        onChange={(e) => {
                            setFechaFin(e.target.value);
                            setPagina(1);
                        }}
                    />
                </div>

                <div className="campo-filtro filtro-limpiar">
                    <label>Acciones</label>
                    <button
                        type="button"
                        onClick={limpiarFiltros}
                        className="btn-limpiar-filtros"
                    >
                        Limpiar filtros
                    </button>
                </div>

            </div>

            {/* TABLA */}
            <div className="tabla-reporte-contenedor">

                <table className="tabla-reporte">
                    <thead>
                        <tr>
                            <th>Titular</th>
                            <th>Celular</th>
                            <th>Asesor</th>
                            <th>Municipio</th>
                            <th>Dirección</th>
                            <th>Fecha vencimiento</th>
                            <th>Saldo</th>
                        </tr>
                    </thead>

                    <tbody>
                        {cargando ? (
                            <tr>
                                <td colSpan={7}>Cargando afiliaciones...</td>
                            </tr>
                        ) : error ? (
                            <tr>
                                <td colSpan={7}>{error}</td>
                            </tr>
                        ) : afiliaciones.length > 0 ? (
                            afiliaciones.map((afiliacion, index) => (
                                <tr key={`${afiliacion.nombre_titular}-${index}`}>
                                    <td>{afiliacion.nombre_titular}</td>
                                    <td>{afiliacion.celular || "No registrado"}</td>
                                    <td>{afiliacion.nombre_asesor}</td>
                                    <td>{afiliacion.municipio}</td>
                                    <td>{afiliacion.direccion}</td>
                                    <td>{afiliacion.fecha_fin}</td>
                                    <td>
                                        {Number(afiliacion.saldo).toLocaleString("es-CO", {
                                            style: "currency",
                                            currency: "COP",
                                        })}
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={7}>
                                    No se encontraron afiliaciones.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>

            </div>

            {/* PAGINACIÓN */}
            <div className="reporte-paginacion">

                <span>
                    Total de registros: {totalRegistros}
                </span>

                <div className="botones-paginacion">

                    <button
                        type="button"
                        disabled={pagina <= 1 || cargando}
                        onClick={() => setPagina((actual) => actual - 1)}
                    >
                        Anterior
                    </button>

                    <span>
                        Página {pagina} de {totalPaginas}
                    </span>

                    <button
                        type="button"
                        disabled={pagina >= totalPaginas || cargando}
                        onClick={() => setPagina((actual) => actual + 1)}
                    >
                        Siguiente
                    </button>

                </div>
            </div>

        </div>
    );
}

export default AfiliacionReporte;
