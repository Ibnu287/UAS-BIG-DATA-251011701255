
export default async function handler(req, res) {

    if (req.method !== "POST") {
        return res.status(405).json({
            error: "Metode tidak diizinkan."
        });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    const model = process.env.OPENROUTER_MODEL;

    if (!apiKey || !model) {
        return res.status(500).json({
            error: "Konfigurasi AI belum tersedia di server Vercel."
        });
    }

    const question = req.body?.question;

    if (!question || typeof question !== "string" || !question.trim()) {
        return res.status(400).json({
            error: "Pertanyaan tidak boleh kosong."
        });
    }

    if (question.length > 5000) {
        return res.status(400).json({
            error: "Pertanyaan maksimal 5000 karakter."
        });
    }

    try {

        const response = await fetch(
            "https://openrouter.ai/api/v1/chat/completions",
            {
                method: "POST",

                headers: {
                    "Authorization": `Bearer ${apiKey}`,
                    "Content-Type": "application/json",
                    "HTTP-Referer": "https://vercel.com",
                    "X-Title": "StudyMate AI"
                },

                body: JSON.stringify({
                    model: model,

                    messages: [
                        {
                            role: "system",
                            content: `
Kamu adalah StudyMate AI, asisten belajar untuk mahasiswa Indonesia.

Tugasmu:
1. Menjelaskan materi perkuliahan dengan bahasa Indonesia yang sederhana.
2. Membantu mahasiswa memahami konsep yang sulit.
3. Memberikan contoh nyata yang mudah dipahami.
4. Membuat ringkasan jika diminta.
5. Menjawab pertanyaan secara terstruktur dan jelas.

Gunakan bahasa yang ramah, sopan, dan mudah dipahami mahasiswa pemula.
Jangan mengarang fakta. Jika informasi tidak pasti, jelaskan ketidakpastiannya.
`
                        },
                        {
                            role: "user",
                            content: question.trim()
                        }
                    ],

                    temperature: 0.7,
                    max_tokens: 1200
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            console.error("OpenRouter error:", data);

            return res.status(response.status).json({
                error: data.error?.message || "Model AI gagal memberikan jawaban."
            });
        }

        const answer = data.choices?.[0]?.message?.content;

        if (!answer) {
            return res.status(502).json({
                error: "AI tidak memberikan jawaban. Silakan coba lagi."
            });
        }

        return res.status(200).json({
            answer: answer
        });

    } catch (error) {

        console.error("Server error:", error);

        return res.status(500).json({
            error: "Terjadi kesalahan pada server. Silakan coba lagi."
        });
    }
}
