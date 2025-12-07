'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import useAuthStore from '@/store/authStore';
import api from '@/lib/api';
import Link from 'next/link';
import { Search, Building2, GraduationCap, CheckCircle2, AlertCircle } from 'lucide-react';

export default function UniversitiesPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [universities, setUniversities] = useState([]);
  const [selectedUniversity, setSelectedUniversity] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'student') {
      router.push('/login');
      return;
    }

    fetchUniversities();
  }, [isAuthenticated, user]);

  const fetchUniversities = async () => {
    try {
      setError(null);
      const response = await api.get('/universities');
      setUniversities(response.data);
    } catch (error) {
      console.error('Error fetching universities:', error);
      if (error.code === 'ECONNABORTED' || error.message === 'Request aborted') {
        setError('Request timed out. Please check if the backend server is running.');
      } else if (error.code === 'ERR_NETWORK' || !error.response) {
        setError('Unable to connect to the server. Please ensure the backend is running at http://localhost:3001');
      } else {
        setError('Failed to load universities. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUniversityClick = async (universityId) => {
    try {
      const response = await api.get(`/universities/${universityId}/programs`);
      setPrograms(response.data);
      setSelectedUniversity(universityId);
    } catch (error) {
      console.error('Error fetching programs:', error);
    }
  };

  const filteredUniversities = universities.filter(uni =>
    uni.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    uni.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <Layout role="student">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout role="student">
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Universities & Programs</h1>
            <p className="text-gray-600 mt-2">Browse available universities and programs</p>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-6 h-6 text-red-600 mt-0.5" />
              <div>
                <h3 className="text-lg font-semibold text-red-900 mb-2">Connection Error</h3>
                <p className="text-red-700 mb-4">{error}</p>
                <button
                  onClick={fetchUniversities}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Retry
                </button>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout role="student">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Universities & Programs</h1>
          <p className="text-gray-600 mt-2">Browse available universities and programs</p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search universities..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Universities List */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b">
                <h2 className="font-semibold text-gray-900">Universities</h2>
              </div>
              <div className="divide-y max-h-[600px] overflow-y-auto">
                {filteredUniversities.map((university) => (
                  <button
                    key={university.id}
                    onClick={() => handleUniversityClick(university.id)}
                    className={`w-full p-4 text-left hover:bg-gray-50 transition-colors ${
                      selectedUniversity === university.id ? 'bg-primary-50' : ''
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <Building2 className="w-5 h-5 text-primary-600 mt-1" />
                      <div>
                        <h3 className="font-medium text-gray-900">{university.name}</h3>
                        <p className="text-sm text-gray-500">{university.code}</p>
                        {university.location && (
                          <p className="text-xs text-gray-400 mt-1">{university.location}</p>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Programs List */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b">
                <h2 className="font-semibold text-gray-900">Programs</h2>
              </div>
              <div className="divide-y">
                {programs.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <GraduationCap className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <p>Select a university to view programs</p>
                  </div>
                ) : (
                  programs.map((program) => (
                    <div key={program.id} className="p-6 hover:bg-gray-50 border-b last:border-b-0">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <GraduationCap className="w-5 h-5 text-primary-600" />
                            <h3 className="text-lg font-semibold text-gray-900">{program.name}</h3>
                          </div>
                          <p className="text-sm text-gray-600 mt-1">{program.degree_type}</p>
                          {program.description && (
                            <p className="text-sm text-gray-500 mt-2">{program.description}</p>
                          )}
                          <div className="flex items-center space-x-4 mt-3 text-xs text-gray-400">
                            {program.duration_years && (
                              <span>Duration: {program.duration_years} years</span>
                            )}
                            {program.intake_season && (
                              <span>Intake: {program.intake_season}</span>
                            )}
                          </div>
                          
                          {/* Eligibility Criteria Compliance */}
                          {program.eligibilityCriteria && program.eligibilityCriteria.length > 0 && (
                            <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                              <div className="flex items-center space-x-2 mb-2">
                                <CheckCircle2 className="w-4 h-4 text-blue-600" />
                                <h4 className="text-sm font-semibold text-gray-900">
                                  Eligibility Criteria Compliance
                                </h4>
                              </div>
                              <div className="space-y-1.5">
                                {program.eligibilityCriteria.map((criterion, idx) => (
                                  <div key={idx} className="text-xs text-gray-700 flex items-start space-x-2">
                                    <span className="text-blue-600 mt-0.5">•</span>
                                    <span>
                                      <span className="font-medium">{criterion.field_name}</span>
                                      {' '}
                                      {criterion.operator === '>=' && '≥'}
                                      {criterion.operator === '<=' && '≤'}
                                      {criterion.operator === '>' && '>'}
                                      {criterion.operator === '<' && '<'}
                                      {criterion.operator === '=' && '='}
                                      {criterion.operator === '!=' && '≠'}
                                      {' '}
                                      <span className="text-gray-600">{criterion.threshold_value}</span>
                                      {criterion.criterion_type && (
                                        <span className="text-gray-400 ml-1">
                                          ({criterion.criterion_type})
                                        </span>
                                      )}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                        <Link
                          href={`/student/applications/new?programId=${program.id}`}
                          className="ml-4 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium whitespace-nowrap"
                        >
                          Apply Now
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}


