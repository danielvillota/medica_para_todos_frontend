import { useState, useEffect } from "react";
import './AporteLista.css'
import toast from "react-hot-toast";

const API_URL = "http://127.0.0.1:8000/api";

interface Aporte {
    id: number;
    fecha_recibo: string;
    recibo: string;
    abono: string;
    id_afiliacion: number;
    id_asesor: number;
    id_usuario: number;
}

interface RespuestaAportes{
    message:string;
    tota_abonos:number;
    saldo_actual:number;
    data:Aporte[];
}

interface Props{
    idAfiliacion:number;
    onEditar: (aporte: Aporte) => void;
}

function AporteLista({ idAfiliacion, onEditar }: Props){
    const [aportes, setAportes]=useState<Aporte[]>([]);
    const [totalAbono, setTotalAbono]=useState<number>(0);
    const [saldoActual, setSaldoActual]=useState<number>(0);
    const [cargando, setCargando]=useState(true);
    const [error, setError]=useState("");

    const eliminarAporte = async (aporte: Aporte) => {

        const confirmar = window.confirm(
            `¿Estás seguro de eliminar el aporte con recibo ${aporte.recibo}?`
        );

        if (!confirmar) return;

        try {
            const token = localStorage.getItem("access_token");

            const respuesta = await fetch(
                `${API_URL}/aportes/${aporte.id}/`,
                {
                    method: "DELETE",
                    headers: {
                        ...(token
                            ? { Authorization: `Bearer ${token}` }
                            : {}),
                    },
                }
            );

            const resultado = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    resultado.message || "No se pudo eliminar el aporte."
                );
            }

            // Quitar el aporte de la tabla
            setAportes((prev) =>
                prev.filter((item) => item.id !== aporte.id)
            );

            // Actualizar los totales
            setTotalAbono((prev) => prev - Number(aporte.abono));

            setSaldoActual((prev) => prev + Number(aporte.abono));

            toast.success(resultado.message || "Aporte eliminado exitosamente.");

        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Ocurrió un error al eliminar el aporte."
            );
        }
    };

    useEffect(()=>{
        const obtenerAportes=async()=>{
            setCargando(true);
            setError("");
            try{
                const token = localStorage.getItem("access_token");
                const respuesta=await fetch(
                    `${API_URL}/aportes/afiliacion/${idAfiliacion}/`,
                    {
                        headers: {
                            ...(token
                                ? { Authorization: `Bearer ${token}` }
                                : {}),
                        },
                    }
                );
                const resultado:RespuestaAportes=await respuesta.json();
                if(!respuesta.ok){
                    throw new Error(
                        resultado.message || "No se pudieron consultar los aportes."
                    );
                }
                setAportes(resultado.data);
                setTotalAbono(resultado.tota_abonos);
                setSaldoActual(resultado.saldo_actual);
            }catch(error){
                setError(
                    error instanceof Error
                        ? error.message
                        : "Ocurrió un error al consultar los aportes."
                );
            }finally{
                setCargando(false);
            }
        };
        obtenerAportes();
    }, [idAfiliacion])

    const formatoMoneda = (valor: number) => {
        return new Intl.NumberFormat("es-CO", {
            style: "currency",
            currency: "COP",
            minimumFractionDigits: 2,
        }).format(valor);
    };

    return(
        <>
            <div className="aporte-lista">
                <h3 className="titulo-seccion">
                    Aportes de la afiliación
                </h3>
                
                {cargando ? (
                    <p>Cargando aportes...</p>

                ) : error ? (
                    <p className="mensaje-error">{error}</p>

                ) : (
                    <>
                        {/* Resumen de aportes */}
                        <div className="resumen-aportes">

                            <div className="resumen-aporte-item">
                                <span>Total de abonos</span>
                                <strong>{formatoMoneda(totalAbono)}</strong>
                            </div>

                            <div className="resumen-aporte-item">
                                <span>Saldo actual</span>
                                <strong>{formatoMoneda(saldoActual)}</strong>
                            </div>

                        </div>

                        {/* Tabla de aportes */}
                        {aportes.length === 0 ? (
                            <p>
                                Esta afiliación todavía no tiene aportes registrados.
                            </p>
                        ) : (
                            <div className="tabla-aportes-contenedor">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Fecha del recibo</th>
                                            <th>N° Recibo</th>
                                            <th>Valor del abono</th>
                                            <th>Acciones</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {aportes.map((aporte) => (
                                            <tr key={aporte.id}>
                                                <td>{aporte.fecha_recibo}</td>
                                                <td>{aporte.recibo}</td>
                                                <td>{formatoMoneda(Number(aporte.abono))}</td>
                                                <td>
                                                    <button
                                                        type="button"
                                                        className="btn-modificar-aporte"
                                                        onClick={() => onEditar(aporte)}
                                                    >
                                                        Modificar
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn-eliminar-aporte"
                                                        onClick={() => eliminarAporte(aporte)}
                                                    >
                                                        Eliminar
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </>
                )}
            </div>
        </>
    )
}
export default AporteLista