import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDate } from './dataManager.jsx';
import { addImageToPDF, addSignatureToPDF } from './pdfHelpers';

// Generate PDF based on selected template
export const generateInvoicePDF = (invoiceData) => {
  const { template = 'classic' } = invoiceData;

  switch (template) {
    case 'modern':
      return generateModernTemplate(invoiceData);
    case 'minimal':
      return generateMinimalTemplate(invoiceData);
    case 'professional':
      return generateProfessionalTemplate(invoiceData);
    case 'corporate':
      return generateCorporateTemplate(invoiceData);
    case 'classic':
    default:
      return generateClassicTemplate(invoiceData);
  }
};

// Classic Template
const generateClassicTemplate = (invoice) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  
    // Add company logo if available
  addImageToPDF(doc, invoice.companyLogo, 15, 15, 30, 30);

  // Company details
  doc.setFontSize(20);
  doc.setFont(undefined, 'bold');
  doc.text(invoice.companyName || 'Company Name', 50, 25);
  
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  if (invoice.companyAddress) {
    const addressLines = invoice.companyAddress.split('\n');
    addressLines.forEach((line, index) => {
      doc.text(line, 50, 32 + (index * 5));
    });
  }
  const addressHeight = invoice.companyAddress ? invoice.companyAddress.split('\n').length * 5 : 0;
  if (invoice.companyPhone) doc.text(`Phone: ${invoice.companyPhone}`, 50, 37 + addressHeight);
  if (invoice.companyEmail) doc.text(`Email: ${invoice.companyEmail}`, 50, 42 + addressHeight);
  if (invoice.companyGST) doc.text(`GST: ${invoice.companyGST}`, 50, 47 + addressHeight);

  // Invoice title and details
  doc.setFontSize(24);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(59, 130, 246); // Primary blue
  doc.text('INVOICE', pageWidth - 15, 25, { align: 'right' });
  
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(0, 0, 0);
  doc.text(`Invoice No: ${invoice.invoiceNumber}`, pageWidth - 15, 32, { align: 'right' });
  doc.text(`Date: ${formatDate(invoice.date)}`, pageWidth - 15, 37, { align: 'right' });
  let yOffset = 42;
  if (invoice.status === 'pending' && invoice.dueDate) {
    doc.setTextColor(220, 38, 38); // Red color for due date
    doc.text(`Due Date: ${formatDate(invoice.dueDate)}`, pageWidth - 15, yOffset, { align: 'right' });
    doc.setTextColor(0, 0, 0);
    yOffset += 5;
  }
  doc.text(`Status: ${invoice.status?.toUpperCase()}`, pageWidth - 15, yOffset, { align: 'right' });

  // Client details
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text('BILL TO:', 15, 70);
  
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.text(invoice.clientName, 15, 77);
  if (invoice.clientAddress) {
    const clientAddressLines = invoice.clientAddress.split('\n');
    clientAddressLines.forEach((line, index) => {
      doc.text(line, 15, 82 + (index * 5));
    });
  }
  const clientAddressHeight = invoice.clientAddress ? invoice.clientAddress.split('\n').length * 5 : 0;
  if (invoice.clientPhone) doc.text(`Phone: ${invoice.clientPhone}`, 15, 87 + clientAddressHeight);
  if (invoice.clientEmail) doc.text(`Email: ${invoice.clientEmail}`, 15, 92 + clientAddressHeight);

  // Line items table - conditionally include GST column
  const tableHeaders = ['Description', 'Area', 'Unit', 'Qty', 'Rate'];
  const columnStyles = {
    0: { cellWidth: invoice.itemGstEnabled ? 55 : 60, halign: 'left' },
    1: { cellWidth: 25, halign: 'center' },
    2: { cellWidth: 20, halign: 'left' },
    3: { cellWidth: 15, halign: 'center' },
    4: { cellWidth: 28, halign: 'right' }
  };

  let colIndex = 5;
  if (invoice.itemGstEnabled) {
    tableHeaders.push('GST');
    columnStyles[colIndex] = { cellWidth: 27, halign: 'center' };
    colIndex++;
  }

  tableHeaders.push('Amount');
  columnStyles[colIndex] = { cellWidth: 30, halign: 'right' };

  const tableData = invoice.items.map(item => {
    const row = [
      item.description,
      item.measurementValue || '-',
      item.unit || '-',
      item.quantity.toString(),
      `Rs. ${parseFloat(item.rate || 0).toFixed(2)}`
    ];

    if (invoice.itemGstEnabled) {
      row.push(`${Math.round(item.gstRate || 0)}%\nRs. ${parseFloat(item.gstValue || 0).toFixed(2)}`);
    }

    row.push(`Rs. ${parseFloat(item.amount || 0).toFixed(2)}`);
    return row;
  });

  autoTable(doc, {
    startY: 110,
    head: [tableHeaders],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [59, 130, 246],
      fontSize: 10,
      fontStyle: 'bold',
      halign: 'center'
    },
    styles: {
      fontSize: 9,
      cellPadding: 3,
      lineColor: [200, 200, 200],
      lineWidth: 0.1
    },
    columnStyles: columnStyles
  });

  // Totals
  const finalY = doc.lastAutoTable.finalY + 10;
  doc.setFontSize(10);

  doc.text('Subtotal:', pageWidth - 70, finalY);
  doc.text(`Rs. ${parseFloat(invoice.subtotal || 0).toFixed(2)}`, pageWidth - 15, finalY, { align: 'right' });

  if (invoice.gstEnabled) {
    doc.text(`GST (${invoice.gstPercentage}%):`, pageWidth - 70, finalY + 6);
    doc.text(`Rs. ${parseFloat(invoice.gstAmount || 0).toFixed(2)}`, pageWidth - 15, finalY + 6, { align: 'right' });
  }

  doc.setFont(undefined, 'bold');
  doc.setFontSize(12);
  doc.text('Grand Total:', pageWidth - 70, finalY + 14);
  doc.text(`Rs. ${parseFloat(invoice.grandTotal || 0).toFixed(2)}`, pageWidth - 15, finalY + 14, { align: 'right' });

  // Payment method
  doc.setFont(undefined, 'normal');
  doc.setFontSize(10);
  doc.text(`Payment Method: ${invoice.paymentMethod}`, 15, finalY + 14);

  // Notes
  let contentY = finalY + 28;
  if (invoice.notes) {
    doc.setFontSize(9);
    doc.setFont(undefined, 'bold');
    doc.text('Notes:', 15, contentY);
    doc.setFont(undefined, 'normal');
    const notesLines = doc.splitTextToSize(invoice.notes, pageWidth - 30);
    doc.text(notesLines, 15, contentY + 5);
    contentY += 5 + (notesLines.length * 4) + 8;
  }

  // Terms & Conditions
  if (invoice.termsAndConditions) {
    doc.setFontSize(9);
    doc.setFont(undefined, 'bold');
    doc.text('Terms & Conditions:', 15, contentY);
    doc.setFont(undefined, 'normal');
    const termsLines = doc.splitTextToSize(invoice.termsAndConditions, pageWidth - 30);
    doc.text(termsLines, 15, contentY + 5);
    contentY += 5 + (termsLines.length * 4) + 8;
  }

  // Signature
  addSignature(doc, invoice, contentY);

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(128);
  doc.text('Thank you for your business!', pageWidth / 2, 280, { align: 'center' });

  // Save PDF
  doc.save(`${invoice.invoiceNumber}.pdf`);
};

