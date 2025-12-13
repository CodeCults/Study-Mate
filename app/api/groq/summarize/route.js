import { NextResponse } from 'next/server';
import Groq from 'groq-sdk';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export async function POST(request) {
    try {
        const groq = new Groq({
            apiKey: process.env.GROQ_API_KEY,
        });

        const { textToSummarize } = await request.json();

        if (!textToSummarize) {
            return NextResponse.json({ error: 'Text to summarize is required.' }, { status: 400 });
        }
        
        const supabase = createRouteHandlerClient({ cookies });
        const { data: { session } } = await supabase.auth.getSession();

        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Prompt for both summary and questions
        const prompt = `Aşağıdaki metni önce kısa ve öz bir şekilde özetle. Ardından, bu metne dayalı 3-5 adet bilgi kartı (soru-cevap çifti) oluştur. Yanıtı sadece geçerli bir JSON olarak ver. Format:
{
  "summary": "...",
  "questions": [
    { "question": "...", "answer": "..." },
    ...
  ]
}

Metin:
${textToSummarize}`;

        const chatCompletion = await groq.chat.completions.create({
            messages: [
                {
                    role: 'system',
                    content: 'Sen bir eğitim asistanısın. Kullanıcıdan gelen metni özetle ve ardından metne dayalı bilgi kartı (soru-cevap) üret. Yanıtı sadece geçerli bir JSON olarak ver.',
                },
                {
                    role: 'user',
                    content: prompt,
                },
            ],
            model: 'llama-3.1-8b-instant',
            response_format: { type: 'json_object' },
        });

        const aiResponse = chatCompletion.choices[0]?.message?.content;
        let summary = '';
        let questions = [];
        try {
            const startIndex = aiResponse.indexOf('{');
            const endIndex = aiResponse.lastIndexOf('}');
            if (startIndex === -1 || endIndex === -1) throw new Error('No JSON object found in AI response.');
            const parsed = JSON.parse(aiResponse.substring(startIndex, endIndex + 1));
            summary = parsed.summary;
            questions = parsed.questions;
        } catch (e) {
            console.error('AI response parse error:', aiResponse);
            throw new Error('AI yanıtı beklenen formatta değil. Lütfen tekrar deneyin.');
        }

        const { data: summaryData, error: summaryError } = await supabase
            .from('summaries')
            .insert([{ user_id: session.user.id, original_text: textToSummarize, summary_text: summary }])
            .select();

        if (summaryError) {
            console.error('Supabase insert error:', summaryError);
        }

        // Save questions to questions table, linked to the summary
        let savedQuestions = [];
        if (summaryData && summaryData[0] && questions && questions.length > 0) {
            const summary_id = summaryData[0].id;
            const questionRows = questions.map(q => ({
                user_id: session.user.id,
                summary_id,
                question: q.question,
                answer: q.answer
            }));
            const { data: qData, error: qError } = await supabase
                .from('questions')
                .insert(questionRows)
                .select();
            if (qError) {
                console.error('Supabase questions insert error:', qError);
            } else {
                savedQuestions = qData;
            }
        }

        return NextResponse.json({ summary, questions, savedData: summaryData });

    } catch (error) {
        console.error('GROQ or server error:', error);
        if (error.code === 'invalid_api_key' || (error.message && error.message.includes('Incorrect API key'))) {
             return NextResponse.json({ error: 'Invalid GROQ API Key. Please check your .env.local file.' }, { status: 401 });
        }
        return NextResponse.json({ error: 'Failed to generate summary or questions. The AI model may be overloaded or an internal error occurred.' }, { status: 500 });
    }
} 