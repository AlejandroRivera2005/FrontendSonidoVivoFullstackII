import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Container, Row, Col } from "react-bootstrap";
import Boton from "../components/atoms/boton/Boton";
import { obtenerBlog } from "../service/blogService";
import { obtenerMensajeError } from "../service/api";
import { formatoFecha } from "../utils/formatoFecha";
import { useTituloPagina } from "../hooks/useTituloPagina";
import imagenRespaldo from "../assets/hero.png";

function DetalleBlog() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [estado, setEstado] = useState({ id: null, entrada: null, cargando: true, error: null });
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setEstado({ id, entrada: null, cargando: true, error: null });
    obtenerBlog(id, controller.signal).then((entrada) => {
      if (!controller.signal.aborted) setEstado({ id, entrada, cargando: false, error: null });
    }).catch((error) => {
      if (!controller.signal.aborted) setEstado({ id, entrada: null, cargando: false, error: error.response?.status === 404 ? null : error });
    });
    return () => controller.abort();
  }, [id, intento]);
  const visible = estado.id === id ? estado : { entrada: null, cargando: true, error: null };
  const entrada = visible.entrada;
  useTituloPagina(visible.cargando ? "Cargando publicación" : visible.error ? "Error al cargar publicación" : entrada ? entrada.titulo : "Publicación no encontrada");

  if (visible.cargando) return <Container fluid className="py-4"><p role="status">Cargando publicación...</p></Container>;
  if (visible.error) return (
    <Container fluid className="py-4">
      <div className="alert alert-danger" role="alert">{obtenerMensajeError(visible.error)}</div>
      <Boton label="Reintentar" onClick={() => setIntento((valor) => valor + 1)} />
    </Container>
  );

  if (!entrada) {
    return (
      <Container fluid className="py-4">
        <h1 className="fw-bold">Publicación no encontrada</h1>
        <p className="text-muted">
          La publicación que buscas no existe o ya no está disponible.
        </p>
        <Boton
          label="Volver al blog"
          variant="primary"
          onClick={() => navigate("/blogs")}
        />
      </Container>
    );
  }

  const { titulo, fecha, categoria, autor, resumen, contenido, imagen } = entrada;
  const parrafos = Array.isArray(contenido) && contenido.length > 0 ? contenido : [resumen];

  return (
    <Container fluid className="py-4">
      <Row className="mb-3">
        <Col xs={12}>
          <Boton className="volver-catalogo-btn"
            label="← Volver al blog"
            variant="text"
            onClick={() => navigate("/blogs")}
          />
        </Col>
      </Row>

      <Row className="justify-content-center">
        <Col xs={12} className="article-column">
          <div className="p-4 border rounded bg-white shadow-sm">
            <div className="mb-2 d-flex gap-2 flex-wrap">
              {categoria && <span className="badge text-bg-secondary">{categoria}</span>}
            </div>

            <h1 className="fw-bold h2">{titulo}</h1>

            <small className="text-muted d-block mb-4">
              {fecha && formatoFecha(fecha)}
              {fecha && autor && " · "}
              {autor && `Por ${autor}`}
            </small>

            <div className="text-center mb-4">
              <img
                src={imagen || imagenRespaldo}
                alt={titulo}
                className="img-fluid detalle-imagen"
                onError={(e) => {
                  if (e.currentTarget.src !== new URL(imagenRespaldo, window.location.href).href) e.currentTarget.src = imagenRespaldo;
                }}
              />
            </div>

            {parrafos.map((parrafo, indice) => (
              <p key={indice}>{parrafo}</p>
            ))}

            <div className="d-flex flex-column flex-sm-row gap-2 mt-4">
              <Boton
                label="Ver todas las publicaciones"
                variant="outline-primary"
                onClick={() => navigate("/blogs")}
              />
            </div>
          </div>
        </Col>
      </Row>
    </Container>
  );
}

export default DetalleBlog;