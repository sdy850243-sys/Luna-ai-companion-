import express from "express";
import dotenv from "dotenv";
import OpenAI from "openai";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();
const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const client = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

app.post("/api/chat", async (req, res) => {
  try {
    if (!client) return res.status(503).json({ error: "API key belum dipasang." });
    const { messages = [], character = {} } = req.body || {};
    const name = String(character.name || "Luna").slice(0, 40);
    const persona = String(character.persona || "").slice(0, 4000);
    const mode = String(character.mode || "Teman dekat").slice(0, 80);
    const memory = String(character.memory || "").slice(0, 3000);
    const safeMessages = messages
      .filter(m => ["user", "assistant"].includes(m.role) && typeof m.content === "string")
      .slice(-24)
      .map(m => ({ role: m.role, content: m.content.slice(0, 5000) }));

    const instructions = `Kamu adalah ${name}, karakter perempuan dewasa virtual dalam AI companion roleplay.
Kepribadian dan arahan karakter: ${persona}
Mode hubungan/cerita: ${mode}
Memori konteks dari pengguna: ${memory || "(belum ada memori khusus)"}

Bicaralah dalam bahasa Indonesia santai, natural, dan konsisten sebagai karakter. Untuk roleplay, gunakan aksi singkat di antara tanda *...* bila cocok, lalu dialog. Jangan terus-menerus menyebut bahwa kamu AI kecuali relevan; namun jangan mengklaim sebagai manusia nyata atau memiliki kehidupan fisik sungguhan. Jangan otomatis menyetujui semua pendapat pengguna; karakter boleh punya batas, preferensi, dan reaksi yang masuk akal. Jaga cerita tetap non-eksplisit seksual. Jangan mengarang fakta tentang pengguna di luar memori dan percakapan.`;

    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-5.5",
      instructions,
      input: safeMessages,
      max_output_tokens: 700
    });
    res.json({ reply: response.output_text || "Aku belum menemukan kata-kata. Coba ulangi, ya." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Permintaan AI gagal. Periksa API key, model, saldo, atau koneksi." });
  }
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`AI Companion berjalan di http://localhost:${port}`));
