'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import useAuthStore from '@/store/authStore';
import { HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';

export default function FAQsPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [openIndex, setOpenIndex] = useState(null);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'student') {
      router.push('/login');
      return;
    }
  }, [isAuthenticated, user]);

  const faqs = [
    {
      question: 'How do I apply to a university?',
      answer: 'Browse universities from the Universities page, select a program you\'re interested in, and click "Apply Now". Fill in your personal information, academic history, and upload required documents.',
    },
    {
      question: 'What documents do I need to upload?',
      answer: 'Required documents vary by program. Common documents include: 10th and 12th mark sheets, graduation certificates, identity proof, and passport-sized photos. Check the specific requirements for each program.',
    },
    {
      question: 'How long does the application review take?',
      answer: 'Application review typically takes 5-7 business days. You\'ll receive notifications about your application status via email and in your dashboard.',
    },
    {
      question: 'What payment methods are accepted?',
      answer: 'We accept various payment methods including credit/debit cards, UPI, net banking, and digital wallets. All payments are processed securely.',
    },
    {
      question: 'Can I edit my application after submission?',
      answer: 'You can edit your application only if it\'s in DRAFT status. Once submitted, you\'ll need to contact support to make changes.',
    },
    {
      question: 'What should I do if my application is flagged?',
      answer: 'If your application is flagged, review the issues mentioned and upload corrected documents. You may need to pay an issue resolution fee to proceed.',
    },
    {
      question: 'How do I track my application status?',
      answer: 'You can track your application status in the "My Applications" section of your dashboard. You\'ll see real-time updates as your application moves through the review process.',
    },
    {
      question: 'What happens after my application is verified?',
      answer: 'After verification, you\'ll need to complete the payment (if applicable). Once payment is received, your application will be forwarded to the university for final processing.',
    },
  ];

  return (
    <Layout role="student">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Frequently Asked Questions</h1>
          <p className="text-gray-600 mt-2">Find answers to common questions about the application process</p>
        </div>

        <div className="bg-white rounded-lg shadow">
          <div className="divide-y">
            {faqs.map((faq, index) => (
              <div key={index} className="p-6">
                <button
                  onClick={() => setOpenIndex(openIndex === index ? null : index)}
                  className="w-full flex items-center justify-between text-left"
                >
                  <div className="flex items-start space-x-3 flex-1">
                    <HelpCircle className="w-5 h-5 text-primary-600 mt-0.5 flex-shrink-0" />
                    <h3 className="font-semibold text-gray-900">{faq.question}</h3>
                  </div>
                  {openIndex === index ? (
                    <ChevronUp className="w-5 h-5 text-gray-400 ml-4 flex-shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400 ml-4 flex-shrink-0" />
                  )}
                </button>
                {openIndex === index && (
                  <div className="mt-4 ml-8 text-gray-600">
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-gray-900 mb-2">Still have questions?</h3>
          <p className="text-sm text-gray-600 mb-4">
            If you can't find the answer you're looking for, please contact our support team.
          </p>
          <a
            href="/student/support"
            className="inline-block px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
          >
            Contact Support
          </a>
        </div>
      </div>
    </Layout>
  );
}

