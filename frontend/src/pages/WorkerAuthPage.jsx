import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Mail,
  MapPin,
  Smartphone,
  Zap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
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
import { Card } from '../components/ui/Card';
import { MultiSelectDropdown } from '../components/ui/MultiSelectDropdown';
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

  const [step, setStep] = useState(1);
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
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
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setIsNewUser(mode === 'register');
    setStep(1);
    setOtp('');
    setOtpSent(false);
    setDevOtp('');
    setResendTimer(0);
    setError('');
  }, [mode]);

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
      setIsNewUser(res.isNewUser || mode === 'register');
      if (res.devOtp) setDevOtp(res.devOtp);
      setResendTimer(120);
      setOtpSent(true);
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

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'register' && !otpSent) {
      if (!validateRegistrationFields()) return;
      await sendOtpToMobile();
      return;
    }

    if (isNewUser && !validateRegistrationFields()) {
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit OTP');
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest('/auth/worker/verify-otp', {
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
              }
            : {}),
          preferredLanguage: lang,
        }),
      });
      setSession(res);
      navigate('/jobs');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const isSingleRegisterMode = mode === 'register';

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-8 px-4 pb-24">
      <div className={isSingleRegisterMode || (step === 2 && isNewUser) ? 'max-w-2xl mx-auto' : 'max-w-md mx-auto'}>
        <Card className="p-6 sm:p-8 border border-slate-200">
          {/* Progress Bar (shown for login 2-step flow) */}
          {!isSingleRegisterMode && (
            <div className="mb-6">
              <div className="flex justify-between text-xs font-bold text-royal mb-1.5">
                <span>Step {step} / 2</span>
                <span>{step === 1 ? 'Mobile' : isNewUser ? 'OTP & Registration' : 'OTP Verify'}</span>
              </div>
              <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-poster-red transition-all duration-300"
                  style={{ width: step === 1 ? '50%' : '100%' }}
                />
              </div>
            </div>
          )}

          <h1 className="text-2xl font-heading font-extrabold text-navy mb-2">
            {t('auth.workerTitle')}
          </h1>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-300 text-red-700 text-sm font-semibold">
              {error}
            </div>
          )}

          {devOtp && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-300 text-navy text-sm font-bold flex items-center justify-between">
              <span>{t('auth.mockHint')}</span>
              <Badge variant="ongoing">{devOtp}</Badge>
            </div>
          )}

          {!isSingleRegisterMode && step === 1 ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-navy mb-1.5">
                  {t('auth.mobileLabel')}
                </label>
                <div className="relative">
                  <Smartphone className="w-5 h-5 text-royal absolute left-3.5 top-3" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder={t('auth.mobilePlaceholder')}
                    className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-royal outline-none text-navy font-semibold"
                  />
                </div>
              </div>

              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
                {loading ? t('common.loading') : t('auth.sendOtp')}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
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

              {isNewUser && (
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
                  {isSingleRegisterMode && (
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
                            value={mobile}
                            onChange={(e) => {
                              setMobile(e.target.value.replace(/\D/g, ''));
                              if (otpSent) {
                                setOtpSent(false);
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
                </>
              )}

              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
                <CheckCircle2 className="w-5 h-5" />
                {loading
                  ? t('common.loading')
                  : isSingleRegisterMode
                  ? otpSent
                    ? t('auth.verifyAndRegister')
                    : t('auth.verifyBtn')
                  : t('auth.verifyOtp')}
              </Button>
            </form>
          )}
        </Card>
      </div>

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
