import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useSesion } from './SesionContext'
import { sesionVigente } from '../service/sesionService'
import * as servicio from '../service/carritoService'

const CarritoContext = createContext(null)
const vacio = { items: [], totalItems: 0, totalPrecio: 0, puedeComprar: false }

export function ProveedorCarrito(props) {
  const sesion = useSesion()
  const token = sesion.usuario ? sesion.token : null
  const [estado, setEstado] = useState({ token: null, datos: vacio, cargando: false, ocupado: false, error: null })
  const bloqueo = useRef(null)
  const secuencia = useRef(0)
  const vigente = useCallback(() => sesionVigente(token), [token])
  const visible = estado.token === token ? estado : { datos: vacio, cargando: Boolean(token), ocupado: false, error: null }

  const recargar = useCallback(async (signal) => {
    if (!vigente() || bloqueo.current?.token === token) return
    const numero = ++secuencia.current
    const aplicar = () => vigente() && !signal?.aborted && numero === secuencia.current
    setEstado((anterior) => ({ token, datos: anterior.token === token ? anterior.datos : vacio, cargando: true, ocupado: false, error: null }))
    try {
      const datos = await servicio.obtenerCarrito(signal)
      if (aplicar()) setEstado({ token, datos, cargando: false, ocupado: false, error: null })
    } catch (error) {
      if (aplicar()) setEstado((anterior) => ({ ...anterior, cargando: false, error }))
      throw error
    }
  }, [token, vigente])

  useEffect(() => {
    const controller = new AbortController()
    if (token) recargar(controller.signal).catch(() => {})
    else setEstado({ token: null, datos: vacio, cargando: false, ocupado: false, error: null })
    const enfocar = () => recargar(controller.signal).catch(() => {})
    window.addEventListener('focus', enfocar)
    return () => {
      controller.abort()
      secuencia.current += 1
      window.removeEventListener('focus', enfocar)
    }
  }, [token, recargar])

  async function cambiar(operacion) {
    if (!vigente() || visible.cargando || bloqueo.current?.token === token) throw new Error('El carrito no está disponible todavía.')
    const actual = { token }
    bloqueo.current = actual
    const numero = ++secuencia.current
    const aplicar = () => vigente() && numero === secuencia.current
    setEstado((anterior) => ({ ...anterior, ocupado: true }))
    try {
      const datos = await operacion()
      if (!aplicar()) throw Object.assign(new Error('La sesión cambió.'), { code: 'ERR_CANCELED' })
      setEstado({ token, datos, cargando: false, ocupado: false, error: null })
      return true
    } catch (error) {
      if (aplicar()) setEstado((anterior) => ({ ...anterior, ocupado: false, error }))
      if (bloqueo.current === actual) bloqueo.current = null
      if (aplicar()) await recargar().catch(() => {})
      throw error
    } finally {
      if (bloqueo.current === actual) bloqueo.current = null
    }
  }

  function estadoProducto(producto) {
    const existente = visible.datos.items.find((item) => item.producto.id === producto.id)
    const cantidad = existente?.cantidad ?? 0
    if (sesion.verificando || sesion.errorVerificacion) return { cantidad, motivo: 'Verifica tu sesión' }
    if (!token) return { cantidad, motivo: null }
    if (visible.cargando || visible.ocupado) return { cantidad, motivo: 'Actualizando carrito' }
    if (visible.error) return { cantidad, motivo: 'Carrito no disponible' }
    if (producto.stock <= cantidad) return { cantidad, motivo: producto.stock === 0 ? 'Sin stock' : 'Stock máximo en carrito' }
    if (!existente && visible.datos.items.length >= 100) return { cantidad, motivo: 'Carrito lleno (100 productos)' }
    return { cantidad, motivo: null }
  }

  async function add(producto) {
    if (!producto) return false
    const { cantidad, motivo } = estadoProducto(producto)
    if (motivo || !token) return false
    return cambiar(() => servicio.actualizarCantidad(producto.id, cantidad + 1, cantidad))
  }

  function increment(id) {
    const item = visible.datos.items.find((i) => i.producto.id === id)
    return item ? add(item.producto) : Promise.resolve(false)
  }

  function remove(id) {
    return cambiar(() => servicio.eliminarItem(id))
  }

  function vaciar() {
    return cambiar(servicio.vaciarCarrito)
  }

  return <CarritoContext.Provider value={{ ...visible.datos, cargando: visible.cargando, ocupado: visible.ocupado, error: visible.error, recargar, add, increment, remove, vaciar, estadoProducto }}>{props.children}</CarritoContext.Provider>
}

export function useCart() {
  const contexto = useContext(CarritoContext)
  if (!contexto) throw new Error('useCart debe usarse dentro de un ProveedorCarrito')
  return contexto
}