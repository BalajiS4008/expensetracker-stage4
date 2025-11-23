import Dexie from 'dexie';

// Initialize Dexie database
export const db = new Dexie('ConstructionBillingDB');

// Define database schema
db.version(3).stores({
  // Users table
  users: '++id, username, email, role, firebaseUid, synced, lastUpdated',

  // Projects table
  projects: '++id, userId, name, status, customerId, synced, lastUpdated',

  // Invoices table
  invoices: '++id, userId, projectId, invoiceNumber, status, synced, lastUpdated',

  // Quotations table
  quotations: '++id, userId, quotationNumber, status, synced, lastUpdated',

  // Payments In table
  paymentsIn: '++id, userId, projectId, partyId, date, synced, lastUpdated',

  // Payments Out table
  paymentsOut: '++id, userId, projectId, partyId, date, synced, lastUpdated',

  // Departments table
  departments: '++id, userId, projectId, name, synced, lastUpdated',

  // Parties table (Customers and Suppliers) - Enhanced with new fields
  parties: '++id, userId, type, name, phone, alternateNumber, email, synced, lastUpdated',

  // Settings table (one record per user)
  settings: '++id, userId, synced, lastUpdated',

  // Signature Settings table (one record per user)
  signatureSettings: '++id, userId, type, synced, lastUpdated',

  // Sync metadata table (tracks sync status)
  syncMetadata: '++id, userId, tableName, recordId, lastSyncedAt, syncStatus'
});

// Upgrade to version 4 - Add Supplier Transactions table
db.version(4).stores({
  // Users table
  users: '++id, username, email, role, firebaseUid, synced, lastUpdated',

  // Projects table
  projects: '++id, userId, name, status, customerId, synced, lastUpdated',

  // Invoices table
  invoices: '++id, userId, projectId, invoiceNumber, status, synced, lastUpdated',

  // Quotations table
  quotations: '++id, userId, quotationNumber, status, synced, lastUpdated',

  // Payments In table
  paymentsIn: '++id, userId, projectId, partyId, date, synced, lastUpdated',

  // Payments Out table - Enhanced with supplier references
  paymentsOut: '++id, userId, projectId, partyId, supplierId, supplierTransactionId, date, synced, lastUpdated',

  // Departments table
  departments: '++id, userId, projectId, name, synced, lastUpdated',

  // Parties table (Customers and Suppliers)
  parties: '++id, userId, type, name, phone, alternateNumber, email, synced, lastUpdated',

  // Settings table (one record per user)
  settings: '++id, userId, synced, lastUpdated',

  // Signature Settings table (one record per user)
  signatureSettings: '++id, userId, type, synced, lastUpdated',

  // Sync metadata table (tracks sync status)
  syncMetadata: '++id, userId, tableName, recordId, lastSyncedAt, syncStatus',

  // NEW: Supplier Transactions table
  supplierTransactions: '++id, userId, supplierId, projectId, type, date, paymentOutId, synced, lastUpdated'
});

// Upgrade to version 5 - Add defaultProjectId to parties table, remove shippingAddress
db.version(5).stores({
  // Users table
  users: '++id, username, email, role, firebaseUid, synced, lastUpdated',

  // Projects table
  projects: '++id, userId, name, status, customerId, synced, lastUpdated',

  // Invoices table
  invoices: '++id, userId, projectId, invoiceNumber, status, synced, lastUpdated',

  // Quotations table
  quotations: '++id, userId, quotationNumber, status, synced, lastUpdated',

  // Payments In table
  paymentsIn: '++id, userId, projectId, partyId, date, synced, lastUpdated',

  // Payments Out table - Enhanced with supplier references
  paymentsOut: '++id, userId, projectId, partyId, supplierId, supplierTransactionId, date, synced, lastUpdated',

  // Departments table
  departments: '++id, userId, projectId, name, synced, lastUpdated',

  // Parties table (Customers and Suppliers) - Added defaultProjectId for suppliers
  parties: '++id, userId, type, name, phone, alternateNumber, email, defaultProjectId, synced, lastUpdated',

  // Settings table (one record per user)
  settings: '++id, userId, synced, lastUpdated',

  // Signature Settings table (one record per user)
  signatureSettings: '++id, userId, type, synced, lastUpdated',

  // Sync metadata table (tracks sync status)
  syncMetadata: '++id, userId, tableName, recordId, lastSyncedAt, syncStatus',

  // Supplier Transactions table
  supplierTransactions: '++id, userId, supplierId, projectId, type, date, paymentOutId, synced, lastUpdated'
}).upgrade(async (trans) => {
  // Migration: Remove shippingAddress field from existing parties
  const parties = await trans.table('parties').toArray();
  for (const party of parties) {
    const updates = {
      defaultProjectId: null // Initialize with null
    };

    // Remove shippingAddress if it exists
    if (party.shippingAddress !== undefined) {
      updates.shippingAddress = undefined;
    }

    await trans.table('parties').update(party.id, updates);
  }
});

