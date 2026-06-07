/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect } from 'react';
import { Users, Plus, Shield, Search, UserCheck, UserX, Loader2 } from 'lucide-react';
import { userAPI, roleAPI, departmentAPI } from '../../services/systemAPI';
import { useUI } from '../../context/useUI';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/ui/ToastContainer';
import UserTable from './users/UserTable';
import UserFormModal from './users/UserFormModal';
import PasswordModal from './users/PasswordModal';
import BulkRoleModal from './users/BulkRoleModal';

// ── Helpers ────────────────────────────────────────────────────────────────────
const BUILT_IN_ROLES = [
  'admin',
  'grc_manager',
  'governance_specialist',
  'risk_analyst',
  'risk_owner',
  'compliance_specialist',
  'auditor',
];

const emptyForm = {
  username: '',
  email: '',
  full_name: '',
  password: '',
  confirm_password: '',
  department: '',
  role: 'risk_owner',
  is_active: true,
  phone: '',
};

export default function UsersManagement() {
  const { t } = useUI();
  const { toasts, toast } = useToast();
  const { user: currentUser, impersonateUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterRole, setFilterRole] = useState('all');
  const [selectedUsers, setSelectedUsers] = useState([]);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [newPassword, setNewPassword] = useState('');
  const [selectedRoleForAssign, setSelectedRoleForAssign] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  const getRoleLabel = (key) => t(`roles.${key}`);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [usersData, deptsData] = await Promise.all([
        userAPI.getUsers(),
        departmentAPI.getDepartments(),
      ]);
      setUsers(Array.isArray(usersData) ? usersData : usersData.results || []);
      setDepartments(Array.isArray(deptsData) ? deptsData : deptsData.results || []);
    } catch {
      toast.error(t('admin.users.loadError'));
    } finally {
      setLoading(false);
    }
  };

  // ── CRUD ────────────────────────────────────────────────────────────────────
  const handleCreateUser = async () => {
    if (!validateForm(true)) return;
    try {
      setSaving(true);
      await userAPI.createUser({
        username: formData.username.trim(),
        email: formData.email.trim(),
        full_name: formData.full_name.trim(),
        password: formData.password,
        department: formData.department || null,
        role: formData.role || 'risk_owner',
        is_active: formData.is_active,
      });
      toast.success(t('admin.users.createSuccess'));
      setShowCreateModal(false);
      setFormData(emptyForm);
      setFormError(null);
      await loadData();
    } catch (err) {
      setFormError(
        err.response?.data?.detail || err.response?.data?.email?.[0] || t('admin.users.createError')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateUser = async () => {
    if (!validateForm(false)) return;
    try {
      setSaving(true);
      await userAPI.updateUser(editingUser.id, {
        username: formData.username.trim(),
        email: formData.email.trim(),
        full_name: formData.full_name.trim(),
        department: formData.department || null,
        role: formData.role,
        is_active: formData.is_active,
        phone: formData.phone || '',
      });
      toast.success(t('admin.users.updateSuccess'));
      setShowEditModal(false);
      setEditingUser(null);
      setFormError(null);
      await loadData();
    } catch (err) {
      setFormError(err.response?.data?.detail || t('admin.users.updateError'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm(t('admin.users.deleteConfirm'))) return;
    try {
      await userAPI.deleteUser(userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      toast.success(t('admin.users.deleteSuccess'));
    } catch {
      toast.error(t('admin.users.deleteError'));
    }
  };

  const handleImpersonate = async (targetUser) => {
    if (
      !window.confirm(
        t('impersonation.confirm', `Log in as ${targetUser.full_name || targetUser.username}?`)
      )
    )
      return;
    const result = await impersonateUser(targetUser.id);
    if (result.success) {
      toast.success(
        t('impersonation.started', `Now viewing as ${targetUser.full_name || targetUser.username}`)
      );
    } else {
      toast.error(result.error || t('impersonation.error'));
    }
  };

  const handleToggleStatus = async (userId, isActive) => {
    try {
      await userAPI.updateUser(userId, { is_active: !isActive });
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, is_active: !isActive } : u)));
      toast.success(
        isActive ? t('admin.users.deactivateSuccess') : t('admin.users.activateSuccess')
      );
    } catch {
      toast.error(t('admin.users.statusError'));
    }
  };

  const handleChangePassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      setFormError(t('admin.users.passwordMinLength'));
      return;
    }
    try {
      setSaving(true);
      await userAPI.changePassword(editingUser.id, newPassword);
      toast.success(t('admin.users.passwordChanged'));
      setShowPasswordModal(false);
      setNewPassword('');
      setFormError(null);
    } catch {
      setFormError(t('admin.users.passwordChangeError'));
    } finally {
      setSaving(false);
    }
  };

  // ── Bulk actions ────────────────────────────────────────────────────────────
  const handleBulkStatus = async (activate) => {
    if (selectedUsers.length === 0) return;
    try {
      await userAPI.bulkStatusUpdate(selectedUsers, activate);
      toast.success(
        activate ? t('admin.users.bulkActivateSuccess') : t('admin.users.bulkDeactivateSuccess')
      );
      setSelectedUsers([]);
      await loadData();
    } catch {
      toast.error(t('admin.users.bulkError'));
    }
  };

  const handleBulkAssignRole = async () => {
    if (selectedUsers.length === 0 || !selectedRoleForAssign) return;
    try {
      await userAPI.bulkAssignRole(selectedUsers, selectedRoleForAssign);
      toast.success(t('admin.users.bulkAssignSuccess'));
      setSelectedUsers([]);
      setShowRoleModal(false);
      setSelectedRoleForAssign('');
      await loadData();
    } catch {
      toast.error(t('admin.users.bulkAssignError'));
    }
  };

  const handleSingleRoleAssign = async (userId, newRole) => {
    try {
      await roleAPI.assignRole(userId, newRole);
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)));
      toast.success(t('admin.users.roleUpdated'));
    } catch {
      toast.error(t('admin.users.roleUpdateError'));
    }
  };

  // ── Validation ──────────────────────────────────────────────────────────────
  const validateForm = (isCreate) => {
    if (!formData.full_name.trim()) {
      setFormError(t('admin.users.fullNameRequired'));
      return false;
    }
    if (!formData.username.trim()) {
      setFormError(t('admin.users.usernameRequired'));
      return false;
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      setFormError(t('admin.users.emailInvalid'));
      return false;
    }
    if (isCreate) {
      if (!formData.password || formData.password.length < 8) {
        setFormError(t('admin.users.passwordMinLength8'));
        return false;
      }
      if (formData.password !== formData.confirm_password) {
        setFormError(t('admin.users.passwordMismatch'));
        return false;
      }
    }
    setFormError(null);
    return true;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    setFormError(null);
  };

  const openEditModal = (user) => {
    setEditingUser(user);
    setFormData({
      username: user.username || '',
      email: user.email || '',
      full_name: user.full_name || '',
      password: '',
      confirm_password: '',
      department: user.department || '',
      role: user.role || 'risk_owner',
      is_active: user.is_active !== false,
      phone: user.phone || '',
    });
    setFormError(null);
    setShowEditModal(true);
  };

  const openPasswordModal = (user) => {
    setEditingUser(user);
    setNewPassword('');
    setFormError(null);
    setShowPasswordModal(true);
  };

  // ── Filtering ───────────────────────────────────────────────────────────────
  const filteredUsers = users.filter((u) => {
    const s = searchTerm.toLowerCase();
    const matchSearch =
      !s ||
      u.full_name?.toLowerCase().includes(s) ||
      u.email?.toLowerCase().includes(s) ||
      u.username?.toLowerCase().includes(s);
    const matchStatus =
      filterStatus === 'all' || (filterStatus === 'active' ? u.is_active : !u.is_active);
    const matchRole = filterRole === 'all' || u.role === filterRole;
    return matchSearch && matchStatus && matchRole;
  });

  const stats = {
    total: users.length,
    active: users.filter((u) => u.is_active).length,
    inactive: users.filter((u) => !u.is_active).length,
  };

  const toggleSelectAll = () => {
    if (selectedUsers.length === filteredUsers.length) setSelectedUsers([]);
    else setSelectedUsers(filteredUsers.map((u) => u.id));
  };
  const toggleSelect = (id) =>
    setSelectedUsers((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] gap-2 text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span>{t('admin.users.loading')}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-900/40">
              <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            {t('admin.users.title')}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t('admin.users.subtitle')}
          </p>
        </div>
        <button
          onClick={() => {
            setFormData(emptyForm);
            setFormError(null);
            setShowCreateModal(true);
          }}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm transition-colors"
        >
          <Plus className="h-4 w-4" /> {t('admin.users.addUser')}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-center">
          <div className="text-2xl font-bold text-slate-800 dark:text-white">{stats.total}</div>
          <div className="text-xs text-slate-500">{t('admin.users.totalUsers')}</div>
        </div>
        <div className="rounded-2xl border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 p-4 text-center">
          <div className="text-2xl font-bold text-green-700 dark:text-green-300">
            {stats.active}
          </div>
          <div className="text-xs text-green-600 dark:text-green-400">
            {t('admin.users.active')}
          </div>
        </div>
        <div className="rounded-2xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-4 text-center">
          <div className="text-2xl font-bold text-red-700 dark:text-red-300">{stats.inactive}</div>
          <div className="text-xs text-red-600 dark:text-red-400">{t('admin.users.inactive')}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder={t('admin.users.searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pr-10 pl-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-sm"
        >
          <option value="all">{t('admin.users.allStatuses')}</option>
          <option value="active">{t('admin.users.active')}</option>
          <option value="inactive">{t('admin.users.inactive')}</option>
        </select>
        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="px-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-sm"
        >
          <option value="all">{t('admin.users.allRoles')}</option>
          {BUILT_IN_ROLES.map((r) => (
            <option key={r} value={r}>
              {getRoleLabel(r)}
            </option>
          ))}
        </select>
      </div>

      {/* Bulk actions bar */}
      {selectedUsers.length > 0 && (
        <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
          <span className="text-sm font-medium text-blue-800 dark:text-blue-300">
            {selectedUsers.length} {t('admin.users.selectedCount')}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => handleBulkStatus(true)}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-green-600 text-white hover:bg-green-700"
            >
              <UserCheck className="h-3 w-3" /> {t('admin.users.activate')}
            </button>
            <button
              onClick={() => handleBulkStatus(false)}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-600 text-white hover:bg-red-700"
            >
              <UserX className="h-3 w-3" /> {t('admin.users.deactivate')}
            </button>
            <button
              onClick={() => {
                setSelectedRoleForAssign('');
                setShowRoleModal(true);
              }}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-purple-600 text-white hover:bg-purple-700"
            >
              <Shield className="h-3 w-3" /> {t('admin.users.assignRole')}
            </button>
          </div>
        </div>
      )}

      {/* Users Table */}
      <UserTable
        filteredUsers={filteredUsers}
        selectedUsers={selectedUsers}
        currentUser={currentUser}
        t={t}
        getRoleLabel={getRoleLabel}
        toggleSelectAll={toggleSelectAll}
        toggleSelect={toggleSelect}
        openEditModal={openEditModal}
        openPasswordModal={openPasswordModal}
        handleImpersonate={handleImpersonate}
        handleToggleStatus={handleToggleStatus}
        handleDeleteUser={handleDeleteUser}
        handleSingleRoleAssign={handleSingleRoleAssign}
      />

      {/* Create / Edit Modal */}
      <UserFormModal
        showCreateModal={showCreateModal}
        showEditModal={showEditModal}
        editingUser={editingUser}
        formData={formData}
        formError={formError}
        saving={saving}
        showPassword={showPassword}
        showConfirmPassword={showConfirmPassword}
        departments={departments}
        t={t}
        getRoleLabel={getRoleLabel}
        handleChange={handleChange}
        setShowPassword={setShowPassword}
        setShowConfirmPassword={setShowConfirmPassword}
        onClose={() => {
          setShowCreateModal(false);
          setShowEditModal(false);
          setFormError(null);
        }}
        onSubmit={showCreateModal ? handleCreateUser : handleUpdateUser}
      />

      {/* Change Password Modal */}
      {showPasswordModal && (
        <PasswordModal
          editingUser={editingUser}
          newPassword={newPassword}
          setNewPassword={setNewPassword}
          formError={formError}
          saving={saving}
          showPassword={showPassword}
          setShowPassword={setShowPassword}
          t={t}
          onClose={() => {
            setShowPasswordModal(false);
            setFormError(null);
          }}
          onSubmit={handleChangePassword}
        />
      )}

      {/* Bulk Assign Role Modal */}
      {showRoleModal && (
        <BulkRoleModal
          selectedUsers={selectedUsers}
          selectedRoleForAssign={selectedRoleForAssign}
          setSelectedRoleForAssign={setSelectedRoleForAssign}
          t={t}
          getRoleLabel={getRoleLabel}
          onClose={() => setShowRoleModal(false)}
          onAssign={handleBulkAssignRole}
        />
      )}

      <ToastContainer toasts={toasts} />
    </div>
  );
}
