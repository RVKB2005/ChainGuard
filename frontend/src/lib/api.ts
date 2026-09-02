import axios, { AxiosError, AxiosRequestConfig } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 60000, // 60 second timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const response = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
          const { accessToken } = response.data;
          
          localStorage.setItem('accessToken', accessToken);
          
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          }
          
          return api(originalRequest);
        } catch (refreshError) {
          // Refresh failed, clear tokens and redirect to login
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
          window.location.href = '/login';
          return Promise.reject(refreshError);
        }
      }
    }
    
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  
  register: (data: {
    email: string;
    password: string;
    name: string;
    role: string;
    agency_id?: string;
    badge_number?: string;
    designation?: string;
  }) => api.post('/auth/register', data),
  
  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refreshToken }),
  
  getMe: () => api.get('/auth/me'),
  
  refresh: (refreshToken: string) =>
    api.post('/auth/refresh', { refreshToken }),
};

// Evidence API
export const evidenceApi = {
  upload: (formData: FormData) =>
    api.post('/evidence/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000, // 2 minute timeout for file uploads
    }),
  
  getAll: (params?: {
    case_id?: string;
    status?: string;
    type?: string;
    page?: number;
    limit?: number;
  }) => api.get('/evidence', { params }),
  
  getById: (id: string) => api.get(`/evidence/${id}`),
  
  verify: (id: string) => api.get(`/evidence/${id}/verify`),
  
  download: (id: string) =>
    api.get(`/evidence/${id}/download`, { responseType: 'blob' }),
  
  accept: (id: string, notes?: string) =>
    api.post(`/evidence/${id}/accept`, { notes }),
  
  reject: (id: string, reason: string) =>
    api.post(`/evidence/${id}/reject`, { reason }),
};

// Transfer API
export const transferApi = {
  request: (data: {
    evidence_id: string;
    to_user_id: string;
    reason: string;
    notes?: string;
  }) => api.post('/transfers/request', data),
  
  getPending: () => api.get('/transfers/pending'),
  
  getAll: (params?: {
    status?: string;
    evidence_id?: string;
    page?: number;
    limit?: number;
  }) => api.get('/transfers', { params }),
  
  respond: (id: string, approved: boolean, notes?: string) =>
    api.post(`/transfers/${id}/respond`, { approved, notes }),
  
  getStats: () => api.get('/transfers/stats'),
};

// Analysis API
export const analysisApi = {
  submit: (formData: FormData) =>
    api.post('/analysis/submit', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000, // 2 minute timeout for file uploads
    }),
  
  getForEvidence: (evidenceId: string) =>
    api.get(`/analysis/evidence/${evidenceId}`),
  
  getById: (id: string) => api.get(`/analysis/${id}`),
  
  getAll: (params?: { page?: number; limit?: number }) =>
    api.get('/analysis', { params }),
  
  getAssignedEvidence: () => api.get('/analysis/assigned/evidence'),
};

// Certificate API
export const certificateApi = {
  generate: (data: {
    evidence_id: string;
    certifier_name: string;
    certifier_designation: string;
    organization: string;
    computer_details: string;
    period_of_operation: string;
  }) => api.post('/certificates/generate', data),
  
  getById: (id: string) => api.get(`/certificates/${id}`),
  
  getForEvidence: (evidenceId: string) =>
    api.get(`/certificates/evidence/${evidenceId}`),
  
  download: (id: string) =>
    api.get(`/certificates/${id}/download`, { responseType: 'blob' }),
  
  getAll: (params?: { page?: number; limit?: number }) =>
    api.get('/certificates', { params }),
};

// Case API
export const caseApi = {
  create: (data: {
    case_number: string;
    fir_number?: string;
    title: string;
    description?: string;
    assigned_investigator?: string;
  }) => api.post('/cases', data),
  
  getAll: (params?: {
    status?: string;
    page?: number;
    limit?: number;
    search?: string;
  }) => api.get('/cases', { params }),
  
  getById: (id: string) => api.get(`/cases/${id}`),
  
  update: (id: string, data: Partial<{
    title: string;
    description: string;
    status: string;
    assigned_investigator: string;
  }>) => api.put(`/cases/${id}`, data),
  
  getStats: () => api.get('/cases/stats/summary'),
};

// User API
export const userApi = {
  getAll: (params?: {
    role?: string;
    is_active?: string;
    page?: number;
    limit?: number;
    search?: string;
  }) => api.get('/users', { params }),
  
  getByRole: (role: string) => api.get(`/users/by-role/${role}`),
  
  getById: (id: string) => api.get(`/users/${id}`),
  
  create: (data: {
    email: string;
    password: string;
    name: string;
    role: string;
    agency_id?: string;
    badge_number?: string;
    designation?: string;
  }) => api.post('/users', data),
  
  update: (id: string, data: Partial<{
    name: string;
    designation: string;
    badge_number: string;
    agency_id: string;
    role: string;
    is_active: boolean;
  }>) => api.put(`/users/${id}`, data),
  
  changePassword: (id: string, currentPassword: string, newPassword: string) =>
    api.post(`/users/${id}/change-password`, {
      current_password: currentPassword,
      new_password: newPassword,
    }),
  
  deactivate: (id: string) => api.post(`/users/${id}/deactivate`),
  
  getStats: () => api.get('/users/stats/summary'),
};

// Audit API
export const auditApi = {
  getLogs: (params?: {
    user_id?: string;
    action?: string;
    resource_type?: string;
    resource_id?: string;
    start_date?: string;
    end_date?: string;
    page?: number;
    limit?: number;
  }) => api.get('/audit/logs', { params }),
  
  getSummary: (days?: number) =>
    api.get('/audit/summary', { params: { days } }),
  
  getUserActivity: (userId: string, days?: number) =>
    api.get(`/audit/user/${userId}`, { params: { days } }),
  
  getEvidenceHistory: (evidenceId: string) =>
    api.get(`/audit/evidence/${evidenceId}`),
  
  getAnomalies: () => api.get('/audit/anomalies'),
  
  getBlockchainCoC: (evidenceId: string) =>
    api.get(`/audit/blockchain/${evidenceId}`),
  
  getBlockchainStatus: () => api.get('/audit/blockchain/status'),
  
  exportLogs: (params?: { start_date?: string; end_date?: string }) =>
    api.get('/audit/export', { params, responseType: 'blob' }),
  
  getCompliance: () => api.get('/audit/compliance'),
};

// Access Request API
export const accessRequestApi = {
  request: (data: {
    evidence_id: string;
    reason: string;
    justification?: string;
  }) => api.post('/access-requests/request', data),
  
  getPending: () => api.get('/access-requests/pending'),
  
  getMyRequests: () => api.get('/access-requests/my-requests'),
  
  respond: (id: string, approved: boolean, response_notes?: string) =>
    api.post(`/access-requests/${id}/respond`, { approved, response_notes }),
  
  checkAccess: (evidence_id: string) =>
    api.get(`/access-requests/check-access/${evidence_id}`),
};

// Health check
export const healthApi = {
  check: () => axios.get(`${API_URL.replace('/api', '')}/health`),
};

export default api;
