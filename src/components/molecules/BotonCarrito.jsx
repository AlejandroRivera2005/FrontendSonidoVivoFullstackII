import { toast } from "react-toastify";
import { useLocation, useNavigate } from "react-router-dom";
import { useSesion } from "../../context/SesionContext";
import { obtenerMensajeError } from "../../service/api";
import { useCart } from "../../context/CarritoContext";
import Boton from "../atoms/boton/Boton";

function BotonCarrito(props) {
  const carrito = useCart();
  const sesion = useSesion();
  const navigate = useNavigate();
  const location = useLocation();
  const producto = props.producto;
  if (!producto) return null;

  const estado = carrito.estadoProducto(producto);
  const nombre = producto.nombre ?? producto.titulo ?? "producto";
  const agotado = Boolean(estado.motivo);
  const texto = estado.motivo || (sesion.usuario ? "Añadir al carrito" : "Inicia sesión para añadir");

  async function agregar() {
    if (!sesion.usuario) {
      navigate('/login', { state: { desde: location.pathname } });
      return;
    }
    try {
      if (await carrito.add(producto)) toast.success(`${nombre} añadido al carrito.`);
    } catch (error) {
      toast.error(obtenerMensajeError(error));
    }
  }

  return (
    <div className="carrito-compra">
      <Boton
        type="button"
        variant="custom"
        className="carrito-compra__boton"
        disabled={agotado}
        aria-label={`${texto}: ${nombre}`}
        onClick={agregar}
      >
        <svg className="carrito-compra__icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="M2 3h2l2.4 12.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L21 7H5" />
          <path d="M13 9v5m-2.5-2.5h5" />
          <circle cx="9" cy="21" r="1" />
          <circle cx="18" cy="21" r="1" />
        </svg>
        <span>{texto}</span>
      </Boton>
      <span className="carrito-compra__estado" role="status" aria-live="polite" aria-atomic="true">
        {estado.cantidad > 0 ? `${estado.cantidad} ${estado.cantidad === 1 ? "unidad" : "unidades"} en tu carrito` : ""}
      </span>
    </div>
  );
}

export default BotonCarrito;