'use client'
import Link from 'next/link';
import { useEffect, useState } from 'react';
import supabase from '../lib/supabase-client';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

const Header = () => {
  const [user, setUser] = useState(null);
  const router = useRouter();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });
    return () => subscription?.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  return (
    <header className="py-6 px-4 sm:px-6 lg:px-8">
      <nav className="container mx-auto flex justify-between items-center max-w-6xl">
        <div className="text-2xl font-bold">
          <Link href="/" className="hover:text-indigo-300 transition-colors duration-300">
            StudyMate
          </Link>
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-300">
          {/* Navigation links have been removed as requested */}

          {user ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <button onClick={handleLogout} className="bg-red-500 text-white font-medium rounded-full px-4 py-2 transition-all duration-300 ease-in-out hover:bg-red-600">
                Çıkış Yap
              </button>
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Link href="/login" className="bg-indigo-500 text-white font-medium rounded-full px-4 py-2 transition-all duration-300 ease-in-out hover:bg-indigo-600">
                Giriş Yap
              </Link>
            </motion.div>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Header; 