import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawTo = typeof body?.to === 'string' && body.to.trim() ? body.to : process.env.TARGET_PHONE_NUMBER || '';
    const to = rawTo.replace(/[^+\d]/g, '');
    const contactName = typeof body?.name === 'string' ? body.name.trim() : '';

    if (!to || to.length < 10) {
      return NextResponse.json({ ok: false, error: 'Жарамды телефон нөмірі қажет' }, { status: 400 });
    }

    const sid = (process.env.TWILIO_ACCOUNT_SID || process.env.WILIO_ACCOUNT_SID)?.trim();
    const token = process.env.TWILIO_AUTH_TOKEN?.trim();
    const from = process.env.TWILIO_PHONE_NUMBER?.trim();

    if (!sid || !token || !from) {
      return NextResponse.json({
        ok: false,
        mode: 'browser_tel',
        message: 'Серверлік авто-қоңырау (Twilio) кілттері орнатылмаған — браузерлік tel: режимі қосулы.',
      });
    }

    const auth = Buffer.from(`${sid}:${token}`).toString('base64');
    const twiml = `<Response><Say language="ru-RU">Внимание! Приложение Анашым зафиксировало плач малыша. Маме требуется срочная помощь.</Say></Response>`;

    const callParams = new URLSearchParams({
      To: to,
      From: from,
      Twiml: twiml,
    });

    const callRes = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: callParams.toString(),
    });

    const smsBody = `Анашым дабылы! ${contactName ? contactName + ', ' : ''}нәресте жылап жатыр, анасына шұғыл назар қажет!`;
    const smsParams = new URLSearchParams({
      To: to,
      From: from,
      Body: smsBody,
    });

    await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: smsParams.toString(),
    });

    if (callRes.ok) {
      const data = await callRes.json();
      return NextResponse.json({ ok: true, mode: 'twilio', callSid: data.sid });
    }

    return NextResponse.json({ ok: false, mode: 'twilio_error' }, { status: 200 });
  } catch {
    return NextResponse.json({ ok: false, mode: 'error' }, { status: 200 });
  }
}