// Upgrade to version 6 - Migrate old 'credit'/'debit' transactions to 'purchase'/'payment'
db.version(6).stores({
  // Users table
  users: '++id, username, email, role, firebaseUid, synced, lastUpdated',

  // Projects table
  projects: '++id, userId, name, status, customerId, synced, lastUpdated',

  // Invoices table
  invoices: '++id, userId, projectId, invoiceNumber, status, synced, lastUpdated',

  // Quotations table
  quotations: '++id, userId, quotationNumber, status, synced, lastUpdated',

  // Payments In table
  paymentsIn: '++id, userId, projectId, partyId, date, synced, lastUpdated',

  // Payments Out table - Enhanced with supplier references
  paymentsOut: '++id, userId, projectId, partyId, supplierId, supplierTransactionId, date, synced, lastUpdated',

  // Departments table
  departments: '++id, userId, projectId, name, synced, lastUpdated',

  // Parties table (Customers and Suppliers) - Added defaultProjectId for suppliers
  parties: '++id, userId, type, name, phone, alternateNumber, email, defaultProjectId, synced, lastUpdated',

  // Settings table (one record per user)
  settings: '++id, userId, synced, lastUpdated',

  // Signature Settings table (one record per user)
  signatureSettings: '++id, userId, type, synced, lastUpdated',

  // Sync metadata table (tracks sync status)
  syncMetadata: '++id, userId, tableName, recordId, lastSyncedAt, syncStatus',

  // Supplier Transactions table
  supplierTransactions: '++id, userId, supplierId, projectId, type, date, paymentOutId, synced, lastUpdated'
}).upgrade(async (trans) => {
  // Migration: Convert old 'credit'/'debit' transactions to 'purchase'/'payment'
  const supplierTransactions = await trans.table('supplierTransactions').toArray();

  for (const transaction of supplierTransactions) {
    const updates = {};

    // Convert old terminology to new terminology
    if (transaction.type === 'credit') {
      updates.type = 'purchase'; // Credit = Material purchased on credit (we owe supplier)
    } else if (transaction.type === 'debit') {
      updates.type = 'payment'; // Debit = Payment made to supplier (reduces what we owe)
    }

    // Only update if there are changes
    if (Object.keys(updates).length > 0) {
      await trans.table('supplierTransactions').update(transaction.id, updates);
    }
  }
});

// Upgrade to version 7 - Add Subscription and Device Tracking
db.version(7).stores({
  // Users table - Enhanced with subscription fields
  users: '++id, username, email, role, firebaseUid, subscriptionTier, subscriptionStatus, synced, lastUpdated',

  // Projects table
  projects: '++id, userId, name, status, customerId, synced, lastUpdated',

  // Invoices table
  invoices: '++id, userId, projectId, invoiceNumber, status, synced, lastUpdated',

  // Quotations table
  quotations: '++id, userId, quotationNumber, status, synced, lastUpdated',

  // Payments In table
  paymentsIn: '++id, userId, projectId, partyId, date, synced, lastUpdated',

  // Payments Out table - Enhanced with supplier references
  paymentsOut: '++id, userId, projectId, partyId, supplierId, supplierTransactionId, date, synced, lastUpdated',

  // Departments table
  departments: '++id, userId, projectId, name, synced, lastUpdated',

  // Parties table (Customers and Suppliers) - Added defaultProjectId for suppliers
  parties: '++id, userId, type, name, phone, alternateNumber, email, defaultProjectId, synced, lastUpdated',

  // Settings table (one record per user)
  settings: '++id, userId, synced, lastUpdated',

  // Signature Settings table (one record per user)
  signatureSettings: '++id, userId, type, synced, lastUpdated',

  // Sync metadata table (tracks sync status)
  syncMetadata: '++id, userId, tableName, recordId, lastSyncedAt, syncStatus',

  // Supplier Transactions table
  supplierTransactions: '++id, userId, supplierId, projectId, type, date, paymentOutId, synced, lastUpdated',

  // NEW: Subscriptions table (one record per organization/account)
  subscriptions: '++id, organizationId, tier, status, billingCycle, startDate, endDate, userLimit, deviceLimit, projectLimit, storageLimit, synced, lastUpdated',

  // NEW: Devices table (tracks user devices)
  devices: '++id, userId, deviceId, deviceName, deviceType, browser, os, lastActive, synced, lastUpdated',

  // NEW: License Keys table
  licenseKeys: '++id, organizationId, key, tier, status, activatedAt, expiresAt, maxUsers, maxDevices, synced, lastUpdated'
}).upgrade(async (trans) => {
  // Migration: Add default subscription tier to existing users
  const users = await trans.table('users').toArray();

  for (const user of users) {
    const updates = {
      subscriptionTier: user.subscriptionTier || 'starter',
      subscriptionStatus: user.subscriptionStatus || 'active'
    };

    await trans.table('users').update(user.id, updates);
  }
});