// Modern Template
const generateModernTemplate = (invoice) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;

  // Header with colored background
  doc.setFillColor(59, 130, 246);
  doc.rect(0, 0, pageWidth, 50, 'F');

  // Company logo and details on colored background
  if (invoice.companyLogo) {
    try {
      doc.addImage(invoice.companyLogo, 'PNG', 15, 10, 30, 30);
    } catch (e) {
      console.log('Could not add logo');
    }
  }

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont(undefined, 'bold');
  doc.text(invoice.companyName || 'Company Name', 50, 25);
  
  doc.setFontSize(9);
  doc.setFont(undefined, 'normal');
  if (invoice.companyAddress) {
    doc.text(invoice.companyAddress.split('\n')[0], 50, 32);
  }
  if (invoice.companyPhone) doc.text(invoice.companyPhone, 50, 37);

  // Invoice title
  doc.setFontSize(28);
  doc.setFont(undefined, 'bold');
  doc.text('INVOICE', pageWidth - 15, 30, { align: 'right' });

  // Reset text color
  doc.setTextColor(0, 0, 0);

  // Invoice details box
  const boxHeight = (invoice.status === 'pending' && invoice.dueDate) ? 30 : 25;
  doc.setFillColor(240, 240, 240);
  doc.rect(pageWidth - 70, 55, 55, boxHeight, 'F');
  doc.setFontSize(9);
  doc.setFont(undefined, 'normal');
  doc.text(`No: ${invoice.invoiceNumber}`, pageWidth - 65, 62);
  doc.text(`Date: ${formatDate(invoice.date)}`, pageWidth - 65, 68);
  let dueDateY = 74;
  if (invoice.status === 'pending' && invoice.dueDate) {
    doc.setTextColor(220, 38, 38);
    doc.text(`Due: ${formatDate(invoice.dueDate)}`, pageWidth - 65, dueDateY);
    doc.setTextColor(0, 0, 0);
    dueDateY += 6;
  }
  doc.text(`Status: ${invoice.status?.toUpperCase()}`, pageWidth - 65, dueDateY);

  // Client details
  doc.setFontSize(11);
  doc.setFont(undefined, 'bold');
  doc.text('BILL TO:', 15, 65);
  
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.text(invoice.clientName, 15, 72);
  if (invoice.clientAddress) {
    const lines = invoice.clientAddress.split('\n');
    lines.forEach((line, i) => doc.text(line, 15, 77 + (i * 5)));
  }

  // Line items - conditionally include GST column
  const modernHeaders = ['Description', 'Area', 'Unit', 'Qty', 'Rate'];
  const modernColumnStyles = {
    0: { cellWidth: invoice.itemGstEnabled ? 55 : 60, halign: 'left' },
    1: { cellWidth: 25, halign: 'center' },
    2: { cellWidth: 20, halign: 'left' },
    3: { cellWidth: 15, halign: 'center' },
    4: { cellWidth: 28, halign: 'right' }
  };

  let modernColIndex = 5;
  if (invoice.itemGstEnabled) {
    modernHeaders.push('GST');
    modernColumnStyles[modernColIndex] = { cellWidth: 27, halign: 'center' };
    modernColIndex++;
  }

  modernHeaders.push('Amount');
  modernColumnStyles[modernColIndex] = { cellWidth: 30, halign: 'right' };

  const modernTableData = invoice.items.map(item => {
    const row = [
      item.description,
      item.measurementValue || '-',
      item.unit || '-',
      item.quantity.toString(),
      `Rs. ${parseFloat(item.rate || 0).toFixed(2)}`
    ];

    if (invoice.itemGstEnabled) {
      row.push(`${Math.round(item.gstRate || 0)}%\nRs. ${parseFloat(item.gstValue || 0).toFixed(2)}`);
    }

    row.push(`Rs. ${parseFloat(item.amount || 0).toFixed(2)}`);
    return row;
  });

  autoTable(doc, {
    startY: 100,
    head: [modernHeaders],
    body: modernTableData,
    theme: 'striped',
    headStyles: {
      fillColor: [59, 130, 246],
      fontSize: 10,
      fontStyle: 'bold',
      halign: 'center'
    },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    styles: {
      fontSize: 9,
      cellPadding: 3
    },
    columnStyles: modernColumnStyles
  });

  // Totals
  const finalY = doc.lastAutoTable.finalY + 10;
  
  // Totals box
  doc.setFillColor(245, 247, 250);
  doc.rect(pageWidth - 75, finalY, 60, invoice.gstEnabled ? 25 : 18, 'F');
  
  doc.setFontSize(10);
  doc.text('Subtotal:', pageWidth - 70, finalY + 7);
  doc.text(`Rs. ${parseFloat(invoice.subtotal || 0).toFixed(2)}`, pageWidth - 20, finalY + 7, { align: 'right' });

  if (invoice.gstEnabled) {
    doc.text(`GST (${invoice.gstPercentage}%):`, pageWidth - 70, finalY + 13);
    doc.text(`Rs. ${parseFloat(invoice.gstAmount || 0).toFixed(2)}`, pageWidth - 20, finalY + 13, { align: 'right' });
  }

  doc.setFont(undefined, 'bold');
  doc.setFontSize(12);
  doc.setTextColor(59, 130, 246);
  const totalY = invoice.gstEnabled ? finalY + 20 : finalY + 14;
  doc.text('Total:', pageWidth - 70, totalY);
  doc.text(`Rs. ${parseFloat(invoice.grandTotal || 0).toFixed(2)}`, pageWidth - 20, totalY, { align: 'right' });

  doc.setTextColor(0, 0, 0);
  doc.setFont(undefined, 'normal');
  doc.setFontSize(10);
  doc.text(`Payment: ${invoice.paymentMethod}`, 15, totalY);

  // Notes
  let modernContentY = totalY + 15;
  if (invoice.notes) {
    doc.setFontSize(9);
    doc.setFont(undefined, 'bold');
    doc.text('Notes:', 15, modernContentY);
    doc.setFont(undefined, 'normal');
    const notesLines = doc.splitTextToSize(invoice.notes, pageWidth - 30);
    doc.text(notesLines, 15, modernContentY + 5);
    modernContentY += 5 + (notesLines.length * 4) + 8;
  }

  // Terms & Conditions
  if (invoice.termsAndConditions) {
    doc.setFontSize(9);
    doc.setFont(undefined, 'bold');
    doc.text('Terms & Conditions:', 15, modernContentY);
    doc.setFont(undefined, 'normal');
    const termsLines = doc.splitTextToSize(invoice.termsAndConditions, pageWidth - 30);
    doc.text(termsLines, 15, modernContentY + 5);
    modernContentY += 5 + (termsLines.length * 4) + 8;
  }

  // Signature
  addSignature(doc, invoice, modernContentY);

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(128);
  doc.text('Thank you for your business!', pageWidth / 2, 280, { align: 'center' });

  doc.save(`${invoice.invoiceNumber}.pdf`);
};

