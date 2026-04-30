import { useState, useEffect, useCallback } from 'react';
import { logsAPI } from '../api/client';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';

export default function ActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const { addToast } = useToast();

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const response = await logsAPI.list({ page, limit: 50 });
      setLogs(response.data.logs || []);
      setTotalPages(response.data.total_pages || 1);
    } catch (error) {
      addToast('Failed to fetch activity logs', 'error');
      console.error('Error fetching logs:', error);
    } finally {
      setLoading(false);
    }
  }, [page, addToast]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  if (loading) {
    return <Spinner text="Loading activity logs..." />;
  }

  return (
    <div>
      <h2>Activity Logs</h2>
      
      <div className="card">
        {logs.length === 0 ? (
          <p className="text-center text-gray-500" style={{ padding: '40px' }}>
            No activity logs found.
          </p>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>User</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td className="text-gray-500 text-sm">
                        {formatDate(log.timestamp)}
                      </td>
                      <td>
                        <span className="badge badge-gray">
                          {log.user_name}
                        </span>
                      </td>
                      <td>
                        {log.action}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-3 mt-6">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn btn-secondary"
                >
                  Previous
                </button>
                
                <span className="text-sm text-gray-500">
                  Page {page} of {totalPages}
                </span>
                
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="btn btn-secondary"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}