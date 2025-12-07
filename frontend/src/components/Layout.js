'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import useAuthStore from '@/store/authStore';
import { 
  LayoutDashboard, 
  FileText, 
  Building2,
  Users,
  CreditCard,
  RefreshCw,
  MessageCircle,
  HelpCircle,
  BarChart3,
  Settings,
  LogOut,
  User,
  Search,
  GraduationCap,
  Headphones
} from 'lucide-react';

export default function Layout({ children, role: roleProp = null }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setMounted(true);
  }, []);

  // Determine role from user object first, then fall back to prop
  const userRole = user?.role || roleProp || 'student';
  const isAdmin = userRole === 'admin' || userRole === 'super_admin';

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const studentNav = [
    { href: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/student/applications', label: 'My Applications', icon: FileText },
    { href: '/student/documents', label: 'My Documents', icon: FileText },
    { href: '/student/payments', label: 'Payments', icon: CreditCard },
    { href: '/student/support', label: 'Support', icon: Headphones },
    { href: '/student/faqs', label: 'FAQs', icon: HelpCircle },
  ];

  const adminNav = [
    { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/admin/applications', label: 'Applications', icon: FileText },
    { href: '/admin/document-config', label: 'Document Config', icon: FileText },
    { href: '/admin/universities', label: 'Universities', icon: Building2 },
    { href: '/admin/students', label: 'Students', icon: Users },
    { href: '/admin/payments', label: 'Payments', icon: CreditCard },
    { href: '/admin/refunds', label: 'Refunds', icon: RefreshCw },
    { href: '/admin/tickets', label: 'Support Tickets', icon: MessageCircle },
    { href: '/admin/faqs', label: 'FAQs', icon: HelpCircle },
    { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    { href: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  const navItems = isAdmin ? adminNav : studentNav;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 w-64 shadow-lg ${
        isAdmin ? 'bg-gray-900' : 'bg-blue-900'
      }`}>
        <div className="flex flex-col h-full">
          {/* Logo Section */}
          <div className="p-6 border-b border-gray-700">
            {isAdmin ? (
              <>
                <h1 className="text-xl font-bold text-white">UniApply</h1>
                <p className="text-sm text-gray-400">Admin Panel</p>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <GraduationCap className="w-6 h-6 text-white" />
                <h1 className="text-xl font-bold text-white">UniApply</h1>
              </div>
            )}
          </div>

          {/* Search Bar */}
          <div className="p-4 border-b border-gray-700">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder={isAdmin ? "Search applications, students..." : "Search applications, universities..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent placeholder-gray-400"
              />
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
              
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                    isActive
                      ? isAdmin
                        ? 'bg-orange-600 text-white font-medium'
                        : 'bg-blue-700 text-white font-medium'
                      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Student Help Section */}
          {!isAdmin && (
            <div className="p-4 border-t border-gray-700">
              <div className="bg-blue-800 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-white mb-2">Need Help?</h3>
                <Link 
                  href="/student/support" 
                  className="text-xs text-blue-200 hover:text-white underline"
                >
                  Contact our support team
                </Link>
              </div>
            </div>
          )}

          {/* User Section */}
          <div className="p-4 border-t border-gray-700">
            <div className="flex items-center space-x-3 mb-3 px-2 py-2">
              <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center">
                <User className="w-5 h-5 text-gray-300" />
              </div>
              <div className="flex-1 min-w-0">
                {mounted ? (
                  <>
                    <p className="text-sm font-medium text-white truncate">
                      {isAdmin 
                        ? `Dr. ${user?.first_name || ''} ${user?.last_name || ''}`.trim() || 'Admin'
                        : `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || 'Student'
                      }
                    </p>
                    <p className="text-xs text-gray-400 truncate">
                      {isAdmin ? 'Super Admin' : user?.email || ''}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-medium text-white">-</p>
                    <p className="text-xs text-gray-400">-</p>
                  </>
                )}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center space-x-3 px-4 py-2 text-gray-300 hover:bg-gray-800 hover:text-white rounded-lg transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64">
        <div className="p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
