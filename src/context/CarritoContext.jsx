import { createContext, useContext, useEffect, useRef, useState } from 'react'

import { useProductosOpcional } from './ProductosContext'

const CarritoContext = createContext(null)

const clave = 'carrito_v2'
const maximoLineas = 100

function leerCarrito() {
  try {
    const guardado = JSON.parse(localStorage.getItem(clave))
    if (!Array.isArray(guardado)) return []
    return guardado.filter(
      (i) => i && i.producto && i.producto.id !== undefined && Number.isInteger(i.cantidad) && i.cantidad > 0,
    )
  } catch {
    return []
  }
}

function puedeAgregarMas(producto, cantidadActual) {
  if (typeof producto.stock !== 'number') return true
  return cantidadActual < producto.stock
}

export function ProveedorCarrito(props) {
  const [items, setItems] = useState(leerCarrito)
  const referencia = useRef(items)
  const catalogo = useProductosOpcional()

  function cambiar(operacion) {
    const nuevo = operacion(referencia.current)
    referencia.current = nuevo
    setItems(nuevo)
  }

  useEffect(() => {
    try { localStorage.setItem(clave, JSON.stringify(items)) } catch {}
  }, [items])

  useEffect(() => {
    if (!catalogo || catalogo.cargando || catalogo.error) return
    cambiar((actual) => actual.map((item) => ({ ...item, producto: catalogo.productos.find((p) => p.id === item.producto.id) ?? { ...item.producto, stock: 0 } })))
  }, [catalogo?.productos, catalogo?.cargando, catalogo?.error])

  function estadoProducto(producto, actuales = items) {
    const existente = actuales.find((item) => item.producto.id === producto.id)
    const cantidad = existente?.cantidad ?? 0
    if (catalogo?.cargando) return { cantidad, motivo: 'Actualizando catálogo' }
    if (catalogo?.error) return { cantidad, motivo: 'Catálogo no disponible' }
    const vigente = catalogo ? catalogo.productos.find((p) => p.id === producto.id) : producto
    if (!vigente || vigente.stock === 0) return { cantidad, motivo: 'Sin stock' }
    if (catalogo && (!Number.isInteger(vigente.stock) || vigente.stock < 0)) return { cantidad, motivo: 'Stock no disponible' }
    if (!puedeAgregarMas(vigente, cantidad)) return { cantidad, motivo: 'Stock máximo en carrito' }
    if (!existente && actuales.length >= maximoLineas) return { cantidad, motivo: 'Carrito lleno (100 productos)' }
    return { cantidad, motivo: null, vigente }
  }

  function add(producto) {
    if (!producto) return false
    const { vigente, motivo } = estadoProducto(producto, referencia.current)
    if (motivo) return false
    cambiar((actual) => actual.some((i) => i.producto.id === vigente.id)
      ? actual.map((i) => i.producto.id === vigente.id ? { producto: vigente, cantidad: i.cantidad + 1 } : i)
      : [...actual, { producto: vigente, cantidad: 1 }])
    return true
  }

  function remove(id) {
    cambiar((actual) => actual.filter((i) => i.producto.id !== id))
  }

  function increment(id) {
    const existente = referencia.current.find((i) => i.producto.id === id)
    return existente ? add(existente.producto) : false
  }

  function vaciar() {
    cambiar(() => [])
  }

  const totalItems = items.reduce((suma, i) => suma + i.cantidad, 0)
  const totalPrecio = items.reduce((suma, i) => suma + i.producto.precio * i.cantidad, 0)

  const valor = { items, add, remove, increment, vaciar, totalItems, totalPrecio, estadoProducto }

  return <CarritoContext.Provider value={valor}>{props.children}</CarritoContext.Provider>
}

export function useCart() {
  const contexto = useContext(CarritoContext)
  if (!contexto) {
    throw new Error('useCart debe usarse dentro de un ProveedorCarrito')
  }
  return contexto
}