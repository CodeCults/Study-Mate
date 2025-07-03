'use client';

import { useState, useEffect } from 'react';
import Header from '../../components/Header';
import { motion } from 'framer-motion';
import supabase from '../../lib/supabase-client';
import { useRouter, useSearchParams } from 'next/navigation';

const steps = [
  'Hedef Sınav',
  'Zorlandığınız Dersler',
  'Günlük Çalışma Süresi',
  'Geçen Haftadan Kalan Konular',
  'Çalışma Tarzı',
];

const studyStyles = [
  'Pomodoro (Kısa Molalı)',
  'Uzun Oturumlar',
];

const CoachPage = () => {
  const [user, setUser] = useState(null);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    hedef: '',
    zorDersler: '',
    gunlukSure: '',
    eksikKonular: '',
    stil: studyStyles[0],
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  // Plan oluşturma adımı
  useEffect(() => {
    const shouldGenerate = searchParams?.get('plan') === 'generate';
    if (!shouldGenerate || !user) return;
    const generatePlan = async () => {
      setPlanLoading(true);
      setPlanError('');
      try {
        // En güncel goals kaydını al
        const { data: plans, error: fetchError } = await supabase
          .from('weekly_plans')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1);
        if (fetchError || !plans || plans.length === 0) throw new Error('Hedefler bulunamadı.');
        const goals = plans[0].goals;
        // Groq API'ye gönder
        const response = await fetch('/api/groq/plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ goals }),
        });
        const responseText = await response.text();
        if (!response.ok) {
          let errorMsg = 'Plan oluşturulamadı.';
          try { errorMsg = JSON.parse(responseText).error || errorMsg; } catch (e) { errorMsg = responseText || errorMsg; }
          throw new Error(errorMsg);
        }
        const data = JSON.parse(responseText);
        setPlan(data.plan);
        // Planı Supabase'e kaydet
        await supabase.from('weekly_plans').update({ plan_data: data.plan }).eq('id', plans[0].id);
      } catch (err) {
        setPlanError(err.message || 'Bir hata oluştu.');
      } finally {
        setPlanLoading(false);
      }
    };
    generatePlan();
    // eslint-disable-next-line
  }, [searchParams, user]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleNext = () => {
    setError('');
    // Basit validasyon
    if (step === 0 && !form.hedef.trim()) return setError('Hedef sınavı girin.');
    if (step === 1 && !form.zorDersler.trim()) return setError('Zorlandığınız dersleri girin.');
    if (step === 2 && (!form.gunlukSure || isNaN(form.gunlukSure))) return setError('Günlük çalışma süresi (saat) girin.');
    setStep((s) => s + 1);
  };

  const handleBack = () => {
    setError('');
    setStep((s) => s - 1);
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    setError('');
    try {
      if (!user) throw new Error('Giriş yapmalısınız.');
      // Supabase'e kaydet
      const { error } = await supabase.from('weekly_plans').insert([
        {
          user_id: user.id,
          goals: {
            hedef: form.hedef,
            zorlandigiDersler: form.zorDersler,
            hours: form.gunlukSure,
            eksikKonular: form.eksikKonular,
            stil: form.stil,
          },
          plan_data: null,
        },
      ]);
      if (error) throw error;
      // Plan oluşturma adımına yönlendir
      router.push('/coach?plan=generate');
    } catch (err) {
      setError(err.message || 'Bir hata oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <div>
            <label className="block text-lg font-medium text-gray-300 mb-4">Hedef Sınavınız nedir?</label>
            <input name="hedef" value={form.hedef} onChange={handleChange} className="w-full bg-primary-dark rounded-xl p-3 border border-white/10" placeholder="örn: YKS, AYT, KPSS" />
          </div>
        );
      case 1:
        return (
          <div>
            <label className="block text-lg font-medium text-gray-300 mb-4">Zorlandığınız dersler?</label>
            <input name="zorDersler" value={form.zorDersler} onChange={handleChange} className="w-full bg-primary-dark rounded-xl p-3 border border-white/10" placeholder="örn: Matematik, Fizik" />
          </div>
        );
      case 2:
        return (
          <div>
            <label className="block text-lg font-medium text-gray-300 mb-4">Günlük ortalama çalışma süreniz (saat)?</label>
            <input name="gunlukSure" type="number" value={form.gunlukSure} onChange={handleChange} className="w-full bg-primary-dark rounded-xl p-3 border border-white/10" placeholder="örn: 3" />
          </div>
        );
      case 3:
        return (
          <div>
            <label className="block text-lg font-medium text-gray-300 mb-4">Geçen haftadan kalan konular?</label>
            <input name="eksikKonular" value={form.eksikKonular} onChange={handleChange} className="w-full bg-primary-dark rounded-xl p-3 border border-white/10" placeholder="örn: Türev, Optik" />
          </div>
        );
      case 4:
        return (
          <div>
            <label className="block text-lg font-medium text-gray-300 mb-4">Çalışma tarzınız?</label>
            <select name="stil" value={form.stil} onChange={handleChange} className="w-full bg-primary-dark rounded-xl p-3 border border-white/10">
              {studyStyles.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        );
      default:
        return null;
    }
  };

  // Plan gösterimi
  if (searchParams?.get('plan') === 'generate') {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Header />
        <main className="max-w-3xl mx-auto px-4 py-12">
          <div className="bg-secondary-dark rounded-2xl shadow-xl border border-white/10 p-8">
            <h2 className="text-2xl font-bold text-white mb-6">Haftalık Çalışma Planınız</h2>
            {planLoading && <div className="text-indigo-400">Planınız hazırlanıyor, lütfen bekleyin...</div>}
            {planError && <div className="text-red-400">{planError}</div>}
            {plan && (
              <div className="mt-6">
                {Object.entries(plan).map(([day, items]) => (
                  <div key={day} className="mb-4">
                    <div className="font-bold text-indigo-300 mb-2">{day}</div>
                    <ul className="space-y-1">
                      {items.map((item, i) => (
                        <li key={i} className="text-gray-200 text-sm">{item.saat} — {item.ders} ({item.konu})</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <Header />
      <main className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-secondary-dark rounded-2xl shadow-xl border border-white/10 p-8">
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <span className="text-indigo-400 font-bold">Adım {step + 1} / {steps.length}</span>
              <span className="text-gray-400">{steps[step]}</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${((step + 1) / steps.length) * 100}%` }}></div>
            </div>
          </div>
          {renderStep()}
          {error && <div className="text-red-400 mt-4">{error}</div>}
          <div className="flex justify-between mt-8">
            {step > 0 && (
              <button onClick={handleBack} className="bg-gray-600 text-white rounded-full px-6 py-2">Geri</button>
            )}
            {step < steps.length - 1 ? (
              <button onClick={handleNext} className="bg-indigo-500 text-white rounded-full px-6 py-2 ml-auto">İleri</button>
            ) : (
              <button onClick={handleSubmit} disabled={isLoading} className="bg-green-500 text-white rounded-full px-6 py-2 ml-auto disabled:bg-gray-500">
                {isLoading ? 'Kaydediliyor...' : 'Kaydet ve Plan Oluştur'}
              </button>
            )}
          </div>
        </div>
      </main>
    </motion.div>
  );
};

export default CoachPage; 