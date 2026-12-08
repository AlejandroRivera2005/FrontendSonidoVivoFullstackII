import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { ProveedorCarrito, useCart } from './CarritoContext'
import * as servicio from '../service/carritoService'

const sesion = vi.hoisted(() => ({ usuario: { id: 1 }, token: 'token', verificando: false, errorVerificacion: null }))
vi.mock('./SesionContext', () => ({ useSesion: () => sesion }))
vi.mock('../service/sesionService', () => ({ sesionVigente: (token) => token === sesion.token && Boolean(token) }))
vi.mock('../service/carritoService', () => ({ obtenerCarrito: vi.fn(), actualizarCantidad: vi.fn(), eliminarItem: vi.fn(), vaciarCarrito: vi.fn() }))

const guitarra = { id: 1, nombre: 'Guitarra', precio: 15990, stock: 2 }
const vacio = { items: [], totalItems: 0, totalPrecio: 0, puedeComprar: false }
const carrito = (cantidad) => ({ items: [{ producto: guitarra, cantidad, subtotal: cantidad * guitarra.precio, disponible: true }], totalItems: cantidad, totalPrecio: cantidad * guitarra.precio, puedeComprar: true })

function wrapper(props) {
  return <ProveedorCarrito>{props.children}</ProveedorCarrito>
}

beforeEach(() => {
  vi.resetAllMocks()
  sesion.usuario = { id: 1 }
  sesion.token = 'token'
  servicio.obtenerCarrito.mockResolvedValue(vacio)
})

async function montar() {
  const resultado = renderHook(() => useCart(), { wrapper })
  await waitFor(() => expect(resultado.result.current.cargando).toBe(false))
  return resultado
}

describe('CarritoContext', () => {
  it('recupera el carrito persistido', async () => {
    servicio.obtenerCarrito.mockResolvedValue(carrito(1))
    const { result } = await montar()
    expect(result.current.totalPrecio).toBe(15990)
  })

  it('aplica el resultado del backend al agregar', async () => {
    servicio.actualizarCantidad.mockResolvedValue(carrito(1))
    const { result } = await montar()
    await act(async () => { await result.current.add(guitarra) })
    expect(servicio.actualizarCantidad).toHaveBeenCalledWith(1, 1, 0)
    expect(result.current.totalItems).toBe(1)
  })

  it('incrementa y respeta el stock', async () => {
    servicio.obtenerCarrito.mockResolvedValue(carrito(1))
    servicio.actualizarCantidad.mockResolvedValue(carrito(2))
    const { result } = await montar()
    await act(async () => { await result.current.increment(1) })
    expect(servicio.actualizarCantidad).toHaveBeenCalledWith(1, 2, 1)
    await act(async () => { expect(await result.current.add(guitarra)).toBe(false) })
    expect(servicio.actualizarCantidad).toHaveBeenCalledTimes(1)
  })

  it('quita un producto mediante la API', async () => {
    servicio.obtenerCarrito.mockResolvedValue(carrito(1))
    servicio.eliminarItem.mockResolvedValue(vacio)
    const { result } = await montar()
    await act(async () => { await result.current.remove(1) })
    expect(result.current.items).toEqual([])
  })

  it('oculta el carrito de la cuenta anterior', async () => {
    servicio.obtenerCarrito.mockResolvedValue(carrito(1))
    const { result, rerender } = await montar()
    sesion.usuario = null
    sesion.token = null
    rerender()
    expect(result.current.items).toEqual([])
  })

  it('exige el proveedor', () => {
    expect(() => renderHook(() => useCart())).toThrow(/ProveedorCarrito/)
  })
})