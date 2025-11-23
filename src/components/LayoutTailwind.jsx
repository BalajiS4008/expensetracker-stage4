import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  LayoutDashboard,
  TrendingUp,
  TrendingDown,
  Briefcase,
  Settings,
  LogOut,
  Menu,
  X,
  Building2,
  User,
  Users,
  Building,
  FileText,
  FileCheck,
  ChevronDown,
  ChevronRight,
  Wrench,
  ShieldCheck,
  Cloud,
  CloudOff,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Palette
} from 'lucide-react';
import { getLastSyncTime } from '../services/syncService';

const Layout = ({ children, currentPage, onNavigate, isOnline, isSyncing, onSync }) => {
  const { user, logout, isAdmin } = useAuth();
  const { currentTheme, toggleTheme, isTailwind, isBootstrap } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);

  // Update last sync time
  useEffect(() => {
    const updateSyncTime = () => {
      const syncTime = getLastSyncTime();
      setLastSyncTime(syncTime);
    };

    updateSyncTime();
    const interval = setInterval(updateSyncTime, 10000); // Update every 10 seconds

    return () => clearInterval(interval);
  }, [isSyncing]);

  const formatSyncTime = (isoString) => {
    if (!isoString) return 'Never';

    const syncDate = new Date(isoString);
    const now = new Date();
    const diffMs = now - syncDate;
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const [toolsExpanded, setToolsExpanded] = useState(false);
  const [adminExpanded, setAdminExpanded] = useState(false);

  const navigation = [
    { id: 'projects', name: 'Projects', icon: Building2 },
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'payments-in', name: 'Payments In', icon: TrendingUp },
    { id: 'payments-out', name: 'Payments Out', icon: TrendingDown },
    { id: 'parties', name: 'Parties', icon: Users },
    {
      id: 'tools',
      name: 'Tools',
      icon: Wrench,
      isExpandable: true,
      isExpanded: toolsExpanded,
      onExpand: () => setToolsExpanded(!toolsExpanded),
      children: [
        { id: 'invoices', name: 'Invoices', icon: FileText },
        { id: 'quotations', name: 'Quotations', icon: FileCheck },
        { id: 'departments', name: 'Departments', icon: Building }
      ]
    },
    { id: 'settings', name: 'Settings', icon: Settings },
    ...(isAdmin() ? [{
      id: 'administration',
      name: 'Administration',
      icon: ShieldCheck,
      isExpandable: true,
      isExpanded: adminExpanded,
      onExpand: () => setAdminExpanded(!adminExpanded),
      children: [
        { id: 'user-management', name: 'Users', icon: Users },
        { id: 'company-profile', name: 'Company Profile', icon: Building }
      ]
    }] : [])
  ];

  const handleNavigate = (pageId) => {
    onNavigate(pageId);
    setSidebarOpen(false);
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      logout();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 bg-white border-b border-gray-200 z-40">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <div className="bg-primary-600 p-2 rounded-lg">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-gray-900">ByCodez</h1>
              <p className="text-xs text-gray-600">Construction Tracker</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Sync Status Indicator */}
            <button
              onClick={onSync}
              disabled={isSyncing || !isOnline}
              className={`p-2 rounded-lg transition-colors ${
                isSyncing
                  ? 'bg-blue-50 cursor-wait'
                  : isOnline
                    ? 'hover:bg-gray-100'
                    : 'bg-gray-50 cursor-not-allowed'
              }`}
              title={
                isSyncing
                  ? 'Syncing...'
                  : isOnline
                    ? `Last sync: ${formatSyncTime(lastSyncTime)}`
                    : 'Offline'
              }
            >
              {isSyncing ? (
                <RefreshCw className="w-5 h-5 text-blue-600 animate-spin" />
              ) : isOnline ? (
                <Cloud className="w-5 h-5 text-green-600" />
              ) : (
                <CloudOff className="w-5 h-5 text-gray-400" />
              )}
            </button>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              {sidebarOpen ? (
                <X className="w-6 h-6 text-gray-600" />
              ) : (
                <Menu className="w-6 h-6 text-gray-600" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full bg-white border-r border-gray-200 z-50 transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 w-64`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-6 border-b border-gray-200 hidden lg:block">
            <div className="flex items-center gap-3">
              <div className="bg-primary-600 p-2 rounded-lg">
                <Building2 className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">ByCodez</h1>
                <p className="text-xs text-gray-600">Construction Tracker</p>
              </div>
            </div>
          </div>

          {/* User Info */}
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="bg-primary-100 p-2 rounded-full">
                <User className="w-5 h-5 text-primary-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 truncate">{user?.name}</p>
                <p className="text-xs text-gray-600 capitalize">{user?.role}</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 overflow-y-auto">
            <ul className="space-y-2">
              {navigation.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.id;
                
                if (item.isExpandable) {
                  if (item.requiresAdmin && !isAdmin()) return null;
                  
                  return (
                    <li key={item.id}>
                      <div className="space-y-2">
                        <button
                          onClick={item.onExpand}
                          className="w-full flex items-center justify-between px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-all"
                        >
                          <div className="flex items-center gap-3">
                            <Icon className="w-5 h-5" />
                            <span className="font-medium">{item.name}</span>
                          </div>
                          {item.isExpanded ? (
                            <ChevronDown className="w-5 h-5" />
                          ) : (
                            <ChevronRight className="w-5 h-5" />
                          )}
                        </button>
                        
                        {item.isExpanded && (
                          <ul className="ml-4 space-y-2">
                            {item.children.map((child) => {
                              const ChildIcon = child.icon;
                              const isChildActive = currentPage === child.id;
                              
                              return (
                                <li key={child.id}>
                                  <button
                                    onClick={() => handleNavigate(child.id)}
                                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                                      isChildActive
                                        ? 'bg-primary-600 text-white shadow-md'
                                        : 'text-gray-700 hover:bg-gray-100'
                                    }`}
                                  >
                                    <ChildIcon className="w-5 h-5" />
                                    <span className="font-medium">{child.name}</span>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    </li>
                  );
                }

                return (
                  <li key={item.id}>
                    <button
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                        isActive
                          ? 'bg-primary-600 text-white shadow-md'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="font-medium">{item.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Sync Status */}
          <div className="p-4 border-t border-gray-200">
            <div className="bg-gray-50 rounded-lg p-3 mb-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {isOnline ? (
                    <Cloud className="w-4 h-4 text-green-600" />
                  ) : (
                    <CloudOff className="w-4 h-4 text-gray-400" />
                  )}
                  <span className="text-xs font-medium text-gray-700">
                    {isOnline ? 'Online' : 'Offline'}
                  </span>
                </div>
                {isSyncing ? (
                  <CheckCircle className="w-4 h-4 text-blue-600 animate-pulse" />
                ) : lastSyncTime ? (
                  <CheckCircle className="w-4 h-4 text-green-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-yellow-600" />
                )}
              </div>
              <div className="text-xs text-gray-600 mb-2">
                {isSyncing ? (
                  <span className="text-blue-600 font-medium">Syncing...</span>
                ) : (
                  <span>Last sync: {formatSyncTime(lastSyncTime)}</span>
                )}
              </div>
              <button
                onClick={onSync}
                disabled={isSyncing || !isOnline}
                className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                  isSyncing || !isOnline
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    : 'bg-primary-600 text-white hover:bg-primary-700'
                }`}
              >
                <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                {isSyncing ? 'Syncing...' : 'Sync Now'}
              </button>
            </div>

            {/* Theme Switcher */}
            <div className="mt-3 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-3 border border-purple-200">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Palette className="w-4 h-4 text-purple-600" />
                  <span className="text-xs font-medium text-gray-700">Theme</span>
                </div>
                <span className="text-xs px-2 py-0.5 bg-white rounded-full text-purple-600 font-medium">
                  {isTailwind ? 'Tailwind' : 'Bootstrap'}
                </span>
              </div>
              <button
                onClick={toggleTheme}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-medium transition-colors bg-purple-600 text-white hover:bg-purple-700"
              >
                <Palette className="w-3 h-3" />
                Switch to {isTailwind ? 'Bootstrap' : 'Tailwind'}
              </button>
              <p className="text-xs text-gray-500 mt-2 text-center">
                Test the new theme!
              </p>
            </div>
          </div>

          {/* Logout Button */}
          <div className="px-4 pb-4">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-medium">Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="lg:ml-64 pt-20 lg:pt-0 min-h-screen">
        <div className="p-4 sm:p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;

