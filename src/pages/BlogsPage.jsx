import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import MenuPageTemplate from "../components/templates/MenuPageTemplate";
import EntradaBlog from "../components/molecules/EntradaBlog";
import FiltroCategorias from "../components/molecules/FiltroCategorias";
import Boton from "../components/atoms/boton/Boton";
import Input from "../components/atoms/Input";
import { listarBlogs, listarCategorias } from "../service/blogService";
import { useBusqueda } from "../hooks/useBusqueda";
import { obtenerMensajeError } from "../service/api";
import { useTituloPagina } from "../hooks/useTituloPagina";

function BlogsPage() {
  const navigate = useNavigate();
  const params = useParams();
  const nombre = params.nombre ?? "";
  const texto = params.texto ?? "";

  const [busqueda, setBusqueda] = useState(texto);
  useEffect(() => {
    setBusqueda(texto);
  }, [texto]);

  const consulta = useBusqueda(listarBlogs, listarCategorias, texto, nombre);
  const visibles = consulta.items;
  const categorias = consulta.categorias;
  const categoriaActiva = nombre;

  let titulo = "Blog y Noticias";
  if (nombre) titulo = categoriaActiva;
  if (texto) titulo = `Resultados para "${texto}"`;
  useTituloPagina(titulo);

  const verEntrada = (entrada) => {
    navigate(`/blog/${entrada.id}`);
  };

  const seleccionarCategoria = (categoria) => {
    if (categoria === "Todas") navigate("/blogs");
    else navigate(`/blogs/categoria/${encodeURIComponent(categoria)}`);
  };

  const buscar = (e) => {
    e.preventDefault();
    const limpio = busqueda.trim();
    if (limpio) navigate(`/blogs/buscar/${encodeURIComponent(limpio)}`);
    else navigate("/blogs");
  };

  const componenteFiltros = (
    <div className="d-flex flex-column gap-3">
      <form onSubmit={buscar} role="search" className="d-flex gap-2">
        <Input
          id="busqueda"
          name="busqueda"
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar publicaciones..."
          aria-label="Buscar publicaciones"
        />
        <Boton label="Buscar" variant="primary" type="submit" />
      </form>

      <FiltroCategorias
        categorias={categorias}
        categoriaSeleccionada={nombre ? categoriaActiva : "Todas"}
        onSeleccionar={seleccionarCategoria}
      />
    </div>
  );

  return (
    <MenuPageTemplate
      tipo="blog"
      titulo={titulo}
      descripcion="Entérate de las últimas novedades, guías y publicaciones de interés."
      filtros={componenteFiltros}
      items={visibles}
      cargando={consulta.cargando}
      error={consulta.error ? obtenerMensajeError(consulta.error) : null}
      onReintentar={consulta.recargar}
      renderItem={(entrada) => (
        <EntradaBlog entrada={entrada} onVer={verEntrada} />
      )}
    />
  );
}

export default BlogsPage;