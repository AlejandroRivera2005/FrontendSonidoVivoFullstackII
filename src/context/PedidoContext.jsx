import { createContext, useContext } from 'react'
import * as pedidoService from '../service/pedidoService'
import { useSesion } from './SesionContext'
import { useListaProtegida } from '../hooks/useListaProtegida'

const PedidosContext = createContext(null)

export function PedidosProvider(props) {
  const sesion = useSesion()
  const clave = !sesion.verificando && sesion.usuario ? sesion.token : null
  const propios = useListaProtegida(clave, pedidoService.listarPedidos)
  const admin = useListaProtegida(sesion.usuario?.rol === 'admin' ? clave : null, pedidoService.listarTodosPedidos)
  const estado = sesion.usuario?.rol === 'admin' ? admin : propios

  function refrescar() {
    propios.refrescar()
    if (sesion.usuario?.rol === 'admin') admin.refrescar()
  }

  async function crear(datos) {
    estado.exigirSesion()
    const resultado = await pedidoService.crearPedido(datos)
    estado.exigirSesion()
    refrescar()
    return resultado
  }

  async function actualizar(id, cambios) {
    estado.exigirSesion()
    const resultado = await pedidoService.actualizarPedido(id, cambios)
    estado.exigirSesion()
    refrescar()
    return resultado
  }

  async function eliminar(id) {
    estado.exigirSesion()
    await pedidoService.eliminarPedido(id)
    estado.exigirSesion()
    refrescar()
  }

  return <PedidosContext.Provider value={{ pedidos: estado.lista, mios: propios.lista, cargandoMios: propios.cargando, errorMios: propios.error, recargarMios: propios.recargar, cargando: estado.cargando, error: estado.error, recargar: estado.recargar, crear, actualizar, eliminar }}>{props.children}</PedidosContext.Provider>
}

export function usePedidos() {
  const contexto = useContext(PedidosContext)
  if (!contexto) throw new Error('usePedidos debe usarse dentro de un PedidosProvider')
  return contexto
}