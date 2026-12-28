import { useCallback, useEffect, useState } from 'react';
import {
  CheckSquare,
  Download,
  MessageCircle,
  Package as PackageIcon,
  Plus,
  RefreshCw,
  Send,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { apiRequest } from '../../lib/api';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/Feedback';

export function AdminPackagesTab({ notify, setError }) {
  const { lang } = useLanguage();
  const isMr = lang === 'mr';
  const [packages, setPackages] = useState([]);
  const [savingId, setSavingId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newPlan, setNewPlan] = useState({
    nameEn: '',
    nameMr: '',
    priceInr: 299,
    durationDays: 60,
    featuresEnText: '',
    featuresMrText: '',
    isActive: true,
    isRecommended: false,
  });

  const load = useCallback(() => {
    apiRequest('/admin/packages')
      .then((res) =>
        setPackages(
          (res.packages || []).map((p) => ({
            ...p,
            featuresEnText: (p.featuresEn || []).join('\n'),
            featuresMrText: (p.featuresMr || []).join('\n'),
          }))
        )
      )
      .catch((err) => setError(err.message));
  }, [setError]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newPlan.nameEn.trim()) {
      setError(isMr ? 'कृपया प्लॅनचे इंग्रजी नाव टाका.' : 'Please enter the plan title in English.');
      return;
    }
    setCreating(true);
    try {
      await apiRequest('/admin/packages', {
        method: 'POST',
        body: JSON.stringify({
          nameEn: newPlan.nameEn.trim(),
          nameMr: newPlan.nameMr.trim() || newPlan.nameEn.trim(),
          priceInr: Number(newPlan.priceInr),
          durationDays: Number(newPlan.durationDays),
          featuresEn: newPlan.featuresEnText,
          featuresMr: newPlan.featuresMrText,
          isActive: newPlan.isActive,
          isRecommended: newPlan.isRecommended,
        }),
      });
      notify(isMr ? 'नवीन प्लॅन तयार केला!' : `Created plan "${newPlan.nameEn.trim()}"`);
      setNewPlan({
        nameEn: '',
        nameMr: '',
        priceInr: 299,
        durationDays: 60,
        featuresEnText: '',
        featuresMrText: '',
        isActive: true,
        isRecommended: false,
      });
      setShowAddForm(false);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleUpdate = async (pkg) => {
    setSavingId(pkg._id);
    try {
      await apiRequest(`/admin/packages/${pkg._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          nameEn: pkg.nameEn,
          nameMr: pkg.nameMr,
          priceInr: Number(pkg.priceInr),
          durationDays: Number(pkg.durationDays),
          featuresEn: pkg.featuresEnText,
          featuresMr: pkg.featuresMrText,
          isActive: pkg.isActive,
          isRecommended: pkg.isRecommended,
        }),
      });
      notify(isMr ? `प्लॅन जतन केला: ${pkg.nameMr || pkg.nameEn}` : `Updated ${pkg.nameEn}`);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (pkg) => {
    if (!window.confirm(isMr ? `"${pkg.nameMr || pkg.nameEn}" हा प्लॅन हटवायचा का?` : `Delete plan "${pkg.nameEn}"?`)) {
      return;
    }
    try {
      await apiRequest(`/admin/packages/${pkg._id}`, { method: 'DELETE' });
      notify(isMr ? 'प्लॅन हटवला' : `Deleted ${pkg.nameEn}`);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const updateField = (id, field, val) => {
    setPackages((prev) =>
      prev.map((p) => (p._id === id ? { ...p, [field]: val } : p))
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-heading font-extrabold text-navy">
          {isMr ? 'सबस्क्रिप्शन प्लॅन्स' : 'Subscription Packages'}
        </h2>
        <Button
          variant="primary"
          size="sm"
          onClick={() => setShowAddForm((prev) => !prev)}
        >
          {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showAddForm
            ? isMr
              ? 'बंद करा'
              : 'Close'
            : isMr
            ? 'नवीन प्लॅन जोडा'
            : 'Add New Plan'}
        </Button>
      </div>

      {showAddForm && (
        <Card className="p-5 border-2 border-bright-yellow bg-amber-50/30">
          <form onSubmit={handleCreate} className="space-y-3">
            <h3 className="font-heading font-extrabold text-base text-navy">
              {isMr ? 'नवीन प्लॅन तयार करा' : 'Create New Plan'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-royal">
                  {isMr ? 'प्लॅनचे नाव (English) *' : 'Plan Title (English) *'}
                </label>
                <input
                  type="text"
                  required
                  value={newPlan.nameEn}
                  onChange={(e) => setNewPlan((p) => ({ ...p, nameEn: e.target.value }))}
                  placeholder="e.g. 6 Months Plan"
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-royal">
                  {isMr ? 'प्लॅनचे नाव (मराठी)' : 'Plan Title (Marathi)'}
                </label>
                <input
                  type="text"
                  value={newPlan.nameMr}
                  onChange={(e) => setNewPlan((p) => ({ ...p, nameMr: e.target.value }))}
                  placeholder="उदा. ६ महिन्यांचा प्लॅन"
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-royal">
                  {isMr ? 'किंमत (INR) *' : 'Price (INR) *'}
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={newPlan.priceInr}
                  onChange={(e) => setNewPlan((p) => ({ ...p, priceInr: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-royal">
                  {isMr ? 'कालावधी (दिवस) *' : 'Duration (Days) *'}
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={newPlan.durationDays}
                  onChange={(e) => setNewPlan((p) => ({ ...p, durationDays: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-royal">
                  {isMr ? 'वैशिष्ट्ये (English, एक ओळ एक)' : 'Features (English, one per line)'}
                </label>
                <textarea
                  rows={3}
                  value={newPlan.featuresEnText}
                  onChange={(e) => setNewPlan((p) => ({ ...p, featuresEnText: e.target.value }))}
                  placeholder="Full job details&#10;WhatsApp alerts"
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-royal">
                  {isMr ? 'वैशिष्ट्ये (मराठी, एक ओळ एक)' : 'Features (Marathi, one per line)'}
                </label>
                <textarea
                  rows={3}
                  value={newPlan.featuresMrText}
                  onChange={(e) => setNewPlan((p) => ({ ...p, featuresMrText: e.target.value }))}
                  placeholder="पूर्ण कामाचा तपशील&#10;व्हॉट्सअॅप अलर्ट"
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                />
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs font-bold text-navy">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newPlan.isActive}
                  onChange={(e) => setNewPlan((p) => ({ ...p, isActive: e.target.checked }))}
                />
                {isMr ? 'सक्रिय' : 'Active'}
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newPlan.isRecommended}
                  onChange={(e) =>
                    setNewPlan((p) => ({ ...p, isRecommended: e.target.checked }))
                  }
                />
                {isMr ? 'लोकप्रिय (Recommended)' : 'Recommended'}
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowAddForm(false)}>
                {isMr ? 'रद्द करा' : 'Cancel'}
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={creating}>
                <Plus className="w-4 h-4" />
                {creating
                  ? isMr
                    ? 'तयार करत आहे...'
                    : 'Creating...'
                  : isMr
                  ? 'प्लॅन जोडा'
                  : 'Create Plan'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {packages.map((pkg) => (
          <Card key={pkg._id} className="p-5 space-y-3 border border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <div className="font-heading font-extrabold text-base text-navy flex items-center gap-1.5 truncate">
                <PackageIcon className="w-4 h-4 text-royal shrink-0" />
                <span className="truncate">{isMr ? pkg.nameMr : pkg.nameEn}</span>
              </div>
              <Badge variant={pkg.isActive ? 'active' : 'expired'}>
                {pkg.isActive ? (isMr ? 'सक्रिय' : 'Active') : isMr ? 'बंद' : 'Inactive'}
              </Badge>
            </div>

            <div>
              <label className="text-xs font-bold text-royal">
                {isMr ? 'शीर्षक (English)' : 'Title (English)'}
              </label>
              <input
                type="text"
                value={pkg.nameEn || ''}
                onChange={(e) => updateField(pkg._id, 'nameEn', e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-royal">
                {isMr ? 'शीर्षक (मराठी)' : 'Title (Marathi)'}
              </label>
              <input
                type="text"
                value={pkg.nameMr || ''}
                onChange={(e) => updateField(pkg._id, 'nameMr', e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs font-bold text-royal">
                  {isMr ? 'किंमत (INR)' : 'Price (INR)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={pkg.priceInr}
                  onChange={(e) => updateField(pkg._id, 'priceInr', e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-royal">
                  {isMr ? 'कालावधी (दिवस)' : 'Duration (Days)'}
                </label>
                <input
                  type="number"
                  min={1}
                  value={pkg.durationDays}
                  onChange={(e) => updateField(pkg._id, 'durationDays', e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-royal">
                {isMr ? 'वैशिष्ट्ये (English)' : 'Features (English, one/line)'}
              </label>
              <textarea
                rows={2}
                value={pkg.featuresEnText || ''}
                onChange={(e) => updateField(pkg._id, 'featuresEnText', e.target.value)}
                className="w-full mt-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-royal">
                {isMr ? 'वैशिष्ट्ये (मराठी)' : 'Features (Marathi, one/line)'}
              </label>
              <textarea
                rows={2}
                value={pkg.featuresMrText || ''}
                onChange={(e) => updateField(pkg._id, 'featuresMrText', e.target.value)}
                className="w-full mt-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <div className="flex items-center gap-4 text-xs font-bold text-navy pt-1">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pkg.isActive}
                  onChange={(e) => updateField(pkg._id, 'isActive', e.target.checked)}
                />
                {isMr ? 'सक्रिय' : 'Active'}
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pkg.isRecommended}
                  onChange={(e) =>
                    updateField(pkg._id, 'isRecommended', e.target.checked)
                  }
                />
                {isMr ? 'लोकप्रिय' : 'Recommended'}
              </label>
            </div>

            <div className="flex gap-2">
              <Button
                variant="primary"
                size="sm"
                className="flex-1"
                disabled={savingId === pkg._id}
                onClick={() => handleUpdate(pkg)}
              >
                {savingId === pkg._id
                  ? isMr
                    ? 'जतन करत आहे...'
                    : 'Saving...'
                  : isMr
                  ? 'जतन करा'
                  : 'Save Plan'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDelete(pkg)}
                aria-label="Delete plan"
                className="text-red-600 border-red-200 hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AdminTransactionsTab({ packages, notify, setError }) {
  const [payments, setPayments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [offForm, setOffForm] = useState({
    mobile: '',
    packageId: packages[0]?._id || '',
    amountInr: packages[0]?.priceInr || 199,
    notes: 'Cash received at office',
  });

  const load = useCallback(() => {
    const q = statusFilter ? `?status=${statusFilter}` : '';
    apiRequest(`/admin/transactions${q}`)
      .then((res) => setPayments(res.payments || []))
      .catch((err) => setError(err.message));
  }, [statusFilter, setError]);

  useEffect(() => {
    load();
  }, [load]);

  const handleExportCsv = async () => {
    const token = localStorage.getItem('de_token');
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const res = await fetch(`${apiUrl}/admin/transactions/export`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const csv = await res.text();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transactions.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRecordOffline = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/transactions/offline', {
        method: 'POST',
        body: JSON.stringify(offForm),
      });
      setOfflineOpen(false);
      notify('Offline payment recorded and plan activated');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-heading font-extrabold text-navy">
          Transactions ({payments.length})
        </h2>
        <div className="flex flex-wrap gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border-2 border-royal/25 bg-white text-xs font-bold"
          >
            <option value="">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="created">Created</option>
            <option value="failed">Failed</option>
          </select>
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setOfflineOpen((v) => !v)}
          >
            <Plus className="w-4 h-4" />
            Record Offline
          </Button>
        </div>
      </div>

      {offlineOpen && (
        <Card className="p-5 border-bright-yellow">
          <h3 className="font-heading font-extrabold text-navy mb-3">
            Record Offline Payment
          </h3>
          <form onSubmit={handleRecordOffline} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm">
            <input
              type="tel"
              required
              maxLength={10}
              placeholder="Worker Mobile (10 digits)"
              value={offForm.mobile}
              onChange={(e) => setOffForm({ ...offForm, mobile: e.target.value })}
              className="px-3 py-2 rounded-xl border-2 border-royal/25"
            />
            <select
              value={offForm.packageId}
              onChange={(e) => {
                const pkg = packages.find((p) => p._id === e.target.value);
                setOffForm({
                  ...offForm,
                  packageId: e.target.value,
                  amountInr: pkg ? pkg.priceInr : offForm.amountInr,
                });
              }}
              className="px-3 py-2 rounded-xl border-2 border-royal/25"
            >
              {packages.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.nameEn} (₹{p.priceInr})
                </option>
              ))}
            </select>
            <input
              type="number"
              required
              placeholder="Amount INR"
              value={offForm.amountInr}
              onChange={(e) => setOffForm({ ...offForm, amountInr: e.target.value })}
              className="px-3 py-2 rounded-xl border-2 border-royal/25"
            />
            <Button type="submit" variant="primary" size="sm">
              Save Payment
            </Button>
          </form>
        </Card>
      )}

      {payments.length === 0 ? (
        <EmptyState title="No transactions yet" />
      ) : (
        <div className="space-y-2.5">
          {payments.map((p) => (
            <Card key={p._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
              <div>
                <div className="font-bold text-navy">
                  {p.userId?.mobile || 'Worker'} — {p.packageId?.nameEn} (₹{p.amountInr})
                </div>
                <div className="text-xs text-royal">
                  {p.receiptNumber || p._id} • {p.provider} •{' '}
                  {new Date(p.createdAt).toLocaleString()}
                </div>
              </div>
              <Badge variant={p.status === 'paid' ? 'active' : 'expired'}>
                {p.status}
              </Badge>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminWhatsAppTab({ jobs, initialJobId, notify, setError }) {
  const [selectedJobId, setSelectedJobId] = useState(
    initialJobId || jobs[0]?._id || ''
  );
  const [isUpdate, setIsUpdate] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [logs, setLogs] = useState([]);
  const [sending, setSending] = useState(false);

  const loadLogs = useCallback(() => {
    apiRequest('/admin/whatsapp/logs')
      .then((res) => setLogs(res.logs || []))
      .catch((err) => setError(err.message));
  }, [setError]);

  const loadPreview = useCallback(
    (jobId, updateFlag) => {
      if (!jobId) return;
      apiRequest(`/admin/whatsapp/preview/${jobId}?isUpdate=${updateFlag}`)
        .then((res) => {
          setPreviewData(res);
          setSelectedIds((res.recipients || []).map((r) => r.userId));
        })
        .catch((err) => setError(err.message));
    },
    [setError]
  );

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    if (initialJobId) setSelectedJobId(initialJobId);
  }, [initialJobId]);

  useEffect(() => {
    if (selectedJobId) loadPreview(selectedJobId, isUpdate);
  }, [selectedJobId, isUpdate, loadPreview]);

  const toggleRecipient = (uid) => {
    setSelectedIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSend = async () => {
    if (selectedIds.length === 0) return;
    setSending(true);
    try {
      const res = await apiRequest('/admin/whatsapp/send', {
        method: 'POST',
        body: JSON.stringify({
          jobId: selectedJobId,
          recipientUserIds: selectedIds,
          isUpdate,
        }),
      });
      notify(`Queued ${res.queuedCount} WhatsApp alert(s)`);
      loadPreview(selectedJobId, isUpdate);
      setTimeout(loadLogs, 500);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const handleRetry = async (logId) => {
    try {
      await apiRequest(`/admin/whatsapp/retry/${logId}`, { method: 'POST' });
      notify('Retry queued');
      setTimeout(loadLogs, 500);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2 font-heading font-extrabold text-xl text-navy">
          <MessageCircle className="w-5 h-5 text-emerald-600" />
          <span>Send Manual WhatsApp Job Alerts</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="flex-1 w-full px-3 py-2 rounded-xl border-2 border-royal/25 bg-white text-sm font-bold"
          >
            {jobs.map((j) => (
              <option key={j._id} value={j._id}>
                {j.title} ({j.status})
              </option>
            ))}
          </select>

          <label className="flex items-center gap-2 text-xs font-bold text-navy cursor-pointer">
            <input
              type="checkbox"
              checked={isUpdate}
              onChange={(e) => setIsUpdate(e.target.checked)}
            />
            Send as Update (allow re-sending)
          </label>
        </div>

        {previewData && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="bg-sky-blue/35 border border-royal/20 rounded-2xl p-4">
              <div className="text-xs font-bold text-royal mb-2">
                Message Template Preview ({previewData.preview.templateName})
              </div>
              <pre className="whitespace-pre-wrap text-xs sm:text-sm text-navy font-body">
                {previewData.preview.text}
              </pre>
            </div>

            <div className="bg-white border border-royal/20 rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <div className="text-xs font-bold text-royal mb-2">
                  Eligible Recipients ({selectedIds.length} / {previewData.recipientCount} selected)
                </div>
                {previewData.recipients.length === 0 ? (
                  <p className="text-xs text-royal/80">
                    No eligible workers match (must have active plan, WhatsApp opt-in, matching category &amp; location, and not already sent).
                  </p>
                ) : (
                  <div className="max-h-40 overflow-y-auto space-y-1.5">
                    {previewData.recipients.map((r) => {
                      const checked = selectedIds.includes(r.userId);
                      return (
                        <button
                          key={r.userId}
                          type="button"
                          onClick={() => toggleRecipient(r.userId)}
                          className="w-full flex items-center gap-2 text-left text-xs font-semibold text-navy hover:bg-sky-blue/30 p-1.5 rounded-lg cursor-pointer"
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Square className="w-4 h-4 text-royal/50" />
                          )}
                          <span>
                            {r.name} ({r.mobile})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <Button
                variant="primary"
                size="sm"
                className="w-full mt-4 bg-emerald-600 border-emerald-600 hover:bg-emerald-700"
                disabled={sending || selectedIds.length === 0}
                onClick={handleSend}
              >
                <Send className="w-4 h-4" />
                Confirm &amp; Send ({selectedIds.length})
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Delivery Logs */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-heading font-extrabold text-lg text-navy">
            WhatsApp Delivery Logs ({logs.length})
          </h3>
          <Button variant="outline" size="sm" onClick={loadLogs}>
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </Button>
        </div>

        {logs.length === 0 ? (
          <EmptyState title="No messages queued yet" />
        ) : (
          <div className="space-y-2">
            {logs.map((l) => (
              <div
                key={l._id}
                className="p-3 rounded-xl bg-sky-blue/30 border border-royal/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-bold text-navy">
                    {l.userId?.mobile || 'Worker'}
                  </span>{' '}
                  — {l.jobId?.title || 'Job'}
                  {l.errorMessage && (
                    <div className="text-poster-red font-semibold mt-0.5">
                      {l.errorMessage}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      l.status === 'failed'
                        ? 'expired'
                        : l.status === 'read' || l.status === 'delivered'
                        ? 'active'
                        : 'ongoing'
                    }
                  >
                    {l.status}
                  </Badge>
                  {l.status === 'failed' && (
                    <Button
                      variant="yellow"
                      size="sm"
                      onClick={() => handleRetry(l._id)}
                    >
                      Retry
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export function AdminJobRequestsTab({ notify, setError }) {
  const { lang } = useLanguage();
  const [requests, setRequests] = useState([]);
  const [sendingId, setSendingId] = useState(null);

  const load = useCallback(() => {
    apiRequest('/admin/job-requests')
      .then((res) => setRequests(res.requests || []))
      .catch((err) => setError(err.message));
  }, [setError]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSendWhatsApp = async (id) => {
    setSendingId(id);
    try {
      await apiRequest(`/admin/job-requests/${id}/send-whatsapp`, {
        method: 'POST',
      });
      notify(
        lang === 'mr'
          ? 'कामगाराला व्हॉट्सअॅपवर कामाची माहिती पाठवली!'
          : 'Job info sent to worker on WhatsApp!'
      );
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-heading font-extrabold text-navy">
          {lang === 'mr'
            ? `कामगारांच्या कामाच्या विनंत्या (${requests.length})`
            : `Worker Job Requests (${requests.length})`}
        </h2>
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="w-3.5 h-3.5" />
          {lang === 'mr' ? 'रीफ्रेश' : 'Refresh'}
        </Button>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          title={
            lang === 'mr'
              ? 'अद्याप कोणतीही कामाची विनंती नाही'
              : 'No worker job requests yet'
          }
        />
      ) : (
        <div className="space-y-3">
          {requests.map((r) => {
            const jobTitle =
              lang === 'mr'
                ? r.jobId?.titleMr || r.jobId?.title || 'काम'
                : r.jobId?.title || 'Job';
            const catName =
              lang === 'mr'
                ? r.categoryId?.nameMr || r.categoryId?.nameEn
                : r.categoryId?.nameEn;
            return (
              <Card
                key={r._id}
                className="p-4 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={r.status === 'sent_on_whatsapp' ? 'active' : 'new'}>
                      {r.status === 'sent_on_whatsapp'
                        ? lang === 'mr'
                          ? 'व्हॉट्सअॅपवर पाठवले'
                          : 'Sent on WhatsApp'
                        : lang === 'mr'
                        ? 'प्रलंबित'
                        : 'Pending'}
                    </Badge>
                    <span className="text-xs font-bold text-royal">{catName}</span>
                  </div>
                  <div className="font-heading font-bold text-base text-navy">
                    {jobTitle}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {lang === 'mr' ? 'कामगार:' : 'Worker:'}{' '}
                    <strong>{r.workerName}</strong> ({r.whatsappNumber || r.userId?.mobile}) •{' '}
                    {r.jobId?.location?.district} • {new Date(r.createdAt).toLocaleString()}
                  </div>
                </div>

                <div>
                  {r.status === 'sent_on_whatsapp' ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                      {lang === 'mr' ? 'व्हॉट्सअॅप पाठवले ✓' : 'WhatsApp Sent ✓'}
                    </span>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={sendingId === r._id}
                      onClick={() => handleSendWhatsApp(r._id)}
                      className="bg-emerald border-emerald hover:bg-emerald-600"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {lang === 'mr'
                        ? 'व्हॉट्सअॅपवर माहिती पाठवा'
                        : 'Send Info on WhatsApp'}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
