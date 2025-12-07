'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Layout from '@/components/Layout';
import useAuthStore from '@/store/authStore';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { FileText, CheckCircle, XCircle, AlertCircle, ArrowLeft, Download, Eye } from 'lucide-react';
import Link from 'next/link';

export default function AdminApplicationDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { isAuthenticated, user } = useAuthStore();
  const [application, setApplication] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [statusNotes, setStatusNotes] = useState('');
  const [issueData, setIssueData] = useState({
    documentId: '',
    issueType: '',
    title: '',
    description: '',
  });

  useEffect(() => {
    if (!isAuthenticated || (user?.role !== 'admin' && user?.role !== 'super_admin')) {
      router.push('/login');
      return;
    }

    fetchApplication();
    fetchDocuments();
  }, [params.id]);

  const fetchApplication = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/applications/${params.id}`);
      const appData = response.data;
      
      // Parse JSON fields if they're strings
      if (typeof appData.personal_info === 'string') {
        appData.personal_info = JSON.parse(appData.personal_info);
      }
      if (typeof appData.academic_history === 'string') {
        appData.academic_history = JSON.parse(appData.academic_history);
      }
      if (typeof appData.additional_info === 'string') {
        appData.additional_info = JSON.parse(appData.additional_info);
      }
      
      setApplication(appData);
    } catch (error) {
      console.error('Error fetching application:', error);
      toast.error(error.response?.data?.error || 'Error fetching application');
      setTimeout(() => {
        router.push('/admin/applications');
      }, 2000);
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

  const handleStatusUpdate = async () => {
    if (!newStatus) {
      toast.error('Please select a status');
      return;
    }

    try {
      await api.put(`/applications/${params.id}/status`, {
        status: newStatus,
        notes: statusNotes,
      });
      toast.success('Status updated successfully');
      setStatusModalOpen(false);
      setNewStatus('');
      setStatusNotes('');
      fetchApplication();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to update status');
    }
  };

  const handleRaiseIssue = async () => {
    if (!issueData.issueType || !issueData.title || !issueData.description) {
      toast.error('Please fill all required fields');
      return;
    }

    try {
      await api.post(`/applications/${params.id}/issues`, issueData);
      toast.success('Issue raised successfully');
      setIssueModalOpen(false);
      setIssueData({ documentId: '', issueType: '', title: '', description: '' });
      fetchApplication();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to raise issue');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      DRAFT: 'bg-gray-100 text-gray-800',
      SUBMITTED: 'bg-blue-100 text-blue-800',
      AI_VERIFIED: 'bg-green-100 text-green-800',
      AI_FLAGGED: 'bg-yellow-100 text-yellow-800',
      VERIFIED: 'bg-green-100 text-green-800',
      ISSUE_RAISED: 'bg-red-100 text-red-800',
      REJECTED: 'bg-red-100 text-red-800',
      PAYMENT_RECEIVED: 'bg-purple-100 text-purple-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'VERIFIED':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'REJECTED':
        return <XCircle className="w-5 h-5 text-red-600" />;
      case 'ISSUE_RAISED':
        return <AlertCircle className="w-5 h-5 text-orange-600" />;
      default:
        return null;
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

  if (!application) {
    return null;
  }

  return (
    <Layout role="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link
              href="/admin/applications"
              className="text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Application Details</h1>
              <p className="text-gray-600 mt-1">
                {application.program_name || 'N/A'} - {application.university_name || 'N/A'}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {application.status && getStatusIcon(application.status)}
            <span className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(application.status || 'DRAFT')}`}>
              {application.status ? application.status.replace(/_/g, ' ') : 'DRAFT'}
            </span>
          </div>
        </div>

        {/* Student Information */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Student Information</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">Name</p>
              <p className="font-medium text-gray-900">
                {application.student_first_name || 'N/A'} {application.student_last_name || ''}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Email</p>
              <p className="font-medium text-gray-900">{application.student_email || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Application ID</p>
              <p className="font-medium text-gray-900">#{application.id || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Submitted At</p>
              <p className="font-medium text-gray-900">
                {application.submitted_at
                  ? new Date(application.submitted_at).toLocaleString()
                  : 'Not submitted'}
              </p>
            </div>
          </div>
        </div>

        {/* Application Details */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Application Information</h2>
          
          {application.personal_info && (
            <div className="mb-6">
              <h3 className="font-medium text-gray-900 mb-3">Personal Information</h3>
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
              <h3 className="font-medium text-gray-900 mb-3">Academic History</h3>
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

          {application.additional_info && Object.keys(application.additional_info).length > 0 && (
            <div className="mt-6">
              <h3 className="font-medium text-gray-900 mb-3">Additional Information</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                {Object.entries(application.additional_info).map(([key, value]) => (
                  <div key={key}>
                    <span className="text-gray-500 capitalize">{key.replace(/_/g, ' ')}:</span>
                    <span className="ml-2 text-gray-900">{value || 'N/A'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Documents */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Documents</h2>
          {documents.length > 0 ? (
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
                    <button
                      onClick={async () => {
                        try {
                          const response = await api.get(`/documents/${doc.id}/download`, {
                            responseType: 'blob',
                          });
                          
                          const url = window.URL.createObjectURL(new Blob([response.data]));
                          const link = document.createElement('a');
                          link.href = url;
                          link.setAttribute('download', doc.file_name);
                          document.body.appendChild(link);
                          link.click();
                          link.remove();
                          window.URL.revokeObjectURL(url);
                        } catch (error) {
                          console.error('Download error:', error);
                          toast.error(error.response?.data?.error || 'Error downloading document');
                        }
                      }}
                      className="text-sm text-primary-600 hover:text-primary-700 px-3 py-1 rounded hover:bg-primary-50 flex items-center space-x-1"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">No documents uploaded</p>
          )}
        </div>

        {/* Admin Notes */}
        {application.admin_notes && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h3 className="font-medium text-yellow-900 mb-2">Admin Notes</h3>
            <p className="text-sm text-yellow-800">{application.admin_notes}</p>
          </div>
        )}

        {/* Issue Raised Notice */}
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

        {/* Admin Actions */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Actions</h2>
          <div className="flex space-x-4">
            <button
              onClick={() => setStatusModalOpen(true)}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              Update Status
            </button>
            <button
              onClick={() => setIssueModalOpen(true)}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Raise Issue
            </button>
          </div>
        </div>

        {/* Status Update Modal */}
        {statusModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-xl font-semibold mb-4">Update Application Status</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    New Status
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">Select status</option>
                    <option value="VERIFIED">Verified</option>
                    <option value="REJECTED">Rejected</option>
                    <option value="ISSUE_RAISED">Issue Raised</option>
                    <option value="PAYMENT_RECEIVED">Payment Received</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Notes (optional)
                  </label>
                  <textarea
                    value={statusNotes}
                    onChange={(e) => setStatusNotes(e.target.value)}
                    rows={4}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    placeholder="Add any notes about this status change..."
                  />
                </div>
                <div className="flex space-x-3">
                  <button
                    onClick={handleStatusUpdate}
                    className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                  >
                    Update
                  </button>
                  <button
                    onClick={() => {
                      setStatusModalOpen(false);
                      setNewStatus('');
                      setStatusNotes('');
                    }}
                    className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Raise Issue Modal */}
        {issueModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-xl font-semibold mb-4">Raise Issue</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Document (optional)
                  </label>
                  <select
                    value={issueData.documentId}
                    onChange={(e) => setIssueData({ ...issueData, documentId: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">Select document (optional)</option>
                    {documents.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.file_name} - {doc.document_type}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Issue Type
                  </label>
                  <select
                    value={issueData.issueType}
                    onChange={(e) => setIssueData({ ...issueData, issueType: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    required
                  >
                    <option value="">Select issue type</option>
                    <option value="DOCUMENT_MISSING">Document Missing</option>
                    <option value="DOCUMENT_INVALID">Document Invalid</option>
                    <option value="INFORMATION_INCOMPLETE">Information Incomplete</option>
                    <option value="INFORMATION_INCORRECT">Information Incorrect</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Title
                  </label>
                  <input
                    type="text"
                    value={issueData.title}
                    onChange={(e) => setIssueData({ ...issueData, title: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    placeholder="Issue title"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={issueData.description}
                    onChange={(e) => setIssueData({ ...issueData, description: e.target.value })}
                    rows={4}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    placeholder="Describe the issue..."
                    required
                  />
                </div>
                <div className="flex space-x-3">
                  <button
                    onClick={handleRaiseIssue}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                  >
                    Raise Issue
                  </button>
                  <button
                    onClick={() => {
                      setIssueModalOpen(false);
                      setIssueData({ documentId: '', issueType: '', title: '', description: '' });
                    }}
                    className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

