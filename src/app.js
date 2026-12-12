import express from 'express';
import { MongoServerError } from 'mongodb';
import { protegerContrasena, verificarContrasena } from './credenciales.js';

const formatoUsuario = /^[a-z0-9_.-]{3,32}$/;
const mensajeAccesoDenegado = 'Usuario o contraseña incorrectos.';
const leerJson = express.json({ limit: '4kb' });

function recibirJson(solicitud, respuesta, siguiente) {
  if (!solicitud.is('application/json')) {
    return respuesta.status(415).json({ mensaje: 'Envía los datos en formato JSON.' });
  }
  return siguiente();
}

function leerCredenciales(cuerpo) {
  const usuario = typeof cuerpo?.usuario === 'string' ? cuerpo.usuario.trim().toLowerCase() : '';
  const contrasena = cuerpo?.contrasena;
  if (!formatoUsuario.test(usuario) || typeof contrasena !== 'string'
    || contrasena.length < 8 || contrasena.length > 128 || !contrasena.trim()) {
    return null;
  }
  return { usuario, contrasena };
}

export function crearAplicacion(usuarios) {
  const app = express();
  app.disable('x-powered-by');

  app.post('/api/auth/registro', recibirJson, leerJson, async (solicitud, respuesta) => {
    const datos = leerCredenciales(solicitud.body);
    if (!datos) {
      return respuesta.status(400).json({
        mensaje: 'Ingresa un usuario de 3 a 32 caracteres válidos y una contraseña de 8 a 128 caracteres.',
      });
    }
    const { usuario, contrasena } = datos;
    const credencial = await protegerContrasena(contrasena);
    try {
      // El índice único en MongoDB resuelve duplicados, incluso si se registran al mismo tiempo.
      await usuarios.insertOne({ usuario, ...credencial, creadoEn: new Date() });
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11000) {
        return respuesta.status(409).json({ mensaje: 'El usuario ya está registrado.' });
      }
      throw error;
    }
    return respuesta.status(201).json({ mensaje: 'Usuario registrado correctamente.', usuario });
  });

  app.post('/api/auth/login', recibirJson, leerJson, async (solicitud, respuesta) => {
    const datos = leerCredenciales(solicitud.body);
    if (!datos) {
      return respuesta.status(400).json({ mensaje: 'Revisa el formato del usuario y la contraseña.' });
    }

    const cuenta = await usuarios.findOne({ usuario: datos.usuario });
    if (!(await verificarContrasena(datos.contrasena, cuenta))) {
      return respuesta.status(401).json({ mensaje: mensajeAccesoDenegado });
    }
    return respuesta.status(200).json({ mensaje: 'Autenticación satisfactoria.' });
  });

  app.use((_solicitud, respuesta) => {
    respuesta.status(404).json({ mensaje: 'Ruta no encontrada.' });
  });

  app.use((error, _solicitud, respuesta, siguiente) => {
    if (respuesta.headersSent) return siguiente(error);
    if (error.type === 'entity.parse.failed') {
      return respuesta.status(400).json({ mensaje: 'El JSON enviado no es válido.' });
    }
    if (error.type === 'entity.too.large') {
      return respuesta.status(413).json({ mensaje: 'La solicitud supera el tamaño permitido.' });
    }
    if (error.status === 415) {
      return respuesta.status(415).json({ mensaje: 'La codificación de la solicitud no es compatible.' });
    }
    // El cliente recibe un mensaje general. El registro omite el cuerpo de la petición.
    console.error('Error interno de la API:', error.name);
    return respuesta.status(500).json({ mensaje: 'No se pudo completar la solicitud.' });
  });

  return app;
}