// Minimal Template
const generateMinimalTemplate = (invoice) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;

  // Simple header
  doc.setFontSize(28);
  doc.setFont(undefined, 'bold');
  doc.text('INVOICE', 15, 20);

  // Invoice details
  doc.setFontSize(9);
  doc.setFont(undefined, 'normal');
  doc.text(`${invoice.invoiceNumber}`, 15, 28);
  doc.text(formatDate(invoice.date), 15, 33);
  let minimalY = 38;
  if (invoice.status === 'pending' && invoice.dueDate) {
    doc.setTextColor(220, 38, 38);
    doc.text(`Due: ${formatDate(invoice.dueDate)}`, 15, minimalY);
    doc.setTextColor(0, 0, 0);
  }

  // Company details (right side)
  doc.text(invoice.companyName || '', pageWidth - 15, 20, { align: 'right' });
  if (invoice.companyAddress) {
    const lines = invoice.companyAddress.split('\n');
    lines.forEach((line, i) => {
      doc.text(line, pageWidth - 15, 25 + (i * 4), { align: 'right' });
    });
  }

  // Client details
  doc.setFont(undefined, 'bold');
  doc.text('TO:', 15, 50);
  doc.setFont(undefined, 'normal');
  doc.text(invoice.clientName, 15, 55);
  if (invoice.clientAddress) {
    const lines = invoice.clientAddress.split('\n');
    lines.forEach((line, i) => doc.text(line, 15, 60 + (i * 4)));
  }

  // Line items - simple table with conditional GST column
  const minimalHeaders = ['Description', 'Area', 'Unit', 'Qty', 'Rate'];
  const minimalColumnStyles = {
    0: { cellWidth: invoice.itemGstEnabled ? 53 : 58, halign: 'left' },
    1: { cellWidth: 23, halign: 'center' },
    2: { cellWidth: 18, halign: 'left' },
    3: { cellWidth: 14, halign: 'center' },
    4: { cellWidth: 26, halign: 'right' }
  };

  let minimalColIndex = 5;
  if (invoice.itemGstEnabled) {
    minimalHeaders.push('GST');
    minimalColumnStyles[minimalColIndex] = { cellWidth: 25, halign: 'center' };
    minimalColIndex++;
  }

  minimalHeaders.push('Amount');
  minimalColumnStyles[minimalColIndex] = { cellWidth: 28, halign: 'right' };

  const minimalTableData = invoice.items.map(item => {
    const row = [
      item.description,
      item.measurementValue || '-',
      item.unit || '-',
      item.quantity.toString(),
      `Rs. ${parseFloat(item.rate || 0).toFixed(2)}`
    ];

    if (invoice.itemGstEnabled) {
      row.push(`${Math.round(item.gstRate || 0)}%\nRs. ${parseFloat(item.gstValue || 0).toFixed(2)}`);
    }

    row.push(`Rs. ${parseFloat(item.amount || 0).toFixed(2)}`);
    return row;
  });

  autoTable(doc, {
    startY: 80,
    head: [minimalHeaders],
    body: minimalTableData,
    theme: 'plain',
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      lineWidth: 0.5,
      lineColor: [0, 0, 0],
      halign: 'center'
    },
    styles: {
      fontSize: 9,
      lineWidth: 0.1,
      lineColor: [200, 200, 200],
      cellPadding: 3
    },
    columnStyles: minimalColumnStyles
  });

  // Totals
  const finalY = doc.lastAutoTable.finalY + 10;
  doc.setFont(undefined, 'normal');
  doc.setFontSize(9);

  doc.text('Subtotal', pageWidth - 70, finalY);
  doc.text(`Rs. ${parseFloat(invoice.subtotal || 0).toFixed(2)}`, pageWidth - 15, finalY, { align: 'right' });

  if (invoice.gstEnabled) {
    doc.text(`GST (${invoice.gstPercentage}%)`, pageWidth - 70, finalY + 5);
    doc.text(`Rs. ${parseFloat(invoice.gstAmount || 0).toFixed(2)}`, pageWidth - 15, finalY + 5, { align: 'right' });
  }

  // Draw line
  doc.setLineWidth(0.5);
  doc.line(pageWidth - 75, finalY + 8, pageWidth - 15, finalY + 8);

  doc.setFont(undefined, 'bold');
  doc.setFontSize(11);
  doc.text('TOTAL', pageWidth - 70, finalY + 14);
  doc.text(`Rs. ${parseFloat(invoice.grandTotal || 0).toFixed(2)}`, pageWidth - 15, finalY + 14, { align: 'right' });

  // Payment method
  doc.setFont(undefined, 'normal');
  doc.setFontSize(9);
  doc.text(`Payment: ${invoice.paymentMethod}`, 15, finalY + 14);

  // Notes
  let minimalContentY = finalY + 25;
  if (invoice.notes) {
    doc.setFontSize(8);
    doc.setFont(undefined, 'bold');
    doc.text('Notes:', 15, minimalContentY);
    doc.setFont(undefined, 'normal');
    const notesLines = doc.splitTextToSize(invoice.notes, pageWidth - 30);
    doc.text(notesLines, 15, minimalContentY + 5);
    minimalContentY += 5 + (notesLines.length * 3.5) + 8;
  }

  // Terms & Conditions
  if (invoice.termsAndConditions) {
    doc.setFontSize(8);
    doc.setFont(undefined, 'bold');
    doc.text('Terms & Conditions:', 15, minimalContentY);
    doc.setFont(undefined, 'normal');
    const termsLines = doc.splitTextToSize(invoice.termsAndConditions, pageWidth - 30);
    doc.text(termsLines, 15, minimalContentY + 5);
    minimalContentY += 5 + (termsLines.length * 3.5) + 8;
  }

  // Signature
  addSignature(doc, invoice, minimalContentY);

  doc.save(`${invoice.invoiceNumber}.pdf`);
};

