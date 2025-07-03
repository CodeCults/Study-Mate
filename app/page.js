'use client';

import Header from '../components/Header';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { MdSummarize } from 'react-icons/md';
import { FaQuestionCircle, FaRegCalendarAlt } from 'react-icons/fa';

export default function Home() {
  const cardVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { opacity: 1, scale: 1, transition: { duration: 0.3 } },
  };

  return (
    <motion.div initial="hidden" animate="visible" variants={cardVariants}>
      <Header />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-4">
            StudyMate'e Hoş Geldiniz
          </h1>
          <p className="text-lg text-gray-300 mb-8">
            Yapay zeka destekli modern çalışma arkadaşınız.
          </p>
        </div>

        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8"
          initial="hidden"
          animate="visible"
          variants={{
            visible: { transition: { staggerChildren: 0.1 } },
          }}
        >
          {/* Card 1: Summarizer */}
          <Link href="/summarizer">
            <motion.div
              className="bg-secondary-dark rounded-2xl shadow-xl border border-white/10 p-6 flex flex-col gap-4 items-center transition-all duration-300 ease-in-out hover:scale-105 hover:ring-2 hover:ring-indigo-500/30 hover:shadow-indigo-700/30 h-full"
              variants={cardVariants}
            >
              <MdSummarize className="text-4xl text-indigo-400 mb-2" />
              <h2 className="text-xl font-semibold text-white">AI Özetleyici</h2>
              <p className="text-sm text-gray-300 text-center">
                Uzun metinlerin kısa özetlerini saniyeler içinde alın.
              </p>
            </motion.div>
          </Link>

          {/* Card 2: Quiz */}
          <Link href="/quiz">
            <motion.div
              className="bg-secondary-dark rounded-2xl shadow-xl border border-white/10 p-6 flex flex-col gap-4 items-center transition-all duration-300 ease-in-out hover:scale-105 hover:ring-2 hover:ring-indigo-500/30 hover:shadow-indigo-700/30 h-full"
              variants={cardVariants}
            >
              <FaQuestionCircle className="text-4xl text-indigo-400 mb-2" />
              <h2 className="text-xl font-semibold text-white">Soru-Cevap Oluşturucu</h2>
              <p className="text-sm text-gray-300 text-center">
                Bu bilgi kartlarıyla bilginizi test edin.
              </p>
            </motion.div>
          </Link>
          
          {/* Card 3: Planner */}
          <Link href="/coach">
            <motion.div
              className="bg-secondary-dark rounded-2xl shadow-xl border border-white/10 p-6 flex flex-col gap-4 items-center transition-all duration-300 ease-in-out hover:scale-105 hover:ring-2 hover:ring-indigo-500/30 hover:shadow-indigo-700/30 h-full"
              variants={cardVariants}
            >
              <FaRegCalendarAlt className="text-4xl text-indigo-400 mb-2" />
              <h2 className="text-xl font-semibold text-white">Ders Planlayıcı</h2>
              <p className="text-sm text-gray-300 text-center">
                Bırakın AI koçumuz sizin için mükemmel bir çalışma planı oluştursun.
              </p>
            </motion.div>
          </Link>
        </motion.div>
      </main>
    </motion.div>
  );
} 