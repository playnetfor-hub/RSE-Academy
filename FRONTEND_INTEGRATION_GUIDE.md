# Frontend Integration Guide

This guide will help you integrate your existing React frontend with the new backend API.

## 1. Install Required Dependencies

First, install the necessary dependencies for API communication and real-time features:

```bash
npm install socket.io-client
```

## 2. Environment Variables

Create a `.env` file in your frontend roo```env
VITE_API_URL=https://api.rse-academy.com/api
VITE_SOCKET_URL=https://api.rse-academy.com
```localhost:5000
```

For production, update these URLs to point to your deployed backend.

## 3. API Service Integration

Replace your existing `useAuth` hook with the new API service. Here's how to update your authentication:

### Update hooks/useAuth.tsx

```typescript
import { useState, useEffect } from 'react';
import apiService from '../apiService';
import socketService from '../socketService';

export const useAuth = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      apiService.setToken(token);
      fetchCurrentUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchCurrentUser = async () => {
    try {
      const response = await apiService.getCurrentUser();
      if (response.success) {
        setCurrentUser(response.user);
        socketService.connect();
      }
    } catch (error) {
      console.error('Failed to fetch user:', error);
      apiService.clearToken();
      socketService.clearToken();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await apiService.login(email, password);
      if (response.success) {
        setCurrentUser(response.user);
        socketService.connect();
        return { success: true };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const register = async (userData: any) => {
    try {
      const response = await apiService.register(userData);
      if (response.success) {
        setCurrentUser(response.user);
        socketService.connect();
        return { success: true };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const logout = async () => {
    try {
      await apiService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setCurrentUser(null);
      apiService.clearToken();
      socketService.clearToken();
    }
  };

  const updateProfile = async (profileData: any) => {
    try {
      const response = await apiService.updateUser(currentUser.id, profileData);
      if (response.success) {
        setCurrentUser(response.user);
        return { success: true };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    try {
      const response = await apiService.changePassword(currentPassword, newPassword);
      return response;
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  return {
    currentUser,
    loading,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    // Add other methods as needed
  };
};
```

## 4. Update Course Management

### Update course-related components to use the API:

```typescript
// Example: Update StudentMarketplace.tsx
import { useState, useEffect } from 'react';
import apiService from '../apiService';

const StudentMarketplace = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    categoryId: '',
    subjectId: '',
    search: ''
  });

  useEffect(() => {
    fetchCourses();
  }, [filters]);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const response = await apiService.getCourses(filters);
      if (response.success) {
        setCourses(response.courses);
      }
    } catch (error) {
      console.error('Failed to fetch courses:', error);
    } finally {
      setLoading(false);
    }
  };

  const purchaseCourse = async (courseId: string) => {
    try {
      const response = await apiService.purchaseCourse(courseId);
      if (response.success) {
        // Refresh courses or show success message
        fetchCourses();
        return { success: true };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  // ... rest of component
};
```

## 5. Real-time Chat Integration

### Update ChatWidget.tsx:

```typescript
import { useState, useEffect } from 'react';
import apiService from '../apiService';
import socketService from '../socketService';

const ChatWidget = () => {
  const [conversations, setConversations] = useState([]);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');

  useEffect(() => {
    fetchConversations();
    setupSocketListeners();
    
    return () => {
      socketService.disconnect();
    };
  }, []);

  const setupSocketListeners = () => {
    // Listen for new messages
    window.addEventListener('socket-new-message', (event) => {
      const message = event.detail;
      if (currentConversation && message.conversationId === currentConversation.id) {
        setMessages(prev => [...prev, message]);
      }
    });

    // Listen for typing indicators
    window.addEventListener('socket-user-typing', (event) => {
      // Handle typing indicator
    });

    window.addEventListener('socket-user-stopped-typing', (event) => {
      // Handle stop typing indicator
    });
  };

  const fetchConversations = async () => {
    try {
      const response = await apiService.getConversations();
      if (response.success) {
        setConversations(response.conversations);
      }
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !currentConversation) return;

    try {
      await apiService.sendMessage(currentConversation.id, {
        content: newMessage,
        contentType: 'TEXT'
      });
      setNewMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  // ... rest of component
};
```

## 6. File Upload Integration

### Update file upload components:

```typescript
import apiService from '../apiService';

const FileUploadComponent = () => {
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (file: File, courseData: any) => {
    try {
      setUploading(true);
      const response = await apiService.uploadCourseMaterial(file, courseData);
      if (response.success) {
        // Handle success
        return { success: true, material: response.material };
      }
    } catch (error) {
      return { success: false, message: error.message };
    } finally {
      setUploading(false);
    }
  };

  // ... rest of component
};
```

## 7. Quiz Integration

### Update quiz components:

```typescript
import apiService from '../apiService';

const QuizPlayer = () => {
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);

  const submitQuiz = async () => {
    try {
      const score = calculateScore();
      const response = await apiService.submitQuizAttempt(quiz.id, {
        answers,
        score,
        totalQuestions: quiz.questions.length
      });
      
      if (response.success) {
        // Handle success
        return { success: true, attempt: response.attempt };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  // ... rest of component
};
```

## 8. Financial System Integration

### Update wallet and transaction components:

```typescript
import apiService from '../apiService';

const StudentWallet = () => {
  const [transactions, setTransactions] = useState([]);
  const [balance, setBalance] = useState(0);

  const redeemCode = async (code: string) => {
    try {
      const response = await apiService.redeemCode(code);
      if (response.success) {
        // Refresh balance and transactions
        fetchTransactions();
        return { success: true };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const submitDepositRequest = async (depositData: any) => {
    try {
      const response = await apiService.submitDepositRequest(depositData);
      return response;
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  // ... rest of component
};
```

## 9. Admin Panel Integration

### Update admin components:

```typescript
import apiService from '../apiService';

const AdminUserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await apiService.getUsers();
      if (response.success) {
        setUsers(response.users);
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteUser = async (userId: string) => {
    try {
      const response = await apiService.deleteUser(userId);
      if (response.success) {
        fetchUsers(); // Refresh list
        return { success: true };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  // ... rest of component
};
```

## 10. Error Handling

Add global error handling for API calls:

```typescript
// Create an error boundary component
class ApiErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('API Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <h2>Something went wrong</h2>
          <p>{this.state.error?.message}</p>
          <button onClick={() => this.setState({ hasError: false, error: null })}>
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
```

## 11. Migration Steps

1. **Backup your current data** - Export any important data from localStorage
2. **Install dependencies** - Add socket.io-client
3. **Update environment variables** - Add API URLs
4. **Replace data management** - Update hooks to use API service
5. **Test authentication** - Ensure login/logout works
6. **Test core features** - Courses, quizzes, transactions
7. **Test real-time features** - Chat functionality
8. **Deploy backend** - Set up production backend
9. **Update frontend URLs** - Point to production API

## 12. Testing

Create test files to ensure API integration works:

```typescript
// api.test.ts
import apiService from './apiService';

describe('API Service', () => {
  test('should login successfully', async () => {
    const result = await apiService.login('test@example.com', 'password');
    expect(result.success).toBe(true);
  });

  test('should fetch courses', async () => {
    const result = await apiService.getCourses();
    expect(result.success).toBe(true);
    expect(Array.isArray(result.courses)).toBe(true);
  });
});
```

## 13. Production Deployment

1. **Deploy backend** using Docker or your preferred method
2. **Update frontend environment variables** to point to production API
3. **Test all features** in production environment
4. **Set up monitoring** for API endpoints
5. **Configure SSL** for secure communication

This integration will transform your frontend from a local storage-based application to a full-stack application with persistent data, real-time features, and scalable architecture.
