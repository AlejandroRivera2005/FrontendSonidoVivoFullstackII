import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import * as productoService from '../service/productoService'

const ProductosContext = createContext(null)

export function ProductosProvider(props) {
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const secuencia = useRef(0)
  const necesitaRecarga = useRef(true)

  const recargar = useCallback(async (signal) => {
    necesitaRecarga.current = true
    const actual = ++secuencia.current
    const vigente = () => actual === secuencia.current && !signal?.aborted
    setCargando(true)
    setError(null)
    try {
      const lista = await productoService.listarProductos(signal)
      if (vigente()) {
        necesitaRecarga.current = false
        setProductos(lista)
      }
      return lista
    } catch (err) {
      if (vigente()) setError(err)
      throw err
    } finally {
      if (vigente()) setCargando(false)
    }
  }, [])

  useEffect(() => {
    return () => { secuencia.current += 1 }
  }, [recargar])

  function invalidarCarga() {
    secuencia.current += 1
    setCargando(false)
  }

  function recuperarCatalogoSiNecesario() {
    if (necesitaRecarga.current) recargar().catch(() => {})
  }

  async function crear(datos) {
    const producto = await productoService.crearProducto(datos)
    invalidarCarga()
    setProductos((actual) => [...actual.filter((p) => p.id !== producto.id), producto])
    recuperarCatalogoSiNecesario()
    return producto
  }

  async function actualizar(id, cambios) {
    const producto = await productoService.actualizarProducto(id, cambios)
    invalidarCarga()
    setProductos((actual) => actual.some((p) => p.id === id) ? actual.map((p) => p.id === id ? producto : p) : [...actual, producto])
    recuperarCatalogoSiNecesario()
    return producto
  }

  async function eliminar(id) {
    await productoService.eliminarProducto(id)
    invalidarCarga()
    setProductos((actual) => actual.filter((p) => p.id !== id))
    recuperarCatalogoSiNecesario()
  }

  return <ProductosContext.Provider value={{ productos, cargando, error, recargar, crear, actualizar, eliminar }}>{props.children}</ProductosContext.Provider>
}

export function useProductosOpcional() {
  return useContext(ProductosContext)
}

export function useProductos() {
  const contexto = useContext(ProductosContext)
  const recargar = contexto?.recargar
  useEffect(() => {
    const controller = new AbortController()
    if (recargar) recargar(controller.signal).catch(() => {})
    return () => controller.abort()
  }, [recargar])
  if (!contexto) throw new Error('useProductos debe usarse dentro de un ProductosProvider')
  return contexto
}