import { MongoClient } from 'mongodb';
import { crearAplicacion } from './app.js';

const host = '127.0.0.1';
const puerto = Number(process.env.PORT ?? 3000);
const uri = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017';
const base = process.env.MONGODB_DB ?? 'textileflow_auth_caso';

if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) {
  console.error('Configura PORT como un número entre 1 y 65535.');
  process.exit(1);
}

let cliente;
try {
  cliente = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  await cliente.connect();
  const usuarios = cliente.db(base).collection('usuarios');
  await usuarios.createIndex({ usuario: 1 }, { unique: true });

  // Se inicia HTTP cuando MongoDB y el índice para evitar duplicados están listos.
  const servidor = crearAplicacion(usuarios).listen(puerto, host);
  servidor.once('listening', () => {
    console.log(`API de autenticación disponible en http://${host}:${puerto}`);
  });
  servidor.once('error', async (error) => {
    console.error('No se pudo abrir el puerto de la API:', error.code ?? error.name);
    await cliente.close();
    process.exitCode = 1;
  });

  function cerrar() {
    servidor.close(() => void cliente.close());
  }
  process.once('SIGINT', cerrar);
  process.once('SIGTERM', cerrar);
} catch (error) {
  console.error('No se pudo iniciar la API. Revisa MongoDB y el archivo .env:', error.name);
  await cliente?.close();
  process.exitCode = 1;
}
