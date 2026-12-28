import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileText, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { TERMS_CONTENT } from '../../lib/termsContent';
import { Button } from './Button';

export function TermsModal({ open, onClose, onAccept }) {
  const { lang } = useLanguage();
  const isMr = lang === 'mr';
  const scrollRef = useRef(null);
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);

  useEffect(() => {
    if (!open) return;
    setHasScrolledToBottom(false);
    // If content fits without scrolling, allow accepting immediately
    const timer = setTimeout(() => {
      const el = scrollRef.current;
      if (el && el.scrollHeight <= el.clientHeight + 24) {
        setHasScrolledToBottom(true);
      }
    }, 50);
    return () => clearTimeout(timer);
  }, [open]);

  if (!open) return null;

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 24) {
      setHasScrolledToBottom(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/65 backdrop-blur-xs">
      <div className="bg-white rounded-3xl border-4 border-bright-yellow shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 bg-slate-50">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-navy text-bright-yellow flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-heading font-extrabold text-lg text-navy leading-tight">
                {isMr ? TERMS_CONTENT.headingMr : TERMS_CONTENT.headingEn}
              </h2>
              <p className="text-xs font-bold text-royal mt-0.5">
                {TERMS_CONTENT.company} —{' '}
                {isMr ? TERMS_CONTENT.subtitleMr : TERMS_CONTENT.subtitleEn}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-slate-200/80 text-navy flex items-center justify-center hover:bg-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="px-5 py-4 overflow-y-auto flex-1 space-y-3 text-sm text-navy/90 leading-relaxed"
        >
          <ol className="space-y-2.5">
            {TERMS_CONTENT.items.map((item) => (
              <li
                key={item.num}
                className="flex gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80"
              >
                <span className="w-6 h-6 rounded-full bg-navy text-bright-yellow font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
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

          <div className="p-3.5 rounded-xl bg-amber-50 border-2 border-amber-300 flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-navy">
              <span className="font-extrabold">
                {isMr ? TERMS_CONTENT.noticeLabelMr : TERMS_CONTENT.noticeLabelEn}:
              </span>{' '}
              {isMr ? TERMS_CONTENT.noticeMr : TERMS_CONTENT.noticeEn}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {!hasScrolledToBottom ? (
            <span className="text-xs font-bold text-poster-red">
              {isMr
                ? 'कृपया स्वीकार करण्यापूर्वी सर्व अटी व शर्ती शेवटपर्यंत वाचा.'
                : 'Please scroll to the bottom to read all terms before accepting.'}
            </span>
          ) : (
            <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {isMr ? 'तुम्ही सर्व अटी वाचल्या आहेत.' : 'You have read all terms.'}
            </span>
          )}

          <div className="flex items-center gap-2 sm:justify-end">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              {isMr ? 'बंद करा' : 'Close'}
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={!hasScrolledToBottom}
              onClick={onAccept}
            >
              <CheckCircle2 className="w-4 h-4" />
              {isMr ? 'मी वाचले व मला मान्य आहे' : 'I Have Read & Accept'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
