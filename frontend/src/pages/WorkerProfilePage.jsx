import { useEffect, useState } from 'react';
import { MapPin, Save, ShieldAlert, Trash2, Zap } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { apiRequest } from '../lib/api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { SkeletonLoader } from '../components/ui/Feedback';
import { MultiSelectDropdown } from '../components/ui/MultiSelectDropdown';

export function WorkerProfilePage() {
  const { lang, t } = useLanguage();
  const { user, loading: authLoading, subscription, refreshMe, logout } = useAuth();
  const navigate = useNavigate();

  const [allCategories, setAllCategories] = useState([]);
  const [allLocations, setAllLocations] = useState([]);
  const [name, setName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [experienceYears, setExperienceYears] = useState(0);
  const [skillsText, setSkillsText] = useState('');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedLocations, setSelectedLocations] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    let active = true;
    Promise.all([
      apiRequest('/worker/profile'),
      apiRequest('/public/categories'),
      apiRequest('/public/locations'),
    ])
      .then(([profRes, catRes, locRes]) => {
        if (!active) return;
        setAllCategories(catRes.categories || []);
        setAllLocations(locRes.locations || []);
        const p = profRes.profile;
        if (p) {
          setName(p.name || '');
          setWhatsappNumber(p.whatsappNumber || user.mobile || '');
          setExperienceYears(p.experienceYears || 0);
          setSkillsText((p.skills || []).join(', '));
          setSelectedCategories((p.categories || []).map((c) => c._id || c));
          setSelectedLocations(p.preferredLocations || []);
        } else {
          setWhatsappNumber(user.mobile || '');
        }
        setLoading(false);
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [authLoading, user, navigate]);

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
          state: loc.state,
          district: loc.district,
          taluka: loc.taluka || '',
          city: loc.city || '',
        },
      ]);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await apiRequest('/worker/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name,
          whatsappNumber,
          experienceYears: Number(experienceYears) || 0,
          skills,
          categories: selectedCategories,
          preferredLocations: selectedLocations,
          whatsappOptIn: true,
        }),
      });
      await refreshMe();
      setMessage(t('profile.saved'));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Are you sure you want to permanently delete your account?')) {
      return;
    }
    try {
      await apiRequest('/worker/account', { method: 'DELETE' });
      await logout();
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-4">
        <SkeletonLoader className="h-32" />
        <SkeletonLoader className="h-64" />
      </div>
    );
  }

  return (
    <div className="bg-sky-blue/30 py-8 px-4 pb-24">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Subscription Status Card */}
        <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-royal">
          <div>
            {subscription ? (
              <>
                <Badge variant="active">{t('profile.subActive')}</Badge>
                <div className="mt-2 font-heading font-bold text-lg text-navy">
                  {lang === 'mr'
                    ? subscription.packageId?.nameMr
                    : subscription.packageId?.nameEn}
                </div>
                <div className="text-xs text-royal font-semibold">
                  Expires: {new Date(subscription.endDate).toLocaleDateString()}
                </div>
              </>
            ) : (
              <>
                <Badge variant="expired">{t('profile.subNone')}</Badge>
                <p className="mt-2 text-sm text-navy/85">{t('profile.subNoneDesc')}</p>
              </>
            )}
          </div>
          {!subscription && (
            <Link to="/subscription">
              <Button variant="primary" size="sm">
                {t('profile.subscribeCta')}
              </Button>
            </Link>
          )}
        </Card>

        {/* Profile Form */}
        <Card className="p-6 sm:p-8">
          <h1 className="text-2xl font-heading font-extrabold text-navy">
            {t('profile.title')}
          </h1>
          <p className="text-sm text-royal/85 mt-1 mb-5">{t('profile.subtitle')}</p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-poster-red/10 border border-poster-red text-poster-red text-sm font-semibold">
              {error}
            </div>
          )}
          {message && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-600 text-emerald-800 text-sm font-semibold">
              {message}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-navy mb-1">
                  {t('profile.name')}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-royal/30 focus:border-royal outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-navy mb-1">
                  {t('profile.whatsapp')}
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-royal/30 focus:border-royal outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-navy mb-1">
                  {t('profile.experience')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-royal/30 focus:border-royal outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-navy mb-1">
                  {t('profile.skills')}
                </label>
                <input
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="HT Line, Earthing, Solar"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-royal/30 focus:border-royal outline-none"
                />
              </div>
            </div>

            {/* Job Preferences Dropdown */}
            <div>
              <label className="block text-sm font-bold text-navy mb-2">
                {t('profile.categories')}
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

            {/* Preferred Locations Dropdown */}
            <div>
              <label className="block text-sm font-bold text-navy mb-2">
                {t('profile.locations')}
              </label>
              <MultiSelectDropdown
                icon={MapPin}
                placeholder={
                  lang === 'mr'
                    ? 'पसंतीची ठिकाणे निवडा...'
                    : 'Select preferred locations...'
                }
                emptyText={lang === 'mr' ? 'कोणतीही ठिकाणे उपलब्ध नाहीत' : 'No locations available'}
                options={allLocations.map((loc) => ({
                  value: `${loc.state || 'Maharashtra'}|${loc.district}|${loc.taluka || ''}`,
                  label: `${loc.district}${
                    loc.taluka && loc.taluka !== loc.district ? ` (${loc.taluka})` : ''
                  }`,
                }))}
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
                      city: '',
                    }
                  );
                }}
                chipClassName="bg-bright-yellow text-navy border-navy/30"
              />
            </div>

            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={saving}>
              <Save className="w-5 h-5" />
              {saving ? t('common.loading') : t('profile.save')}
            </Button>
          </form>

          {/* DPDP Account Deletion */}
          <div className="mt-8 pt-6 border-t border-royal/15 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-royal/80">
              <ShieldAlert className="w-4 h-4 text-poster-red shrink-0" />
              <span>DPDP Data Rights</span>
            </div>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-poster-red hover:underline cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t('profile.deleteAccount')}
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
