import React from 'react';

const ErrorState = ({ message, onRetry }) => (
  <div role="alert" className="flex flex-col items-center justify-center py-12 px-4">
    <div
      className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4"
      aria-hidden="true"
    >
      <svg
        className="w-8 h-8 text-red-500"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
        />
      </svg>
    </div>
    <p className="text-gray-700 dark:text-gray-300 text-center mb-4">
      {message || 'حدث خطأ في تحميل البيانات'}
    </p>
    {onRetry && (
      <button
        onClick={onRetry}
        type="button"
        aria-label="إعادة محاولة تحميل البيانات"
        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
      >
        إعادة المحاولة
      </button>
    )}
  </div>
);

export default ErrorState;
