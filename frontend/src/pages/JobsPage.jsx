import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Lock,
  MapPin,
  Phone,
  Send,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { SERVICE_ICONS } from '../components/landing/ServiceDetailModal';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { apiRequest } from '../lib/api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState, SkeletonLoader } from '../components/ui/Feedback';

const SERVICE_ACCENTS = [
  'bg-blue-600 text-white',
  'bg-orange-600 text-white',
  'bg-amber-500 text-navy',
  'bg-rose-600 text-white',
  'bg-teal-600 text-white',
  'bg-indigo-600 text-white',
  'bg-sky-600 text-white',
  'bg-emerald-600 text-white',
  'bg-emerald-700 text-white',
];

export function JobsPage() {
  const { lang, t } = useLanguage();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const jobsSectionRef = useRef(null);

  const [jobs, setJobs] = useState([]);
  const [hasFullAccess, setHasFullAccess] = useState(false);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [requestedMap, setRequestedMap] = useState({});

  const [scope, setScope] = useState('preferred');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [requestingId, setRequestingId] = useState(null);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    Promise.all([
      apiRequest('/public/categories').catch(() => ({ categories: [] })),
      apiRequest('/public/locations').catch(() => ({ locations: [] })),
      apiRequest('/jobs/my/requests').catch(() => ({ requests: [] })),
    ]).then(([catRes, locRes, reqRes]) => {
      setCategories(catRes.categories || []);
      setLocations(locRes.locations || []);
      const map = {};
      for (const r of reqRes.requests || []) {
        map[r.jobId] = r.status;
      }
      setRequestedMap(map);
    });
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    params.set('scope', scope);
    params.set('limit', '50');
    if (statusFilter) params.set('status', statusFilter);
    if (categoryFilter) params.set('category', categoryFilter);
    if (districtFilter) params.set('district', districtFilter);

    apiRequest(`/jobs?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setJobs(res.jobs || []);
        setHasFullAccess(Boolean(res.hasFullAccess));
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, scope, statusFilter, categoryFilter, districtFilter]);

  const handleSelectService = (catId) => {
    setCategoryFilter(catId);
    setScope('all');
    setDistrictFilter('');
    setTimeout(() => {
      jobsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleRequestJob = async (jobId) => {
    setRequestingId(jobId);
    setError('');
    try {
      const res = await apiRequest(`/jobs/${jobId}/request`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setRequestedMap((prev) => ({
        ...prev,
        [jobId]: res.request?.status || 'pending',
      }));
      setToast(`${t('jobs.requestSent')} — ${t('jobs.requestHint')}`);
      setTimeout(() => setToast(''), 4000);
    } catch (err) {
      setError(err.message);
    } finally {
      setRequestingId(null);
    }
  };

  const uniqueDistricts = Array.from(new Set(locations.map((l) => l.district)));

  const statusLabel = (s) => {
    if (s === 'new') return t('jobs.statusNew');
    if (s === 'ongoing') return t('jobs.statusOngoing');
    return t('jobs.statusClosed');
  };

  const formatPay = (pay) => {
    if (!pay || lang !== 'mr') return pay;
    return pay
      .replace(/\/\s*month/gi, '/ महिना')
      .replace(/\/\s*day/gi, '/ दिवस');
  };

  const getJobTitle = (job) => (lang === 'mr' ? job.titleMr || job.title : job.title);
  const getJobDesc = (job) =>
    lang === 'mr' ? job.descriptionMr || job.description : job.description;

  const activeCategory = categories.find((c) => c._id === categoryFilter);

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] py-8 px-4 pb-24">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy">
              {t('jobs.title')}
            </h1>
            {!hasFullAccess && (
              <p className="text-xs sm:text-sm text-poster-red font-bold mt-0.5">
                {t('profile.subNoneDesc')}
              </p>
            )}
          </div>
          {!hasFullAccess && (
            <Link to="/subscription">
              <Button variant="primary" size="sm">
                <Lock className="w-4 h-4" />
                {t('profile.subscribeCta')}
              </Button>
            </Link>
          )}
        </div>

        {/* All 9 Services Grid */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-heading font-extrabold text-navy">
                {t('jobs.servicesTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                {t('jobs.servicesSubtitle')}
              </p>
            </div>
            {categoryFilter && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCategoryFilter('')}
              >
                {t('jobs.clearCategory')}
              </Button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {categories.map((cat, idx) => {
              const Icon = SERVICE_ICONS[cat.icon] || Zap;
              const selected = categoryFilter === cat._id;
              const accent = SERVICE_ACCENTS[idx % SERVICE_ACCENTS.length];
              return (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => handleSelectService(cat._id)}
                  className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                    selected
                      ? 'bg-navy text-white border-bright-yellow shadow-lg scale-[1.02]'
                      : 'bg-white text-navy border-slate-200 hover:border-royal hover:shadow-md'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl ${accent} flex items-center justify-center shadow-xs`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-heading font-bold text-sm leading-snug">
                      {lang === 'mr' ? cat.nameMr : cat.nameEn}
                    </div>
                    <div
                      className={`mt-1 inline-flex items-center gap-1 text-[11px] font-bold ${
                        selected ? 'text-bright-yellow' : 'text-poster-red'
                      }`}
                    >
                      <span>10 {t('nav.jobs')}</span>
                      <ArrowRight className="w-3 h-3" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Feedback Banners */}
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-700 text-sm font-semibold">
            {error}
          </div>
        )}
        {toast && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-500 text-emerald-800 text-sm font-bold flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Filters + Jobs List */}
        <div ref={jobsSectionRef} className="space-y-4 scroll-mt-20">
          {activeCategory && (
            <div className="flex items-center gap-2">
              <Badge variant="ongoing">
                {lang === 'mr' ? activeCategory.nameMr : activeCategory.nameEn}
              </Badge>
              <span className="text-xs font-bold text-slate-500">
                ({jobs.length} {t('jobs.resultsCount')})
              </span>
            </div>
          )}

          <Card className="p-4 space-y-3 border border-slate-200">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setScope('preferred')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border-2 cursor-pointer ${
                  scope === 'preferred'
                    ? 'bg-royal text-white border-royal'
                    : 'bg-white text-navy border-slate-200'
                }`}
              >
                {t('jobs.preferredOnly')}
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border-2 cursor-pointer ${
                  scope === 'all'
                    ? 'bg-royal text-white border-royal'
                    : 'bg-white text-navy border-slate-200'
                }`}
              >
                {t('jobs.allLocations')}
              </button>

              <span className="w-px bg-slate-200 mx-1 hidden sm:inline-block" />

              {['', 'new', 'ongoing', 'closed'].map((st) => (
                <button
                  key={st || 'all'}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 cursor-pointer ${
                    statusFilter === st
                      ? 'bg-bright-yellow text-navy border-navy'
                      : 'bg-white text-navy border-slate-200'
                  }`}
                >
                  {st ? statusLabel(st) : t('jobs.allStatuses')}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-navy outline-none"
              >
                <option value="">{t('jobs.allCategories')}</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {lang === 'mr' ? c.nameMr : c.nameEn}
                  </option>
                ))}
              </select>

              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-navy outline-none"
              >
                <option value="">{t('jobs.allLocations')}</option>
                {uniqueDistricts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </Card>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SkeletonLoader className="h-44" />
              <SkeletonLoader className="h-44" />
            </div>
          ) : jobs.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title={t('common.emptyTitle')}
              subtitle={t('common.emptySubtitle')}
              action={
                scope === 'preferred' && (
                  <Button variant="secondary" size="sm" onClick={() => setScope('all')}>
                    {t('jobs.allLocations')}
                  </Button>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {jobs.map((job) => {
                const reqStatus = requestedMap[job._id];
                return (
                  <Card key={job._id} interactive className="p-5 border border-slate-200 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <Badge variant={job.status}>{statusLabel(job.status)}</Badge>
                        <span className="text-xs font-bold text-royal">
                          {lang === 'mr' ? job.category?.nameMr : job.category?.nameEn}
                        </span>
                      </div>
                      <h2 className="text-lg font-heading font-extrabold text-navy">
                        {getJobTitle(job)}
                      </h2>
                      <div className="mt-2 flex items-center gap-1.5 text-sm text-slate-600 font-semibold">
                        <MapPin className="w-4 h-4 text-poster-red shrink-0" />
                        <span>
                          {job.location?.district}
                          {job.location?.taluka ? `, ${job.location.taluka}` : ''}
                        </span>
                      </div>

                      {!job.isLocked && (
                        <div className="mt-3 text-sm text-slate-700 space-y-1">
                          {job.payRange && (
                            <div>
                              <strong>{t('jobs.pay')}:</strong> {formatPay(job.payRange)}
                            </div>
                          )}
                          {job.vacancies && (
                            <div className="flex items-center gap-1">
                              <Users className="w-4 h-4 text-royal" />
                              <span>
                                {t('jobs.vacancies')}: {job.vacancies}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 space-y-2">
                      {job.isLocked ? (
                        <Link to="/subscription">
                          <Button variant="yellow" size="sm" className="w-full">
                            <Lock className="w-4 h-4" />
                            {t('jobs.subscribeToView')}
                          </Button>
                        </Link>
                      ) : (
                        <>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1"
                              onClick={() => setSelectedJob(job)}
                            >
                              {t('jobs.viewFull')}
                            </Button>
                            {reqStatus ? (
                              <span className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-700 text-xs font-bold">
                                <CheckCircle2 className="w-4 h-4" />
                                {t('jobs.requestSent')}
                              </span>
                            ) : (
                              <Button
                                variant="primary"
                                size="sm"
                                className="flex-1"
                                disabled={requestingId === job._id}
                                onClick={() => handleRequestJob(job._id)}
                              >
                                <Send className="w-3.5 h-3.5" />
                                {t('jobs.requestInfo')}
                              </Button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Unlocked Job Detail Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-xs">
          <Card className="max-w-lg w-full p-6 relative border-4 border-bright-yellow">
            <button
              type="button"
              onClick={() => setSelectedJob(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 text-navy flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <Badge variant={selectedJob.status}>{statusLabel(selectedJob.status)}</Badge>
            <h3 className="mt-2 text-2xl font-heading font-extrabold text-navy pr-8">
              {getJobTitle(selectedJob)}
            </h3>
            <div className="mt-1.5 text-sm font-semibold text-royal flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-poster-red" />
              <span>
                {selectedJob.location?.city || selectedJob.location?.taluka},{' '}
                {selectedJob.location?.district}, {selectedJob.location?.state}
              </span>
            </div>

            <p className="mt-4 text-sm sm:text-base text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              {getJobDesc(selectedJob)}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              {selectedJob.payRange && (
                <div className="bg-white border border-slate-200 rounded-xl p-2.5">
                  <div className="text-xs text-royal font-bold">{t('jobs.pay')}</div>
                  <div className="font-bold text-navy">{formatPay(selectedJob.payRange)}</div>
                </div>
              )}
              {selectedJob.vacancies && (
                <div className="bg-white border border-slate-200 rounded-xl p-2.5">
                  <div className="text-xs text-royal font-bold">{t('jobs.vacancies')}</div>
                  <div className="font-bold text-navy">{selectedJob.vacancies}</div>
                </div>
              )}
            </div>

            <div className="mt-5 space-y-2.5">
              {requestedMap[selectedJob._id] ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{t('jobs.requestSent')} — {t('jobs.requestHint')}</span>
                </div>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={requestingId === selectedJob._id}
                  onClick={() => handleRequestJob(selectedJob._id)}
                >
                  <Send className="w-4 h-4" />
                  {t('jobs.requestInfo')}
                </Button>
              )}

              {selectedJob.contactPhone && (
                <a href={`tel:${selectedJob.contactPhone}`} className="block">
                  <Button variant="secondary" size="md" className="w-full">
                    <Phone className="w-4 h-4" />
                    {t('jobs.contact')}: {selectedJob.contactPerson} ({selectedJob.contactPhone})
                  </Button>
                </a>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
