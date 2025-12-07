'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import useAuthStore from '@/store/authStore';
import api from '@/lib/api';
import { Building2, Plus, Edit2, Trash2 } from 'lucide-react';
import Link from 'next/link';

export default function UniversitiesPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [universities, setUniversities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated || (user?.role !== 'admin' && user?.role !== 'super_admin')) {
      router.push('/login');
      return;
    }

    fetchUniversities();
  }, [isAuthenticated, user]);

  const fetchUniversities = async () => {
    try {
      const response = await api.get('/universities');
      setUniversities(response.data);
    } catch (error) {
      console.error('Error fetching universities:', error);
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Universities</h1>
            <p className="text-gray-600 mt-2">Manage universities and their programs</p>
          </div>
          <button className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors flex items-center space-x-2">
            <Plus className="w-4 h-4" />
            <span>Add University</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {universities.map((university) => (
            <div key={university.id} className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <Building2 className="w-10 h-10 text-orange-600" />
                <div className="flex space-x-2">
                  <button className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">{university.name}</h3>
              <p className="text-sm text-gray-600 mb-2">Code: {university.code}</p>
              {university.location && (
                <p className="text-xs text-gray-500 mb-3">{university.location}</p>
              )}
              {university.description && (
                <p className="text-sm text-gray-600 line-clamp-2 mb-4">{university.description}</p>
              )}
              <div className="flex items-center justify-between pt-4 border-t">
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  university.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                }`}>
                  {university.is_active ? 'Active' : 'Inactive'}
                </span>
                <Link
                  href={`/admin/universities/${university.id}`}
                  className="text-sm text-orange-600 hover:text-orange-700 font-medium"
                >
                  View Programs →
                </Link>
              </div>
            </div>
          ))}
        </div>

        {universities.length === 0 && (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <Building2 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No universities found</h3>
            <p className="text-gray-600">Add your first university to get started.</p>
          </div>
        )}
      </div>
    </Layout>
  );
}

