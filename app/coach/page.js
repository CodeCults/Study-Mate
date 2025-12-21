'use client';

import { useState, useEffect, useRef } from 'react';
import Header from '../../components/Header';
import { motion, AnimatePresence } from 'framer-motion';
import supabase from '../../lib/supabase-client';
import { useRouter } from 'next/navigation';

const CoachPage = () => {
  const [user, setUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [plan, setPlan] = useState(null);
  const [conversationData, setConversationData] = useState({});
  const [showStyleButtons, setShowStyleButtons] = useState(false);
  const messagesEndRef = useRef(null);
  const initialMessageSent = useRef(false);
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        router.push('/login');
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, [router]);

  // İlk mesaj - sadece bir kez gönder
  useEffect(() => {
    if (user && messages.length === 0 && !initialMessageSent.current) {
      initialMessageSent.current = true;
      setTimeout(() => {
        addAIMessage("Merhaba! 👋 Ben senin kişisel Eğitim Koçunum. Sana özel, mükemmel bir haftalık çalışma planı hazırlamak için birkaç soru soracağım. Hazır mısın?");
      }, 500);
    }
  }, [user, messages.length]);

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const addAIMessage = (text) => {
    setMessages(prev => [...prev, { type: 'ai', text, timestamp: new Date() }]);
  };

  const addUserMessage = (text) => {
    setMessages(prev => [...prev, { type: 'user', text, timestamp: new Date() }]);
  };

  const handleSend = async (messageOverride = null) => {
    const userMessage = messageOverride || inputValue.trim();
    if (!userMessage || isTyping) return;

    addUserMessage(userMessage);
    setInputValue('');
    setIsTyping(true);
    setShowStyleButtons(false); // Butonları gizle

    try {
      // API'ye mesaj gönder
      const response = await fetch('/api/groq/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          conversationHistory: messages,
          conversationData: conversationData,
        }),
      });

      const data = await response.json();
      
      console.log('API response data:', data);

      if (data.planReady) {
        // Plan hazır, planı oluştur
        setIsGeneratingPlan(true);
        addAIMessage(data.response);
        setIsTyping(false); // Konuşma tamamlandı
        
        try {
          // Plan oluşturma API'sine gönder
          const planResponse = await fetch('/api/groq/plan', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ goals: data.finalData }),
          });

          if (!planResponse.ok) {
            const errorData = await planResponse.json();
            throw new Error(errorData.error || 'Plan oluşturulamadı');
          }

          const planData = await planResponse.json();
          
          if (!planData.plan) {
            throw new Error('Plan verisi eksik');
          }
          
          setPlan(planData.plan);
          setIsGeneratingPlan(false);

          // Supabase'e kaydet
          const { error: insertError } = await supabase.from('weekly_plans').insert([
            {
              user_id: user.id,
              goals: data.finalData,
              plan_data: planData.plan,
            },
          ]);
          
          if (insertError) {
            console.error('Supabase kayıt hatası:', insertError);
          }
        } catch (planError) {
          console.error('Plan oluşturma hatası:', planError);
          setIsGeneratingPlan(false);
          addAIMessage(`Plan oluşturulurken bir hata oluştu: ${planError.message}. Lütfen tekrar deneyin.`);
        }
      } else {
        // Devam eden sohbet
        setTimeout(() => {
          addAIMessage(data.response);
          setConversationData(data.conversationData);
          setIsTyping(false);
          
          // Eğer çalışma tarzı sorusu geldiyse, butonları göster (6. soru)
          if (data.conversationData && data.conversationData.questionCount === 6) {
            setShowStyleButtons(true);
          }
        }, 800);
      }
    } catch (error) {
      console.error('Chat error:', error);
      addAIMessage('Üzgünüm, bir hata oluştu. Lütfen tekrar deneyin.');
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-indigo-400">Yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 flex flex-col">
        {/* Chat Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-t-2xl p-4 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center text-2xl">
              🎓
            </div>
            <div>
              <h2 className="text-white font-bold text-lg">AI Eğitim Koçu</h2>
              <p className="text-white/80 text-sm">
                {isTyping ? 'yazıyor...' : 'Aktif'}
              </p>
            </div>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 bg-gray-900/50 backdrop-blur-sm border-x border-white/10 overflow-y-auto p-4 space-y-4 min-h-[500px] max-h-[600px]">
          <AnimatePresence>
            {messages.map((msg, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-3 ${
                    msg.type === 'user'
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white'
                      : 'bg-gray-800 text-gray-100 border border-white/10'
                  }`}
                >
                  <p className="text-sm leading-relaxed">{msg.text}</p>
                  <span className="text-xs opacity-60 mt-1 block">
                    {msg.timestamp.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {isTyping && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-start"
            >
              <div className="bg-gray-800 border border-white/10 rounded-2xl px-4 py-3">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></span>
                  <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></span>
                  <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                </div>
              </div>
            </motion.div>
          )}

          {isGeneratingPlan && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/30 rounded-2xl p-6 text-center"
            >
              <div className="text-4xl mb-3">✨</div>
              <p className="text-indigo-300 font-semibold">Planınız hazırlanıyor...</p>
              <p className="text-gray-400 text-sm mt-2">Bu birkaç saniye sürebilir</p>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Style Selection Buttons */}
        {showStyleButtons && !plan && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gray-800/80 backdrop-blur-sm border-x border-white/10 p-4 space-y-3"
          >
            <p className="text-gray-300 text-sm text-center mb-3">Çalışma tarzını seç:</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleSend('1')}
                disabled={isTyping}
                className="bg-gradient-to-br from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white rounded-xl px-6 py-4 font-semibold hover:shadow-lg hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                <div className="text-2xl mb-2">⏱️</div>
                <div className="font-bold">Pomodoro</div>
                <div className="text-xs opacity-80 mt-1">Kısa bloklar + molalar</div>
              </button>
              <button
                onClick={() => handleSend('2')}
                disabled={isTyping}
                className="bg-gradient-to-br from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-xl px-6 py-4 font-semibold hover:shadow-lg hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                <div className="text-2xl mb-2">🎯</div>
                <div className="font-bold">Uzun Oturumlar</div>
                <div className="text-xs opacity-80 mt-1">Derin odaklanma</div>
              </button>
            </div>
          </motion.div>
        )}

        {/* Input Area */}
        {!plan && !showStyleButtons && (
          <div className="bg-gray-800/80 backdrop-blur-sm border-x border-b border-white/10 rounded-b-2xl p-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Mesajınızı yazın..."
                className="flex-1 bg-gray-900 text-white rounded-full px-6 py-3 border border-white/10 focus:border-indigo-500 focus:outline-none transition-colors placeholder:text-gray-500"
                disabled={isTyping || isGeneratingPlan}
              />
              <button
                onClick={() => handleSend()}
                disabled={!inputValue.trim() || isTyping || isGeneratingPlan}
                className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-full px-6 py-3 font-semibold hover:shadow-lg hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                Gönder
              </button>
            </div>
          </div>
        )}

        {/* Plan Display - Glassmorphism */}
        {plan && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 space-y-4"
          >
            <div className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/30 rounded-2xl p-6 text-center mb-6">
              <div className="text-4xl mb-2">🎉</div>
              <h3 className="text-2xl font-bold text-white mb-2">Planınız Hazır!</h3>
              <p className="text-gray-300">İşte size özel hazırlanmış haftalık çalışma planınız</p>
            </div>

            {Object.entries(plan).map(([day, items]) => (
              <motion.div
                key={day}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-gray-800/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6 hover:border-indigo-500/30 transition-all"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
                    {day}
                  </h3>
                  {items.length > 0 && (
                    <span className="bg-indigo-500/20 text-indigo-300 px-3 py-1 rounded-full text-sm font-semibold">
                      {items.length} çalışma
                    </span>
                  )}
                </div>

                {items.length === 0 ? (
                  <p className="text-gray-500 italic text-center py-4">Dinlenme günü 😌</p>
                ) : (
                  <div className="space-y-3">
                    {items.map((item, idx) => (
                      <div
                        key={idx}
                        className="bg-gray-900/50 rounded-xl p-4 border border-white/5 hover:border-indigo-500/20 transition-all group"
                      >
                        <div className="flex items-start gap-4">
                          <div className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-lg px-3 py-2 text-sm font-bold min-w-[100px] text-center">
                            {item.saat}
                          </div>
                          <div className="flex-1">
                            <h4 className="text-white font-semibold text-lg group-hover:text-indigo-400 transition-colors">
                              {item.ders}
                            </h4>
                            <p className="text-gray-400 text-sm mt-1">{item.konu}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            ))}

            <div className="flex gap-4 mt-8">
              <button
                onClick={() => window.location.reload()}
                className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-full px-6 py-3 font-semibold hover:shadow-lg hover:scale-105 transition-all"
              >
                Yeni Plan Oluştur
              </button>
              <button
                onClick={() => router.push('/')}
                className="flex-1 bg-gray-800 text-white rounded-full px-6 py-3 font-semibold hover:bg-gray-700 transition-all border border-white/10"
              >
                Ana Sayfaya Dön
              </button>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default CoachPage;
