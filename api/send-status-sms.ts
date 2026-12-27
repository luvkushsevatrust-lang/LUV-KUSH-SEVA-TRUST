import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

export type StatusNotificationDecision = 'Approved' | 'Rejected';
export type StatusNotificationKind =
  | 'id_card'
  | 'application'
  | 'student'
  | 'volunteer'
  | 'senior_respect';

export interface StatusSmsPayload {
  mobile: unknown;
  applicantName: unknown;
  status: unknown;
  kind?: unknown;
  referenceId?: unknown;
  cardNumber?: unknown;
  reason?: unknown;
}

export interface StatusSmsResult {
  status: number;
  body: {
    success: boolean;
    delivered: boolean;
    provider?: 'fast2sms' | 'msg91' | 'twilio';
    code?: string;
    messageText?: string;
    downloadUrl?: string;
    error?: string;
  };
}

const TRUST_PUBLIC_ORIGIN = 'https://www.luvkushsevatrust.in';
const TRUST_HELPLINE = '9470635412';

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const rateLimitStore = new Map<string, number[]>();

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  if (rateLimitStore.size > 500) {
    for (const [k, ts] of rateLimitStore.entries()) {
      const recent = ts.filter((t) => t > windowStart);
      if (recent.length === 0) rateLimitStore.delete(k);
      else rateLimitStore.set(k, recent);
    }
  }
  const list = (rateLimitStore.get(clientKey) || []).filter((t) => t > windowStart);
  if (list.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitStore.set(clientKey, list);
    return false;
  }
  list.push(now);
  rateLimitStore.set(clientKey, list);
  return true;
}

