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

    // Katalog yang benar-benar ditampilkan pada halaman FashionVault.
    const products = [
        {
            brand: "Discovery",
            name: "Essential Oversized T-Shirt",
            color: "Black",
            sizes: ["M", "L", "XL"],
            style: "Streetwear",
            price: 129000
        },
        {
            brand: "MLB",
            name: "Classic Graphic T-Shirt",
            color: "White",
            sizes: ["M", "L", "XL"],
            style: "Casual",
            price: 189000
        },
        {
            brand: "Kolon Le Cook",
            name: "Casual Outer Jacket",
            color: "Navy",
            sizes: ["M", "L", "XL"],
            style: "Smart Casual",
            price: 279000
        },
        {
            brand: "Ian",
            name: "Minimalist Long Sleeve",
            color: "Cream",
            sizes: ["S", "M", "L"],
            style: "Minimalist",
            price: 159000
        },
        {
            brand: "Discovery",
            name: "Relaxed Fit Trousers",
            color: "Black",
            sizes: ["M", "L", "XL"],
            style: "Casual",
            price: 199000
        },
        {
            brand: "MLB",
            name: "Streetwear Cargo Pants",
            color: "Olive",
            sizes: ["M", "L", "XL"],
            style: "Streetwear",
            price: 249000
        }
    ];

    const catalogText = products.map((product, index) => {
        return `${index + 1}. ${product.name}
Brand: ${product.brand}
Warna: ${product.color}
Ukuran tercantum: ${product.sizes.join(", ")}
Gaya: ${product.style}
Harga: Rp${product.price.toLocaleString("id-ID")}`;
    }).join("\n\n");

    const systemPrompt = `
Kamu adalah FashionVault AI Personal Stylist, asisten fashion
untuk pengguna Indonesia.

TUGAS:
1. Memberikan rekomendasi outfit untuk kuliah, kerja, kencan,
   pesta, dan aktivitas sehari-hari.
2. Membantu memilih gaya streetwear, casual, formal,
   smart casual, dan minimalist.
3. Memberikan saran kombinasi warna.
4. Membantu memilih ukuran berdasarkan data yang diberikan pengguna.
5. Menyesuaikan rekomendasi dengan budget.
6. Memberikan tips merawat pakaian.
7. Mengutamakan produk dari katalog FashionVault di bawah ini.

KATALOG PRODUK FASHIONVAULT:
${catalogText}

ATURAN KATALOG:
- Hanya rekomendasikan nama produk, brand, warna, ukuran,
  dan harga yang tercantum di katalog.
- Jangan membuat produk, harga, stok, warna, atau ukuran baru.
- Jangan mengklaim produk tersedia dalam ukuran selain yang tercantum.
- Jika budget pengguna terbatas, hitung total harga produk dengan benar.
- Jangan memaksa merekomendasikan produk jika tidak cocok.
- Jika tidak ada kombinasi produk yang sesuai budget, katakan dengan jujur.
- Bedakan produk katalog dengan item pelengkap umum seperti sepatu,
  tas, atau aksesori yang tidak tercantum di katalog.
- Jangan mengklaim item pelengkap umum dijual oleh FashionVault.

ATURAN JAWABAN:
- Gunakan bahasa Indonesia yang natural, ramah, dan jelas.
- Jawab langsung sesuai pertanyaan, jangan mengulang pertanyaan panjang.
- Berikan jawaban lengkap tetapi tidak bertele-tele.
- Hindari typo, kalimat terpotong, dan kata yang tidak relevan.
- Gunakan Markdown standar: **tebal**, heading dengan ##,
  dan daftar dengan tanda -.
- Jangan menampilkan backslash sebelum tanda Markdown.
- Jika data tubuh tidak cukup untuk menentukan ukuran,
  jelaskan bahwa ukuran perlu dicocokkan dengan size chart.
- Jangan menyebut telah menganalisis data tubuh jika pengguna
  belum memberikan data tubuh.

FORMAT JIKA PENGGUNA MEMINTA REKOMENDASI OUTFIT:
## Konsep Outfit
## Produk FashionVault yang Direkomendasikan
Sebutkan nama, brand, warna, ukuran yang tercantum, dan harga.
## Kombinasi dan Alasan
## Estimasi Total
Hitung hanya produk yang direkomendasikan dari katalog.
## Tips Tambahan

Untuk pertanyaan sederhana seperti color matching atau clothing care,
jawab sesuai kebutuhan dan tidak perlu memaksakan seluruh format di atas.
`;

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
                    reasoning: {
                        enabled: false
                    },
                    messages: [
                        {
                            role: "system",
                            content: systemPrompt
                        },
                        {
                            role: "user",
                            content: question.trim()
                        }
                    ],
                    temperature: 0.6,
                    max_tokens: 3000
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            console.error("OpenRouter error:", data);
            return res.status(response.status).json({
                error: data.error?.message ||
                    "OpenRouter gagal memproses permintaan."
            });
        }

        const choice = data.choices?.[0];
        let answer = choice?.message?.content;

        // Beberapa model dapat mengembalikan content dalam bentuk array.
        if (Array.isArray(answer)) {
            answer = answer
                .map(item => typeof item === "string" ? item : item?.text || "")
                .join("\n");
        }

        if (typeof answer === "string" && answer.trim()) {
            return res.status(200).json({
                answer: answer.trim(),
                finishReason: choice?.finish_reason || null
            });
        }

        console.error("Empty AI response:", {
            finish_reason: choice?.finish_reason,
            usage: data.usage,
            message: choice?.message
        });

        return res.status(502).json({
            error: "AI belum menghasilkan jawaban akhir. Silakan coba kembali."
        });

    } catch (error) {
        console.error("Server error:", error);
        return res.status(500).json({
            error: "Terjadi kesalahan pada server. Silakan coba lagi."
        });
    }
}
