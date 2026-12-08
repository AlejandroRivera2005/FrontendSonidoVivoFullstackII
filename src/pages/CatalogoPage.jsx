import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import MenuPageTemplate from "../components/templates/MenuPageTemplate";
import Articulo from "../components/molecules/Articulo";
import FiltroCategorias from "../components/molecules/FiltroCategorias";
import Boton from "../components/atoms/boton/Boton";
import Input from "../components/atoms/Input";
import { listarProductos, listarCategorias } from "../service/productoService";
import { useBusqueda } from "../hooks/useBusqueda";
import { useCart } from "../context/CarritoContext";
import { useTituloPagina } from "../hooks/useTituloPagina";
import { obtenerMensajeError } from "../service/api";

function CatalogoPage() {
  const navigate = useNavigate();
  const params = useParams();
  const nombre = params.nombre ?? "";
  const texto = params.texto ?? "";

  const carrito = useCart();

  const [busqueda, setBusqueda] = useState(texto);
  useEffect(() => {
    setBusqueda(texto);
  }, [texto]);

  const consulta = useBusqueda(listarProductos, listarCategorias, texto, nombre);
  const visibles = consulta.items;
  const categorias = consulta.categorias;
  const categoriaActiva = nombre;

  let titulo = "Catálogo completo";
  if (nombre) titulo = categoriaActiva;
  if (texto) titulo = `Resultados para "${texto}"`;
  useTituloPagina(titulo);

  const verProducto = (producto) => {
    navigate(`/producto/${producto.id}`);
  };

  const seleccionarCategoria = (categoria) => {
    if (categoria === "Todas") navigate("/catalogo");
    else navigate(`/categoria/${encodeURIComponent(categoria)}`);
  };

  const buscar = (e) => {
    e.preventDefault();
    const limpio = busqueda.trim();
    if (limpio) navigate(`/buscar/${encodeURIComponent(limpio)}`);
    else navigate("/catalogo");
  };

  const botonCheckout = (
    <Boton
      label={`Ver carrito (${carrito.totalItems})`}
      variant="outline-primary"
      onClick={() => navigate("/checkout")}
    />
  );

  const componenteFiltros = (
    <div className="d-flex flex-column gap-3">
      <form onSubmit={buscar} role="search" className="d-flex gap-2">
        <Input
          id="busqueda"
          name="busqueda"
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar productos..."
          aria-label="Buscar productos"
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
      titulo={titulo}
      descripcion="Explora nuestros productos organizados por categoría."
      filtros={componenteFiltros}
      acciones={botonCheckout}
      items={visibles}
      cargando={consulta.cargando}
      error={consulta.error ? obtenerMensajeError(consulta.error) : null}
      onReintentar={consulta.recargar}
      renderItem={(producto) => (
        <Articulo producto={producto} onVer={verProducto} />
      )}
    />
  );
}

export default CatalogoPage;