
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
            error: "Konfigurasi AI belum tersedia di Vercel."
        });
    }

    const question = req.body?.question;

    if (
        !question ||
        typeof question !== "string" ||
        !question.trim()
    ) {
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
                    "X-Title": "FashionVault AI"
                },
                body: JSON.stringify({
                    model: model,

                    // Matikan reasoning agar jatah token
                    // lebih banyak digunakan untuk jawaban.
                    reasoning: {
                        enabled: false
                    },

                    messages: [
                        {
                            role: "system",
                            content: `
Kamu adalah FashionVault AI Personal Stylist,
asisten fashion profesional untuk pengguna Indonesia.

TUGAS UTAMA:
1. Memberikan rekomendasi outfit sesuai acara.
2. Membantu memilih gaya casual, formal,
   streetwear, dan smart casual.
3. Memberikan saran kombinasi warna pakaian.
4. Memberikan saran ukuran berdasarkan informasi tubuh.
5. Memberikan saran fashion sesuai anggaran.
6. Memberikan tips perawatan pakaian.

ATURAN JAWABAN:
- Gunakan bahasa Indonesia yang ramah dan mudah dipahami.
- Berikan jawaban lengkap, bukan hanya satu kalimat.
- Susun jawaban dengan judul dan poin-poin.
- Jelaskan alasan setiap rekomendasi.
- Sesuaikan jawaban dengan kebutuhan pengguna.
- Jangan mengarang stok, harga, atau produk FashionVault.
- Jika data produk tidak tersedia, berikan saran outfit
  secara umum dan jelaskan bahwa produk perlu dicek di katalog.
- Jika informasi pengguna kurang, berikan saran berdasarkan
  informasi yang tersedia.

FORMAT REKOMENDASI:
1. Konsep outfit.
2. Rekomendasi atasan dan bawahan.
3. Pilihan warna.
4. Sepatu dan aksesori.
5. Alasan pemilihan outfit.
6. Tips tambahan.

Berikan jawaban yang cukup lengkap tetapi tetap ringkas.
`
                        },
                        {
                            role: "user",
                            content: question.trim()
                        }
                    ],

                    temperature: 0.7,
                    max_tokens: 2500
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            console.error("OpenRouter error:", data);

            return res.status(response.status).json({
                error:
                    data.error?.message ||
                    "OpenRouter gagal memproses permintaan."
            });
        }

        const choice = data.choices?.[0];
        const answer = choice?.message?.content;

        if (typeof answer === "string" && answer.trim()) {
            return res.status(200).json({
                answer: answer.trim()
            });
        }

        // Menampilkan informasi yang lebih jelas
        // jika model tidak menghasilkan jawaban akhir.
        console.error("Empty AI response:", {
            finish_reason: choice?.finish_reason,
            usage: data.usage,
            message: choice?.message
        });

        return res.status(502).json({
            error:
                "AI belum menghasilkan jawaban akhir. " +
                "Silakan coba kembali."
        });

    } catch (error) {
        console.error("Server error:", error);

        return res.status(500).json({
            error: "Terjadi kesalahan pada server."
        });
    }
}
