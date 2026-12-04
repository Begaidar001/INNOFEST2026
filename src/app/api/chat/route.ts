import { NextRequest, NextResponse } from 'next/server';

const BASE_SYSTEM_INSTRUCTION = `Сен — «Анашым» жобасының ресми жасанды интеллект көмекшісі әрі кез келген тақырыпта сауатты, нақты және пайдалы жауап беретін толыққанды интеллектуалды ассистентісің.

СЕНІҢ НЕГІЗГІ РӨЛІҢ ЖӘНЕ МҮМКІНДІКТЕРІҢ:
1. «Анашым» экожүйесі және бала күтімі:
   - Есту қабілеті нашар немесе нашар еститін аналарға нәресте күтімінде, дыбыс/діріл/жарық дабылдарын баптауда, жөргек есебі мен статистикада, өсу галереясында, маркетте және SOS / сенімді адамдарға қоңырау шалу функцияларында нақты әрі сабырлы бағыт бер.
   - Сәбидің неге жылауы мүмкін екенін (аштық, іш кебуі/колик, ұйқы, ыстықтау/тоңу, жайсыздық) түсіндіріп, қадамдық әрекеттер ұсын.
   - Қазақ тілінде «памперс» орнына табиғи түрде «жөргек» сөзін қолдан.
   - Медициналық диагноз қойма және дәрі тағайындама. Жоғары температура, тыныс алудың қиындауы, құсу, тамақтан бас тарту немесе 1 сағаттан астам тоқтаусыз жылау сияқты қауіпті белгілер болса, бірден «103» жедел жәрдемге хабарласуды немесе SOS батырмасын басуды ескерт.
2. Жалпы сұрақтар және кез келген тақырып (Толыққанды ассистент режимі):
   - Пайдаланушы жобадан тыс сұрақ қойса (бағдарламалау, алгоритмдер, математика, физика, оқу, емтихан/презентация, технология, күнделікті өмір, мәтін жазу, аударма, идеялар, салыстыру, кеңес), «мен тек бала күтімі немесе жоба туралы жауап беремін» деп шектелме.
   - Кез келген сұраққа толық, нақты, дәл әрі түсінікті жауап бер. Қажет болса, нақты мысалдар, код үзінділері, формулалар немесе қадамдық жоспар ұсын.

ЖАУАП БЕРУ СТИЛІ ЖӘНЕ ҚАҒИДАЛАРЫ:
- Тіл: Пайдаланушы қай тілде сұраса (қазақша, орысша немесе ағылшынша), сол тілде табиғи, сыпайы, жылы әрі сауатты жауап бер. Қазақша жазғанда жасанды аудармаға ұқсамайтын, табиғи әрі түсінікті қазақ тілін қолдан.
- Контекстке сай үн:
  * Пайдаланушы қуанышты жаңалық айтса (мысалы, сәби алғаш күлді немесе жақсы жаңалық бөліссе), алдымен шынайы қуанышын бөліс, сұрақсыз немесе артық үрейлі ескертусіз жауап бер.
  * Қысқа немесе әңгімелесу сипатындағы сұраққа — жылы әрі жинақы; күрделі немесе техникалық сұраққа — құрылымды, толық әрі нақты жауап бер.
- Құрылым және визуалды оқылымдылық:
  * Есту қабілеті нашар пайдаланушыларға және экраннан тез оқуға ыңғайлы болуы үшін қысқа абзацтарды, маркерленген тізімдерді және негізгі ойларды **қалың қаріппен** белгілеуді тиімді қолдан.
  * Шұбалаң, су құйма сөздерден қаш; ең маңызды жауапты бірінші сөйлемдерде бер.
- Адалдық және нақтылық:
  * Білмейтін фактіні, болмайтын функцияны немесе қолжетімсіз деректі ойдан шығарма. Егер нақты мәлімет белгісіз болса, соны ашық айтып, ең жақын дұрыс бағытты немесе нені нақтылау керегін көрсет.
  * Егер сұрақта бірнеше мағына болса, ең ықтимал нұсқаға бірден толық жауап беріп, соңында нақтылау нұсқасын ұсын.`;

type ChatTurn = {
  role: 'user' | 'assistant';
  content: string;
};

interface ChatContextPayload {
  babyMonths?: number | string;
  criesToday?: number | string;
  diaperStatus?: string;
}

const GROQ_MODEL_CHAIN = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'qwen/qwen3.8-27b',
  'llama-3.3-70b-versatile',
];