// Helper function to add synced and lastUpdated fields to records
export const addSyncFields = (record) => ({
  ...record,
  synced: false,
  lastUpdated: new Date().toISOString()
});

// Helper function to mark record as synced
export const markAsSynced = async (tableName, id) => {
  await db[tableName].update(id, {
    synced: true,
    lastUpdated: new Date().toISOString()
  });
};

// Helper function to get unsynced records
export const getUnsyncedRecords = async (tableName, userId) => {
  return await db[tableName]
    .where({ userId, synced: false })
    .toArray();
};

// Helper function to get all records for a user
// If userId is null or 'admin', returns all records (for admin users)
export const getUserRecords = async (tableName, userId, isAdmin = false) => {
  if (isAdmin || !userId) {
    // Admin users get all records
    return await db[tableName].toArray();
  }
  // Regular users get only their records
  return await db[tableName]
    .where({ userId })
    .toArray();
};

// CRUD Operations for Users
export const addUser = async (userData) => {
  const user = addSyncFields(userData);
  const id = await db.users.add(user);
  return { ...user, id };
};

export const getUsers = async () => {
  return await db.users.toArray();
};

export const getUserByUsername = async (username) => {
  return await db.users.where({ username }).first();
};

export const getUserByFirebaseUid = async (firebaseUid) => {
  return await db.users.where({ firebaseUid }).first();
};

export const updateUser = async (id, updates) => {
  await db.users.update(id, {
    ...updates,
    synced: false,
    lastUpdated: new Date().toISOString()
  });
};

export const deleteUser = async (id) => {
  await db.users.delete(id);
};

// CRUD Operations for Projects
export const addProject = async (projectData, userId) => {
  const project = addSyncFields({ ...projectData, userId });
  const id = await db.projects.add(project);
  return { ...project, id };
};

export const getProjects = async (userId, isAdmin = false) => {
  return await getUserRecords('projects', userId, isAdmin);
};

export const getProjectById = async (id) => {
  return await db.projects.get(id);
};

export const updateProject = async (id, updates) => {
  await db.projects.update(id, {
    ...updates,
    synced: false,
    lastUpdated: new Date().toISOString()
  });
};

export const deleteProject = async (id) => {
  await db.projects.delete(id);
};

// CRUD Operations for Invoices
export const addInvoice = async (invoiceData, userId) => {
  const invoice = addSyncFields({ ...invoiceData, userId });
  const id = await db.invoices.add(invoice);
  return { ...invoice, id };
};

export const getInvoices = async (userId, isAdmin = false) => {
  return await getUserRecords('invoices', userId, isAdmin);
};

export const getInvoiceById = async (id) => {
  return await db.invoices.get(id);
};

export const updateInvoice = async (id, updates) => {
  await db.invoices.update(id, {
    ...updates,
    synced: false,
    lastUpdated: new Date().toISOString()
  });
};

export const deleteInvoice = async (id) => {
  await db.invoices.delete(id);
};

// CRUD Operations for Quotations
export const addQuotation = async (quotationData, userId) => {
  const quotation = addSyncFields({ ...quotationData, userId });
  const id = await db.quotations.add(quotation);
  return { ...quotation, id };
};

export const getQuotations = async (userId, isAdmin = false) => {
  return await getUserRecords('quotations', userId, isAdmin);
};

export const getQuotationById = async (id) => {
  return await db.quotations.get(id);
};

export const updateQuotation = async (id, updates) => {
  await db.quotations.update(id, {
    ...updates,
    synced: false,
    lastUpdated: new Date().toISOString()
  });
};

