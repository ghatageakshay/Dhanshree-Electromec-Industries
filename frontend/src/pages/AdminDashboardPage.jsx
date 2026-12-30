import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Ban,
  Briefcase,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Edit3,
  FileEdit,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageCircle,
  Package as PackageIcon,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  JobsByCategoryBarChart,
  JobStatusDonutChart,
} from '../components/admin/AdminCharts';
import { AdminNotificationBell } from '../components/admin/AdminNotificationBell';
import {
  AdminJobRequestsTab,
  AdminPackagesTab,
  AdminTransactionsTab,
  AdminWhatsAppTab,
} from '../components/admin/AdminPhase56Tabs';
import { AdminServiceEnquiriesTab } from '../components/admin/AdminServiceEnquiriesTab';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { apiRequest } from '../lib/api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { LanguageToggle } from '../components/ui/LanguageToggle';
import { EmptyState, SkeletonLoader } from '../components/ui/Feedback';

const EMPTY_JOB_FORM = {
  title: '',
  category: '',
  state: 'Maharashtra',
  district: 'Nanded',
  taluka: '',
  city: '',
  description: '',
  payRange: '',
  vacancies: 1,
  contactPerson: 'दत्ता बरेवाड',
  contactPhone: '7620260516',
  status: 'new',
};

const PAGE_SIZE = 10;