// Professional Template
const generateProfessionalTemplate = (invoice) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;

  // Border
  doc.setLineWidth(1);
  doc.setDrawColor(59, 130, 246);
  doc.rect(10, 10, pageWidth - 20, 277);

  // Header section with border
  doc.setLineWidth(0.5);
  doc.line(15, 55, pageWidth - 15, 55);

  // Company logo and details
  if (invoice.companyLogo) {
    try {
      doc.addImage(invoice.companyLogo, 'PNG', 15, 15, 25, 25);
    } catch (e) {
      console.log('Could not add logo');
    }
  }

  doc.setFontSize(18);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(59, 130, 246);
  doc.text(invoice.companyName || 'Company Name', 45, 25);

  doc.setFontSize(8);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(0, 0, 0);
  if (invoice.companyAddress) {
    const lines = invoice.companyAddress.split('\n');
    lines.forEach((line, i) => doc.text(line, 45, 31 + (i * 4)));
  }
  const addrHeight = invoice.companyAddress ? invoice.companyAddress.split('\n').length * 4 : 0;
  if (invoice.companyPhone) doc.text(`Tel: ${invoice.companyPhone}`, 45, 35 + addrHeight);
  if (invoice.companyGST) doc.text(`GST: ${invoice.companyGST}`, 45, 39 + addrHeight);

  // Invoice title and details box
  const profBoxHeight = (invoice.status === 'pending' && invoice.dueDate) ? 40 : 35;
  doc.setFillColor(59, 130, 246);
  doc.rect(pageWidth - 70, 15, 55, profBoxHeight, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont(undefined, 'bold');
  doc.text('INVOICE', pageWidth - 42, 25, { align: 'center' });

  doc.setFontSize(8);
  doc.setFont(undefined, 'normal');
  doc.text(`No: ${invoice.invoiceNumber}`, pageWidth - 65, 33);
  doc.text(`Date: ${formatDate(invoice.date)}`, pageWidth - 65, 38);
  let profDueY = 43;
  if (invoice.status === 'pending' && invoice.dueDate) {
    doc.setTextColor(255, 200, 200);
    doc.text(`Due: ${formatDate(invoice.dueDate)}`, pageWidth - 65, profDueY);
    doc.setTextColor(255, 255, 255);
    profDueY += 5;
  }
  doc.text(`Status: ${invoice.status?.toUpperCase()}`, pageWidth - 65, profDueY);

  // Client details section
  doc.setTextColor(0, 0, 0);
  doc.setFillColor(245, 247, 250);
  doc.rect(15, 60, 85, 30, 'F');

  doc.setFontSize(10);
  doc.setFont(undefined, 'bold');
  doc.text('BILL TO:', 20, 67);

  doc.setFontSize(9);
  doc.setFont(undefined, 'normal');
  doc.text(invoice.clientName, 20, 73);
  if (invoice.clientAddress) {
    const lines = invoice.clientAddress.split('\n');
    lines.forEach((line, i) => doc.text(line, 20, 78 + (i * 4)));
  }

  // Line items table with conditional GST column
  const profHeaders = ['Description', 'Area', 'Unit', 'Qty', 'Rate'];
  const profColumnStyles = {
    0: { cellWidth: invoice.itemGstEnabled ? 53 : 58, halign: 'left' },
    1: { cellWidth: 23, halign: 'center' },
    2: { cellWidth: 18, halign: 'left' },
    3: { cellWidth: 14, halign: 'center' },
    4: { cellWidth: 26, halign: 'right' }
  };

  let profColIndex = 5;
  if (invoice.itemGstEnabled) {
    profHeaders.push('GST');
    profColumnStyles[profColIndex] = { cellWidth: 25, halign: 'center' };
    profColIndex++;
  }

  profHeaders.push('Amount');
  profColumnStyles[profColIndex] = { cellWidth: 28, halign: 'right' };

  const profTableData = invoice.items.map(item => {
    const row = [
      item.description,
      item.measurementValue || '-',
      item.unit || '-',
      item.quantity.toString(),
      `Rs. ${parseFloat(item.rate || 0).toFixed(2)}`
    ];

    if (invoice.itemGstEnabled) {
      row.push(`${Math.round(item.gstRate || 0)}%\nRs. ${parseFloat(item.gstValue || 0).toFixed(2)}`);
    }

    row.push(`Rs. ${parseFloat(item.amount || 0).toFixed(2)}`);
    return row;
  });

  autoTable(doc, {
    startY: 100,
    head: [profHeaders],
    body: profTableData,
    theme: 'grid',
    headStyles: {
      fillColor: [59, 130, 246],
      fontSize: 9,
      fontStyle: 'bold',
      halign: 'center'
    },
    styles: {
      fontSize: 8,
      lineColor: [200, 200, 200],
      lineWidth: 0.1,
      cellPadding: 3
    },
    columnStyles: profColumnStyles,
    margin: { left: 15, right: 15 }
  });

  // Totals section with border
  const finalY = doc.lastAutoTable.finalY + 10;

  doc.setFillColor(245, 247, 250);
  doc.rect(pageWidth - 80, finalY, 65, invoice.gstEnabled ? 28 : 20, 'F');
  doc.setDrawColor(200, 200, 200);
  doc.rect(pageWidth - 80, finalY, 65, invoice.gstEnabled ? 28 : 20);

  doc.setFontSize(9);
  doc.setFont(undefined, 'normal');
  doc.text('Subtotal:', pageWidth - 75, finalY + 8);
  doc.text(`Rs. ${parseFloat(invoice.subtotal || 0).toFixed(2)}`, pageWidth - 20, finalY + 8, { align: 'right' });

  if (invoice.gstEnabled) {
    doc.text(`GST (${invoice.gstPercentage}%):`, pageWidth - 75, finalY + 14);
    doc.text(`Rs. ${parseFloat(invoice.gstAmount || 0).toFixed(2)}`, pageWidth - 20, finalY + 14, { align: 'right' });
  }

  doc.setFont(undefined, 'bold');
  doc.setFontSize(11);
  doc.setTextColor(59, 130, 246);
  const totalY = invoice.gstEnabled ? finalY + 22 : finalY + 16;
  doc.text('TOTAL:', pageWidth - 75, totalY);
  doc.text(`Rs. ${parseFloat(invoice.grandTotal || 0).toFixed(2)}`, pageWidth - 20, totalY, { align: 'right' });

  // Payment method
  doc.setTextColor(0, 0, 0);
  doc.setFont(undefined, 'normal');
  doc.setFontSize(9);
  doc.text(`Payment Method: ${invoice.paymentMethod}`, 15, totalY);

  // Notes
  let profContentY = totalY + 15;
  if (invoice.notes) {
    doc.setFontSize(8);
    doc.setFont(undefined, 'bold');
    doc.text('Notes:', 15, profContentY);
    doc.setFont(undefined, 'normal');
    const notesLines = doc.splitTextToSize(invoice.notes, pageWidth - 30);
    doc.text(notesLines, 15, profContentY + 5);
    profContentY += 5 + (notesLines.length * 3.5) + 8;
  }

  // Terms & Conditions
  if (invoice.termsAndConditions) {
    doc.setFontSize(8);
    doc.setFont(undefined, 'bold');
    doc.text('Terms & Conditions:', 15, profContentY);
    doc.setFont(undefined, 'normal');
    const termsLines = doc.splitTextToSize(invoice.termsAndConditions, pageWidth - 30);
    doc.text(termsLines, 15, profContentY + 5);
    profContentY += 5 + (termsLines.length * 3.5) + 8;
  }

  // Signature
  addSignature(doc, invoice, profContentY);

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(128);
  doc.text('Thank you for your business!', pageWidth / 2, 275, { align: 'center' });

  doc.save(`${invoice.invoiceNumber}.pdf`);
};

