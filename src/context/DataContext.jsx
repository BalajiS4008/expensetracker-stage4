import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { loadData, saveData, loadDataFromDexie, generateId, getDefaultProject, getCurrentProject, saveCurrentProjectId, getCurrentProjectId } from '../utils/dataManager';
import { useAuth } from './AuthContext';
import db, {
  addProject as addDexieProject,
  updateProject as updateDexieProject,
  deleteProject as deleteDexieProject,
  addInvoice as addDexieInvoice,
  updateInvoice as updateDexieInvoice,
  deleteInvoice as deleteDexieInvoice,
  addQuotation as addDexieQuotation,
  updateQuotation as updateDexieQuotation,
  deleteQuotation as deleteDexieQuotation,
  addPaymentIn as addDexiePaymentIn,
  updatePaymentIn as updateDexiePaymentIn,
  deletePaymentIn as deleteDexiePaymentIn,
  addPaymentOut as addDexiePaymentOut,
  updatePaymentOut as updateDexiePaymentOut,
  deletePaymentOut as deleteDexiePaymentOut,
  addDepartment as addDexieDepartment,
  updateDepartment as updateDexieDepartment,
  deleteDepartment as deleteDexieDepartment,
  addParty as addDexieParty,
  updateParty as updateDexieParty,
  deleteParty as deleteDexieParty,
  getParties as getDexieParties,
  getPartiesByType as getDexiePartiesByType,
  saveSettings as saveDexieSettings,
  addUser as addDexieUser,
  updateUser as updateDexieUser,
  deleteUser as deleteDexieUser,
  addSupplierTransaction as addDexieSupplierTransaction,
  updateSupplierTransaction as updateDexieSupplierTransaction,
  deleteSupplierTransaction as deleteDexieSupplierTransaction,
  getSupplierTransactions as getDexieSupplierTransactions,
  getSupplierTransactionsBySupplier as getDexieSupplierTransactionsBySupplier,
  getSupplierTransactionsByProject as getDexieSupplierTransactionsByProject,
  getSupplierTransactionsBySupplierAndProject as getDexieSupplierTransactionsBySupplierAndProject,
  deleteSupplierTransactionsByProject as deleteDexieSupplierTransactionsByProject
} from '../db/dexieDB';

const DataContext = createContext(null);

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

