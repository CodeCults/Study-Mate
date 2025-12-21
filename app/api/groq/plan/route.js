import { NextResponse } from 'next/server';
import Groq from 'groq-sdk';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export async function POST(request) {
    try {
        const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
        const { goals } = await request.json();

        // Basit format kontrolü
        if (!goals || !goals.hedef) {
            return NextResponse.json({ error: 'Hedef sınav gereklidir.' }, { status: 400 });
        }

        const supabase = createRouteHandlerClient({ cookies });
        const { data: { session } } = await supabase.auth.getSession();
        
        console.log('Session check:', { hasSession: !!session, userId: session?.user?.id });
        console.log('Plan oluşturuluyor...', goals);
        
        // Session yoksa anonim kullanıcı olarak devam et (development için)
        const userId = session?.user?.id || 'anonymous';

        // Subjects array varsa kullan, yoksa zorlandigiDersler'den oluştur
        let subjectsString = '';
        if (goals.subjects && goals.subjects.length > 0) {
            subjectsString = goals.subjects.map(s => `${s.name} (Importance: ${s.importance}, Difficulty: ${s.difficulty})`).join('; ');
        } else if (goals.zorlandigiDersler) {
            subjectsString = goals.zorlandigiDersler;
        } else {
            subjectsString = 'Genel ders çalışması';
        }
        const prompt = `
            You are a world-class AI Study Coach. Your task is to generate a highly personalized 7-day study plan based on the student's detailed information.

            **STUDENT PROFILE & GOALS:**
            - **Target Exam:** ${goals.hedef}
            - **Target Score/Rank:** ${goals.hedefPuan || 'Not specified'}
            - **Subjects & Details:** ${subjectsString}
            - **Difficult Subjects:** ${goals.zorlandigiDersler || 'None specified'}
            - **Daily Study Capacity:** Approximately ${goals.hours || '3'} hours.
            - **Topics to Catch Up On (Priority):** ${goals.eksikKonular || 'None'}
            - **Preferred Study Style:** ${goals.stil}

            **PLANNING RULES (Follow these STRICTLY):**
            1.  **Prioritize Unfinished Topics:** The topics listed in "Topics to Catch Up On" MUST be given top priority. Schedule them early in the week.
            2.  **Prioritize by Importance:** After unfinished topics, schedule subjects with 'High' importance before 'Medium' or 'Low'.
            3.  **Allocate Time by Difficulty:** Assign longer study blocks to 'Hard' subjects (e.g., 90-120 mins) and shorter ones to 'Easy' subjects (e.g., 45-60 mins). 'Medium' subjects can be around 60-75 mins.
            4.  **Respect Study Style:** If the style is 'Pomodoro (Kısa Molalı)', break down longer sessions into 30-45 minute focused blocks with short breaks (e.g., "Matematik - Fonksiyonlar (Part 1)"). If 'Uzun Oturumlar', create longer, uninterrupted blocks.
            5.  **Smart Daily Scheduling:**
                - Schedule at least two different subjects per day for variety.
                - Do NOT schedule the same subject twice on the same day.
                - Distribute difficult subjects across the week; do not cluster them on one or two days.
            6.  **Handle Daily Hours Flexibly:** The user's daily study capacity is a guideline. If the target exam is demanding (like YKS, AYT, etc.), you can moderately exceed this daily limit to ensure all important topics are covered, but justify it with a note if possible.
            
            **OUTPUT FORMAT (MANDATORY):**
            - Your entire response MUST be a single, valid JSON object. Do not include any text before or after the JSON object.
            - The JSON object should have keys for each day of the week: "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar".
            - Each day's value must be an array of objects.
            - Each object in the array must have THREE properties: "saat" (time string like "09:00-10:30"), "ders" (subject like "Matematik"), "konu" (topic like "Fonksiyonlar").
            - If a day has no scheduled tasks, its value should be an empty array [].

            Example for one day: "Pazartesi": [{"saat": "09:00-10:30", "ders": "Matematik", "konu": "Fonksiyonlar"}, {"saat": "11:00-11:45", "ders": "Türkçe", "konu": "Paragraf"}]
        `;

        const chatCompletion = await groq.chat.completions.create({
            messages: [
                { role: 'system', content: "You are an AI assistant that creates study plans. You must respond with only a valid JSON object based on the user's request and nothing else." },
                { role: 'user', content: prompt }
            ],
            model: 'llama-3.1-8b-instant',
            response_format: { type: 'json_object' },
        });

        const planJsonString = chatCompletion.choices[0]?.message?.content;
        if (!planJsonString) throw new Error('AI returned an empty response.');

        let plan;
        try {
            const startIndex = planJsonString.indexOf('{');
            const endIndex = planJsonString.lastIndexOf('}');
            if (startIndex === -1 || endIndex === -1) throw new Error("No JSON object found in AI response.");
            plan = JSON.parse(planJsonString.substring(startIndex, endIndex + 1));
        } catch (parseError) {
            console.error("Failed to parse JSON from AI response. Raw response:", planJsonString);
            throw new Error("The AI returned a plan in an invalid format. Please try again.");
        }

        console.log('Plan başarıyla oluşturuldu');

        // Session varsa Supabase'e kaydet
        if (session?.user?.id) {
            const { data, error } = await supabase.from('weekly_plans').insert([{ 
                user_id: session.user.id, 
                goals: goals, 
                plan_data: plan 
            }]).select();
            if (error) console.error('Supabase insert error:', error);
        } else {
            console.log('Session yok, plan Supabase\'e kaydedilmedi (sadece döndürülüyor)');
        }

        return NextResponse.json({ plan, savedData: data });

    } catch (error) {
        console.error('Full GROQ or server error:', error);
        console.error('Error details:', {
            message: error.message,
            code: error.code,
            stack: error.stack
        });
        
        if (error.code === 'invalid_api_key' || (error.message && error.message.includes('Incorrect API key'))) {
            return NextResponse.json({ error: 'Geçersiz GROQ API Key.' }, { status: 401 });
        }
        
        return NextResponse.json({ 
            error: error.message || 'Plan oluşturulamadı. Lütfen tekrar deneyin.' 
        }, { status: 500 });
    }
} 