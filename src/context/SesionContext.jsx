import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import * as sesionService from '../service/sesionService'

const SesionContext = createContext(null)

export function SesionProvider(props) {
  const [sesion, setSesion] = useState(sesionService.leerSesion)
  const [verificando, setVerificando] = useState(() => Boolean(sesionService.leerToken()))
  const [errorVerificacion, setErrorVerificacion] = useState(null)
  const version = useRef(0)
  const solicitud = useRef(null)

  const cerrarSesion = useCallback(() => {
    version.current += 1
    solicitud.current?.abort()
    solicitud.current = null
    sesionService.borrarSesion()
    setSesion(null)
    setErrorVerificacion(null)
    setVerificando(false)
  }, [])

  const verificarSesion = useCallback(async () => {
    const token = sesionService.leerToken()
    if (!token) {
      cerrarSesion()
      return
    }
    const actual = ++version.current
    solicitud.current?.abort()
    const controller = new AbortController()
    solicitud.current = controller
    const vigente = () => !controller.signal.aborted && version.current === actual && sesionService.sesionVigente(token)
    setVerificando(true)
    setErrorVerificacion(null)
    try {
      const usuario = await sesionService.obtenerPerfil(controller.signal)
      if (!vigente()) return
      const nueva = { usuario, token }
      sesionService.guardarSesion(nueva)
      setSesion(nueva)
    } catch (error) {
      if (!vigente()) return
      if (error.response?.status === 401 || error.response?.status === 403) cerrarSesion()
      else setErrorVerificacion(error)
    } finally {
      if (vigente()) setVerificando(false)
      if (solicitud.current === controller) solicitud.current = null
    }
  }, [cerrarSesion])

  useEffect(() => {
    function cambioCompartido(evento) {
      if (evento.storageArea !== localStorage || (evento.key !== null && evento.key !== sesionService.claveSesion)) return
      const anterior = sesionService.leerToken()
      const perfilAnterior = sesionService.leerSesion()?.usuario
      const nueva = sesionService.adoptarSesionCompartida()
      if (anterior === (nueva?.token ?? null)) {
        if (nueva && JSON.stringify(perfilAnterior) !== JSON.stringify(nueva.usuario)) verificarSesion()
        return
      }
      version.current += 1
      solicitud.current?.abort()
      solicitud.current = null
      setSesion(nueva)
      setErrorVerificacion(null)
      setVerificando(Boolean(nueva))
      if (nueva) verificarSesion()
    }
    window.addEventListener('storage', cambioCompartido)
    window.addEventListener('sonidovivo:sesion-expirada', cerrarSesion)
    verificarSesion()
    return () => {
      version.current += 1
      solicitud.current?.abort()
      window.removeEventListener('storage', cambioCompartido)
      window.removeEventListener('sonidovivo:sesion-expirada', cerrarSesion)
    }
  }, [cerrarSesion, verificarSesion])

  async function iniciarSesion(email, password) {
    cerrarSesion()
    const actual = version.current
    const controller = new AbortController()
    solicitud.current = controller
    try {
      const nueva = await sesionService.iniciarSesion(email, password, controller.signal)
      if (controller.signal.aborted || version.current !== actual) {
        throw Object.assign(new Error('Solicitud cancelada.'), { code: 'ERR_CANCELED' })
      }
      sesionService.guardarSesion(nueva)
      setSesion(nueva)
      return nueva.usuario
    } finally {
      if (solicitud.current === controller) solicitud.current = null
    }
  }

  function sincronizarUsuario(usuario, token) {
    if (!sesionService.sesionVigente(token) || sesionService.leerSesion()?.usuario.id !== usuario.id) return
    const nueva = { usuario, token }
    sesionService.guardarSesion(nueva)
    setSesion(nueva)
  }

  const visible = !verificando && !errorVerificacion ? sesion : null
  return <SesionContext.Provider value={{ usuario: visible?.usuario ?? null, token: visible?.token ?? null, verificando, errorVerificacion, verificarSesion, iniciarSesion, cerrarSesion, sincronizarUsuario }}>{props.children}</SesionContext.Provider>
}

export function useSesion() {
  const contexto = useContext(SesionContext)
  if (!contexto) throw new Error('useSesion debe usarse dentro de un SesionProvider')
  return contexto
}