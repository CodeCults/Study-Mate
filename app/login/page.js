'use client';

import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import supabase from '../../lib/supabase-client';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Header from '../../components/Header';


const LoginPage = () => {
    const router = useRouter();

    useEffect(() => {
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (session) {
                router.push('/'); // Redirect to home page if user is logged in
            }
        });

        return () => subscription.unsubscribe();
    }, [router]);

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Header />
            <main className="max-w-lg mx-auto px-4 py-12">
                <div className="bg-secondary-dark p-8 rounded-2xl shadow-xl border border-white/10">
                    <Auth
                        supabaseClient={supabase}
                        appearance={{ theme: ThemeSupa }}
                        theme="dark"
                        providers={['google', 'github']}
                        redirectTo={typeof window !== 'undefined' ? `${window.location.origin}/api/auth/callback` : '/api/auth/callback'}
                    />
                </div>
            </main>
        </motion.div>
    );
};

export default LoginPage; 