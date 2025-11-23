import React, { useState, useMemo, useCallback } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { Plus, Edit2, Trash2, FileText, Eye, Calendar, DollarSign, Search, Filter, Download, MessageCircle, X } from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/dataManager.jsx';
import { generateInvoicePDF } from '../utils/invoiceTemplates.jsx';
import Pagination from '../components/Pagination';
import usePagination from '../hooks/usePagination';

const Invoices = () => {
  const { data, addInvoice, updateInvoice, deleteInvoice } = useData();
  const { user } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [viewingInvoice, setViewingInvoice] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [whatsappModal, setWhatsappModal] = useState({ show: false, invoice: null });
  const [whatsappPhone, setWhatsappPhone] = useState('');

  const invoices = data.invoices || [];

  // Filter invoices with useMemo for performance
  const filteredInvoices = useMemo(() => {
    let filtered = [...invoices];

    // Search filter
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(invoice =>
        (invoice.clientName && invoice.clientName.toLowerCase().includes(searchLower)) ||
        (invoice.invoiceNumber && invoice.invoiceNumber.toLowerCase().includes(searchLower))
      );
    }

    // Status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(invoice => invoice.status === filterStatus);
    }

    // Date range filter
    if (dateRange.startDate || dateRange.endDate) {
      filtered = filtered.filter(invoice => {
        const invoiceDate = new Date(invoice.date);
        const start = dateRange.startDate ? new Date(dateRange.startDate) : null;
        const end = dateRange.endDate ? new Date(dateRange.endDate) : null;

        if (start && end) {
          return invoiceDate >= start && invoiceDate <= end;
        } else if (start) {
          return invoiceDate >= start;
        } else if (end) {
          return invoiceDate <= end;
        }
        return true;
      });
    }

    return filtered;
  }, [invoices, searchTerm, filterStatus, dateRange]);

  // Sort filtered invoices by date (newest first)
  const sortedInvoices = useMemo(() => {
    return [...filteredInvoices].sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [filteredInvoices]);

  // Count by status
  const statusCounts = useMemo(() => {
    return {
      all: invoices.length,
      pending: invoices.filter(inv => inv.status === 'pending').length,
      paid: invoices.filter(inv => inv.status === 'paid').length,
      overdue: invoices.filter(inv => inv.status === 'overdue').length
    };
  }, [invoices]);

  // Clear all filters
  const handleClearFilters = useCallback(() => {
    setSearchTerm('');
    setFilterStatus('all');
    setDateRange({ startDate: '', endDate: '' });
  }, []);

  // Count active filters
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (searchTerm) count++;
    if (filterStatus !== 'all') count++;
    if (dateRange.startDate || dateRange.endDate) count++;
    return count;
  }, [searchTerm, filterStatus, dateRange]);

  // Pagination hook
  const {
    currentPage,
    pageSize,
    totalPages,
    totalItems,
    paginatedData: paginatedInvoices,
    handlePageChange,
    handlePageSizeChange
  } = usePagination(sortedInvoices, 10);

  const handleAddNew = () => {
    setEditingInvoice(null);
    setShowModal(true);
  };

  const handleEdit = (invoice) => {
    setEditingInvoice(invoice);
    setShowModal(true);
  };

  const handleView = (invoice) => {
    setViewingInvoice(invoice);
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this invoice?')) {
      deleteInvoice(id);
    }
  };

  const handleDownloadPDF = (invoice) => {
    generateInvoicePDF(invoice);
  };

  const handleWhatsAppShare = (invoice) => {
    setWhatsappModal({ show: true, invoice });
    // Pre-fill phone number if available
    setWhatsappPhone(invoice.clientPhone || '');
  };

  const sendWhatsAppMessage = () => {
    const invoice = whatsappModal.invoice;
    if (!invoice) return;

    // Validate phone number
    let phoneNumber = whatsappPhone.trim();
    if (!phoneNumber) {
      alert('Please enter a phone number');
      return;
    }

    // Remove any non-digit characters except +
    phoneNumber = phoneNumber.replace(/[^\d+]/g, '');

    // Ensure phone number starts with country code
    if (!phoneNumber.startsWith('+')) {
      // Default to India country code if not specified
      phoneNumber = '+91' + phoneNumber;
    }

    // Create WhatsApp message
    const message = `*Invoice Details*\n\n` +
      `Invoice No: ${invoice.invoiceNumber}\n` +
      `Date: ${formatDate(invoice.date)}\n` +
      `Client: ${invoice.clientName}\n` +
      `Amount: ${formatCurrency(invoice.grandTotal)}\n` +
      `Status: ${invoice.status?.toUpperCase()}\n` +
      `Payment Method: ${invoice.paymentMethod}\n\n` +
      `${invoice.notes ? `Notes: ${invoice.notes}\n\n` : ''}` +
      `Thank you for your business!`;

    // Encode message for URL
    const encodedMessage = encodeURIComponent(message);

    // Create WhatsApp URL
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

    // Open WhatsApp
    window.open(whatsappUrl, '_blank');

    // Close modal
    setWhatsappModal({ show: false, invoice: null });
    setWhatsappPhone('');
  };

  const getStatusBadge = (status) => {
    const badges = {
      paid: 'bg-success-100 text-success-700',
      pending: 'bg-warning-100 text-warning-700',
      cancelled: 'bg-danger-100 text-danger-700'
    };
    return badges[status] || badges.pending;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <div className="p-2 bg-primary-100 rounded-lg">
              <FileText className="w-8 h-8 text-primary-600" />
            </div>
            Invoices
          </h1>
          <p className="text-gray-600 mt-2 ml-14">Create and manage professional invoices for your clients</p>
        </div>
        <button
          onClick={handleAddNew}
          className="btn btn-primary flex items-center gap-2 justify-center shadow-lg hover:shadow-xl transition-shadow text-sm sm:text-base"
          aria-label="Create new invoice"
        >
          <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="hidden xs:inline">New</span>
          <span className="hidden sm:inline">Invoice</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card hover:shadow-lg transition-shadow border-l-4 border-primary-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Total Invoices</p>
              <p className="text-3xl font-bold text-gray-900">{invoices.length}</p>
              <p className="text-xs text-gray-500 mt-1">All time</p>
            </div>
            <div className="p-4 bg-primary-100 rounded-xl">
              <FileText className="w-8 h-8 text-primary-600" />
            </div>
          </div>
        </div>

        <div className="card hover:shadow-lg transition-shadow border-l-4 border-success-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Paid</p>
              <p className="text-3xl font-bold text-success-600">
                {invoices.filter(inv => inv.status === 'paid').length}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {formatCurrency(invoices.filter(inv => inv.status === 'paid').reduce((sum, inv) => sum + (inv.grandTotal || 0), 0))}
              </p>
            </div>
            <div className="p-4 bg-success-100 rounded-xl">
              <DollarSign className="w-8 h-8 text-success-600" />
            </div>
          </div>
        </div>

        <div className="card hover:shadow-lg transition-shadow border-l-4 border-warning-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Pending</p>
              <p className="text-3xl font-bold text-warning-600">
                {invoices.filter(inv => inv.status === 'pending').length}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {formatCurrency(invoices.filter(inv => inv.status === 'pending').reduce((sum, inv) => sum + (inv.grandTotal || 0), 0))}
              </p>
            </div>
            <div className="p-4 bg-warning-100 rounded-xl">
              <Calendar className="w-8 h-8 text-warning-600" />
            </div>
          </div>
        </div>

        <div className="card hover:shadow-lg transition-shadow border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Total Revenue</p>
              <p className="text-2xl font-bold text-blue-600">
                {formatCurrency(invoices.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0))}
              </p>
              <p className="text-xs text-gray-500 mt-1">Gross amount</p>
            </div>
            <div className="p-4 bg-blue-100 rounded-xl">
              <DollarSign className="w-8 h-8 text-blue-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Filters */}
      <div className="space-y-4">
        {/* Filter Toggle and Search Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
          <button
            onClick={() => setShowFilterPanel(!showFilterPanel)}
            className={`btn ${showFilterPanel ? 'btn-primary' : 'btn-secondary'} flex items-center gap-2 justify-center`}
          >
            <Filter className="w-5 h-5" />
            Filters
            {activeFilterCount > 0 && (
              <span className="bg-danger-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Search Bar */}
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by invoice number or client name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10 w-full"
              />
            </div>
          </div>
        </div>

        {/* Filter Panel */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-in-out ${
            showFilterPanel ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          <div className="card bg-gray-50 border-2 border-primary-200">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Filter className="w-5 h-5 text-primary-600" />
                  Filter Invoices
                </h3>
                <button
                  onClick={handleClearFilters}
                  className="text-sm text-danger-600 hover:text-danger-700 font-medium"
                >
                  Clear All Filters
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Status Filter */}
                <div>
                  <label className="label">Invoice Status</label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setFilterStatus('all')}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                        filterStatus === 'all'
                          ? 'bg-primary-600 text-white'
                          : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      All ({statusCounts.all})
                    </button>
                    <button
                      onClick={() => setFilterStatus('pending')}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                        filterStatus === 'pending'
                          ? 'bg-warning-600 text-white'
                          : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      Pending ({statusCounts.pending})
                    </button>
                    <button
                      onClick={() => setFilterStatus('paid')}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                        filterStatus === 'paid'
                          ? 'bg-success-600 text-white'
                          : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      Paid ({statusCounts.paid})
                    </button>
                    <button
                      onClick={() => setFilterStatus('overdue')}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                        filterStatus === 'overdue'
                          ? 'bg-danger-600 text-white'
                          : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      Overdue ({statusCounts.overdue})
                    </button>
                  </div>
                </div>

                {/* Date Range Filter */}
                <div>
                  <label className="label flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gray-600" />
                    Date Range
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={dateRange.startDate}
                      onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                      className="input text-sm"
                      placeholder="Start Date"
                    />
                    <input
                      type="date"
                      value={dateRange.endDate}
                      onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                      className="input text-sm"
                      placeholder="End Date"
                    />
                  </div>
                </div>
              </div>

              {/* Active Filters Summary */}
              {activeFilterCount > 0 && (
                <div className="pt-4 border-t border-gray-300">
                  <p className="text-sm text-gray-600 mb-2">Active Filters:</p>
                  <div className="flex flex-wrap gap-2">
                    {searchTerm && (
                      <span className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm font-medium flex items-center gap-2">
                        Search: "{searchTerm}"
                        <button
                          onClick={() => setSearchTerm('')}
                          className="hover:bg-primary-200 rounded-full p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    {filterStatus !== 'all' && (
                      <span className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm font-medium flex items-center gap-2">
                        Status: {filterStatus.charAt(0).toUpperCase() + filterStatus.slice(1)}
                        <button
                          onClick={() => setFilterStatus('all')}
                          className="hover:bg-primary-200 rounded-full p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    {(dateRange.startDate || dateRange.endDate) && (
                      <span className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm font-medium flex items-center gap-2">
                        Date: {dateRange.startDate || '...'} to {dateRange.endDate || '...'}
                        <button
                          onClick={() => setDateRange({ startDate: '', endDate: '' })}
                          className="hover:bg-primary-200 rounded-full p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between text-sm text-gray-600">
          <p>
            Showing <span className="font-semibold text-gray-900">{filteredInvoices.length}</span> of{' '}
            <span className="font-semibold text-gray-900">{invoices.length}</span> invoices
          </p>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="card">

        {/* Invoices Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-gray-200 bg-gray-50">
                <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm uppercase tracking-wider">Invoice No.</th>
                <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm uppercase tracking-wider">Date</th>
                <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm uppercase tracking-wider">Client</th>
                <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm uppercase tracking-wider">Payment</th>
                <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm uppercase tracking-wider">Status</th>
                <th className="text-right py-4 px-6 font-semibold text-gray-700 text-sm uppercase tracking-wider">Amount</th>
                <th className="text-center py-4 px-6 font-semibold text-gray-700 text-sm uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedInvoices.map((invoice) => (
                  <tr key={invoice.id} className="border-b border-gray-100 hover:bg-blue-50/50 transition-colors">
                    <td className="py-4 px-6">
                      <span className="font-semibold text-primary-600 text-base">{invoice.invoiceNumber}</span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2 text-gray-700">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span className="text-sm">{formatDate(invoice.date)}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="font-medium text-gray-900">{invoice.clientName}</div>
                      {invoice.clientPhone && (
                        <div className="text-xs text-gray-500 mt-1">{invoice.clientPhone}</div>
                      )}
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                        invoice.paymentMethod === 'CASH'
                          ? 'bg-green-100 text-green-700'
                          : invoice.paymentMethod === 'ONLINE'
                          ? 'bg-blue-100 text-blue-700'
                          : invoice.paymentMethod === 'UPI'
                          ? 'bg-purple-100 text-purple-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {invoice.paymentMethod}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold ${getStatusBadge(invoice.status)}`}>
                        <span className={`w-2 h-2 rounded-full mr-2 ${
                          invoice.status === 'paid' ? 'bg-success-600' :
                          invoice.status === 'cancelled' ? 'bg-danger-600' :
                          'bg-warning-600'
                        }`}></span>
                        {invoice.status?.toUpperCase() || 'PENDING'}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="font-bold text-gray-900 text-base">{formatCurrency(invoice.grandTotal)}</div>
                      {invoice.gstEnabled && (
                        <div className="text-xs text-gray-500 mt-1">Inc. GST</div>
                      )}
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleView(invoice)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View invoice"
                          aria-label="View invoice"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDownloadPDF(invoice)}
                          className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                          title="Download PDF"
                          aria-label="Download PDF"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleWhatsAppShare(invoice)}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          title="Share via WhatsApp"
                          aria-label="Share via WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(invoice)}
                          className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                          title="Edit invoice"
                          aria-label="Edit invoice"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(invoice.id)}
                          className="p-2 text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
                          title="Delete invoice"
                          aria-label="Delete invoice"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {sortedInvoices.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        )}

        {filteredInvoices.length === 0 && (
          <div className="py-16 text-center">
            <div className="flex flex-col items-center justify-center text-gray-400">
              <div className="p-4 bg-gray-100 rounded-full mb-4">
                <FileText className="w-12 h-12" />
              </div>
              <p className="text-lg font-medium text-gray-600">
                {activeFilterCount > 0 ? 'No invoices found' : 'No invoices created yet'}
              </p>
              <p className="text-sm mt-2 text-gray-500">
                {activeFilterCount > 0
                  ? 'Try adjusting your search or filter criteria'
                  : 'Click "Create New Invoice" to generate your first invoice'}
              </p>
              {activeFilterCount > 0 && (
                <button
                  onClick={handleClearFilters}
                  className="btn btn-secondary mt-4"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Invoice Form Modal */}
      {showModal && (
        <InvoiceFormModal
          invoice={editingInvoice}
          onClose={() => {
            setShowModal(false);
            setEditingInvoice(null);
          }}
          onSave={(invoiceData) => {
            if (editingInvoice) {
              updateInvoice(editingInvoice.id, invoiceData);
            } else {
              addInvoice(invoiceData);
            }
            setShowModal(false);
            setEditingInvoice(null);
          }}
        />
      )}

      {/* Invoice View Modal */}
      {viewingInvoice && (
        <InvoiceViewModal
          invoice={viewingInvoice}
          onClose={() => setViewingInvoice(null)}
        />
      )}

      {/* WhatsApp Share Modal */}
      {whatsappModal.show && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          onClick={() => {
            setWhatsappModal({ show: false, invoice: null });
            setWhatsappPhone('');
          }}
        >
          <div
            className="bg-white rounded-xl shadow-2xl max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-green-100 rounded-full">
                    <MessageCircle className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">Share via WhatsApp</h2>
                    <p className="text-sm text-gray-500">Send invoice details to client</p>
                  </div>
                </div>
              </div>

              {/* Invoice Summary */}
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Invoice No:</span>
                    <span className="font-semibold text-gray-900">{whatsappModal.invoice?.invoiceNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Client:</span>
                    <span className="font-semibold text-gray-900">{whatsappModal.invoice?.clientName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Amount:</span>
                    <span className="font-bold text-primary-600">{formatCurrency(whatsappModal.invoice?.grandTotal)}</span>
                  </div>
                </div>
              </div>

              {/* Phone Number Input */}
              <div className="mb-6">
                <label className="label">WhatsApp Number *</label>
                <input
                  type="tel"
                  value={whatsappPhone}
                  onChange={(e) => setWhatsappPhone(e.target.value)}
                  className="input"
                  placeholder="+91 9876543210"
                  autoFocus
                />
                <p className="text-xs text-gray-500 mt-2">
                  Enter phone number with country code (e.g., +91 for India)
                </p>
              </div>

              {/* Message Preview */}
              <div className="mb-6">
                <label className="label">Message Preview</label>
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-gray-700 whitespace-pre-line max-h-40 overflow-y-auto">
                  <strong>Invoice Details</strong>
                  {'\n\n'}
                  Invoice No: {whatsappModal.invoice?.invoiceNumber}
                  {'\n'}
                  Date: {formatDate(whatsappModal.invoice?.date)}
                  {'\n'}
                  Client: {whatsappModal.invoice?.clientName}
                  {'\n'}
                  Amount: {formatCurrency(whatsappModal.invoice?.grandTotal)}
                  {'\n'}
                  Status: {whatsappModal.invoice?.status?.toUpperCase()}
                  {'\n'}
                  Payment Method: {whatsappModal.invoice?.paymentMethod}
                  {'\n\n'}
                  Thank you for your business!
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={sendWhatsAppMessage}
                  className="btn btn-primary flex-1 flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  Send via WhatsApp
                </button>
                <button
                  onClick={() => {
                    setWhatsappModal({ show: false, invoice: null });
                    setWhatsappPhone('');
                  }}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Import the modal components (will create these next)
import InvoiceFormModal from '../components/InvoiceFormModal';
import InvoiceViewModal from '../components/InvoiceViewModal';

export default Invoices;

