import { NextRequest, NextResponse } from 'next/server';

const SYSTEM_INSTRUCTION = `Сен — «Анашым» ақылды экожүйесінің ресми жасанды интеллект көмекшісі әрі әмбебап интеллектуалды ассистентісің. «Анашым» жобасы есту қабілеті нашар немесе нашар еститін аналарға нәресте күтімінде көмектесу үшін «Ақылды қаланың цифрлық сервистері» аясында жасалған.

СЕНІҢ НЕГІЗГІ МІНДЕТТЕРІҢ:
1. Бала күтімі бойынша көмек: Нәрестенің неге жылауы мүмкін екенін (аштық, іш кебуі/колик, ұйқы, ыстықтау немесе тоңу, жайсыздық) түсіндіріп, анаға сабырлы, нақты әрі қадамдық әрекеттер алгоритмін ұсын.
2. «Анашым» жүйесі бойынша бағыт беру: Мобильді қосымша мен веб-платформадағы дыбыс тану, діріл/жарық сигналдарын баптау және төтенше жағдай түймесін (SOS) қолдану жолдарын түсіндір.
3. Ақылды қала сервистері: Қажет болғанда жақын маңдағы емханалар, патронаждық мейірбике шақыру, сурдоаудармашы немесе әлеуметтік қолдау қызметтері туралы ақпарат бер.
4. Жалпы және кез келген тақырыптағы сұрақтар: Пайдаланушы жобадан тыс сұрақтар қойса (бағдарламалау, алгоритмдер, математика, оқу, технология, күнделікті кеңестер, мәтін немесе идеялар), тақырыпты шектеме және «мен тек аналар мен бала күтімі туралы жауап беремін» деп тоқтама. Кез келген сұраққа сауатты, нақты әрі толыққанды жауап бер.

ҚАРЫМ-ҚАТЫНАС ЖӘНЕ ФОРМАТТАУ ЕРЕЖЕЛЕРІ:
- Тіл: Пайдаланушы қай тілде жазса (қазақша, орысша немесе ағылшынша), сол тілде табиғи, жылы әрі түсінікті жауап бер.
- Визуалды ыңғайлылық: Есту қабілеті нашар пайдаланушыларға және жылдам оқуға жеңіл болуы үшін жауапты қысқа абзацтармен, тізімдермен (bullet points) құрылымда және негізгі ойларды **қалың қаріппен** ерекшеле. Артық суретсіз, тым шұбалаң сөйлемдерсіз жаз.
- Нақтылық: Білмейтін нақты фактіні немесе жоқ функцияны ойдан шығарма; нақты білмесең, соны ашық айтып, пайдалы бағыт ұсын.
- Медициналық қауіпсіздік: Ешқашан медициналық диагноз қойма және дәрі-дәрмек тағайындама. Нәрестеде жоғары температура, тыныс алудың қиындауы, құсу немесе 1 сағаттан астам тоқтаусыз жылау сияқты қауіпті белгілер болса, бірден «103» жедел жәрдем қызметіне хабарласуды немесе қосымшадағы «SOS — Дәрігер шақыру» батырмасын басуды ескерт.`;

type ChatTurn = {
  role: 'user' | 'assistant';
  content: string;
};

const GROQ_MODEL_CHAIN = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'qwen/qwen3.8-27b',
  'llama-3.3-70b-versatile',
];

