import React, { useState } from 'react';
import { X, ArrowLeft, Download, Settings as SettingsIcon, Check } from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/dataManager';
import { generateInvoicePDF } from '../utils/invoiceTemplates';
import { useData } from '../context/DataContext';

const InvoicePreviewModal = ({ formData: initialFormData, onBack, onSave, isEditing }) => {
  const { data, updateInvoiceSettings } = useData();
  const signatureSettings = data.settings?.signatureSettings || { type: 'none' };
  const invoiceSettings = data.settings?.invoiceSettings || {};
  const defaultTemplate = invoiceSettings.defaultTemplate || 'classic';

  const [formData, setFormData] = useState(initialFormData);
  const [selectedTemplate, setSelectedTemplate] = useState(defaultTemplate);
  const [customMessage, setCustomMessage] = useState(formData.notes || '');
  const [showSettings, setShowSettings] = useState(true);

  const templates = [
    {
      id: 'classic',
      name: 'Classic',
      description: 'Traditional layout with clean design',
      preview: '/templates/classic-preview.png'
    },
    {
      id: 'modern',
      name: 'Modern',
      description: 'Contemporary design with colored accents',
      preview: '/templates/modern-preview.png'
    },
    {
      id: 'minimal',
      name: 'Minimal',
      description: 'Simple black & white layout',
      preview: '/templates/minimal-preview.png'
    },
    {
      id: 'professional',
      name: 'Professional',
      description: 'Formal design with structured sections',
      preview: '/templates/professional-preview.png'
    },
    {
      id: 'corporate',
      name: 'Corporate Blue',
      description: 'Modern corporate design with navy blue and gold accents',
      preview: '/templates/corporate-preview.png'
    }
  ];

  const handleTemplateChange = (templateId) => {
    setSelectedTemplate(templateId);

    // Save as default template
    updateInvoiceSettings({
      ...invoiceSettings,
      defaultTemplate: templateId
    });
  };

  const handleGSTToggle = (enabled) => {
    const subtotal = formData.subtotal;
    const gstAmount = enabled ? (subtotal * formData.gstPercentage) / 100 : 0;
    const grandTotal = subtotal + gstAmount;

    setFormData({
      ...formData,
      gstEnabled: enabled,
      gstAmount,
      grandTotal
    });
  };

  const handleGSTPercentageChange = (percentage) => {
    const subtotal = formData.subtotal;
    const gstAmount = formData.gstEnabled ? (subtotal * percentage) / 100 : 0;
    const grandTotal = subtotal + gstAmount;

    setFormData({
      ...formData,
      gstPercentage: percentage,
      gstAmount,
      grandTotal
    });
  };

  const handleGeneratePDF = () => {
    const finalData = {
      ...formData,
      notes: customMessage,
      template: selectedTemplate,
      signatureSettings
    };

    generateInvoicePDF(finalData);
  };

  const handleSaveInvoice = () => {
    const finalData = {
      ...formData,
      notes: customMessage,
      template: selectedTemplate,
      signatureSettings
    };

    onSave(finalData);
  };

  // Get template-specific styles - Enhanced Professional UI
  const getTemplateStyles = () => {
    switch (selectedTemplate) {
      case 'modern':
        return {
          container: 'bg-white shadow-2xl rounded-xl overflow-hidden border border-gray-100',
          header: 'bg-gradient-to-br from-blue-600 via-blue-700 to-purple-600 text-white p-10 relative',
          headerOverlay: 'absolute inset-0 bg-black/5',
          invoiceTitle: 'text-5xl font-black text-white drop-shadow-lg tracking-tight',
          companyText: 'text-white/90',
          detailsBox: 'bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20',
          table: 'border-b-2 border-blue-500 bg-gradient-to-r from-blue-50 to-purple-50',
          tableHeader: 'bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold uppercase text-xs tracking-wide',
          tableRow: 'hover:bg-blue-50/50 transition-colors border-b border-gray-200',
          totalsBox: 'bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 border-2 border-blue-300 rounded-xl shadow-lg'
        };
      case 'minimal':
        return {
          container: 'bg-white shadow-lg border-2 border-gray-900',
          header: 'border-b-4 border-gray-900 pb-6',
          headerOverlay: '',
          invoiceTitle: 'text-5xl font-thin text-gray-900 tracking-wider uppercase',
          companyText: 'text-gray-700',
          detailsBox: 'border-2 border-gray-900 p-4',
          table: 'border-b-4 border-gray-900',
          tableHeader: 'bg-gray-900 text-white font-medium uppercase text-xs',
          tableRow: 'hover:bg-gray-50 transition-colors border-b border-gray-400',
          totalsBox: 'border-t-4 border-gray-900 pt-6 bg-gray-50'
        };
      case 'professional':
        return {
          container: 'bg-white shadow-2xl border-8 border-double border-blue-600 rounded-lg',
          header: 'bg-gradient-to-r from-gray-50 to-blue-50 border-b-4 border-blue-600 pb-8',
          headerOverlay: '',
          invoiceTitle: 'text-5xl font-black text-blue-600 uppercase tracking-widest drop-shadow-sm',
          companyText: 'text-gray-700',
          detailsBox: 'bg-blue-100 border-2 border-blue-600 rounded-lg p-4 shadow-inner',
          table: 'border-b-4 border-blue-600 bg-gray-50',
          tableHeader: 'bg-gradient-to-r from-blue-600 to-blue-700 text-white font-bold uppercase text-sm',
          tableRow: 'hover:bg-blue-50 transition-colors border-b-2 border-gray-300',
          totalsBox: 'bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 rounded-xl shadow-2xl'
        };
      case 'corporate':
        return {
          container: 'bg-white shadow-2xl overflow-hidden border border-gray-200',
          header: 'bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 text-white p-10 relative',
          headerOverlay: 'absolute inset-0 bg-gradient-to-tr from-transparent to-black/20',
          invoiceTitle: 'text-6xl font-black text-yellow-400 drop-shadow-2xl tracking-tight',
          companyText: 'text-white/95',
          detailsBox: 'bg-yellow-400/10 backdrop-blur-sm rounded-lg p-4 border-2 border-yellow-400/30',
          table: 'border-b-4 border-blue-900 bg-gray-50',
          tableHeader: 'bg-gradient-to-r from-blue-900 to-blue-800 text-white font-bold uppercase text-xs tracking-wide',
          tableRow: 'hover:bg-blue-50 transition-colors border-b border-gray-300',
          totalsBox: 'bg-gradient-to-br from-blue-900 to-blue-800 text-white p-6 rounded-xl shadow-2xl border-2 border-yellow-400/30'
        };
      case 'classic':
      default:
        return {
          container: 'bg-white shadow-xl rounded-xl border border-gray-200',
          header: 'border-b-2 border-gray-300 pb-8 bg-gradient-to-b from-white to-gray-50',
          headerOverlay: '',
          invoiceTitle: 'text-5xl font-bold text-blue-600 drop-shadow-sm',
          companyText: 'text-gray-700',
          detailsBox: 'bg-blue-50 border-2 border-blue-200 rounded-lg p-4',
          table: 'border-b-2 border-blue-300 bg-blue-50/50',
          tableHeader: 'bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold uppercase text-xs',
          tableRow: 'hover:bg-blue-50 transition-colors border-b border-gray-200',
          totalsBox: 'bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-300 rounded-xl shadow-md'
        };
    }
  };

  const templateStyles = getTemplateStyles();

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto"
      onClick={onBack}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-7xl w-full my-8 flex flex-col max-h-[95vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-8 py-6 border-b border-gray-200 bg-gradient-to-r from-primary-50 to-blue-50 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={onBack}
                className="p-2 hover:bg-white/50 rounded-lg transition-colors"
                aria-label="Go back"
              >
                <ArrowLeft className="w-6 h-6 text-gray-600" />
              </button>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Invoice Preview & Settings</h2>
                <p className="text-sm text-gray-600 mt-1">Customize your invoice before generating PDF</p>
              </div>
            </div>
            <button
              onClick={onBack}
              className="p-2 hover:bg-white/50 rounded-lg transition-colors"
              aria-label="Close"
            >
              <X className="w-6 h-6 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex">
          {/* Settings Panel */}
          {showSettings && (
            <div className="w-96 border-r border-gray-200 overflow-y-auto bg-gray-50 p-6 space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <SettingsIcon className="w-5 h-5 text-primary-600" />
                  Invoice Settings
                </h3>
              </div>

              {/* GST Settings */}
              <div className="bg-white rounded-xl p-4 border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-3">GST Options</h4>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.gstEnabled}
                      onChange={(e) => handleGSTToggle(e.target.checked)}
                      className="w-5 h-5 text-primary-600 rounded"
                    />
                    <span className="text-sm font-medium text-gray-700">Include GST</span>
                  </label>
                  
                  {formData.gstEnabled && (
                    <div>
                      <label className="label text-xs">GST Percentage (%)</label>
                      <input
                        type="number"
                        value={formData.gstPercentage}
                        onChange={(e) => handleGSTPercentageChange(parseFloat(e.target.value) || 0)}
                        className="input text-sm"
                        min="0"
                        max="100"
                        step="0.01"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        GST Amount: ₹{formData.gstAmount.toFixed(2)}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Custom Message */}
              <div className="bg-white rounded-xl p-4 border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-3">Custom Message</h4>
                <textarea
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value.slice(0, 500))}
                  className="input text-sm"
                  rows="4"
                  maxLength="500"
                  placeholder="Enter payment terms, delivery notes, or thank you message..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  {customMessage.length}/500 characters
                </p>
              </div>

              {/* Template Selection */}
              <div className="bg-white rounded-xl p-4 border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-3">Select Template</h4>
                <p className="text-xs text-gray-500 mb-3">Your selection will be saved as the default template</p>
                <div className="space-y-3">
                  {templates.map((template) => (
                    <div
                      key={template.id}
                      onClick={() => handleTemplateChange(template.id)}
                      className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${
                        selectedTemplate === template.id
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-primary-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${
                          selectedTemplate === template.id
                            ? 'border-primary-500 bg-primary-500'
                            : 'border-gray-300'
                        }`}>
                          {selectedTemplate === template.id && (
                            <Check className="w-3 h-3 text-white" />
                          )}
                        </div>
                        <div className="flex-1">
                          <h5 className="font-semibold text-gray-900 text-sm">{template.name}</h5>
                          <p className="text-xs text-gray-600 mt-1">{template.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Summary */}
              <div className="bg-primary-50 rounded-xl p-4 border border-primary-200">
                <h4 className="font-semibold text-gray-900 mb-3">Invoice Summary</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-semibold">₹{formData.subtotal.toFixed(2)}</span>
                  </div>
                  {formData.gstEnabled && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">GST ({formData.gstPercentage}%):</span>
                      <span className="font-semibold">₹{formData.gstAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base border-t border-primary-300 pt-2">
                    <span className="font-bold">Grand Total:</span>
                    <span className="font-bold text-primary-600">₹{formData.grandTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Preview Area */}
          <div className="flex-1 overflow-y-auto p-8 bg-gradient-to-br from-gray-50 to-gray-100">
            <div className={`max-w-4xl mx-auto p-12 ${templateStyles.container}`} id="invoice-preview">
              {/* Invoice Header */}
              <div className={`flex justify-between items-start mb-10 ${templateStyles.header}`}>
                {templateStyles.headerOverlay && <div className={templateStyles.headerOverlay}></div>}
                <div className="flex items-start gap-6 relative z-10">
                  {formData.companyLogo && (
                    <div className="bg-white rounded-lg p-2 shadow-lg">
                      <img src={formData.companyLogo} alt="Company Logo" className="w-24 h-24 object-contain" />
                    </div>
                  )}
                  <div>
                    <h1 className={`text-3xl font-black mb-3 ${templateStyles.companyText}`}>{formData.companyName}</h1>
                    <div className={`space-y-1 text-sm ${templateStyles.companyText}`}>
                      <p className="whitespace-pre-line font-medium">{formData.companyAddress}</p>
                      {formData.companyPhone && <p className="flex items-center gap-2"><span className="font-semibold">📞</span> {formData.companyPhone}</p>}
                      {formData.companyEmail && <p className="flex items-center gap-2"><span className="font-semibold">✉️</span> {formData.companyEmail}</p>}
                      {formData.companyGST && <p className="flex items-center gap-2"><span className="font-semibold">🏢</span> GST: {formData.companyGST}</p>}
                    </div>
                  </div>
                </div>
                <div className={`text-right relative z-10 ${templateStyles.detailsBox}`}>
                  <h2 className={`mb-4 ${templateStyles.invoiceTitle}`}>INVOICE</h2>
                  <div className="space-y-2 text-sm">
                    <p className={`font-medium ${templateStyles.companyText}`}>
                      <span className="opacity-70">Invoice No:</span> <span className="font-bold text-lg">{formData.invoiceNumber}</span>
                    </p>
                    <p className={`font-medium ${templateStyles.companyText}`}>
                      <span className="opacity-70">Date:</span> <span className="font-semibold">{formatDate(formData.date)}</span>
                    </p>
                    {formData.status === 'pending' && formData.dueDate && (
                      <p className="text-red-500 font-bold animate-pulse">
                        <span className="opacity-90">Due:</span> {formatDate(formData.dueDate)}
                      </p>
                    )}
                    <div className="pt-2">
                      <span className={`inline-block px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wide shadow-md ${
                        formData.status === 'paid' ? 'bg-green-500 text-white' :
                        formData.status === 'cancelled' ? 'bg-red-500 text-white' :
                        'bg-yellow-400 text-gray-900'
                      }`}>
                        {formData.status?.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Client Details */}
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-2 border-gray-300 rounded-xl p-6 mb-8 shadow-inner">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-1 h-6 bg-blue-600 rounded"></div>
                  <h3 className="text-sm font-black text-gray-900 uppercase tracking-wide">Bill To:</h3>
                </div>
                <p className="font-bold text-xl text-gray-900 mb-2">{formData.clientName}</p>
                <div className="space-y-1 text-sm text-gray-700">
                  {formData.clientAddress && <p className="whitespace-pre-line font-medium">{formData.clientAddress}</p>}
                  {formData.clientPhone && <p className="flex items-center gap-2"><span className="font-semibold">📞</span> {formData.clientPhone}</p>}
                  {formData.clientEmail && <p className="flex items-center gap-2"><span className="font-semibold">✉️</span> {formData.clientEmail}</p>}
                </div>
              </div>

              {/* Line Items Table */}
              <div className="mb-8 overflow-hidden rounded-xl border-2 border-gray-300 shadow-lg">
                <table className="w-full">
                  <thead>
                    <tr className={templateStyles.tableHeader}>
                      <th className="text-left py-4 px-4">Description</th>
                      <th className="text-center py-4 px-3">Area</th>
                      <th className="text-center py-4 px-3">Unit</th>
                      <th className="text-center py-4 px-3">Qty</th>
                      <th className="text-center py-4 px-3">Rate</th>
                      {formData.itemGstEnabled && (
                        <th className="text-center py-4 px-3">GST</th>
                      )}
                      <th className="text-right py-4 px-4">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white">
                    {formData.items.map((item, index) => (
                      <tr key={index} className={templateStyles.tableRow}>
                        <td className="py-4 px-4 text-sm font-medium text-gray-900">{item.description}</td>
                        <td className="py-4 px-3 text-sm text-gray-700 text-center font-semibold">{item.measurementValue || '-'}</td>
                        <td className="py-4 px-3 text-sm text-gray-600 text-center">{item.unit || '-'}</td>
                        <td className="py-4 px-3 text-sm text-gray-700 text-center font-semibold">{item.quantity}</td>
                        <td className="py-4 px-3 text-sm text-gray-900 text-center font-semibold">{formatCurrency(item.rate)}</td>
                        {formData.itemGstEnabled && (
                          <td className="py-4 px-3 text-sm text-gray-900 text-center">
                            <div className="flex flex-col items-center gap-1 bg-green-50 rounded-lg py-2 px-3 border border-green-200">
                              <span className="text-xs font-bold text-green-800">{Math.round(item.gstRate || 0)}%</span>
                              <span className="text-xs font-black text-green-700">₹{(item.gstValue || 0).toFixed(2)}</span>
                            </div>
                          </td>
                        )}
                        <td className="py-4 px-4 text-sm font-black text-gray-900 text-right text-base">{formatCurrency(item.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="flex justify-end mb-10">
                <div className={`w-full md:w-2/5 space-y-3 p-6 ${templateStyles.totalsBox}`}>
                  <div className="flex justify-between py-2 border-b border-white/20">
                    <span className="font-semibold text-base">Subtotal:</span>
                    <span className="font-bold text-lg">{formatCurrency(formData.subtotal)}</span>
                  </div>
                  {formData.itemGstEnabled && (
                    <div className="flex justify-between py-2 border-b border-white/20">
                      <span className="font-semibold text-base">Total GST:</span>
                      <span className="font-bold text-lg text-green-600">{formatCurrency(formData.gstAmount)}</span>
                    </div>
                  )}
                  {formData.gstEnabled && (
                    <div className="flex justify-between py-2 border-b border-white/20">
                      <span className="font-semibold text-base">Additional GST ({formData.gstPercentage}%):</span>
                      <span className="font-bold text-lg text-green-600">{formatCurrency(formData.gstAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between py-4 bg-black/10 backdrop-blur-sm px-5 rounded-xl mt-3 border-2 border-white/30 shadow-xl">
                    <span className="text-xl font-black uppercase tracking-wide">Grand Total:</span>
                    <span className="text-2xl font-black">{formatCurrency(formData.grandTotal)}</span>
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl p-5 mb-6 shadow-md">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">💳</span>
                  <div>
                    <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Payment Method</p>
                    <p className="text-lg font-black text-gray-900">{formData.paymentMethod}</p>
                  </div>
                </div>
              </div>

              {/* Notes */}
              {customMessage && (
                <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-300 rounded-xl p-6 mb-6 shadow-md">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-2xl">📝</span>
                    <h3 className="text-sm font-black text-gray-900 uppercase tracking-wide">Notes</h3>
                  </div>
                  <p className="text-sm text-gray-800 whitespace-pre-line leading-relaxed font-medium">{customMessage}</p>
                </div>
              )}

              {/* Terms & Conditions */}
              {formData.termsAndConditions && (
                <div className="bg-gradient-to-r from-purple-50 to-pink-50 border-2 border-purple-300 rounded-xl p-6 mb-6 shadow-md">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-2xl">📋</span>
                    <h3 className="text-sm font-black text-gray-900 uppercase tracking-wide">Terms & Conditions</h3>
                  </div>
                  <p className="text-sm text-gray-800 whitespace-pre-line leading-relaxed font-medium">{formData.termsAndConditions}</p>
                </div>
              )}

              {/* Signature */}
              {signatureSettings.type !== 'none' && (
                <div className="border-t border-gray-200 pt-6 mb-6">
                  <div className="flex justify-end">
                    <div className="text-center">
                      <p className="text-xs text-gray-500 mb-2">Authorized Signature</p>
                      {signatureSettings.type === 'image' && signatureSettings.image && (
                        <img
                          src={signatureSettings.image}
                          alt="Signature"
                          className="h-16 mx-auto mb-2"
                        />
                      )}
                      {signatureSettings.type === 'text' && signatureSettings.text && (
                        <div className="mb-2">
                          <span style={{
                            fontFamily: signatureSettings.font === 'cursive' ? "'Dancing Script', cursive" :
                                       signatureSettings.font === 'handwritten' ? "'Caveat', cursive" :
                                       signatureSettings.font === 'formal' ? "'Playfair Display', serif" :
                                       "'Montserrat', sans-serif",
                            fontSize: '28px',
                            fontStyle: signatureSettings.font === 'formal' ? 'italic' : 'normal',
                            fontWeight: signatureSettings.font === 'modern' ? '600' : 'normal'
                          }}>
                            {signatureSettings.text}
                          </span>
                        </div>
                      )}
                      <div className="border-t border-gray-400 w-48 mx-auto"></div>
                    </div>
                  </div>
                </div>
              )}

              {/* Footer */}
              <div className="border-t border-gray-200 pt-6 text-center">
                <p className="text-sm text-gray-500">Thank you for your business!</p>
              </div>

              {/* Add Google Fonts for signature preview */}
              <link href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400;700&family=Caveat:wght@400;700&family=Playfair+Display:ital,wght@0,400;1,700&family=Montserrat:wght@400;600&display=swap" rel="stylesheet" />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-8 py-6 border-t border-gray-200 bg-gray-50 flex items-center justify-between flex-shrink-0">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="btn btn-secondary px-6"
          >
            {showSettings ? 'Hide' : 'Show'} Settings
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={handleGeneratePDF}
              className="btn btn-secondary px-6 flex items-center gap-2"
            >
              <Download className="w-5 h-5" />
              Download PDF
            </button>
            <button
              onClick={handleSaveInvoice}
              className="btn btn-primary px-8 flex items-center gap-2 shadow-lg hover:shadow-xl transition-shadow"
            >
              {isEditing ? 'Update Invoice' : 'Save Invoice'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoicePreviewModal;

