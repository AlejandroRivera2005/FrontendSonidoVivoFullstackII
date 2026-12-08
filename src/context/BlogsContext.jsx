import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import * as blogService from '../service/blogService'
import { sesionVigente } from '../service/sesionService'

const BlogsContext = createContext(null)

export function BlogsProvider(props) {
  const [blogs, setBlogs] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const secuencia = useRef(0)
  const solicitud = useRef(null)

  const recargar = useCallback(async () => {
    const numero = ++secuencia.current
    solicitud.current?.abort()
    const controller = new AbortController()
    solicitud.current = controller
    const vigente = () => numero === secuencia.current && !controller.signal.aborted
    setCargando(true)
    setError(null)
    try {
      const lista = await blogService.listarBlogs(controller.signal)
      if (vigente()) setBlogs(lista)
      return lista
    } catch (error) {
      if (vigente()) setError(error)
      throw error
    } finally {
      if (vigente()) setCargando(false)
      if (solicitud.current === controller) solicitud.current = null
    }
  }, [])

  useEffect(() => () => {
    secuencia.current += 1
    solicitud.current?.abort()
  }, [])

  function exigirSesion(token) {
    if (!sesionVigente(token)) throw Object.assign(new Error('La sesión cambió.'), { code: 'ERR_CANCELED' })
  }

  async function crear(datos, token) {
    exigirSesion(token)
    const blog = await blogService.crearBlog(datos)
    await recargar().catch(() => {})
    return blog
  }

  async function actualizar(id, datos, token) {
    exigirSesion(token)
    const blog = await blogService.actualizarBlog(id, datos)
    await recargar().catch(() => {})
    return blog
  }

  async function eliminar(id, token) {
    exigirSesion(token)
    await blogService.eliminarBlog(id)
    await recargar().catch(() => {})
  }

  return <BlogsContext.Provider value={{ blogs, cargando, error, recargar, crear, actualizar, eliminar }}>{props.children}</BlogsContext.Provider>
}

export function useBlogs() {
  const contexto = useContext(BlogsContext)
  const recargar = contexto?.recargar
  useEffect(() => {
    if (recargar) recargar().catch(() => {})
  }, [recargar])
  if (!contexto) throw new Error('useBlogs debe usarse dentro de BlogsProvider.')
  return contexto
}