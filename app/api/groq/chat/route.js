import { NextResponse } from 'next/server';
import Groq from 'groq-sdk';

export async function POST(request) {
    try {
        const { message, conversationHistory, conversationData } = await request.json();
        
        // Kaç soru sorulduğunu kontrol et
        const questionCount = conversationData.questionCount || 0;
        
        // Toplanan veriler
        const collectedData = conversationData.data || {};

        // Soru şablonları ve veri toplama mantığı
        const questions = [
            {
                key: 'hedef',
                question: 'Harika! İlk sorum: Hangi sınava hazırlanıyorsun? (örn: YKS, AYT, TYT, LGS, vb.)',
                extract: (msg) => msg,
            },
            {
                key: 'zorlandigiDersler',
                question: 'Anladım! Peki hangi derslerde zorlanıyorsun veya daha çok çalışman gerektiğini düşünüyorsun? (Virgülle ayırarak yazabilirsin)',
                extract: (msg) => msg,
            },
            {
                key: 'hours',
                question: 'Güzel! Şimdi günlük ortalama kaç saat çalışabilirsin? (Sadece rakam olarak yaz, örn: 3)',
                extract: (msg) => {
                    const num = parseFloat(msg.replace(/[^0-9.]/g, ''));
                    return isNaN(num) ? 3 : num;
                },
            },
            {
                key: 'eksikKonular',
                question: 'Tamam! Geçen haftadan veya geçmiş dönemlerden kalan, tamamlamadığın konular var mı? (Varsa yaz, yoksa "yok" diyebilirsin)',
                extract: (msg) => msg.toLowerCase() === 'yok' || msg.toLowerCase() === 'hayır' ? '' : msg,
            },
            {
                key: 'stil',
                question: 'Son sorum: Hangi çalışma tarzını tercih edersin?\n\n1️⃣ Pomodoro (25-30 dakikalık kısa bloklar + molalar)\n2️⃣ Uzun Oturumlar (60-90 dakikalık derin odaklanma)\n\nSadece "1" veya "2" yazabilirsin.',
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

        // İlk mesaj (kullanıcı "Evet", "Tamam" vs. derse)
        if (questionCount === 0) {
            return NextResponse.json({
                response: questions[0].question,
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

            // Bir sonraki soruyu sor
            return NextResponse.json({
                response: questions[questionCount].question,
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

