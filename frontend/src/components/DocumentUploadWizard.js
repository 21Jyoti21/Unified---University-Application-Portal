'use client';

import { useState, useCallback, useRef } from 'react';
import { Upload, FileText, CheckCircle, X, AlertCircle, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

export default function DocumentUploadWizard({ 
  applicationId, 
  programId, 
  requiredDocuments = [], 
  uploadedDocuments = [],
  onUploadComplete 
}) {
  const [uploadedFiles, setUploadedFiles] = useState(() => {
    // Map uploaded documents by document_type
    const map = {};
    uploadedDocuments.forEach(doc => {
      map[doc.document_type] = doc;
    });
    return map;
  });
  const [uploading, setUploading] = useState({});
  const [dragActive, setDragActive] = useState(false);
  const [showDocumentTypeModal, setShowDocumentTypeModal] = useState(false);
  const [pendingFile, setPendingFile] = useState(null);
  const fileInputRef = useRef(null);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  }, []);

  const handleFileSelect = async (file, documentType = null) => {
    // If no document type specified, show selection modal
    if (!documentType) {
      if (requiredDocuments.length === 0) {
        // If no required documents configured, show modal to enter custom type
        setPendingFile(file);
        setShowDocumentTypeModal(true);
        return;
      }
      
      // Find available document types (not yet uploaded)
      const availableDocs = requiredDocuments.filter(
        doc => !uploadedFiles[doc.document_type]
      );
      
      if (availableDocs.length === 0) {
        toast.error('All documents have been uploaded');
        return;
      }
      
      // If only one available, auto-select it
      if (availableDocs.length === 1) {
        documentType = availableDocs[0].document_type;
      } else {
        // Show modal to select document type
        setPendingFile(file);
        setShowDocumentTypeModal(true);
        return;
      }
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Invalid file type. Please upload PDF or image files.');
      return;
    }

    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      return;
    }

    await uploadFile(file, documentType);
  };

  const uploadFile = async (file, documentType) => {
    setUploading(prev => ({ ...prev, [documentType]: true }));

    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentType', documentType);
    formData.append('programId', programId);

    try {
      const response = await api.post(
        `/applications/${applicationId}/documents`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
        }
      );

      setUploadedFiles(prev => ({
        ...prev,
        [documentType]: {
          id: response.data.document.id,
          file_name: file.name,
          document_type: documentType,
          status: 'UPLOADED',
        },
      }));

      toast.success(`${documentType} uploaded successfully!`);
      if (onUploadComplete) {
        onUploadComplete();
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(prev => ({ ...prev, [documentType]: false }));
    }
  };

  const removeFile = (documentType) => {
    setUploadedFiles(prev => {
      const newFiles = { ...prev };
      delete newFiles[documentType];
      return newFiles;
    });
  };

  const getDocumentStatus = (doc) => {
    if (uploadedFiles[doc.document_type]) {
      const uploaded = uploadedFiles[doc.document_type];
      if (uploaded.status === 'VERIFIED') {
        return 'verified';
      } else if (uploaded.status === 'EXTRACTED' || uploaded.status === 'STUDENT_CONFIRMED') {
        return 'extracted';
      } else if (uploaded.status === 'ISSUE_RAISED') {
        return 'issue';
      }
      return 'uploaded';
    }
    return 'pending';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'verified':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'extracted':
        return <CheckCircle className="w-5 h-5 text-blue-600" />;
      case 'uploaded':
        return <CheckCircle className="w-5 h-5 text-gray-400" />;
      case 'issue':
        return <AlertCircle className="w-5 h-5 text-red-600" />;
      default:
        return null;
    }
  };

  const handleDocumentTypeSelect = (documentType) => {
    if (pendingFile) {
      setShowDocumentTypeModal(false);
      handleFileSelect(pendingFile, documentType);
      setPendingFile(null);
    }
  };

  const availableDocumentTypes = requiredDocuments.filter(
    doc => !uploadedFiles[doc.document_type]
  );

  const allRequiredUploaded = requiredDocuments
    .filter(doc => doc.is_required)
    .every(doc => uploadedFiles[doc.document_type]);

  return (
    <div className="space-y-6">
      {/* Required Documents List */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Required Documents
        </h3>
        <div className="space-y-3">
          {requiredDocuments.map((doc, index) => {
            const status = getDocumentStatus(doc);
            const isUploading = uploading[doc.document_type];
            const uploaded = uploadedFiles[doc.document_type];

            return (
              <div
                key={doc.id}
                className={`border-2 rounded-lg p-4 transition-all ${
                  status === 'verified'
                    ? 'border-green-200 bg-green-50'
                    : status === 'extracted'
                    ? 'border-blue-200 bg-blue-50'
                    : status === 'uploaded'
                    ? 'border-gray-200 bg-gray-50'
                    : status === 'issue'
                    ? 'border-red-200 bg-red-50'
                    : 'border-dashed border-gray-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 flex-1">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                      <span className="text-sm font-semibold text-primary-700">
                        {index + 1}
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h4 className="font-medium text-gray-900">
                          {doc.document_name}
                        </h4>
                        {!doc.is_required && (
                          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                            Optional
                          </span>
                        )}
                        {doc.is_required && (
                          <span className="text-xs text-red-600">*</span>
                        )}
                      </div>
                      {doc.description && (
                        <p className="text-sm text-gray-500 mt-1">
                          {doc.description}
                        </p>
                      )}
                      {uploaded && (
                        <p className="text-sm text-gray-600 mt-1">
                          {uploaded.file_name}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(status)}
                      {isUploading && (
                        <Loader2 className="w-5 h-5 text-primary-600 animate-spin" />
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    {uploaded && status !== 'verified' && (
                      <button
                        onClick={() => removeFile(doc.document_type)}
                        className="text-red-600 hover:text-red-700 p-1"
                        title="Remove"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                    {!uploaded && !isUploading && (
                      <label className="cursor-pointer">
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => {
                            if (e.target.files[0]) {
                              handleFileSelect(e.target.files[0], doc.document_type);
                            }
                          }}
                        />
                        <span className="text-sm text-primary-600 hover:text-primary-700 font-medium">
                          Upload
                        </span>
                      </label>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Drag & Drop Area */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
          dragActive
            ? 'border-primary-500 bg-primary-50'
            : 'border-gray-300 bg-gray-50 hover:border-primary-400 hover:bg-primary-50/50'
        }`}
      >
        <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <p className="text-lg font-medium text-gray-700 mb-2">
          Drag & drop files here
        </p>
        <p className="text-sm text-gray-500 mb-4">
          or click to browse (PDF, JPG, PNG - Max 10MB)
        </p>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          Browse Files
        </button>
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) => {
            if (e.target.files[0]) {
              handleFileSelect(e.target.files[0]);
            }
          }}
        />
      </div>

      {/* Summary */}
      {allRequiredUploaded && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <p className="text-sm font-medium text-green-800">
              All required documents have been uploaded!
            </p>
          </div>
        </div>
      )}

      {/* Document Type Selection Modal */}
      {showDocumentTypeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Select Document Type
            </h3>
            {availableDocumentTypes.length > 0 ? (
              <>
                <p className="text-sm text-gray-600 mb-4">
                  Please select the type of document you're uploading:
                </p>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {availableDocumentTypes.map((doc) => (
                    <button
                      key={doc.id}
                      onClick={() => handleDocumentTypeSelect(doc.document_type)}
                      className="w-full text-left p-3 border border-gray-200 rounded-lg hover:bg-primary-50 hover:border-primary-300 transition-colors"
                    >
                      <div className="font-medium text-gray-900">{doc.document_name}</div>
                      {doc.description && (
                        <div className="text-sm text-gray-500 mt-1">{doc.description}</div>
                      )}
                      {doc.is_required && (
                        <span className="text-xs text-red-600 mt-1 inline-block">Required</span>
                      )}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-gray-600 mb-4">
                  No document types are configured for this program. Please enter a custom document type:
                </p>
                <input
                  type="text"
                  placeholder="e.g., Aadhar Card, 10th Marksheet, etc."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent mb-4"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.target.value.trim()) {
                      handleDocumentTypeSelect(e.target.value.trim().toUpperCase().replace(/\s+/g, '_'));
                    }
                  }}
                  autoFocus
                />
                <div className="flex justify-end space-x-2">
                  <button
                    onClick={() => {
                      const input = document.querySelector('input[type="text"]');
                      if (input && input.value.trim()) {
                        handleDocumentTypeSelect(input.value.trim().toUpperCase().replace(/\s+/g, '_'));
                      } else {
                        toast.error('Please enter a document type');
                      }
                    }}
                    className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                  >
                    Upload
                  </button>
                  <button
                    onClick={() => {
                      setShowDocumentTypeModal(false);
                      setPendingFile(null);
                    }}
                    className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
            {availableDocumentTypes.length > 0 && (
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => {
                    setShowDocumentTypeModal(false);
                    setPendingFile(null);
                  }}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

