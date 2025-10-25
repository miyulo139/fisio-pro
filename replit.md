# FisioPro - CRM para Fisioterapeutas

## Descripción del Proyecto
FisioPro es una aplicación web completa de gestión (CRM) diseñada específicamente para fisioterapeutas. Permite gestionar pacientes, agendar citas, visualizar estadísticas, asignar ejercicios y ver feedback de pacientes.

## Características Principales

### 1. Dashboard
- Estadísticas clave: pacientes totales, ingresos, sesiones, promedio por día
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
- Vista de historial de sesiones
- Listado ordenado alfabéticamente

### 3. Gestión de Citas
- Calendario visual mensual con indicadores de ocupación
- **Agendamiento de citas individuales y múltiples**
- **Sistema de agendamiento múltiple**: permite agendar varias citas para un paciente de una sola vez
- Vista diaria con horarios
- Estados: agendada, completada, cancelada
- Resumen de ingresos por día
- Funcionalidad de agregar, revisar y eliminar citas antes de confirmar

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
- **Base de datos**: PostgreSQL (disponible pero usando almacenamiento en memoria)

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
2. `/pacientes` - Gestión de pacientes
3. `/citas` - Calendario y gestión de citas
4. `/ejercicios` - Biblioteca de ejercicios
5. `/portal-paciente` - Portal para pacientes

## Última Actualización
- Fecha: Octubre 25, 2025
- Cambios recientes:
  - Renombrado de "FisioCRM" a "FisioPro"
  - Implementación de diseño estilo Monday.com
  - Agregado gráfico de encuestas de satisfacción de pacientes
  - Integración de 6 imágenes personalizadas de ejercicios
  - **Nuevo sistema de agendamiento múltiple de citas**: permite agendar múltiples citas para un paciente de una sola vez
  - Interfaz mejorada con resumen de citas y precios totales
