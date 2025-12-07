'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import useAuthStore from '@/store/authStore';
import api from '@/lib/api';
import { FileText, Download, CheckCircle, Clock, AlertCircle } from 'lucide-react';

export default function MyDocumentsPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'student') {
      router.push('/login');
      return;
    }

    fetchDocuments();
  }, [isAuthenticated, user]);

  const fetchDocuments = async () => {
    try {
      const response = await api.get('/applications/my');
      const apps = response.data;
      
      // Get all documents from all applications
      const allDocs = [];
      for (const app of apps) {
        try {
          const docsResponse = await api.get(`/applications/${app.id}/documents`);
          const docs = docsResponse.data.map(doc => ({
            ...doc,
            applicationId: app.id,
            programName: app.program_name,
            universityName: app.university_name,
          }));
          allDocs.push(...docs);
        } catch (error) {
          console.error(`Error fetching documents for application ${app.id}:`, error);
        }
      }
      
      setDocuments(allDocs);
    } catch (error) {
      console.error('Error fetching documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'VERIFIED':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'EXTRACTED':
      case 'STUDENT_CONFIRMED':
        return <Clock className="w-5 h-5 text-blue-600" />;
      case 'REJECTED':
      case 'ISSUE_RAISED':
        return <AlertCircle className="w-5 h-5 text-red-600" />;
      default:
        return <FileText className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'VERIFIED':
        return 'bg-green-100 text-green-800';
      case 'EXTRACTED':
      case 'STUDENT_CONFIRMED':
        return 'bg-blue-100 text-blue-800';
      case 'REJECTED':
      case 'ISSUE_RAISED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <Layout role="student">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout role="student">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Documents</h1>
          <p className="text-gray-600 mt-2">View and manage all your uploaded documents</p>
        </div>

        {documents.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No documents yet</h3>
            <p className="text-gray-600 mb-4">You haven't uploaded any documents yet.</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-900">
                All Documents ({documents.length})
              </h2>
            </div>
            <div className="divide-y">
              {documents.map((doc) => (
                <div key={doc.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4 flex-1">
                      {getStatusIcon(doc.status)}
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">{doc.file_name}</h3>
                        <p className="text-sm text-gray-600 mt-1">{doc.document_type}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {doc.universityName} - {doc.programName}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          Uploaded: {new Date(doc.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(doc.status)}`}>
                        {doc.status.replace(/_/g, ' ')}
                      </span>
                    </div>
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

