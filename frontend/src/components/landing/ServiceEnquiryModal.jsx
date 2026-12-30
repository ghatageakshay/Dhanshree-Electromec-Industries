import { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Send,
  X,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { apiRequest } from '../../lib/api';
import { Button } from '../ui/Button';

export const SERVICE_WORKFLOW_STEPS = [
  { key: 'submitted', labelEn: 'Request Submitted', labelMr: 'विनंती पाठवली' },
  { key: 'contacted', labelEn: 'Admin Contacts Customer', labelMr: 'अॅडमिन संपर्क' },
  { key: 'site_visit', labelEn: 'Site Visit', labelMr: 'साईट भेट' },
  { key: 'quotation_shared', labelEn: 'Quotation Shared', labelMr: 'कोटेशन पाठवले' },
  { key: 'customer_approved', labelEn: 'Customer Approves', labelMr: 'ग्राहक मंजुरी' },
  { key: 'in_execution', labelEn: 'Service Execution', labelMr: 'काम सुरू' },
  { key: 'completed', labelEn: 'Service Completed', labelMr: 'काम पूर्ण' },
];

export function ServiceEnquiryModal({ service, onClose }) {
  const { lang } = useLanguage();
  const isMr = lang === 'mr';

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [district, setDistrict] = useState('');
  const [taluka, setTaluka] = useState('');
  const [address, setAddress] = useState('');
  const [requirementDetails, setRequirementDetails] = useState('');
  const [preferredDate, setPreferredDate] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedCode, setSubmittedCode] = useState('');

  if (!service) return null;

  const serviceTitle = isMr ? service.nameMr : service.nameEn;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError(
        isMr
          ? 'कृपया वैध १० अंकी मोबाईल क्रमांक टाका.'
          : 'Enter a valid 10-digit Indian mobile number.'
      );
      return;
    }
    if (requirementDetails.trim().length < 10) {
      setError(
        isMr
          ? 'कृपया तुमच्या कामाची किमान थोडक्यात माहिती लिहा (१०+ अक्षरे).'
          : 'Please describe your requirement (at least 10 characters).'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/public/service-enquiries', {
        method: 'POST',
        body: JSON.stringify({
          serviceId: service._id,
          customerName: customerName.trim(),
          phone,
          email: email.trim(),
          district: district.trim(),
          taluka: taluka.trim(),
          address: address.trim(),
          requirementDetails: requirementDetails.trim(),
          preferredDate: preferredDate || null,
        }),
      });
      setSubmittedCode(res.enquiryCode);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#061a36]/70 backdrop-blur-xs">
      <div className="bg-white rounded-3xl border border-[#dae3ef] shadow-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto relative">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-gradient-to-r from-[#061a36] to-[#124fbe] text-white px-6 py-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#ffcb45]">
              {isMr ? 'सेवा चौकशी फॉर्म' : 'Service Enquiry Form'}
            </div>
            <h2 className="font-heading font-extrabold text-lg sm:text-xl leading-snug mt-0.5">
              {serviceTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-[#ffcb45] hover:text-[#061a36] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {submittedCode ? (
            <div className="space-y-5 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <h3 className="font-heading font-extrabold text-2xl text-[#0c2647]">
                  {isMr ? 'सेवा विनंती यशस्वीरित्या पाठवली!' : 'Service Request Submitted!'}
                </h3>
                <p className="mt-1.5 text-sm text-[#425674]">
                  {isMr
                    ? 'आमची टीम लवकरच तुमच्याशी संपर्क साधेल.'
                    : 'Our admin team has received your enquiry and will contact you shortly.'}
                </p>
              </div>

              <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#f4f8ff] border-2 border-[#124fbe]/30">
                <ClipboardCheck className="w-5 h-5 text-[#124fbe]" />
                <span className="text-xs font-bold text-[#425674]">
                  {isMr ? 'ट्रॅकिंग कोड:' : 'Tracking Code:'}
                </span>
                <span className="font-mono font-extrabold text-sm text-[#061a36]">
                  {submittedCode}
                </span>
              </div>

              {/* Next Steps Preview */}
              <div className="text-left bg-[#f4f8ff] border border-[#dae3ef] rounded-2xl p-4 space-y-2">
                <div className="text-xs font-extrabold text-[#0c2647] uppercase tracking-wider">
                  {isMr ? 'पुढील प्रक्रिया' : 'What Happens Next'}
                </div>
                <ol className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#334b69]">
                  {SERVICE_WORKFLOW_STEPS.map((st, idx) => (
                    <li
                      key={st.key}
                      className={`flex items-center gap-2 ${
                        idx === 0 ? 'font-extrabold text-emerald-700' : ''
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold shrink-0 ${
                          idx === 0
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span>{isMr ? st.labelMr : st.labelEn}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <Button variant="primary" size="lg" className="w-full" onClick={onClose}>
                {isMr ? 'पूर्ण झाले' : 'Done'}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-700 text-xs sm:text-sm font-semibold">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#0c2647] mb-1">
                    {isMr ? 'पूर्ण नाव *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={isMr ? 'तुमचे नाव' : 'Enter your name'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#124fbe] outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0c2647] mb-1">
                    {isMr ? 'मोबाईल क्रमांक *' : 'Mobile Number *'}
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#124fbe] outline-none text-sm font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#0c2647] mb-1">
                    {isMr ? 'ईमेल (ऐच्छिक)' : 'Email (Optional)'}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#124fbe] outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0c2647] mb-1">
                    {isMr ? 'पसंतीची भेट तारीख (ऐच्छिक)' : 'Preferred Visit Date (Optional)'}
                  </label>
                  <input
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#124fbe] outline-none text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#0c2647] mb-1">
                    {isMr ? 'जिल्हा *' : 'District *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder={isMr ? 'उदा. लातूर / नांदेड' : 'e.g. Latur / Nanded'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#124fbe] outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0c2647] mb-1">
                    {isMr ? 'तालुका / शहर' : 'Taluka / City'}
                  </label>
                  <input
                    type="text"
                    value={taluka}
                    onChange={(e) => setTaluka(e.target.value)}
                    placeholder={isMr ? 'उदा. चाकूर' : 'e.g. Chakur'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#124fbe] outline-none text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0c2647] mb-1">
                  {isMr ? 'साईट पत्ता' : 'Site Address'}
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={isMr ? 'गावाचे / इमारतीचे नाव' : 'Building, street, landmark...'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#124fbe] outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0c2647] mb-1">
                  {isMr ? 'तुमच्या कामाची गरज / तपशील *' : 'Requirement Details *'}
                </label>
                <textarea
                  required
                  rows={3}
                  value={requirementDetails}
                  onChange={(e) => setRequirementDetails(e.target.value)}
                  placeholder={
                    isMr
                      ? 'कृपया तुमच्या प्रकल्पाची किंवा सेवेची गरज थोडक्यात लिहा...'
                      : 'Describe the work/service you need, estimated size, timeline...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#124fbe] outline-none text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="lp-cta-gold w-full py-3.5 px-5 rounded-xl font-heading font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {submitting
                  ? isMr
                    ? 'पाठवत आहे...'
                    : 'Submitting...'
                  : isMr
                  ? 'सेवा विनंती पाठवा'
                  : 'Submit Request'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
