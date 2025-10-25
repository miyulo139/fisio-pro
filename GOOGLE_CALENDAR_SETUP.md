# Configuración de Google Calendar para FisioPro

Esta guía te ayudará a conectar FisioPro con Google Calendar para sincronizar automáticamente las citas.

## Paso 1: Crear Proyecto en Google Cloud Console

1. Ve a [Google Cloud Console](https://console.cloud.google.com/)
2. Crea un nuevo proyecto o selecciona uno existente
3. Dale un nombre como "FisioPro Calendar Integration"

## Paso 2: Habilitar Google Calendar API

1. En el menú lateral, ve a **APIs y Servicios → Biblioteca**
2. Busca "Google Calendar API"
3. Haz clic en **Habilitar**

## Paso 3: Configurar Pantalla de Consentimiento OAuth

1. Ve a **APIs y Servicios → Pantalla de consentimiento de OAuth**
2. Selecciona **Externo** como tipo de usuario
3. Completa la información requerida:
   - **Nombre de la aplicación**: FisioPro
   - **Correo de asistencia al usuario**: Tu correo electrónico
   - **Logotipo de la aplicación**: (Opcional)
   - **Correo del desarrollador**: Tu correo electrónico
4. Haz clic en **Guardar y continuar**
5. En **Ámbitos (Scopes)**:
   - Haz clic en "Agregar o quitar ámbitos"
   - Busca y selecciona: `https://www.googleapis.com/auth/calendar`
   - Guarda y continúa
6. En **Usuarios de prueba**:
   - Agrega tu correo electrónico como usuario de prueba
   - Guarda y continúa

## Paso 4: Crear Credenciales OAuth 2.0

1. Ve a **APIs y Servicios → Credenciales**
2. Haz clic en **Crear credenciales → ID de cliente de OAuth 2.0**
3. Selecciona **Aplicación web** como tipo de aplicación
4. Configura lo siguiente:
   - **Nombre**: FisioPro Web Client
   - **Orígenes de JavaScript autorizados**: 
     - `http://localhost:5000`
     - (Opcional) Tu dominio de producción si lo tienes
   - **URIs de redireccionamiento autorizados**:
     - `http://localhost:5000/api/auth/google/callback`
     - (Opcional) Tu dominio de producción + `/api/auth/google/callback`
5. Haz clic en **Crear**

## Paso 5: Copiar las Credenciales

Después de crear las credenciales, verás una ventana con:
- **ID de cliente** (Client ID)
- **Secreto del cliente** (Client Secret)

**¡IMPORTANTE!** Copia estas credenciales, las necesitarás para el siguiente paso.

## Paso 6: Configurar Variables de Entorno en Replit

En tu proyecto de Replit, necesitas agregar las siguientes variables de entorno como **secretos**:

1. Haz clic en el ícono de candado 🔒 en el panel izquierdo (Secrets)
2. Agrega los siguientes secretos:

```
GOOGLE_CLIENT_ID=tu_client_id_aqui.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=tu_client_secret_aqui
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback
```

### Para Replit:
- Reemplaza `localhost:5000` con tu URL de Replit si estás en desarrollo
- Para producción, usa tu dominio real

**Ejemplo para Replit:**
```
GOOGLE_REDIRECT_URI=https://tu-repl-name.tu-username.repl.co/api/auth/google/callback
```

## Paso 7: Conectar Google Calendar desde la Aplicación

1. Reinicia el servidor de la aplicación
2. Ve a la página de Citas en FisioPro
3. Busca el botón "Conectar Google Calendar"
4. Haz clic y autoriza el acceso
5. Serás redirigido de vuelta a la aplicación
6. ¡Listo! Ahora las citas se sincronizarán automáticamente

## Solución de Problemas

### Error: "redirect_uri_mismatch"
- Verifica que el `GOOGLE_REDIRECT_URI` en tus secretos coincida exactamente con la URI configurada en Google Cloud Console
- Asegúrate de incluir `http://` o `https://` según corresponda

### Error: "Access blocked: This app's request is invalid"
- Verifica que hayas agregado tu correo como usuario de prueba en la pantalla de consentimiento OAuth
- Asegúrate de que el ámbito `https://www.googleapis.com/auth/calendar` esté configurado

### Las citas no se sincronizan
- Verifica que el botón muestre "Conectado" o "Connected"
- Revisa los logs del servidor para ver si hay errores
- Intenta desconectar y volver a conectar

## Características de la Sincronización

Una vez conectado Google Calendar, FisioPro:
- ✅ Crea eventos automáticamente cuando se agenda una cita
- ✅ Incluye el nombre del paciente en el título del evento
- ✅ Establece recordatorios (30 minutos antes y 1 día antes)
- ✅ Actualiza eventos cuando cambias el estado de una cita
- ✅ Elimina eventos si cancelas una cita

## Seguridad

- Las credenciales de Google se almacenan de forma segura en la base de datos
- Los tokens se cifran automáticamente
- El acceso se puede revocar en cualquier momento desde la aplicación
- Solo tienes acceso a tu propio calendario

## Notas Adicionales

- La primera vez que conectas puede tardar unos segundos
- Los cambios en las citas se reflejan en Google Calendar en tiempo real
- Puedes desconectar Google Calendar en cualquier momento
- Los eventos creados previamente permanecerán en tu calendario

---

¿Necesitas ayuda? Contacta al soporte técnico.
