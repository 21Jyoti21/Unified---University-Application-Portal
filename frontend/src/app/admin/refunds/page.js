'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import useAuthStore from '@/store/authStore';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { RefreshCw, CheckCircle, Clock, XCircle, DollarSign } from 'lucide-react';

export default function RefundsPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated || (user?.role !== 'admin' && user?.role !== 'super_admin')) {
      router.push('/login');
      return;
    }

    fetchRefunds();
  }, [isAuthenticated, user]);

  const fetchRefunds = async () => {
    try {
      // Get refunded payments
      const response = await api.get('/admin/payments');
      const allPayments = response.data || [];
      const refundedPayments = allPayments.filter(p => p.status === 'REFUNDED');
      setRefunds(refundedPayments);
    } catch (error) {
      console.error('Error fetching refunds:', error);
      setRefunds([]);
    } finally {
      setLoading(false);
    }
  };

  const handleProcessRefund = async (paymentId) => {
    if (!confirm('Are you sure you want to process this refund?')) return;

    try {
      await api.post(`/admin/payments/${paymentId}/refund`);
      toast.success('Refund processed successfully');
      fetchRefunds();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to process refund');
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'REFUNDED':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'PENDING':
        return <Clock className="w-5 h-5 text-yellow-600" />;
      default:
        return <RefreshCw className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'REFUNDED':
        return 'bg-green-100 text-green-800';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const pendingRefunds = refunds.filter(r => r.status === 'PENDING');
  const totalRefunded = refunds
    .filter(r => r.status === 'REFUNDED')
    .reduce((sum, r) => sum + parseFloat(r.amount || 0), 0);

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
          <h1 className="text-3xl font-bold text-gray-900">Refunds</h1>
          <p className="text-gray-600 mt-2">Manage refund requests and processed refunds</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pending Requests</p>
                <p className="text-2xl font-bold text-yellow-600">{pendingRefunds.length}</p>
              </div>
              <Clock className="w-8 h-8 text-yellow-600" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Refunded</p>
                <p className="text-2xl font-bold text-green-600">₹{totalRefunded.toLocaleString()}</p>
              </div>
              <DollarSign className="w-8 h-8 text-green-600" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Refunds</p>
                <p className="text-2xl font-bold text-gray-900">{refunds.length}</p>
              </div>
              <RefreshCw className="w-8 h-8 text-primary-600" />
            </div>
          </div>
        </div>

        {/* Refunds List */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold text-gray-900">Refund Requests</h2>
          </div>
          {refunds.length === 0 ? (
            <div className="p-12 text-center">
              <RefreshCw className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No refund requests</h3>
              <p className="text-gray-600">All refund requests will appear here.</p>
            </div>
          ) : (
            <div className="divide-y">
              {refunds.map((refund) => (
                <div key={refund.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4 flex-1">
                      {getStatusIcon(refund.status)}
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">
                          Refund for {refund.payment_type === 'APPLICATION_FEE' ? 'Application Fee' : 'Issue Resolution Fee'}
                        </h3>
                        <p className="text-sm text-gray-600 mt-1">
                          Payment ID: {refund.id?.slice(0, 8)}... | Application: {refund.application_id?.slice(0, 8)}...
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          Requested: {new Date(refund.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span className="text-lg font-semibold text-gray-900">
                        ₹{parseFloat(refund.amount || 0).toLocaleString()}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(refund.status)}`}>
                        {refund.status}
                      </span>
                      {refund.status === 'PENDING' && (
                        <button
                          onClick={() => handleProcessRefund(refund.id)}
                          className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 text-sm"
                        >
                          Process Refund
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

