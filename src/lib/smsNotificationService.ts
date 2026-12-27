import { supabase } from './supabase';

export type StatusSmsDecision = 'Approved' | 'Rejected';
export type StatusSmsKind =
  | 'id_card'
  | 'application'
  | 'student'
  | 'volunteer'
  | 'senior_respect';

export interface StatusNotificationRequest {
  mobile: string;
  applicantName: string;
  status: StatusSmsDecision;
  kind: StatusSmsKind;
  referenceId?: string;
  cardNumber?: string;
  reason?: string;
}

export interface StatusNotificationResponse {
  delivered: boolean;
  provider?: 'fast2sms' | 'msg91' | 'twilio';
  gatewayConfigured: boolean;
  mobile10: string;
  applicantName: string;
  status: StatusSmsDecision;
  kind: StatusSmsKind;
  downloadUrl: string;
  messageText: string;
  smsHref: string;
  whatsappHref: string;
  error?: string;
}

const TRUST_PUBLIC_ORIGIN = 'https://www.luvkushsevatrust.in';
const TRUST_HELPLINE = '9470635412';

function cleanCode(value?: string): string {
  return String(value || '')
    .replace(/[^A-Za-z0-9\-]/g, '')
    .trim()
    .slice(0, 40);
}

export function normalizeIndianMobile(mobile?: string): string {
  return String(mobile || '')
    .replace(/\D/g, '')
    .slice(-10);
}

export function buildCardDownloadUrl(params: {
  kind: StatusSmsKind;
  cardNumber?: string;
  referenceId?: string;
}): string {
  const code = cleanCode(params.cardNumber) || cleanCode(params.referenceId);
  if (params.kind === 'senior_respect') {
    return code
      ? `${TRUST_PUBLIC_ORIGIN}/senior-respect-card?download_src=${encodeURIComponent(code)}`
      : `${TRUST_PUBLIC_ORIGIN}/senior-respect-card`;
  }
  return code
    ? `${TRUST_PUBLIC_ORIGIN}/id-card?download_card=${encodeURIComponent(code)}`
    : `${TRUST_PUBLIC_ORIGIN}/id-card`;
}

export function buildStatusSmsMessage(req: StatusNotificationRequest): {
  messageText: string;
  downloadUrl: string;
} {
  const name = (req.applicantName || 'आवेदक').trim().slice(0, 80);
  const cardNo = cleanCode(req.cardNumber);
  const refId = cleanCode(req.referenceId);
  const idLabel = cardNo || refId;
  const downloadUrl = buildCardDownloadUrl({
    kind: req.kind,
    cardNumber: cardNo,
    referenceId: refId,
  });

  const cardLabel =
    req.kind === 'senior_respect' ? 'बुजुर्ग सम्मान कार्ड' : 'ID कार्ड / आवेदन';

  if (req.status === 'Approved') {
    const idPart = idLabel ? ` (${idLabel})` : '';
    const messageText = `नमस्ते ${name}, लव कुश सेवा ट्रस्ट (राजगीर) द्वारा आपका ${cardLabel}${idPart} स्वीकृत (Approved) हो गया है। कार्ड डाउनलोड लिंक: ${downloadUrl} सहायता: ${TRUST_HELPLINE}`;
    return { messageText, downloadUrl };
  }

  const idPart = refId ? ` (${refId})` : '';
  const cleanReason = (req.reason || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 140);
  const reasonPart = cleanReason ? ` कारण: ${cleanReason}.` : '';
  const messageText = `नमस्ते ${name}, लव कुश सेवा ट्रस्ट (राजगीर) में आपका आवेदन${idPart} अस्वीकृत (Rejected) कर दिया गया है।${reasonPart} अधिक जानकारी हेतु कॉल करें: ${TRUST_HELPLINE}`;
  return { messageText, downloadUrl };
}

function buildDeviceLinks(mobile10: string, messageText: string) {
  const encoded = encodeURIComponent(messageText);
  return {
    smsHref: mobile10.length === 10 ? `sms:+91${mobile10}?body=${encoded}` : `sms:?body=${encoded}`,
    whatsappHref:
      mobile10.length === 10
        ? `https://wa.me/91${mobile10}?text=${encoded}`
        : `https://wa.me/?text=${encoded}`,
  };
}

async function getFreshAdminToken(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    const fresh = data?.session?.access_token;
    if (fresh) {
      try {
        localStorage.setItem('lkst_admin_token', fresh);
      } catch {
        // ignore storage quota errors
      }
      return fresh;
    }
  } catch {
    // fall through to stored token
  }
  try {
    return localStorage.getItem('lkst_admin_token');
  } catch {
    return null;
  }
}

export async function dispatchStatusSmsNotification(
  req: StatusNotificationRequest
): Promise<StatusNotificationResponse> {
  const mobile10 = normalizeIndianMobile(req.mobile);
  const fallback = buildStatusSmsMessage(req);
  const links = buildDeviceLinks(mobile10, fallback.messageText);

  if (!/^[6-9]\d{9}$/.test(mobile10)) {
    return {
      delivered: false,
      gatewayConfigured: false,
      mobile10,
      applicantName: req.applicantName,
      status: req.status,
      kind: req.kind,
      downloadUrl: fallback.downloadUrl,
      messageText: fallback.messageText,
      ...links,
      error: 'Valid 10-digit mobile number not available for this applicant.',
    };
  }

  const token = await getFreshAdminToken();
  if (token) {
    try {
      const res = await fetch('/api/send-status-sms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mobile: mobile10,
          applicantName: req.applicantName,
          status: req.status,
          kind: req.kind,
          referenceId: req.referenceId,
          cardNumber: req.cardNumber,
          reason: req.reason,
        }),
      });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('application/json')) {
        const data = await res.json();
        const finalText = typeof data.messageText === 'string' ? data.messageText : fallback.messageText;
        const finalUrl = typeof data.downloadUrl === 'string' ? data.downloadUrl : fallback.downloadUrl;
        const finalLinks = buildDeviceLinks(mobile10, finalText);

        if (res.ok && data.delivered) {
          return {
            delivered: true,
            provider: data.provider,
            gatewayConfigured: true,
            mobile10,
            applicantName: req.applicantName,
            status: req.status,
            kind: req.kind,
            downloadUrl: finalUrl,
            messageText: finalText,
            ...finalLinks,
          };
        }

        return {
          delivered: false,
          provider: data.provider,
          gatewayConfigured: data.code !== 'SMS_GATEWAY_NOT_CONFIGURED',
          mobile10,
          applicantName: req.applicantName,
          status: req.status,
          kind: req.kind,
          downloadUrl: finalUrl,
          messageText: finalText,
          ...finalLinks,
          error: data.code === 'SMS_GATEWAY_NOT_CONFIGURED' ? undefined : data.error,
        };
      }
      if (res.status === 404) {
        return {
          delivered: false,
          gatewayConfigured: false,
          mobile10,
          applicantName: req.applicantName,
          status: req.status,
          kind: req.kind,
          downloadUrl: fallback.downloadUrl,
          messageText: fallback.messageText,
          ...links,
          error: 'SMS API अभी लाइव सर्वर पर Deploy नहीं हुई है। नया कोड GitHub/Vercel पर पुश करके Deploy करें।',
        };
      }
    } catch {
      // Fallback gracefully to one-tap phone SMS / WhatsApp
    }
  }

  return {
    delivered: false,
    gatewayConfigured: false,
    mobile10,
    applicantName: req.applicantName,
    status: req.status,
    kind: req.kind,
    downloadUrl: fallback.downloadUrl,
    messageText: fallback.messageText,
    ...links,
  };
}
