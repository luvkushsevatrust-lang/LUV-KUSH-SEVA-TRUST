import jsPDF from 'jspdf';
import QRCode from 'qrcode';
import {
  SeniorRespectApplication,
  SeniorRespectServiceLog,
  TrustSettings,
} from '../types';
import { TRUST_EMBLEM_LOGO } from '../assets';
import { getCardPhotoUrl, loadImageSafe } from './idCardHelper';
import { SENIOR_RESPECT_SERVICES_META } from '../lib/seniorRespectService';

export interface SeniorRespectCardFaceData {
  applicationNumber: string;
  cardNumber?: string;
  fullName: string;
  issueDate?: string;
  photoUrl?: string;
  gender?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export const SENIOR_RESPECT_SLOGAN_HI = 'माता-पिता समान बुजुर्गों की सेवा ही हमारा धर्म है।';
export const SENIOR_RESPECT_SLOGAN_EN = 'Serving elders like our own parents is our sacred duty.';
export const SENIOR_RESPECT_VERIFY_BASE_URL = 'https://www.luvkushsevatrust.in/';

/**
 * Generates ONLY a public, zero-PII verification URL for the QR code.
 * Never embeds mobile number, address, DOB, Aadhaar, or emergency contacts.
 */
export function buildSeniorRespectQrUrl(card: { cardNumber?: string; applicationNumber: string }): string {
  const code = encodeURIComponent((card.cardNumber || card.applicationNumber).trim());
  return `${SENIOR_RESPECT_VERIFY_BASE_URL}?verify_src=${code}`;
}

export async function generateScannableQrDataUrl(value: string, size = 260): Promise<string> {
  return QRCode.toDataURL(value, {
    width: size,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#7c2d12',
      light: '#ffffff',
    },
  });
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawSmartPortrait(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const nw = img.naturalWidth || img.width || 1;
  const nh = img.naturalHeight || img.height || 1;
  const srcAspect = nw / nh;
  const dstAspect = w / h;

  // Guard against pre-squished/anamorphic uploads (e.g. tall thin strips)
  if (srcAspect < 0.48 || srcAspect > 2.1) {
    ctx.drawImage(img, 0, 0, nw, nh, x, y, w, h);
    return;
  }

  let sx = 0;
  let sy = 0;
  let sw = nw;
  let sh = nh;
  if (srcAspect > dstAspect) {
    sw = nh * dstAspect;
    sx = (nw - sw) / 2;
  } else {
    sh = nw / dstAspect;
    sy = (nh - sh) * 0.08; // Top-anchored to preserve head/crown
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function fitTextSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  baseSize: number,
  minSize: number,
  weight: string,
  fontFamily = '"Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif'
): { size: number; text: string } {
  let size = baseSize;
  ctx.font = `${weight} ${size}px ${fontFamily}`;
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 1;
    ctx.font = `${weight} ${size}px ${fontFamily}`;
  }
  let out = text;
  if (ctx.measureText(out).width > maxWidth) {
    while (out.length > 3 && ctx.measureText(out + '…').width > maxWidth) {
      out = out.slice(0, -1);
    }
    out += '…';
  }
  return { size, text: out };
}

function formatDisplayDate(isoDate?: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoDate;
}

/**
 * Renders the Saffron / White / Light Gold Senior Citizen Respect Card (Front or Back)
 * to a high-DPI HTML5 Canvas (1080 x 680 px — crisp CR80 aspect ratio).
 */
export async function renderSeniorRespectCardCanvas(
  card: SeniorRespectCardFaceData,
  side: 'front' | 'back',
  settings?: TrustSettings
): Promise<HTMLCanvasElement> {
  const W = 1080;
  const H = 680;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const logoSrc = settings?.logoUrl || TRUST_EMBLEM_LOGO;
  const photoSrc = getCardPhotoUrl({
    photoUrl: card.photoUrl,
    fullName: card.fullName,
    gender: card.gender,
  });
  const qrValue = buildSeniorRespectQrUrl(card);
  const qrDataUrl = await generateScannableQrDataUrl(qrValue, 320);

  const [logoImg, photoImg, qrImg] = await Promise.all([
    loadImageSafe(logoSrc),
    side === 'front' ? loadImageSafe(photoSrc) : Promise.resolve(null),
    loadImageSafe(qrDataUrl),
  ]);

  const cardDisplayNo = card.cardNumber || card.applicationNumber;
  const regNo = settings?.registrationNumber || 'BR/2026/1161821';
  const helpline = settings?.phone || '9470635412';

  // Outer card surface (crisp white with subtle warm ivory gradient)
  ctx.save();
  drawRoundedRect(ctx, 0, 0, W, H, 32);
  ctx.clip();

  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#ffffff');
  bgGrad.addColorStop(0.55, '#fffdf7');
  bgGrad.addColorStop(1, '#fef7e6');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative light-gold corner filigree lines (no ghost text)
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.22)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 14, 14, W - 28, H - 28, 22);
  ctx.stroke();

  if (side === 'front') {
    // 1. Top Saffron & Deep Marigold Header Band
    const hdrGrad = ctx.createLinearGradient(0, 0, W, 0);
    hdrGrad.addColorStop(0, '#9a3412'); // Deep Saffron
    hdrGrad.addColorStop(0.5, '#c2410c'); // Rich Saffron
    hdrGrad.addColorStop(1, '#b45309'); // Warm Gold-Saffron
    ctx.fillStyle = hdrGrad;
    ctx.fillRect(0, 0, W, 148);

    // Gold accent stripe below header
    const goldGrad = ctx.createLinearGradient(0, 0, W, 0);
    goldGrad.addColorStop(0, '#f59e0b');
    goldGrad.addColorStop(0.5, '#fde68a');
    goldGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = goldGrad;
    ctx.fillRect(0, 148, W, 8);

    // Trust Circular Logo
    const logoX = 36;
    const logoY = 22;
    const logoD = 104;
    ctx.save();
    ctx.beginPath();
    ctx.arc(logoX + logoD / 2, logoY + logoD / 2, logoD / 2 + 4, 0, Math.PI * 2);
    ctx.fillStyle = '#fef3c7';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(logoX + logoD / 2, logoY + logoD / 2, logoD / 2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.clip();
    if (logoImg) {
      ctx.drawImage(logoImg, logoX, logoY, logoD, logoD);
    }
    ctx.restore();

    // Header Text (Trust Name + Reg + Slogan)
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    ctx.fillText('LUV KUSH SEVA TRUST', 162, 58);

    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 21px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('लव कुश सेवा ट्रस्ट, राजगीर (नालंदा), बिहार', 162, 92);

    ctx.fillStyle = '#fde68a';
    ctx.font = '600 17px "Noto Sans Devanagari", sans-serif';
    ctx.fillText(`“${SENIOR_RESPECT_SLOGAN_HI}”`, 162, 126);

    // Right Reg No in header
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.fillText(`Reg. No. ${regNo}`, W - 34, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('RAJGIR, BIHAR', W - 34, 68);
    ctx.textAlign = 'left';

    // 2. Title Ribbon: बुजुर्ग सम्मान कार्ड / SENIOR CITIZEN RESPECT CARD
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(0, 156, W, 52);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 208);
    ctx.lineTo(W, 208);
    ctx.stroke();

    ctx.fillStyle = '#9a3412';
    ctx.font = '800 24px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('बुजुर्ग सम्मान कार्ड  |  SENIOR CITIZEN RESPECT CARD', 36, 190);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#b45309';
    ctx.font = '800 20px "JetBrains Mono", monospace';
    ctx.fillText(cardDisplayNo, W - 36, 190);
    ctx.textAlign = 'left';

    // 3. Left Column: Elder Passport Photo Box (Clean, Uncropped, No Overlap)
    const photoX = 40;
    const photoY = 232;
    const photoW = 200;
    const photoH = 240;

    // Gold double frame
    drawRoundedRect(ctx, photoX - 5, photoY - 5, photoW + 10, photoH + 10, 18);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();

    ctx.save();
    drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 14);
    ctx.fillStyle = '#fffbeb';
    ctx.fill();
    ctx.clip();
    if (photoImg) {
      drawSmartPortrait(ctx, photoImg, photoX, photoY, photoW, photoH);
    }
    ctx.restore();

    // Respect Badge Strip BELOW photo (never overlaps chin/shoulders)
    drawRoundedRect(ctx, photoX - 2, photoY + photoH + 12, photoW + 4, 34, 8);
    ctx.fillStyle = '#9a3412';
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.font = '700 15px "Noto Sans Devanagari", sans-serif';
    ctx.fillText('सम्मानित वरिष्ठ नागरिक', photoX + photoW / 2, photoY + photoH + 34);
    ctx.textAlign = 'left';

    // 4. Center Column: Cardholder Core Information (Zero Private PII on Face)
    const infoX = 276;
    const infoMaxW = 515;

    ctx.fillStyle = '#9a3412';
    ctx.font = '700 15px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    ctx.fillText('कार्डधारक का पूरा नाम / FULL NAME', infoX, 256);

    const fittedName = fitTextSingleLine(ctx, card.fullName, infoMaxW, 38, 22, '800');
    ctx.fillStyle = '#1c1917';
    ctx.font = `800 ${fittedName.size}px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(fittedName.text, infoX, 302);

    // Subtle divider line
    ctx.strokeStyle = '#fed7aa';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(infoX, 320);
    ctx.lineTo(infoX + infoMaxW, 320);
    ctx.stroke();

    // Card Number & Issue Date Grid
    ctx.fillStyle = '#78716c';
    ctx.font = '700 15px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    ctx.fillText('कार्ड संख्या / CARD NUMBER', infoX, 354);
    ctx.fillStyle = '#9a3412';
    ctx.font = '800 24px "JetBrains Mono", monospace';
    ctx.fillText(cardDisplayNo, infoX, 386);

    ctx.fillStyle = '#78716c';
    ctx.font = '700 15px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    ctx.fillText('जारी करने की तिथि / ISSUE DATE', infoX, 430);
    ctx.fillStyle = '#1c1917';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(formatDisplayDate(card.issueDate), infoX, 460);

    ctx.fillStyle = '#78716c';
    ctx.font = '700 15px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    ctx.fillText('आवेदन संख्या / APPLICATION NO.', infoX + 260, 430);
    ctx.fillStyle = '#44403c';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText(card.applicationNumber, infoX + 260, 460);

    // Subtle Gold Honour Banner
    drawRoundedRect(ctx, infoX, 482, infoMaxW, 40, 10);
    ctx.fillStyle = '#fef3c7';
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#92400e';
    ctx.font = '700 15px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('लव कुश सेवा ट्रस्ट, राजगीर, बिहार — वरिष्ठ नागरिक सम्मान पहल', infoX + 16, 507);

    // 5. Right Column: Real Scannable QR Code (Zero PII)
    const qrBoxX = 824;
    const qrBoxY = 232;
    const qrBoxW = 216;
    const qrBoxH = 266;

    drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxW, qrBoxH, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (qrImg) {
      ctx.drawImage(qrImg, qrBoxX + 18, qrBoxY + 14, 180, 180);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#9a3412';
    ctx.font = '800 14px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    ctx.fillText('SCAN TO VERIFY', qrBoxX + qrBoxW / 2, qrBoxY + 216);
    ctx.fillStyle = '#57534e';
    ctx.font = '600 13px "Noto Sans Devanagari", sans-serif';
    ctx.fillText('वैधता जांचने हेतु स्कैन करें', qrBoxX + qrBoxW / 2, qrBoxY + 240);
    ctx.textAlign = 'left';

    // 6. Footer Section: Founder Name (Satyendra Kumar), Signature Box & Official Seal Box
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(0, 540, W, 140);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 540);
    ctx.lineTo(W, 540);
    ctx.stroke();

    // Left: Founder info
    ctx.fillStyle = '#78716c';
    ctx.font = '700 14px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    ctx.fillText('संस्थापक एवं अध्यक्ष / FOUNDER & CHAIRPERSON', 38, 574);
    ctx.fillStyle = '#9a3412';
    ctx.font = '800 24px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    ctx.fillText('Satyendra Kumar (सत्येन्द्र कुमार)', 38, 608);
    ctx.fillStyle = '#57534e';
    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Luv Kush Seva Trust, Rajgir, Bihar', 38, 636);

    // Center-Right: Official Seal Space
    const sealX = 538;
    const sealY = 554;
    const sealW = 210;
    const sealH = 104;
    ctx.save();
    drawRoundedRect(ctx, sealX, sealY, sealW, sealH, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b45309';
    ctx.font = '700 13px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    ctx.fillText('आधिकारिक मुहर / OFFICIAL SEAL', sealX + sealW / 2, sealY + sealH - 14);

    // Far-Right: Authorized Signature Space
    const sigX = 774;
    const sigY = 554;
    const sigW = 266;
    const sigH = 104;
    drawRoundedRect(ctx, sigX, sigY, sigW, sigH, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#fed7aa';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.strokeStyle = '#a8a29e';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sigX + 24, sigY + 66);
    ctx.lineTo(sigX + sigW - 24, sigY + 66);
    ctx.stroke();

    ctx.fillStyle = '#78716c';
    ctx.font = '700 13px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    ctx.fillText('हस्ताक्षर / AUTHORIZED SIGNATURE', sigX + sigW / 2, sigY + 90);
    ctx.textAlign = 'left';
  } else {
    // BACK SIDE OF CARD
    const hdrGrad = ctx.createLinearGradient(0, 0, W, 0);
    hdrGrad.addColorStop(0, '#9a3412');
    hdrGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = hdrGrad;
    ctx.fillRect(0, 0, W, 94);

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 94, W, 6);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 26px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('बुजुर्ग सम्मान कार्ड — महत्वपूर्ण निर्देश एवं सेवा नीति', 38, 58);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText(cardDisplayNo, W - 38, 58);
    ctx.textAlign = 'left';

    // Slogan Box
    drawRoundedRect(ctx, 38, 124, W - 76, 56, 12);
    ctx.fillStyle = '#fef3c7';
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9a3412';
    ctx.font = '800 22px "Noto Sans Devanagari", sans-serif';
    ctx.fillText(`“${SENIOR_RESPECT_SLOGAN_HI}”`, W / 2, 160);
    ctx.textAlign = 'left';

    // Left column instructions & services
    const leftX = 42;
    let yCursor = 216;
    ctx.fillStyle = '#9a3412';
    ctx.font = '800 19px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('संस्था द्वारा संचालित वरिष्ठ नागरिक सेवाएं:', leftX, yCursor);
    yCursor += 34;

    const servicesList = [
      '• भोजन एवं अन्नदान सेवा (Food & Annadaan Service)',
      '• वस्त्र वितरण (Clothing & Blanket Distribution)',
      '• स्वास्थ्य सहायता (Health Checkup & Medical Support)',
      '• जरूरतमंद बुजुर्गों की सहायता (Priority Aid for Needy Elders)',
      '• सम्मान एवं सामाजिक सहयोग (Respect & Social Care)',
    ];
    ctx.fillStyle = '#292524';
    ctx.font = '600 17px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
    for (const item of servicesList) {
      ctx.fillText(item, leftX, yCursor);
      yCursor += 32;
    }

    yCursor += 14;
    // Resource Disclaimer Box
    drawRoundedRect(ctx, leftX, yCursor, 680, 126, 12);
    ctx.fillStyle = '#fff7ed';
    ctx.fill();
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#9a3412';
    ctx.font = '800 16px "Noto Sans Devanagari", sans-serif';
    ctx.fillText('आवश्यक सूचना (Important Policy Notice):', leftX + 16, yCursor + 30);

    ctx.fillStyle = '#44403c';
    ctx.font = '600 15px "Noto Sans Devanagari", sans-serif';
    ctx.fillText('1. यह कार्ड विवाहित, अविवाहित या निःसंतान सभी पात्र वरिष्ठ नागरिकों के सम्मान का प्रतीक है।', leftX + 16, yCursor + 58);
    ctx.fillText('2. कार्ड होने मात्र से किसी सेवा का लाभ स्वतः सुनिश्चित नहीं होता; सहायता संस्था की पात्रता', leftX + 16, yCursor + 84);
    ctx.fillText('   एवं उपलब्ध संसाधनों के अनुसार प्राथमिकता के आधार पर प्रदान की जाएगी।', leftX + 16, yCursor + 108);

    // Right column QR verification panel
    const qrX = 762;
    const qrY = 204;
    drawRoundedRect(ctx, qrX, qrY, 276, 326, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (qrImg) {
      ctx.drawImage(qrImg, qrX + 38, qrY + 20, 200, 200);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9a3412';
    ctx.font = '800 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ONLINE VERIFICATION', qrX + 138, qrY + 248);
    ctx.fillStyle = '#44403c';
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillText(cardDisplayNo, qrX + 138, qrY + 276);
    ctx.fillStyle = '#78716c';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('www.luvkushsevatrust.in', qrX + 138, qrY + 304);
    ctx.textAlign = 'left';

    // Bottom Address & Helpline Bar
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(0, 566, W, 114);
    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 17px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('कार्यालय: राइसपर, क्रिकेट स्टेडियम के पास, राजगीर – 803116, नालंदा, बिहार', 38, 606);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 17px "JetBrains Mono", monospace';
    ctx.fillText(`Helpline: +91 ${helpline}   |   Email: luvkushsevatrust@gmail.com   |   Reg: ${regNo}`, 38, 642);
  }

  ctx.restore();
  return canvas;
}

export async function renderSeniorRespectCardSheetCanvas(
  card: SeniorRespectCardFaceData,
  settings?: TrustSettings
): Promise<HTMLCanvasElement> {
  const [front, back] = await Promise.all([
    renderSeniorRespectCardCanvas(card, 'front', settings),
    renderSeniorRespectCardCanvas(card, 'back', settings),
  ]);

  const pad = 44;
  const gap = 56;
  const sheetW = front.width + pad * 2;
  const sheetH = front.height + back.height + pad * 2 + gap;

  const sheet = document.createElement('canvas');
  sheet.width = sheetW;
  sheet.height = sheetH;
  const ctx = sheet.getContext('2d')!;

  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(0, 0, sheetW, sheetH);

  ctx.drawImage(front, pad, pad);

  // Dashed cut / fold line between Front & Back
  const midY = pad + front.height + gap / 2;
  ctx.save();
  ctx.setLineDash([12, 8]);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, midY);
  ctx.lineTo(sheetW - pad, midY);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(sheetW / 2 - 190, midY - 14, 380, 28);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#b45309';
  ctx.font = '700 15px "Noto Sans Devanagari", sans-serif';
  ctx.fillText('✂ कटिंग एवं फोल्ड गाइड / FOLD & CUT LINE ✂', sheetW / 2, midY + 5);
  ctx.textAlign = 'left';

  ctx.drawImage(back, pad, pad + front.height + gap);
  return sheet;
}

export async function downloadSeniorRespectCardPng(
  card: SeniorRespectCardFaceData,
  settings?: TrustSettings
): Promise<boolean> {
  try {
    const sheet = await renderSeniorRespectCardSheetCanvas(card, settings);
    const dataUrl = sheet.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `LKST-Bujurg-Samman-Card-${(card.cardNumber || card.applicationNumber).replace(/[^A-Za-z0-9\-]/g, '_')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch (err) {
    console.error('Failed to export Senior Respect Card PNG:', err);
    return false;
  }
}

export async function downloadSeniorRespectCardPdf(
  card: SeniorRespectCardFaceData,
  settings?: TrustSettings
): Promise<boolean> {
  try {
    const [front, back] = await Promise.all([
      renderSeniorRespectCardCanvas(card, 'front', settings),
      renderSeniorRespectCardCanvas(card, 'back', settings),
    ]);

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = pdf.internal.pageSize.getWidth(); // 210mm
    const cardW = 166;
    const cardH = (cardW * front.height) / front.width; // ~104.5mm
    const x = (pageW - cardW) / 2;

    // Subtle header
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(13);
    pdf.setTextColor(154, 52, 18);
    pdf.text('LUV KUSH SEVA TRUST, RAJGIR (BIHAR) - SENIOR CITIZEN RESPECT CARD', pageW / 2, 16, {
      align: 'center',
    });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(120, 113, 108);
    pdf.text(
      `Card No: ${card.cardNumber || card.applicationNumber}  |  Holder: ${card.fullName}  |  Issue Date: ${formatDisplayDate(card.issueDate)}`,
      pageW / 2,
      22,
      { align: 'center' }
    );

    pdf.addImage(front.toDataURL('image/png', 1.0), 'PNG', x, 30, cardW, cardH);

    // Cut line
    const cutY = 30 + cardH + 10;
    pdf.setDrawColor(217, 119, 6);
    pdf.setLineDashPattern([3, 2], 0);
    pdf.line(18, cutY, pageW - 18, cutY);
    pdf.setLineDashPattern([], 0);

    pdf.addImage(back.toDataURL('image/png', 1.0), 'PNG', x, cutY + 10, cardW, cardH);

    pdf.setFontSize(8);
    pdf.setTextColor(120, 113, 108);
    pdf.text(
      'Official Digital Respect Card issued by Luv Kush Seva Trust, Rajgir, Bihar | Scan QR at www.luvkushsevatrust.in to verify',
      pageW / 2,
      286,
      { align: 'center' }
    );

    pdf.save(
      `LKST-Bujurg-Samman-Card-${(card.cardNumber || card.applicationNumber).replace(/[^A-Za-z0-9\-]/g, '_')}.pdf`
    );
    return true;
  } catch (err) {
    console.error('Failed to export Senior Respect Card PDF:', err);
    return false;
  }
}

export async function printSeniorRespectCardDirect(
  card: SeniorRespectCardFaceData,
  settings?: TrustSettings
): Promise<boolean> {
  try {
    const sheet = await renderSeniorRespectCardSheetCanvas(card, settings);
    const dataUrl = sheet.toDataURL('image/png', 1.0);

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return false;
    }

    const safeTitle = escapeHtml(`Bujurg Samman Card - ${card.cardNumber || card.applicationNumber}`);
    doc.open();
    doc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${safeTitle}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    body { margin: 0; padding: 0; background: #ffffff; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; font-family: sans-serif; }
    img { max-width: 176mm; width: 100%; height: auto; display: block; margin: 4mm auto; }
  </style>
</head>
<body>
  <img src="${dataUrl}" alt="${safeTitle}" />
</body>
</html>`);
    doc.close();

    await new Promise((r) => setTimeout(r, 350));
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (document.body.contains(iframe)) {
        document.body.removeChild(iframe);
      }
    }, 2000);
    return true;
  } catch (err) {
    console.error('Failed to print Senior Respect Card:', err);
    return false;
  }
}

function escapeCsvCell(val: unknown): string {
  let str = String(val ?? '').replace(/\r?\n/g, ' ').trim();
  // Neutralize spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Exports Excel-compatible UTF-8 BOM CSV Report (opens cleanly in Microsoft Excel with Hindi Devanagari intact).
 */
export function exportSeniorRespectExcelCsv(
  applications: SeniorRespectApplication[],
  serviceLogs: SeniorRespectServiceLog[]
) {
  const headers = [
    'Application No',
    'Card No',
    'Status',
    'Issue Date',
    'Full Name',
    'Father/Husband/Spouse Name',
    'DOB',
    'Age',
    'Gender',
    'Mobile',
    'Alternate Mobile',
    'Address',
    'Panchayat / Ward',
    'District',
    'State',
    'Family Contact Name',
    'Emergency Contact',
    'Special Assistance Needed',
    'Services Provided Count',
    'Admin Remarks',
    'Submitted At',
  ];

  const rows = applications.map((app) => {
    const srvCount = serviceLogs.filter((s) => s.applicationId === app.id).length;
    return [
      app.applicationNumber,
      app.cardNumber || '—',
      app.status,
      app.issueDate || '—',
      app.fullName,
      app.guardianName,
      app.dob,
      app.age,
      app.gender,
      app.mobile,
      app.alternateMobile || '',
      app.address,
      app.panchayatWard,
      app.district,
      app.state,
      app.familyContactName,
      app.emergencyContact,
      app.specialAssistance || '',
      srvCount,
      app.adminRemarks || app.rejectionReason || '',
      app.createdAt ? app.createdAt.split('T')[0] : '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `LKST-Bujurg-Samman-Card-Report-${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Exports a clean printable/shareable PDF Report of Senior Citizen Respect Card applications & services.
 */
export function exportSeniorRespectReportPdf(
  applications: SeniorRespectApplication[],
  serviceLogs: SeniorRespectServiceLog[],
  settings?: TrustSettings
) {
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();

  const total = applications.length;
  const approved = applications.filter((a) => a.status === 'Approved').length;
  const pending = applications.filter((a) => a.status === 'Pending').length;
  const rejected = applications.filter((a) => a.status === 'Rejected').length;

  // Header Banner
  pdf.setFillColor(154, 52, 18);
  pdf.rect(0, 0, pageW, 24, 'F');
  pdf.setFillColor(245, 158, 11);
  pdf.rect(0, 24, pageW, 2, 'F');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(14);
  pdf.setTextColor(255, 255, 255);
  pdf.text('LUV KUSH SEVA TRUST, RAJGIR (BIHAR) - SENIOR CITIZEN RESPECT CARD REPORT', 12, 11);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(254, 243, 199);
  pdf.text(
    `Reg. No: ${settings?.registrationNumber || 'BR/2026/1161821'}  |  Founder: Satyendra Kumar  |  Generated: ${new Date().toLocaleDateString('en-IN')}`,
    12,
    18
  );

  // Summary strip
  pdf.setFillColor(255, 251, 235);
  pdf.setDrawColor(245, 158, 11);
  pdf.roundedRect(12, 31, pageW - 24, 14, 2, 2, 'FD');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.5);
  pdf.setTextColor(120, 53, 15);
  pdf.text(
    `Total Applications: ${total}    |    Approved Cards: ${approved}    |    Pending: ${pending}    |    Rejected: ${rejected}    |    Care Services Logged: ${serviceLogs.length}`,
    18,
    40
  );

  // Table Headers
  const cols = [
    { label: 'App No.', x: 12, w: 36 },
    { label: 'Card No.', x: 48, w: 34 },
    { label: 'Senior Citizen Name', x: 82, w: 46 },
    { label: 'Age/Gen', x: 128, w: 18 },
    { label: 'Mobile', x: 146, w: 26 },
    { label: 'Panchayat / District', x: 172, w: 46 },
    { label: 'Status', x: 218, w: 22 },
    { label: 'Issue Date', x: 240, w: 24 },
    { label: 'Services', x: 264, w: 20 },
  ];

  let y = 52;
  const drawTableHeader = () => {
    pdf.setFillColor(194, 65, 12);
    pdf.rect(12, y, pageW - 24, 8, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    pdf.setTextColor(255, 255, 255);
    cols.forEach((c) => pdf.text(c.label, c.x + 1.5, y + 5.5));
    y += 10;
  };

  drawTableHeader();
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);

  applications.forEach((app, idx) => {
    if (y > pageH - 22) {
      pdf.addPage();
      y = 16;
      drawTableHeader();
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
    }

    if (idx % 2 === 1) {
      pdf.setFillColor(255, 251, 235);
      pdf.rect(12, y - 4.5, pageW - 24, 7.5, 'F');
    }

    const srvCount = serviceLogs.filter((s) => s.applicationId === app.id).length;
    pdf.setTextColor(28, 25, 23);
    const values = [
      app.applicationNumber,
      app.cardNumber || '-',
      app.fullName.slice(0, 26),
      `${app.age}/${app.gender.charAt(0)}`,
      app.mobile,
      `${app.panchayatWard}, ${app.district}`.slice(0, 26),
      app.status,
      formatDisplayDate(app.issueDate),
      String(srvCount),
    ];

    cols.forEach((c, ci) => {
      pdf.text(String(values[ci] || '-'), c.x + 1.5, y);
    });
    y += 7.5;
  });

  // Service Summary section if space or new page
  if (serviceLogs.length > 0) {
    if (y > pageH - 46) {
      pdf.addPage();
      y = 18;
    } else {
      y += 8;
    }
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10.5);
    pdf.setTextColor(154, 52, 18);
    pdf.text('Recent Assistance & Care Services Provided (Policy: Subject to Eligibility & Available Resources)', 12, y);
    y += 7;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(41, 37, 36);
    serviceLogs.slice(0, 15).forEach((s) => {
      if (y > pageH - 16) {
        pdf.addPage();
        y = 18;
      }
      const meta = SENIOR_RESPECT_SERVICES_META[s.serviceType];
      pdf.text(
        `${formatDisplayDate(s.serviceDate)}  |  ${s.cardNumber || '-'}  |  ${s.beneficiaryName}  |  ${meta?.en || s.serviceType}  |  ${s.details.slice(0, 65)}`,
        14,
        y
      );
      y += 6;
    });
  }

  pdf.save(`LKST-Bujurg-Samman-Report-${new Date().toISOString().split('T')[0]}.pdf`);
}
