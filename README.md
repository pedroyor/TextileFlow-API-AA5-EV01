# API de registro e inicio de sesión

Servicio web del caso **GA7-220501096-AA5-EV01**. Pedro Yamit Oñate Rodríguez, ficha 3336093, SENA.

## Diseño del servicio

La API recibe y responde en JSON. Usa Express para las rutas de HTTP, el controlador oficial de MongoDB para la persistencia y `scrypt` para verificar contraseñas.

| Método y ruta | Operación | Respuestas |
|---|---|---|
| `POST /api/auth/registro` | Guarda un usuario nuevo | `201` si se crea, `400` si los datos son inválidos, `409` si el usuario existe |
| `POST /api/auth/login` | Verifica el usuario y la contraseña | `200` si coinciden, `400` si los datos son inválidos, `401` si las credenciales no coinciden |

Ambas rutas reciben dos campos de tipo texto.

```json
{
  "usuario": "aprendiz_demo",
  "contrasena": "PruebaSena2026!"
}
```

El usuario admite letras, números, punto, guion y guion bajo. Tiene entre 3 y 32 caracteres y se normaliza a minúsculas. La contraseña tiene entre 8 y 128 caracteres y conserva los espacios escritos. En MongoDB se guarda el usuario, la sal, el hash y la fecha de creación. Un índice único evita registrar el mismo usuario dos veces.

Para el inicio de sesión correcto se devuelve `{"mensaje":"Autenticación satisfactoria."}`. El servicio del caso verifica las credenciales y devuelve un mensaje.

## Ejecutar en Windows

Se requiere Node.js 22.12 o posterior y MongoDB en ejecución. En PowerShell, desde esta carpeta, ejecuta:

```powershell
npm.cmd ci
npm.cmd start
```

La API queda disponible en `http://127.0.0.1:3000`. Con la configuración predeterminada usa MongoDB local en el puerto 27017 y la base `textileflow_auth_caso`. Si tu instalación usa una conexión diferente, copia `.env.example` como `.env` y edita los valores en tu computador. Git excluye el archivo `.env`.

Para consultar el registro o el inicio de sesión, envía una solicitud HTTP tipo POST a la ruta correspondiente con `Content-Type: application/json` y los datos de prueba del ejemplo.

## Material consultado

- SENA. (s. f.). *Guía de aprendizaje 7*. GA7-220501096-AA5-EV01.
- SENA. (2024). *Construcción API*. CF21 y anexo *Desarrollo API REST*.
- OWASP. (s. f.). *Password Storage Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
