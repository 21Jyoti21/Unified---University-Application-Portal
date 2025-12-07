'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import useAuthStore from '@/store/authStore';
import api from '@/lib/api';
import { FileText, CheckCircle, AlertCircle, Clock, DollarSign, HelpCircle } from 'lucide-react';

export default function AdminDashboard() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated || (user?.role !== 'admin' && user?.role !== 'super_admin')) {
      router.push('/login');
      return;
    }

    fetchStats();
  }, [isAuthenticated, user]);

  const fetchStats = async () => {
    try {
      const response = await api.get('/admin/analytics/dashboard');
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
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

  return (
    <Layout role="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">Welcome, {user?.first_name}!</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Applications</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalApplications || 0}</p>
              </div>
              <FileText className="w-12 h-12 text-primary-600" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Requiring Attention</p>
                <p className="text-3xl font-bold text-orange-600">
                  {stats.applicationsRequiringAttention || 0}
                </p>
              </div>
              <AlertCircle className="w-12 h-12 text-orange-600" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Recent (30 days)</p>
                <p className="text-3xl font-bold text-blue-600">{stats.recentApplications || 0}</p>
              </div>
              <Clock className="w-12 h-12 text-blue-600" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pending Payments</p>
                <p className="text-3xl font-bold text-yellow-600">{stats.pendingPayments || 0}</p>
              </div>
              <DollarSign className="w-12 h-12 text-yellow-600" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Tickets</p>
                <p className="text-3xl font-bold text-purple-600">{stats.activeTickets || 0}</p>
              </div>
              <HelpCircle className="w-12 h-12 text-purple-600" />
            </div>
          </div>
        </div>

        {/* Applications by Status */}
        {stats.applicationsByStatus && stats.applicationsByStatus.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Applications by Status</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {stats.applicationsByStatus.map((item) => (
                <div key={item.status} className="text-center p-4 bg-gray-50 rounded-lg">
                  <p className="text-2xl font-bold text-gray-900">{item.count}</p>
                  <p className="text-sm text-gray-600 mt-1">{item.status.replace(/_/g, ' ')}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top Programs */}
        {stats.topPrograms && stats.topPrograms.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Top Programs</h2>
            <div className="space-y-3">
              {stats.topPrograms.slice(0, 5).map((program, index) => (
                <div 
                  key={program.id || `${program.university_code || index}-${program.code}`} 
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-lg font-bold text-gray-400">#{index + 1}</span>
                    <div>
                      <p className="font-medium text-gray-900">{program.name}</p>
                      <p className="text-sm text-gray-500">
                        {program.university_code ? `${program.university_code} - ` : ''}{program.code}
                      </p>
                    </div>
                  </div>
                  <span className="text-lg font-semibold text-primary-600">{program.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}


