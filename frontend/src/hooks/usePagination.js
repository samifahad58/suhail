import { useState, useCallback } from 'react';

/**
 * usePagination — server-side pagination hook.
 *
 * @param {Function} fetchFunction  Called with { page, page_size, ...filters }.
 *                                  Can be a raw axios call or a service method.
 *                                  If the response has a `.data` property (raw axios),
 *                                  the hook reads `response.data`; otherwise it reads
 *                                  `response` directly.
 * @param {number}   defaultPageSize  Default items per page (matches backend PAGE_SIZE).
 */
const usePagination = (fetchFunction, defaultPageSize = 50) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalCount: 0,
    pageSize: defaultPageSize,
  });

  const fetchPage = useCallback(
    async (page = 1, pageSize = defaultPageSize, filters = {}) => {
      setLoading(true);
      setError(null);
      try {
        const params = { page, page_size: pageSize, ...filters };
        const response = await fetchFunction(params);

        // Support both raw axios responses ({data: {...}}) and service methods
        // that already return response.data ({count, results, ...})
        const responseData = response?.data ?? response;

        if (responseData?.results !== undefined) {
          // Paginated envelope
          setData(responseData.results);
          setPagination({
            currentPage: responseData.current_page ?? page,
            totalPages: responseData.total_pages ?? 1,
            totalCount: responseData.count ?? 0,
            pageSize: responseData.page_size ?? pageSize,
          });
        } else {
          // Non-paginated / backward-compat (plain array)
          const items = Array.isArray(responseData) ? responseData : [];
          setData(items);
          setPagination({
            currentPage: 1,
            totalPages: 1,
            totalCount: items.length,
            pageSize: items.length,
          });
        }
      } catch (err) {
        setError(err?.message || 'حدث خطأ في تحميل البيانات');
        setData([]);
      } finally {
        setLoading(false);
      }
    },
    [fetchFunction, defaultPageSize]
  );

  const goToPage = useCallback(
    (page) => fetchPage(page, pagination.pageSize),
    [fetchPage, pagination.pageSize]
  );

  return { data, loading, error, pagination, fetchPage, goToPage };
};

export default usePagination;
