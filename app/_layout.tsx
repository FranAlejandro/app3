import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { TodoProvider } from '@/context/TodoContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';

export const unstable_settings = {
  anchor: 'index',
};

function RootLayoutNav() {
  const { isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const hasInitialized = useRef(false);
  const redirecting = useRef(false);
  const lastAuthState = useRef(isAuthenticated);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    // Detectar cambios de autenticación
    const authChanged = lastAuthState.current !== isAuthenticated;
    lastAuthState.current = isAuthenticated;

    if (authChanged && redirecting.current) {
      return; // Ya estamos redirigiendo
    }

    // Esperar a que los segmentos se carguen en la primera carga
    if (segments.length === 0 && !hasInitialized.current) {
      return;
    }

    const firstSegment = segments[0];
    const inAuthGroup = firstSegment === '(tabs)';
    const inLoginGroup = !firstSegment || firstSegment === 'index' || firstSegment === 'register';

    if (!hasInitialized.current) {
      hasInitialized.current = true;
      
      if (!isAuthenticated && inAuthGroup) {
        // Redirigir al login si está en tabs y no está autenticado
        redirecting.current = true;
        router.replace('/');
        setTimeout(() => { redirecting.current = false; }, 300);
      } else if (isAuthenticated && inLoginGroup && firstSegment !== undefined) {
        // Redirigir a tabs si está autenticado y está en login/register
        redirecting.current = true;
        router.replace('/(tabs)');
        setTimeout(() => { redirecting.current = false; }, 300);
      }
    } else {
      // Después de la inicialización, manejar cambios de autenticación de forma más agresiva
      if (!isAuthenticated && inAuthGroup) {
        redirecting.current = true;
        // Forzar navegación usando múltiples métodos
        try {
          router.replace('/');
        } catch (e) {
          // Si replace falla, intentar push
          setTimeout(() => {
            try {
              router.push('/');
            } catch (e2) {
              // Último recurso: resetear la navegación
              console.error('Error en navegación:', e2);
            }
          }, 100);
        }
        setTimeout(() => { redirecting.current = false; }, 500);
      } else if (isAuthenticated && inLoginGroup && firstSegment !== undefined) {
        redirecting.current = true;
        router.replace('/(tabs)');
        setTimeout(() => { redirecting.current = false; }, 300);
      }
    }
  }, [isAuthenticated, isLoading, segments, router]);

  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <AuthProvider>
      <TodoProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <RootLayoutNav />
          <StatusBar style="auto" />
        </ThemeProvider>
      </TodoProvider>
    </AuthProvider>
  );
}
