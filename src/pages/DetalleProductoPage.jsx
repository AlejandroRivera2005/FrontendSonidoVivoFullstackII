import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Container, Row, Col } from "react-bootstrap";
import BotonCarrito from "../components/molecules/BotonCarrito";
import Boton from "../components/atoms/boton/Boton";
import { Precio } from "../components/atoms/precio/Precio";
import { obtenerProducto } from "../service/productoService";
import { useCart } from "../context/CarritoContext";
import { useTituloPagina } from "../hooks/useTituloPagina";
import imagenRespaldo from "../assets/hero.png";
import { obtenerMensajeError } from "../service/api";

function DetalleProductoPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const carrito = useCart();

  const [estado, setEstado] = useState({ id: null, producto: null, cargando: true, error: null });
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setEstado({ id, producto: null, cargando: true, error: null });
    obtenerProducto(id, controller.signal).then((producto) => {
      if (!controller.signal.aborted) setEstado({ id, producto, cargando: false, error: null });
    }).catch((error) => {
      if (!controller.signal.aborted) setEstado({ id, producto: null, cargando: false, error: error.response?.status === 404 ? null : error });
    });
    return () => controller.abort();
  }, [id, intento]);
  const { producto, cargando, error } = estado.id === id ? estado : { producto: null, cargando: true, error: null };
  useTituloPagina(cargando ? "Cargando producto" : error ? "Error de catálogo" : producto ? producto.nombre : "Producto no encontrado");

  if (cargando || error) {
    return (
      <Container fluid className="py-4">
        {cargando ? <p role="status">Cargando producto...</p> : (
          <div role="alert">
            <p>{obtenerMensajeError(error)}</p>
            <Boton label="Reintentar" onClick={() => setIntento((valor) => valor + 1)} />
          </div>
        )}
      </Container>
    );
  }

  if (!producto) {
    return (
      <Container fluid className="py-4">
        <h1 className="fw-bold">Producto no encontrado</h1>
        <p className="text-muted">
          El producto que buscas no existe o ya no está disponible.
        </p>
        <Boton
          label="Volver al catálogo"
          variant="primary"
          onClick={() => navigate("/catalogo")}
        />
      </Container>
    );
  }

  const { nombre, descripcion, categoria, imagen, precio, precioAnterior, stock } =
    producto;
  const tieneStock = typeof stock === "number";
  const sinStock = stock === 0;
  const enOferta = typeof precioAnterior === "number" && precioAnterior > precio;

  const volver = () => navigate("/catalogo");

  return (
    <Container fluid className="py-4">
      <Row className="mb-3">
        <Col xs={12}>
          <Boton
            className="volver-catalogo-btn"
            label="← Volver al catálogo"
            variant="text"
            onClick={volver}
          />
        </Col>
      </Row>

      <Row className="g-4">
        <Col xs={12} lg={6}>
          <div className="p-4 border rounded bg-white shadow-sm text-center">
            <img
              src={imagen || imagenRespaldo}
              onError={(evento) => {
                if (evento.currentTarget.src !== new URL(imagenRespaldo, window.location.href).href) evento.currentTarget.src = imagenRespaldo;
              }}
              alt={nombre}
              className="img-fluid detalle-imagen"
            />
          </div>
        </Col>

        <Col xs={12} lg={6}>
          <div className="mb-2 d-flex gap-2 flex-wrap">
            {categoria && <span className="badge text-bg-secondary">{categoria}</span>}
            {enOferta && <span className="badge text-bg-danger">Oferta</span>}
          </div>

          <h1 className="fw-bold h2">{nombre}</h1>

          <div className="fs-4">
            <Precio
              valor={typeof precio === "number" ? precio : 0}
              anterior={enOferta ? precioAnterior : null}
            />
          </div>

          {tieneStock && (
            <p className="mb-3">
              {sinStock ? (
                <span className="badge text-bg-warning">Sin stock</span>
              ) : (
                <span className="badge text-bg-success">{stock} disponibles</span>
              )}
            </p>
          )}

          {descripcion && <p>{descripcion}</p>}

          <div className="detalle-compra">
            <BotonCarrito producto={producto} />
            <Boton
              label={`Ver carrito (${carrito.totalItems})`}
              variant="outline-primary"
              onClick={() => navigate("/checkout")}
            />
          </div>
        </Col>
      </Row>
    </Container>
  );
}

export default DetalleProductoPage;