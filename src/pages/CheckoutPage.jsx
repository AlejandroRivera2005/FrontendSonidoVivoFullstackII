import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Container, Row, Col } from "react-bootstrap";
import { toast } from "react-toastify";
import Boton from "../components/atoms/boton/Boton";
import Selector from "../components/atoms/Selector";
import FormField from "../components/molecules/FormField";
import CarritoItem from "../components/molecules/carritoitem/CarritoItem";
import { useCart } from "../context/CarritoContext";
import { usePedidos } from "../context/PedidoContext";
import { formatoPrecio } from "../utils/formatoPrecio";
import { formatoNumeroTarjeta, formatoVencimiento, formatoCvc } from "../utils/formatoPago";
import { mensajes, validarCheckout, validarFormularioEnvio, validarFormularioPago } from "../utils/validaciones";
import { useTituloPagina } from "../hooks/useTituloPagina";
import { obtenerMensajeError } from "../service/api";
import { useSesion } from "../context/SesionContext";

const opciones_entrega = [
  { value: "retiro", label: "Retiro presencial en tienda" },
  { value: "envio", label: "Envío a domicilio" },
];

const form_inicial = {
  direccion: "",
  comuna: "",
  numeroTarjeta: "",
  vencimiento: "",
  cvc: "",
};

const formateadores = {
  numeroTarjeta: formatoNumeroTarjeta,
  vencimiento: formatoVencimiento,
  cvc: formatoCvc,
};

