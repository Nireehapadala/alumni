/**
 * src/api/client.js
 * Central Axios instance for all backend API calls.
 * Automatically attaches the JWT token from localStorage to every request.
 * Redirects to login on 401 Unauthorized.
 */
import axios from 'axios';

// ── Base URL ──────────────────────────────────────────────────────────────────
// In development this points to the local Flask server.
// In production, set REACT_APP_API_URL in your .env file.
const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const client = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,   // 10 second timeout
});

// ── Request interceptor: attach JWT token ─────────────────────────────────────
client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      // Validate token format (should be 3 parts separated by dots)
      const tokenParts = token.split('.');
      if (tokenParts.length !== 3) {
        console.error('Invalid JWT token format:', token);
        localStorage.removeItem('token');
        // Force redirect to login for fresh token
        window.location.href = '/';
        return config;
      }
      
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response interceptor: handle 401 globally ─────────────────────────────────
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear stale token and redirect to login
      localStorage.removeItem('token');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// ── Auth API ──────────────────────────────────────────────────────────────────
export const authAPI = {
  login: (email, password) =>
    client.post('/auth/login', { email, password }),

  register: (data) =>
    client.post('/auth/register', data),

  me: () =>
    client.get('/auth/me'),

  listUsers: (role) =>
    client.get('/auth/users', { params: role ? { role } : {} }),
};