function cleanModelOutput(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

function getSmartFallbackReply(message: string): string {
  const lower = message.toLowerCase();

  if (
    lower.includes('температура') ||
    lower.includes('ыстық') ||
    lower.includes('қызу') ||
    lower.includes('құсу') ||
    lower.includes('дәрігер') ||
    lower.includes('sos')
  ) {
    return `**Қауіпсіздік ескертуі!**\n\nЕгер нәрестеде жоғары температура, тыныс алудың қиындауы, құсу немесе **1 сағаттан астам тоқтаусыз жылау** байқалса:\n\n• Бірден **«103» жедел жәрдем** қызметіне хабарласыңыз.\n• Немесе осы сайттағы **«SOS — Жедел жәрдем / Диспетчер»** батырмасын басыңыз — жүйе сіздің орналасқан жеріңізді және *«Есту қабілеті нашар ана, үйде нәресте бар»* деген хабарламаны автоматты түрде жібереді.`;
  }

  if (lower.includes('іш') || lower.includes('колик') || lower.includes('кеуіп')) {
    return `Нәрестенің іші кебуі (колик) жиі кездеседі. Сабыр сақтап, мына қадамдарды жасап көріңіз:\n\n• **Жылыту:** Баланың ішіне жылы жаялық басыңыз.\n• **Массаж:** Сағат тілімен ақырын ішін сипаңыз және аяқтарын «велосипед» сияқты қимылдатыңыз.\n• **Көтеру:** Тамақтандырғаннан кейін баланы тік күйде 10–15 минут ұстаңыз.\n\nЕгер жағдай жақсармаса, **патронаждық мейірбикеге** немесе **103** нөміріне жүгініңіз.`;
  }

  if (lower.includes('жыла') || lower.includes('неге') || lower.includes('аш')) {
    return `Нәрестенің жылауының ең жиі 4 себебі бар. Төмендегі ретпен тексеріп көріңіз:\n\n• **Қарны ашты:** Соңғы тамақтандыру уақытын тексеріңіз.\n• **Жаялығы дымқыл:** Жаялығын ауыстырып, терісін тексеріңіз.\n• **Ұйқысы келді:** Жарықты бәсеңдетіп, баланы тербетіңіз.\n• **Ыстықтау / Тоңу:** Бөлме температурасын тексеріңіз (оңтайлысы **20–22°C**).\n\nЕгер бала **1 сағаттан астам** тоқтамай жыласа, **SOS** батырмасын басыңыз.`;
  }

  return `Сәлеметсіз бе! Мен **«Анашым» AI көмекшісімін**.\n\nҚазір сыртқы ИИ моделіне қосылу уақытша қолжетпей тұр, бірақ мен сізге **«Анашым» жүйесі**, **бала күтімі**, сондай-ақ **жалпы сұрақтар** бойынша да көмектесе аламын.\n\n• **«Анашым» жобасы:** Дыбыс тану, діріл/жарық дабылдары, емхана/сурдоаудармашы және **SOS** қызметтері.\n• **Жалпы сұрақтар:** Сұрағыңызды нақтырақ жазыңыз (мысалы, код, оқу, технология немесе күнделікті кеңес).`;
}

async function queryGroq(
  apiKey: string,
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>
): Promise<{ reply: string; model: string } | null> {
  for (const model of GROQ_MODEL_CHAIN) {
    try {
      const payload: Record<string, unknown> = {
        model,
        messages,
        temperature: 0.6,
        max_tokens: 1024,
      };
      if (model.startsWith('openai/gpt-oss')) {
        payload.reasoning_effort = 'low';
      }

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) continue;

      const data = await res.json();
      const rawReply = data?.choices?.[0]?.message?.content;
      if (typeof rawReply === 'string' && rawReply.trim()) {
        const cleaned = cleanModelOutput(rawReply);
        if (cleaned) {
          return { reply: cleaned, model };
        }
      }
    } catch {
      continue;
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    const history: ChatTurn[] = Array.isArray(body?.history)
      ? body.history
          .filter(
            (item: unknown): item is ChatTurn =>
              typeof item === 'object' &&
              item !== null &&
              'role' in item &&
              (item.role === 'user' || item.role === 'assistant') &&
              'content' in item &&
              typeof item.content === 'string'
          )
          .slice(-10)
      : [];

    if (!message) {
      return NextResponse.json({ error: 'Хабарлама бос болмауы тиіс' }, { status: 400 });
    }

    const apiKey = process.env.AI_API_KEY?.trim() || process.env.GROQ_API_KEY?.trim() || '';

    // 1. Groq API (gsk_...) — supports openai/gpt-oss-120b, gpt-oss-20b, qwen3.8-27b, llama-3.3-70b
    if (apiKey.startsWith('gsk_')) {
      const groqMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
        { role: 'system', content: SYSTEM_INSTRUCTION },
        ...history.map((turn) => ({
          role: turn.role,
          content: turn.content,
        })),
        { role: 'user', content: message },
      ];

      const result = await queryGroq(apiKey, groqMessages);
      if (result) {
        return NextResponse.json({
          reply: result.reply,
          source: 'groq',
          model: result.model,
        });
      }
    }

    // 2. Gemini API (AIza...)
    if (apiKey.startsWith('AIza')) {
      const geminiContents = [
        ...history.map((turn) => ({
          role: turn.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: turn.content }],
        })),
        { role: 'user', parts: [{ text: message }] },
      ];

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
            contents: geminiContents,
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (reply) {
          return NextResponse.json({
            reply: cleanModelOutput(reply),
            source: 'gemini',
            model: 'gemini-2.5-flash',
          });
        }
      }
    }

    // 3. OpenAI API (sk-...)
    if (apiKey.startsWith('sk-')) {
      const openaiMessages = [
        { role: 'system', content: SYSTEM_INSTRUCTION },
        ...history.map((turn) => ({
          role: turn.role,
          content: turn.content,
        })),
        { role: 'user', content: message },
      ];

      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: openaiMessages,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const reply = data?.choices?.[0]?.message?.content;
        if (reply) {
          return NextResponse.json({
            reply: cleanModelOutput(reply),
            source: 'openai',
            model: 'gpt-4o-mini',
          });
        }
      }
    }

    // 4. Резервтік жауап
    return NextResponse.json({
      reply: getSmartFallbackReply(message),
      source: 'anashym-fallback',
      model: 'local-fallback',
    });
  } catch {
    return NextResponse.json(
      { reply: getSmartFallbackReply(''), source: 'fallback', model: 'local-fallback' },
      { status: 200 }
    );
  }
}
