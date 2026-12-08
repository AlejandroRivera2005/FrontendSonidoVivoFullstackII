import { useRef, useState } from "react";
import { Container, Row, Col, Card } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Boton from "../components/atoms/boton/Boton";
import FormField from "../components/molecules/FormField";
import SelectorImagenBlog from "../components/molecules/SelectorImagenBlog";
import { useBlogs } from "../context/BlogsContext";
import { useSesion } from "../context/SesionContext";
import { sesionVigente } from "../service/sesionService";
import { obtenerMensajeError } from "../service/api";
import { formatoFecha } from "../utils/formatoFecha";
import { useTituloPagina } from "../hooks/useTituloPagina";
import imagenRespaldo from "../assets/hero.png";

function fechaActual() {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
}

function formularioInicial() {
  return { titulo: "", fecha: fechaActual(), categoria: "", autor: "Equipo Sonido Vivo", resumen: "", contenido: "" };
}

function leerArchivo(archivo) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(lector.result);
    lector.onerror = () => reject(new Error("No se pudo leer la imagen."));
    lector.onabort = () => reject(new Error("Lectura cancelada."));
    lector.readAsDataURL(archivo);
  });
}

function BlogsSonidoVivo() {
  useTituloPagina("Administrar blogs");
  const blogsCtx = useBlogs();
  const sesion = useSesion();
  const navigate = useNavigate();
  const bloqueo = useRef(false);
  const [ocupado, setOcupado] = useState(false);
  const [form, setForm] = useState(formularioInicial);
  const [idEditando, setIdEditando] = useState(null);
  const [errores, setErrores] = useState({});
  const [imagenActual, setImagenActual] = useState("");
  const [imagenGaleria, setImagenGaleria] = useState("");
  const [imagenArchivo, setImagenArchivo] = useState("");
  const [nombreArchivo, setNombreArchivo] = useState("");
  const [versionSelector, setVersionSelector] = useState(0);
  const categorias = [...new Set(blogsCtx.blogs.map((blog) => blog.categoria))];

  function cambiar(evento) {
    const { name, value } = evento.target;
    setForm((anterior) => ({ ...anterior, [name]: value }));
    setErrores((anterior) => ({ ...anterior, [name]: "" }));
  }

  function seleccionarGaleria(ruta) {
    if (bloqueo.current) return;
    setImagenGaleria(ruta);
    setImagenArchivo("");
    setNombreArchivo("");
    setErrores((anterior) => ({ ...anterior, imagen: "" }));
  }

  async function seleccionarArchivo(evento) {
    const archivo = evento.target.files?.[0];
    if (!archivo || bloqueo.current) return;
    setImagenArchivo("");
    setImagenGaleria("");
    setNombreArchivo("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type) || archivo.size < 1 || archivo.size > 2 * 1024 * 1024) {
      setErrores((anterior) => ({ ...anterior, imagen: "Selecciona un JPG, PNG o WebP de hasta 2 MiB." }));
      evento.target.value = "";
      return;
    }
    bloqueo.current = true;
    setOcupado(true);
    setErrores((anterior) => ({ ...anterior, imagen: "" }));
    try {
      const datos = await leerArchivo(archivo);
      const imagen = new Image();
      imagen.src = datos;
      await imagen.decode();
      setImagenArchivo(datos);
      setNombreArchivo(archivo.name);
    } catch {
      setErrores((anterior) => ({ ...anterior, imagen: "No se pudo visualizar la imagen seleccionada." }));
      setVersionSelector((version) => version + 1);
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  function limpiar() {
    setForm(formularioInicial());
    setIdEditando(null);
    setErrores({});
    setImagenActual("");
    setImagenGaleria("");
    setImagenArchivo("");
    setNombreArchivo("");
    setVersionSelector((version) => version + 1);
  }

  function editar(blog) {
    if (bloqueo.current) return;
    limpiar();
    setIdEditando(blog.id);
    setForm({ titulo: blog.titulo, fecha: blog.fecha, categoria: blog.categoria, autor: blog.autor, resumen: blog.resumen, contenido: blog.contenido.join("\n\n") });
    setImagenActual(blog.imagen);
    document.getElementById("blog-formulario")?.scrollIntoView({ block: "start" });
  }

  function validar() {
    const encontrados = {};
    const limites = { titulo: 150, categoria: 80, autor: 120, resumen: 500 };
    for (const [campo, limite] of Object.entries(limites)) {
      if (!form[campo].trim() || form[campo].length > limite || form[campo].includes("\u0000")) encontrados[campo] = `Debe tener entre 1 y ${limite} caracteres válidos.`;
    }
    const fecha = new Date(`${form.fecha}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.fecha) || form.fecha.startsWith("0000") || !Number.isFinite(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== form.fecha) encontrados.fecha = "Indica una fecha válida.";
    const contenido = form.contenido.split(/\r?\n[ \t]*\r?\n/).map((parrafo) => parrafo.trim()).filter(Boolean);
    if (!contenido.length || contenido.length > 40 || contenido.some((p) => p.length > 4000 || p.includes("\u0000")) || contenido.reduce((total, p) => total + p.length, 0) > 20000) encontrados.contenido = "Admite de 1 a 40 párrafos de hasta 4000 caracteres y 20000 en total.";
    if (errores.imagen) encontrados.imagen = errores.imagen;
    setErrores(encontrados);
    return Object.keys(encontrados).length ? null : contenido;
  }

  async function guardar(evento) {
    evento.preventDefault();
    if (bloqueo.current || !sesionVigente(sesion.token)) return;
    const contenido = validar();
    if (!contenido) return;
    const datos = { ...form, contenido, ...(imagenArchivo ? { imagenArchivo } : imagenGaleria ? { imagen: imagenGaleria } : {}) };
    bloqueo.current = true;
    setOcupado(true);
    try {
      if (idEditando === null) await blogsCtx.crear(datos, sesion.token);
      else await blogsCtx.actualizar(idEditando, datos, sesion.token);
      if (sesionVigente(sesion.token)) {
        toast.success(idEditando === null ? "Publicación creada." : "Publicación actualizada.");
        limpiar();
      }
    } catch (error) {
      if (sesionVigente(sesion.token)) toast.error(obtenerMensajeError(error));
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  async function eliminar(blog) {
    if (bloqueo.current || !sesionVigente(sesion.token) || !window.confirm(`¿Eliminar la publicación «${blog.titulo}»?`)) return;
    bloqueo.current = true;
    setOcupado(true);
    try {
      await blogsCtx.eliminar(blog.id, sesion.token);
      if (sesionVigente(sesion.token)) {
        if (idEditando === blog.id) limpiar();
        toast.success("Publicación eliminada.");
      }
    } catch (error) {
      if (sesionVigente(sesion.token)) toast.error(obtenerMensajeError(error));
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  return (
    <Container fluid className="py-4">
      <h1>Administrar blogs</h1>
      <p className="text-muted">Crea, edita y elimina las publicaciones visibles en la tienda.</p>
      <Row className="g-4">
        <Col xs={12} lg={5} xxl={4}>
          <div id="blog-formulario" className="p-3 p-md-4 border rounded bg-white shadow-sm">
            <h2 className="h5 mb-3">{idEditando === null ? "Nueva publicación" : "Editar publicación"}</h2>
            <form onSubmit={guardar} noValidate>
              <fieldset disabled={ocupado} className="producto-form-fieldset">
                <FormField label="Título" name="titulo" value={form.titulo} onChange={cambiar} maxLength={150} error={errores.titulo} required />
                <FormField label="Fecha" type="date" name="fecha" value={form.fecha} onChange={cambiar} error={errores.fecha} required />
                <FormField label="Categoría" name="categoria" value={form.categoria} onChange={cambiar} list="blog-categorias" maxLength={80} error={errores.categoria} required />
                <datalist id="blog-categorias">{categorias.map((categoria) => <option key={categoria} value={categoria} />)}</datalist>
                <FormField label="Autor" name="autor" value={form.autor} onChange={cambiar} maxLength={120} error={errores.autor} required />
                <FormField label="Resumen" type="textarea" rows={3} name="resumen" value={form.resumen} onChange={cambiar} maxLength={500} error={errores.resumen} required />
                <FormField label="Contenido" type="textarea" rows={10} name="contenido" value={form.contenido} onChange={cambiar} error={errores.contenido} placeholder="Separa los párrafos con una línea en blanco." required />
                <SelectorImagenBlog key={versionSelector} imagenActual={imagenActual} imagenGaleria={imagenGaleria} imagenArchivo={imagenArchivo} nombreArchivo={nombreArchivo} error={errores.imagen} disabled={ocupado} onGaleria={seleccionarGaleria} onArchivo={seleccionarArchivo} />
                <div className="d-flex flex-wrap gap-2">
                  <Boton type="submit" label={ocupado ? "Procesando..." : idEditando === null ? "Publicar" : "Guardar cambios"} disabled={ocupado} />
                  <Boton variant="outline-secondary" label="Limpiar" disabled={ocupado} onClick={limpiar} />
                </div>
              </fieldset>
            </form>
          </div>
        </Col>
        <Col xs={12} lg={7} xxl={8}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <h2 className="h5 mb-0">Publicaciones</h2>
            <Boton label="Actualizar listado" variant="outline-primary" disabled={ocupado || blogsCtx.cargando} onClick={() => blogsCtx.recargar().catch(() => {})} />
          </div>
          {blogsCtx.cargando ? <p role="status">Cargando publicaciones...</p> : blogsCtx.error ? (
            <div className="alert alert-danger" role="alert">
              <p>{obtenerMensajeError(blogsCtx.error)}</p>
              <Boton label="Reintentar" variant="outline-danger" onClick={() => blogsCtx.recargar().catch(() => {})} disabled={ocupado} />
            </div>
          ) : !blogsCtx.blogs.length ? <p className="text-muted">Aún no hay publicaciones. Crea la primera desde el formulario.</p> : (
            <div className="record-grid">
              {blogsCtx.blogs.map((blog) => (
                <Card key={blog.id} as="article" className="record-grid__item h-100 shadow-sm">
                  <Card.Img variant="top" src={blog.imagen || imagenRespaldo} alt="" className="blog-admin-portada" onError={(e) => { if (e.currentTarget.src !== new URL(imagenRespaldo, window.location.href).href) e.currentTarget.src = imagenRespaldo; }} />
                  <Card.Body className="d-flex flex-column gap-2">
                    <div><span className="badge text-bg-secondary">{blog.categoria}</span></div>
                    <Card.Title as="h3" className="h6 fw-bold mb-0">{blog.titulo}</Card.Title>
                    <small className="text-muted">{formatoFecha(blog.fecha)} · {blog.autor}</small>
                    <p className="text-secondary small">{blog.resumen}</p>
                    <div className="d-grid gap-2 mt-auto">
                      <Boton label="Ver publicación" variant="outline-primary" onClick={() => navigate(`/blog/${blog.id}`)} disabled={ocupado} />
                      <Boton label="Editar" variant="primary" onClick={() => editar(blog)} disabled={ocupado} />
                      <Boton label="Eliminar" variant="outline-danger" onClick={() => eliminar(blog)} disabled={ocupado} />
                    </div>
                  </Card.Body>
                </Card>
              ))}
            </div>
          )}
        </Col>
      </Row>
    </Container>
  );
}

export default BlogsSonidoVivo;