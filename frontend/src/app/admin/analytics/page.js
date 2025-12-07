'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import useAuthStore from '@/store/authStore';
import api from '@/lib/api';
import { BarChart3, TrendingUp, Users, FileText, AlertCircle, CheckCircle } from 'lucide-react';

export default function AnalyticsPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [stats, setStats] = useState({});
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated || (user?.role !== 'admin' && user?.role !== 'super_admin')) {
      router.push('/login');
      return;
    }

    fetchData();
  }, [isAuthenticated, user]);

  const fetchData = async () => {
    try {
      const [statsResponse, trendsResponse] = await Promise.all([
        api.get('/admin/analytics/dashboard'),
        api.get('/admin/analytics/trends?days=30'),
      ]);
      setStats(statsResponse.data);
      setTrends(trendsResponse.data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout role="admin">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </Layout>
    );
  }

  const statusColors = {
    DRAFT: 'bg-gray-500',
    SUBMITTED: 'bg-blue-500',
    AI_VERIFIED: 'bg-green-500',
    AI_FLAGGED: 'bg-yellow-500',
    VERIFIED: 'bg-green-600',
    ISSUE_RAISED: 'bg-red-500',
    REJECTED: 'bg-red-600',
    PAYMENT_RECEIVED: 'bg-purple-500',
  };

  return (
    <Layout role="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
          <p className="text-gray-600 mt-2">Application statistics and trends</p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Applications</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {stats.totalApplications || 0}
                </p>
              </div>
              <FileText className="w-12 h-12 text-primary-600 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Recent (30 days)</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {stats.recentApplications || 0}
                </p>
              </div>
              <TrendingUp className="w-12 h-12 text-green-600 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Requiring Attention</p>
                <p className="text-3xl font-bold text-yellow-600 mt-2">
                  {stats.applicationsRequiringAttention || 0}
                </p>
              </div>
              <AlertCircle className="w-12 h-12 text-yellow-600 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Tickets</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {stats.activeTickets || 0}
                </p>
              </div>
              <Users className="w-12 h-12 text-blue-600 opacity-20" />
            </div>
          </div>
        </div>

        {/* Applications by Status */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Applications by Status</h2>
          <div className="space-y-3">
            {stats.applicationsByStatus?.map((item) => (
              <div key={item.status} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-full ${statusColors[item.status] || 'bg-gray-400'}`}></div>
                  <span className="text-sm font-medium text-gray-700">
                    {item.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <span className="text-lg font-bold text-gray-900">{item.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Programs */}
        {stats.topPrograms && stats.topPrograms.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Top Programs</h2>
            <div className="space-y-3">
              {stats.topPrograms.map((program, index) => (
                <div key={program.id || `${program.university_code || ''}-${program.code}-${index}`} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{program.name}</p>
                    <p className="text-sm text-gray-500">
                      {program.university_code ? `${program.university_code} - ` : ''}{program.code}
                    </p>
                  </div>
                  <span className="text-lg font-bold text-gray-900">{program.count} applications</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Applications by University */}
        {stats.applicationsByUniversity && stats.applicationsByUniversity.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Applications by University</h2>
            <div className="space-y-3">
              {stats.applicationsByUniversity.slice(0, 10).map((uni) => (
                <div key={uni.code} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{uni.name}</p>
                    <p className="text-sm text-gray-500">{uni.code}</p>
                  </div>
                  <span className="text-lg font-bold text-gray-900">{uni.count} applications</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Trends Chart */}
        {trends.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Application Trends (Last 30 Days)</h2>
            <div className="space-y-2">
              {Object.entries(
                trends.reduce((acc, item) => {
                  if (!acc[item.date]) acc[item.date] = {};
                  acc[item.date][item.status] = item.count;
                  return acc;
                }, {})
              ).map(([date, statuses]) => (
                <div key={date} className="flex items-center space-x-4 text-sm">
                  <span className="w-24 text-gray-600">{new Date(date).toLocaleDateString()}</span>
                  <div className="flex-1 flex items-center space-x-2">
                    {Object.entries(statuses).map(([status, count]) => (
                      <div
                        key={status}
                        className="flex items-center space-x-1"
                        style={{ width: `${(count / Math.max(...Object.values(statuses))) * 100}%` }}
                      >
                        <div className={`h-4 rounded ${statusColors[status] || 'bg-gray-400'}`}></div>
                        <span className="text-xs text-gray-600">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}


