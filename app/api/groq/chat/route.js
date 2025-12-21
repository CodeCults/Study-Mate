import { NextResponse } from 'next/server';
import Groq from 'groq-sdk';

export async function POST(request) {
    try {
        const { message, conversationHistory, conversationData } = await request.json();
        
        const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
        
        // Kaç soru sorulduğunu kontrol et
        const questionCount = conversationData.questionCount || 0;
        
        // Toplanan veriler
        const collectedData = conversationData.data || {};

        // Soru şablonları ve veri toplama mantığı
        const questions = [
            {
                key: 'hedef',
                question: 'Hangi sınava hazırlanıyorsun? (örn: YKS, AYT, TYT, LGS, vb.)',
                extract: (msg) => {
                    // Sınav isimlerini çıkar
                    const lowerMsg = msg.toLowerCase();
                    if (lowerMsg.includes('yks')) return 'YKS';
                    if (lowerMsg.includes('ayt')) return 'AYT';
                    if (lowerMsg.includes('tyt')) return 'TYT';
                    if (lowerMsg.includes('lgs')) return 'LGS';
                    if (lowerMsg.includes('kpss')) return 'KPSS';
                    return msg; // Direkt cevap olarak kullan
                },
            },
            {
                key: 'hedefPuan',
                question: 'Hedef puanın veya sıralaman nedir? (Örn: "450 puan", "İlk 10000", "YKS\'de 500+", vb.)',
                extract: (msg) => msg.trim(),
            },
            {
                key: 'zorlandigiDersler',
                question: 'Hangi derslerde zorlanıyorsun veya daha çok çalışman gerektiğini düşünüyorsun? (Virgülle ayırarak yazabilirsin)',
                extract: (msg) => msg,
            },
            {
                key: 'hours',
                question: 'Günlük ortalama kaç saat çalışabilirsin? (Sadece rakam olarak yaz, örn: 3)',
                extract: (msg) => {
                    const num = parseFloat(msg.replace(/[^0-9.]/g, ''));
                    return isNaN(num) ? 3 : num;
                },
            },
            {
                key: 'eksikKonular',
                question: 'Geçen haftadan veya geçmiş dönemlerden kalan, tamamlamadığın konular var mı? (Varsa yaz, yoksa "yok" diyebilirsin)',
                extract: (msg) => {
                    const lowerMsg = msg.toLowerCase();
                    if (lowerMsg === 'yok' || lowerMsg === 'hayır' || lowerMsg === 'yoktur') return '';
                    return msg;
                },
            },
            {
                key: 'stil',
                question: 'Hangi çalışma tarzını tercih edersin? Aşağıdaki butonlardan birini seç.',
                extract: (msg) => {
                    const normalized = msg.toLowerCase().trim();
                    if (normalized.includes('1') || normalized.includes('pomodoro') || normalized.includes('kısa')) {
                        return 'Pomodoro (Kısa Molalı)';
                    } else if (normalized.includes('2') || normalized.includes('uzun')) {
                        return 'Uzun Oturumlar';
                    }
                    return 'Pomodoro (Kısa Molalı)'; // Varsayılan
                },
            },
        ];

        // İlk mesaj - kullanıcı ne yazarsa yazsın, mantıklı cevap ver
        if (questionCount === 0) {
            const systemPrompt = `Sen samimi ve arkadaş canlısı bir eğitim koçusun. Kullanıcı sana bir mesaj gönderdi. 

ÖNEMLİ KURALLAR:
1. Kullanıcının mesajına önce samimi ve doğal bir şekilde cevap ver (1-2 cümle)
2. Mesajı ne olursa olsun (merhaba, evet, tamam, vs.) mantıklı bir karşılık ver
3. Cevabından sonra ilk sorunu sor: "${questions[0].question}"
4. Doğal ve samimi bir dil kullan, robot gibi konuşma

Örnek:
- Kullanıcı: "Merhaba" → "Merhaba! Hoş geldin! Hangi sınava hazırlanıyorsun?"
- Kullanıcı: "Evet" → "Harika! O zaman başlayalım. Hangi sınava hazırlanıyorsun?"
- Kullanıcı: "Tamam" → "Mükemmel! İlk olarak, hangi sınava hazırlanıyorsun?"`;

            console.log('Sending to Groq API:', { message, systemPrompt: systemPrompt.substring(0, 50) + '...' });

            const chatCompletion = await groq.chat.completions.create({
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: message }
                ],
                model: 'llama-3.1-8b-instant',
                temperature: 0.8,
            });

            console.log('Groq API response:', chatCompletion.choices[0]);

            let aiResponse = chatCompletion.choices[0]?.message?.content?.trim();
            
            if (!aiResponse || aiResponse.length === 0) {
                console.log('Empty response from Groq, using fallback');
                aiResponse = `Harika! ${questions[0].question}`;
            }

            console.log('Final AI response:', aiResponse);

            return NextResponse.json({
                response: aiResponse,
                conversationData: {
                    questionCount: 1,
                    data: collectedData,
                },
                planReady: false,
            });
        }

        // Cevabı topla ve bir sonraki soruyu sor
        if (questionCount > 0 && questionCount <= questions.length) {
            const currentQuestion = questions[questionCount - 1];
            collectedData[currentQuestion.key] = currentQuestion.extract(message);

            // Son soru cevaplandıysa planı oluştur
            if (questionCount === questions.length) {
                return NextResponse.json({
                    response: '🎯 Mükemmel! Tüm bilgileri topladım. Şimdi senin için en uygun haftalık çalışma planını hazırlıyorum...',
                    conversationData: {
                        questionCount: questionCount + 1,
                        data: collectedData,
                    },
                    planReady: true,
                    finalData: collectedData,
                });
            }

            // Kullanıcının cevabına doğal bir tepki ver, sonra bir sonraki soruyu sor
            const nextQuestion = questions[questionCount];
            const systemPrompt = `Sen samimi ve arkadaş canlısı bir eğitim koçusun. Kullanıcı sana bir cevap verdi.

ÖNEMLİ KURALLAR:
1. Kullanıcının cevabına önce kısa ve samimi bir tepki ver (1 cümle, örn: "Harika!", "Anladım!", "Güzel!", "Tamam!", "Süper!")
2. Tepkiden sonra SADECE bir sonraki sorunu sor: "${nextQuestion.question}"
3. Doğal ve samimi bir dil kullan
4. Başka hiçbir soru ekleme, sadece yukarıda belirtilen soruyu sor

DİKKAT: Sadece şu soruyu sor, başka soru ekleme: "${nextQuestion.question}"`;

            console.log('Sending follow-up to Groq API:', { message, questionCount });

            const chatCompletion = await groq.chat.completions.create({
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: message }
                ],
                model: 'llama-3.1-8b-instant',
                temperature: 0.8,
            });

            console.log('Groq API follow-up response:', chatCompletion.choices[0]);

            let aiResponse = chatCompletion.choices[0]?.message?.content?.trim();
            
            if (!aiResponse || aiResponse.length === 0) {
                console.log('Empty follow-up response from Groq, using fallback');
                aiResponse = `Harika! ${nextQuestion.question}`;
            }

            console.log('Final follow-up AI response:', aiResponse);

            return NextResponse.json({
                response: aiResponse,
                conversationData: {
                    questionCount: questionCount + 1,
                    data: collectedData,
                },
                planReady: false,
            });
        }

        // Hata durumu
        return NextResponse.json({
            response: 'Üzgünüm, bir şeyler yanlış gitti. Lütfen sayfayı yenileyin.',
            conversationData,
            planReady: false,
        });

    } catch (error) {
        console.error('Chat API error:', error);
        return NextResponse.json(
            { error: 'Bir hata oluştu. Lütfen tekrar deneyin.' },
            { status: 500 }
        );
    }
}

