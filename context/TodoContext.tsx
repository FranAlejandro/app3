import React, { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

export interface LocationData {
  latitude: number;
  longitude: number;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  photoUri?: string;
  location?: LocationData;
  completed: boolean;
  createdAt: number;
  userEmail?: string;
}

interface TodoContextType {
  tasks: Task[];
  isLoading: boolean;
  addTask: (data: { title: string; description?: string; photoUri?: string; location?: LocationData }) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  editTask: (id: string, fields: Partial<Pick<Task, 'title' | 'description' | 'location'>>) => Promise<void>;
  toggleComplete: (id: string) => Promise<void>;
  reload: () => Promise<void>;
}

const TodoContext = createContext<TodoContextType | undefined>(undefined);



export const TodoProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { token, userId, logout } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(false);


  useEffect(() => {
    if (!token) {
      setTasks([]);
      setIsLoading(false);
      return;
    }
    (async () => {
      setIsLoading(true);
      try {
        const res = await api.fetchTasks(token);
        // expect array in res
        if (Array.isArray(res)) setTasks(res);
        else if (Array.isArray(res.data)) setTasks(res.data);
        else setTasks([]);
      } catch (err: any) {
        if (err?.status === 401) {
          await logout();
        } else {
          console.error('Error fetching tasks', err);
        }
      } finally {
        setIsLoading(false);
      }
    })();
  }, [token]);

  const addTask = async (data: { title: string; description?: string; photoUri?: string; location?: LocationData }) => {
    if (!token) return;
    try {
      const res = await api.createTask(token, data as any);
      const created = res?.data || res;
      // append to list, preserving description locally since server might strip it
      const taskWithLocalData = created ? { ...created, description: data.description } : null;
      setTasks((prev) => (taskWithLocalData ? [...prev, taskWithLocalData] : prev));
    } catch (err: any) {
      if (err?.status === 401) await logout();
      else console.error('Error creating task', err);
      throw err;
    }
  };

  const deleteTask = async (id: string) => {
    if (!token) return;
    try {
      const task = tasks.find((t) => t.id === id);
      if (task?.photoUri && userId) {
        // Extract imageId from photoUri
        // Assuming photoUri is like .../image.jpg
        const imageId = task.photoUri.split('/').pop();
        if (imageId) {
          try {
            await api.deleteImage(token, userId, imageId);
          } catch (e) {
            console.warn('Failed to delete image from R2, proceeding with task deletion', e);
          }
        }
      }

      await api.deleteTaskRequest(token, id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch (err: any) {
      if (err?.status === 401) await logout();
      else console.error('Error deleting task', err);
      throw err;
    }
  };

  const editTask = async (id: string, fields: Partial<Pick<Task, 'title' | 'description' | 'location'>>) => {
    if (!token) return;
    try {
      const res = await api.updateTask(token, id, fields);
      const updated = res?.data || res;

      // Preserve local description if server returns object without it
      setTasks((prev) => prev.map((t) => {
        if (t.id !== id) return t;
        const serverData = updated || { ...t, ...fields };
        return { ...serverData, description: fields.description || t.description };
      }));
    } catch (err: any) {
      if (err?.status === 401) await logout();
      else console.error('Error editing task', err);
      throw err;
    }
  };

  const toggleComplete = async (id: string) => {
    if (!token) return;
    try {
      const task = tasks.find((t) => t.id === id);
      if (!task) return;
      const res = await api.updateTask(token, id, { completed: !task.completed });
      const updated = res?.data || res;

      // Preserve local description on toggle
      setTasks((prev) => prev.map((t) => {
        if (t.id !== id) return t;
        const serverData = updated || { ...t, completed: !t.completed };
        return { ...serverData, description: t.description };
      }));
    } catch (err: any) {
      if (err?.status === 401) await logout();
      else console.error('Error toggling complete', err);
      throw err;
    }
  };

  const reload = async () => {
    if (!token) return;
    setIsLoading(true); // Set loading state for reload
    try {
      const res = await api.fetchTasks(token);
      if (Array.isArray(res)) setTasks(res);
      else if (Array.isArray(res.data)) setTasks(res.data);
    } catch (err: any) {
      if (err?.status === 401) await logout();
      else console.error('Error reloading tasks', err);
    } finally {
      setIsLoading(false); // Reset loading state
    }
  };

  const value = useMemo(() => ({ tasks, isLoading, addTask, deleteTask, editTask, toggleComplete, reload }), [tasks, isLoading, token]);

  return <TodoContext.Provider value={value}>{children}</TodoContext.Provider>;
};

export const useTodo = () => {
  const context = useContext(TodoContext);
  if (!context) {
    throw new Error('useTodo must be used within a TodoProvider');
  }
  return context;
};

