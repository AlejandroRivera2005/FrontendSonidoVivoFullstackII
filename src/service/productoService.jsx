import { api } from './api'

export async function listarProductos(signal, filtros) {
  const respuesta = await api.get('/productos', { signal, params: filtros })
  return respuesta.data
}

export async function obtenerProducto(id, signal) {
  const respuesta = await api.get(`/productos/${encodeURIComponent(id)}`, { signal })
  return respuesta.data
}

export async function crearProducto(datos) {
  const respuesta = await api.post('/productos', datos)
  return respuesta.data
}

export async function actualizarProducto(id, cambios) {
  const respuesta = await api.put(`/productos/${id}`, cambios)
  return respuesta.data
}

export async function eliminarProducto(id) {
  await api.delete(`/productos/${id}`)
}

export async function listarCategorias(signal) {
  return (await api.get('/productos/categorias', { signal })).data
}