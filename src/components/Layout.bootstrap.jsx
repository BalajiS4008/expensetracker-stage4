import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Nav, Navbar, Button, Badge } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  LayoutDashboard,
  TrendingUp,
  TrendingDown,
  Building2,
  Settings,
  LogOut,
  Menu,
  X,
  User,
  Users,
  Building,
  FileText,
  FileCheck,
  ChevronDown,
  ChevronRight,
  Wrench,
  Cloud,
  CloudOff,
  RefreshCw,
  Palette,
  DollarSign
} from 'lucide-react';
import { getLastSyncTime } from '../services/syncService';

const LayoutBootstrap = ({ children, currentPage, onNavigate, isOnline, isSyncing, onSync }) => {
  const { user, logout, isAdmin } = useAuth();
  const { toggleTheme, isTailwind } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [toolsExpanded, setToolsExpanded] = useState(false);
  const [adminExpanded, setAdminExpanded] = useState(false);

  useEffect(() => {
    const updateSyncTime = () => {
      const syncTime = getLastSyncTime();
      setLastSyncTime(syncTime);
    };
    updateSyncTime();
    const interval = setInterval(updateSyncTime, 10000);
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

  const navigation = [
    { id: 'projects', name: 'Projects', icon: Building2 },
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'payments-in', name: 'Payments In', icon: TrendingUp },
    { id: 'payments-out', name: 'Payments Out', icon: TrendingDown },
    { id: 'parties', name: 'Parties', icon: Users },
    { id: 'pricing', name: 'Pricing', icon: DollarSign },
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
    ...(isAdmin() ? [{
      id: 'admin',
      name: 'Admin',
      icon: Users,
      isExpandable: true,
      isExpanded: adminExpanded,
      onExpand: () => setAdminExpanded(!adminExpanded),
      children: [
        { id: 'user-management', name: 'User Management', icon: Users },
        { id: 'company-profile', name: 'Company Profile', icon: Building },
        { id: 'settings', name: 'Settings', icon: Settings }
      ]
    }] : [])
  ];

  const handleNavigate = (pageId) => {
    console.log('🔍 [Bootstrap Layout] Navigation clicked:', pageId);
    console.log('🔍 [Bootstrap Layout] onNavigate function:', typeof onNavigate);
    onNavigate(pageId);
    setSidebarOpen(false);
    console.log('✅ [Bootstrap Layout] Navigation completed');
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      logout();
    }
  };

  return (
    <div className="d-flex" style={{ minHeight: '100vh' }}>
      {/* Sidebar */}
      <div className={`sidebar d-lg-block ${sidebarOpen ? 'show' : ''}`}>
        {/* Logo */}
        <div className="p-4 border-bottom border-secondary">
          <div className="d-flex align-items-center gap-3">
            <div className="bg-primary p-2 rounded" style={{ background: '#5B4DFF' }}>
              <Building2 className="text-white" size={32} />
            </div>
            <div>
              <h5 className="mb-0 text-white fw-bold">ByCodez</h5>
              <small className="text-white-50">Construction Tracker</small>
            </div>
          </div>
        </div>

        {/* User Info */}
        <div className="p-3 border-bottom border-secondary">
          <div className="d-flex align-items-center gap-2">
            <div className="bg-primary bg-opacity-25 p-2 rounded-circle">
              <User className="text-white" size={20} />
            </div>
            <div className="flex-grow-1">
              <div className="text-white fw-semibold small">{user?.username}</div>
              <Badge bg={isAdmin() ? 'warning' : 'info'} className="small">
                {user?.role || 'user'}
              </Badge>
            </div>
          </div>
        </div>

        {/* Navigation - Scrollable Area */}
        <Nav className="flex-column p-3">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;

            if (item.isExpandable) {
              return (
                <div key={item.id}>
                  <Nav.Link
                    onClick={item.onExpand}
                    className="d-flex align-items-center justify-content-between text-white-50 py-2 px-3 rounded mb-1"
                    style={{
                      cursor: 'pointer',
                      background: item.isExpanded ? 'rgba(255, 255, 255, 0.1)' : 'transparent'
                    }}
                  >
                    <div className="d-flex align-items-center gap-2">
                      <Icon size={18} />
                      <span className="small fw-medium">{item.name}</span>
                    </div>
                    {item.isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </Nav.Link>
                  {item.isExpanded && item.children && (
                    <div className="ms-3">
                      {item.children.map((child) => {
                        const ChildIcon = child.icon;
                        const isChildActive = currentPage === child.id;
                        return (
                          <Nav.Link
                            key={child.id}
                            onClick={() => handleNavigate(child.id)}
                            className="d-flex align-items-center gap-2 text-white-50 py-2 px-3 rounded mb-1 small"
                            style={{
                              cursor: 'pointer',
                              background: isChildActive ? 'rgba(91, 77, 255, 0.3)' : 'transparent',
                              color: isChildActive ? '#fff' : 'rgba(255, 255, 255, 0.7)'
                            }}
                          >
                            <ChildIcon size={16} />
                            <span>{child.name}</span>
                          </Nav.Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Nav.Link
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className="d-flex align-items-center gap-2 text-white-50 py-2 px-3 rounded mb-1"
                style={{
                  cursor: 'pointer',
                  background: isActive ? 'rgba(91, 77, 255, 0.3)' : 'transparent',
                  color: isActive ? '#fff' : 'rgba(255, 255, 255, 0.7)'
                }}
              >
                <Icon size={18} />
                <span className="small fw-medium">{item.name}</span>
              </Nav.Link>
            );
          })}
        </Nav>

        {/* Sync Status */}
        <div className="p-3 border-top border-secondary">
          <div className="bg-dark bg-opacity-25 rounded p-3 mb-2">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <div className="d-flex align-items-center gap-2">
                {isOnline ? <Cloud size={16} className="text-success" /> : <CloudOff size={16} className="text-secondary" />}
                <small className="text-white fw-medium">{isOnline ? 'Online' : 'Offline'}</small>
              </div>
              {isSyncing && <RefreshCw size={16} className="text-primary spin" />}
            </div>
            <small className="text-white-50 d-block mb-2">
              {isSyncing ? <span className="text-info">Syncing...</span> : `Last sync: ${formatSyncTime(lastSyncTime)}`}
            </small>
            <Button
              onClick={onSync}
              disabled={isSyncing || !isOnline}
              size="sm"
              className="w-100 d-flex align-items-center justify-content-center gap-2"
              style={{ background: '#5B4DFF', border: 'none' }}
            >
              <RefreshCw size={14} className={isSyncing ? 'spin' : ''} />
              {isSyncing ? 'Syncing...' : 'Sync Now'}
            </Button>
          </div>

          {/* Theme Switcher */}
          <div className="bg-gradient-primary rounded p-3 mb-2" style={{ background: 'linear-gradient(135deg, #7B6FFF 0%, #5B4DFF 100%)' }}>
            <div className="d-flex align-items-center justify-content-between mb-2">
              <div className="d-flex align-items-center gap-2">
                <Palette size={16} className="text-white" />
                <small className="text-white fw-medium">Theme</small>
              </div>
              <Badge bg="light" text="dark" className="small">
                {isTailwind ? 'Tailwind' : 'Bootstrap'}
              </Badge>
            </div>
            <Button
              onClick={toggleTheme}
              size="sm"
              variant="light"
              className="w-100 d-flex align-items-center justify-content-center gap-2"
            >
              <Palette size={14} />
              <span className="small">Switch to {isTailwind ? 'Bootstrap' : 'Tailwind'}</span>
            </Button>
          </div>
        </div>

        {/* Logout */}
        <div className="p-3">
          <Button
            onClick={handleLogout}
            variant="danger"
            className="w-100 d-flex align-items-center justify-content-center gap-2"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </Button>
        </div>
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            zIndex: 1040
          }}
        />
      )}

      {/* Mobile Header */}
      <div className="d-lg-none fixed-top bg-white border-bottom p-3">
        <div className="d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <div className="bg-primary p-2 rounded" style={{ background: '#5B4DFF' }}>
              <Building2 size={24} className="text-white" />
            </div>
            <div>
              <h6 className="mb-0 fw-bold">ByCodez</h6>
              <small className="text-muted">Construction Tracker</small>
            </div>
          </div>
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-grow-1" style={{ marginLeft: '260px', padding: '2rem', background: '#F9FAFB', minHeight: '100vh' }}>
        <div className="d-lg-none" style={{ height: '70px' }}></div>
        {children}
      </div>

      {/* Responsive Styles */}
      <style jsx>{`
        @media (max-width: 992px) {
          .sidebar {
            transform: translateX(-100%) !important;
          }
          .sidebar.show {
            transform: translateX(0) !important;
          }
          .flex-grow-1 {
            margin-left: 0 !important;
          }
        }
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default LayoutBootstrap;

