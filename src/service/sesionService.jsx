import { api } from './api'

export const claveSesion = 'sonidovivo_sesion_api'

function leerPersistida() {
  try {
    const sesion = JSON.parse(localStorage.getItem(claveSesion))
    return typeof sesion?.token === 'string' && sesion.token && sesion.usuario ? sesion : null
  } catch {
    return null
  }
}

let sesionLocal = leerPersistida()

export function leerSesion() {
  return sesionLocal
}

export function leerToken() {
  return sesionLocal?.token ?? null
}

export function sesionVigente(token) {
  return Boolean(token && token === leerToken() && token === leerPersistida()?.token)
}

export function adoptarSesionCompartida() {
  sesionLocal = leerPersistida()
  return sesionLocal
}

export function guardarSesion(sesion) {
  const contenido = JSON.stringify(sesion)
  if (localStorage.getItem(claveSesion) !== contenido) localStorage.setItem(claveSesion, contenido)
  sesionLocal = sesion
}

export function borrarSesion() {
  const token = leerToken()
  sesionLocal = null
  if (token && leerPersistida()?.token === token) localStorage.removeItem(claveSesion)
}

export async function iniciarSesion(email, password, signal) {
  const respuesta = await api.post('/auth/login', { email, password }, { signal })
  const { usuario, token } = respuesta.data ?? {}
  if (!usuario || typeof token !== 'string' || !token) throw new Error('El servidor no devolvió una sesión válida.')
  return { usuario, token }
}

export async function registrar(datos) {
  const respuesta = await api.post('/auth/registro', datos)
  return respuesta.data.usuario
}

export async function obtenerPerfil(signal) {
  const respuesta = await api.get('/auth/perfil', { signal })
  return respuesta.data
}