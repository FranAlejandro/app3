# Informe Técnico: ToDo App - Evaluación 3

**Fecha:** 14 de Diciembre, 2025
**Asignatura:** Programación de Aplicaciones Móviles
**Integrantes:**
*   Francisco Bernal
*   Patricio Larenas
*   Nicolas Jazme
*   Hector Humeres

---

## 1. Resumen Ejecutivo
Este informe detalla el desarrollo e implementación de una aplicación móvil para la gestión de tareas (ToDo List). La aplicación fue construida utilizando **React Native** con **Expo**, integrando funcionalidades nativas como cámara, sistema de archivos y geolocalización, conectándose a un backend remoto para la persistencia de datos y autenticación de usuarios. El objetivo principal fue crear una solución robusta que demostrara el dominio de tecnologías móviles modernas y consumo de APIs REST.

## 2. Objetivos del Proyecto
*   **Desarrollo Móvil**: Implementar una interfaz de usuario fluida y responsiva utilizando React Native.
*   **Integración Backend**: Conectar la aplicación a una API RESTfull (`todo-list.dobleb.cl`) para operaciones CRUD.
*   **Autenticación**: Implementar un flujo de login seguro con manejo de tokens JWT.
*   **Funcionalidades Nativas**: Utilizar el hardware del dispositivo (Cámara, GPS) para enriquecer la creación de tareas.

## 3. Arquitectura del Sistema

### 3.1. Stack Tecnológico
*   **Framework**: React Native (v0.81.5) con Expo SDK 52.
*   **Lenguaje**: TypeScript.
*   **Navegación**: Expo Router (File-based routing).
*   **Gestión de Estado**: React Context API (`AuthContext`, `TodoContext`).
*   **Estilos**: StyleSheet nativo y componentes temáticos.
*   **Manejo de API**: Fetch API / Axios.
*   **Persistencia Local**: `@react-native-async-storage/async-storage` (para tokens y caché básica).

### 3.2. Estructura del Proyecto
El proyecto sigue una arquitectura modular basada en `app` (rutas) y componentes reutilizables:
*   `/app`: Contiene las pantallas y la lógica de navegación.
    *   `(tabs)`: Rutas autenticadas (Lista de tareas, Perfil).
    *   `index.tsx`: Pantalla de Login.
    *   `_layout.tsx`: Configuración global y protección de rutas.
*   `/components`: Componentes de UI reutilizables (`ThemedText`, `ThemedView`, tarjetas de tareas).
*   `/context`: Lógica de negocio encapsulada (Autenticación y Tareas).
*   `/hooks`: Hooks personalizados para manejo de temas y utilidades.

## 4. Desarrollo de Funcionalidades

### 4.1. Módulo de Autenticación
Se implementó un sistema de login que valida las credenciales contra el endpoint `/auth/login`. Al recibir un token JWT exitoso, este se almacena en el dispositivo usando `AsyncStorage`, permitiendo mantener la sesión activa entre reinicios de la aplicación.
*   **Manejo de Errores**: Feedback visual en caso de credenciales inválidas.
*   **Rutas Protegidas**: Si no existe un token válido, el usuario es redirigido automáticamente a la pantalla de inicio de sesión.

### 4.2. Gestión de Tareas (CRUD)
La aplicación permite el ciclo completo de vida de una tarea:
*   **Listar**: `GET /tasks` con cabecera de autorización.
*   **Crear**: `POST /tasks` enviando JSON con título y descripción.
*   **Actualizar**: Interfaz para editar tareas, modificar texto y cambiar su estado (completada/pendiente).
*   **Eliminar**: Borrado físico de la tarea en el servidor.

### 4.3. Integración de Hardware
*   **Cámara (`expo-image-picker`)**: Permite al usuario tomar una foto o seleccionarla de la galería.
*   **Geolocalización (`expo-location`)**: Captura las coordenadas exactas (latitud, longitud) al momento de crear la tarea. Se solicitan permisos de ubicación en tiempo de ejecución.

## 5. Desafíos y Soluciones
*   **Manejo de Estado Asíncrono**: Para asegurar que la UI refleje siempre el estado del servidor, se implementaron funciones de recarga (`reload`) en el `TodoContext` que se ejecutan tras cada operación de escritura.
*   **Permisos en Android/iOS**: Se configuró `app.json` y se implementó la lógica de solicitud de permisos para asegurar el funcionamiento de la cámara y el GPS.

## 6. Conclusión
El proyecto cumple con todos los requisitos de la Evaluación 3, entregando una aplicación funcional, segura y con una experiencia de usuario pulida. La arquitectura elegida facilita la escalabilidad y el mantenimiento del código.

## 7. Referencias
*   Documentación de React Native: [reactnative.dev](https://reactnative.dev)
*   Documentación de Expo: [docs.expo.dev](https://docs.expo.dev)