function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyHmacAdminToken(token: string, sessionSecret?: string): boolean {
  if (!token || !sessionSecret) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return false;
  const expected = crypto
    .createHmac('sha256', sessionSecret)
    .update(encoded)
    .digest('base64url');
  if (!timingSafeEqualString(sig, expected)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (parsed?.role !== 'admin' || typeof parsed?.exp !== 'number') return false;
    return parsed.exp >= Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

async function verifyAdminBearerToken(
  authHeader: string | undefined,
  sessionSecretOverride?: string
): Promise<boolean> {
  const raw = String(authHeader || '').trim();
  if (!raw.startsWith('Bearer ')) return false;
  const token = raw.slice(7).trim();
  if (!token) return false;

  const secret = sessionSecretOverride || process.env.ADMIN_SESSION_SECRET || '';
  if (secret && verifyHmacAdminToken(token, secret)) {
    return true;
  }

  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    'https://yjbowhkgwatrwmuyvkja.supabase.co'
  ).trim();
  const supabaseApiKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (supabaseUrl && supabaseApiKey) {
    try {
      const sb = createClient(supabaseUrl, supabaseApiKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { data, error } = await sb.auth.getUser(token);
      if (!error && data?.user && data.user.app_metadata?.role === 'admin') {
        return true;
      }
    } catch {
      // fall through
    }
  }

  return false;
}

function cleanText(value: unknown, maxLen: number): string {
  return String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function cleanCode(value: unknown, maxLen = 40): string {
  return String(value ?? '')
    .replace(/[^A-Za-z0-9\-]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function buildServerDownloadUrl(
  kind: StatusNotificationKind,
  cardNumber: string,
  referenceId: string
): string {
  const code = cardNumber || referenceId;
  if (kind === 'senior_respect') {
    return code
      ? `${TRUST_PUBLIC_ORIGIN}/senior-respect-card?download_src=${encodeURIComponent(code)}`
      : `${TRUST_PUBLIC_ORIGIN}/senior-respect-card`;
  }
  return code
    ? `${TRUST_PUBLIC_ORIGIN}/id-card?download_card=${encodeURIComponent(code)}`
    : `${TRUST_PUBLIC_ORIGIN}/id-card`;
}

export function buildServerStatusSmsText(params: {
  applicantName: string;
  status: StatusNotificationDecision;
  kind: StatusNotificationKind;
  referenceId: string;
  cardNumber: string;
  reason: string;
  downloadUrl: string;
}): string {
  const name = params.applicantName || 'आवेदक';
  const idLabel = params.cardNumber || params.referenceId;
  const cardLabel =
    params.kind === 'senior_respect' ? 'बुजुर्ग सम्मान कार्ड' : 'ID कार्ड / आवेदन';

  if (params.status === 'Approved') {
    const idPart = idLabel ? ` (${idLabel})` : '';
    return `नमस्ते ${name}, लव कुश सेवा ट्रस्ट (राजगीर) द्वारा आपका ${cardLabel}${idPart} स्वीकृत (Approved) हो गया है। कार्ड डाउनलोड लिंक: ${params.downloadUrl} सहायता: ${TRUST_HELPLINE}`;
  }

  const idPart = params.referenceId ? ` (${params.referenceId})` : '';
  const reasonPart = params.reason ? ` कारण: ${params.reason}.` : '';
  return `नमस्ते ${name}, लव कुश सेवा ट्रस्ट (राजगीर) में आपका आवेदन${idPart} अस्वीकृत (Rejected) कर दिया गया है।${reasonPart} अधिक जानकारी हेतु कॉल करें: ${TRUST_HELPLINE}`;
}

async function dispatchViaFast2Sms(params: {
  mobile10: string;
  messageText: string;
  status: StatusNotificationDecision;
  applicantName: string;
  idLabel: string;
  downloadUrl: string;
  reason: string;
}): Promise<{ ok: boolean; error?: string }> {
  const apiKey = (process.env.FAST2SMS_API_KEY || '').trim();
  const route = (process.env.FAST2SMS_ROUTE || 'q').trim().toLowerCase();

  const body: Record<string, string> = {
    route,
    numbers: params.mobile10,
  };

  if (route === 'dlt') {
    const senderId = (process.env.FAST2SMS_SENDER_ID || '').trim();
    const templateId =
      params.status === 'Approved'
        ? (process.env.FAST2SMS_TEMPLATE_APPROVED || '').trim()
        : (process.env.FAST2SMS_TEMPLATE_REJECTED || '').trim();
    if (!senderId || !templateId) {
      return { ok: false, error: 'Fast2SMS DLT sender ID or template ID is missing.' };
    }
    body.sender_id = senderId;
    body.message = templateId;
    body.variables_values =
      params.status === 'Approved'
        ? `${params.applicantName}|${params.idLabel}|${params.downloadUrl}`
        : `${params.applicantName}|${params.idLabel}|${params.reason || 'Document verification'}`;
  } else {
    body.message = params.messageText;
  }

  const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
    method: 'POST',
    headers: {
      authorization: apiKey,
      'Content-Type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data?.return === true) {
    return { ok: true };
  }
  const msg = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
  return {
    ok: false,
    error: String(msg || `Fast2SMS HTTP ${res.status}`),
  };
}

async function dispatchViaMsg91(params: {
  mobile10: string;
  status: StatusNotificationDecision;
  applicantName: string;
  idLabel: string;
  downloadUrl: string;
  reason: string;
}): Promise<{ ok: boolean; error?: string }> {
  const authKey = (process.env.MSG91_AUTH_KEY || '').trim();
  const templateId =
    params.status === 'Approved'
      ? (process.env.MSG91_TEMPLATE_APPROVED || '').trim()
      : (process.env.MSG91_TEMPLATE_REJECTED || '').trim();

  if (!templateId) {
    return { ok: false, error: 'MSG91 template ID is not configured.' };
  }

  const res = await fetch('https://control.msg91.com/api/v5/flow/', {
    method: 'POST',
    headers: {
      authkey: authKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      template_id: templateId,
      short_url: '0',
      recipients: [
        {
          mobiles: `91${params.mobile10}`,
          name: params.applicantName,
          id: params.idLabel,
          link: params.downloadUrl,
          reason: params.reason || 'Details incomplete',
        },
      ],
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data?.type === 'success') {
    return { ok: true };
  }
  return { ok: false, error: String(data?.message || `MSG91 HTTP ${res.status}`) };
}

async function dispatchViaTwilio(params: {
  mobile10: string;
  messageText: string;
}): Promise<{ ok: boolean; error?: string }> {
  const sid = (process.env.TWILIO_ACCOUNT_SID || '').trim();
  const token = (process.env.TWILIO_AUTH_TOKEN || '').trim();
  const from = (process.env.TWILIO_FROM_NUMBER || '').trim();

  if (!sid || !token || !from) {
    return { ok: false, error: 'Twilio credentials incomplete.' };
  }

  const form = new URLSearchParams({
    To: `+91${params.mobile10}`,
    From: from,
    Body: params.messageText,
  });

  const auth = Buffer.from(`${sid}:${token}`).toString('base64');
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data?.sid) {
    return { ok: true };
  }
  return { ok: false, error: String(data?.message || `Twilio HTTP ${res.status}`) };
}

export async function handleStatusSmsRequest(
  body: StatusSmsPayload,
  authHeader: string | undefined,
  clientIp: string,
  sessionSecretOverride?: string
): Promise<StatusSmsResult> {
  if (!checkRateLimit(clientIp)) {
    return {
      status: 429,
      body: {
        success: false,
        delivered: false,
        code: 'RATE_LIMITED',
        error: 'Too many SMS requests. Please wait a moment.',
      },
    };
  }

  const isAuthorized = await verifyAdminBearerToken(authHeader, sessionSecretOverride);
  if (!isAuthorized) {
    return {
      status: 401,
      body: {
        success: false,
        delivered: false,
        code: 'UNAUTHORIZED',
        error: 'Admin authorization required to send status SMS.',
      },
    };
  }

  const rawMobile = String(body.mobile ?? '').replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(rawMobile)) {
    return {
      status: 400,
      body: {
        success: false,
        delivered: false,
        code: 'INVALID_MOBILE',
        error: 'Valid 10-digit Indian mobile number is required.',
      },
    };
  }

  const statusVal = String(body.status ?? '').trim();
  if (statusVal !== 'Approved' && statusVal !== 'Rejected') {
    return {
      status: 400,
      body: {
        success: false,
        delivered: false,
        code: 'INVALID_STATUS',
        error: 'Status must be Approved or Rejected.',
      },
    };
  }

  const allowedKinds: StatusNotificationKind[] = [
    'id_card',
    'application',
    'student',
    'volunteer',
    'senior_respect',
  ];
  const rawKind = String(body.kind ?? 'id_card').trim() as StatusNotificationKind;
  const kind: StatusNotificationKind = allowedKinds.includes(rawKind) ? rawKind : 'id_card';

  const applicantName = cleanText(body.applicantName, 80) || 'आवेदक';
  const referenceId = cleanCode(body.referenceId, 40);
  const cardNumber = cleanCode(body.cardNumber, 40);
  const reason = cleanText(body.reason, 140);
  const idLabel = cardNumber || referenceId || 'LKST';

  const downloadUrl = buildServerDownloadUrl(kind, cardNumber, referenceId);
  const messageText = buildServerStatusSmsText({
    applicantName,
    status: statusVal,
    kind,
    referenceId,
    cardNumber,
    reason,
    downloadUrl,
  });

  // Try configured server-side SMS gateway (Fast2SMS -> MSG91 -> Twilio)
  if ((process.env.FAST2SMS_API_KEY || '').trim()) {
    const sent = await dispatchViaFast2Sms({
      mobile10: rawMobile,
      messageText,
      status: statusVal,
      applicantName,
      idLabel,
      downloadUrl,
      reason,
    });
    if (sent.ok) {
      return {
        status: 200,
        body: {
          success: true,
          delivered: true,
          provider: 'fast2sms',
          messageText,
          downloadUrl,
        },
      };
    }
    return {
      status: 502,
      body: {
        success: false,
        delivered: false,
        provider: 'fast2sms',
        code: 'SMS_GATEWAY_ERROR',
        messageText,
        downloadUrl,
        error: sent.error || 'Fast2SMS delivery failed.',
      },
    };
  }

  if ((process.env.MSG91_AUTH_KEY || '').trim()) {
    const sent = await dispatchViaMsg91({
      mobile10: rawMobile,
      status: statusVal,
      applicantName,
      idLabel,
      downloadUrl,
      reason,
    });
    if (sent.ok) {
      return {
        status: 200,
        body: {
          success: true,
          delivered: true,
          provider: 'msg91',
          messageText,
          downloadUrl,
        },
      };
    }
    return {
      status: 502,
      body: {
        success: false,
        delivered: false,
        provider: 'msg91',
        code: 'SMS_GATEWAY_ERROR',
        messageText,
        downloadUrl,
        error: sent.error || 'MSG91 delivery failed.',
      },
    };
  }

  if ((process.env.TWILIO_ACCOUNT_SID || '').trim() && (process.env.TWILIO_AUTH_TOKEN || '').trim()) {
    const sent = await dispatchViaTwilio({
      mobile10: rawMobile,
      messageText,
    });
    if (sent.ok) {
      return {
        status: 200,
        body: {
          success: true,
          delivered: true,
          provider: 'twilio',
          messageText,
          downloadUrl,
        },
      };
    }
    return {
      status: 502,
      body: {
        success: false,
        delivered: false,
        provider: 'twilio',
        code: 'SMS_GATEWAY_ERROR',
        messageText,
        downloadUrl,
        error: sent.error || 'Twilio delivery failed.',
      },
    };
  }

  // No SMS API key configured yet — return prepared message so Admin UI can offer 1-tap Phone SMS / WhatsApp
  return {
    status: 200,
    body: {
      success: true,
      delivered: false,
      code: 'SMS_GATEWAY_NOT_CONFIGURED',
      messageText,
      downloadUrl,
    },
  };
}

export default async function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      delivered: false,
      code: 'METHOD_NOT_ALLOWED',
      error: 'Only POST requests are supported.',
    });
  }

  try {
    const forwarded = req.headers?.['x-forwarded-for'];
    const clientIp = Array.isArray(forwarded)
      ? forwarded[0]
      : typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.socket?.remoteAddress || 'unknown';

    const body =
      typeof req.body === 'string'
        ? (() => {
            try {
              return JSON.parse(req.body);
            } catch {
              return {};
            }
          })()
        : req.body || {};

    const result = await handleStatusSmsRequest(body, req.headers?.authorization, clientIp);
    return res.status(result.status).json(result.body);
  } catch (err: any) {
    console.error('Unhandled /api/send-status-sms error:', err?.message || err);
    return res.status(500).json({
      success: false,
      delivered: false,
      code: 'SERVER_ERROR',
      error: 'SMS notification server error.',
    });
  }
}