// ── Alumni API ────────────────────────────────────────────────────────────────
export const alumniAPI = {
  list: (filters = {}) =>
    client.get('/alumni/', { params: filters }),

  get: (id) =>
    client.get(`/alumni/${id}`),

  create: (data) =>
    client.post('/alumni/', data),

  uploadExcel: (file) => {
    const form = new FormData();
    form.append('file', file);
    return client.post('/alumni/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  assign: (id, payload) =>
    client.patch(`/alumni/${id}/assign`, payload),

  updateStatus: (id, status) =>
    client.patch(`/alumni/${id}/status`, { status }),

  getBatches: () =>
    client.get('/alumni/batches'),
};

// ── Sessions API ──────────────────────────────────────────────────────────────
export const sessionsAPI = {
  list: (filters = {}) =>
    client.get('/sessions/', { params: filters }),

  create: (data) =>
    client.post('/sessions/', data),

  approve: (id) =>
    client.patch(`/sessions/${id}/approve`),

  reject: (id) =>
    client.patch(`/sessions/${id}/reject`),

  complete: (id) =>
    client.patch(`/sessions/${id}/complete`),

  submitReport: (id, data) =>
    client.post(`/sessions/${id}/report`, data),
};

// ── Reports API ───────────────────────────────────────────────────────────────
export const reportsAPI = {
  submit: (data) =>
    client.post('/reports/', data),

  list: (filters = {}) =>
    client.get('/reports/', { params: filters }),

  get: (id) =>
    client.get(`/reports/${id}`),

  getBySession: (sessionId) =>
    client.get(`/reports/session/${sessionId}`),

  update: (id, data) =>
    client.patch(`/reports/${id}`, data),

  delete: (id) =>
    client.delete(`/reports/${id}`),
};

// ── Remuneration API ──────────────────────────────────────────────────────────
export const remunerationAPI = {
  list: (filters = {}) =>
    client.get('/remuneration/', { params: filters }),

  summary: () =>
    client.get('/remuneration/summary'),

  get: (id) =>
    client.get(`/remuneration/${id}`),

  create: (data) =>
    client.post('/remuneration/', data),

  markPaid: (id) =>
    client.patch(`/remuneration/${id}/mark-paid`),

  updateAmount: (id, amount) =>
    client.patch(`/remuneration/${id}/amount`, { amount }),

  delete: (id) =>
    client.delete(`/remuneration/${id}`),
};

// ── Dashboard API ─────────────────────────────────────────────────────────────
export const dashboardAPI = {
  admin: () => client.get('/dashboard/admin'),
  lead:  () => client.get('/dashboard/lead'),
  member: () => client.get('/dashboard/member'),
};

// Teams API
export const teamsAPI = {
  list: () =>
    client.get('/teams/'),

  create: (data) =>
    client.post('/teams/', data),

  get: (teamId) =>
    client.get(`/teams/${teamId}`),

  update: (teamId, data) =>
    client.put(`/teams/${teamId}`, data),

  delete: (teamId) =>
    client.delete(`/teams/${teamId}`),

  addMember: (teamId, data) =>
    client.post(`/teams/${teamId}/members`, data),

  removeMember: (teamId, memberId) =>
    client.delete(`/teams/${teamId}/members/${memberId}`),

  assignBatch: (teamId, data) =>
    client.post(`/teams/${teamId}/assign-batch`, data),

  distributeAlumni: (teamId, data) =>
    client.post(`/teams/${teamId}/distribute-alumni`, data),

  getAvailableUsers: () =>
    client.get('/teams/available-users'),

  testCreate: (data) =>
    client.post('/teams/test-create', data),

  getTestApproaches: () =>
    client.get('/teams/test-approaches'),

  getUsersWithPasswords: () =>
    client.get('/teams/users-with-passwords'),

  resetUserPassword: (userId) =>
    client.post(`/teams/reset-user-password/${userId}`),
};

// Verification API
export const verificationAPI = {
  generate: (alumniId) =>
    client.post(`/verification/generate/${alumniId}`),

  verify: (token) =>
    client.get(`/verification/verify/${token}`),

  submit: (token, data) =>
    client.post(`/verification/submit/${token}`, data),

  getStatus: (alumniId) =>
    client.get(`/verification/status/${alumniId}`),

  list: () =>
    client.get('/verification/list'),

  resend: (alumniId) =>
    client.post(`/verification/resend/${alumniId}`),
};

// Attendance API
export const attendanceAPI = {
  generateQR: (sessionId) =>
    client.post(`/attendance/generate/${sessionId}`),

  checkIn: (data) =>
    client.post('/attendance/checkin', data),

  getStatus: (sessionId) =>
    client.get(`/attendance/status/${sessionId}`),

  downloadQR: (sessionId) =>
    client.get(`/attendance/download/${sessionId}`),

  validateQR: (qrData) =>
    client.post('/attendance/validate', { qr_data: qrData }),
};

// Email API
export const emailAPI = {
  sendCustom: (data) =>
    client.post('/email/send', data),

  sendToAlumni: (data) =>
    client.post('/email/send-to-alumni', data),

  sendBulk: (data) =>
    client.post('/email/send-bulk', data),

  sendTest: (data) =>
    client.post('/email/test', data),
};

// Communications API
export const communicationsAPI = {
  log: (data) =>
    client.post('/communications/log', data),

  list: (params = {}) =>
    client.get('/communications/list', { params }),

  getAlumniCommunications: (alumniId) =>
    client.get(`/communications/alumni/${alumniId}`),

  getUserCommunications: (userId) =>
    client.get(`/communications/user/${userId}`),

  getSummary: (params = {}) =>
    client.get('/communications/summary', { params }),

  update: (commId, data) =>
    client.put(`/communications/update/${commId}`, data),

  delete: (commId) =>
    client.delete(`/communications/delete/${commId}`),

  export: (params = {}) =>
    client.get('/communications/export', { params }),
};

// Session Invitations API
export const sessionInvitationsAPI = {
  create: (data) =>
    client.post('/session-invitations/', data),

  respond: (invitationId, data) =>
    client.post(`/session-invitations/${invitationId}/respond`, data),

  getMyInvitations: () =>
    client.get('/session-invitations/my-invitations'),

  getSentInvitations: () =>
    client.get('/session-invitations/sent-invitations'),

  getSessionInvitations: (sessionId) =>
    client.get(`/session-invitations/session/${sessionId}`),
};

// Mentorship API
export const mentorshipAPI = {
  createRequest: (data) =>
    client.post('/mentorship/request', data),

  respond: (requestId, data) =>
    client.post(`/mentorship/${requestId}/respond`, data),

  complete: (requestId) =>
    client.post(`/mentorship/${requestId}/complete`),

  getMyRequests: () =>
    client.get('/mentorship/my-requests'),

  getReceivedRequests: () =>
    client.get('/mentorship/received-requests'),

  getAvailableAlumni: () =>
    client.get('/mentorship/available-alumni'),
};

// Registrations API
export const registrationsAPI = {
  register: (data) =>
    client.post('/registrations/', data),

  cancel: (registrationId) =>
    client.delete(`/registrations/${registrationId}`),

  getMyRegistrations: () =>
    client.get('/registrations/my-registrations'),

  getSessionRegistrations: (sessionId) =>
    client.get(`/registrations/session/${sessionId}`),

  getAvailableSessions: () =>
    client.get('/registrations/available-sessions'),
};

// Feedback API
export const feedbackAPI = {
  submitSessionFeedback: (data) =>
    client.post('/feedback/session', data),

  submitMentorshipFeedback: (data) =>
    client.post('/feedback/mentorship', data),

  getSessionFeedback: (sessionId) =>
    client.get(`/feedback/session/${sessionId}`),

  getMentorshipFeedback: (mentorshipRequestId) =>
    client.get(`/feedback/mentorship/${mentorshipRequestId}`),

  getMyFeedback: () =>
    client.get('/feedback/my-feedback'),

  getSessionSummary: (sessionId) =>
    client.get(`/feedback/session/${sessionId}/summary`),

  getAlumniSummary: (alumniId) =>
    client.get(`/feedback/alumni/${alumniId}/summary`),
};

// Analytics API
export const analyticsAPI = {
  getOverview: () =>
    client.get('/analytics/overview'),

  getMonthlySessions: () =>
    client.get('/analytics/sessions/monthly'),

  getMentorshipTrends: () =>
    client.get('/analytics/mentorship/trends'),

  getStudentEngagement: () =>
    client.get('/analytics/engagement/student'),

  getAlumniPerformance: () =>
    client.get('/analytics/alumni/performance'),

  getFeedbackAnalysis: () =>
    client.get('/analytics/feedback/analysis'),

  exportReport: (params = {}) =>
    client.get('/analytics/export/report', { params }),
};

// ── Logs API ──────────────────────────────────────────────────────────────────
export const logsAPI = {
  list: (params = {}) =>
    client.get('/logs/', { params }),

  userLogs: (userId) =>
    client.get(`/logs/user/${userId}`),
};

export default client;