import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTodo } from '@/context/TodoContext';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from 'react-native';

export default function HomeScreen() {
  const { tasks, isLoading, addTask, deleteTask, editTask, toggleComplete } = useTodo();
  const [photoUri, setPhotoUri] = useState<string | undefined>(undefined);
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | undefined>(undefined);
  const [cameraType, setCameraType] = useState<ImagePicker.CameraType>(ImagePicker.CameraType.back);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Nuevo estado para el modal de detalles
  const [selectedTask, setSelectedTask] = useState<any>(null);

  const handleAddTask = async () => {
    if (!title.trim()) return;
    setIsSaving(true);
    try {
      if (editingTask) {
        await editTask(editingTask, { title: title.trim(), description: description.trim() });
        setEditingTask(null);
      } else {
        await addTask({ title: title.trim(), description: description.trim(), photoUri, location });
        setPhotoUri(undefined);
        setLocation(undefined);
      }
      setTitle('');
      setDescription('');
      setShowForm(false);
    } catch (e: any) {
      console.error('Save task error', e);
      const msg = e?.body?.error || e?.body?.message || 'Error al guardar la tarea';
      Alert.alert('Error', msg);
    } finally {
      setIsSaving(false);
    }
  };

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permisos', 'Se requieren permisos para acceder a las fotos');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setPhotoUri(result.assets[0].uri);
      }
    } catch (e) {
      console.warn('Image pick error', e);
    }
  };

  const takePhotoWithCoords = async () => {
    try {
      const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
      if (cameraStatus !== 'granted') {
        Alert.alert('Permisos', 'Se requieren permisos para usar la cámara');
        return;
      }

      const photo = await ImagePicker.launchCameraAsync({ quality: 0.7, cameraType });
      if (photo.canceled || !photo.assets || photo.assets.length === 0) return;
      const uri = photo.assets[0].uri;

      // Try to get location after taking the photo
      try {
        const { status: locStatus } = await Location.requestForegroundPermissionsAsync();
        if (locStatus === 'granted') {
          const pos = await Location.getCurrentPositionAsync({});
          setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        } else {
          Alert.alert('Permisos', 'Se requieren permisos de ubicación para adjuntar coordenadas');
        }
      } catch (e) {
        console.warn('Location after photo error', e);
      }

      setPhotoUri(uri);
    } catch (e) {
      console.warn('Camera error', e);
    }
  };

  const takeLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permisos', 'Se requieren permisos de ubicación');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
    } catch (e) {
      console.warn('Location error', e);
    }
  };

  const handleEditClick = (task: { id: string; title: string; description?: string }) => {
    setTitle(task.title);
    setDescription(task.description || '');
    setEditingTask(task.id);
    setShowForm(true);
  };

  const handleCancel = () => {
    setShowForm(false);
    setTitle('');
    setDescription('');
    setEditingTask(null);
  };

  return (
    <ThemedView style={styles.container}>
      {/* Modal de Detalle */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={!!selectedTask}
        onRequestClose={() => setSelectedTask(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView>
              <Text style={styles.modalTitle}>{selectedTask?.title}</Text>

              {selectedTask?.description ? (
                <View style={styles.detailRow}>
                  <Ionicons name="document-text-outline" size={20} color="#666" />
                  <Text style={styles.modalDescription}>{selectedTask.description}</Text>
                </View>
              ) : null}

              {selectedTask?.location ? (
                <View style={styles.detailRow}>
                  <Ionicons name="location-outline" size={20} color="#666" />
                  <Text style={styles.modalText}>
                    Lat: {selectedTask.location.latitude.toFixed(6)}
                    {'\n'}
                    Long: {selectedTask.location.longitude.toFixed(6)}
                  </Text>
                </View>
              ) : null}

              {selectedTask?.photoUri ? (
                <Image
                  source={{ uri: selectedTask.photoUri }}
                  style={styles.modalImage}
                  resizeMode="cover"
                />
              ) : null}

              <Text style={styles.dateText}>
                Creado: {selectedTask?.createdAt ? new Date(selectedTask.createdAt).toLocaleString() : 'Reciente'}
              </Text>
            </ScrollView>

            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setSelectedTask(null)}
            >
              <Text style={styles.closeButtonText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <View style={styles.header}>
        <ThemedText type="title" style={styles.title}>
          Lista de Tareas
        </ThemedText>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          {showForm && (
            <View style={styles.formContainer}>
              <TextInput
                style={[styles.input, { color: '#000' }]}
                placeholder="Título de la tarea"
                placeholderTextColor="#999"
                value={title}
                onChangeText={setTitle}
              />
              <TextInput
                style={[styles.input, styles.textArea, { color: '#000' }]}
                placeholder="Descripción de la tarea"
                placeholderTextColor="#999"
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
              />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                <TouchableOpacity style={[styles.button, styles.photoButton]} onPress={pickImage}>
                  <ThemedText style={styles.buttonText}>Agregar foto</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.button, styles.photoButton]} onPress={takeLocation}>
                  <ThemedText style={styles.buttonText}>Añadir ubicación</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.button, styles.photoButton]} onPress={takePhotoWithCoords}>
                  <ThemedText style={styles.buttonText}>Tomar foto (coords)</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, styles.cameraTopButton]}
                  onPress={() => setCameraType((prev) => (prev === ImagePicker.CameraType.back ? ImagePicker.CameraType.front : ImagePicker.CameraType.back))}
                >
                  <ThemedText style={styles.buttonText}>{cameraType === ImagePicker.CameraType.back ? 'Cámara trasera' : 'Cámara frontal'}</ThemedText>
                </TouchableOpacity>
              </View>
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={{ width: '100%', height: 180, borderRadius: 8, marginBottom: 12 }} />
              ) : null}
              {location ? (
                <Text style={{ marginBottom: 12, color: '#333' }}>Ubicación: {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}</Text>
              ) : null}

              <View style={styles.formButtons}>
                <TouchableOpacity
                  style={[styles.button, styles.cancelButton]}
                  onPress={handleCancel}
                >
                  <ThemedText style={styles.cancelButtonText}>Cancelar</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.button, styles.saveButton]} onPress={handleAddTask} disabled={isSaving}>
                  {isSaving ? (
                    <ThemedText style={styles.buttonText}>Guardando...</ThemedText>
                  ) : (
                    <ThemedText style={styles.buttonText}>{editingTask ? 'Actualizar' : 'Guardar'}</ThemedText>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}

          {isLoading ? (
            <View style={styles.emptyContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <ThemedText style={styles.emptyText}>Cargando tareas...</ThemedText>
            </View>
          ) : tasks.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="checkbox-outline" size={80} color="#ccc" />
              <ThemedText style={styles.emptyText}>No hay tareas pendientes</ThemedText>
              <ThemedText style={styles.emptySubtext}>
                Toca el botón + para agregar una nueva tarea
              </ThemedText>
            </View>
          ) : (
            <View style={styles.taskList}>
              {tasks.map((task) => (
                <TouchableOpacity
                  key={task.id}
                  style={styles.taskItem}
                  activeOpacity={0.7}
                  onPress={() => setSelectedTask(task)}
                >
                  {task.photoUri ? (
                    <Image source={{ uri: task.photoUri }} style={{ width: 64, height: 64, borderRadius: 8, marginRight: 12 }} />
                  ) : null}
                  <View style={styles.taskContent}>
                    <Text style={[styles.taskTitle, task.completed ? { textDecorationLine: 'line-through', opacity: 0.6 } : {}]}>
                      {task.title}
                    </Text>
                    {task.description ? (
                      <Text style={styles.taskDescription}>{task.description}</Text>
                    ) : null}
                    {task.location ? (
                      <Text style={{ fontSize: 12, color: '#666', marginTop: 6 }}>Ubicación: {task.location.latitude.toFixed(4)}, {task.location.longitude.toFixed(4)}</Text>
                    ) : null}
                  </View>
                  <View style={styles.actionButtons}>
                    <TouchableOpacity style={styles.editButton} onPress={() => handleEditClick(task)}>
                      <Ionicons name="pencil" size={24} color="#007AFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.editButton}
                      onPress={async () => {
                        try {
                          await toggleComplete(task.id);
                        } catch (e: any) {
                          const msg = e?.body?.error || e?.body?.message || 'Error al actualizar tarea';
                          Alert.alert('Error', msg);
                        }
                      }}
                    >
                      <Ionicons name={task.completed ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={task.completed ? '#16a34a' : '#999'} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => {
                        Alert.alert(
                          'Eliminar tarea',
                          '¿Estás seguro de que deseas eliminar esta tarea?',
                          [
                            { text: 'Cancelar', style: 'cancel' },
                            {
                              text: 'Eliminar',
                              style: 'destructive',
                              onPress: async () => {
                                try {
                                  await deleteTask(task.id);
                                } catch (e: any) {
                                  const msg = e?.body?.error || e?.body?.message || 'Error al eliminar tarea';
                                  Alert.alert('Error', msg);
                                }
                              },
                            },
                          ]
                        );
                      }}
                    >
                      <Ionicons name="trash-outline" size={24} color="#ff4444" />
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>

        {!showForm && (
          <TouchableOpacity
            style={styles.fab}
            onPress={() => setShowForm(true)}
          >
            <Ionicons name="add" size={32} color="#fff" />
          </TouchableOpacity>
        )}
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: '#007AFF',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  formContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  formButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    minWidth: 100,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#e0e0e0',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  saveButton: {
    backgroundColor: '#007AFF',
  },
  cameraTopButton: {
    backgroundColor: '#007AFF',
    marginBottom: 12,
  },
  photoButton: {
    backgroundColor: '#007AFF',
    flex: 1,
    minWidth: 140,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 20,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 10,
    textAlign: 'center',
    opacity: 0.6,
  },
  taskList: {
    gap: 12,
  },
  taskItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  taskContent: {
    flex: 1,
    marginRight: 12,
  },
  taskTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
    color: '#1a1a1a',
  },
  taskDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: '#333333',
    marginTop: 4,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 4,
  },
  editButton: {
    padding: 8,
    borderRadius: 8,
  },
  deleteButton: {
    padding: 8,
    borderRadius: 8,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#1a1a1a',
    textAlign: 'center',
  },
  detailRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
    alignItems: 'flex-start',
  },
  modalDescription: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
    flex: 1,
  },
  modalText: {
    fontSize: 15,
    color: '#444',
  },
  noDataText: {
    fontStyle: 'italic',
    color: '#999',
    marginBottom: 12,
  },
  modalImage: {
    width: '100%',
    height: 250,
    borderRadius: 12,
    marginTop: 10,
    marginBottom: 15,
  },
  dateText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
    marginTop: 10,
  },
  closeButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 12,
    marginTop: 15,
    alignItems: 'center',
  },
  closeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