export const DataProvider = ({ children }) => {
  const { user, firebaseUser } = useAuth();
  const [data, setData] = useState(loadData());
  const [loading, setLoading] = useState(true);
  const [dexieLoaded, setDexieLoaded] = useState(false);

  // Load data from Dexie when user is authenticated
  useEffect(() => {
    const loadDexieData = async () => {
      if (user && user.id) {
        setLoading(true);
        try {
          console.log('🔄 Loading data for user:', { id: user.id, username: user.username, role: user.role });
          const dexieData = await loadDataFromDexie(user.id, user.role);
          setData(dexieData);
          setDexieLoaded(true);
          console.log('✅ Data loaded successfully');
        } catch (error) {
          console.error('❌ Error loading Dexie data:', error);
          // Fallback to localStorage
          setData(loadData());
        } finally {
          setLoading(false);
        }
      } else {
        // No user, use localStorage
        setData(loadData());
        setLoading(false);
      }
    };

    loadDexieData();
  }, [user?.id, user?.role]);

  // Get current project
  const currentProject = useMemo(() => {
    if (!data.projects || data.projects.length === 0) return null;
    const projectId = data.currentProjectId || getCurrentProjectId();
    return data.projects.find(p => p.id === projectId) || data.projects[0];
  }, [data.projects, data.currentProjectId]);

  // Auto-save to localStorage for backward compatibility
  useEffect(() => {
    if (!loading && dexieLoaded) {
      saveData(data);
    }
  }, [data, loading, dexieLoaded]);

  // Projects
  const addProject = async (name, totalCommittedAmount, description = '', milestones = []) => {
    const newProject = getDefaultProject(name, totalCommittedAmount);
    newProject.description = description;
    newProject.milestones = milestones;
    newProject.userId = user?.id;
    newProject.synced = false;
    newProject.lastUpdated = new Date().toISOString();

    try {
      // Add to Dexie
      await addDexieProject(newProject, user?.id);

      // Update local state
      setData(prev => ({
        ...prev,
        projects: [...prev.projects, newProject],
        currentProjectId: newProject.id
      }));

      saveCurrentProjectId(newProject.id);
      return newProject;
    } catch (error) {
      console.error('Error adding project:', error);
      return null;
    }
  };

  const updateProject = async (projectId, updates) => {
    try {
      const updatedData = {
        ...updates,
        updatedAt: new Date().toISOString(),
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Update in Dexie
      await updateDexieProject(projectId, updatedData);

      // Update local state
      setData(prev => ({
        ...prev,
        projects: prev.projects.map(p =>
          p.id === projectId ? { ...p, ...updatedData } : p
        )
      }));
    } catch (error) {
      console.error('Error updating project:', error);
    }
  };

  const deleteProject = async (projectId) => {
    try {
      // Delete from Dexie
      await deleteDexieProject(projectId);

      // Update local state
      setData(prev => {
        const newProjects = prev.projects.filter(p => p.id !== projectId);
        const newCurrentId = prev.currentProjectId === projectId
          ? (newProjects.length > 0 ? newProjects[0].id : null)
          : prev.currentProjectId;

        saveCurrentProjectId(newCurrentId);

        return {
          ...prev,
          projects: newProjects,
          currentProjectId: newCurrentId
        };
      });
    } catch (error) {
      console.error('Error deleting project:', error);
    }
  };

  const setCurrentProject = (projectId) => {
    saveCurrentProjectId(projectId);
    setData(prev => ({
      ...prev,
      currentProjectId: projectId
    }));
  };

  // Departments (for current project)
  const addDepartment = async (name) => {
    if (!currentProject) return null;

    const newDepartment = {
      id: generateId(),
      name,
      isDefault: false,
      projectId: currentProject.id,
      userId: user?.id,
      synced: false,
      lastUpdated: new Date().toISOString()
    };

    try {
      // Add to Dexie
      await addDexieDepartment(newDepartment, user?.id);

      // Update local state
      setData(prev => ({
        ...prev,
        projects: prev.projects.map(p =>
          p.id === currentProject.id
            ? { ...p, departments: [...(p.departments || []), newDepartment], updatedAt: new Date().toISOString() }
            : p
        )
      }));

      return newDepartment;
    } catch (error) {
      console.error('Error adding department:', error);
      return null;
    }
  };

  const deleteDepartment = async (id) => {
    if (!currentProject) return;

    try {
      // Delete from Dexie
      await deleteDexieDepartment(id);

      // Update local state
      setData(prev => ({
        ...prev,
        projects: prev.projects.map(p =>
          p.id === currentProject.id
            ? {
                ...p,
                departments: (p.departments || []).filter(d => d.id !== id && !d.isDefault),
                updatedAt: new Date().toISOString()
              }
            : p
        )
      }));
    } catch (error) {
      console.error('Error deleting department:', error);
    }
  };

  // Payments In (for current project)
  const addPaymentIn = async (payment) => {
    if (!currentProject) return null;

    const newPayment = {
      id: generateId(),
      ...payment,
      projectId: currentProject.id,
      userId: user?.id,
      date: payment.date || new Date().toISOString(),
      createdAt: new Date().toISOString(),
      createdBy: user?.username || 'Unknown',
      updatedAt: new Date().toISOString(),
      updatedBy: user?.username || 'Unknown',
      synced: false,
      lastUpdated: new Date().toISOString()
    };

    try {
      // Add to Dexie
      await addDexiePaymentIn(newPayment, user?.id);

      // Update local state
      setData(prev => ({
        ...prev,
        projects: prev.projects.map(p =>
          p.id === currentProject.id
            ? { ...p, paymentsIn: [...(p.paymentsIn || []), newPayment], updatedAt: new Date().toISOString() }
            : p
        )
      }));

      return newPayment;
    } catch (error) {
      console.error('Error adding payment in:', error);
      return null;
    }
  };

  const updatePaymentIn = async (id, updates) => {
    if (!currentProject) return;

    try {
      const updatedData = {
        ...updates,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.username || 'Unknown',
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Update in Dexie
      await updateDexiePaymentIn(id, updatedData);

      // Update local state
      setData(prev => ({
        ...prev,
        projects: prev.projects.map(p =>
          p.id === currentProject.id
            ? {
                ...p,
                paymentsIn: (p.paymentsIn || []).map(payment =>
                  payment.id === id ? { ...payment, ...updatedData } : payment
                ),
                updatedAt: new Date().toISOString()
              }
            : p
        )
      }));
    } catch (error) {
      console.error('Error updating payment in:', error);
    }
  };

  const deletePaymentIn = async (id) => {
    if (!currentProject) return;

    try {
      // Delete from Dexie
      await deleteDexiePaymentIn(id);

      // Update local state
      setData(prev => ({
        ...prev,
        projects: prev.projects.map(p =>
          p.id === currentProject.id
            ? { ...p, paymentsIn: (p.paymentsIn || []).filter(payment => payment.id !== id), updatedAt: new Date().toISOString() }
            : p
        )
      }));
    } catch (error) {
      console.error('Error deleting payment in:', error);
    }
  };

  // Payments Out (for current project)
  const addPaymentOut = async (payment) => {
    if (!currentProject) return null;

    const newPayment = {
      id: generateId(),
      ...payment,
      projectId: currentProject.id,
      userId: user?.id,
      date: payment.date || new Date().toISOString(),
      status: user?.role === 'admin' ? 'approved' : 'pending', // Auto-approve for admin, pending for users
      approvalStatus: user?.role === 'admin' ? 'approved' : 'pending',
      approvedBy: user?.role === 'admin' ? user?.username : null,
      approvedAt: user?.role === 'admin' ? new Date().toISOString() : null,
      rejectionReason: null,
      createdAt: new Date().toISOString(),
      createdBy: user?.username || 'Unknown',
      updatedAt: new Date().toISOString(),
      updatedBy: user?.username || 'Unknown',
      synced: false,
      lastUpdated: new Date().toISOString()
    };

    try {
      // Add to Dexie
      await addDexiePaymentOut(newPayment, user?.id);

      // Update local state
      setData(prev => ({
        ...prev,
        projects: prev.projects.map(p =>
          p.id === currentProject.id
            ? { ...p, paymentsOut: [...(p.paymentsOut || []), newPayment], updatedAt: new Date().toISOString() }
            : p
        )
      }));

      return newPayment;
    } catch (error) {
      console.error('Error adding payment out:', error);
      return null;
    }
  };

  const updatePaymentOut = async (id, updates) => {
    if (!currentProject) return;

    try {
      const updatedData = {
        ...updates,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.username || 'Unknown',
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Update in Dexie
      await updateDexiePaymentOut(id, updatedData);

      // Update local state
      setData(prev => ({
        ...prev,
        projects: prev.projects.map(p =>
          p.id === currentProject.id
            ? {
                ...p,
                paymentsOut: (p.paymentsOut || []).map(payment =>
                  payment.id === id ? { ...payment, ...updatedData } : payment
                ),
                updatedAt: new Date().toISOString()
              }
            : p
        )
      }));
    } catch (error) {
      console.error('Error updating payment out:', error);
    }
  };

  const deletePaymentOut = async (id) => {
    if (!currentProject) return;

    try {
      // Delete from Dexie
      await deleteDexiePaymentOut(id);

      // Update local state
      setData(prev => ({
        ...prev,
        projects: prev.projects.map(p =>
          p.id === currentProject.id
            ? { ...p, paymentsOut: (p.paymentsOut || []).filter(payment => payment.id !== id), updatedAt: new Date().toISOString() }
            : p
        )
      }));
    } catch (error) {
      console.error('Error deleting payment out:', error);
    }
  };

  // Approve Payment Out (Admin only)
  const approvePaymentOut = async (id) => {
    if (!currentProject || user?.role !== 'admin') return;

    try {
      const approvalData = {
        approvalStatus: 'approved',
        status: 'approved',
        approvedBy: user?.username,
        approvedAt: new Date().toISOString(),
        rejectionReason: null,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.username,
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Update in Dexie
      await updateDexiePaymentOut(id, approvalData);

      // Update local state
      setData(prev => ({
        ...prev,
        projects: prev.projects.map(p =>
          p.id === currentProject.id
            ? {
                ...p,
                paymentsOut: (p.paymentsOut || []).map(payment =>
                  payment.id === id ? { ...payment, ...approvalData } : payment
                ),
                updatedAt: new Date().toISOString()
              }
            : p
        )
      }));
    } catch (error) {
      console.error('Error approving payment out:', error);
    }
  };

  // Reject Payment Out (Admin only)
  const rejectPaymentOut = async (id, rejectionReason) => {
    if (!currentProject || user?.role !== 'admin') return;

    try {
      const rejectionData = {
        approvalStatus: 'rejected',
        status: 'rejected',
        rejectionReason: rejectionReason,
        rejectedBy: user?.username,
        rejectedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        updatedBy: user?.username,
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Update in Dexie
      await updateDexiePaymentOut(id, rejectionData);

      // Update local state
      setData(prev => ({
        ...prev,
        projects: prev.projects.map(p =>
          p.id === currentProject.id
            ? {
                ...p,
                paymentsOut: (p.paymentsOut || []).map(payment =>
                  payment.id === id ? { ...payment, ...rejectionData } : payment
                ),
                updatedAt: new Date().toISOString()
              }
            : p
        )
      }));
    } catch (error) {
      console.error('Error rejecting payment out:', error);
    }
  };

  // Bulk add payments out (for import)
  const bulkAddPaymentsOut = async (payments) => {
    if (!currentProject) return [];

    const newPayments = payments.map(payment => ({
      id: generateId(),
      ...payment,
      projectId: currentProject.id,
      userId: user?.id,
      date: payment.date || new Date().toISOString(),
      status: user?.role === 'admin' ? 'approved' : 'pending',
      approvalStatus: user?.role === 'admin' ? 'approved' : 'pending',
      approvedBy: user?.role === 'admin' ? user?.username : null,
      approvedAt: user?.role === 'admin' ? new Date().toISOString() : null,
      rejectionReason: null,
      createdAt: new Date().toISOString(),
      createdBy: user?.username || 'Unknown',
      updatedAt: new Date().toISOString(),
      updatedBy: user?.username || 'Unknown',
      synced: false,
      lastUpdated: new Date().toISOString()
    }));

    try {
      // Add all to Dexie
      for (const payment of newPayments) {
        await addDexiePaymentOut(payment, user?.id);
      }

      // Update local state
      setData(prev => ({
        ...prev,
        projects: prev.projects.map(p =>
          p.id === currentProject.id
            ? { ...p, paymentsOut: [...(p.paymentsOut || []), ...newPayments], updatedAt: new Date().toISOString() }
            : p
        )
      }));

      return newPayments;
    } catch (error) {
      console.error('Error bulk adding payments out:', error);
      return [];
    }
  };

  // Users
  const addUser = async (userData) => {
    const newUser = {
      id: generateId(),
      username: userData.username,
      password: userData.password,
      role: userData.role || 'user',
      name: userData.name,
      createdAt: new Date().toISOString(),
      synced: false,
      lastUpdated: new Date().toISOString()
    };

    try {
      // Add to Dexie
      await addDexieUser(newUser);

      // Update local state
      setData(prev => ({
        ...prev,
        users: [...(prev.users || []), newUser]
      }));

      return newUser;
    } catch (error) {
      console.error('Error adding user:', error);
      return null;
    }
  };

  const updateUser = async (userId, updates) => {
    try {
      const updatedData = {
        ...updates,
        updatedAt: new Date().toISOString(),
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Update in Dexie
      await updateDexieUser(userId, updatedData);

      // Update local state
      setData(prev => ({
        ...prev,
        users: (prev.users || []).map(u =>
          u.id === userId ? { ...u, ...updatedData } : u
        )
      }));
    } catch (error) {
      console.error('Error updating user:', error);
    }
  };

  const deleteUser = async (userId) => {
    try {
      // Delete from Dexie
      await deleteDexieUser(userId);

      // Update local state
      setData(prev => ({
        ...prev,
        users: (prev.users || []).filter(u => u.id !== userId)
      }));
    } catch (error) {
      console.error('Error deleting user:', error);
    }
  };

  // Company Profile
  const updateCompanyProfile = async (profileData) => {
    try {
      const updatedSettings = {
        ...data.settings,
        companyProfile: {
          ...profileData,
          updatedAt: new Date().toISOString()
        },
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Save to Dexie
      await saveDexieSettings(updatedSettings, user?.id);

      // Update local state
      setData(prev => ({
        ...prev,
        settings: updatedSettings
      }));
    } catch (error) {
      console.error('Error updating company profile:', error);
    }
  };

  // Signature Settings
  const updateSignatureSettings = async (signatureData) => {
    try {
      const updatedSettings = {
        ...data.settings,
        signatureSettings: {
          ...signatureData,
          updatedAt: new Date().toISOString()
        },
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Save to Dexie
      await saveDexieSettings(updatedSettings, user?.id);

      // Update local state
      setData(prev => ({
        ...prev,
        settings: updatedSettings
      }));
    } catch (error) {
      console.error('Error updating signature settings:', error);
    }
  };

  // Invoice Settings
  const updateInvoiceSettings = async (invoiceSettingsData) => {
    try {
      const updatedSettings = {
        ...data.settings,
        invoiceSettings: {
          ...invoiceSettingsData,
          updatedAt: new Date().toISOString()
        },
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Save to Dexie
      await saveDexieSettings(updatedSettings, user?.id);

      // Update local state
      setData(prev => ({
        ...prev,
        settings: updatedSettings
      }));
    } catch (error) {
      console.error('Error updating invoice settings:', error);
    }
  };

  // Quotation Settings
  const updateQuotationSettings = async (quotationSettingsData) => {
    try {
      const updatedSettings = {
        ...data.settings,
        quotationSettings: {
          ...quotationSettingsData,
          updatedAt: new Date().toISOString()
        },
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Save to Dexie
      await saveDexieSettings(updatedSettings, user?.id);

      // Update local state
      setData(prev => ({
        ...prev,
        settings: updatedSettings
      }));
    } catch (error) {
      console.error('Error updating quotation settings:', error);
    }
  };

  // Measurement Units
  const addMeasurementUnit = async (unit) => {
    try {
      // Default measurement units that should always be present
      const defaultUnits = ['sq.ft', 'kg', 'piece', 'meter', 'ft'];
      const currentUnits = data.settings?.measurementUnits || defaultUnits;

      // Check if unit already exists
      if (currentUnits.includes(unit)) {
        return false;
      }

      const updatedSettings = {
        ...data.settings,
        measurementUnits: [...currentUnits, unit],
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Save to Dexie
      await saveDexieSettings(updatedSettings, user?.id);

      // Update local state
      setData(prev => ({
        ...prev,
        settings: updatedSettings
      }));

      return true;
    } catch (error) {
      console.error('Error adding measurement unit:', error);
      return false;
    }
  };

  const removeMeasurementUnit = async (unit) => {
    try {
      // Default measurement units that should always be present
      const defaultUnits = ['sq.ft', 'kg', 'piece', 'meter', 'ft'];
      const currentUnits = data.settings?.measurementUnits || defaultUnits;

      // Prevent removing default units
      if (defaultUnits.includes(unit)) {
        console.warn('Cannot remove default measurement unit:', unit);
        return false;
      }

      const updatedSettings = {
        ...data.settings,
        measurementUnits: currentUnits.filter(u => u !== unit),
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Save to Dexie
      await saveDexieSettings(updatedSettings, user?.id);

      // Update local state
      setData(prev => ({
        ...prev,
        settings: updatedSettings
      }));

      return true;
    } catch (error) {
      console.error('Error removing measurement unit:', error);
      return false;
    }
  };

  // Invoices
  const addInvoice = async (invoiceData) => {
    const newInvoice = {
      id: generateId(),
      ...invoiceData,
      userId: user?.id,
      createdAt: new Date().toISOString(),
      createdBy: user?.username || 'Unknown',
      synced: false,
      lastUpdated: new Date().toISOString()
    };

    try {
      // Add to Dexie
      await addDexieInvoice(newInvoice, user?.id);

      // Update invoice settings to increment next number
      const currentSettings = data.settings?.invoiceSettings || { prefix: 'INV', nextNumber: 1 };
      const nextNumber = currentSettings.nextNumber + 1;

      const updatedSettings = {
        ...data.settings,
        invoiceSettings: {
          ...currentSettings,
          nextNumber
        },
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Save updated settings
      await saveDexieSettings(updatedSettings, user?.id);

      // Update local state
      setData(prev => ({
        ...prev,
        invoices: [...(prev.invoices || []), newInvoice],
        settings: updatedSettings
      }));

      return newInvoice;
    } catch (error) {
      console.error('Error adding invoice:', error);
      return null;
    }
  };

  const updateInvoice = async (id, updates) => {
    try {
      const updatedData = {
        ...updates,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.username || 'Unknown',
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Update in Dexie
      await updateDexieInvoice(id, updatedData);

      // Update local state
      setData(prev => ({
        ...prev,
        invoices: (prev.invoices || []).map(inv =>
          inv.id === id ? { ...inv, ...updatedData } : inv
        )
      }));
    } catch (error) {
      console.error('Error updating invoice:', error);
    }
  };

  const deleteInvoice = async (id) => {
    try {
      // Delete from Dexie
      await deleteDexieInvoice(id);

      // Update local state
      setData(prev => ({
        ...prev,
        invoices: (prev.invoices || []).filter(inv => inv.id !== id)
      }));
    } catch (error) {
      console.error('Error deleting invoice:', error);
    }
  };

  // Quotations
  const addQuotation = async (quotationData) => {
    const newQuotation = {
      id: generateId(),
      ...quotationData,
      userId: user?.id,
      createdAt: new Date().toISOString(),
      createdBy: user?.username || 'Unknown',
      synced: false,
      lastUpdated: new Date().toISOString()
    };

    try {
      // Add to Dexie
      await addDexieQuotation(newQuotation, user?.id);

      // Update quotation settings to increment next number
      const currentSettings = data.settings?.quotationSettings || { prefix: 'QUO', nextNumber: 1 };
      const nextNumber = currentSettings.nextNumber + 1;

      const updatedSettings = {
        ...data.settings,
        quotationSettings: {
          ...currentSettings,
          nextNumber
        },
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Save updated settings
      await saveDexieSettings(updatedSettings, user?.id);

      // Update local state
      setData(prev => ({
        ...prev,
        quotations: [...(prev.quotations || []), newQuotation],
        settings: updatedSettings
      }));

      return newQuotation;
    } catch (error) {
      console.error('Error adding quotation:', error);
      return null;
    }
  };

  const updateQuotation = async (id, updates) => {
    try {
      const updatedData = {
        ...updates,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.username || 'Unknown',
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Update in Dexie
      await updateDexieQuotation(id, updatedData);

      // Update local state
      setData(prev => ({
        ...prev,
        quotations: (prev.quotations || []).map(quo =>
          quo.id === id ? { ...quo, ...updatedData } : quo
        )
      }));
    } catch (error) {
      console.error('Error updating quotation:', error);
    }
  };

  const deleteQuotation = async (id) => {
    try {
      // Delete from Dexie
      await deleteDexieQuotation(id);

      // Update local state
      setData(prev => ({
        ...prev,
        quotations: (prev.quotations || []).filter(quo => quo.id !== id)
      }));
    } catch (error) {
      console.error('Error deleting quotation:', error);
    }
  };

  // Parties (Customers and Suppliers)
  const addParty = async (partyData) => {
    try {
      const newParty = {
        ...partyData,
        id: generateId(),
        userId: user?.id,
        createdBy: user?.username || user?.name || user?.email || 'Unknown',
        createdByUserId: user?.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        synced: false,
        lastUpdated: new Date().toISOString()
      };

      // Add to Dexie
      await addDexieParty(newParty, user?.id);

      // Update local state
      setData(prev => ({
        ...prev,
        parties: [...(prev.parties || []), newParty]
      }));

      return newParty;
    } catch (error) {
      console.error('Error adding party:', error);
      throw error;
    }
  };

  const updateParty = async (id, updatedData) => {
    try {
      // Update in Dexie
      await updateDexieParty(id, updatedData);

      // Update local state
      setData(prev => ({
        ...prev,
        parties: (prev.parties || []).map(party =>
          party.id === id ? { ...party, ...updatedData, updatedAt: new Date().toISOString() } : party
        )
      }));
    } catch (error) {
      console.error('Error updating party:', error);
      throw error;
    }
  };

  const deleteParty = async (id) => {
    try {
      // Delete from Dexie
      await deleteDexieParty(id);

      // Update local state
      setData(prev => ({
        ...prev,
        parties: (prev.parties || []).filter(party => party.id !== id)
      }));
    } catch (error) {
      console.error('Error deleting party:', error);
      throw error;
    }
  };

  // Supplier Transactions
  const addSupplierTransaction = async (transactionData) => {
    try {
      const newTransaction = {
        ...transactionData,
        id: generateId(),
        userId: user?.id,
        entryBy: user?.username || user?.email || 'Unknown',
        entryDateTime: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        synced: false,
        lastUpdated: new Date().toISOString()
      };
      await addDexieSupplierTransaction(newTransaction, user?.id);
      setData(prev => ({
        ...prev,
        supplierTransactions: [...(prev.supplierTransactions || []), newTransaction]
      }));
      return newTransaction;
    } catch (error) {
      console.error('Error adding supplier transaction:', error);
      throw error;
    }
  };

  const updateSupplierTransaction = async (id, updatedData) => {
    try {
      await updateDexieSupplierTransaction(id, updatedData);
      setData(prev => ({
        ...prev,
        supplierTransactions: (prev.supplierTransactions || []).map(transaction =>
          transaction.id === id ? { ...transaction, ...updatedData } : transaction
        )
      }));
    } catch (error) {
      console.error('Error updating supplier transaction:', error);
      throw error;
    }
  };

  const deleteSupplierTransaction = async (id) => {
    try {
      await deleteDexieSupplierTransaction(id);
      setData(prev => ({
        ...prev,
        supplierTransactions: (prev.supplierTransactions || []).filter(transaction => transaction.id !== id)
      }));
    } catch (error) {
      console.error('Error deleting supplier transaction:', error);
      throw error;
    }
  };

  const getSupplierTransactionsBySupplier = async (supplierId) => {
    try {
      return await getDexieSupplierTransactionsBySupplier(supplierId);
    } catch (error) {
      console.error('Error getting supplier transactions:', error);
      return [];
    }
  };

  const getSupplierTransactionsByProject = async (projectId) => {
    try {
      return await getDexieSupplierTransactionsByProject(projectId);
    } catch (error) {
      console.error('Error getting supplier transactions by project:', error);
      return [];
    }
  };

  const getSupplierTransactionsBySupplierAndProject = async (supplierId, projectId) => {
    try {
      return await getDexieSupplierTransactionsBySupplierAndProject(supplierId, projectId);
    } catch (error) {
      console.error('Error getting supplier transactions by supplier and project:', error);
      return [];
    }
  };

  // Restore data
  const restoreData = (newData) => {
    setData(newData);
  };

  const value = {
    data,
    loading,
    currentProject,
    // Projects
    addProject,
    updateProject,
    deleteProject,
    setCurrentProject,
    // Departments
    addDepartment,
    deleteDepartment,
    // Payments In
    addPaymentIn,
    updatePaymentIn,
    deletePaymentIn,
    // Payments Out
    addPaymentOut,
    updatePaymentOut,
    deletePaymentOut,
    // Users
    addUser,
    updateUser,
    deleteUser,
    // Company Profile
    updateCompanyProfile,
    // Signature Settings
    updateSignatureSettings,
    // Invoice Settings
    updateInvoiceSettings,
    // Quotation Settings
    updateQuotationSettings,
    // Measurement Units
    addMeasurementUnit,
    removeMeasurementUnit,
    // Invoices
    addInvoice,
    updateInvoice,
    deleteInvoice,
    // Quotations
    addQuotation,
    updateQuotation,
    deleteQuotation,
    // Parties (Customers and Suppliers)
    addParty,
    updateParty,
    deleteParty,
    // Supplier Transactions
    addSupplierTransaction,
    updateSupplierTransaction,
    deleteSupplierTransaction,
    getSupplierTransactionsBySupplier,
    getSupplierTransactionsByProject,
    getSupplierTransactionsBySupplierAndProject,
    // Payment Out Approval
    approvePaymentOut,
    rejectPaymentOut,
    bulkAddPaymentsOut,
    // Restore
    restoreData
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

