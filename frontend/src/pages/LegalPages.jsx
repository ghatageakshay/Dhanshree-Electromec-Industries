import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext';
import { TERMS_CONTENT } from '../lib/termsContent';
import { Card } from '../components/ui/Card';

function LegalShell({ title, children }) {
  const { t } = useLanguage();
  return (
    <div className="bg-sky-blue/30 py-10 px-4 pb-24">
      <div className="max-w-3xl mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-royal hover:text-poster-red mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('common.backHome')}
        </Link>
        <Card className="p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy">
            {title}
          </h1>
          <div className="text-sm sm:text-base text-navy/85 space-y-3 leading-relaxed">
            {children}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  const { lang } = useLanguage();
  return (
    <LegalShell title={lang === 'mr' ? 'गोपनीयता धोरण (Privacy Policy)' : 'Privacy Policy'}>
      {lang === 'mr' ? (
        <>
          <p>धनश्री इलेक्ट्रॉमेक इंडस्ट्री तुमच्या वैयक्तिक माहितीच्या सुरक्षिततेला प्राधान्य देते (भारताच्या DPDP कायद्यानुसार).</p>
          <p>आम्ही फक्त कामगार नोंदणी आणि कामाच्या अलर्टसाठी आवश्यक माहिती (नाव, मोबाईल क्रमांक, पसंतीचे ठिकाण व कामाची श्रेणी) संकलित करतो.</p>
          <p>व्हॉट्सअॅप अलर्ट पूर्णपणे ऐच्छिक आहेत. तुम्ही कधीही "STOP" पाठवून किंवा प्रोफाइलमधून संमती मागे घेऊ शकता. खाते हटविण्याची विनंती देखील समर्थित आहे.</p>
        </>
      ) : (
        <>
          <p>DHANASHREE ELECTROMEC INDUSTRIES respects your privacy and handles personal data in accordance with India&apos;s Digital Personal Data Protection (DPDP) principles.</p>
          <p>We collect only the minimum information required for worker registration, subscription access, and job matching (name, mobile number, preferred locations, and work categories).</p>
          <p>WhatsApp job alerts are strictly opt-in. You may withdraw consent anytime by replying STOP on WhatsApp or updating your profile, and you may request account deletion.</p>
        </>
      )}
    </LegalShell>
  );
}

export function TermsPage() {
  const { lang } = useLanguage();
  const isMr = lang === 'mr';
  return (
    <LegalShell title={isMr ? TERMS_CONTENT.headingMr : TERMS_CONTENT.headingEn}>
      <div className="border-b border-slate-200 pb-3">
        <div className="font-heading font-extrabold text-lg text-navy">
          {TERMS_CONTENT.company}
        </div>
        <div className="text-xs font-bold uppercase tracking-wider text-royal mt-0.5">
          {isMr ? TERMS_CONTENT.subtitleMr : TERMS_CONTENT.subtitleEn}
        </div>
      </div>

      <ol className="space-y-3 pt-1">
        {TERMS_CONTENT.items.map((item) => (
          <li
            key={item.num}
            className="flex gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80"
          >
            <span className="w-7 h-7 rounded-full bg-navy text-bright-yellow font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
              {item.num}
            </span>
            <div>
              <span className="font-bold text-navy">
                {isMr ? item.titleMr : item.titleEn}:
              </span>{' '}
              <span>{isMr ? item.bodyMr : item.bodyEn}</span>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-4 p-4 rounded-xl bg-amber-50 border-2 border-amber-300 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-sm text-navy">
          <span className="font-extrabold">
            {isMr ? TERMS_CONTENT.noticeLabelMr : TERMS_CONTENT.noticeLabelEn}:
          </span>{' '}
          {isMr ? TERMS_CONTENT.noticeMr : TERMS_CONTENT.noticeEn}
        </div>
      </div>
    </LegalShell>
  );
}

export function RefundPolicyPage() {
  const { lang } = useLanguage();
  return (
    <LegalShell title={lang === 'mr' ? 'परतावा धोरण (Refund Policy)' : 'Refund Policy'}>
      {lang === 'mr' ? (
        <>
          <p>सबस्क्रिप्शन प्लॅन एकदा सक्रिय झाल्यानंतर डिजिटल सेवा प्रवेश त्वरित दिला जात असल्याने सामान्यतः परतावा लागू होत नाही.</p>
          <p>तांत्रिक कारणामुळे दुहेरी पेमेंट झाल्यास किंवा पेमेंट कापून प्लॅन सक्रिय न झाल्यास ७ कामकाजाच्या दिवसांत तपासणी करून परतावा दिला जाईल. मदतीसाठी ७६२०२६०५१६ वर संपर्क साधा.</p>
        </>
      ) : (
        <>
          <p>Because subscription plans grant immediate digital access to locked job listings, fees are generally non-refundable once activated.</p>
          <p>In case of duplicate payment or a failed activation after deduction, verified refunds are processed within 7 working days. Contact 7620260516 for billing support.</p>
        </>
      )}
    </LegalShell>
  );
}
