# FisioPro - CRM para Fisioterapeutas

## Descripción del Proyecto
FisioPro es una aplicación web completa de gestión (CRM) diseñada específicamente para fisioterapeutas. Permite gestionar pacientes, agendar citas, visualizar estadísticas, asignar ejercicios y ver feedback de pacientes.

## Características Principales

### 1. Dashboard
- Estadísticas clave: pacientes totales, **ingresos (solo citas pagadas)**, sesiones, promedio por día
- **🆕 Actualización automática**: Los ingresos se actualizan instantáneamente cuando se cambia el estado de pago en la vista de detalle del paciente
- Gráfico de ingresos mensuales
- Gráfico de ocupación semanal
- **Gráfico de encuestas y feedback de pacientes** con puntuación por categoría:
  - Atención
  - Instalaciones
  - Resultados
  - Puntualidad
  - Comunicación
- Lista de citas recientes

### 2. Gestión de Pacientes
- Registro de pacientes con datos completos
- Búsqueda por nombre, email o teléfono
- Listado ordenado alfabéticamente
- **🆕 Vista de Detalle de Paciente**: Al hacer clic en el nombre de un paciente se accede a:
  - Información completa del paciente (nombre, teléfono, email)
  - **Próximas citas agendadas** con fecha, hora y precio
  - **Historial completo de atenciones** ordenado por fecha
  - **Estado de pago por cita** con toggle para marcar como pagada/no pagada
  - **Notas de tratamiento** editables para cada cita completada
  - **Resumen estadístico**: total de citas, citas completadas, ingresos totales, pendiente de pago

### 3. Gestión de Citas
- Calendario visual mensual con indicadores de ocupación
- **Agendamiento de citas individuales y múltiples**
- **🆕 Sistema de agendamiento múltiple con Wizard de 4 pasos**:
  - **Paso 1 - Paciente**: Selección de paciente y precio por sesión
  - **Paso 2 - Fechas**: Calendario visual interactivo con react-day-picker
    - Selección múltiple de fechas
    - Indicadores de disponibilidad por día (azul = ocupado, rojo = 10+ citas)
    - Badges con conteo de citas existentes por fecha
  - **Paso 3 - Horarios**: Asignación de hora para cada fecha seleccionada
    - Horarios disponibles: 8:00 - 18:30 en intervalos de 30 min
    - Indicador de "X horarios disponibles" por fecha
    - Horarios ocupados marcados como deshabilitados
  - **Paso 4 - Revisión**: Confirmación final con resumen completo
    - Listado de todas las citas a crear
    - Detección y alerta de conflictos en tiempo real
    - Total a pagar calculado automáticamente
  - **🎯 Footer fijo con botones de navegación**: Siempre visibles, fuera del scroll
    - Navegación contextual según el paso actual
    - Validación antes de permitir avance
- **🆕 Integración con Google Calendar**: Sincronización automática de citas
  - Conexión OAuth 2.0 segura
  - Creación automática de eventos al agendar citas
  - Actualización de eventos al cambiar estado
  - Eliminación de eventos al cancelar citas
  - Recordatorios automáticos (30 min y 1 día antes)
- Vista diaria con horarios
- Estados: agendada, completada, cancelada
- Resumen de ingresos por día
- **🆕 Filtros avanzados**:
  - Filtro por paciente
  - Filtro por rango de fechas (desde/hasta)
  - Botón para limpiar filtros
- **🆕 Edición en grupo**:
  - Selección múltiple de citas con checkboxes
  - Botón "Seleccionar Todas / Deseleccionar Todas"
  - Acciones en grupo: completar, cancelar, eliminar
  - Diálogo de confirmación para acciones masivas
  - Auto-reset de selección al cambiar filtros o fecha

### 4. Biblioteca de Ejercicios
- Catálogo completo de ejercicios terapéuticos
- Filtros por categoría y búsqueda
- Selección múltiple de ejercicios
- Asignación de ejercicios a pacientes específicos
- Categorías: Cervical, Lumbar, Rodilla, Tobillo, Hombro
- Niveles de dificultad: Fácil, Moderado, Avanzado

### 5. Portal del Paciente
- Vista exclusiva para pacientes
- Acceso a ejercicios asignados con imágenes personalizadas
- Sistema de seguimiento de progreso
- Marcado de ejercicios completados
- 6 ejercicios con imágenes personalizadas

