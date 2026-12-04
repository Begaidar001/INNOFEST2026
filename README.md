# Анашым AI — Ақылды қаланың цифрлық сервисі (INNOFEST 2026)

Есту қабілеті нашар немесе нашар еститін аналарға нәресте күтімінде көмектесуге арналған ақылды веб-шешім.

## Негізгі мүмкіндіктер
- **Баланың жылауын анықтау (Audio AI + Ересек дауысынан қорғау):** 4096-нүктелі FFT, субгармоникалық F0 сүзгісі (`>= 325 Hz`) және тональділік тексеруі арқылы ересек адамның сөйлеген дауысын сүзіп, тек сәбидің жылауына «Кіріс қоңырау» стиліндегі жарқыл + діріл дабылын қосады.
- **«Анашым» AI Көмекші:** Groq LLM (`openai/gpt-oss-120b` / `qwen3.8-27b`) негізіндегі қазақ, орыс және ағылшын тілдеріндегі педиатр-кеңесші әрі әмбебап AI көмекші.
- **Ақылды қала (Smart City SOS):** Геолокацияны анықтап, қалалық диспетчерге/жедел жәрдемге сөйлеусіз дабыл жіберу.
- **Ананың жеке кабинеті:** Жылау жиілігінің графигі және оқиғалар журналы.

## Орнату және іске қосу (Vercel / Жергілікті)
1. `.env.local` файлына немесе Vercel **Environment Variables** бөліміне `AI_API_KEY` (Groq / Gemini / OpenAI кілті) қосыңыз.
2. Іске қосу:
```bash
npm install
npm run dev
```

---

## Деректер қоры (Donate-a-Cry Corpus)

This repository also preserves the **Donate-a-Cry** infant cry audio corpus (`donateacry-android-upload-bucket/`, `donateacry_corpus_cleaned_and_updated_data/`) used as the classification reference (`hu`, `bu`, `bp`, `dc`, `ti`, `lo`, `ch`, `sc`, `dk`) for cry reason labeling.

### Tags
- **Gender:** `m` - male, `f` - female
- **Age:** `04` (0–4w), `48` (4–8w), `26` (2–6m), `72` (7m–2y), `22` (>2y)
- **Reason:** `hu` (hungry), `bu` (needs burping), `bp` (belly pain), `dc` (discomfort), `ti` (tired), `lo` (lonely), `ch` (cold/hot), `sc` (scared), `dk` (don't know)

### License (Donate-a-Cry Corpus)
*Available under the Open Database License (ODbL) and Database Contents License (DbCL).*
