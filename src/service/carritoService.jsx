import { api } from './api'

export async function obtenerCarrito(signal) {
  return (await api.get('/carrito', { signal })).data
}

export async function actualizarCantidad(id, cantidad, cantidadAnterior) {
  return (await api.put(`/carrito/items/${id}`, { cantidad, cantidadAnterior })).data
}

export async function eliminarItem(id) {
  return (await api.delete(`/carrito/items/${id}`)).data
}

export async function vaciarCarrito() {
  return (await api.delete('/carrito')).data
}