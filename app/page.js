'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import supabase from '../lib/supabase-client';
import Header from '../components/Header';
import { FaBrain, FaBookReader, FaClipboardList } from 'react-icons/fa';

const HomePage = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    let isMounted = true;
    
    // Set a timeout to prevent infinite loading
    const timeoutId = setTimeout(() => {
      if (isMounted && loading) {
        setLoading(false);
      }
    }, 2000); // Max 2 seconds loading time

    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        if (isMounted) {
          setUser(session?.user ?? null);
          setLoading(false);
          clearTimeout(timeoutId);
        }
      })
      .catch((error) => {
        console.error('Auth error:', error);
        if (isMounted) {
          setLoading(false);
          clearTimeout(timeoutId);
        }
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      if (isMounted) {
        setUser(session?.user ?? null);
      }
    });

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, []);

  const features = [
    {
      title: 'AI Koç',
      description: 'Kişiselleştirilmiş haftalık çalışma planı oluştur',
      icon: <FaBrain className="text-5xl" />,
      color: 'from-indigo-500 to-purple-600',
      path: '/coach',
    },
    {
      title: 'Quiz',
      description: 'Bilgini test et ve kendin geliştir',
      icon: <FaClipboardList className="text-5xl" />,
      color: 'from-blue-500 to-cyan-600',
      path: '/quiz',
    },
    {
      title: 'Özetleyici',
      description: 'Notlarını AI ile hızlıca özetle',
      icon: <FaBookReader className="text-5xl" />,
      color: 'from-green-500 to-emerald-600',
      path: '/summarizer',
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
    },
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-indigo-400 text-xl">Yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-12">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6">
            Hoş Geldin <span className="bg-gradient-to-r from-indigo-500 to-purple-600 bg-clip-text text-transparent">Study Mate</span>
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto">
            Yapay zeka destekli çalışma asistanınla başarıya giden yolu keşfet
          </p>
        </motion.div>

        {/* Features Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {features.map((feature, index) => (
            <motion.div
              key={index}
              variants={itemVariants}
              whileHover={{ scale: 1.05, y: -8 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                if (!user && feature.path !== '/login') {
                  router.push('/login');
                } else {
                  router.push(feature.path);
                }
              }}
              className="cursor-pointer"
            >
              <div className="bg-secondary-dark rounded-2xl p-8 border border-white/10 hover:border-white/20 transition-all duration-300 shadow-xl hover:shadow-2xl h-full flex flex-col">
                <div className={`bg-gradient-to-br ${feature.color} w-20 h-20 rounded-2xl flex items-center justify-center mb-6 shadow-lg`}>
                  {feature.icon}
                </div>
                <h2 className="text-2xl font-bold text-white mb-3">{feature.title}</h2>
                <p className="text-gray-400 text-lg leading-relaxed">{feature.description}</p>
                <div className="mt-6 flex items-center text-indigo-400 font-semibold">
                  Başla
                  <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* CTA Section */}
        {!user && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-16 text-center"
          >
            <div className="bg-gradient-to-r from-indigo-500/10 to-purple-600/10 border border-indigo-500/20 rounded-2xl p-8">
              <h3 className="text-2xl font-bold text-white mb-4">Henüz kayıt olmadın mı?</h3>
              <p className="text-gray-400 mb-6">Tüm özelliklere erişmek için giriş yap</p>
              <button
                onClick={() => router.push('/login')}
                className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold px-8 py-3 rounded-full hover:shadow-lg hover:scale-105 transition-all duration-300"
              >
                Giriş Yap
              </button>
            </div>
          </motion.div>
        )}

        {/* User Welcome */}
        {user && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-16 text-center"
          >
            <div className="bg-gradient-to-r from-green-500/10 to-emerald-600/10 border border-green-500/20 rounded-2xl p-8">
              <h3 className="text-2xl font-bold text-white mb-2">Tekrar hoş geldin! 👋</h3>
              <p className="text-gray-400">Hangi özelliği kullanmak istersin?</p>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default HomePage;

