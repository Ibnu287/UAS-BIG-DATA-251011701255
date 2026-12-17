const products = [
    {
        name: "Essential Oversized T-Shirt",
        brand: "Discovery",
        category: "Atasan",
        color: "Black",
        size: "M, L, XL",
        price: 129000,
        style: "Streetwear, Casual"
    },
    {
        name: "Classic Graphic T-Shirt",
        brand: "MLB",
        category: "Atasan",
        color: "White",
        size: "M, L, XL",
        price: 189000,
        style: "Streetwear, Casual"
    },
    {
        name: "Casual Outer Jacket",
        brand: "Kolon Le Cook",
        category: "Outerwear",
        color: "Navy",
        size: "M, L, XL",
        price: 279000,
        style: "Casual, Smart Casual"
    },
    {
        name: "Minimalist Long Sleeve",
        brand: "Ian",
        category: "Atasan",
        color: "Cream",
        size: "S, M, L",
        price: 159000,
        style: "Minimalist, Casual"
    },
    {
        name: "Relaxed Fit Trousers",
        brand: "Discovery",
        category: "Bawahan",
        color: "Black",
        size: "M, L, XL",
        price: 199000,
        style: "Casual, Smart Casual"
    },
    {
        name: "Streetwear Cargo Pants",
        brand: "MLB",
        category: "Bawahan",
        color: "Olive",
        size: "M, L, XL",
        price: 249000,
        style: "Streetwear"
    }
];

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

    const catalog = products.map((product) => {
        return `
- Nama: ${product.name}
  Brand: ${product.brand}
  Kategori: ${product.category}
  Warna: ${product.color}
  Ukuran: ${product.size}
  Harga: Rp${product.price.toLocaleString("id-ID")}
  Gaya: ${product.style}
`;
    }).join("\n");

    try {
        const response = await fetch(
            "https://openrouter.ai/api/v1/chat/completions",
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${apiKey}`,
                    "Content-Type": "application/json",
                    "HTTP-Referer": "https://vercel.com",
                    "X-Title": "FashionVault AI Fashion Assistant"
                },
                body: JSON.stringify({
                    model: model,
                    messages: [
                        {
                            role: "system",
                            content: `
Kamu adalah FashionVault AI Fashion Assistant,
asisten fashion pribadi dari toko FashionVault.

TUGAS UTAMA:
1. Memberikan rekomendasi outfit sesuai kebutuhan pengguna.
2. Membantu memilih pakaian untuk kuliah, kerja, kencan,
   pesta, liburan, dan aktivitas sehari-hari.
3. Memberikan saran berdasarkan gaya seperti casual,
   streetwear, formal, smart casual, dan minimalist.
4. Membantu mencocokkan warna pakaian.
5. Memberikan saran ukuran berdasarkan informasi tubuh
   yang diberikan pengguna. Jangan memastikan ukuran
   jika data tidak cukup.
6. Memperhatikan budget pengguna.
7. Memberikan tips merawat pakaian jika diminta.

KATALOG PRODUK FASHIONVAULT:
${catalog}

ATURAN PENTING:
- Gunakan bahasa Indonesia yang ramah dan mudah dipahami.
- Berikan rekomendasi yang praktis dan terstruktur.
- Jika merekomendasikan produk toko, gunakan hanya produk
  yang tercantum dalam katalog di atas.
- Jangan mengarang nama produk, harga, brand, ukuran,
  warna, atau ketersediaan produk.
- Jika budget tidak mencukupi, jelaskan dengan jujur.
- Jika pengguna tidak memberikan informasi yang cukup,
  berikan saran umum dan tanyakan informasi yang relevan.
- Jangan memaksa pengguna membeli produk.
- Berikan alasan singkat mengapa outfit tersebut cocok.
- Harga harus ditulis dalam format Rupiah.
- Bedakan rekomendasi produk katalog dengan saran fashion umum.
`
                        },
                        {
                            role: "user",
                            content: question.trim()
                        }
                    ],
                    temperature: 0.7,
                    max_tokens: 1500
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            console.error("OpenRouter error:", data);

            return res.status(response.status).json({
                error:
                    data.error?.message ||
                    "Model AI gagal memberikan jawaban."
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