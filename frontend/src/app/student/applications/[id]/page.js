'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Layout from '@/components/Layout';
import useAuthStore from '@/store/authStore';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import DocumentUploadWizard from '@/components/DocumentUploadWizard';
import { FileText, Upload, CheckCircle, AlertCircle, Clock } from 'lucide-react';

export default function ApplicationDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { isAuthenticated, user } = useAuthStore();
  const [application, setApplication] = useState(null);
  const [program, setProgram] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'student') {
      router.push('/login');
      return;
    }

    fetchApplication();
    fetchDocuments();
  }, [params.id]);

  const fetchApplication = async () => {
    try {
      const response = await api.get(`/applications/${params.id}`);
      setApplication(response.data);
      
      // Fetch program details to get required documents
      if (response.data.program_id) {
        const programResponse = await api.get(`/programs/${response.data.program_id}`);
        setProgram(programResponse.data);
      }
    } catch (error) {
      toast.error('Error fetching application');
      router.push('/student/applications');
    } finally {
      setLoading(false);
    }
  };

  const fetchDocuments = async () => {
    try {
      const response = await api.get(`/applications/${params.id}/documents`);
      setDocuments(response.data);
    } catch (error) {
      console.error('Error fetching documents:', error);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentType', prompt('Enter document type:') || 'Document');
    formData.append('programId', application.program_id);

    try {
      await api.post(`/applications/${params.id}/documents`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Document uploaded successfully');
      fetchDocuments();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!confirm('Are you sure you want to submit this application?')) return;

    try {
      await api.post(`/applications/${params.id}/submit`);
      toast.success('Application submitted successfully!');
      fetchApplication();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Submission failed');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      DRAFT: 'bg-gray-100 text-gray-800',
      SUBMITTED: 'bg-blue-100 text-blue-800',
      VERIFIED: 'bg-green-100 text-green-800',
      ISSUE_RAISED: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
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

  if (!application) {
    return null;
  }

  return (
    <Layout role="student">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{application.program_name}</h1>
            <p className="text-gray-600 mt-1">{application.university_name}</p>
          </div>
          <span className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(application.status)}`}>
            {application.status.replace(/_/g, ' ')}
          </span>
        </div>

        {/* Application Details */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Application Details</h2>
          
          {application.personal_info && (
            <div className="mb-6">
              <h3 className="font-medium text-gray-900 mb-2">Personal Information</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                {Object.entries(application.personal_info).map(([key, value]) => (
                  <div key={key}>
                    <span className="text-gray-500 capitalize">{key.replace(/_/g, ' ')}:</span>
                    <span className="ml-2 text-gray-900">{value || 'N/A'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {application.academic_history && (
            <div>
              <h3 className="font-medium text-gray-900 mb-2">Academic History</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                {Object.entries(application.academic_history).map(([key, value]) => (
                  <div key={key}>
                    <span className="text-gray-500 capitalize">{key.replace(/_/g, ' ')}:</span>
                    <span className="ml-2 text-gray-900">{value || 'N/A'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Documents Upload Wizard */}
        {application.status === 'DRAFT' && program && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-6">Document Upload</h2>
            <DocumentUploadWizard
              applicationId={params.id}
              programId={application.program_id}
              requiredDocuments={program.requiredDocuments || []}
              uploadedDocuments={documents}
              onUploadComplete={fetchDocuments}
            />
          </div>
        )}

        {/* Uploaded Documents List */}
        {documents.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Uploaded Documents</h2>
            <div className="space-y-3">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center space-x-3">
                    <FileText className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="font-medium text-gray-900">{doc.file_name}</p>
                      <p className="text-sm text-gray-500">{doc.document_type}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        Status: {doc.status.replace(/_/g, ' ')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {doc.status === 'EXTRACTED' && (
                      <button
                        onClick={async () => {
                          try {
                            await api.post(`/documents/${doc.id}/confirm`);
                            toast.success('Extracted data confirmed');
                            fetchDocuments();
                          } catch (error) {
                            toast.error('Error confirming data');
                          }
                        }}
                        className="text-sm text-primary-600 hover:text-primary-700 px-3 py-1 rounded hover:bg-primary-50"
                      >
                        Confirm
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        {application.status === 'DRAFT' && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">
                  {documents.length} document{documents.length !== 1 ? 's' : ''} uploaded
                </p>
                {program && program.requiredDocuments && (
                  <p className="text-xs text-gray-500 mt-1">
                    {program.requiredDocuments.filter(d => d.is_required).length} required document{program.requiredDocuments.filter(d => d.is_required).length !== 1 ? 's' : ''}
                  </p>
                )}
              </div>
              <button
                onClick={handleSubmit}
                disabled={
                  documents.length === 0 ||
                  (program && program.requiredDocuments &&
                   !program.requiredDocuments
                     .filter(d => d.is_required)
                     .every(d => documents.some(doc => doc.document_type === d.document_type)))
                }
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
              >
                Submit Application
              </button>
            </div>
          </div>
        )}

        {application.status === 'ISSUE_RAISED' && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
              <div>
                <h3 className="font-medium text-red-900">Issue Raised</h3>
                {application.admin_notes && (
                  <p className="text-sm text-red-700 mt-1">{application.admin_notes}</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}


