# 📱 ToDo App (Evaluación 3)

> Aplicación móvil profesional desarrollada en React Native y Expo, diseñada para la gestión eficiente de tareas con sincronización en la nube.

![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo-1B1F23?style=for-the-badge&logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)

---

## � Descripción
Esta aplicación permite a los usuarios gestionar sus tareas diarias de manera segura y eficiente. A diferencia de una lista de tareas simple, esta app integra funcionalidades avanzadas del dispositivo móvil, permitiendo adjuntar **evidencia fotográfica** y **geolocalización** a cada tarea. Todos los datos se sincronizan en tiempo real con un backend RESTful.

## ✨ Características Principales

*   **🔐 Autenticación Robusta**: Inicio de sesión seguro con JWT y persistencia de sesión.
*   **☁️ Sincronización Cloud**: Todas las tareas se guardan en un servidor remoto.
*   **📸 Evidencia Visual**: Toma fotos o sube imágenes desde tu galería para documentar tus tareas.
*   **📍 Geolocalización**: Registra automáticamente dónde se creó la tarea.
*   **🎨 UI/UX Moderna**: Interfaz limpia, soporte para modo oscuro y feedback háptico.

---

## 🚀 Comenzando

Sigue estas instrucciones para ejecutar el proyecto en tu máquina local.

### Prerrequisitos
*   Node.js (LTS recomendado)
*   Dispositivo móvil con Expo Go instalado (o Emulador Android/iOS)

### Instalación

1.  **Clona el repositorio:**
    ```bash
    git clone https://github.com/FranAlejandro/app3.git
    cd ToDo2
    ```

2.  **Instala las dependencias:**
    ```bash
    npm install
    # Si encuentras errores de dependencias de expo:
    npx expo install --fix
    ```

3.  **Ejecuta la aplicación:**
    ```bash
    npx expo start -c
    ```

4.  **Escanea el QR:** Usa la app Expo Go en tu teléfono para escanear el código QR que aparece en la terminal.

---

## � Estructura del Proyecto

*   `app/`: Pantallas y navegación (Expo Router).
*   `components/`: Componentes UI reutilizables.
*   `context/`: Lógica de estado global (Auth, Tareas).
*   `docs/`: Documentación del proyecto e informe técnico.
*   `hooks/`: Hooks personalizados.

## 📄 Documentación Adicional
Para más detalles sobre la arquitectura y desarrollo, revisa el [Informe Técnico](docs/INFORME_TECNICO.md).

---

## � Autores
*   Francisco Bernal
*   Patricio Larenas
*   Nicolas Jazme
*   Hector Humeres

Realizado para la asignatura de **Programación de Aplicaciones Móviles**.