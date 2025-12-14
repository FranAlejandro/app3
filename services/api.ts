import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://todo-list.dobleb.cl';
const TOKEN_KEY = '@auth_token';

export async function saveToken(token: string | null) {
    try {
        if (!token) {
            await AsyncStorage.removeItem(TOKEN_KEY);
        } else {
            await AsyncStorage.setItem(TOKEN_KEY, token);
        }
    } catch (e) {
        console.warn('Error saving token', e);
    }
}

export async function getTokenFromStorage(): Promise<string | null> {
    try {
        return await AsyncStorage.getItem(TOKEN_KEY);
    } catch (e) {
        console.warn('Error reading token', e);
        return null;
    }
}

function getAuthHeaders(token?: string | null) {
    const headers: Record<string, string> = {
        Accept: 'application/json',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
}

// Helper para manejo centralizado de respuestas y errores
async function handleResponse(res: Response) {
    const text = await res.text();
    let body: any = {};
    try {
        body = JSON.parse(text || '{}');
    } catch (e) {
        body = { raw: text };
    }

    if (!res.ok) {
        // Aquí se podrían loguear errores específicos o transformar el error
        const errorObj = { status: res.status, body };
        throw errorObj;
    }

    // Validación estricta de success: false aunque status sea 200 (algunas APIs hacen esto)
    if (body && body.success === false) {
        throw { status: 400, body };
    }

    return body;
}

export async function authLogin(email: string, password: string) {
    const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ email, password }),
    });
    return handleResponse(res);
}

export async function authRegister(email: string, password: string) {
    const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ email, password }),
    });
    return handleResponse(res);
}

export async function fetchTasks(token?: string) {
    const tk = token ?? (await getTokenFromStorage());
    const res = await fetch(`${API_URL}/todos`, {
        method: 'GET',
        headers: getAuthHeaders(tk),
    });
    return handleResponse(res);
}

export async function createTask(token: string | null | undefined, data: { title: string; description?: string; location?: any; photoUri?: string }) {
    // If photoUri provided, upload image first to /images then create todo with photoUri
    let photoUrl: string | undefined = undefined;
    if (data.photoUri) {
        const tk = token ?? (await getTokenFromStorage());
        try {
            const upload = await uploadImage(tk as string, data.photoUri);
            photoUrl = upload?.data?.url || upload?.url || undefined;
        } catch (e) {
            console.log('Error uploading image, creating task without it', e);
            // Optional: throw if image is mandatory
        }
    }

    const tk = token ?? (await getTokenFromStorage());
    const res = await fetch(`${API_URL}/todos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(tk) },
        body: JSON.stringify({ title: data.title, description: data.description, location: data.location, photoUri: photoUrl }),
    });
    return handleResponse(res);
}

export async function uploadImage(token: string, uri: string) {
    const form = new FormData();
    const name = uri.split('/').pop() || 'photo.jpg';
    const ext = name.split('.').pop() || 'jpg';
    const type = ext === 'png' ? 'image/png' : 'image/jpeg';
    // @ts-ignore
    form.append('image', { uri, name, type });

    const tk = token ?? (await getTokenFromStorage());
    const res = await fetch(`${API_URL}/images`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tk}`, Accept: 'application/json' },
        body: form as any,
    });
    return handleResponse(res);
}

export async function deleteImage(token: string, userId: string, imageId: string) {
    const tk = token ?? (await getTokenFromStorage());
    const res = await fetch(`${API_URL}/images/${userId}/${imageId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(tk),
    });
    return handleResponse(res);
}

export async function updateTask(token: string | null | undefined, id: string, fields: any) {
    const tk = token ?? (await getTokenFromStorage());
    const res = await fetch(`${API_URL}/todos/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(tk) },
        body: JSON.stringify(fields),
    });
    return handleResponse(res);
}

export async function deleteTaskRequest(token: string | null | undefined, id: string) {
    const tk = token ?? (await getTokenFromStorage());
    const res = await fetch(`${API_URL}/todos/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(tk),
    });

    if (!res.ok) {
        return handleResponse(res);
    }
    return true;
}

export default {
    API_URL,
    authLogin,
    authRegister,
    fetchTasks,
    createTask,
    uploadImage,
    updateTask,
    deleteTaskRequest,
    saveToken,
    getTokenFromStorage,
    deleteImage,
};
