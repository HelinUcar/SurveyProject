import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuthStore } from '../auth/auth.store';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Oturum süresi dolunca (401) çıkış yapılır; ProtectedRoute giriş sayfasına yönlendirir
api.interceptors.response.use(undefined, (error) => {
  if (error?.response?.status === 401 && error.config?.headers?.Authorization) {
    useAuthStore.getState().logout();
    toast.error('Oturumun doldu, yeniden giriş yap.', { id: 'session' });
    // Sayfa kapanıyor; ayrıca "alınamadı" uyarısı çıkmasın diye istek askıda bırakılır
    return new Promise(() => {});
  }
  return Promise.reject(error);
});