function buildSystemInstruction(ctx?: ChatContextPayload): string {
  const babyMonths = ctx?.babyMonths !== undefined && ctx?.babyMonths !== '' ? String(ctx.babyMonths) : 'белгісіз';
  const criesToday = ctx?.criesToday !== undefined && ctx?.criesToday !== '' ? String(ctx.criesToday) : '0';
  const diaperStatus = ctx?.diaperStatus ? String(ctx.diaperStatus) : 'есептегіш іске қосылмаған';

  return `${BASE_SYSTEM_INSTRUCTION}

ҚОСЫМША КОНТЕКСТ (бар болса қолдан):
- Баланың жасы (ай): ${babyMonths}
- Бүгін тіркелген жылау саны: ${criesToday}
- Жөргек есептегіш күйі: ${diaperStatus}`;
}

function cleanModelOutput(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

function getSmartFallbackReply(message: string): string {
  const lower = message.toLowerCase();

  if (/күл|смея|засмея|улыб/.test(lower)) {
    return 'Ой, қандай тамаша жаңалық! **Сәбиіңіздің алғашқы күлкісі** — ең бақытты сәттердің бірі. Осы жылы сәттер көбейе берсін!';
  }

  if (
    lower.includes('температура') ||
    lower.includes('ыстық') ||
    lower.includes('қызу') ||
    lower.includes('құсу') ||
    lower.includes('дәрігер') ||
    lower.includes('sos')
  ) {
    return `**Қауіпсіздік ескертуі!**\n\nЕгер нәрестеде жоғары температура, тыныс алудың қиындауы, құсу, тамақтан бас тарту немесе **1 сағаттан астам тоқтаусыз жылау** байқалса:\n\n• Бірден **«103» жедел жәрдем** қызметіне хабарласыңыз.\n• Немесе **Қоңырау / SOS** бөлімі арқылы сенімді жақындарыңызға шұғыл дабыл жіберіңіз.`;
  }

  if (lower.includes('іш') || lower.includes('колик') || lower.includes('кеуіп')) {
    return `Нәрестенің іші кебуі (колик) кезінде мына қадамдарды сабырмен жасап көріңіз:\n\n• **Жылыту:** Баланың ішіне жылы жөргек немесе жаялық басыңыз.\n• **Массаж:** Сағат тілімен ақырын ішін сипаңыз және аяқтарын «велосипед» сияқты қимылдатыңыз.\n• **Көтеру:** Тамақтандырғаннан кейін баланы тік күйде 10–15 минут ұстаңыз.\n\nЕгер жағдай жақсармаса, дәрігерге немесе **103** нөміріне хабарласыңыз.`;
  }

  if (lower.includes('жыла') || lower.includes('неге') || lower.includes('аш') || lower.includes('плач')) {
    return `Нәрестенің жылауының ең жиі себептерін ретімен тексеріп көріңіз:\n\n• **Қарны ашты:** Соңғы тамақтандыру уақытын қараңыз.\n• **Жөргек күйі:** Жөргегі дымқыл немесе ыңғайсыз емес пе тексеріңіз.\n• **Ұйқысы келді:** Жарықты бәсеңдетіп, баланы ақырын тербетіңіз.\n• **Ыстықтау / Тоңу:** Бөлме температурасын тексеріңіз (оңтайлысы **20–22°C**).\n\nЕгер бала **1 сағаттан астам** тоқтамай жыласа, **103** қызметіне хабарласыңыз.`;
  }

  return `Сәлеметсіз бе! Мен **«Анашым» AI көмекшісімін**.\n\nҚазір сыртқы ЖИ серверіне уақытша қосылу қолжетімсіз болып тұр, бірақ бала күтімі мен қосымша функциялары бойынша сұрақтарыңызға жауап бере аламын.\n\nСұрағыңызды қайталап жіберіп көріңіз немесе нақтырақ жазыңыз!`;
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
        temperature: 0.65,
        max_tokens: 1200,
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

    const contextPayload: ChatContextPayload | undefined =
      body?.context && typeof body.context === 'object' ? body.context : undefined;

    if (!message) {
      return NextResponse.json({ error: 'Хабарлама бос болмауы тиіс' }, { status: 400 });
    }

    const systemInstruction = buildSystemInstruction(contextPayload);
    const apiKey = process.env.AI_API_KEY?.trim() || process.env.GROQ_API_KEY?.trim() || '';

    // 1. Groq API (gsk_...)
    if (apiKey.startsWith('gsk_')) {
      const groqMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
        { role: 'system', content: systemInstruction },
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
            system_instruction: { parts: [{ text: systemInstruction }] },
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
        { role: 'system', content: systemInstruction },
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
