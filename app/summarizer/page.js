'use client';

import { useState, useEffect } from 'react';
import Header from '../../components/Header';
import { motion } from 'framer-motion';
import supabase from '../../lib/supabase-client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const SummarizerPage = () => {
    const [user, setUser] = useState(null);
    const [text, setText] = useState('');
    const [summary, setSummary] = useState('');
    const [pastSummaries, setPastSummaries] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const router = useRouter();

    useEffect(() => {
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            setUser(session?.user ?? null);
            if (session?.user) {
                fetchSummaries(session.user.id);
            } else {
                // Clear data if user logs out
                setPastSummaries([]);
                setSummary('');
            }
        });

        // Initial check
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session?.user) {
                setUser(session.user);
                fetchSummaries(session.user.id);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    const fetchSummaries = async (userId) => {
        const { data, error } = await supabase
            .from('summaries')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (error) {
            setError('Geçmiş özetler alınamadı.');
            console.error('Fetch error:', error);
        } else {
            setPastSummaries(data);
        }
    };

    const handleSummarize = async () => {
        if (!user) {
            setError('Metni özetlemek için giriş yapmalısınız.');
            router.push('/login');
            return;
        }
        if (!text.trim()) {
            setError('Lütfen özetlemek için bir metin girin.');
            return;
        }

        setIsLoading(true);
        setError('');
        setSummary('');

        try {
            const response = await fetch('/api/groq/summarize', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ textToSummarize: text }),
            });

            const responseText = await response.text();
            if (!response.ok) {
                // Try to parse error, but fallback to raw text if not JSON
                let errorMsg = 'Özet alınamadı.';
                try {
                    const errData = JSON.parse(responseText);
                    errorMsg = errData.error || errorMsg;
                } catch (e) {
                    errorMsg = responseText || errorMsg;
                }
                throw new Error(errorMsg);
            }
            
            const data = JSON.parse(responseText);
            setSummary(data.summary);
            // Add new summary to the top of the list
            if (data.savedData && data.savedData[0]) {
                setPastSummaries(prev => [data.savedData[0], ...prev]);
            }
            setText('');

        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const pageVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
    };

    return (
        <motion.div initial="hidden" animate="visible" variants={pageVariants}>
            <Header />
            <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="text-center mb-12">
                    <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-4">AI Metin Özetleyici</h1>
                    <p className="text-lg text-gray-300">Metninizi aşağıya yapıştırın ve saniyeler içinde bir özet alın.</p>
                </div>

                {!user ? (
                    <div className="text-center bg-secondary-dark p-8 rounded-2xl">
                        <p className="text-lg text-gray-300">Özetleyiciyi kullanmak ve geçmişinizi görüntülemek için lütfen <Link href="/login" className="text-indigo-400 hover:underline">giriş yapın</Link>.</p>
                    </div>
                ) : (
                    <>
                        <div className="bg-secondary-dark rounded-2xl shadow-xl border border-white/10 p-6 md:p-8 mb-12">
                            <textarea
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                                className="w-full h-48 bg-primary-dark text-gray-300 p-4 rounded-xl border border-white/10 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all duration-300"
                                placeholder="Metninizi buraya girin..."
                                disabled={isLoading}
                            ></textarea>
                            <div className="text-center mt-6">
                                <button
                                    onClick={handleSummarize}
                                    disabled={isLoading}
                                    className="bg-indigo-500 text-white font-medium rounded-full px-8 py-3 transition-all duration-300 ease-in-out hover:bg-gradient-to-r from-indigo-600 to-purple-600 disabled:bg-gray-500 disabled:cursor-not-allowed"
                                >
                                    {isLoading ? 'Özetleniyor...' : 'Özetle'}
                                </button>
                            </div>
                        </div>

                        {error && <p className="text-red-400 text-center my-4">{error}</p>}

                        {summary && (
                            <motion.div initial={{opacity: 0}} animate={{opacity: 1}} className="bg-secondary-dark rounded-2xl shadow-xl border border-white/10 p-6 md:p-8 mb-12">
                                <h2 className="text-2xl font-bold mb-4 text-white">Özetiniz:</h2>
                                <p className="text-gray-300 whitespace-pre-wrap">{summary}</p>
                            </motion.div>
                        )}

                        <div>
                            <h2 className="text-3xl font-bold mb-6 text-white text-center">Geçmiş Özetleriniz</h2>
                            {pastSummaries.length > 0 ? (
                                <div className="space-y-4">
                                    {pastSummaries.map((item) => (
                                        <motion.div key={item.id} initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} className="bg-secondary-dark/80 p-4 rounded-xl border border-white/10">
                                            <p className="text-gray-400 text-sm mb-2">Orijinal Metin:</p>
                                            <p className="text-gray-300 truncate">{item.original_text}</p>
                                            <hr className="my-3 border-white/10" />
                                            <p className="text-indigo-400 text-sm mb-2">Özet:</p>
                                            <p className="text-gray-200">{item.summary_text}</p>
                                        </motion.div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-center text-gray-400">Hiç özet bulunamadı.</p>
                            )}
                        </div>
                    </>
                )}
            </main>
        </motion.div>
    );
};

export default SummarizerPage; 