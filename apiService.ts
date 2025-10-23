// API service for RSE Academy Frontend
const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://api.rse-academy.com/api';

class ApiService {
  private baseURL: string;
  private token: string | null = null;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
    this.token = localStorage.getItem('token');
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(this.token && { Authorization: `Bearer ${this.token}` }),
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Request failed');
      }

      return data;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Authentication
  async login(email: string, password: string) {
    const response = await this.request<{
      success: boolean;
      token: string;
      user: any;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    this.setToken(response.token);
    return response;
  }

  async register(userData: {
    name: string;
    email: string;
    password: string;
    preferredCategoryId: string;
    studentPhoneNumber: string;
    parentPhoneNumber: string;
    parentAnotherPhoneNumber: string;
  }) {
    const response = await this.request<{
      success: boolean;
      token: string;
      user: any;
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });

    this.setToken(response.token);
    return response;
  }

  async getCurrentUser() {
    return this.request<{ success: boolean; user: any }>('/auth/me');
  }

  async changePassword(currentPassword: string, newPassword: string) {
    return this.request<{ success: boolean; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }

  async logout() {
    this.clearToken();
    return this.request<{ success: boolean; message: string }>('/auth/logout', {
      method: 'POST',
    });
  }

  // Users
  async getUsers(params?: { role?: string; search?: string }) {
    const queryParams = new URLSearchParams();
    if (params?.role) queryParams.append('role', params.role);
    if (params?.search) queryParams.append('search', params.search);
    
    const query = queryParams.toString();
    return this.request<{ success: boolean; users: any[] }>(`/users${query ? `?${query}` : ''}`);
  }

  async getUser(id: string) {
    return this.request<{ success: boolean; user: any }>(`/users/${id}`);
  }

  async updateUser(id: string, userData: any) {
    return this.request<{ success: boolean; message: string; user: any }>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  }

  async deleteUser(id: string) {
    return this.request<{ success: boolean; message: string }>(`/users/${id}`, {
      method: 'DELETE',
    });
  }

  // Courses
  async getCourses(params?: {
    categoryId?: string;
    subjectId?: string;
    teacherId?: string;
    search?: string;
  }) {
    const queryParams = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value) queryParams.append(key, value);
    });
    
    const query = queryParams.toString();
    return this.request<{ success: boolean; courses: any[] }>(`/courses${query ? `?${query}` : ''}`);
  }

  async getCourse(id: string) {
    return this.request<{ success: boolean; course: any }>(`/courses/${id}`);
  }

  async createCourse(courseData: any) {
    return this.request<{ success: boolean; message: string; course: any }>('/courses', {
      method: 'POST',
      body: JSON.stringify(courseData),
    });
  }

  async updateCourse(id: string, courseData: any) {
    return this.request<{ success: boolean; message: string; course: any }>(`/courses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(courseData),
    });
  }

  async deleteCourse(id: string) {
    return this.request<{ success: boolean; message: string }>(`/courses/${id}`, {
      method: 'DELETE',
    });
  }

  async purchaseCourse(id: string) {
    return this.request<{ success: boolean; message: string }>(`/courses/${id}/purchase`, {
      method: 'POST',
    });
  }

  async getEnrolledCourses() {
    return this.request<{ success: boolean; enrollments: any[] }>('/courses/my/enrolled');
  }

  // Quizzes
  async getQuizzes(params?: { teacherId?: string }) {
    const queryParams = new URLSearchParams();
    if (params?.teacherId) queryParams.append('teacherId', params.teacherId);
    
    const query = queryParams.toString();
    return this.request<{ success: boolean; quizzes: any[] }>(`/quizzes${query ? `?${query}` : ''}`);
  }

  async getQuiz(id: string) {
    return this.request<{ success: boolean; quiz: any }>(`/quizzes/${id}`);
  }

  async createQuiz(quizData: any) {
    return this.request<{ success: boolean; message: string; quiz: any }>('/quizzes', {
      method: 'POST',
      body: JSON.stringify(quizData),
    });
  }

  async updateQuiz(id: string, quizData: any) {
    return this.request<{ success: boolean; message: string; quiz: any }>(`/quizzes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(quizData),
    });
  }

  async deleteQuiz(id: string) {
    return this.request<{ success: boolean; message: string }>(`/quizzes/${id}`, {
      method: 'DELETE',
    });
  }

  async submitQuizAttempt(id: string, attemptData: {
    answers: (string | null)[];
    score: number;
    totalQuestions: number;
  }) {
    return this.request<{ success: boolean; message: string; attempt: any }>(`/quizzes/${id}/submit`, {
      method: 'POST',
      body: JSON.stringify(attemptData),
    });
  }

  async getQuizAttempts() {
    return this.request<{ success: boolean; attempts: any[] }>('/quizzes/my/attempts');
  }

  // Transactions
  async getTransactions(params?: { type?: string; limit?: number; offset?: number }) {
    const queryParams = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, value.toString());
    });
    
    const query = queryParams.toString();
    return this.request<{ success: boolean; transactions: any[]; pagination: any }>(`/transactions${query ? `?${query}` : ''}`);
  }

  async redeemCode(code: string) {
    return this.request<{ success: boolean; message: string }>('/transactions/redeem-code', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  }

  async submitDepositRequest(depositData: {
    amount: number;
    senderNumber: string;
    transactionImage: string;
  }) {
    return this.request<{ success: boolean; message: string; request: any }>('/transactions/deposit-request', {
      method: 'POST',
      body: JSON.stringify(depositData),
    });
  }

  async getDepositRequests(params?: { status?: string }) {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append('status', params.status);
    
    const query = queryParams.toString();
    return this.request<{ success: boolean; requests: any[] }>(`/transactions/deposit-requests${query ? `?${query}` : ''}`);
  }

  async approveDepositRequest(id: string) {
    return this.request<{ success: boolean; message: string }>(`/transactions/deposit-requests/${id}/approve`, {
      method: 'PUT',
    });
  }

  async rejectDepositRequest(id: string) {
    return this.request<{ success: boolean; message: string }>(`/transactions/deposit-requests/${id}/reject`, {
      method: 'PUT',
    });
  }

  async submitWithdrawalRequest(withdrawalData: {
    amount: number;
    paymentMethod: string;
    accountDetails: string;
    password: string;
  }) {
    return this.request<{ success: boolean; message: string; request: any }>('/transactions/withdrawal-request', {
      method: 'POST',
      body: JSON.stringify(withdrawalData),
    });
  }

  async getWithdrawalRequests(params?: { status?: string }) {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append('status', params.status);
    
    const query = queryParams.toString();
    return this.request<{ success: boolean; requests: any[] }>(`/transactions/withdrawal-requests${query ? `?${query}` : ''}`);
  }

  async approveWithdrawalRequest(id: string) {
    return this.request<{ success: boolean; message: string }>(`/transactions/withdrawal-requests/${id}/approve`, {
      method: 'PUT',
    });
  }

  async rejectWithdrawalRequest(id: string) {
    return this.request<{ success: boolean; message: string }>(`/transactions/withdrawal-requests/${id}/reject`, {
      method: 'PUT',
    });
  }

  // Chat
  async getConversations() {
    return this.request<{ success: boolean; conversations: any[] }>('/chat/conversations');
  }

  async getConversationMessages(id: string) {
    return this.request<{ success: boolean; messages: any[] }>(`/chat/conversations/${id}/messages`);
  }

  async sendMessage(conversationId: string, messageData: {
    content: string;
    contentType?: 'TEXT' | 'IMAGE';
  }) {
    return this.request<{ success: boolean; message: string; data: any }>(`/chat/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify(messageData),
    });
  }

  async markConversationAsRead(id: string) {
    return this.request<{ success: boolean; message: string }>(`/chat/conversations/${id}/read`, {
      method: 'PUT',
    });
  }

  async createConversation() {
    return this.request<{ success: boolean; message: string; conversation: any }>('/chat/conversations', {
      method: 'POST',
    });
  }

  // File Upload
  async uploadCourseMaterial(file: File, courseData: {
    courseId: string;
    title: string;
    type: string;
  }) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('courseId', courseData.courseId);
    formData.append('title', courseData.title);
    formData.append('type', courseData.type);

    return this.request<{ success: boolean; message: string; material: any }>('/upload/course-material', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.token}`,
      },
      body: formData,
    });
  }

  async uploadAvatar(file: File) {
    const formData = new FormData();
    formData.append('avatar', file);

    return this.request<{ success: boolean; message: string; user: any }>('/upload/avatar', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.token}`,
      },
      body: formData,
    });
  }

  async uploadDepositImage(file: File) {
    const formData = new FormData();
    formData.append('image', file);

    return this.request<{ success: boolean; message: string; imageUrl: string }>('/upload/deposit-image', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.token}`,
      },
      body: formData,
    });
  }

  // Admin
  async getCategories() {
    return this.request<{ success: boolean; categories: any[] }>('/admin/categories');
  }

  async createCategory(categoryData: { name: { en: string; ar: string } }) {
    return this.request<{ success: boolean; message: string; category: any }>('/admin/categories', {
      method: 'POST',
      body: JSON.stringify(categoryData),
    });
  }

  async updateCategory(id: string, categoryData: { name: { en: string; ar: string } }) {
    return this.request<{ success: boolean; message: string; category: any }>(`/admin/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(categoryData),
    });
  }

  async deleteCategory(id: string) {
    return this.request<{ success: boolean; message: string }>(`/admin/categories/${id}`, {
      method: 'DELETE',
    });
  }

  async getSubjects() {
    return this.request<{ success: boolean; subjects: any[] }>('/admin/subjects');
  }

  async createSubject(subjectData: {
    name: { en: string; ar: string };
    categoryId: string;
  }) {
    return this.request<{ success: boolean; message: string; subject: any }>('/admin/subjects', {
      method: 'POST',
      body: JSON.stringify(subjectData),
    });
  }

  async updateSubject(id: string, subjectData: any) {
    return this.request<{ success: boolean; message: string; subject: any }>(`/admin/subjects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(subjectData),
    });
  }

  async deleteSubject(id: string) {
    return this.request<{ success: boolean; message: string }>(`/admin/subjects/${id}`, {
      method: 'DELETE',
    });
  }

  async generateFinancialCode(value: number) {
    return this.request<{ success: boolean; message: string; code: any }>('/admin/financial-codes/generate', {
      method: 'POST',
      body: JSON.stringify({ value }),
    });
  }

  async getFinancialCodes() {
    return this.request<{ success: boolean; codes: any[] }>('/admin/financial-codes');
  }

  async clearFinancialCodes() {
    return this.request<{ success: boolean; message: string }>('/admin/financial-codes', {
      method: 'DELETE',
    });
  }

  async getPlatformBalance() {
    return this.request<{ success: boolean; balance: number }>('/admin/platform-balance');
  }

  async clearPlatformBalance() {
    return this.request<{ success: boolean; message: string }>('/admin/platform-balance/clear', {
      method: 'PUT',
    });
  }

  async updateTeacherCommission(teacherId: string, commissionRate: number) {
    return this.request<{ success: boolean; message: string }>(`/admin/teachers/${teacherId}/commission`, {
      method: 'PUT',
      body: JSON.stringify({ commissionRate }),
    });
  }

  async adjustTeacherBalance(teacherId: string, amount: number, description: string) {
    return this.request<{ success: boolean; message: string }>(`/admin/teachers/${teacherId}/adjust-balance`, {
      method: 'POST',
      body: JSON.stringify({ amount, description }),
    });
  }

  // Token management
  setToken(token: string) {
    this.token = token;
    localStorage.setItem('token', token);
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('token');
  }

  getToken() {
    return this.token;
  }
}

// Create and export API service instance
export const apiService = new ApiService(API_BASE_URL);
export default apiService;