// Helper function to add signature to PDF
const addSignature = (doc, invoice, yPosition) => {
  const signatureSettings = invoice.signatureSettings;
  if (!signatureSettings || signatureSettings.type === 'none') return;

  const pageWidth = doc.internal.pageSize.width;

  // Add signature label
  doc.setFontSize(9);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(100);
  doc.text('Authorized Signature:', pageWidth - 70, yPosition);

  if (signatureSettings.type === 'image' && signatureSettings.image && typeof signatureSettings.image === 'string' && signatureSettings.image.startsWith('data:image')) {
    try {
      // Add signature image
      doc.addImage(signatureSettings.image, 'PNG', pageWidth - 70, yPosition + 3, 50, 20);
    } catch (e) {
      console.warn('Could not add signature image:', e);
    }
  } else if (signatureSettings.type === 'text' && signatureSettings.text) {
    // Add text signature
    doc.setTextColor(0);
    const fontMap = {
      cursive: 'times',
      handwritten: 'times',
      formal: 'times',
      modern: 'helvetica'
    };
    doc.setFont(fontMap[signatureSettings.font] || 'times', 'italic');
    doc.setFontSize(16);
    doc.text(signatureSettings.text, pageWidth - 70, yPosition + 15);
  }

  // Add line under signature
  doc.setLineWidth(0.5);
  doc.setDrawColor(150);
  doc.line(pageWidth - 70, yPosition + 25, pageWidth - 20, yPosition + 25);
};

