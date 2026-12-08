import { useRef } from "react";
import Boton from "../atoms/boton/Boton";
import Label from "../atoms/Label";
import Input from "../atoms/Input";
import imagenRespaldo from "../../assets/hero.png";

const galeria = [
  { nombre: "Blog", ruta: "/img/blog.jpg" },
  { nombre: "Guitarra", ruta: "/img/guitarra.jpg" },
  { nombre: "Bajo", ruta: "/img/bajo.jpg" },
  { nombre: "Batería", ruta: "/img/bateria.jpg" },
  { nombre: "Teclado", ruta: "/img/teclado.jpg" },
  { nombre: "Parlante", ruta: "/img/parlante.jpg" },
];

function SelectorImagenBlog(props) {
  const archivoRef = useRef(null);
  const vista = props.imagenArchivo || props.imagenGaleria || props.imagenActual || "/img/blog.jpg";

  function seleccionar(ruta) {
    if (archivoRef.current) archivoRef.current.value = "";
    props.onGaleria(ruta);
  }

  return (
    <div className="producto-selector-imagen mb-3">
      <p className="form-label fw-semibold">Imagen de portada</p>
      <img src={vista} alt="Vista previa de la portada" className="producto-imagen-preview" onError={(e) => {
        if (e.currentTarget.src !== new URL(imagenRespaldo, window.location.href).href) e.currentTarget.src = imagenRespaldo;
      }} />
      <div className="producto-galeria" role="group" aria-label="Galería de portadas">
        {galeria.map((imagen) => (
          <label key={imagen.ruta} className={`producto-galeria-opcion blog-galeria-opcion${!props.imagenArchivo && vista === imagen.ruta ? " blog-galeria-opcion--activa" : ""}`}>
            <Input type="radio" className="visually-hidden" name="blog-galeria" value={imagen.ruta} checked={!props.imagenArchivo && vista === imagen.ruta} onChange={() => seleccionar(imagen.ruta)} disabled={props.disabled} />
            <img src={imagen.ruta} alt="" />
            <span>{imagen.nombre}</span>
          </label>
        ))}
      </div>
      <Label htmlFor="blog-imagen-archivo" texto="O cargar una imagen desde el equipo" className="form-label mt-3" />
      <input ref={archivoRef} id="blog-imagen-archivo" type="file" accept="image/jpeg,image/png,image/webp" className="form-control" disabled={props.disabled} onChange={props.onArchivo} aria-describedby="blog-imagen-ayuda" />
      <div id="blog-imagen-ayuda" className="form-text">JPG, PNG o WebP de hasta 2 MiB. {props.nombreArchivo}</div>
      {props.error && <p role="alert" className="text-danger small mt-2">{props.error}</p>}
      <Boton label={props.imagenActual ? "Conservar portada actual" : "Usar portada predeterminada"} variant="outline-secondary" className="mt-2" disabled={props.disabled} onClick={() => seleccionar("")} />
    </div>
  );
}

export default SelectorImagenBlog;