export function AdminDashboardPage() {
  const { lang, t } = useLanguage();
  const { user, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Data states
  const [dash, setDash] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [packages, setPackages] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  // Toolbar filters & pagination for Jobs
  const [jobSearch, setJobSearch] = useState('');
  const [jobStatusFilter, setJobStatusFilter] = useState('');
  const [jobCategoryFilter, setJobCategoryFilter] = useState('');
  const [jobDistrictFilter, setJobDistrictFilter] = useState('');
  const [jobPage, setJobPage] = useState(1);

  // Job modal
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [jobForm, setJobForm] = useState(EMPTY_JOB_FORM);

  // Worker search & grant plan modal
  const [workerSearch, setWorkerSearch] = useState('');
  const [grantWorker, setGrantWorker] = useState(null);
  const [grantPkgId, setGrantPkgId] = useState('');
  const [grantReason, setGrantReason] = useState('');
  const [whatsappJobId, setWhatsappJobId] = useState('');

  // Content editor
  const [contentForm, setContentForm] = useState({
    introTitleEn: '',
    introTitleMr: '',
    introBodyEn: '',
    introBodyMr: '',
  });

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dRes, jRes, wRes, cRes, pRes, pkgRes, aRes] = await Promise.all([
        apiRequest('/admin/dashboard'),
        apiRequest('/admin/jobs'),
        apiRequest(`/admin/workers?search=${encodeURIComponent(workerSearch)}`),
        apiRequest('/public/categories'),
        apiRequest('/public/content'),
        apiRequest('/public/packages'),
        apiRequest('/admin/audit-logs'),
      ]);
      setDash(dRes);
      setJobs(jRes.jobs || []);
      setWorkers(wRes.workers || []);
      setCategories(cRes.categories || []);
      setPackages(pkgRes.packages || []);
      setAuditLogs(aRes.logs || []);
      if (pRes.content) {
        setContentForm({
          introTitleEn: pRes.content.introTitleEn || '',
          introTitleMr: pRes.content.introTitleMr || '',
          introBodyEn: pRes.content.introBodyEn || '',
          introBodyMr: pRes.content.introBodyMr || '',
        });
      }
      if ((pkgRes.packages || []).length > 0 && !grantPkgId) {
        setGrantPkgId(pkgRes.packages[0]._id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [workerSearch, grantPkgId]);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== 'admin') {
      navigate('/admin/login');
      return;
    }
    loadAll();
  }, [authLoading, user, navigate, loadAll]);

  const openCreateJob = () => {
    setEditingJobId(null);
    setJobForm({
      ...EMPTY_JOB_FORM,
      category: categories[0]?._id || '',
    });
    setJobModalOpen(true);
  };

  const openEditJob = (job) => {
    setEditingJobId(job._id);
    setJobForm({
      title: job.title,
      category: job.category?._id || job.category || '',
      state: job.location?.state || 'Maharashtra',
      district: job.location?.district || '',
      taluka: job.location?.taluka || '',
      city: job.location?.city || '',
      description: job.description || '',
      payRange: job.payRange || '',
      vacancies: job.vacancies || 1,
      contactPerson: job.contactPerson || '',
      contactPhone: job.contactPhone || '',
      status: job.status || 'new',
    });
    setJobModalOpen(true);
  };

  const handleSaveJob = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: jobForm.title,
        category: jobForm.category,
        location: {
          state: jobForm.state,
          district: jobForm.district,
          taluka: jobForm.taluka,
          city: jobForm.city,
        },
        description: jobForm.description,
        payRange: jobForm.payRange,
        vacancies: Number(jobForm.vacancies) || 1,
        contactPerson: jobForm.contactPerson,
        contactPhone: jobForm.contactPhone,
        status: jobForm.status,
      };
      if (editingJobId) {
        await apiRequest(`/admin/jobs/${editingJobId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Job updated');
      } else {
        await apiRequest('/admin/jobs', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Job created');
      }
      setJobModalOpen(false);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCloseJob = async (id) => {
    try {
      await apiRequest(`/admin/jobs/${id}/close`, { method: 'PATCH' });
      notify('Job closed');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteJob = async (id) => {
    if (!window.confirm('Delete this job permanently?')) return;
    try {
      await apiRequest(`/admin/jobs/${id}`, { method: 'DELETE' });
      notify('Job deleted');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleExportJobs = async () => {
    const token = localStorage.getItem('de_token');
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const res = await fetch(`${apiUrl}/admin/jobs/export`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const csv = await res.text();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'jobs-export.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleToggleBlock = async (workerId, nextBlocked) => {
    try {
      await apiRequest(`/admin/workers/${workerId}/block`, {
        method: 'PATCH',
        body: JSON.stringify({ isBlocked: nextBlocked }),
      });
      notify(nextBlocked ? 'Worker blocked' : 'Worker unblocked');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGrantPlan = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/admin/workers/${grantWorker.user._id}/grant-plan`, {
        method: 'POST',
        body: JSON.stringify({ packageId: grantPkgId, reason: grantReason }),
      });
      setGrantWorker(null);
      setGrantReason('');
      notify('Subscription granted / extended');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveContent = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/content', {
        method: 'PUT',
        body: JSON.stringify(contentForm),
      });
      notify('Company content updated');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const pendingReqCount = dash?.stats?.pendingJobRequests || 0;
  const pendingEnquiryCount = dash?.stats?.pendingServiceEnquiries || 0;
  const failedMsgCount = dash?.stats?.messagesFailed || 0;

  const navGroups = [
    {
      label: 'CORE MANAGEMENT',
      items: [
        { id: 'dashboard', label: t('admin.dashboard'), icon: LayoutDashboard },
        { id: 'jobs', label: t('admin.jobs'), icon: Briefcase },
        { id: 'jobRequests', label: t('admin.jobRequests'), icon: Send, badge: pendingReqCount },
        {
          id: 'serviceEnquiries',
          label: lang === 'mr' ? 'सेवा चौकशी' : 'Service Enquiries',
          icon: FileEdit,
          badge: pendingEnquiryCount,
        },
        { id: 'workers', label: t('admin.workers'), icon: Users },
        { id: 'content', label: t('admin.content'), icon: Settings },
      ],
    },
    {
      label: 'ANALYTICS & REPORTS',
      items: [{ id: 'audit', label: t('admin.audit'), icon: Activity }],
    },
    {
      label: 'FINANCIAL',
      items: [
        { id: 'packages', label: t('admin.packages'), icon: PackageIcon },
        { id: 'transactions', label: t('admin.transactions'), icon: Receipt },
      ],
    },
    {
      label: 'COMMUNICATION',
      items: [
        {
          id: 'whatsapp',
          label: t('admin.whatsapp'),
          icon: MessageCircle,
          badge: failedMsgCount,
        },
      ],
    },
  ];

  const tabTitles = {
    dashboard: t('admin.dashboard'),
    jobs: t('admin.jobs'),
    jobRequests: t('admin.jobRequests'),
    serviceEnquiries: lang === 'mr' ? 'ग्राहक सेवा चौकशी' : 'Service Enquiries',
    workers: t('admin.workers'),
    content: t('admin.content'),
    audit: t('admin.audit'),
    packages: t('admin.packages'),
    transactions: t('admin.transactions'),
    whatsapp: t('admin.whatsapp'),
  };

  const uniqueDistricts = Array.from(
    new Set(jobs.map((j) => j.location?.district).filter(Boolean))
  );

  const filteredJobs = jobs.filter((j) => {
    if (jobStatusFilter && j.status !== jobStatusFilter) return false;
    if (jobCategoryFilter && (j.category?._id || j.category) !== jobCategoryFilter) {
      return false;
    }
    if (jobDistrictFilter && j.location?.district !== jobDistrictFilter) return false;
    if (jobSearch.trim()) {
      const q = jobSearch.trim().toLowerCase();
      const matchTitle = j.title?.toLowerCase().includes(q);
      const matchDist = j.location?.district?.toLowerCase().includes(q);
      if (!matchTitle && !matchDist) return false;
    }
    return true;
  });

  const totalJobPages = Math.max(1, Math.ceil(filteredJobs.length / PAGE_SIZE));
  const safeJobPage = Math.min(jobPage, totalJobPages);
  const pagedJobs = filteredJobs.slice(
    (safeJobPage - 1) * PAGE_SIZE,
    safeJobPage * PAGE_SIZE
  );

  const kpi4Cards = dash
    ? [
        {
          label: 'Total Jobs',
          value: dash.stats.totalJobs ?? jobs.length,
          sub: `${dash.stats.openJobs} open positions`,
          pill: `${categories.length} services`,
          pillColor: 'bg-emerald-50 text-emerald-700',
          iconBg: 'bg-blue-600 text-white',
          icon: Briefcase,
          onClick: () => setTab('jobs'),
        },
        {
          label: t('admin.openJobs'),
          value: dash.stats.openJobs,
          sub: 'Currently accepting requests',
          pill: 'Active',
          pillColor: 'bg-emerald-50 text-emerald-700',
          iconBg: 'bg-emerald-500 text-white',
          icon: CheckCircle2,
          onClick: () => {
            setJobStatusFilter('new');
            setTab('jobs');
          },
        },
        {
          label: t('admin.jobRequests'),
          value: dash.stats.pendingJobRequests || 0,
          sub: 'Awaiting WhatsApp dispatch',
          pill: dash.stats.pendingJobRequests || 0,
          pillColor: 'bg-amber-50 text-amber-700',
          iconBg: 'bg-orange-500 text-white',
          icon: Clock,
          onClick: () => setTab('jobRequests'),
        },
        {
          label: t('admin.activeSubs'),
          value: dash.stats.activeSubscriptions,
          sub: `${dash.stats.totalWorkers} total workers`,
          pill: `₹${dash.stats.totalRevenueInr}`,
          pillColor: 'bg-purple-50 text-purple-700',
          iconBg: 'bg-purple-600 text-white',
          icon: Users,
          onClick: () => setTab('workers'),
        },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-100/70 flex flex-col md:flex-row">
      {/* Left Sidebar (Fixed on Desktop, Hero Navy & Gold Theme) */}
      <aside className="md:fixed md:inset-y-0 md:left-0 md:w-64 md:h-screen md:overflow-y-auto z-30 bg-gradient-to-b from-[#061a36] via-[#092145] to-[#061a36] text-white border-b md:border-b-0 md:border-r border-white/10 flex flex-col justify-between shrink-0 shadow-xl">
        <div className="p-4">
          {/* Sidebar Brand Header */}
          <div className="flex items-center gap-3 pb-4 mb-4 border-b border-white/10">
            <div className="w-10 h-10 rounded-xl bg-[#ffcb45] text-[#061a36] flex items-center justify-center shrink-0 shadow-md">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="font-heading font-extrabold text-sm text-white leading-tight">
                Dhanashree Admin
              </div>
              <div className="text-[11px] text-[#9eb8e2] font-medium">
                Management Dashboard
              </div>
            </div>
          </div>

          {/* Mobile horizontal pills */}
          <div className="flex md:hidden gap-2 overflow-x-auto pb-2">
            {navGroups.flatMap((g) => g.items).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#ffcb45] text-[#061a36] shadow-sm'
                      : 'bg-white/10 text-[#dce8ff] hover:bg-white/15'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        active ? 'bg-[#061a36] text-[#ffcb45]' : 'bg-[#ffcb45] text-[#061a36]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Desktop Grouped Navigation */}
          <div className="hidden md:block space-y-5">
            {navGroups.map((group) => (
              <div key={group.label}>
                <div className="px-3 mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#8fb1e3]">
                  {group.label}
                </div>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTab(item.id)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                          active
                            ? 'bg-[#124fbe] text-white font-bold border border-[#ffcb45]/50 shadow-md shadow-black/25'
                            : 'text-[#d8e6ff] hover:bg-white/10 hover:text-white border border-transparent'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              active ? 'text-[#ffcb45]' : 'text-[#8fb1e3]'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-[#ffcb45] text-[#061a36]">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Admin Profile Card */}
        <div className="hidden md:flex items-center justify-between gap-2 p-4 border-t border-white/10 bg-[#041226]/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#ffcb45] text-[#061a36] flex items-center justify-center text-xs font-extrabold shrink-0 shadow-sm">
              A
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">
                {user?.email || 'Admin'}
              </div>
              <div className="text-[11px] text-[#9eb8e2]">Super Administrator</div>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              navigate('/', { replace: true });
              await logout();
            }}
            title={t('nav.logout')}
            className="p-2 rounded-lg text-[#9eb8e2] hover:text-red-300 hover:bg-red-500/20 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 md:pl-64">
        {/* Top Workspace Header */}
        <div className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-heading font-extrabold text-navy">
              {tabTitles[tab] || t('admin.dashboard')}
            </h1>
            <div className="text-xs text-slate-400 font-medium mt-0.5">
              Dashboard / <span className="text-slate-600">{tabTitles[tab]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
            <LanguageToggle variant="light" />

            <AdminNotificationBell
              notifications={dash?.notifications || []}
              onNavigate={(target) => setTab(target)}
            />

            <button
              type="button"
              onClick={() => setTab('content')}
              aria-label="Settings"
              className="w-10 h-10 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
            >
              <Settings className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={async () => {
                navigate('/', { replace: true });
                await logout();
              }}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#061a36] hover:bg-red-600 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span>{t('nav.logout')}</span>
            </button>
          </div>
        </div>

        {/* Workspace Content */}
        <div className="p-4 sm:p-6 space-y-5 max-w-7xl w-full mx-auto">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-700 text-sm font-semibold">
              {error}
            </div>
          )}
          {toast && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-500 text-emerald-800 text-sm font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{toast}</span>
            </div>
          )}

          {/* Action & Filter Toolbar (shown on Dashboard & Jobs) */}
          {(tab === 'dashboard' || tab === 'jobs') && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={jobStatusFilter}
                  onChange={(e) => {
                    setJobStatusFilter(e.target.value);
                    setJobPage(1);
                  }}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-navy outline-none"
                >
                  <option value="">All Statuses</option>
                  <option value="new">New</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="closed">Closed</option>
                </select>

                <select
                  value={jobCategoryFilter}
                  onChange={(e) => {
                    setJobCategoryFilter(e.target.value);
                    setJobPage(1);
                  }}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-navy outline-none"
                >
                  <option value="">All Services</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {lang === 'mr' ? c.nameMr : c.nameEn}
                    </option>
                  ))}
                </select>

                <select
                  value={jobDistrictFilter}
                  onChange={(e) => {
                    setJobDistrictFilter(e.target.value);
                    setJobPage(1);
                  }}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-navy outline-none"
                >
                  <option value="">All Districts</option>
                  {uniqueDistricts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={openCreateJob}
                  className="bg-emerald-600 border-emerald-600 hover:bg-emerald-700"
                >
                  <Plus className="w-4 h-4" />
                  Add New Job
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleExportJobs}
                  className="bg-orange-600 border-orange-600 hover:bg-orange-700"
                >
                  <Download className="w-4 h-4" />
                  Export Data
                </Button>
                <Button variant="secondary" size="sm" onClick={loadAll}>
                  <RefreshCw className="w-4 h-4" />
                  Refresh
                </Button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <SkeletonLoader className="h-28" />
              <SkeletonLoader className="h-28" />
              <SkeletonLoader className="h-28" />
              <SkeletonLoader className="h-28" />
            </div>
          ) : (
            <>
              {/* DASHBOARD TAB */}
              {tab === 'dashboard' && dash && (
                <div className="space-y-5">
                  {/* 4-Column KPI Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {kpi4Cards.map((kpi) => {
                      const Icon = kpi.icon;
                      return (
                        <button
                          key={kpi.label}
                          type="button"
                          onClick={kpi.onClick}
                          className="text-left bg-white border border-slate-200 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all cursor-pointer"
                        >
                          <div className="flex items-center justify-between mb-3">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center ${kpi.iconBg}`}
                            >
                              <Icon className="w-5 h-5" />
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${kpi.pillColor}`}
                            >
                              {kpi.pill}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-slate-500">
                            {kpi.label}
                          </div>
                          <div className="text-2xl sm:text-3xl font-heading font-extrabold text-navy mt-0.5">
                            {kpi.value}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1">
                            {kpi.sub}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* 4-Column Revenue & Business Stats Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <button
                      type="button"
                      onClick={() => setTab('transactions')}
                      className="text-left bg-gradient-to-br from-navy to-royal text-white rounded-2xl p-5 shadow-sm hover:shadow-md transition-all cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-amber-300 uppercase tracking-wide">
                          {lang === 'mr' ? 'एकूण उत्पन्न' : 'Total Revenue'}
                        </span>
                        <IndianRupee className="w-5 h-5 text-bright-yellow" />
                      </div>
                      <div className="text-2xl sm:text-3xl font-heading font-extrabold">
                        ₹{(dash.stats.totalRevenueInr || 0).toLocaleString('en-IN')}
                      </div>
                      <div className="text-[11px] text-slate-200 mt-1">
                        {dash.stats.totalPaidTransactions || 0}{' '}
                        {lang === 'mr' ? 'यशस्वी पेमेंट्स' : 'paid transactions'}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTab('transactions')}
                      className="text-left bg-white border border-slate-200 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-emerald-700 uppercase tracking-wide">
                          {lang === 'mr' ? 'चालू महिन्याचे उत्पन्न' : 'Current Month Revenue'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700">
                          {new Date().toLocaleString(lang === 'mr' ? 'mr-IN' : 'en-IN', {
                            month: 'short',
                          })}
                        </span>
                      </div>
                      <div className="text-2xl sm:text-3xl font-heading font-extrabold text-navy">
                        ₹{(dash.stats.currentMonthRevenueInr || 0).toLocaleString('en-IN')}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        {dash.stats.currentMonthTransactions || 0}{' '}
                        {lang === 'mr' ? 'या महिन्यातील पेमेंट्स' : 'payments this month'}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTab('transactions')}
                      className="text-left bg-white border border-slate-200 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-blue-700 uppercase tracking-wide">
                          {lang === 'mr' ? 'आजचे उत्पन्न' : "Today's Revenue"}
                        </span>
                        <CreditCard className="w-5 h-5 text-blue-600" />
                      </div>
                      <div className="text-2xl sm:text-3xl font-heading font-extrabold text-navy">
                        ₹{(dash.stats.todayRevenueInr || 0).toLocaleString('en-IN')}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        {lang === 'mr' ? 'आजची एकूण जमा रक्कम' : 'Collected today'}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTab('workers')}
                      className="text-left bg-white border border-slate-200 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-orange-700 uppercase tracking-wide">
                          {lang === 'mr' ? 'संपणारे प्लॅन्स (७ दिवस)' : 'Expiring Plans (7d)'}
                        </span>
                        <MessageCircle className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div className="text-2xl sm:text-3xl font-heading font-extrabold text-navy">
                        {dash.stats.expiringSubscriptions || 0}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        {lang === 'mr'
                          ? `पाठवलेले मेसेज: ${dash.stats.messagesSent || 0}`
                          : `WhatsApp sent: ${dash.stats.messagesSent || 0}`}
                      </div>
                    </button>
                  </div>

                  {/* 2-Column Charts Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <JobStatusDonutChart
                      jobsByStatus={dash.charts?.jobsByStatus || []}
                      onSelectStatus={(st) => {
                        setJobStatusFilter(st);
                        setJobPage(1);
                      }}
                    />
                    <JobsByCategoryBarChart
                      jobsByCategory={dash.charts?.jobsByCategory || []}
                      lang={lang}
                    />
                  </div>
                </div>
              )}

              {/* RECENT JOBS / JOB MANAGEMENT DATA TABLE (shown on Dashboard & Jobs tab) */}
              {(tab === 'dashboard' || tab === 'jobs') && (
                <Card className="border border-slate-200 overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-white">
                    <h2 className="font-heading font-extrabold text-base text-navy">
                      Recent Jobs ({filteredJobs.length})
                    </h2>
                    <div className="flex items-center gap-1.5">
                      {[
                        { key: '', label: 'All' },
                        { key: 'new', label: 'New' },
                        { key: 'ongoing', label: 'Ongoing' },
                        { key: 'closed', label: 'Closed' },
                      ].map((pill) => (
                        <button
                          key={pill.key || 'all'}
                          type="button"
                          onClick={() => {
                            setJobStatusFilter(pill.key);
                            setJobPage(1);
                          }}
                          className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                            jobStatusFilter === pill.key
                              ? 'bg-navy text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {pill.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {pagedJobs.length === 0 ? (
                    <div className="p-8">
                      <EmptyState icon={Briefcase} title={t('common.emptyTitle')} />
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                            <th className="py-3 px-4">Job Details</th>
                            <th className="py-3 px-4">Service</th>
                            <th className="py-3 px-4">Location</th>
                            <th className="py-3 px-4">Pay &amp; Vacancies</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                          {pagedJobs.map((job) => (
                            <tr key={job._id} className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-3.5 px-4 max-w-xs">
                                <div className="font-heading font-bold text-navy truncate">
                                  {job.title}
                                </div>
                                <div className="text-xs text-slate-400 truncate">
                                  {job.description}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span className="text-xs font-semibold text-slate-700">
                                  {lang === 'mr' ? job.category?.nameMr : job.category?.nameEn}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                  {job.location?.district}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <div className="text-xs font-bold text-emerald-700">
                                  {job.payRange || 'As per norms'}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {job.vacancies} vacancies
                                </div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <Badge variant={job.status}>{job.status}</Badge>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    title="Send on WhatsApp"
                                    onClick={() => {
                                      setWhatsappJobId(job._id);
                                      setTab('whatsapp');
                                    }}
                                    className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                                  >
                                    <MessageCircle className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Edit"
                                    onClick={() => openEditJob(job)}
                                    className="p-1.5 rounded-lg text-royal hover:bg-blue-50 cursor-pointer"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  {job.status !== 'closed' && (
                                    <button
                                      type="button"
                                      title="Close Job"
                                      onClick={() => handleCloseJob(job._id)}
                                      className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 cursor-pointer"
                                    >
                                      <CheckCircle2 className="w-4 h-4" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    title="Delete"
                                    onClick={() => handleDeleteJob(job._id)}
                                    className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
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
                  )}

                  {/* Pagination Footer */}
                  <div className="px-5 py-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 bg-white">
                    <span>
                      Showing {(safeJobPage - 1) * PAGE_SIZE + 1} to{' '}
                      {Math.min(safeJobPage * PAGE_SIZE, filteredJobs.length)} of{' '}
                      {filteredJobs.length} jobs
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeJobPage <= 1}
                        onClick={() => setJobPage((p) => Math.max(1, p - 1))}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                      >
                        Previous
                      </button>
                      <span className="px-3 py-1.5 rounded-lg bg-royal text-white font-bold">
                        {safeJobPage} / {totalJobPages}
                      </span>
                      <button
                        type="button"
                        disabled={safeJobPage >= totalJobPages}
                        onClick={() => setJobPage((p) => Math.min(totalJobPages, p + 1))}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </Card>
              )}

              {/* WORKERS TAB */}
              {tab === 'workers' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                    <h2 className="text-xl font-heading font-extrabold text-navy">
                      {t('admin.workers')} ({workers.length})
                    </h2>
                    <div className="relative w-full sm:w-72">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={workerSearch}
                        onChange={(e) => setWorkerSearch(e.target.value)}
                        placeholder="Search mobile or name..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-royal"
                      />
                    </div>
                  </div>

                  {workers.length === 0 ? (
                    <EmptyState icon={Users} title={t('common.emptyTitle')} />
                  ) : (
                    <div className="grid grid-cols-1 gap-3">
                      {workers.map(({ user: w, profile, subscription }) => (
                        <Card
                          key={w._id}
                          className="p-4 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-heading font-extrabold text-lg text-navy">
                                {profile?.name || 'Unnamed Worker'}
                              </span>
                              {w.isBlocked && <Badge variant="expired">Blocked</Badge>}
                              {subscription ? (
                                <Badge variant="active">
                                  Active ({new Date(subscription.endDate).toLocaleDateString()})
                                </Badge>
                              ) : (
                                <Badge variant="info">No Plan</Badge>
                              )}
                            </div>
                            <div className="text-xs font-semibold text-slate-500 mt-0.5">
                              Mobile: {w.mobile} • WhatsApp Opt-in:{' '}
                              {profile?.whatsappOptIn ? 'Yes' : 'No'}
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <Button
                              variant="yellow"
                              size="sm"
                              onClick={() => setGrantWorker({ user: w, profile })}
                            >
                              <CreditCard className="w-4 h-4" />
                              {t('admin.grantPlan')}
                            </Button>
                            <Button
                              variant={w.isBlocked ? 'secondary' : 'outline'}
                              size="sm"
                              onClick={() => handleToggleBlock(w._id, !w.isBlocked)}
                            >
                              <Ban className="w-4 h-4" />
                              {w.isBlocked ? t('admin.unblock') : t('admin.block')}
                            </Button>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* COMPANY CONTENT / SETTINGS TAB */}
              {tab === 'content' && (
                <Card className="p-6 border border-slate-200">
                  <h2 className="text-xl font-heading font-extrabold text-navy mb-4">
                    {t('admin.content')}
                  </h2>
                  <form onSubmit={handleSaveContent} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-navy mb-1">
                          Intro Title (English)
                        </label>
                        <input
                          type="text"
                          required
                          value={contentForm.introTitleEn}
                          onChange={(e) =>
                            setContentForm({ ...contentForm, introTitleEn: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-royal"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-navy mb-1">
                          Intro Title (Marathi)
                        </label>
                        <input
                          type="text"
                          required
                          value={contentForm.introTitleMr}
                          onChange={(e) =>
                            setContentForm({ ...contentForm, introTitleMr: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-royal"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-navy mb-1">
                        Intro Body (English)
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={contentForm.introBodyEn}
                        onChange={(e) =>
                          setContentForm({ ...contentForm, introBodyEn: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-royal"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-navy mb-1">
                        Intro Body (Marathi)
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={contentForm.introBodyMr}
                        onChange={(e) =>
                          setContentForm({ ...contentForm, introBodyMr: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-royal"
                      />
                    </div>
                    <Button type="submit" variant="primary">
                      {t('admin.saveContent')}
                    </Button>
                  </form>
                </Card>
              )}

              {/* AUDIT LOGS TAB */}
              {tab === 'audit' && (
                <Card className="p-5 border border-slate-200">
                  <h2 className="text-xl font-heading font-extrabold text-navy mb-4">
                    {t('admin.audit')}
                  </h2>
                  <div className="space-y-2.5">
                    {auditLogs.map((log) => (
                      <div
                        key={log._id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-bold text-poster-red mr-2">{log.action}</span>
                          <span className="text-navy font-semibold">
                            by {log.actorId?.email || log.actorId?.mobile || 'Admin'}
                          </span>
                          {log.targetCollection && (
                            <span className="text-slate-500 ml-2">({log.targetCollection})</span>
                          )}
                        </div>
                        <span className="text-slate-400">
                          {new Date(log.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {tab === 'packages' && (
                <AdminPackagesTab notify={notify} setError={setError} />
              )}

              {tab === 'transactions' && (
                <AdminTransactionsTab
                  packages={packages}
                  notify={notify}
                  setError={setError}
                />
              )}

              {tab === 'whatsapp' && (
                <AdminWhatsAppTab
                  jobs={jobs}
                  initialJobId={whatsappJobId}
                  notify={notify}
                  setError={setError}
                />
              )}

              {tab === 'jobRequests' && (
                <AdminJobRequestsTab notify={notify} setError={setError} />
              )}

              {tab === 'serviceEnquiries' && (
                <AdminServiceEnquiriesTab notify={notify} setError={setError} />
              )}
            </>
          )}
        </div>
      </div>

      {/* Create/Edit Job Modal */}
      {jobModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-xs overflow-y-auto">
          <Card className="max-w-lg w-full p-6 relative border-4 border-bright-yellow my-8">
            <button
              type="button"
              onClick={() => setJobModalOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 text-navy flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-xl font-heading font-extrabold text-navy mb-4">
              {editingJobId ? 'Edit Job' : t('admin.createJob')}
            </h3>
            <form onSubmit={handleSaveJob} className="space-y-3 text-sm">
              <input
                type="text"
                required
                placeholder="Job Title"
                value={jobForm.title}
                onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  required
                  value={jobForm.category}
                  onChange={(e) => setJobForm({ ...jobForm, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {lang === 'mr' ? c.nameMr : c.nameEn}
                    </option>
                  ))}
                </select>
                <select
                  value={jobForm.status}
                  onChange={(e) => setJobForm({ ...jobForm, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                >
                  <option value="new">New</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="District"
                  value={jobForm.district}
                  onChange={(e) => setJobForm({ ...jobForm, district: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                />
                <input
                  type="text"
                  placeholder="Taluka"
                  value={jobForm.taluka}
                  onChange={(e) => setJobForm({ ...jobForm, taluka: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                />
              </div>
              <textarea
                rows={3}
                required
                placeholder="Job Description"
                value={jobForm.description}
                onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Pay Range (e.g. ₹20,000/mo)"
                  value={jobForm.payRange}
                  onChange={(e) => setJobForm({ ...jobForm, payRange: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                />
                <input
                  type="number"
                  min={1}
                  placeholder="Vacancies"
                  value={jobForm.vacancies}
                  onChange={(e) => setJobForm({ ...jobForm, vacancies: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Contact Person"
                  value={jobForm.contactPerson}
                  onChange={(e) => setJobForm({ ...jobForm, contactPerson: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                />
                <input
                  type="text"
                  placeholder="Contact Phone"
                  value={jobForm.contactPhone}
                  onChange={(e) => setJobForm({ ...jobForm, contactPhone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                />
              </div>
              <Button type="submit" variant="primary" size="lg" className="w-full">
                Save Job
              </Button>
            </form>
          </Card>
        </div>
      )}

      {/* Manual Grant/Extend Plan Modal */}
      {grantWorker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-xs">
          <Card className="max-w-md w-full p-6 relative border-4 border-bright-yellow">
            <button
              type="button"
              onClick={() => setGrantWorker(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 text-navy flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-xl font-heading font-extrabold text-navy mb-2">
              {t('admin.grantPlan')}
            </h3>
            <p className="text-xs font-bold text-royal mb-4">
              Worker: {grantWorker.profile?.name || grantWorker.user.mobile}
            </p>
            <form onSubmit={handleGrantPlan} className="space-y-3 text-sm">
              <select
                value={grantPkgId}
                onChange={(e) => setGrantPkgId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
              >
                {packages.map((p) => (
                  <option key={p._id} value={p._id}>
                    {lang === 'mr' ? p.nameMr : p.nameEn} ({p.durationDays} days - ₹{p.priceInr})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                minLength={3}
                placeholder="Recorded reason (e.g. Cash received at office)"
                value={grantReason}
                onChange={(e) => setGrantReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
              />
              <Button type="submit" variant="primary" size="lg" className="w-full">
                Confirm Plan Grant
              </Button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
