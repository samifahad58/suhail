import { useCallback } from 'react';

export const useApiError = () => {
  const handleApiError = useCallback((error) => {
    console.error('API Error:', error);

    // Don't show error for cancelled requests
    if (error.name === 'CanceledError') {
      return;
    }

    // Create user-friendly error messages
    let errorMessage = 'حدث خطأ غير متوقع';

    if (error.response) {
      switch (error.response.status) {
        case 400:
          errorMessage = 'البيانات المرسلة غير صالحة';
          break;
        case 401:
          errorMessage = 'غير مصرح لك بالوصول. يرجى تسجيل الدخول مرة أخرى.';
          break;
        case 403:
          errorMessage = 'ليس لديك صلاحية للقيام بهذا الإجراء.';
          break;
        case 404:
          errorMessage = 'المورد المطلوب غير موجود.';
          break;
        case 422:
          errorMessage = 'البيانات المرسلة غير صالحة.';
          break;
        case 429:
          errorMessage = 'طلبات كثيرة جداً. يرجى المحاولة مرة أخرى.';
          break;
        case 500:
          errorMessage = 'خطأ في الخادم. يرجى المحاولة مرة أخرى.';
          break;
        default:
          errorMessage =
            error.response.data?.detail || error.response.data?.message || 'حدث خطأ في الخادم.';
      }
    } else if (error.code === 'NETWORK_ERROR') {
      errorMessage = 'لا يمكن الاتصال بالخادم. يرجى التحقق من اتصالك بالإنترنت.';
    } else if (error.code === 'TIMEOUT') {
      errorMessage = 'استغرقت مدة الاتصال. يرجى المحاولة مرة أخرى.';
    }

    return errorMessage;
  }, []);

  return { handleApiError };
};