function CheckoutPage() {
  useTituloPagina("Checkout");
  const navigate = useNavigate();
  const carrito = useCart();
  const pedidosCtx = usePedidos();
  const sesionCtx = useSesion();
  const [tipoEntrega, setTipoEntrega] = useState("retiro");
  const [form, setForm] = useState(form_inicial);
  const [errors, setErrors] = useState({});
  const [confirmado, setConfirmado] = useState(false);
  const [procesando, setProcesando] = useState(false);

  const temporizador = useRef(null);
  useEffect(() => () => clearTimeout(temporizador.current), []);

  const esEnvio = tipoEntrega === "envio";

  const itemsActuales = carrito.items;
  const totalActual = carrito.totalPrecio;
  const bloqueo = useRef(false);
  const bloqueado = confirmado || procesando || carrito.cargando || carrito.ocupado || Boolean(carrito.error);

  const irALogin = () => navigate("/login", { state: { desde: "/checkout" } });

  const ejecutarCarrito = async (operacion) => {
    if (bloqueo.current) return;
    try {
      await operacion();
    } catch (error) {
      toast.error(obtenerMensajeError(error));
    }
  };

  const vaciarCarrito = () => ejecutarCarrito(async () => {
    await carrito.vaciar();
    toast.info("El carrito ha sido vaciado.");
  });

  const handleChange = (e) => {
    if (!e || !e.target) return;
    const { name, value } = e.target;
    const formatear = formateadores[name] ?? ((v) => v);
    setForm((prev) => ({ ...prev, [name]: formatear(value) }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleEntregaChange = (e) => {
    const nuevoTipo = e.target.value;
    setTipoEntrega(nuevoTipo);
    if (nuevoTipo !== "envio") {
      setErrors((prev) => ({ ...prev, direccion: "", comuna: "" }));
    }
  };

  const handleFinalizarCompra = async (e) => {
    e.preventDefault();
    if (bloqueado || bloqueo.current) return;

    if (!sesionCtx.usuario) {
      toast.error(mensajes.sesionRequerida);
      return;
    }

    const errorCarrito = validarCheckout(carrito.items);
    if (errorCarrito) {
      toast.error(errorCarrito);
      return;
    }

    if (!carrito.puedeComprar) {
      toast.error("El carrito contiene cantidades no disponibles o un total inválido.");
      return;
    }

    const erroresFormulario = {
      ...(esEnvio ? validarFormularioEnvio(form) : {}),
      ...validarFormularioPago(form),
    };
    if (Object.keys(erroresFormulario).length > 0) {
      setErrors(erroresFormulario);
      toast.error("Por favor, corrige los errores del formulario.");
      return;
    }

    bloqueo.current = true;
    setProcesando(true);
    try {
      await pedidosCtx.crear({
        desdeCarrito: true,
        totalEsperado: totalActual,
        entrega: tipoEntrega,
        ...(esEnvio && { direccion: `${form.direccion.trim()}, ${form.comuna.trim()}` }),
        items: itemsActuales.map((item) => ({
          productoId: item.producto.id,
          cantidad: item.cantidad,
        })),
      });
    } catch (error) {
      toast.error(obtenerMensajeError(error));
      setProcesando(false);
      bloqueo.current = false;
      carrito.recargar().catch(() => {});
      return;
    }
    setConfirmado(true);
    setProcesando(false);

    const mensajeEntrega = esEnvio
      ? "Envío a domicilio seleccionado."
      : "Retiro presencial en tienda seleccionado.";
    toast.success(`¡Pago realizado y pedido confirmado! ${mensajeEntrega}`, {
      autoClose: 3500,
    });

    setForm(form_inicial);
    setErrors({});
    carrito.recargar().catch(() => toast.warning("Pedido registrado; no se pudo actualizar el carrito."));
    temporizador.current = setTimeout(() => navigate("/catalogo"), 3000);
  };

  return (
    <Container className="py-4">
      <Row className="mb-4">
        <Col xs={12}>
          <h1 className="fw-bold">Finalizar Compra</h1>
          <p>
            Selecciona tu método de entrega, ingresa tus datos de pago y revisa los
            artículos de tu pedido.
          </p>
        </Col>
      </Row>

      <Row>
        <Col xs={12} md={6} className="mb-4">
          <div className="p-4 border rounded bg-white shadow-sm">
            <h3 className="mb-3">Método de Entrega</h3>
            {sesionCtx.usuario ? (
              <p className="text-muted mb-3">
                Comprando como <strong>{sesionCtx.usuario.nombre}</strong> ({sesionCtx.usuario.email}).
              </p>
            ) : (
              <div className="alert alert-warning d-flex flex-column gap-2">
                <span>{mensajes.sesionRequerida}</span>
                <Boton label="Iniciar sesión" variant="primary" onClick={irALogin} />
              </div>
            )}
            <form onSubmit={handleFinalizarCompra} noValidate>
              <div className="mb-3">
                <label htmlFor="tipoEntrega" className="form-label fw-bold">
                  Selecciona una opción
                </label>

                <Selector
                  id="tipoEntrega"
                  value={tipoEntrega}
                  onChange={handleEntregaChange}
                  options={opciones_entrega}
                />
              </div>

              {esEnvio && (
                <>
                  <FormField
                    label="Dirección (calle y número)"
                    name="direccion"
                    value={form.direccion}
                    onChange={handleChange}
                    placeholder="Av. Libertad 1234, depto 56"
                    autoComplete="address-line1"
                    error={errors.direccion}
                  />

                  <FormField
                    label="Comuna"
                    name="comuna"
                    value={form.comuna}
                    onChange={handleChange}
                    placeholder="Viña del Mar"
                    autoComplete="address-level2"
                    error={errors.comuna}
                  />
                </>
              )}

              <h3 className="h5 mt-4 mb-3">Método de Pago</h3>

              <FormField
                label="Número de tarjeta (crédito o débito)"
                name="numeroTarjeta"
                value={form.numeroTarjeta}
                onChange={handleChange}
                placeholder="1234 5678 9012 3456"
                inputMode="numeric"
                autoComplete="cc-number"
                maxLength={23}
                error={errors.numeroTarjeta}
              />

              <Row>
                <Col xs={12} sm={6}>
                  <FormField
                    label="Fecha de caducidad"
                    name="vencimiento"
                    value={form.vencimiento}
                    onChange={handleChange}
                    placeholder="MM/AA"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    maxLength={5}
                    error={errors.vencimiento}
                  />
                </Col>
                <Col xs={12} sm={6}>
                  <FormField
                    label="CVC"
                    type="password"
                    name="cvc"
                    value={form.cvc}
                    onChange={handleChange}
                    placeholder="•••"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    maxLength={4}
                    error={errors.cvc}
                  />
                </Col>
              </Row>
              <div className="d-flex flex-column gap-2 mt-4">
                <Boton
                  label="Pagar"
                  variant="primary"
                  type="submit"
                  disabled={bloqueado || !carrito.puedeComprar}
                />

                {carrito.items.length > 0 && (
                  <Boton label="Vaciar Carrito" variant="text" disabled={bloqueado} onClick={vaciarCarrito} />
                )}
              </div>
            </form>
          </div>
        </Col>

        <Col xs={12} md={6}>
          <div className="p-4 border rounded bg-white shadow-sm">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h3 className="mb-0">Resumen del Carrito</h3>
              <Boton label="Actualizar carrito" variant="outline-primary" disabled={confirmado || procesando || carrito.cargando || carrito.ocupado} onClick={() => carrito.recargar().catch(() => {})} />
            </div>
            {carrito.cargando ? (
              <p role="status">Cargando carrito...</p>
            ) : carrito.error ? (
              <div role="alert">
                <p>{obtenerMensajeError(carrito.error)}</p>
                <Boton label="Reintentar" onClick={() => carrito.recargar().catch(() => {})} />
              </div>
            ) : carrito.items.length === 0 ? (
              <p className="text-muted">No hay productos en el carrito actualmente.</p>
            ) : (
              <div>
                <ul className="list-group mb-3">
                  {itemsActuales.map((item) => (
                    <CarritoItem
                      key={item.producto.id}
                      item={item}
                      disabled={bloqueado}
                      onIncrement={(id) => ejecutarCarrito(() => carrito.increment(id))}
                      onRemove={(id) => ejecutarCarrito(() => carrito.remove(id))}
                    />
                  ))}
                </ul>
                <div className="d-flex justify-content-between fw-bold mt-3">
                  <span>Total de artículos:</span>
                  <span>{carrito.totalItems}</span>
                </div>
                <div className="d-flex justify-content-between fw-bold fs-5 mt-2">
                  <span>Total a pagar:</span>
                  <span>{totalActual === null ? "Total no disponible" : formatoPrecio(totalActual)}</span>
                </div>
              </div>
            )}
          </div>
        </Col>
      </Row>
    </Container>
  );
}

export default CheckoutPage;