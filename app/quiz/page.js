'use client';

import Header from '../../components/Header';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import supabase from '../../lib/supabase-client';

const QuizPage = () => {
  const [user, setUser] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    const fetchUserAndQuestions = async () => {
      setLoading(true);
      setError('');
      setQuestions([]);
      setSummary(null);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        setUser(null);
        setLoading(false);
        return;
      }
      setUser(session.user);
      // Fetch latest summary
      const { data: summaries, error: summaryError } = await supabase
        .from('summaries')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(1);
      if (summaryError) {
        setError('Son özet alınamadı.');
        setLoading(false);
        return;
      }
      if (!summaries || summaries.length === 0) {
        setLoading(false);
        return;
      }
      setSummary(summaries[0]);
      // Fetch questions for this summary
      const { data: qs, error: qError } = await supabase
        .from('questions')
        .select('*')
        .eq('user_id', session.user.id)
        .eq('summary_id', summaries[0].id)
        .order('created_at', { ascending: true });
      if (qError) {
        setError('Soru kartları alınamadı.');
      } else {
        setQuestions(qs);
      }
      setLoading(false);
    };
    fetchUserAndQuestions();
  }, []);

  const pageVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { opacity: 1, scale: 1, transition: { duration: 0.3 } },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  };

  return (
    <motion.div initial="hidden" animate="visible" variants={pageVariants}>
      <Header />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-4">
            Soru Kartları
          </h1>
          <p className="text-lg text-gray-300">
            Son özetlediğiniz metinden otomatik olarak oluşturulan soru-cevap kartları burada!
          </p>
        </div>
        {loading ? (
          <div className="text-center text-gray-400">Yükleniyor...</div>
        ) : !user ? (
          <div className="text-center text-gray-400">Soru kartlarını görmek için lütfen giriş yapın.</div>
        ) : !summary ? (
          <div className="text-center text-gray-400">Henüz hiç özet oluşturmadınız.</div>
        ) : questions.length === 0 ? (
          <div className="text-center text-gray-400">Bu özet için henüz soru kartı yok.</div>
        ) : (
          <>
            <div className="bg-secondary-dark rounded-2xl shadow-xl border border-white/10 p-6 md:p-8 mb-12">
              <h2 className="text-xl font-semibold text-indigo-400 mb-4">Özet:</h2>
              <p className="text-gray-300 whitespace-pre-wrap mb-6">{summary.summary_text}</p>
              <h3 className="text-lg font-semibold text-white mb-4">Soru Kartları</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {questions.map((q, i) => (
                  <div key={q.id || i} className="bg-primary-dark rounded-xl p-4 border border-white/10 shadow flex flex-col gap-2">
                    <span className="font-semibold text-white">Soru:</span>
                    <span className="text-gray-200">{q.question}</span>
                    <span className="font-semibold text-indigo-300 mt-2">Cevap:</span>
                    <span className="text-gray-300">{q.answer}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
        {error && <div className="text-center text-red-400 mt-4">{error}</div>}
      </main>
    </motion.div>
  );
};

export default QuizPage; 