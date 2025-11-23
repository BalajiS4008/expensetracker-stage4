import React, { useState, useEffect } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { Plus, Edit2, Trash2, Users, Shield, User, Eye, EyeOff, AlertCircle, RefreshCw, Copy, Check } from 'lucide-react';
import Pagination from '../components/Pagination';
import usePagination from '../hooks/usePagination';
import { validateAction, adminOverride } from '../utils/subscriptionManager';

const UserManagement = () => {
  const { data, addUser, updateUser, deleteUser } = useData();
  const { user: currentUser, isAdmin } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [showPassword, setShowPassword] = useState(true); // Changed to true by default
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    name: '',
    role: 'user'
  });
  const [errors, setErrors] = useState({});
  const [passwordGenerated, setPasswordGenerated] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [userLimitReached, setUserLimitReached] = useState(false);
  const [userLimitInfo, setUserLimitInfo] = useState(null);

  // Check user limit on component mount and when users change
  useEffect(() => {
    const checkLimit = async () => {
      const subscriptionTier = currentUser?.subscriptionTier || 'starter';
      const validation = await validateAction('add_user', subscriptionTier, currentUser?.id, isAdmin());
      setUserLimitReached(!validation.allowed && !adminOverride(isAdmin()));
      setUserLimitInfo(validation);
    };
    checkLimit();
  }, [data.users, currentUser, isAdmin]);

  // Generate secure random password
  const generatePassword = () => {
    // Character sets (excluding ambiguous characters)
    const uppercase = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // Excluded I, O
    const lowercase = 'abcdefghijkmnopqrstuvwxyz'; // Excluded l, o
    const numbers = '23456789'; // Excluded 0, 1
    const special = '@#$%&*!';

    const allChars = uppercase + lowercase + numbers + special;

    let password = '';

    // Ensure at least one character from each set
    password += uppercase[Math.floor(Math.random() * uppercase.length)];
    password += lowercase[Math.floor(Math.random() * lowercase.length)];
    password += numbers[Math.floor(Math.random() * numbers.length)];
    password += special[Math.floor(Math.random() * special.length)];

    // Fill remaining characters (total 12 characters)
    for (let i = password.length; i < 12; i++) {
      password += allChars[Math.floor(Math.random() * allChars.length)];
    }

    // Shuffle the password
    password = password.split('').sort(() => Math.random() - 0.5).join('');

    return password;
  };

  // Copy password to clipboard
  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(formData.password);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      alert('Failed to copy password. Please copy manually.');
    }
  };

  // Handle generate new password
  const handleGeneratePassword = () => {
    const newPassword = generatePassword();
    setFormData({ ...formData, password: newPassword });
    setPasswordGenerated(true);
    setShowPassword(true);
  };

  // Auto-generate password when opening Add User modal
  useEffect(() => {
    if (showModal && !editingUser) {
      const newPassword = generatePassword();
      setFormData(prev => ({ ...prev, password: newPassword }));
      setPasswordGenerated(true);
      setShowPassword(true);
    }
  }, [showModal, editingUser]);

  // Redirect if not admin
  if (!isAdmin()) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Shield className="w-20 h-20 mx-auto mb-4 text-danger-300" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to access this page</p>
        </div>
      </div>
    );
  }

  const validateForm = () => {
    const newErrors = {};

    // Username validation
    if (!formData.username.trim()) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    } else if (!/^[a-zA-Z0-9_]+$/.test(formData.username)) {
      newErrors.username = 'Username can only contain letters, numbers, and underscores';
    } else {
      // Check for duplicate username (only when creating new user or changing username)
      const isDuplicate = data.users.some(
        u => u.username.toLowerCase() === formData.username.toLowerCase() && 
        (!editingUser || u.id !== editingUser.id)
      );
      if (isDuplicate) {
        newErrors.username = 'Username already exists';
      }
    }

    // Password validation (only required for new users)
    if (!editingUser && !formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password && formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    if (editingUser) {
      // Update existing user
      const updates = {
        username: formData.username,
        name: formData.name,
        role: formData.role
      };

      // Only update password if provided
      if (formData.password) {
        updates.password = formData.password;
      }

      updateUser(editingUser.id, updates);
    } else {
      // Create new user - Check subscription limits first
      const subscriptionTier = currentUser?.subscriptionTier || 'starter';

      // Admin override - skip limit check
      if (!adminOverride(isAdmin())) {
        const validation = await validateAction('add_user', subscriptionTier, currentUser?.id, isAdmin());

        if (!validation.allowed) {
          setErrors({ submit: validation.message });
          return;
        }
      }

      addUser(formData);
    }

    resetForm();
  };

  const resetForm = () => {
    setFormData({
      username: '',
      password: '',
      name: '',
      role: 'user'
    });
    setErrors({});
    setEditingUser(null);
    setShowModal(false);
    setShowPassword(true);
    setPasswordGenerated(false);
    setCopySuccess(false);
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setFormData({
      username: user.username,
      password: user.password, // Show current password for admin to share with user
      name: user.name,
      role: user.role
    });
    setErrors({});
    setPasswordGenerated(false);
    setShowPassword(true); // Show password by default when editing
    setShowModal(true);
  };

  const handleDelete = (userId) => {
    const userToDelete = data.users.find(u => u.id === userId);
    
    // Prevent deleting own account
    if (userToDelete.username === currentUser.username) {
      alert('You cannot delete your own account');
      return;
    }

    if (window.confirm(`Are you sure you want to delete user "${userToDelete.username}"? This action cannot be undone.`)) {
      deleteUser(userId);
    }
  };

  const getRoleBadge = (role) => {
    if (role === 'admin') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-700">
          <Shield className="w-3 h-3" />
          Admin
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
        <User className="w-3 h-3" />
        User
      </span>
    );
  };

  // Pagination hook
  const {
    currentPage,
    pageSize,
    totalPages,
    totalItems,
    paginatedData: paginatedUsers,
    handlePageChange,
    handlePageSizeChange
  } = usePagination(data.users || [], 10);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-600 mt-1">Manage user accounts and permissions</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <button
            onClick={() => setShowModal(true)}
            disabled={userLimitReached}
            className={`btn flex items-center gap-2 justify-center ${
              userLimitReached ? 'btn-secondary opacity-50 cursor-not-allowed' : 'btn-primary'
            }`}
            aria-label="Add new user"
            title={userLimitReached ? userLimitInfo?.message : 'Add new user'}
          >
            <Plus className="w-5 h-5" />
            Add User
          </button>
          {userLimitReached && (
            <p className="text-xs text-red-600">
              {userLimitInfo?.message}
            </p>
          )}
        </div>
      </div>

      {/* Stats Card */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-primary-100 rounded-lg">
              <Users className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Users</p>
              <p className="text-2xl font-bold text-gray-900">{data.users.length}</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-primary-100 rounded-lg">
              <Shield className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Administrators</p>
              <p className="text-2xl font-bold text-gray-900">
                {data.users.filter(u => u.role === 'admin').length}
              </p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gray-100 rounded-lg">
              <User className="w-6 h-6 text-gray-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Regular Users</p>
              <p className="text-2xl font-bold text-gray-900">
                {data.users.filter(u => u.role === 'user').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">All Users</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Username</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Name</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Role</th>
                <th className="text-right py-3 px-4 font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedUsers.map((user) => (
                <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                        <span className="text-primary-700 font-semibold text-sm">
                          {user.username.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <span className="font-medium text-gray-900">{user.username}</span>
                      {user.username === currentUser.username && (
                        <span className="text-xs text-primary-600 font-medium">(You)</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-gray-900">{user.name}</td>
                  <td className="py-3 px-4">{getRoleBadge(user.role)}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleEdit(user)}
                        className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                        title="Edit user"
                        aria-label={`Edit user ${user.username}`}
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(user.id)}
                        disabled={user.username === currentUser.username}
                        className={`p-2 rounded-lg transition-colors ${
                          user.username === currentUser.username
                            ? 'text-gray-300 cursor-not-allowed'
                            : 'text-danger-600 hover:bg-danger-50'
                        }`}
                        title={user.username === currentUser.username ? 'Cannot delete own account' : 'Delete user'}
                        aria-label={`Delete user ${user.username}`}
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
        {(data.users || []).length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        )}
      </div>

      {/* Add/Edit User Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">
                {editingUser ? 'Edit User' : 'Add New User'}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Username */}
              <div>
                <label className="label">
                  Username <span className="text-danger-600">*</span>
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className={`input ${errors.username ? 'border-danger-500' : ''}`}
                  placeholder="Enter username"
                  aria-invalid={errors.username ? 'true' : 'false'}
                  aria-describedby={errors.username ? 'username-error' : undefined}
                />
                {errors.username && (
                  <p id="username-error" className="text-sm text-danger-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors.username}
                  </p>
                )}
              </div>

              {/* Name */}
              <div>
                <label className="label">
                  Full Name <span className="text-danger-600">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={`input ${errors.name ? 'border-danger-500' : ''}`}
                  placeholder="Enter full name"
                  aria-invalid={errors.name ? 'true' : 'false'}
                  aria-describedby={errors.name ? 'name-error' : undefined}
                />
                {errors.name && (
                  <p id="name-error" className="text-sm text-danger-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors.name}
                  </p>
                )}
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="label mb-0">
                    Password {!editingUser && <span className="text-danger-600">*</span>}
                  </label>
                  {passwordGenerated && !editingUser && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-success-100 text-success-700 rounded-full text-xs font-medium">
                      <Check className="w-3 h-3" />
                      Auto-generated
                    </span>
                  )}
                </div>

                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => {
                      setFormData({ ...formData, password: e.target.value });
                      setPasswordGenerated(false);
                    }}
                    className={`input pr-10 ${errors.password ? 'border-danger-500' : ''}`}
                    placeholder={editingUser ? 'Current password' : 'Auto-generated password'}
                    aria-invalid={errors.password ? 'true' : 'false'}
                    aria-describedby={errors.password ? 'password-error' : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>

                {/* Password Action Buttons */}
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    className="flex-1 btn btn-secondary text-sm py-2 flex items-center justify-center gap-2"
                    aria-label="Generate new password"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Generate New
                  </button>
                  <button
                    type="button"
                    onClick={copyToClipboard}
                    disabled={!formData.password}
                    className={`flex-1 btn text-sm py-2 flex items-center justify-center gap-2 ${
                      copySuccess
                        ? 'bg-success-600 text-white hover:bg-success-700'
                        : 'btn-secondary'
                    }`}
                    aria-label="Copy password to clipboard"
                  >
                    {copySuccess ? (
                      <>
                        <Check className="w-4 h-4" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copy Password
                      </>
                    )}
                  </button>
                </div>

                {errors.password && (
                  <p id="password-error" className="text-sm text-danger-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors.password}
                  </p>
                )}

                {!editingUser && (
                  <div className="mt-2 p-3 bg-primary-50 border border-primary-200 rounded-lg">
                    <p className="text-xs text-primary-800 font-medium flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      Important: Copy this password and share it with the new user
                    </p>
                  </div>
                )}

                {editingUser && (
                  <p className="text-xs text-gray-500 mt-2">
                    This is the current password. You can copy it to share with the user or generate a new one.
                  </p>
                )}
              </div>

              {/* Role */}
              <div>
                <label className="label">Role</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="input"
                >
                  <option value="user">User</option>
                  <option value="admin">Administrator</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Administrators have full access to all features including user management
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary flex-1"
                >
                  {editingUser ? 'Update User' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;

