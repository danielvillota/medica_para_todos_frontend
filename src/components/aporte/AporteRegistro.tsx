
import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import "./AporteRegistro.css";

const API_URL = "http://127.0.0.1:8000/api";

interface Asesor {
    id: number;
    nombre: string;
}

interface Aporte {
    id: number;
    fecha_recibo: string;
    recibo: string;
    abono: string;
    id_afiliacion: number;
    id_asesor: number;
    id_usuario: number;
}

interface Props {
    idAfiliacion: number;
    onRegistrado?: () => void;
    aporteEditar?: Aporte | null;
    onCancelar?: () => void;
}

interface RespuestaAsesores {
    message: string;
    data: Asesor[];
}

interface RespuestaRegistro {
    message?: string;
    errors?: Record<string, string[]>;
    error?: Record<string, string[]>;
}

function AporteRegistro({ idAfiliacion, onRegistrado, aporteEditar, onCancelar}: Props) {
    const [fechaRecibo, setFechaRecibo] = useState(aporteEditar?.fecha_recibo || "");
    const [recibo, setRecibo] = useState(aporteEditar?.recibo || "");
    const [abono, setAbono] = useState(aporteEditar?.abono || "");
    const [idAsesor, setIdAsesor] = useState(aporteEditar ? String(aporteEditar.id_asesor) : "");

    const [asesores, setAsesores] = useState<Asesor[]>([]);
    const [cargandoAsesores, setCargandoAsesores] = useState(true);
    const [guardando, setGuardando] = useState(false);

    // Consultar los asesores disponibles
    useEffect(() => {
        const obtenerAsesores = async () => {
            try {
                const token = localStorage.getItem("access_token");

                const respuesta = await fetch(`${API_URL}/asesores/`, {
                    headers: {
                        ...(token
                            ? { Authorization: `Bearer ${token}` }
                            : {}),
                    },
                });

                const resultado: RespuestaAsesores = await respuesta.json();

                if (!respuesta.ok) {
                    throw new Error(
                        resultado.message || "No se pudieron consultar los asesores."
                    );
                }

                setAsesores(resultado.data);
            } catch (error) {
                toast.error(
                    error instanceof Error
                        ? error.message
                        : "Error al consultar los asesores."
                );
            } finally {
                setCargandoAsesores(false);
            }
        };

        obtenerAsesores();
    }, []);


    // Registrar el aporte
    const registrarAporte = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!idAsesor) {
            toast.error("Debes seleccionar un asesor.");
            return;
        }

        setGuardando(true);

        try {
            const token = localStorage.getItem("access_token");

            const datosAporte = {
                fecha_recibo: fechaRecibo,
                recibo: recibo.trim(),
                abono: abono,
                id_afiliacion: idAfiliacion,
                id_asesor: Number(idAsesor),
            };

            const respuesta = await fetch(
                aporteEditar
                    ? `${API_URL}/aportes/${aporteEditar.id}/`
                    : `${API_URL}/aportes/`,
                {
                    method: aporteEditar ? "PATCH" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        ...(token
                            ? { Authorization: `Bearer ${token}` }
                            : {}),
                    },
                    body: JSON.stringify(datosAporte),
                }
            );

            const resultado: RespuestaRegistro = await respuesta.json();

            if (!respuesta.ok) {
                const errores = resultado.errors || resultado.error;

                if (errores) {
                    const mensajes = Object.entries(errores)
                        .map(([campo, mensajes]) => `${campo}: ${mensajes.join(", ")}`)
                        .join("\n");

                    throw new Error(mensajes);
                }

                throw new Error(
                    resultado.message || "No se pudo registrar el aporte."
                );
            }

            toast.success(resultado.message || "Aporte registrado exitosamente.");

            // Limpiar el formulario
            setFechaRecibo("");
            setRecibo("");
            setAbono("");
            setIdAsesor("");

            // Avisar al componente padre que se registró un aporte
            onRegistrado?.();

        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Ocurrió un error al registrar el aporte."
            );
        } finally {
            setGuardando(false);
        }
    };

    return (
        <div className="aporte-registro">
            <h3 className="titulo-seccion"> {aporteEditar ? "Modificar aporte" : "Registrar aporte"}</h3>

            <form onSubmit={registrarAporte}>
                <div className="aporte-form-grid">

                    <div className="campo-aporte">
                        <label htmlFor="fechaRecibo">Fecha del recibo</label>
                        <input
                            type="date"
                            id="fechaRecibo"
                            value={fechaRecibo}
                            onChange={(e) => setFechaRecibo(e.target.value)}
                            required
                        />
                    </div>

                    <div className="campo-aporte">
                        <label htmlFor="recibo">Número de recibo</label>
                        <input
                            type="text"
                            id="recibo"
                            value={recibo}
                            onChange={(e) => setRecibo(e.target.value)}
                            placeholder="Ingrese el número de recibo"
                            maxLength={20}
                            required
                        />
                    </div>

                    <div className="campo-aporte">
                        <label htmlFor="abono">Valor del abono</label>
                        <input
                            type="number"
                            id="abono"
                            value={abono}
                            onChange={(e) => setAbono(e.target.value)}
                            placeholder="Ingrese el valor"
                            min="0.01"
                            step="0.01"
                            required
                        />
                    </div>

                    <div className="campo-aporte">
                        <label htmlFor="asesor">Asesor</label>
                        <select
                            id="asesor"
                            value={idAsesor}
                            onChange={(e) => setIdAsesor(e.target.value)}
                            required
                            disabled={cargandoAsesores}
                        >
                            <option value="">
                                {cargandoAsesores
                                    ? "Cargando asesores..."
                                    : "Seleccione un asesor"}
                            </option>

                            {asesores.map((asesor) => (
                                <option key={asesor.id} value={asesor.id}>
                                    {asesor.nombre}
                                </option>
                            ))}
                        </select>
                    </div>

                </div>

                <button type="submit" disabled={guardando || cargandoAsesores}>
                    {guardando? "Guardando...": aporteEditar? "Actualizar aporte": "Registrar aporte"}
                </button>
                {aporteEditar && (
                    <button
                        type="button"
                        onClick={onCancelar}
                        disabled={guardando}
                        className="btn-cancelar-aporte"
                    >
                        Cancelar
                    </button>
                )}
            </form>
        </div>
    );
}

export default AporteRegistro;