## Diseño
- **Estilo**: Inspirado en Monday.com
- **Sidebar**: Azul vibrante (#2E93FF) con iconos blancos
- **Tipografía**: Headers grandes (4xl), espaciado generoso (p-8)
- **Paleta**: Azul médico profesional con acentos modernos
- **Componentes**: Shadcn UI + Tailwind CSS
- **Gráficos**: Recharts para visualización de datos

## Configuración Técnica
- **Stack**: React + TypeScript + Express + Vite
- **UI**: Shadcn/ui + Tailwind CSS
- **Iconos**: Lucide React
- **Ruteo**: Wouter
- **Estado**: TanStack Query
- **Gráficos**: Recharts
- **Formularios**: React Hook Form + Zod
- **Base de datos**: PostgreSQL con Drizzle ORM
- **API**: RESTful API con Express (todas las endpoints en /api/*)

## Pricing
- Precio fijo por sesión: **$150**

## Datos de Ejemplo
La aplicación incluye datos de ejemplo para demostración:
- 12 pacientes registrados
- Múltiples citas agendadas y completadas
- Ejercicios categorizados por área del cuerpo
- Feedback de pacientes con puntuaciones de 4.5-4.9/5.0

## Páginas Principales
1. `/` - Dashboard con estadísticas y gráficos
2. `/pacientes` - Gestión de pacientes (lista completa)
3. **🆕 `/pacientes/:id`** - Vista de detalle de paciente con historial completo
4. `/citas` - Calendario y gestión de citas
5. `/ejercicios` - Biblioteca de ejercicios
6. `/portal-paciente` - Portal para pacientes

## Arquitectura Backend

### Base de Datos (PostgreSQL + Drizzle ORM)
Esquema completo con 6 tablas principales:
- **patients**: Información de pacientes (id, name, email, phone)
- **appointments**: Citas médicas (id, patientId, date, time, status, price, **isPaid**, **treatmentNotes**, googleCalendarEventId)
- **exercises**: Catálogo de ejercicios (id, name, category, duration, difficulty, imageUrl)
- **patient_exercises**: Relación muchos-a-muchos entre pacientes y ejercicios (assignedAt, completed)
- **patient_feedback**: Encuestas de satisfacción (patientId, appointmentId, attention, facilities, results, punctuality, communication, comments)
- **google_calendar_settings**: Configuración de OAuth para Google Calendar (accessToken, refreshToken, expiryDate, isActive)

### API REST (Express)
Endpoints completos implementados:
- **GET/POST /api/patients** - CRUD de pacientes
- **🆕 GET /api/patients/:id/history** - Obtener historial completo del paciente (citas y ejercicios)
- **GET/POST /api/appointments** - Gestión de citas (individuales y múltiples)
- **🆕 PATCH /api/appointments/:id/treatment** - Actualizar notas de tratamiento y estado de pago
- **GET /api/exercises** - Catálogo de ejercicios
- **POST /api/patient-exercises** - Asignación de ejercicios
- **POST /api/patient-feedback** - Registro de feedback
- **GET /api/stats/dashboard** - Estadísticas agregadas para dashboard
- **GET /api/feedback/stats** - Estadísticas de encuestas
- **GET /api/auth/google/url** - Obtener URL de autorización OAuth
- **GET /api/auth/google/callback** - Callback de OAuth de Google
- **GET /api/google-calendar/status** - Verificar estado de conexión
- **POST /api/google-calendar/disconnect** - Desconectar Google Calendar

### Frontend-Backend Integration
- TanStack Query para fetching de datos con cache automático
- **🆕 Mutaciones optimizadas en PatientDetail**: 
  - `updateNotesMutation` - Solo invalida historial del paciente (no afecta dashboard)
  - `updatePaymentMutation` - Invalida historial del paciente Y dashboard (actualización automática de ingresos)
- Validación con Zod en backend y frontend
- Manejo de estados de carga y errores

## Estado del Proyecto
**✅ INTEGRACIÓN BACKEND COMPLETA** - Todas las páginas conectadas a PostgreSQL

### Páginas Integradas con API:
1. ✅ **Dashboard** - Estadísticas en tiempo real desde la base de datos
2. ✅ **Pacientes** - CRUD completo con persistencia y navegación a vista de detalle
3. ✅ **🆕 Detalle de Paciente** - Vista completa con historial, estado de pago y notas de tratamiento
4. ✅ **Ejercicios** - Catálogo y asignación desde API
5. ✅ **Citas** - Gestión completa de citas (crear, ver, actualizar estado)
6. ✅ **Portal Paciente** - Ejercicios asignados con seguimiento de progreso

## Última Actualización
- Fecha: Octubre 25, 2025
- Cambios recientes:
  - **🎯 WIZARD MEJORADO DE AGENDAMIENTO MÚLTIPLE**: Refactorización completa del flujo de 4 pasos
    - **Footer fijo con navegación contextual**: Botones siempre visibles fuera del área de scroll
    - **Estructura robusta de diálogo**: DialogHeader (fijo) → Contenido scrollable → Footer fijo
    - **Función `renderFooterButtons()`**: Renderiza botones apropiados según el paso actual
    - **Validación por paso**: Botones habilitados/deshabilitados según validación
    - **Calendario visual con react-day-picker**: Selección múltiple de fechas con indicadores de disponibilidad
    - **Badges informativos**: Conteo de citas existentes y horarios disponibles por fecha
    - **Detección de conflictos**: Alertas en tiempo real para horarios ya ocupados
    - **UX mejorada**: Flujo guiado paso a paso con navegación clara (Atrás/Continuar/Confirmar)
  - **✅ FIX: AGREGAR PACIENTES DESDE DASHBOARD**: Reparada funcionalidad para crear pacientes desde el Dashboard
    - Implementada mutación TanStack Query para POST /api/patients
    - Invalidación de cache automática (['/api/patients'] y ['/api/stats/dashboard'])
    - Notificaciones toast de éxito/error
    - Test e2e confirmó que pacientes se guardan correctamente en la base de datos
    - Los pacientes creados ahora aparecen inmediatamente en todas las vistas
  - **🆕 FILTROS Y EDICIÓN EN GRUPO EN CITAS**: Nueva funcionalidad avanzada para gestión masiva de citas
    - **Filtros**: Por paciente y rango de fechas con botón para limpiar
    - **Selección múltiple**: Checkboxes individuales + botón "Seleccionar Todas"
    - **Acciones en grupo**: Completar, cancelar o eliminar múltiples citas a la vez
    - **Auto-reset inteligente**: La selección se limpia al cambiar filtros o fecha
    - **Diálogos de confirmación**: Prevención de errores con confirmación antes de ejecutar acciones masivas
    - **Manejo mejorado de errores**: El endpoint PATCH ahora maneja fallos de Google Calendar sin afectar las operaciones
  - **🆕 SIDEBAR AUTO-CIERRE**: El menú lateral se cierra automáticamente al seleccionar una opción
  - **🆕 ACTUALIZACIÓN AUTOMÁTICA DE DASHBOARD**: Los ingresos del dashboard se actualizan instantáneamente al cambiar el estado de pago en la vista de paciente
    - Backend actualizado para calcular revenue solo de citas completadas Y pagadas
    - Mutaciones separadas en frontend para optimización (notas vs. pago)
    - Invalidación inteligente de cache: solo el toggle de pago afecta al dashboard
    - Test e2e exitoso confirmando actualización automática (+$150 al marcar como pagada)
  - **🆕 VISTA DE DETALLE DE PACIENTE**: Nueva página con información completa
    - Navegación desde la lista de pacientes (click en nombre)
    - Historial completo de atenciones ordenado por fecha
    - Próximas citas agendadas
    - Sistema de estado de pago por cita (pagada/no pagada)
    - Notas de tratamiento editables para cada cita
    - Resumen con estadísticas clave (total de citas, ingresos, pendientes)
    - Nuevos endpoints: GET /api/patients/:id/history, PATCH /api/appointments/:id/treatment
    - Nuevos campos en appointments: isPaid, treatmentNotes
  - **INTEGRACIÓN CON GOOGLE CALENDAR**: Sincronización automática bidireccional
    - Servicio OAuth 2.0 completo (`server/googleCalendar.ts`)
    - Endpoints de autenticación y gestión de tokens
    - Sincronización automática al crear/actualizar/eliminar citas
    - UI de conexión/desconexión en página de Citas
    - Documentación completa en `GOOGLE_CALENDAR_SETUP.md`
    - Manejo automático de refresh tokens
    - Recordatorios configurados (30 min y 1 día antes)
  - **✨ INTEGRACIÓN COMPLETA**: Todas las páginas ahora usan datos persistentes de PostgreSQL
  - **Citas**: Creación individual/múltiple, actualización de estado, cálculo dinámico de ingresos
  - **Portal Paciente**: Selector de paciente, carga de ejercicios asignados, tracking de completitud
  - **Manejo de errores**: Toasts de éxito/error basados en resultado real de API
  - **Validación**: Zod en todos los endpoints del backend
  - **Seed de datos**: Base de datos poblada con 12 pacientes, 29 citas, 12 ejercicios
  - Renombrado de "FisioCRM" a "FisioPro"
  - Diseño estilo Monday.com con sidebar azul vibrante
  - Gráficos de feedback de pacientes y estadísticas
  - 6 imágenes personalizadas de ejercicios integradas

## Configuración de Google Calendar

Para habilitar la sincronización con Google Calendar, sigue estos pasos:

1. **Configurar Google Cloud Console**
   - Crear proyecto en Google Cloud Console
   - Habilitar Google Calendar API
   - Configurar pantalla de consentimiento OAuth
   - Crear credenciales OAuth 2.0

2. **Agregar Variables de Entorno**
   ```
   GOOGLE_CLIENT_ID=tu_client_id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=tu_client_secret
   GOOGLE_REDIRECT_URI=https://tu-dominio.repl.co/api/auth/google/callback
   ```

3. **Conectar desde la Aplicación**
   - Ir a la página de Citas
   - Hacer clic en "Conectar Google Calendar"
   - Autorizar el acceso

Para más detalles, consulta el archivo `GOOGLE_CALENDAR_SETUP.md`.