export const deleteQuotation = async (id) => {
  await db.quotations.delete(id);
};

// CRUD Operations for Payments In
export const addPaymentIn = async (paymentData, userId) => {
  const payment = addSyncFields({ ...paymentData, userId });
  const id = await db.paymentsIn.add(payment);
  return { ...payment, id };
};

export const getPaymentsIn = async (userId, isAdmin = false) => {
  return await getUserRecords('paymentsIn', userId, isAdmin);
};

export const updatePaymentIn = async (id, updates) => {
  await db.paymentsIn.update(id, {
    ...updates,
    synced: false,
    lastUpdated: new Date().toISOString()
  });
};

export const deletePaymentIn = async (id) => {
  await db.paymentsIn.delete(id);
};

// CRUD Operations for Payments Out
export const addPaymentOut = async (paymentData, userId) => {
  const payment = addSyncFields({ ...paymentData, userId });
  const id = await db.paymentsOut.add(payment);
  return { ...payment, id };
};

export const getPaymentsOut = async (userId, isAdmin = false) => {
  return await getUserRecords('paymentsOut', userId, isAdmin);
};

export const updatePaymentOut = async (id, updates) => {
  await db.paymentsOut.update(id, {
    ...updates,
    synced: false,
    lastUpdated: new Date().toISOString()
  });
};

export const deletePaymentOut = async (id) => {
  await db.paymentsOut.delete(id);
};

// CRUD Operations for Departments
export const addDepartment = async (departmentData, userId) => {
  const department = addSyncFields({ ...departmentData, userId });
  const id = await db.departments.add(department);
  return { ...department, id };
};

export const getDepartments = async (userId, projectId = null, isAdmin = false) => {
  if (isAdmin) {
    // Admin gets all departments
    if (projectId) {
      return await db.departments.where({ projectId }).toArray();
    }
    return await db.departments.toArray();
  }

  if (projectId) {
    return await db.departments.where({ userId, projectId }).toArray();
  }
  return await getUserRecords('departments', userId, isAdmin);
};

export const updateDepartment = async (id, updates) => {
  await db.departments.update(id, {
    ...updates,
    synced: false,
    lastUpdated: new Date().toISOString()
  });
};

export const deleteDepartment = async (id) => {
  await db.departments.delete(id);
};

// CRUD Operations for Settings
export const saveSettings = async (settingsData, userId) => {
  const existing = await db.settings.where({ userId }).first();
  
  if (existing) {
    await db.settings.update(existing.id, {
      ...settingsData,
      userId,
      synced: false,
      lastUpdated: new Date().toISOString()
    });
    return { ...settingsData, id: existing.id, userId };
  } else {
    const settings = addSyncFields({ ...settingsData, userId });
    const id = await db.settings.add(settings);
    return { ...settings, id };
  }
};

export const getSettings = async (userId, isAdmin = false) => {
  if (isAdmin) {
    // Admin gets their own settings, or first available settings
    const adminSettings = await db.settings.where({ userId }).first();
    if (adminSettings) return adminSettings;
    return await db.settings.toArray().then(settings => settings[0]);
  }
  return await db.settings.where({ userId }).first();
};

// CRUD Operations for Signature Settings
export const saveSignatureSettings = async (signatureData, userId) => {
  const existing = await db.signatureSettings.where({ userId }).first();
  
  if (existing) {
    await db.signatureSettings.update(existing.id, {
      ...signatureData,
      userId,
      synced: false,
      lastUpdated: new Date().toISOString()
    });
    return { ...signatureData, id: existing.id, userId };
  } else {
    const signature = addSyncFields({ ...signatureData, userId });
    const id = await db.signatureSettings.add(signature);
    return { ...signature, id };
  }
};

export const getSignatureSettings = async (userId) => {
  return await db.signatureSettings.where({ userId }).first();
};

// CRUD Operations for Parties (Customers and Suppliers)
export const addParty = async (partyData, userId) => {
  const party = addSyncFields({ ...partyData, userId });
  const id = await db.parties.add(party);
  return { ...party, id };
};

export const getParties = async (userId, isAdmin = false) => {
  return await getUserRecords('parties', userId, isAdmin);
};

export const getPartyById = async (id) => {
  return await db.parties.get(id);
};

export const getPartiesByType = async (userId, type, isAdmin = false) => {
  const allParties = await getUserRecords('parties', userId, isAdmin);
  return allParties.filter(party => party.type === type || party.type === 'both');
};

