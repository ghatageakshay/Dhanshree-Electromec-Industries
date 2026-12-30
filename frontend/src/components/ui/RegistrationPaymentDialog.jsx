import { useLayoutEffect, useRef, useState } from 'react';
import { CreditCard, LoaderCircle, Smartphone } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { Button } from './Button';

export function RegistrationPaymentDialog({ amountInr, mobile, loading, onCancel, onConfirm }) {
  const { t, lang } = useLanguage();
  const ref = useRef(null);
  const [method, setMethod] = useState('upi');
  const amount = `₹${amountInr.toLocaleString('en-IN')}`;

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      lang={lang}
      aria-labelledby="registration-payment-title"
      aria-describedby="registration-payment-hint"
      onCancel={(event) => {
        event.preventDefault();
        if (!loading) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-white p-6 text-navy shadow-2xl backdrop:bg-navy/65 backdrop:backdrop-blur-xs"
    >
      <div className="mb-4 flex items-center gap-2 text-royal">
        <CreditCard className="h-5 w-5 shrink-0" />
        <h2 id="registration-payment-title" className="font-heading text-lg font-extrabold">
          {loading ? `${t('auth.mockPayment')} · ${t(`auth.${method}`)}` : t('auth.confirmPayment')}
        </h2>
      </div>
      <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
        <p className="text-sm font-semibold">{t('auth.registrationFee')}</p>
        <p className="my-1 text-3xl font-extrabold">{amount}</p>
        <p className="text-sm text-slate-600">+91 {mobile}</p>
      </div>
      {loading ? (
        <div role="status" className="flex flex-col items-center gap-3 px-2 pt-7 pb-3 text-center">
          <LoaderCircle aria-hidden="true" className="h-10 w-10 animate-spin text-royal" />
          <p className="font-bold">{t('auth.processingPayment')}…</p>
          <p id="registration-payment-hint" className="text-sm text-slate-600">
            {t('auth.noCharge')}
          </p>
        </div>
      ) : (
        <>
          <fieldset className="mt-5">
            <legend className="mb-2 text-sm font-bold">{t('auth.paymentMethod')}</legend>
            <div className="grid grid-cols-2 gap-3">
              {[['upi', Smartphone], ['card', CreditCard]].map(([value, Icon]) => (
                <label
                  key={value}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 p-3 text-sm font-bold focus-within:ring-2 focus-within:ring-blue-300 ${
                    method === value ? 'border-royal bg-blue-50 text-royal' : 'border-slate-200'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {t(`auth.${value}`)}
                  <input
                    type="radio"
                    name="registration-method"
                    value={value}
                    checked={method === value}
                    onChange={() => setMethod(value)}
                    className="ml-auto accent-royal"
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <p id="registration-payment-hint" className="my-4 text-sm leading-relaxed text-slate-600">
            {t('auth.paymentHint')}{' '}
            <strong className="text-navy">{t('auth.noCharge')}</strong>
          </p>
          <div className="space-y-2">
            <Button className="w-full" onClick={() => onConfirm(method)}>
              {t('auth.payAndRegister').replace('{amount}', amount)}
            </Button>
            <Button className="w-full" variant="outline" onClick={onCancel}>
              {t('auth.cancelPayment')}
            </Button>
          </div>
        </>
      )}
    </dialog>
  );
}
