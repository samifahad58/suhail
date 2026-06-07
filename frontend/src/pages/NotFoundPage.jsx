import { Link } from 'react-router-dom';
import { useUI } from '../context/useUI';
import { Home, Search } from 'lucide-react';
import SuhailLogo from '../components/common/SuhailLogo';

const NotFoundPage = () => {
  const { t } = useUI();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <div className="text-center max-w-md">
        <SuhailLogo size={60} onDark={false} className="mx-auto mb-6" />

        <h1 className="text-7xl font-bold text-gray-200 dark:text-gray-700 mb-2">404</h1>

        <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-2">
          {t('notFound.title', 'الصفحة غير موجودة')}
        </h2>

        <p className="text-gray-500 dark:text-gray-400 mb-8">
          {t('notFound.description', 'الصفحة التي تبحث عنها غير موجودة أو تم نقلها')}
        </p>

        <div className="flex gap-3 justify-center">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
          >
            <Home className="w-4 h-4" />
            {t('notFound.home', 'الصفحة الرئيسية')}
          </Link>
          <Link
            to="/search"
            className="flex items-center gap-2 px-5 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-sm"
          >
            <Search className="w-4 h-4" />
            {t('notFound.search', 'بحث')}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
