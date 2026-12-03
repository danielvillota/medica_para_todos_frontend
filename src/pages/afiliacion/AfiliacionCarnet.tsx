
import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import "./AfiliacionCarnet.css";
import { toPng } from "html-to-image";

const API_URL = "http://127.0.0.1:8000/api";

interface Beneficiario {
    nombre: string;
}

interface DatosCarnet {
    id: number;
    contrato: string;
    fecha_fin: string;
    nombre_titular: string;
    codigo_asesor: string;
    beneficiarios: Beneficiario[];
}

interface RespuestaCarnet {
    message: string;
    data: DatosCarnet;
}

function AfiliacionCarnet() {
    const { id } = useParams<{ id: string }>();

    const [carnet, setCarnet] = useState<DatosCarnet | null>(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");
    const carnetRef = useRef<HTMLDivElement>(null);

    
    useEffect(() => {
        if (!id) return;

        const obtenerCarnet = async () => {
            try {
                const token = localStorage.getItem("access_token");

                const respuesta = await fetch(
                    `${API_URL}/afiliaciones/${id}/carnet/`,
                    {
                        headers: {
                            ...(token
                                ? { Authorization: `Bearer ${token}` }
                                : {}),
                        },
                    }
                );

                const resultado: RespuestaCarnet = await respuesta.json();

                if (!respuesta.ok) {
                    throw new Error(
                        resultado.message || "No se pudo consultar el carnet."
                    );
                }

                setCarnet(resultado.data);

            } catch (error) {
                const mensaje = error instanceof Error
                    ? error.message
                    : "Ocurrió un error al consultar el carnet.";

                setError(mensaje);
                toast.error(mensaje);

            } finally {
                setCargando(false);
            }
        };

        obtenerCarnet();

    }, [id]);


    const descargarCarnet = async () => {
        if (!carnetRef.current) return;

        try {
            const imagen = await toPng(carnetRef.current, {
                cacheBust: true,
                pixelRatio: 3,
            });

            const enlace = document.createElement("a");

            enlace.href = imagen;
            enlace.download = `contrato-${carnet?.contrato}.png`;

            enlace.click();

            toast.success("Carnet descargado exitosamente");

        } catch (error) {
            console.error("Error al generar la imagen:", error);
            toast.error("No se pudo descargar el carnet");
        }
    };

    if (!id) {
        return (
            <p className="mensaje-error">
                No se recibió el identificador de la afiliación.
            </p>
        );
    }

    if (cargando) {
        return <p>Cargando carnet...</p>;
    }

    if (error || !carnet) {
        return (
            <p className="mensaje-error">
                {error || "No se encontraron datos."}
            </p>
        );
    }

    return (
        <div className="vista-carnet">

            <div className="acciones-carnet no-imprimir">

                <button
                    type="button"
                    onClick={descargarCarnet}
                    className="btn-imprimir-carnet"
                >
                    Descargar carnet
                </button>
            </div>

            <div className="carnet-contenedor" ref={carnetRef}>

                {/* CARA FRONTAL */}
                <div className="carnet carnet-frente">

                    <div className="datos-carnet">

                        <p className="nombre-titular">
                            TIT: {carnet.nombre_titular}
                        </p>

                        <ul className="beneficiarios-carnet">
                            {carnet.beneficiarios.length > 0 ? (
                                carnet.beneficiarios.map((beneficiario, index) => (
                                    <li key={index}>
                                        {beneficiario.nombre}
                                    </li>
                                ))
                            ) : (
                                <li>Sin beneficiarios registrados</li>
                            )}
                        </ul>

                    </div>

                    <div className="pie-carnet">

                        <span>
                            Suscriptor: <strong>{carnet.contrato}</strong>
                        </span>

                        <span>
                            Código: <strong>{carnet.codigo_asesor}</strong>
                        </span>

                        <span>
                            Vence: <strong>{carnet.fecha_fin}</strong>
                        </span>

                    </div>
                </div>

                {/* CARA POSTERIOR */}
                <div className="carnet carnet-reverso">
                    {/* Aquí puedes agregar los datos del reverso posteriormente */}
                </div>

            </div>
        </div>
    );
}

export default AfiliacionCarnet;
