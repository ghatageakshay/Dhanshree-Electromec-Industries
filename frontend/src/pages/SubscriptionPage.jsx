import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Download,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { apiRequest } from '../lib/api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState, SkeletonLoader } from '../components/ui/Feedback';

function ExpiryCountdownRing({ subscription, t }) {
  if (!subscription) return null;

  const now = new Date();
  const start = new Date(subscription.startDate);
  const end = new Date(subscription.endDate);
  const totalDays = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
  const daysLeft = Math.max(0, Math.ceil((end - now) / (1000 * 60 * 60 * 24)));
  const pct = Math.min(100, Math.max(0, (daysLeft / totalDays) * 100));

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
      <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r={radius}
          stroke="#D5ECF4"
          strokeWidth="10"
          fill="none"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          stroke={daysLeft <= 7 ? '#C30807' : '#04377C'}
          strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          fill="none"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-heading font-extrabold text-navy leading-none">
          {daysLeft}
        </span>
        <span className="text-[10px] font-bold text-royal mt-0.5">
          {t('subscription.daysLeft')}
        </span>
      </div>
    </div>
  );
}

export function SubscriptionPage() {
  const { lang, t } = useLanguage();
  const { user, loading: authLoading, refreshMe } = useAuth();
  const navigate = useNavigate();

  const [packages, setPackages] = useState([]);
  const [payments, setPayments] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [mockOrder, setMockOrder] = useState(null);
  const [processing, setProcessing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pkgRes, myRes] = await Promise.all([
        apiRequest('/public/packages'),
        apiRequest('/payments/my'),
      ]);
      setPackages(pkgRes.packages || []);
      setPayments(myRes.payments || []);
      setSubscription(myRes.subscription || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    loadData();
  }, [authLoading, user, navigate, loadData]);

  const handleStartCheckout = async (pkg) => {
    setError('');
    setSuccessMsg('');
    setProcessing(true);
    try {
      const order = await apiRequest('/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({ packageId: pkg._id }),
      });

      if (order.mockMode) {
        setMockOrder(order);
      } else if (window.Razorpay) {
        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: order.amountPaise,
          currency: order.currency,
          name: 'DHANASHREE ELECTROMEC INDUSTRIES',
          description: pkg.nameEn,
          order_id: order.orderId,
          handler: async (resp) => {
            try {
              setProcessing(true);
              await apiRequest('/payments/verify', {
                method: 'POST',
                body: JSON.stringify(resp),
              });
              await refreshMe();
              await loadData();
              setSuccessMsg('Subscription activated!');
            } catch (err) {
              setError(err.message || 'Payment verification failed. Contact support.');
            } finally {
              setProcessing(false);
            }
          },
          modal: {
            ondismiss: () => setProcessing(false),
          },
        });
        rzp.on('payment.failed', (resp) => {
          setProcessing(false);
          setError(resp.error?.description || 'Razorpay payment failed. Please try again.');
        });
        rzp.open();
      } else {
        setError('Razorpay SDK not loaded. Enable MOCK_PAYMENTS=true for local testing.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmMockPayment = async () => {
    if (!mockOrder) return;
    setProcessing(true);
    setError('');
    try {
      await apiRequest('/payments/verify', {
        method: 'POST',
        body: JSON.stringify({
          razorpay_order_id: mockOrder.orderId,
          razorpay_payment_id: `pay_mock_${Date.now()}`,
          razorpay_signature: 'mock_signature_ok',
        }),
      });
      setMockOrder(null);
      await refreshMe();
      await loadData();
      setSuccessMsg('Subscription activated successfully!');
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const downloadReceipt = (p) => {
    const lines = [
      'DHANASHREE ELECTROMEC INDUSTRIES (Government Contractor)',
      '------------------------------------------------------',
      `Receipt No : ${p.receiptNumber || p._id}`,
      `Date       : ${new Date(p.createdAt).toLocaleString()}`,
      `Mobile     : ${user?.mobile || ''}`,
      `Plan       : ${p.packageId?.nameEn || ''}`,
      `Amount     : INR ${p.amountInr}`,
      `Provider   : ${p.provider}`,
      `Status     : ${p.status.toUpperCase()}`,
      '------------------------------------------------------',
      'Thank you for subscribing!',
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt-${p.receiptNumber || p._id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
        <SkeletonLoader className="h-32" />
        <SkeletonLoader className="h-64" />
      </div>
    );
  }

  return (
    <div className="bg-sky-blue/30 min-h-[calc(100vh-4rem)] py-8 px-4 pb-24">
      <div className="max-w-5xl mx-auto space-y-6">
        <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy">
          {t('subscription.title')}
        </h1>

        {error && (
          <div className="p-3 rounded-xl bg-poster-red/10 border border-poster-red text-poster-red text-sm font-semibold">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-600 text-emerald-800 text-sm font-bold flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Current Plan & Countdown Ring */}
        <Card className="p-6 flex flex-col sm:flex-row items-center gap-6 border-royal">
          {subscription ? (
            <>
              <ExpiryCountdownRing subscription={subscription} t={t} />
              <div className="text-center sm:text-left">
                <Badge variant="active">{t('profile.subActive')}</Badge>
                <h2 className="mt-2 text-xl font-heading font-extrabold text-navy">
                  {lang === 'mr'
                    ? subscription.packageId?.nameMr
                    : subscription.packageId?.nameEn}
                </h2>
                <div className="mt-1 text-sm text-royal font-semibold space-y-0.5">
                  <div>Start: {new Date(subscription.startDate).toLocaleDateString()}</div>
                  <div>Expiry: {new Date(subscription.endDate).toLocaleDateString()}</div>
                </div>
              </div>
            </>
          ) : (
            <div>
              <Badge variant="expired">{t('profile.subNone')}</Badge>
              <p className="mt-2 text-sm text-navy/85">{t('profile.subNoneDesc')}</p>
            </div>
          )}
        </Card>

        {/* Packages Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {packages.map((pkg) => {
            const durationMonths = Math.max(1, Math.round(pkg.durationDays / 30));
            return (
            <Card
              key={pkg._id}
              interactive
              className={`p-6 flex flex-col justify-between ${
                pkg.isRecommended
                  ? 'border-4 border-poster-red bg-gradient-to-b from-bright-yellow/15 to-white'
                  : ''
              }`}
            >
              <div>
                {pkg.isRecommended && (
                  <div className="mb-2">
                    <Badge variant="recommended">{t('packages.recommended')}</Badge>
                  </div>
                )}
                <h3 className="text-xl font-heading font-extrabold text-navy">
                  {lang === 'mr' ? pkg.nameMr : pkg.nameEn}
                </h3>
                <div className="mt-2 text-3xl font-heading font-extrabold text-poster-red">
                  ₹{pkg.priceInr}
                  <span className="text-xs font-bold text-royal ml-1">
                    / {durationMonths} {t('packages.months')}
                  </span>
                </div>
              </div>
              <Button
                variant={pkg.isRecommended ? 'primary' : 'secondary'}
                size="md"
                className="w-full mt-5"
                disabled={processing}
                onClick={() => handleStartCheckout(pkg)}
              >
                <CreditCard className="w-4 h-4" />
                {t('subscription.subscribeNow')}
              </Button>
            </Card>
            );
          })}
        </div>

        {/* Payment History */}
        <Card className="p-6">
          <h2 className="text-xl font-heading font-extrabold text-navy mb-4">
            {t('subscription.history')}
          </h2>
          {payments.length === 0 ? (
            <EmptyState icon={CreditCard} title={t('common.emptyTitle')} />
          ) : (
            <div className="space-y-3">
              {payments.map((p) => (
                <div
                  key={p._id}
                  className="p-3.5 rounded-xl bg-sky-blue/30 border border-royal/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                >
                  <div>
                    <div className="font-bold text-navy">
                      {lang === 'mr' ? p.packageId?.nameMr : p.packageId?.nameEn} — ₹{p.amountInr}
                    </div>
                    <div className="text-xs text-royal">
                      {new Date(p.createdAt).toLocaleString()} • {p.provider} •{' '}
                      <span className="uppercase font-bold">{p.status}</span>
                    </div>
                  </div>
                  {p.status === 'paid' && (
                    <Button variant="outline" size="sm" onClick={() => downloadReceipt(p)}>
                      <Download className="w-4 h-4" />
                      {t('subscription.receipt')}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Mock Razorpay Checkout Modal */}
      {mockOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-xs">
          <Card className="max-w-sm w-full p-6 relative border-4 border-bright-yellow">
            <button
              type="button"
              onClick={() => setMockOrder(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-sky-blue text-navy flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-royal font-bold text-sm mb-2">
              <ShieldCheck className="w-5 h-5 text-poster-red" />
              <span>{t('subscription.mockTitle')}</span>
            </div>
            <h3 className="text-xl font-heading font-extrabold text-navy">
              {mockOrder.package?.nameEn}
            </h3>
            <p className="text-2xl font-heading font-extrabold text-poster-red my-2">
              ₹{mockOrder.package?.priceInr}
            </p>
            <p className="text-xs text-royal mb-5">Order ID: {mockOrder.orderId}</p>
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              disabled={processing}
              onClick={handleConfirmMockPayment}
            >
              {t('subscription.mockConfirm')}
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}
