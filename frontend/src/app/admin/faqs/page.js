'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import useAuthStore from '@/store/authStore';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { HelpCircle, Plus, Edit2, Trash2, ChevronDown, ChevronUp } from 'lucide-react';

export default function FAQsPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openIndex, setOpenIndex] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newFaq, setNewFaq] = useState({ question: '', answer: '' });

  useEffect(() => {
    if (!isAuthenticated || (user?.role !== 'admin' && user?.role !== 'super_admin')) {
      router.push('/login');
      return;
    }

    // For now, use static FAQs. In production, fetch from API
    setFaqs([
      {
        id: 1,
        question: 'How do students apply to universities?',
        answer: 'Students can browse universities, select programs, fill in their information, upload required documents, and submit their applications through the portal.',
      },
      {
        id: 2,
        question: 'What documents are required?',
        answer: 'Required documents vary by program. Common documents include mark sheets, certificates, identity proof, and photos. Each program lists its specific requirements.',
      },
      {
        id: 3,
        question: 'How long does application review take?',
        answer: 'Application review typically takes 5-7 business days. Students receive notifications about status updates.',
      },
      {
        id: 4,
        question: 'What payment methods are accepted?',
        answer: 'We accept credit/debit cards, UPI, net banking, and digital wallets. All payments are processed securely.',
      },
    ]);
    setLoading(false);
  }, [isAuthenticated, user]);

  const handleAddFaq = async (e) => {
    e.preventDefault();
    // In production, call API to add FAQ
    const newId = Math.max(...faqs.map(f => f.id), 0) + 1;
    setFaqs([...faqs, { id: newId, ...newFaq }]);
    setNewFaq({ question: '', answer: '' });
    setShowAddForm(false);
    toast.success('FAQ added successfully');
  };

  const handleDeleteFaq = (id) => {
    if (!confirm('Are you sure you want to delete this FAQ?')) return;
    setFaqs(faqs.filter(f => f.id !== id));
    toast.success('FAQ deleted successfully');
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
            <h1 className="text-3xl font-bold text-gray-900">FAQs</h1>
            <p className="text-gray-600 mt-2">Manage frequently asked questions</p>
          </div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add FAQ</span>
          </button>
        </div>

        {/* Add FAQ Form */}
        {showAddForm && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Add New FAQ</h2>
            <form onSubmit={handleAddFaq} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Question</label>
                <input
                  type="text"
                  value={newFaq.question}
                  onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="Enter the question"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Answer</label>
                <textarea
                  value={newFaq.answer}
                  onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })}
                  required
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="Enter the answer"
                />
              </div>
              <div className="flex space-x-3">
                <button
                  type="submit"
                  className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
                >
                  Add FAQ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setNewFaq({ question: '', answer: '' });
                  }}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* FAQs List */}
        <div className="bg-white rounded-lg shadow">
          <div className="divide-y">
            {faqs.map((faq, index) => (
              <div key={faq.id} className="p-6">
                <div className="flex items-start justify-between">
                  <button
                    onClick={() => setOpenIndex(openIndex === index ? null : index)}
                    className="flex items-center space-x-3 text-left flex-1"
                  >
                    <HelpCircle className="w-5 h-5 text-orange-600 mt-0.5 flex-shrink-0" />
                    <h3 className="font-semibold text-gray-900">{faq.question}</h3>
                    {openIndex === index ? (
                      <ChevronUp className="w-5 h-5 text-gray-400 ml-auto flex-shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-400 ml-auto flex-shrink-0" />
                    )}
                  </button>
                  <button
                    onClick={() => handleDeleteFaq(faq.id)}
                    className="ml-4 p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
                {openIndex === index && (
                  <div className="mt-4 ml-8 text-gray-600">
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}

