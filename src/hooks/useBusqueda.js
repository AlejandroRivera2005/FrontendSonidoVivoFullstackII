import { useEffect, useState } from 'react'

export function useBusqueda(listar, listarCategorias, texto, categoria) {
  const clave = JSON.stringify([texto, categoria])
  const [estado, setEstado] = useState({ clave: null, items: [], categorias: [], cargando: true, error: null })
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const enfocar = () => setRevision((actual) => actual + 1)
    window.addEventListener('focus', enfocar)
    return () => window.removeEventListener('focus', enfocar)
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    setEstado({ clave, items: [], categorias: [], cargando: true, error: null })
    Promise.all([listar(controller.signal, { texto, categoria }), listarCategorias(controller.signal)])
      .then(([items, categorias]) => {
        if (!controller.signal.aborted) setEstado({ clave, items, categorias, cargando: false, error: null })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setEstado({ clave, items: [], categorias: [], cargando: false, error })
      })
    return () => controller.abort()
  }, [listar, listarCategorias, texto, categoria, clave, revision])
  const visible = estado.clave === clave ? estado : { items: [], categorias: [], cargando: true, error: null }
  return { ...visible, recargar: () => setRevision((actual) => actual + 1) }
}