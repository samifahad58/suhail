import { useState, useCallback } from 'react';

export const useErrorHandler = () => {
  const [error, setError] = useState(null);

  const handleError = useCallback((error, context = '') => {
    console.error(`Error in ${context}:`, error);

    // Create user-friendly error message
    let errorMessage = 'حدث خطأ غير متوقع';

    if (error.response) {
      // Server responded with error status
      if (error.response.status === 500) {
        errorMessage = 'خطأ في الخادم. يرجى المحاولة مرة أخرى لاحقاً.';
      } else if (error.response.status === 401) {
        errorMessage = 'غير مصرح لك بالوصول. يرجى تسجيل الدخول مرة أخرى.';
      } else if (error.response.status === 403) {
        errorMessage = 'ليس لديك صلاحية للقيام بهذا الإجراء.';
      } else if (error.response.status === 404) {
        errorMessage = 'المورد المطلوب غير موجود.';
      } else if (error.response.status === 422) {
        errorMessage = 'البيانات المرسلة غير صالحة.';
      } else {
        errorMessage =
          error.response.data?.detail || error.response.data?.message || 'حدث خطأ في الخادم.';
      }
    } else if (error.request) {
      // Request was made but no response received
      errorMessage = 'لا يمكن الاتصال بالخادم. يرجى التحقق من اتصالك بالإنترنت.';
    } else if (error.message) {
      // Something else happened
      errorMessage = error.message;
    }

    setError(errorMessage);

    // Auto-clear error after 5 seconds
    setTimeout(() => {
      setError(null);
    }, 5000);

    return errorMessage;
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return { error, handleError, clearError };
};