// Corporate Blue Template - Modern design with navy header and yellow accents
const generateCorporateTemplate = (invoice) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;

  // Define colors
  const royalBlue = [41, 57, 141]; // #29398D - Royal blue from reference
  const yellow = [255, 193, 7]; // #FFC107 - Yellow accent
  const lightGray = [245, 245, 245]; // #F5F5F5 - Light background

  // ===== NAVY BLUE HEADER SECTION (Full width, ~55px height) =====
  doc.setFillColor(royalBlue[0], royalBlue[1], royalBlue[2]);
  doc.rect(0, 0, pageWidth, 55, 'F');

  // ===== COMPANY LOGO (Left side, white background box) =====
  if (invoice.companyLogo) {
    // White box for logo
    doc.setFillColor(255, 255, 255);
    doc.rect(15, 15, 25, 25, 'F');
    // Add logo image
    try {
      addImageToPDF(doc, invoice.companyLogo, 16, 16, 23, 23);
    } catch (error) {
      console.error('Error adding logo to PDF:', error);
      // Fallback to placeholder if logo fails
      doc.setFillColor(royalBlue[0], royalBlue[1], royalBlue[2]);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(royalBlue[0], royalBlue[1], royalBlue[2]);
      doc.text('LOGO', 27.5, 30, { align: 'center' });
    }
  } else {
    // White box with placeholder
    doc.setFillColor(255, 255, 255);
    doc.rect(15, 15, 25, 25, 'F');
    doc.setFillColor(royalBlue[0], royalBlue[1], royalBlue[2]);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(royalBlue[0], royalBlue[1], royalBlue[2]);
    doc.text('LOGO', 27.5, 30, { align: 'center' });
  }

  // ===== COMPANY INFORMATION (Left side, WHITE text for visibility) =====
  doc.setTextColor(255, 255, 255); // WHITE text on royal blue background
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(invoice.companyName || 'VBM Interior', 45, 24);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');

  // Company address, phone, email - ALL IN WHITE for visibility
  const companyAddress = invoice.companyAddress?.split('\n')[0] || '61';
  doc.text(companyAddress, 45, 31);

  const companyAddress2 = invoice.companyAddress?.split('\n')[1] || 'Kamarchi, Amman Sannathi Street';
  doc.text(companyAddress2, 45, 36);

  doc.text(`Phone: ${invoice.companyPhone || '7200287593'}`, 45, 42);
  doc.text(`Email: ${invoice.companyEmail || 'abc@gmail.com'}`, 45, 48);

  // ===== "INVOICE" TITLE (Right side, large yellow text) =====
  doc.setFontSize(32);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(yellow[0], yellow[1], yellow[2]);
  doc.text('INVOICE', pageWidth - 15, 25, { align: 'right' });

  // ===== INVOICE NUMBER (Right side, below INVOICE title) =====
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(255, 255, 255);
  doc.text(`Invoice No: #${invoice.invoiceNumber || 'INV001'}`, pageWidth - 15, 33, { align: 'right' });

  // ===== DATE (Right side) =====
  doc.text(`Date: ${formatDate(invoice.invoiceDate) || '12/10/2024'}`, pageWidth - 15, 39, { align: 'right' });

  // ===== DUE DATE (Right side, conditional - only for pending status) =====
  let corpStatusY = 42;
  if (invoice.status === 'pending' && invoice.dueDate) {
    doc.setTextColor(255, 200, 200); // Light red on navy blue background
    doc.text(`Due: ${formatDate(invoice.dueDate)}`, pageWidth - 15, 44, { align: 'right' });
    doc.setTextColor(255, 255, 255);
    corpStatusY = 47; // Push status badge down
  }

  // ===== STATUS BADGE (Right side, yellow rounded rectangle) =====
  const status = invoice.status || 'PENDING';
  doc.setFillColor(yellow[0], yellow[1], yellow[2]);
  doc.roundedRect(pageWidth - 40, corpStatusY, 25, 6, 2, 2, 'F');
  doc.setTextColor(royalBlue[0], royalBlue[1], royalBlue[2]);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.text(status, pageWidth - 27.5, corpStatusY + 4, { align: 'center' });

  // ===== BILL TO SECTION (White background area) =====
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('BILL TO:', 15, 68);

  // Client name
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.clientName || 'fhdfgh', 15, 75);

  // Client designation/address
  doc.setFontSize(9);
  doc.text(invoice.clientDesignation || invoice.clientAddress?.split('\n')[0] || 'dfhdfg', 15, 81);

  // ===== LINE ITEMS TABLE =====
  // Prepare table data with conditional GST column
  const corpHeaders = ['Description', 'Area', 'Unit', 'Qty', 'Rate'];
  const corpColumnStyles = {
    0: { cellWidth: invoice.itemGstEnabled ? 45 : 50, halign: 'left' },
    1: { cellWidth: 32, halign: 'center' },
    2: { cellWidth: 18, halign: 'center' },
    3: { cellWidth: 15, halign: 'center' },
    4: { cellWidth: 28, halign: 'right' }
  };

  let corpColIndex = 5;
  if (invoice.itemGstEnabled) {
    corpHeaders.push('GST');
    corpColumnStyles[corpColIndex] = { cellWidth: 30, halign: 'center' };
    corpColIndex++;
  }

  corpHeaders.push('Amount');
  corpColumnStyles[corpColIndex] = { cellWidth: 35, halign: 'right' };

  const corpTableData = invoice.items.map(item => {
    const row = [
      item.description || '',
      item.measurementValue || '-',
      item.unit || '-',
      item.quantity?.toString() || '0',
      `₹${parseFloat(item.rate || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    ];

    if (invoice.itemGstEnabled) {
      row.push(`${Math.round(item.gstRate || 0)}%\n₹${parseFloat(item.gstValue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    }

    row.push(`₹${parseFloat(item.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    return row;
  });

  autoTable(doc, {
    startY: 95,
    head: [corpHeaders],
    body: corpTableData,
    theme: 'grid',
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: royalBlue,
      fontSize: 9,
      fontStyle: 'bold',
      halign: 'left',
      cellPadding: 3,
      lineColor: [200, 200, 200],
      lineWidth: 0.5
    },
    bodyStyles: {
      fontSize: 9,
      textColor: [0, 0, 0],
      cellPadding: 3
    },
    styles: {
      lineColor: [200, 200, 200],
      lineWidth: 0.5,
      font: 'helvetica'
    },
    columnStyles: corpColumnStyles,
    alternateRowStyles: {
      fillColor: [255, 255, 255]
    },
    margin: { left: 15, right: 15 }
  });

  const finalY = doc.lastAutoTable.finalY + 10;

  // ===== NAVY BLUE FOOTER SECTION =====
  const footerY = finalY;
  doc.setFillColor(royalBlue[0], royalBlue[1], royalBlue[2]);
  doc.rect(0, footerY, pageWidth, 50, 'F');

  // ===== SUBTOTAL (Left side in footer, white text) =====
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Subtotal:', 15, footerY + 10);
  doc.text(`₹${parseFloat(invoice.subtotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, pageWidth - 15, footerY + 10, { align: 'right' });

  // ===== GST (Left side in footer, white text) =====
  const gstLabel = invoice.gstEnabled ? `GST (${invoice.gstPercentage || 18}%):` : 'GST (18%):';
  doc.text(gstLabel, 15, footerY + 18);
  doc.text(`₹${parseFloat(invoice.gstAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, pageWidth - 15, footerY + 18, { align: 'right' });

  // ===== GRAND TOTAL BOX (White background, centered) =====
  const totalBoxY = footerY + 25;
  const totalBoxWidth = pageWidth - 30;

  doc.setFillColor(255, 255, 255);
  doc.roundedRect(15, totalBoxY, totalBoxWidth, 15, 2, 2, 'F');

  // Grand Total text (royal blue)
  doc.setTextColor(royalBlue[0], royalBlue[1], royalBlue[2]);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Grand Total:', 20, totalBoxY + 10);

  // Grand Total amount (royal blue, right-aligned)
  doc.text(`₹${parseFloat(invoice.grandTotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, pageWidth - 20, totalBoxY + 10, { align: 'right' });

  // ===== NOTES AND TERMS SECTION =====
  let contentY = footerY + 50;

  // Reset text color to black for content
  doc.setTextColor(0, 0, 0);

  // Notes
  if (invoice.notes) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('Notes:', 15, contentY);
    doc.setFont('helvetica', 'normal');
    const notesLines = doc.splitTextToSize(invoice.notes, pageWidth - 30);
    doc.text(notesLines, 15, contentY + 5);
    contentY += 5 + (notesLines.length * 4) + 8;
  }

  // Terms & Conditions
  if (invoice.termsAndConditions) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('Terms & Conditions:', 15, contentY);
    doc.setFont('helvetica', 'normal');
    const termsLines = doc.splitTextToSize(invoice.termsAndConditions, pageWidth - 30);
    doc.text(termsLines, 15, contentY + 5);
    contentY += 5 + (termsLines.length * 4) + 8;
  }

  // Signature
  addSignature(doc, invoice, contentY);

  return doc;
};

