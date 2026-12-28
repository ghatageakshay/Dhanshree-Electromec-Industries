import { useState } from 'react';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { apiRequest } from '../lib/api';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export function AdminLoginPage() {
  const { t, lang } = useLanguage();
  const { setSession } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest('/auth/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setSession(res);
      navigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-navy/5 py-10 px-4 pb-24">
      <div className="max-w-md mx-auto">
        <Card className="p-6 sm:p-8 border-navy">
          <div className="flex items-center gap-2 text-poster-red font-bold text-sm mb-2">
            <ShieldCheck className="w-5 h-5" />
            <span>{lang === 'mr' ? 'अॅडमिन प्रवेश' : 'Admin Access'}</span>
          </div>
          <h1 className="text-2xl font-heading font-extrabold text-navy mb-4">
            {t('auth.adminTitle')}
          </h1>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-poster-red/10 border border-poster-red text-poster-red text-sm font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-navy mb-1">
                {t('auth.adminEmailLabel')}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-royal absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 border-royal/30 focus:border-royal outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-navy mb-1">
                {t('auth.passwordLabel')}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-royal absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 border-royal/30 focus:border-royal outline-none"
                />
              </div>
            </div>
            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
              {loading ? t('common.loading') : t('auth.verify2fa')}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
