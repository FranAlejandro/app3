# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Key commands

This is an Expo + Expo Router React Native project. All commands are run from the repo root.

### Install dependencies

```bash
npm install
```

### Run the app

- Start Expo dev server (interactive target selection):

```bash
npm start
```

- Run directly on a specific platform:

```bash
npm run android   # Start on Android emulator or connected device
npm run ios       # Start on iOS simulator (macOS only)
npm run web       # Start in the browser
```

### Linting

ESLint is configured via `eslint.config.js` with `eslint-config-expo`.

```bash
npm run lint
```

There are currently no explicit test scripts defined in `package.json`.

### Project reset

Expo’s template reset script is available:

```bash
npm run reset-project
```

Use this only when you explicitly want to clear and reinitialize the project structure/config created by Expo.

## High-level architecture

### Runtime stack

- **UI runtime**: React Native + Expo (`expo`), with web support via `react-native-web`.
- **Navigation**: `expo-router` with file-based routing under `app/`.
- **State**:
  - Authentication state via `AuthContext` in `context/AuthContext.tsx`.
  - Per-user tasks via `TodoContext` in `context/TodoContext.tsx`.
- **Persistence**:
  - `@react-native-async-storage/async-storage` for users, current session, and per-user task lists.
  - `expo-file-system` for persisting task photos into an internal `task_photos/` directory.

### Routing and layout

- `app/_layout.tsx` is the root layout for Expo Router:
  - Wraps the tree with `AuthProvider` and `TodoProvider`, ensuring `useAuth` and `useTodo` are available throughout the app.
  - Configures React Navigation `ThemeProvider` using a custom `useColorScheme` hook.
  - Defines a root `Stack` with four key routes:
    - `index` – login screen.
    - `register` – registration screen.
    - `(tabs)` – authenticated tabbed area.
    - `modal` – a generic modal.
  - Contains central **auth-driven navigation logic**:
    - Tracks `isAuthenticated` and `isLoading` from `useAuth`.
    - Uses `useSegments`/`useRouter` to redirect between login/register and tabbed screens.
    - Handles first-load vs. post-init auth changes differently to avoid navigation loops and race conditions.

- `app/index.tsx` (login screen):
  - Uses `useAuth()` for `login`, `isAuthenticated`, and `authLoading`.
  - Manages local form state (email, password) and a local `isLoading` flag for the login request.
  - On successful login, calls `router.replace('/(tabs)')`; the root layout also observes auth state and may redirect, so changes here should be coordinated with `_layout.tsx`.

- `app/(tabs)/_layout.tsx` (tab navigator):
  - Uses `Tabs` from `expo-router` to define the authenticated area.
  - Guards access via `useAuth()`:
    - While `isLoading` is true, shows a loading screen.
    - When `!isAuthenticated`, immediately `<Redirect href="/" />` back to the login route.
  - Configures visual behavior:
    - Custom `HapticTab` wrapper for tab presses.
    - `IconSymbol` for platform-specific icons.
    - Color theming from `constants/theme.ts` via `useColorScheme`.
  - Defines two tab routes:
    - `index` – main task list.
    - `profile` – user profile and stats.

### Contexts and data model

- `context/AuthContext.tsx`:
  - Maintains simple email/password-based auth with **no backend**; all data is local.
  - Keys:
    - `USERS_STORAGE_KEY = '@users'` – array of `{ email, password }` records.
    - `CURRENT_USER_KEY = '@currentUser'` – currently logged in user’s email.
  - On startup, reads `CURRENT_USER_KEY` to restore the session and sets `isLoading` until this is done.
  - `register(email, password)`:
    - Validates presence, email format, and minimum password length.
    - Checks for existing users by case-insensitive email.
    - Appends a new `User` to the list and persists.
  - `login(email, password)`:
    - Validates presence and looks up the user by email.
    - Compares passwords and, on success, stores `CURRENT_USER_KEY` and updates `email` state.
  - `logout()` clears `CURRENT_USER_KEY` and resets `email` to empty.
  - `useAuth()` enforces that it must be called under `AuthProvider`.

- `context/TodoContext.tsx`:
  - `Task` model includes `id`, `title`, optional `description`, optional `photoUri` and `location`, `completed`, `createdAt`, and `userEmail`.
  - Uses per-user storage key derived from the currently authenticated user’s email:

    ```ts
    const TASKS_KEY_PREFIX = '@tasks:'; // final key is `@tasks:${email}`
    ```

  - On auth change, recomputes `storageKey` and reloads user-specific tasks.
  - Photo handling:
    - Ensures a `task_photos/` directory exists under `FileSystem.documentDirectory`.
    - When a task is created with a `photoUri`, copies the image into this directory and stores the new path.
    - On task deletion, attempts to delete the corresponding photo file (idempotent).
  - Provides async CRUD operations and `reload()`:
    - `addTask`, `deleteTask`, `editTask`, `toggleComplete`, `reload` all persist back to AsyncStorage.
  - `useTodo()` enforces that it must be called under `TodoProvider`.

### Main screens

- `app/(tabs)/index.tsx` (task list):
  - Core UI for managing tasks; uses `useTodo()` for data operations.
  - Provides a form for creating/updating tasks, including:
    - Title, description.
    - Optional photo from gallery (`expo-image-picker`) or camera.
    - Optional location using `expo-location`, captured either independently or after taking a photo.
  - Each task card can:
    - Be edited (pre-fills the form).
    - Be toggled complete/incomplete.
    - Be deleted (with associated photo cleanup handled by the context).
  - Maintains additional UI state for showing/hiding the form, current editing id, temporary `photoUri` and `location` before saving.

- `app/(tabs)/profile.tsx` (not fully inlined here):
  - Uses `useAuth()` and `useTodo()` to show user email and task-related statistics.
  - Provides logout entry point by calling `logout()` from the auth context.

### Theming and shared components

- `constants/theme.ts` defines `Colors` used across tabs and various components.
- `hooks/use-color-scheme.ts` and `hooks/use-theme-color.ts` provide light/dark theming helpers; used by `ThemedText`, `ThemedView`, and navigation.
- `components/` contains reusable building blocks:
  - `themed-text.tsx`, `themed-view.tsx` for theme-aware primitives.
  - `haptic-tab.tsx` wraps tab bar presses with haptic feedback.
  - `ui/icon-symbol(.ios).tsx` encapsulates platform-specific icon rendering.
  - Other presentational utilities (e.g., `external-link`, `parallax-scroll-view`, `hello-wave`) that are primarily UI concerns and do not hold business logic.

### Notes for future changes

- **Auth and navigation coupling**: Authentication state is observed in both `app/_layout.tsx` and `app/(tabs)/_layout.tsx`. When changing login/register flows or adding new guarded routes, update the segment-based redirection logic in `_layout.tsx` and the tab layout’s auth checks together.
- **Per-user task storage**: Task persistence is tightly bound to the current user’s email. Any changes to how users are identified (e.g., moving from email to an id) must also update the `TASKS_KEY_PREFIX` scheme and migration for existing AsyncStorage keys.
- **File-based routing**: Adding a new screen normally means creating a file under `app/` or `app/(tabs)/`. Make sure route names remain consistent with navigation code in `_layout.tsx` and tab configuration.
