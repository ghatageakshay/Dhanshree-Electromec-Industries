import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  CreditCard,
  KeyRound,
  Mail,
  MapPin,
  ShieldCheck,
  Smartphone,
  Zap,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { apiRequest } from '../lib/api';
import {
  isAge18Plus,
  lookupByPincode,
  searchLocationSuggestions,
} from '../lib/locationSuggestions';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { MultiSelectDropdown } from '../components/ui/MultiSelectDropdown';
import { RegistrationPaymentDialog } from '../components/ui/RegistrationPaymentDialog';
import { TermsModal } from '../components/ui/TermsModal';

const EDUCATION_LEVELS = [
  'Below 10th',
  '10th (SSC)',
  '12th (HSC)',
  'ITI / Wireman',
  'Diploma',
  'Graduate',
  'Post Graduate',
];

function getMaxDobFor18Plus() {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return d.toISOString().split('T')[0];
}

export function WorkerAuthPage({ mode = 'login' }) {
  const { t, lang } = useLanguage();
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const [step, setStep] = useState(1);
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [registrationOtpVerified, setRegistrationOtpVerified] = useState(false);
  const [registrationToken, setRegistrationToken] = useState('');
  const [registrationOrder, setRegistrationOrder] = useState(null);
  const [isNewUser, setIsNewUser] = useState(mode === 'register');
  const [devOtp, setDevOtp] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  // Registration fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('male');
  const [highestEducation, setHighestEducation] = useState('ITI / Wireman');
  const [pincode, setPincode] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [stateName, setStateName] = useState('Maharashtra');
  const [district, setDistrict] = useState('');
  const [taluka, setTaluka] = useState('');
  const [city, setCity] = useState('');

  const [allCategories, setAllCategories] = useState([]);
  const [allLocations, setAllLocations] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [addressSuggestions, setAddressSuggestions] = useState([]);

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsRead, setTermsRead] = useState(false);
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [registrationFee, setRegistrationFee] = useState();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setIsNewUser(mode === 'register');
    setStep(1);
    setOtp('');
    setOtpSent(false);
    setRegistrationOtpVerified(false);
    setRegistrationToken('');
    setRegistrationOrder(null);
    setDevOtp('');
    setResendTimer(0);
    setTermsAccepted(false);
    setTermsRead(false);
    setTermsModalOpen(false);
    setCheckoutOpen(false);
    setError('');
  }, [mode]);

  useEffect(() => {
    if (!isNewUser || registrationFee !== undefined) return;
    let active = true;
    apiRequest('/public/registration-fee')
      .then(({ fee }) => {
        if (active) setRegistrationFee(fee || null);
      })
      .catch(() => {
        if (active) setRegistrationFee(null);
      });
    return () => { active = false; };
  }, [isNewUser, registrationFee]);

  useEffect(() => {
    Promise.all([
      apiRequest('/public/categories').catch(() => ({ categories: [] })),
      apiRequest('/public/locations').catch(() => ({ locations: [] })),
    ]).then(([catRes, locRes]) => {
      setAllCategories(catRes.categories || []);
      setAllLocations(locRes.locations || []);
    });
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setInterval(() => {
      setResendTimer((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [resendTimer]);

  const formatTimer = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handlePincodeChange = async (val) => {
    const clean = val.replace(/\D/g, '').slice(0, 6);
    setPincode(clean);
    if (clean.length === 6) {
      const match = await lookupByPincode(clean);
      if (match) {
        setStateName(match.state || 'Maharashtra');
        setDistrict(match.district || '');
        setTaluka(match.taluka || '');
        setCity(match.city || '');
        if (!addressLine) {
          setAddressLine(`${match.city}, ${match.district}`);
        }
      }
    }
  };

  const handleAddressChange = (val) => {
    setAddressLine(val);
    setAddressSuggestions(searchLocationSuggestions(val, allLocations));
  };

  const applySuggestion = (sug) => {
    setAddressLine(`${sug.city}${sug.district ? `, ${sug.district}` : ''}`);
    if (sug.pincode) setPincode(sug.pincode);
    setStateName(sug.state || 'Maharashtra');
    setDistrict(sug.district || '');
    setTaluka(sug.taluka || '');
    setCity(sug.city || '');
    setAddressSuggestions([]);
  };

  const toggleCategory = (id) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const isLocSelected = (loc) =>
    selectedLocations.some(
      (l) =>
        l.state === loc.state &&
        l.district === loc.district &&
        (l.taluka || '') === (loc.taluka || '')
    );

  const toggleLocation = (loc) => {
    if (isLocSelected(loc)) {
      setSelectedLocations((prev) =>
        prev.filter(
          (l) =>
            !(
              l.state === loc.state &&
              l.district === loc.district &&
              (l.taluka || '') === (loc.taluka || '')
            )
        )
      );
    } else {
      setSelectedLocations((prev) => [
        ...prev,
        {
          state: loc.state || 'Maharashtra',
          district: loc.district,
          taluka: loc.taluka || '',
          city: loc.city || '',
        },
      ]);
    }
  };

  const validateRegistrationFields = () => {
    if (name.trim().length < 2) {
      setError('Please enter your full name');
      return false;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address');
      return false;
    }
    if (!isAge18Plus(dob)) {
      setError(t('auth.dobError'));
      return false;
    }
    if (!/^[1-9]\d{5}$/.test(pincode)) {
      setError('Enter a valid 6-digit PIN code');
      return false;
    }
    if (addressLine.trim().length < 3 || district.trim().length < 2) {
      setError('Please enter your address and district');
      return false;
    }
    if (selectedCategories.length === 0) {
      setError('Please select at least one job interest');
      return false;
    }
    if (selectedLocations.length === 0) {
      setError('Please select at least one preferred work location');
      return false;
    }
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setError('Enter a valid 10-digit Indian mobile number');
      return false;
    }
    if (!termsRead || !termsAccepted) {
      setError(
        lang === 'mr'
          ? 'कृपया नोंदणी करण्यापूर्वी अटी व शर्ती वाचा आणि स्वीकारा.'
          : 'Please read and accept the Terms & Conditions before continuing.'
      );
      setTermsModalOpen(true);
      return false;
    }
    return true;
  };

  const sendOtpToMobile = async () => {
    setError('');
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setError('Enter a valid 10-digit Indian mobile number');
      return false;
    }
    setLoading(true);
    try {
      const res = await apiRequest('/auth/worker/request-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile }),
      });
      setIsNewUser(res.isNewUser);
      setOtp('');
      setDevOtp(res.devOtp || '');
      setResendTimer(120);
      setOtpSent(true);
      setRegistrationOtpVerified(false);
      setRegistrationToken('');
      setRegistrationOrder(null);
      setStep(2);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    await sendOtpToMobile();
  };

  const handleContinue = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');

    if (isNewUser) {
      if (!otpSent) {
        await sendOtpToMobile();
        return;
      }
      if (!registrationOtpVerified) {
        await verifyRegistrationOtp();
        return;
      }
      if (!validateRegistrationFields() || !registrationFee) return;
      await startRegistrationPayment();
      return;
    }
    if (!otpSent) {
      await sendOtpToMobile();
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit OTP');
      return;
    }
    await verifyOtp();
  };

  const verifyRegistrationOtp = async () => {
    if (loading) return;
    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit OTP');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/auth/worker/verify-registration-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile, otp }),
      });
      setRegistrationToken(res.registrationToken);
      setRegistrationFee(res.fee);
      setRegistrationOtpVerified(true);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const registrationDetails = () => ({
    email: email.trim(),
    name: name.trim(),
    dob,
    gender,
    highestEducation,
    address: {
      line: addressLine.trim(),
      pincode,
      state: stateName.trim() || 'Maharashtra',
      district: district.trim(),
      taluka: taluka.trim(),
      city: city.trim(),
    },
    categories: selectedCategories,
    preferredLocations: selectedLocations,
    whatsappConsent: true,
    termsAccepted: true,
    preferredLanguage: lang,
  });

  const completeRegistration = async (payment) => {
    if (!registrationToken) {
      setError('Registration session expired. Please request a new OTP.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/auth/worker/complete-registration', {
        method: 'POST',
        headers: { Authorization: `Bearer ${registrationToken}` },
        body: JSON.stringify({ ...registrationDetails(), payment }),
      });
      setCheckoutOpen(false);
      setSession(res);
      navigate('/jobs', {
        replace: true,
        state: { registrationPayment: res.registrationPayment },
      });
    } catch (err) {
      setError(err.message);
      setCheckoutOpen(false);
    } finally {
      setLoading(false);
    }
  };

  const startRegistrationPayment = async () => {
    if (!registrationToken || !registrationFee) return;
    setLoading(true);
    setError('');
    try {
      const order = await apiRequest('/payments/registration/create-order', {
        method: 'POST',
        headers: { Authorization: `Bearer ${registrationToken}` },
        body: JSON.stringify({}),
      });
      setRegistrationOrder(order);
      if (order.mockMode) {
        setLoading(false);
        setCheckoutOpen(true);
        return;
      }
      if (!window.Razorpay) {
        throw new Error('Razorpay Checkout is not available. Refresh and try again.');
      }
      const razorpay = new window.Razorpay({
        key: order.keyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: 'DHANASHREE ELECTROMEC INDUSTRIES',
        description: 'Worker registration fee',
        order_id: order.orderId,
        prefill: { contact: mobile },
        handler: (response) => completeRegistration({
          provider: 'razorpay',
          amountInr: order.amountInr,
          orderId: response.razorpay_order_id,
          paymentId: response.razorpay_payment_id,
          signature: response.razorpay_signature,
          method: 'razorpay',
        }),
        modal: {
          ondismiss: () => setLoading(false),
        },
      });
      razorpay.on('payment.failed', (response) => {
        setLoading(false);
        setError(response.error?.description || 'Razorpay payment failed. Please try again.');
      });
      razorpay.open();
    } catch (err) {
      setLoading(false);
      setError(err.message);
    }
  };

  const handleMockRegistrationPayment = (method) => {
    if (!registrationOrder) return;
    completeRegistration({
      provider: 'mock',
      amountInr: registrationOrder.amountInr,
      orderId: registrationOrder.orderId,
      paymentId: `reg_mock_${Date.now()}`,
      signature: 'mock_signature_ok',
      method,
    });
  };

  const verifyOtp = async (method) => {
    if (loading || (isNewUser && (!checkoutOpen || !termsAccepted || !registrationFee))) return;
    setLoading(true);
    try {
      const verification = apiRequest('/auth/worker/verify-otp', {
        method: 'POST',
        body: JSON.stringify({
          mobile,
          otp,
          ...(isNewUser
            ? {
                name: name.trim(),
                email: email.trim(),
                dob,
                gender,
                highestEducation,
                address: {
                  line: addressLine.trim(),
                  pincode,
                  state: stateName.trim() || 'Maharashtra',
                  district: district.trim(),
                  taluka: taluka.trim(),
                  city: city.trim(),
                },
                categories: selectedCategories,
                preferredLocations: selectedLocations,
                whatsappConsent: true,
                termsAccepted,
                registrationPayment: { ...registrationFee, method, confirmed: true },
              }
            : {}),
          preferredLanguage: lang,
        }),
      });
      // Keep the simulated checkout visible without delaying ordinary OTP logins.
      const [res] = await Promise.all([
        verification,
        isNewUser && new Promise((resolve) => setTimeout(resolve, 1600)),
      ]);
      setSession(res);
      navigate('/jobs', {
        replace: true,
        state: { registrationPayment: res.registrationPayment },
      });
    } catch (err) {
      setCheckoutOpen(false);
      if (isNewUser && (err.status === 409 || err.status === 503)) {
        setRegistrationFee(undefined);
        setError(err.status === 409 ? t('auth.feeChanged') : '');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const isSingleRegisterMode = mode === 'register' && isNewUser;
  const showWideCard = isSingleRegisterMode || (step === 2 && isNewUser);
  const mobileValid = /^[6-9]\d{9}$/.test(mobile);
  const otpHint = devOtp && (
    <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-300 text-[#0c2647] text-sm font-bold flex items-center justify-between">
      <span>{t('auth.mockHint')}</span>
      <Badge variant="ongoing">{devOtp}</Badge>
    </div>
  );

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden bg-gradient-to-br from-[#061a36] via-[#0b264e] to-[#061a36] py-10 sm:py-14 px-4 pb-24 flex items-center justify-center">
      {/* Subtle futuristic grid & ambient glows */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        aria-hidden="true"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '42px 42px',
        }}
      />
      <div
        className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#124fbe]/30 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-[#ffcb45]/18 blur-3xl"
        aria-hidden="true"
      />

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className={`relative z-10 w-full mx-auto ${
          showWideCard ? 'max-w-2xl' : 'max-w-4xl'
        }`}
      >
        <div
          className={`bg-white rounded-3xl shadow-2xl border border-white/20 overflow-hidden ${
            showWideCard ? '' : 'grid grid-cols-1 md:grid-cols-5'
          }`}
        >
          {/* Branded Left Panel (Desktop Login View) */}
          {!showWideCard && (
            <div className="hidden md:flex md:col-span-2 flex-col justify-between p-8 bg-gradient-to-b from-[#0a244a] via-[#061a36] to-[#041226] text-white relative overflow-hidden">
              <div
                className="pointer-events-none absolute -bottom-16 -right-16 w-48 h-48 rounded-full bg-[#ffcb45]/15 blur-2xl"
                aria-hidden="true"
              />
              <div className="relative space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ffcb45]/15 border border-[#ffcb45]/35 text-[#ffcb45] text-[11px] font-extrabold uppercase tracking-wider">
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  <span>{t('brand.ribbon')}</span>
                </div>

                <div>
                  <h2 className="font-heading font-extrabold text-2xl leading-tight text-white">
                    {t('brand.name')}
                  </h2>
                  <p className="mt-2 text-xs text-[#cfe0ff] leading-relaxed">
                    {t('brand.subtitle')}
                  </p>
                </div>

                <div className="pt-2 space-y-3.5">
                  {[
                    {
                      icon: ShieldCheck,
                      title:
                        lang === 'mr' ? 'सुरक्षित OTP लॉगिन' : 'Secure OTP Login',
                      desc:
                        lang === 'mr'
                          ? 'पासवर्डची गरज नाही — फक्त मोबाईल नंबरने प्रवेश.'
                          : 'No password needed — quick access via mobile OTP.',
                    },
                    {
                      icon: BellRing,
                      title:
                        lang === 'mr' ? 'त्वरित व्हॉट्सअॅप अलर्ट' : 'Instant WhatsApp Alerts',
                      desc:
                        lang === 'mr'
                          ? 'तुमच्या पसंतीच्या कामाचे अपडेट थेट व्हॉट्सअॅपवर.'
                          : 'Matching electrical & site openings on WhatsApp.',
                    },
                    {
                      icon: MapPin,
                      title:
                        lang === 'mr' ? 'महाराष्ट्रभर संधी' : 'Opportunities Across Maharashtra',
                      desc:
                        lang === 'mr'
                          ? 'LT/HT, सोलर, DTC आणि मनुष्यबळ कामे.'
                          : 'Verified LT/HT, Solar, DTC & Manpower jobs.',
                    },
                  ].map((item, i) => {
                    const Icon = item.icon;
                    return (
                      <motion.div
                        key={i}
                        initial={prefersReduced ? false : { opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.4, delay: 0.12 + i * 0.08 }}
                        className="flex items-start gap-3"
                      >
                        <div className="w-8 h-8 rounded-xl bg-[#ffcb45]/15 border border-[#ffcb45]/30 text-[#ffcb45] flex items-center justify-center shrink-0 mt-0.5">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-extrabold text-white">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-[#9eb8e2] leading-snug mt-0.5">
                            {item.desc}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              <div className="relative pt-6 border-t border-white/10 text-[11px] text-[#9eb8e2]">
                {lang === 'mr' ? 'कामगार नोंदणी पोर्टल • सुरक्षित प्रवेश' : 'Worker Portal • Verified Access'}
              </div>
            </div>
          )}

          {/* Right Interactive Form Area */}
          <div className={`p-6 sm:p-8 ${showWideCard ? '' : 'md:col-span-3'}`}>
            {/* Interactive Mode Switcher */}
            <div className="flex p-1 rounded-xl bg-[#f1f5fb] border border-[#dae3ef] mb-6">
              <Link
                to="/login"
                className={`flex-1 py-2 rounded-lg text-center text-xs sm:text-sm font-extrabold transition-all ${
                  !isSingleRegisterMode
                    ? 'bg-[#061a36] text-[#ffcb45] shadow-sm'
                    : 'text-[#425674] hover:text-[#0c2647]'
                }`}
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                className={`flex-1 py-2 rounded-lg text-center text-xs sm:text-sm font-extrabold transition-all ${
                  isSingleRegisterMode
                    ? 'bg-[#061a36] text-[#ffcb45] shadow-sm'
                    : 'text-[#425674] hover:text-[#0c2647]'
                }`}
              >
                {t('nav.register')}
              </Link>
            </div>

            {/* Progress Bar (shown for login 2-step flow) */}
            {!isSingleRegisterMode && (
              <div className="mb-5">
                <div className="flex justify-between text-xs font-bold text-[#124fbe] mb-1.5">
                  <span>{lang === 'mr' ? `टप्पा ${step} / 2` : `Step ${step} / 2`}</span>
                  <span>
                    {step === 1
                      ? lang === 'mr'
                        ? 'मोबाईल क्रमांक'
                        : 'Mobile Number'
                      : isNewUser
                      ? lang === 'mr'
                        ? 'OTP व नोंदणी'
                        : 'OTP & Registration'
                      : lang === 'mr'
                      ? 'OTP पडताळणी'
                      : 'OTP Verify'}
                  </span>
                </div>
                <div className="h-2 w-full bg-[#edf2fa] rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-[#124fbe] via-[#2563eb] to-[#ffcb45]"
                    animate={{ width: step === 1 ? '50%' : '100%' }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>
            )}

            <h1 className="text-2xl font-heading font-extrabold text-[#0c2647] mb-1">
              {isNewUser
                ? t('hero.registerCta')
                : lang === 'mr'
                ? 'कामगार लॉगिन'
                : 'Worker Login'}
            </h1>
            <p className="text-xs sm:text-sm text-[#53647a] mb-5">
              {isNewUser
                ? t('auth.registrationIntro')
                : mode === 'register'
                ? t('auth.alreadyRegistered')
                : lang === 'mr'
                ? 'तुमचा १० अंकी मोबाईल क्रमांक टाका आणि OTP ने लॉगिन करा.'
                : 'Enter your 10-digit mobile number to receive a secure OTP.'}
            </p>

            {error && !isNewUser && (
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 p-3 rounded-xl bg-red-50 border border-red-300 text-red-700 text-sm font-semibold"
              >
                {error}
              </motion.div>
            )}

            {!isSingleRegisterMode && otpHint}

            <AnimatePresence mode="wait">
            {!isSingleRegisterMode && step === 1 ? (
              <motion.form
                key="login-step-1"
                initial={prefersReduced ? false : { opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, x: 12 }}
                transition={{ duration: 0.22 }}
                onSubmit={handleRequestOtp}
                className="space-y-5"
              >
                <div>
                  <label className="block text-sm font-bold text-[#0c2647] mb-1.5">
                    {t('auth.mobileLabel')}
                  </label>
                  <div className="relative flex items-center rounded-xl border-2 border-[#d4dfed] focus-within:border-[#124fbe] bg-[#f8fbff] focus-within:bg-white transition-all overflow-hidden">
                    <span className="pl-3.5 pr-2.5 py-3 text-sm font-extrabold text-[#0c2647] border-r border-[#d4dfed] bg-[#edf4ff] select-none">
                      +91
                    </span>
                    <Smartphone className="w-4 h-4 text-[#124fbe] ml-3 shrink-0" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder={t('auth.mobilePlaceholder')}
                      className="flex-1 pl-2.5 pr-10 py-3 bg-transparent outline-none text-[#0c2647] font-bold tracking-wide text-base"
                    />
                    {mobileValid && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 absolute right-3" />
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="group w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#ffda72] via-[#ffcb45] to-[#f5b318] text-[#061a36] font-heading font-extrabold text-base shadow-lg shadow-[#ffcb45]/25 hover:shadow-xl hover:-translate-y-0.5 active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span>{loading ? t('common.loading') : t('auth.sendOtp')}</span>
                  {!loading && (
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  )}
                </button>

                <div className="pt-2 text-center text-xs sm:text-sm text-[#53647a]">
                  {lang === 'mr' ? 'नवीन कामगार आहात का?' : 'New to Dhanashree?'}{' '}
                  <Link
                    to="/register"
                    className="font-extrabold text-[#124fbe] hover:text-[#061a36] hover:underline"
                  >
                    {t('hero.registerCta')} →
                  </Link>
                </div>
              </motion.form>
            ) : (
              <motion.form
                key="login-step-2"
                initial={prefersReduced ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, x: -12 }}
                transition={{ duration: 0.22 }}
                onSubmit={handleContinue}
                className="space-y-5"
              >
              {!isSingleRegisterMode && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-sm font-bold text-navy">
                      {t('auth.otpLabel')} ({mobile})
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setStep(1);
                        setIsNewUser(mode === 'register');
                        setTermsAccepted(false);
                        setTermsRead(false);
                        setOtp('');
                        setOtpSent(false);
                        setDevOtp('');
                        setResendTimer(0);
                        setError('');
                      }}
                      className="text-xs font-bold text-royal hover:underline cursor-pointer"
                    >
                      Change Number
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound className="w-5 h-5 text-royal absolute left-3.5 top-3" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••••"
                      className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-royal outline-none text-navy font-bold tracking-widest"
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs font-semibold">
                    {resendTimer > 0 ? (
                      <span className="text-slate-500">
                        Resend OTP in {formatTimer(resendTimer)}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleRequestOtp}
                        className="text-poster-red font-bold hover:underline cursor-pointer"
                      >
                        Resend OTP
                      </button>
                    )}
                  </div>
                </div>
              )}

              {isSingleRegisterMode && !registrationOtpVerified && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div>
                    <label className="block text-sm font-bold text-navy mb-1.5">
                      {t('auth.mobileLabel')} *
                    </label>
                    <div className="relative flex items-center rounded-xl border border-slate-300 bg-white overflow-hidden">
                      <span className="pl-3 pr-2 py-2.5 text-sm font-extrabold text-navy border-r border-slate-200 bg-slate-50">
                        +91
                      </span>
                      <Smartphone className="w-4 h-4 text-royal ml-3 shrink-0" />
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        required
                        disabled={loading || otpSent}
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                        placeholder={t('auth.mobilePlaceholder')}
                        className="flex-1 pl-2.5 pr-3 py-2.5 bg-transparent outline-none text-navy font-bold tracking-wide"
                      />
                    </div>
                  </div>
                  {otpSent && (
                    <div className="pt-2 border-t border-slate-200 space-y-2">
                      {otpHint}
                      <label className="block text-xs font-bold text-navy">
                        {t('auth.otpSentHint')} {mobile} *
                      </label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-royal absolute left-3 top-3" />
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          required
                          autoFocus
                          autoComplete="one-time-code"
                          value={otp}
                          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                          placeholder="••••••"
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 bg-white outline-none text-navy font-bold tracking-widest"
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs font-semibold">
                        {resendTimer > 0 ? (
                          <span className="text-slate-500">Resend OTP in {formatTimer(resendTimer)}</span>
                        ) : (
                          <button
                            type="button"
                            disabled={loading}
                            onClick={sendOtpToMobile}
                            className="text-poster-red font-bold hover:underline cursor-pointer"
                          >
                            Resend OTP
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {isNewUser && registrationOtpVerified && (
                <>
                  {/* Name & Optional Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-navy mb-1">
                        {t('auth.nameLabel')} *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={t('auth.namePlaceholder')}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-royal outline-none text-sm text-navy"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-navy mb-1">
                        {t('auth.emailLabel')}
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder={t('auth.emailPlaceholder')}
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:border-royal outline-none text-sm text-navy"
                        />
                      </div>
                    </div>
                  </div>

                  {/* DOB (18+) & Highest Education */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-navy mb-1">
                        {t('auth.dobLabel')} *
                      </label>
                      <input
                        type="date"
                        required
                        max={getMaxDobFor18Plus()}
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-royal outline-none text-sm text-navy"
                      />
                      {dob && !isAge18Plus(dob) && (
                        <p className="text-xs text-red-600 font-semibold mt-1">
                          {t('auth.dobError')}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-navy mb-1">
                        {t('auth.educationLabel')} *
                      </label>
                      <select
                        value={highestEducation}
                        onChange={(e) => setHighestEducation(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-royal outline-none text-sm text-navy bg-white"
                      >
                        {EDUCATION_LEVELS.map((ed) => (
                          <option key={ed} value={ed}>
                            {ed}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Gender */}
                  <div>
                    <label className="block text-xs font-bold text-navy mb-1.5">
                      {t('auth.genderLabel')} *
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { val: 'male', label: t('auth.genderMale') },
                        { val: 'female', label: t('auth.genderFemale') },
                        { val: 'other', label: t('auth.genderOther') },
                      ].map((g) => (
                        <button
                          key={g.val}
                          type="button"
                          onClick={() => setGender(g.val)}
                          className={`py-2 rounded-xl text-xs sm:text-sm font-bold border-2 cursor-pointer transition-colors ${
                            gender === g.val
                              ? 'bg-navy text-white border-navy'
                              : 'bg-white text-navy border-slate-200 hover:border-royal'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* PIN Code & Address with Auto-Suggestions */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-navy mb-1">
                          {t('auth.pincodeLabel')} *
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          required
                          value={pincode}
                          onChange={(e) => handlePincodeChange(e.target.value)}
                          placeholder="431601"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold outline-none focus:border-royal"
                        />
                      </div>

                      <div className="sm:col-span-2 relative">
                        <label className="block text-xs font-bold text-navy mb-1">
                          {t('auth.addressLabel')} *
                        </label>
                        <input
                          type="text"
                          required
                          value={addressLine}
                          onChange={(e) => handleAddressChange(e.target.value)}
                          placeholder={t('auth.addressPlaceholder')}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-royal"
                        />
                        {addressSuggestions.length > 0 && (
                          <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-20 max-h-44 overflow-y-auto">
                            {addressSuggestions.map((sug, i) => (
                              <button
                                key={i}
                                type="button"
                                onClick={() => applySuggestion(sug)}
                                className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                              >
                                <span className="font-bold text-navy">
                                  {sug.city}, {sug.district}
                                </span>
                                {sug.pincode && (
                                  <span className="text-royal font-mono">{sug.pincode}</span>
                                )}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-navy mb-1">
                          {t('auth.districtLabel')} *
                        </label>
                        <input
                          type="text"
                          required
                          value={district}
                          onChange={(e) => setDistrict(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-royal"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-navy mb-1">
                          {t('auth.talukaLabel')}
                        </label>
                        <input
                          type="text"
                          value={taluka}
                          onChange={(e) => setTaluka(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-royal"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Multiple Job Interests Dropdown */}
                  <div>
                    <label className="block text-xs font-bold text-navy mb-2">
                      {t('auth.jobInterestLabel')} *
                    </label>
                    <MultiSelectDropdown
                      icon={Zap}
                      placeholder={
                        lang === 'mr'
                          ? 'कामाची आवड निवडा...'
                          : 'Select job preferences...'
                      }
                      emptyText={lang === 'mr' ? 'कोणत्याही श्रेणी उपलब्ध नाहीत' : 'No categories available'}
                      options={allCategories.map((cat) => ({
                        value: cat._id,
                        label: lang === 'mr' ? cat.nameMr : cat.nameEn,
                      }))}
                      selectedValues={selectedCategories}
                      onToggle={toggleCategory}
                      chipClassName="bg-royal text-white border-royal"
                    />
                  </div>

                  {/* Multiple Location Preferences Dropdown */}
                  <div>
                    <label className="block text-xs font-bold text-navy mb-2">
                      {t('auth.locationPrefLabel')} *
                    </label>
                    <MultiSelectDropdown
                      icon={MapPin}
                      placeholder={
                        lang === 'mr'
                          ? 'पसंतीची कामाची ठिकाणे निवडा...'
                          : 'Select preferred work locations...'
                      }
                      emptyText={lang === 'mr' ? 'कोणतीही ठिकाणे उपलब्ध नाहीत' : 'No locations available'}
                      options={[
                        ...allLocations.map((loc) => ({
                          value: `${loc.state || 'Maharashtra'}|${loc.district}|${loc.taluka || ''}`,
                          label: `${loc.district}${
                            loc.taluka && loc.taluka !== loc.district ? ` (${loc.taluka})` : ''
                          }`,
                          loc,
                        })),
                        ...(district.trim() &&
                        !allLocations.some(
                          (l) => l.district.toLowerCase() === district.trim().toLowerCase()
                        )
                          ? [
                              {
                                value: `${stateName || 'Maharashtra'}|${district.trim()}|${taluka.trim()}`,
                                label: `${district.trim()}${
                                  taluka.trim() && taluka.trim() !== district.trim()
                                    ? ` (${taluka.trim()})`
                                    : ''
                                }`,
                                loc: {
                                  state: stateName || 'Maharashtra',
                                  district: district.trim(),
                                  taluka: taluka.trim(),
                                  city: city.trim(),
                                },
                              },
                            ]
                          : []),
                      ]}
                      selectedValues={selectedLocations.map(
                        (l) => `${l.state || 'Maharashtra'}|${l.district}|${l.taluka || ''}`
                      )}
                      onToggle={(val) => {
                        const [state, dist, tal] = val.split('|');
                        const match = allLocations.find(
                          (l) =>
                            (l.state || 'Maharashtra') === state &&
                            l.district === dist &&
                            (l.taluka || '') === tal
                        );
                        toggleLocation(
                          match || {
                            state: state || 'Maharashtra',
                            district: dist,
                            taluka: tal || '',
                            city: city.trim(),
                          }
                        );
                      }}
                      chipClassName="bg-bright-yellow text-navy border-navy/30"
                    />
                  </div>

                  {/* Mobile Number & Inline OTP Verification (for single-form registration) */}
                  {isSingleRegisterMode && !registrationOtpVerified && (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-navy mb-1">
                          {t('auth.mobileLabel')} *
                        </label>
                        <div className="relative">
                          <Smartphone className="w-4 h-4 text-royal absolute left-3 top-3" />
                          <input
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            required
                            disabled={loading}
                            value={mobile}
                            onChange={(e) => {
                              setMobile(e.target.value.replace(/\D/g, ''));
                              if (otpSent) {
                                setOtpSent(false);
                                setTermsAccepted(false);
                                setOtp('');
                                setDevOtp('');
                                setResendTimer(0);
                              }
                            }}
                            placeholder={t('auth.mobilePlaceholder')}
                            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 bg-white focus:border-royal outline-none text-sm text-navy font-semibold"
                          />
                        </div>
                      </div>

                      {otpSent && (
                        <div className="pt-2 border-t border-slate-200 space-y-2">
                          {otpHint}
                          <label className="block text-xs font-bold text-navy">
                            {t('auth.otpSentHint')} {mobile} *
                          </label>
                          <div className="relative">
                            <KeyRound className="w-4 h-4 text-royal absolute left-3 top-3" />
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              required
                              autoFocus
                              autoComplete="one-time-code"
                              value={otp}
                              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                              placeholder="••••••"
                              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 bg-white focus:border-royal outline-none text-sm text-navy font-bold tracking-widest"
                            />
                          </div>
                          <div className="flex items-center justify-between text-xs font-semibold">
                            {resendTimer > 0 ? (
                              <span className="text-slate-500">
                                Resend OTP in {formatTimer(resendTimer)}
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={loading}
                                onClick={sendOtpToMobile}
                                className="text-poster-red font-bold hover:underline cursor-pointer"
                              >
                                Resend OTP
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <label className="flex items-start gap-2.5 text-xs sm:text-sm text-navy cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        disabled={loading}
                        checked={termsAccepted}
                        onChange={(e) => {
                          if (!termsRead) {
                            e.preventDefault();
                            setTermsModalOpen(true);
                            return;
                          }
                          setTermsAccepted(e.target.checked);
                        }}
                        className="mt-1 w-4 h-4 accent-royal"
                      />
                      <span>
                        {lang === 'mr' ? (
                          <>
                            मी{' '}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                setTermsModalOpen(true);
                              }}
                              className="text-royal font-bold underline hover:text-poster-red cursor-pointer"
                            >
                              अटी व शर्ती
                            </button>{' '}
                            वाचल्या आहेत आणि{' '}
                            <a
                              href="/privacy"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-royal font-bold underline hover:text-poster-red"
                            >
                              गोपनीयता धोरणास
                            </a>{' '}
                            सहमत आहे.
                          </>
                        ) : (
                          <>
                            I have read and accept the{' '}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                setTermsModalOpen(true);
                              }}
                              className="text-royal font-bold underline hover:text-poster-red cursor-pointer"
                            >
                              Terms &amp; Conditions
                            </button>{' '}
                            and{' '}
                            <a
                              href="/privacy"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-royal font-bold underline hover:text-poster-red"
                            >
                              Privacy Policy
                            </a>
                            .
                          </>
                        )}
                      </span>
                    </label>
                    {!termsRead && (
                      <div className="pl-6 text-[11px] font-bold text-poster-red">
                        {lang === 'mr'
                          ? '* स्वीकार करण्यापूर्वी अटी व शर्ती उघडून पूर्ण वाचणे आवश्यक आहे.'
                          : '* You must open and read the Terms & Conditions before accepting.'}
                      </div>
                    )}
                  </div>

                  {termsAccepted && (
                    <div aria-live="polite" className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
                      {registrationFee ? (
                        <>
                          <div className="flex items-center justify-between gap-3 text-navy">
                            <div className="flex items-center gap-2 text-sm font-bold">
                              <CreditCard className="w-5 h-5 shrink-0 text-royal" />
                              {t('auth.registrationFee')}
                            </div>
                            <span className="text-xl font-extrabold">
                              ₹{registrationFee.amountInr.toLocaleString('en-IN')}
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-700">
                            <span className="rounded-md bg-blue-100 px-2 py-1 font-bold text-royal">
                              {registrationFee.provider === 'mock'
                                ? t('auth.mockPayment')
                                : t('auth.razorpayTestPayment')}
                            </span>
                            {registrationFee.provider === 'mock'
                              ? t('auth.noCharge')
                              : t('auth.razorpayRegistrationHint')}
                          </div>
                        </>
                      ) : registrationFee === undefined ? (
                        t('common.loading')
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-navy">
                          {t('auth.feeUnavailable')}
                          <Button variant="outline" size="sm" onClick={() => setRegistrationFee(undefined)}>
                            {t('auth.retry')}
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                  {error && (
                    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
                      {error}
                    </p>
                  )}
                </>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={loading || (isNewUser && registrationOtpVerified && (!termsAccepted || !registrationFee))}
              >
                {isNewUser && registrationOtpVerified ? <CreditCard className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                {loading
                  ? t('common.loading')
                  : isNewUser
                  ? !otpSent
                    ? t('auth.sendOtp')
                    : !registrationOtpVerified
                    ? t('auth.verifyOtp')
                    : t('auth.continueToPayment')
                  : t('auth.verifyOtp')}
              </Button>
            </motion.form>
          )}
          </AnimatePresence>
          </div>
        </div>
      </motion.div>

      {checkoutOpen && isNewUser && termsAccepted && registrationFee && (
        <RegistrationPaymentDialog
          amountInr={registrationFee.amountInr}
          mobile={mobile}
          loading={loading}
          onCancel={() => setCheckoutOpen(false)}
          onConfirm={handleMockRegistrationPayment}
        />
      )}

      <TermsModal
        open={termsModalOpen}
        onClose={() => setTermsModalOpen(false)}
        onAccept={() => {
          setTermsRead(true);
          setTermsAccepted(true);
          setTermsModalOpen(false);
          setError('');
        }}
      />
    </div>
  );
}
