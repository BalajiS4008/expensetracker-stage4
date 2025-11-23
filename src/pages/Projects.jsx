import React, { useState, useMemo, useCallback } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { Plus, Edit2, Trash2, Building2, CheckCircle, Clock, Pause, TrendingUp, DollarSign, X, MoveUp, MoveDown, Filter, Calendar, FileSpreadsheet, FileText, BarChart3, Grid3x3, List, Eye, EyeOff } from 'lucide-react';
import { formatCurrency, formatDate, getProjectSummary, createMilestone, calculateMilestoneAmount } from '../utils/dataManager';
import { exportToExcel, exportToCSV, exportProjectsToPDF, formatProjectsForExport, showExportSuccess, showExportError } from '../utils/exportUtils';
import ProjectDashboard from '../components/ProjectDashboard';
import { filterProjectsByTimeline, filterProjectsByStatus } from '../utils/projectAnalytics';

const Projects = () => {
  const { data, currentProject, addProject, updateProject, deleteProject, setCurrentProject } = useData();
  const { user } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    totalCommittedAmount: '',
    description: '',
    status: 'active',
    milestones: []
  });

  const [newMilestone, setNewMilestone] = useState({
    name: '',
    amountType: 'fixed',
    value: ''
  });

  // Filter states
  const [statusFilter, setStatusFilter] = useState('all');
  const [timelineFilter, setTimelineFilter] = useState('all');
  const [customDateRange, setCustomDateRange] = useState({
    startDate: '',
    endDate: ''
  });
  const [showFilterPanel, setShowFilterPanel] = useState(false);

  // Dashboard and view states
  const [showDashboard, setShowDashboard] = useState(false);
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'grid'
  const [selectedProjectFilter, setSelectedProjectFilter] = useState('all'); // 'all' or specific project ID
  const [showExportMenu, setShowExportMenu] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      alert('Please enter a project name');
      return;
    }

    if (!formData.totalCommittedAmount || parseFloat(formData.totalCommittedAmount) <= 0) {
      alert('Please enter a valid total committed amount');
      return;
    }

    if (editingProject) {
      updateProject(editingProject.id, formData);
    } else {
      addProject(formData.name, formData.totalCommittedAmount, formData.description, formData.milestones);
    }

    resetForm();
  };

  const resetForm = () => {
    setFormData({
      name: '',
      totalCommittedAmount: '',
      description: '',
      status: 'active',
      milestones: []
    });
    setNewMilestone({
      name: '',
      amountType: 'fixed',
      value: ''
    });
    setEditingProject(null);
    setShowModal(false);
  };

  const handleAddMilestone = () => {
    if (!newMilestone.name.trim()) {
      alert('Please enter milestone name');
      return;
    }
    if (!newMilestone.value || parseFloat(newMilestone.value) <= 0) {
      alert('Please enter a valid amount/percentage');
      return;
    }

    const milestone = createMilestone(
      newMilestone.name,
      newMilestone.amountType,
      newMilestone.value,
      formData.milestones.length + 1
    );

    setFormData({
      ...formData,
      milestones: [...formData.milestones, milestone]
    });

    setNewMilestone({
      name: '',
      amountType: 'fixed',
      value: ''
    });
  };

  const handleRemoveMilestone = (milestoneId) => {
    setFormData({
      ...formData,
      milestones: formData.milestones.filter(m => m.id !== milestoneId)
    });
  };

  const handleMoveMilestone = (index, direction) => {
    const newMilestones = [...formData.milestones];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= newMilestones.length) return;

    [newMilestones[index], newMilestones[targetIndex]] = [newMilestones[targetIndex], newMilestones[index]];

    // Update order numbers
    newMilestones.forEach((m, i) => {
      m.order = i + 1;
    });

    setFormData({
      ...formData,
      milestones: newMilestones
    });
  };

  const handleEdit = (project) => {
    setEditingProject(project);
    setFormData({
      name: project.name,
      totalCommittedAmount: project.totalCommittedAmount,
      description: project.description || '',
      status: project.status || 'active',
      milestones: project.milestones || []
    });
    setShowModal(true);
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this project? All associated data will be lost.')) {
      deleteProject(id);
    }
  };

  const handleSelectProject = (projectId) => {
    setCurrentProject(projectId);
  };

  // Check if user is admin
  const isAdmin = () => {
    return user?.role === 'admin';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-success-600" />;
      case 'on-hold':
        return <Pause className="w-5 h-5 text-warning-600" />;
      default:
        return <Clock className="w-5 h-5 text-primary-600" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-success-100 text-success-700 border-success-200';
      case 'on-hold':
        return 'bg-warning-100 text-warning-700 border-warning-200';
      default:
        return 'bg-primary-100 text-primary-700 border-primary-200';
    }
  };

  // Filter projects based on status, timeline, and specific project
  const filteredProjects = useMemo(() => {
    let filtered = [...data.projects];

    // Specific project filter (for dashboard)
    if (selectedProjectFilter !== 'all') {
      filtered = filtered.filter(project => project.id === selectedProjectFilter);
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(project => project.status === statusFilter);
    }

    // Timeline filter
    if (timelineFilter !== 'all') {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      filtered = filtered.filter(project => {
        const createdDate = new Date(project.createdAt);
        const projectDate = new Date(createdDate.getFullYear(), createdDate.getMonth(), createdDate.getDate());

        switch (timelineFilter) {
          case 'today':
            return projectDate.getTime() === today.getTime();

          case 'this-week':
            const weekStart = new Date(today);
            weekStart.setDate(today.getDate() - today.getDay()); // Start of week (Sunday)
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 6); // End of week (Saturday)
            return projectDate >= weekStart && projectDate <= weekEnd;

          case 'this-month':
            return createdDate.getMonth() === now.getMonth() &&
                   createdDate.getFullYear() === now.getFullYear();

          case 'last-month':
            const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            return createdDate.getMonth() === lastMonth.getMonth() &&
                   createdDate.getFullYear() === lastMonth.getFullYear();

          case 'this-quarter':
            const currentQuarter = Math.floor(now.getMonth() / 3);
            const projectQuarter = Math.floor(createdDate.getMonth() / 3);
            return projectQuarter === currentQuarter &&
                   createdDate.getFullYear() === now.getFullYear();

          case 'this-year':
            return createdDate.getFullYear() === now.getFullYear();

          case 'last-30':
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(now.getDate() - 30);
            return createdDate >= thirtyDaysAgo;

          case 'last-90':
            const ninetyDaysAgo = new Date();
            ninetyDaysAgo.setDate(now.getDate() - 90);
            return createdDate >= ninetyDaysAgo;

          case 'custom':
            if (customDateRange.startDate && customDateRange.endDate) {
              const start = new Date(customDateRange.startDate);
              const end = new Date(customDateRange.endDate);
              end.setHours(23, 59, 59, 999); // Include the entire end date
              return createdDate >= start && createdDate <= end;
            }
            return true;

          default:
            return true;
        }
      });
    }

    return filtered;
  }, [data.projects, statusFilter, timelineFilter, customDateRange, selectedProjectFilter]);

  // Export handlers
  const handleExportToExcel = useCallback(() => {
    if (filteredProjects.length === 0) {
      showExportError('No data to export');
      return;
    }

    const formattedData = formatProjectsForExport(filteredProjects);
    const success = exportToExcel(
      formattedData,
      `Projects_${new Date().toISOString().split('T')[0]}`,
      'Projects'
    );

    if (success) {
      showExportSuccess(`Exported ${filteredProjects.length} project(s) to Excel`);
    } else {
      showExportError('Failed to export to Excel');
    }
  }, [filteredProjects]);

  const handleExportToCSV = useCallback(() => {
    if (filteredProjects.length === 0) {
      showExportError('No data to export');
      return;
    }

    const formattedData = formatProjectsForExport(filteredProjects);
    const success = exportToCSV(
      formattedData,
      `Projects_${new Date().toISOString().split('T')[0]}`
    );

    if (success) {
      showExportSuccess(`Exported ${filteredProjects.length} project(s) to CSV`);
    } else {
      showExportError('Failed to export to CSV');
    }
  }, [filteredProjects]);

  const handleExportToPDF = useCallback(() => {
    if (filteredProjects.length === 0) {
      showExportError('No data to export');
      return;
    }

    const success = exportProjectsToPDF(
      filteredProjects,
      `Projects_Report_${new Date().toISOString().split('T')[0]}`
    );

    if (success) {
      showExportSuccess(`Exported ${filteredProjects.length} project(s) to PDF`);
    } else {
      showExportError('Failed to export to PDF');
    }
  }, [filteredProjects]);

  // Get filter counts
  const filterCounts = useMemo(() => {
    return {
      all: data.projects.length,
      active: data.projects.filter(p => p.status === 'active').length,
      completed: data.projects.filter(p => p.status === 'completed').length,
      onHold: data.projects.filter(p => p.status === 'on-hold').length
    };
  }, [data.projects]);

  // Clear all filters
  const handleClearAllFilters = () => {
    setStatusFilter('all');
    setTimelineFilter('all');
    setSelectedProjectFilter('all');
    setCustomDateRange({ startDate: '', endDate: '' });
  };

  // Check if any filters are active
  const hasActiveFilters = statusFilter !== 'all' || timelineFilter !== 'all' || selectedProjectFilter !== 'all';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        {/* Title Section */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Construction Sites</h1>
          <p className="text-sm sm:text-base text-gray-600 mt-1">Manage multiple construction projects independently</p>
        </div>

        {/* Action Buttons - Mobile Optimized */}
        <div className="flex flex-col sm:flex-row items-stretch gap-2 sm:gap-3">
          {/* Row 1: Dashboard + View Mode */}
          <div className="flex flex-row gap-2 flex-1">
            {/* Dashboard Toggle - Compact on Mobile */}
            <button
              onClick={() => setShowDashboard(!showDashboard)}
              className={`btn ${showDashboard ? 'btn-primary' : 'btn-secondary'} flex items-center gap-2 justify-center flex-1 sm:flex-initial whitespace-nowrap text-sm sm:text-base`}
              title={showDashboard ? 'Hide Dashboard' : 'Show Dashboard'}
            >
              {showDashboard ? <EyeOff className="w-4 h-4 sm:w-5 sm:h-5" /> : <BarChart3 className="w-4 h-4 sm:w-5 sm:h-5" />}
              <span className="hidden xs:inline">{showDashboard ? 'Hide' : 'Show'}</span>
              <span className="hidden sm:inline">Dashboard</span>
            </button>

            {/* View Mode Toggle - Only show when dashboard is hidden */}
            {!showDashboard && (
              <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('list')}
                  className={`px-2 sm:px-3 py-2 rounded-md flex items-center gap-1 sm:gap-2 transition-colors ${
                    viewMode === 'list'
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  title="List View"
                >
                  <List className="w-4 h-4" />
                  <span className="hidden sm:inline text-sm">List</span>
                </button>
                <button
                  onClick={() => setViewMode('grid')}
                  className={`px-2 sm:px-3 py-2 rounded-md flex items-center gap-1 sm:gap-2 transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  title="Grid View"
                >
                  <Grid3x3 className="w-4 h-4" />
                  <span className="hidden sm:inline text-sm">Grid</span>
                </button>
              </div>
            )}
          </div>

          {/* Row 2: Export, Filters, New Project */}
          <div className="flex flex-row gap-2 flex-1 sm:flex-initial">
            {/* Export Dropdown */}
            <div className="position-relative flex-1 sm:flex-initial">
              <button
                onClick={() => setShowExportMenu(!showExportMenu)}
                className="btn btn-secondary flex items-center gap-2 justify-center w-full text-sm sm:text-base"
                title="Export data"
              >
                <FileSpreadsheet className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="hidden xs:inline">Export</span>
              </button>
            {/* Dropdown Menu */}
            {showExportMenu && (
              <>
                {/* Backdrop to close menu */}
                <div
                  className="position-fixed top-0 start-0 w-100 h-100"
                  style={{ zIndex: 999 }}
                  onClick={() => setShowExportMenu(false)}
                />
                {/* Dropdown Content */}
                <div
                  className="position-absolute end-0 mt-2 bg-white rounded shadow-lg border"
                  style={{
                    width: '200px',
                    zIndex: 1000,
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                  }}
                >
                  <div className="py-2">
                    <button
                      onClick={() => {
                        handleExportToExcel();
                        setShowExportMenu(false);
                      }}
                      className="w-100 px-4 py-2 text-start border-0 bg-transparent d-flex align-items-center gap-2"
                      style={{ fontSize: '0.875rem', color: '#374151' }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <FileSpreadsheet style={{ width: '16px', height: '16px', color: '#10b981' }} />
                      Export to Excel
                    </button>
                    <button
                      onClick={() => {
                        handleExportToCSV();
                        setShowExportMenu(false);
                      }}
                      className="w-100 px-4 py-2 text-start border-0 bg-transparent d-flex align-items-center gap-2"
                      style={{ fontSize: '0.875rem', color: '#374151' }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <FileText style={{ width: '16px', height: '16px', color: '#3b82f6' }} />
                      Export to CSV
                    </button>
                    <button
                      onClick={() => {
                        handleExportToPDF();
                        setShowExportMenu(false);
                      }}
                      className="w-100 px-4 py-2 text-start border-0 bg-transparent d-flex align-items-center gap-2"
                      style={{ fontSize: '0.875rem', color: '#374151' }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <FileText style={{ width: '16px', height: '16px', color: '#ef4444' }} />
                      Export to PDF
                    </button>
                  </div>
                </div>
              </>
            )}
            </div>

            {/* Filters Button */}
            <button
              onClick={() => setShowFilterPanel(!showFilterPanel)}
              className={`btn ${showFilterPanel ? 'btn-primary' : 'btn-secondary'} flex items-center gap-2 justify-center flex-1 sm:flex-initial text-sm sm:text-base`}
            >
              <Filter className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden xs:inline">Filters</span>
              {(statusFilter !== 'all' || timelineFilter !== 'all') && (
                <span className="bg-danger-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {(statusFilter !== 'all' ? 1 : 0) + (timelineFilter !== 'all' ? 1 : 0)}
                </span>
              )}
            </button>

            {/* New Project Button */}
            <button
              onClick={() => setShowModal(true)}
              className="btn btn-primary flex items-center gap-2 justify-center flex-1 sm:flex-initial text-sm sm:text-base"
            >
              <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden xs:inline">New</span>
              <span className="hidden sm:inline">Project</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilterPanel && (
        <div className="card bg-gray-50 border-2 border-primary-200">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Filter className="w-5 h-5 text-primary-600" />
                Filter Projects
              </h3>
              <button
                onClick={handleClearAllFilters}
                className="text-sm text-danger-600 hover:text-danger-700 font-medium"
              >
                Clear All Filters
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Status Filter */}
              <div>
                <label className="label flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-gray-600" />
                  Project Status
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setStatusFilter('all')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      statusFilter === 'all'
                        ? 'bg-primary-600 text-white'
                        : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    All ({filterCounts.all})
                  </button>
                  <button
                    onClick={() => setStatusFilter('active')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      statusFilter === 'active'
                        ? 'bg-primary-600 text-white'
                        : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    Active ({filterCounts.active})
                  </button>
                  <button
                    onClick={() => setStatusFilter('completed')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      statusFilter === 'completed'
                        ? 'bg-success-600 text-white'
                        : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    Completed ({filterCounts.completed})
                  </button>
                  <button
                    onClick={() => setStatusFilter('on-hold')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      statusFilter === 'on-hold'
                        ? 'bg-warning-600 text-white'
                        : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    On Hold ({filterCounts.onHold})
                  </button>
                </div>
              </div>

              {/* Timeline Filter */}
              <div>
                <label className="label flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-600" />
                  Timeline
                </label>
                <select
                  value={timelineFilter}
                  onChange={(e) => setTimelineFilter(e.target.value)}
                  className="input"
                >
                  <option value="all">All Time</option>
                  <option value="this-month">This Month</option>
                  <option value="this-quarter">This Quarter</option>
                  <option value="this-year">This Year</option>
                  <option value="last-30">Last 30 Days</option>
                  <option value="last-90">Last 90 Days</option>
                  <option value="custom">Custom Date Range</option>
                </select>
              </div>
            </div>

            {/* Specific Project Filter (for Dashboard) */}
            {showDashboard && (
              <div>
                <label className="label flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-gray-600" />
                  Specific Project
                </label>
                <select
                  value={selectedProjectFilter}
                  onChange={(e) => setSelectedProjectFilter(e.target.value)}
                  className="input"
                >
                  <option value="all">All Projects</option>
                  {data.projects.map(project => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
                {selectedProjectFilter !== 'all' && (
                  <p className="text-sm text-gray-600 mt-2">
                    Showing dashboard for: <strong>{data.projects.find(p => p.id === selectedProjectFilter)?.name}</strong>
                  </p>
                )}
              </div>
            )}

            {/* Custom Date Range */}
            {timelineFilter === 'custom' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="label">Start Date</label>
                  <input
                    type="date"
                    value={customDateRange.startDate}
                    onChange={(e) => setCustomDateRange({ ...customDateRange, startDate: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">End Date</label>
                  <input
                    type="date"
                    value={customDateRange.endDate}
                    onChange={(e) => setCustomDateRange({ ...customDateRange, endDate: e.target.value })}
                    className="input"
                    min={customDateRange.startDate}
                  />
                </div>
              </div>
            )}

            {/* Active Filters Summary */}
            {hasActiveFilters && (
              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-sm text-blue-900 font-medium mb-2">Active Filters:</p>
                <div className="flex flex-wrap gap-2">
                  {statusFilter !== 'all' && (
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                      Status: {statusFilter}
                    </span>
                  )}
                  {timelineFilter !== 'all' && (
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                      Timeline: {timelineFilter.replace('-', ' ')}
                    </span>
                  )}
                  {selectedProjectFilter !== 'all' && (
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                      Project: {data.projects.find(p => p.id === selectedProjectFilter)?.name}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Current Project Banner */}
      {currentProject && (
        <div className="card bg-gradient-to-r from-primary-500 to-primary-700 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-primary-100 text-sm font-medium mb-1">Currently Active Project</p>
              <h2 className="text-2xl font-bold">{currentProject.name}</h2>
              {currentProject.description && (
                <p className="text-primary-100 mt-2">{currentProject.description}</p>
              )}
            </div>
            <Building2 className="w-16 h-16 text-white/30" />
          </div>
        </div>
      )}

      {/* Dashboard */}
      {showDashboard ? (
        <ProjectDashboard projects={filteredProjects} />
      ) : (
        <>
          {/* Results Count */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600">
              Showing <span className="font-semibold text-gray-900">{filteredProjects.length}</span> of{' '}
              <span className="font-semibold text-gray-900">{data.projects.length}</span> projects
            </p>
          </div>

          {/* Projects Grid/List */}
          {filteredProjects.length === 0 ? (
        <div className="card text-center py-12">
          <Building2 className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No projects found</h3>
          <p className="text-gray-600 mb-4">
            {statusFilter !== 'all' || timelineFilter !== 'all'
              ? 'Try adjusting your filters to see more results.'
              : 'Get started by creating your first project.'}
          </p>
          {hasActiveFilters && (
            <button
              onClick={handleClearAllFilters}
              className="btn btn-secondary"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className={viewMode === 'grid'
          ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
          : 'space-y-4'
        }>
          {filteredProjects.map((project) => {
            const summary = getProjectSummary(project);
            const isActive = currentProject?.id === project.id;
          
          return (
            <div
              key={project.id}
              className={`card hover:shadow-lg transition-all cursor-pointer ${
                isActive ? 'ring-2 ring-primary-500 bg-primary-50' : ''
              }`}
              onClick={() => handleSelectProject(project.id)}
            >
              {/* Project Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Building2 className={`w-5 h-5 ${isActive ? 'text-primary-600' : 'text-gray-400'}`} />
                    <h3 className="font-bold text-lg text-gray-900 truncate">{project.name}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(project.status)}
                    <span className={`text-xs px-2 py-1 rounded-full border ${getStatusColor(project.status)}`}>
                      {project.status}
                    </span>
                  </div>
                </div>
                <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => handleEdit(project)}
                    className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(project.id)}
                    className="p-2 text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Project Stats */}
              <div className="space-y-3">
                {/* Admin Only: Financial Information */}
                {isAdmin() ? (
                  <>
                    {/* Total Committed Amount */}
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-gray-600">Total Contract</span>
                        <DollarSign className="w-4 h-4 text-gray-400" />
                      </div>
                      <p className="text-lg font-bold text-gray-900">{formatCurrency(summary.totalCommitted)}</p>
                    </div>

                    {/* Payment Progress */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-gray-600">Payment Progress</span>
                        <span className="text-xs font-semibold text-primary-600">
                          {summary.percentageReceived.toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-gradient-to-r from-primary-500 to-primary-600 h-2 rounded-full transition-all"
                          style={{ width: `${Math.min(summary.percentageReceived, 100)}%` }}
                        ></div>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-xs text-gray-500">
                          Received: {formatCurrency(summary.totalReceived)}
                        </span>
                        <span className="text-xs text-gray-500">
                          Remaining: {formatCurrency(summary.remainingBalance)}
                        </span>
                      </div>
                    </div>

                    {/* Financial Summary */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-200">
                      <div>
                        <p className="text-xs text-gray-600">Expenses</p>
                        <p className="text-sm font-semibold text-danger-600">{formatCurrency(summary.totalExpenses)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">Net Balance</p>
                        <p className={`text-sm font-semibold ${summary.netBalance >= 0 ? 'text-success-600' : 'text-danger-600'}`}>
                          {formatCurrency(summary.netBalance)}
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  /* Regular User: Basic Info Only */
                  <div className="bg-gray-50 p-4 rounded-lg text-center">
                    <Building2 className="w-12 h-12 mx-auto text-gray-400 mb-2" />
                    <p className="text-sm text-gray-600">Project Information</p>
                    <p className="text-xs text-gray-500 mt-1">Financial details are restricted</p>
                  </div>
                )}
              </div>

              {/* Active Indicator */}
              {isActive && (
                <div className="mt-4 pt-3 border-t border-primary-200">
                  <div className="flex items-center gap-2 text-primary-700">
                    <div className="w-2 h-2 bg-primary-600 rounded-full animate-pulse"></div>
                    <span className="text-xs font-medium">Active Project</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        </div>
          )}
        </>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                {editingProject ? 'Edit Project' : 'Create New Project'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="label">Project Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input"
                    placeholder="e.g., Residential Building - Phase 1"
                    required
                  />
                </div>

                <div>
                  <label className="label">Total Committed Amount (Contract Value) *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.totalCommittedAmount}
                    onChange={(e) => setFormData({ ...formData, totalCommittedAmount: e.target.value })}
                    className="input"
                    placeholder="Enter total contract amount"
                    required
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    This is the total estimated/agreed construction cost
                  </p>
                </div>

                <div>
                  <label className="label">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="input"
                    rows="3"
                    placeholder="Enter project description"
                  />
                </div>

                {/* Project Milestones Section */}
                <div className="border-t border-gray-200 pt-4">
                  <div className="flex items-center justify-between mb-3">
                    <label className="label mb-0">Project Milestones / Stages</label>
                    <span className="text-xs text-gray-500">Optional</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-3">
                    Define payment stages for this project. You can use fixed amounts or percentages of total project value.
                  </p>

                  {/* Add Milestone Form */}
                  <div className="bg-gray-50 p-3 rounded-lg mb-3 space-y-2">
                    <input
                      type="text"
                      value={newMilestone.name}
                      onChange={(e) => setNewMilestone({ ...newMilestone, name: e.target.value })}
                      className="input text-sm"
                      placeholder="e.g., G Floor Soil Filling"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={newMilestone.amountType}
                        onChange={(e) => setNewMilestone({ ...newMilestone, amountType: e.target.value })}
                        className="input text-sm"
                      >
                        <option value="fixed">Fixed Amount</option>
                        <option value="percentage">Percentage (%)</option>
                      </select>
                      <input
                        type="number"
                        step="0.01"
                        value={newMilestone.value}
                        onChange={(e) => setNewMilestone({ ...newMilestone, value: e.target.value })}
                        className="input text-sm"
                        placeholder={newMilestone.amountType === 'percentage' ? 'e.g., 5' : 'e.g., 20000'}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddMilestone}
                      className="btn btn-secondary btn-sm w-full flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Add Milestone
                    </button>
                  </div>

                  {/* Milestones List */}
                  {formData.milestones.length > 0 && (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {formData.milestones.map((milestone, index) => (
                        <div key={milestone.id} className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg p-2">
                          <div className="flex flex-col gap-1">
                            <button
                              type="button"
                              onClick={() => handleMoveMilestone(index, 'up')}
                              disabled={index === 0}
                              className="p-1 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <MoveUp className="w-3 h-3 text-gray-600" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveMilestone(index, 'down')}
                              disabled={index === formData.milestones.length - 1}
                              className="p-1 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <MoveDown className="w-3 h-3 text-gray-600" />
                            </button>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {index + 1}. {milestone.name}
                            </p>
                            <p className="text-xs text-gray-600">
                              {milestone.amountType === 'percentage'
                                ? `${milestone.value}% ${formData.totalCommittedAmount ? `(${formatCurrency(calculateMilestoneAmount(milestone, formData.totalCommittedAmount))})` : ''}`
                                : formatCurrency(milestone.value)
                              }
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveMilestone(milestone.id)}
                            className="p-1 hover:bg-red-50 rounded text-red-600"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {editingProject && (
                  <div>
                    <label className="label">Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="input"
                    >
                      <option value="active">Active</option>
                      <option value="on-hold">On Hold</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <button type="submit" className="btn btn-primary flex-1">
                    {editingProject ? 'Update Project' : 'Create Project'}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="btn btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;

