import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Phone,
  RefreshCw,
  Save,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { apiRequest } from '../../lib/api';
import { SERVICE_WORKFLOW_STEPS } from '../landing/ServiceEnquiryModal';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/Feedback';

const ALL_STATUSES = [
  { key: '', labelEn: 'All', labelMr: 'सर्व' },
  ...SERVICE_WORKFLOW_STEPS,
  { key: 'cancelled', labelEn: 'Cancelled', labelMr: 'रद्द' },
];

export function AdminServiceEnquiriesTab({ notify, setError }) {
  const { lang } = useLanguage();
  const isMr = lang === 'mr';

  const [enquiries, setEnquiries] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [drafts, setDrafts] = useState({});

  const load = useCallback(() => {
    const q = statusFilter ? `?status=${statusFilter}` : '';
    apiRequest(`/admin/service-enquiries${q}`)
      .then((res) => {
        const list = res.enquiries || [];
        setEnquiries(list);
        const nextDrafts = {};
        for (const item of list) {
          nextDrafts[item._id] = {
            status: item.status,
            quotationAmountInr:
              item.quotationAmountInr !== null && item.quotationAmountInr !== undefined
                ? String(item.quotationAmountInr)
                : '',
            adminNotes: item.adminNotes || '',
          };
        }
        setDrafts(nextDrafts);
      })
      .catch((err) => setError(err.message));
  }, [statusFilter, setError]);

  useEffect(() => {
    load();
  }, [load]);

  const updateDraft = (id, field, val) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), [field]: val },
    }));
  };

  const handleSave = async (enquiry) => {
    const draft = drafts[enquiry._id] || {};
    setSavingId(enquiry._id);
    try {
      await apiRequest(`/admin/service-enquiries/${enquiry._id}/status`, {
        method: 'PUT',
        body: JSON.stringify({
          status: draft.status || enquiry.status,
          quotationAmountInr:
            draft.quotationAmountInr === '' ? null : Number(draft.quotationAmountInr),
          adminNotes: draft.adminNotes || '',
        }),
      });
      notify(
        isMr
          ? `स्थिती जतन केली (${enquiry.enquiryCode})`
          : `Updated ${enquiry.enquiryCode}`
      );
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  };

  const getStageLabel = (key) => {
    const match = ALL_STATUSES.find((s) => s.key === key);
    if (!match) return key;
    return isMr ? match.labelMr : match.labelEn;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-heading font-extrabold text-navy">
          {isMr
            ? `ग्राहक सेवा चौकशी (${enquiries.length})`
            : `Customer Service Enquiries (${enquiries.length})`}
        </h2>
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="w-3.5 h-3.5" />
          {isMr ? 'रीफ्रेश' : 'Refresh'}
        </Button>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {ALL_STATUSES.map((st) => (
          <button
            key={st.key || 'all'}
            type="button"
            onClick={() => setStatusFilter(st.key)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              statusFilter === st.key
                ? 'bg-[#061a36] text-[#ffcb45] border-[#061a36]'
                : 'bg-white text-slate-700 border-slate-200 hover:border-[#124fbe]'
            }`}
          >
            {isMr ? st.labelMr : st.labelEn}
          </button>
        ))}
      </div>

      {enquiries.length === 0 ? (
        <EmptyState
          title={
            isMr
              ? 'कोणतीही ग्राहक सेवा चौकशी नाही'
              : 'No customer service enquiries yet'
          }
        />
      ) : (
        <div className="space-y-4">
          {enquiries.map((enq) => {
            const draft = drafts[enq._id] || {
              status: enq.status,
              quotationAmountInr: '',
              adminNotes: '',
            };
            const currentIdx = SERVICE_WORKFLOW_STEPS.findIndex(
              (s) => s.key === enq.status
            );
            const waText = encodeURIComponent(
              `नमस्कार ${enq.customerName}, तुमच्या "${enq.serviceNameMr || enq.serviceNameEn}" (${enq.enquiryCode}) या सेवा विनंतीबाबत संपर्क साधत आहोत.`
            );

            return (
              <Card key={enq._id} className="p-5 border border-slate-200 space-y-4">
                {/* Top Summary */}
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-[#edf4ff] text-[#124fbe]">
                        {enq.enquiryCode}
                      </span>
                      <Badge variant={enq.status === 'completed' ? 'active' : 'new'}>
                        {getStageLabel(enq.status)}
                      </Badge>
                      <span className="text-xs font-bold text-navy">
                        {isMr ? enq.serviceNameMr || enq.serviceNameEn : enq.serviceNameEn}
                      </span>
                    </div>
                    <div className="font-heading font-extrabold text-base text-navy">
                      {enq.customerName} • {enq.phone}
                    </div>
                    <div className="text-xs text-slate-600">
                      {enq.location?.district}
                      {enq.location?.taluka ? `, ${enq.location.taluka}` : ''}
                      {enq.location?.address ? ` — ${enq.location.address}` : ''}
                      {' • '}
                      {new Date(enq.createdAt).toLocaleString()}
                    </div>
                    <p className="mt-2 text-xs sm:text-sm text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200">
                      {enq.requirementDetails}
                    </p>
                  </div>

                  {/* Quick Contact Actions */}
                  <div className="flex gap-2 shrink-0">
                    <a href={`tel:${enq.phone}`}>
                      <Button variant="secondary" size="sm">
                        <Phone className="w-3.5 h-3.5" />
                        {isMr ? 'कॉल' : 'Call'}
                      </Button>
                    </a>
                    <a
                      href={`https://wa.me/91${enq.phone}?text=${waText}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button
                        variant="primary"
                        size="sm"
                        className="bg-emerald-600 border-emerald-600 hover:bg-emerald-700"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp
                      </Button>
                    </a>
                  </div>
                </div>

                {/* 7-Stage Workflow Stepper */}
                <div className="overflow-x-auto pb-1">
                  <div className="flex items-center gap-1.5 min-w-max">
                    {SERVICE_WORKFLOW_STEPS.map((step, idx) => {
                      const done = currentIdx >= 0 && idx <= currentIdx;
                      return (
                        <div key={step.key} className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              done
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {done && <CheckCircle2 className="w-3 h-3" />}
                            <span>{isMr ? step.labelMr : step.labelEn}</span>
                          </span>
                          {idx < SERVICE_WORKFLOW_STEPS.length - 1 && (
                            <span className="text-slate-300 text-xs">→</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Admin Workflow Update Controls */}
                <div className="pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      {isMr ? 'स्थिती बदला' : 'Workflow Stage'}
                    </label>
                    <select
                      value={draft.status}
                      onChange={(e) => updateDraft(enq._id, 'status', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-navy outline-none focus:border-[#124fbe]"
                    >
                      {ALL_STATUSES.filter((s) => s.key).map((s) => (
                        <option key={s.key} value={s.key}>
                          {isMr ? s.labelMr : s.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      {isMr ? 'कोटेशन रक्कम (₹)' : 'Quotation Amount (₹)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={draft.quotationAmountInr}
                      onChange={(e) =>
                        updateDraft(enq._id, 'quotationAmountInr', e.target.value)
                      }
                      placeholder="e.g. 25000"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-navy outline-none focus:border-[#124fbe]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      {isMr ? 'अॅडमिन नोंद' : 'Admin Notes'}
                    </label>
                    <input
                      type="text"
                      value={draft.adminNotes}
                      onChange={(e) => updateDraft(enq._id, 'adminNotes', e.target.value)}
                      placeholder={
                        isMr ? 'साईट भेट / मंजुरी नोंद...' : 'Site visit / approval note...'
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-navy outline-none focus:border-[#124fbe]"
                    />
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    disabled={savingId === enq._id}
                    onClick={() => handleSave(enq)}
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingId === enq._id
                      ? isMr
                        ? 'जतन करत आहे...'
                        : 'Saving...'
                      : isMr
                      ? 'स्थिती जतन करा'
                      : 'Update Stage'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