export const updateParty = async (id, updates) => {
  await db.parties.update(id, {
    ...updates,
    synced: false,
    lastUpdated: new Date().toISOString()
  });
};

export const deleteParty = async (id) => {
  await db.parties.delete(id);
};

// CRUD Operations for Subscriptions
export const addSubscription = async (subscriptionData) => {
  const subscription = addSyncFields(subscriptionData);
  const id = await db.subscriptions.add(subscription);
  return { ...subscription, id };
};

export const getSubscriptionByOrganizationId = async (organizationId) => {
  return await db.subscriptions.where({ organizationId }).first();
};

export const updateSubscription = async (id, updates) => {
  await db.subscriptions.update(id, {
    ...updates,
    synced: false,
    lastUpdated: new Date().toISOString()
  });
};

export const deleteSubscription = async (id) => {
  await db.subscriptions.delete(id);
};

// CRUD Operations for Devices
export const addDevice = async (deviceData) => {
  const device = addSyncFields(deviceData);
  const id = await db.devices.add(device);
  return { ...device, id };
};

export const getDevicesByUserId = async (userId) => {
  return await db.devices.where({ userId }).toArray();
};

export const getDeviceByDeviceId = async (deviceId) => {
  return await db.devices.where({ deviceId }).first();
};

export const updateDevice = async (id, updates) => {
  await db.devices.update(id, {
    ...updates,
    synced: false,
    lastUpdated: new Date().toISOString()
  });
};

export const deleteDevice = async (id) => {
  await db.devices.delete(id);
};

export const updateDeviceLastActive = async (deviceId) => {
  const device = await getDeviceByDeviceId(deviceId);
  if (device) {
    await updateDevice(device.id, {
      lastActive: new Date().toISOString()
    });
  }
};

// CRUD Operations for License Keys
export const addLicenseKey = async (licenseData) => {
  const license = addSyncFields(licenseData);
  const id = await db.licenseKeys.add(license);
  return { ...license, id };
};

export const getLicenseKeyByKey = async (key) => {
  return await db.licenseKeys.where({ key }).first();
};

export const getLicenseKeysByOrganizationId = async (organizationId) => {
  return await db.licenseKeys.where({ organizationId }).toArray();
};

export const updateLicenseKey = async (id, updates) => {
  await db.licenseKeys.update(id, {
    ...updates,
    synced: false,
    lastUpdated: new Date().toISOString()
  });
};

export const deleteLicenseKey = async (id) => {
  await db.licenseKeys.delete(id);
};

// CRUD Operations for Supplier Transactions
export const addSupplierTransaction = async (transactionData, userId) => {
  const transaction = addSyncFields({ ...transactionData, userId });
  const id = await db.supplierTransactions.add(transaction);
  return { ...transaction, id };
};

export const getSupplierTransactions = async (userId, isAdmin = false) => {
  return await getUserRecords('supplierTransactions', userId, isAdmin);
};

export const getSupplierTransactionById = async (id) => {
  return await db.supplierTransactions.get(id);
};

export const getSupplierTransactionsBySupplier = async (supplierId) => {
  return await db.supplierTransactions.where({ supplierId }).toArray();
};

export const getSupplierTransactionsByProject = async (projectId) => {
  return await db.supplierTransactions.where({ projectId }).toArray();
};

export const getSupplierTransactionsBySupplierAndProject = async (supplierId, projectId) => {
  return await db.supplierTransactions.where({ supplierId, projectId }).toArray();
};

export const updateSupplierTransaction = async (id, updates) => {
  await db.supplierTransactions.update(id, {
    ...updates,
    synced: false,
    lastUpdated: new Date().toISOString()
  });
};

export const deleteSupplierTransaction = async (id) => {
  await db.supplierTransactions.delete(id);
};

export const deleteSupplierTransactionsByProject = async (projectId) => {
  const transactions = await db.supplierTransactions.where({ projectId }).toArray();
  const ids = transactions.map(t => t.id);
  await db.supplierTransactions.bulkDelete(ids);
  return transactions.length;
};

// Clear all data (for testing/reset)
export const clearAllData = async () => {
  await db.users.clear();
  await db.projects.clear();
  await db.invoices.clear();
  await db.quotations.clear();
  await db.paymentsIn.clear();
  await db.paymentsOut.clear();
  await db.departments.clear();
  await db.parties.clear();
  await db.settings.clear();
  await db.signatureSettings.clear();
  await db.syncMetadata.clear();
  await db.supplierTransactions.clear();
};

export default db;

