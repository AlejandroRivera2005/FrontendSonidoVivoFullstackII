import { api } from './api'

export async function listarBlogs(signal, filtros) {
  const respuesta = await api.get('/blogs', { signal, params: filtros })
  return respuesta.data
}

export async function obtenerBlog(id, signal) {
  const respuesta = await api.get(`/blogs/${encodeURIComponent(id)}`, { signal })
  return respuesta.data
}

export async function crearBlog(datos) {
  const respuesta = await api.post('/blogs', datos)
  return respuesta.data
}

export async function actualizarBlog(id, datos) {
  const respuesta = await api.put(`/blogs/${id}`, datos)
  return respuesta.data
}

export async function eliminarBlog(id) {
  await api.delete(`/blogs/${id}`)
}


export async function listarCategorias(signal) {
  return (await api.get('/blogs/categorias', { signal })).data
}