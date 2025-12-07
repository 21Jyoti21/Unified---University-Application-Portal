'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import useAuthStore from '@/store/authStore';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { FileText, Plus, Trash2, Edit2 } from 'lucide-react';

export default function DocumentConfigPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [programs, setPrograms] = useState([]);
  const [selectedProgram, setSelectedProgram] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDocument, setNewDocument] = useState({
    document_type: '',
    document_name: '',
    is_required: true,
    description: '',
    order_index: 0,
  });

  useEffect(() => {
    if (!isAuthenticated || (user?.role !== 'admin' && user?.role !== 'super_admin')) {
      router.push('/login');
      return;
    }

    fetchPrograms();
  }, [isAuthenticated, user]);

  const fetchPrograms = async () => {
    try {
      const response = await api.get('/universities');
      const universities = response.data;
      const allPrograms = [];
      
      for (const uni of universities) {
        try {
          const progResponse = await api.get(`/universities/${uni.id}/programs`);
          const progs = progResponse.data.map(p => ({
            ...p,
            university_name: uni.name,
          }));
          allPrograms.push(...progs);
        } catch (error) {
          console.error(`Error fetching programs for ${uni.name}:`, error);
        }
      }
      
      setPrograms(allPrograms);
    } catch (error) {
      console.error('Error fetching programs:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDocuments = async (programId) => {
    try {
      const response = await api.get(`/programs/${programId}`);
      setDocuments(response.data.requiredDocuments || []);
    } catch (error) {
      console.error('Error fetching documents:', error);
      toast.error('Error fetching documents');
    }
  };

  const handleProgramSelect = (programId) => {
    const program = programs.find(p => p.id === programId);
    setSelectedProgram(program);
    fetchDocuments(programId);
  };

  const handleAddDocument = async (e) => {
    e.preventDefault();
    if (!selectedProgram) return;

    try {
      await api.post(`/programs/${selectedProgram.id}/documents`, newDocument);
      toast.success('Document requirement added successfully');
      setShowAddForm(false);
      setNewDocument({
        document_type: '',
        document_name: '',
        is_required: true,
        description: '',
        order_index: 0,
      });
      fetchDocuments(selectedProgram.id);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to add document requirement');
    }
  };

  const handleDeleteDocument = async (docId) => {
    if (!confirm('Are you sure you want to delete this document requirement?')) return;

    try {
      await api.delete(`/programs/${selectedProgram.id}/documents/${docId}`);
      toast.success('Document requirement deleted');
      fetchDocuments(selectedProgram.id);
    } catch (error) {
      toast.error('Failed to delete document requirement');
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
          <h1 className="text-3xl font-bold text-gray-900">Document Configuration</h1>
          <p className="text-gray-600 mt-2">Configure required documents for each program</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Programs List */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b">
                <h2 className="font-semibold text-gray-900">Programs</h2>
              </div>
              <div className="divide-y max-h-[600px] overflow-y-auto">
                {programs.map((program) => (
                  <button
                    key={program.id}
                    onClick={() => handleProgramSelect(program.id)}
                    className={`w-full p-4 text-left hover:bg-gray-50 transition-colors ${
                      selectedProgram?.id === program.id ? 'bg-orange-50' : ''
                    }`}
                  >
                    <h3 className="font-medium text-gray-900">{program.name}</h3>
                    <p className="text-sm text-gray-500">{program.university_name}</p>
                    <p className="text-xs text-gray-400 mt-1">{program.degree_type}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Documents Configuration */}
          <div className="lg:col-span-2">
            {selectedProgram ? (
              <div className="space-y-4">
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900">
                        Required Documents - {selectedProgram.name}
                      </h2>
                      <p className="text-sm text-gray-600 mt-1">{selectedProgram.university_name}</p>
                    </div>
                    <button
                      onClick={() => setShowAddForm(!showAddForm)}
                      className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors flex items-center space-x-2"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Document</span>
                    </button>
                  </div>

                  {/* Add Document Form */}
                  {showAddForm && (
                    <form onSubmit={handleAddDocument} className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Document Type</label>
                          <input
                            type="text"
                            value={newDocument.document_type}
                            onChange={(e) => setNewDocument({ ...newDocument, document_type: e.target.value })}
                            required
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                            placeholder="e.g., MARKSHEET"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Document Name</label>
                          <input
                            type="text"
                            value={newDocument.document_name}
                            onChange={(e) => setNewDocument({ ...newDocument, document_name: e.target.value })}
                            required
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                            placeholder="e.g., 12th Marksheet"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                        <textarea
                          value={newDocument.description}
                          onChange={(e) => setNewDocument({ ...newDocument, description: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                          rows={2}
                        />
                      </div>
                      <div className="flex items-center space-x-4">
                        <label className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            checked={newDocument.is_required}
                            onChange={(e) => setNewDocument({ ...newDocument, is_required: e.target.checked })}
                            className="rounded"
                          />
                          <span className="text-sm text-gray-700">Required</span>
                        </label>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Order</label>
                          <input
                            type="number"
                            value={newDocument.order_index}
                            onChange={(e) => setNewDocument({ ...newDocument, order_index: parseInt(e.target.value) })}
                            className="w-20 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                          />
                        </div>
                      </div>
                      <div className="flex space-x-3">
                        <button
                          type="submit"
                          className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
                        >
                          Add Document
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowAddForm(false)}
                          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Documents List */}
                  <div className="space-y-3">
                    {documents.length === 0 ? (
                      <p className="text-gray-500 text-center py-8">No documents configured yet</p>
                    ) : (
                      documents
                        .sort((a, b) => a.order_index - b.order_index)
                        .map((doc) => (
                          <div key={doc.id} className="p-4 border border-gray-200 rounded-lg flex items-center justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2">
                                <FileText className="w-5 h-5 text-gray-400" />
                                <h3 className="font-medium text-gray-900">{doc.document_name}</h3>
                                {doc.is_required && (
                                  <span className="px-2 py-0.5 bg-red-100 text-red-800 text-xs rounded">Required</span>
                                )}
                              </div>
                              <p className="text-sm text-gray-600 mt-1">{doc.document_type}</p>
                              {doc.description && (
                                <p className="text-xs text-gray-500 mt-1">{doc.description}</p>
                              )}
                            </div>
                            <button
                              onClick={() => handleDeleteDocument(doc.id)}
                              className="ml-4 p-2 text-red-600 hover:bg-red-50 rounded-lg"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        ))
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Select a Program</h3>
                <p className="text-gray-600">Choose a program from the list to configure its required documents.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

