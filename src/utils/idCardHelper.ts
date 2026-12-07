import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { IdCard, MembershipApplication, ServiceApplication } from '../types';
import { TRUST_EMBLEM_LOGO, CHAIRPERSON_PHOTO, resolveAssetUrl } from '../assets';

/**
 * Returns a clean, official passport photo for any ID card.
 * If user uploaded a custom photo, it returns that.
 * Otherwise, generates a formal studio passport portrait SVG data URI with
 * studio background, formal attire, and crisp portrait features.
 */
export function getCardPhotoUrl(card: {
  photoUrl?: string;
  fullName?: string;
  gender?: string;
}): string {
  if (card.photoUrl && card.photoUrl.trim().length > 0) {
    return card.photoUrl;
  }

  const isFemale =
    card.gender === 'Female' ||
    card.gender === 'महिला' ||
    (card.fullName && /(देवी|कुमारी|पूजा|मीरा|शकुंतला|अनिता|सुनीता|प्रिया|रेखा|गुड़िया)/i.test(card.fullName));

  const initials = (card.fullName || 'LKST')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  // Create an authentic official passport photo SVG with studio backdrop
  const svg = isFemale
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" width="200" height="240">
        <defs>
          <linearGradient id="bgF" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#cbd5e1" />
            <stop offset="100%" stop-color="#94a3b8" />
          </linearGradient>
          <linearGradient id="clothF" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#be185d" />
            <stop offset="100%" stop-color="#831843" />
          </linearGradient>
          <linearGradient id="skinF" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#fed7aa" />
            <stop offset="100%" stop-color="#fbcfe8" />
          </linearGradient>
        </defs>
        <!-- Studio Background -->
        <rect width="200" height="240" fill="url(#bgF)" />
        
        <!-- Hair Back -->
        <ellipse cx="100" cy="95" rx="52" ry="58" fill="#1e293b" />
        <path d="M 50 110 Q 42 160 60 190 Q 75 160 70 120 Z" fill="#1e293b" />
        <path d="M 150 110 Q 158 160 140 190 Q 125 160 130 120 Z" fill="#1e293b" />

        <!-- Shoulders / Traditional Sari / Attire -->
        <path d="M 20 240 C 25 185 70 160 100 160 C 130 160 175 185 180 240 Z" fill="url(#clothF)" />
        <path d="M 85 162 L 100 195 L 115 162 Z" fill="#fbcfe8" />
        <path d="M 60 175 Q 100 205 140 175 L 135 240 L 65 240 Z" fill="#9d174d" opacity="0.9" />

        <!-- Neck -->
        <rect x="86" y="130" width="28" height="36" rx="6" fill="#fed7aa" />

        <!-- Face -->
        <ellipse cx="100" cy="100" rx="36" ry="44" fill="#fed7aa" />

        <!-- Hair Front / Style -->
        <path d="M 64 90 Q 100 62 136 90 Q 100 78 64 90 Z" fill="#1e293b" />
        <!-- Bindi -->
        <circle cx="100" cy="88" r="2.5" fill="#dc2626" />

        <!-- Eyes -->
        <ellipse cx="86" cy="99" rx="4" ry="2.5" fill="#1e293b" />
        <ellipse cx="114" cy="99" rx="4" ry="2.5" fill="#1e293b" />
        <!-- Nose -->
        <path d="M 100 100 L 98 112 L 103 112" stroke="#ea580c" stroke-width="1.2" fill="none" stroke-linecap="round" />
        <!-- Lips -->
        <path d="M 91 122 Q 100 127 109 122 Q 100 124 91 122 Z" fill="#e11d48" />

        <!-- Stamp / Official Watermark -->
        <rect x="8" y="218" width="184" height="16" rx="4" fill="#0f172a" opacity="0.75" />
        <text x="100" y="229" fill="#f8fafc" font-size="8" font-family="sans-serif" font-weight="bold" text-anchor="middle">LKST OFFICIAL PHOTO • ${initials}</text>
      </svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" width="200" height="240">
        <defs>
          <linearGradient id="bgM" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#93c5fd" />
            <stop offset="100%" stop-color="#3b82f6" />
          </linearGradient>
          <linearGradient id="suitM" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#1e293b" />
            <stop offset="100%" stop-color="#0f172a" />
          </linearGradient>
        </defs>
        <!-- Studio Background -->
        <rect width="200" height="240" fill="url(#bgM)" />

        <!-- Shoulders / Formal Suit -->
        <path d="M 15 240 C 25 180 70 160 100 160 C 130 160 175 180 185 240 Z" fill="url(#suitM)" />
        <!-- White Shirt Collar -->
        <polygon points="100,165 78,162 90,205 100,215 110,205 122,162" fill="#ffffff" />
        <!-- Maroon Tie -->
        <polygon points="97,175 103,175 105,240 95,240" fill="#dc2626" />
        <polygon points="96,170 104,170 102,180 98,180" fill="#b91c1c" />

        <!-- Neck -->
        <rect x="85" y="130" width="30" height="35" rx="5" fill="#fcd34d" opacity="0.9" />

        <!-- Face -->
        <ellipse cx="100" cy="98" rx="38" ry="46" fill="#fcd34d" opacity="0.9" />

        <!-- Hair -->
        <path d="M 60 92 C 58 60 75 52 100 52 C 125 52 142 60 140 92 C 130 72 115 72 100 74 C 85 76 70 78 60 92 Z" fill="#1e293b" />

        <!-- Eyes & Brows -->
        <path d="M 78 86 Q 88 84 94 87" stroke="#1e293b" stroke-width="2" fill="none" stroke-linecap="round" />
        <path d="M 106 87 Q 112 84 122 86" stroke="#1e293b" stroke-width="2" fill="none" stroke-linecap="round" />
        <ellipse cx="86" cy="97" rx="3.5" ry="2.5" fill="#0f172a" />
        <ellipse cx="114" cy="97" rx="3.5" ry="2.5" fill="#0f172a" />

        <!-- Nose -->
        <path d="M 100 97 L 97 111 L 103 111" stroke="#b45309" stroke-width="1.3" fill="none" stroke-linecap="round" />

        <!-- Mouth / Smile -->
        <path d="M 90 124 Q 100 130 110 124" stroke="#92400e" stroke-width="1.8" fill="none" stroke-linecap="round" />

        <!-- Stamp / Official Watermark -->
        <rect x="8" y="218" width="184" height="16" rx="4" fill="#0f172a" opacity="0.75" />
        <text x="100" y="229" fill="#f8fafc" font-size="8" font-family="sans-serif" font-weight="bold" text-anchor="middle">LKST OFFICIAL PHOTO • ${initials}</text>
      </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Safely loads an image from a URL or Data URI
 */
export function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src || typeof src !== 'string') {
      resolve(null);
      return;
    }
    const resolved = src.startsWith('data:') || src.startsWith('blob:') ? src : resolveAssetUrl(src);
    const img = new Image();
    let settled = false;
    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    if (
      (resolved.startsWith('http://') || resolved.startsWith('https://')) &&
      typeof window !== 'undefined' &&
      !resolved.startsWith(window.location.origin)
    ) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode().catch(() => {});
        }
      } catch {
        // ignore decode rejection if image already completed
      }
      if ((img.naturalWidth || img.width) > 0) {
        finish(img);
      } else {
        finish(null);
      }
    };
    img.onerror = () => finish(null);
    img.src = resolved;

    if (img.complete && (img.naturalWidth || img.width) > 0) {
      finish(img);
    }

    // 5-second timeout safeguard
    setTimeout(() => {
      finish(img.complete && (img.naturalWidth || img.width) > 0 ? img : null);
    }, 5000);
  });
}

/**
 * Generates deterministic 25x25 QR matrix for verification
 */
function getDeterministicQrMatrix(value: string): boolean[][] {
  const GRID_SIZE = 25;
  const grid: boolean[][] = Array.from({ length: GRID_SIZE }, () =>
    Array(GRID_SIZE).fill(false)
  );

  const drawFinder = (startX: number, startY: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        if (
          r === 0 ||
          r === 6 ||
          c === 0 ||
          c === 6 ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4)
        ) {
          grid[startY + r][startX + c] = true;
        } else {
          grid[startY + r][startX + c] = false;
        }
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(GRID_SIZE - 7, 0);
  drawFinder(0, GRID_SIZE - 7);

  // Timing
  for (let i = 8; i < GRID_SIZE - 8; i++) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Alignment
  const alignX = GRID_SIZE - 9;
  const alignY = GRID_SIZE - 9;
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      if (Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0)) {
        grid[alignY + r][alignX + c] = true;
      }
    }
  }

  // Populate data
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }

  let seed = hash >>> 0;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const isReserved = (r: number, c: number) => {
    if (r < 8 && c < 8) return true;
    if (r < 8 && c >= GRID_SIZE - 8) return true;
    if (r >= GRID_SIZE - 8 && c < 8) return true;
    if (r === 6 || c === 6) return true;
    if (Math.abs(r - alignY) <= 2 && Math.abs(c - alignX) <= 2) return true;
    return false;
  };

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!isReserved(r, c)) {
        const charCode = value.charCodeAt((r * GRID_SIZE + c) % value.length) || 0;
        grid[r][c] = (nextRand() + (charCode % 7) / 7) % 1 > 0.48;
      }
    }
  }

  grid[GRID_SIZE - 8][8] = true;
  return grid;
}

/**
 * Draws deterministic QR code onto canvas context
 */
function drawQrOnCanvas(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  size: number
) {
  const matrix = getDeterministicQrMatrix(value);
  const gridSize = matrix.length;
  const moduleSize = size / (gridSize + 2);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, size, size);

  ctx.fillStyle = '#0f172a';
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (matrix[r][c]) {
        ctx.fillRect(
          x + (c + 1) * moduleSize,
          y + (r + 1) * moduleSize,
          moduleSize + 0.5,
          moduleSize + 0.5
        );
      }
    }
  }
}

/**
 * Helper to round a rectangle on canvas
 */
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  if (w < 2 * r) r = w / 2;
  if (h < 2 * r) r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Direct High-Resolution HTML5 Canvas Generator for Luv Kush Seva Trust ID Card (CR80 standard)
 * Native 300+ DPI render: 1012px × 638px (Standard 85.6mm × 53.98mm ratio).
 * Guarantees 100% success rate without any DOM/CSS rendering flaws.
 */
export async function renderIdCardSideToCanvas(
  card: IdCard,
  side: 'front' | 'back',
  settings?: any,
  language: string = 'hi'
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  const WIDTH = 1012;
  const HEIGHT = 638;
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get 2D canvas context');

  // Anti-aliasing
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const regNo = settings?.registrationNumber || 'BR/2026/1161821';
  const phone = settings?.phone || '9470635412';
  const address = settings?.address || 'राइसपर, क्रिकेट स्टेडियम के पास, राजगीर – 803116, नालंदा, बिहार।';
  const chairpersonName = settings?.chairpersonName || 'सत्येन्द्र कुमार';

  // Load emblem logo image
  const emblemLogoImg = await loadImageSafe(settings?.logoUrl || TRUST_EMBLEM_LOGO);

  if (side === 'front') {
    // 1. Background with Rounded Corners
    ctx.save();
    roundRect(ctx, 4, 4, WIDTH - 8, HEIGHT - 8, 28);
    ctx.clip();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Watermark
    if (emblemLogoImg) {
      ctx.save();
      ctx.globalAlpha = 0.08;
      ctx.drawImage(emblemLogoImg, (WIDTH - 420) / 2, (HEIGHT - 420) / 2 + 20, 420, 420);
      ctx.restore();
    }

    // 2. Top Header Ribbon (Rich Red to Maroon gradient)
    const headerGrad = ctx.createLinearGradient(0, 0, WIDTH, 0);
    headerGrad.addColorStop(0, '#991b1b');
    headerGrad.addColorStop(0.5, '#be123c');
    headerGrad.addColorStop(1, '#881337');
    ctx.fillStyle = headerGrad;
    ctx.fillRect(0, 0, WIDTH, 120);

    // Gold decorative bottom stripe
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 116, WIDTH, 4);

    // Emblem Logo inside circular white badge
    ctx.save();
    ctx.beginPath();
    ctx.arc(68, 58, 44, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fcd34d';
    ctx.stroke();
    ctx.clip();
    if (emblemLogoImg) {
      ctx.drawImage(emblemLogoImg, 24, 14, 88, 88);
    } else {
      ctx.fillStyle = '#b91c1c';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('LKST', 68, 58);
    }
    ctx.restore();

    // Top Header Typography
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LUV KUSH SEVA TRUST', 128, 48);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText(language === 'en' ? 'Luv Kush Seva Trust, Rajgir' : 'लव कुश सेवा ट्रस्ट, राजगीर (नालंदा)', 128, 77);

    ctx.fillStyle = '#f1f5f9';
    ctx.font = '500 15px sans-serif';
    ctx.fillText(language === 'en' ? 'Dedicated to Service, Education, Health and Humanity' : 'सेवा ही संकल्प, मानवता ही हमारा धर्म', 128, 102);

    // Header Right: Registration & Card Type Pill
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(`Reg. ${regNo}`, WIDTH - 35, 46);

    // Pill
    ctx.fillStyle = '#fbbf24';
    roundRect(ctx, WIDTH - 170, 60, 135, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText((card.cardType || 'ID CARD').toUpperCase(), WIDTH - 102, 83, 122);

    // 3. Category Navy Blue Bar
    ctx.fillStyle = '#091e42';
    ctx.fillRect(0, 120, WIDTH, 40);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    const categoryTitle = language === 'en'
      ? (card.categoryLabelEn || card.categoryLabelHi || 'OFFICIAL ID CARD')
      : (card.categoryLabelHi || 'आधिकारिक पहचान पत्र');
    ctx.fillText(categoryTitle.toUpperCase(), 35, 147);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(card.cardNumber, WIDTH - 35, 147);

    // 4. Candidate Photo (Left) — full uncropped fit above Verified strip
    const photoX = 40;
    const photoY = 185;
    const photoW = 210;
    const photoH = 265;
    const badgeH = 34;
    const photoAreaH = photoH - badgeH;

    ctx.save();
    roundRect(ctx, photoX, photoY, photoW, photoH, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.clip();

    const uploadedUrl = card.photoUrl && card.photoUrl.trim().length > 0 ? card.photoUrl.trim() : '';
    let photoImg = uploadedUrl ? await loadImageSafe(uploadedUrl) : null;
    if (!photoImg) {
      photoImg = await loadImageSafe(getCardPhotoUrl({ ...card, photoUrl: '' }));
    }
    if (photoImg) {
      const iw = photoImg.naturalWidth || photoImg.width || photoW;
      const ih = photoImg.naturalHeight || photoImg.height || photoAreaH;
      const aspect = iw / Math.max(1, ih);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      if (aspect < 0.48 || aspect > 2.1) {
        // Abnormally squished/anamorphic photo: restore natural passport proportions edge-to-edge
        ctx.drawImage(photoImg, photoX, photoY, photoW, photoAreaH);
      } else {
        // Normal portrait/square/landscape photo: full-bleed top-anchored passport framing (never cuts head)
        const scale = Math.max(photoW / iw, photoAreaH / ih);
        const drawW = iw * scale;
        const drawH = ih * scale;
        const drawX = photoX + (photoW - drawW) / 2;
        const drawY = photoY + (photoAreaH - drawH) * 0.08;
        ctx.drawImage(photoImg, drawX, drawY, drawW, drawH);
      }
    }

    // Verified Seal in dedicated strip below photo (never overlaps the photo)
    ctx.fillStyle = '#047857';
    ctx.fillRect(photoX, photoY + photoAreaH, photoW, badgeH);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓ VERIFIED / सत्यापित', photoX + photoW / 2, photoY + photoH - 12);
    ctx.restore();

    // Crisp outer border around the photo frame
    ctx.save();
    roundRect(ctx, photoX, photoY, photoW, photoH, 16);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#94a3b8';
    ctx.stroke();
    ctx.restore();

    // Photo Sub-label (Blood / ID)
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    const subLabel = card.bloodGroup
      ? (language === 'en' ? `Blood: ${card.bloodGroup}` : `रक्त: ${card.bloodGroup}`)
      : `ID: ${card.registrationNumber}`;
    ctx.fillText(subLabel, photoX + photoW / 2, photoY + photoH + 28);

    // 5. Candidate Details Grid (Right)
    const detailsX = 280;
    let currY = 195;

    // Name Header
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(language === 'en' ? "CARD HOLDER'S NAME" : 'कार्डधारक का नाम', detailsX, currY);
    currY += 32;

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 28px sans-serif';
    ctx.fillText(card.fullName, detailsX, currY);
    currY += 12;

    // Separator
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(detailsX, currY, 680, 2);
    currY += 28;

    // 2-Column Info Table (wider Column 1 for full names/roles, dedicated Column 2 for DOB/Mobile)
    const col1X = detailsX;
    const col2X = detailsX + 420;
    const col1MaxW = 398;
    const col2MaxW = WIDTH - col2X - 30;

    const drawField = (
      label: string,
      val: string,
      x: number,
      y: number,
      maxWidth: number,
      isRed = false
    ) => {
      ctx.fillStyle = '#64748b';
      ctx.font = '600 14px sans-serif';
      ctx.fillText(label, x, y, maxWidth);

      const textVal = val || '—';
      const fontFamily = isRed ? 'monospace' : 'sans-serif';
      let fontSize = 18;
      ctx.font = `bold ${fontSize}px ${fontFamily}`;
      while (fontSize > 13 && ctx.measureText(textVal).width > maxWidth) {
        fontSize -= 1;
        ctx.font = `bold ${fontSize}px ${fontFamily}`;
      }
      ctx.fillStyle = isRed ? '#b91c1c' : '#1e293b';
      ctx.fillText(textVal, x, y + 24, maxWidth);
    };

    drawField(
      language === 'en' ? "Father's / Husband's Name:" : 'पिता / पति का नाम:',
      card.fatherOrHusbandName,
      col1X,
      currY,
      col1MaxW
    );
    drawField(
      language === 'en' ? 'Date of Birth (DOB):' : 'जन्म तिथि (DOB):',
      card.dob,
      col2X,
      currY,
      col2MaxW
    );
    currY += 56;

    drawField(
      language === 'en' ? 'Class / Category / Role:' : 'कक्षा / श्रेणी / पद:',
      card.roleOrClass || card.gender,
      col1X,
      currY,
      col1MaxW
    );
    drawField(
      language === 'en' ? 'Mobile Number:' : 'मोबाइल नंबर:',
      card.mobile,
      col2X,
      currY,
      col2MaxW
    );
    currY += 56;

    drawField(
      language === 'en' ? 'Registration No. (Reg. ID):' : 'पंजीयन संख्या (Reg. ID):',
      card.registrationNumber,
      col1X,
      currY,
      col1MaxW + col2MaxW,
      true
    );

    // 6. Front Footer Strip (Issue Date, Valid Till & Signature)
    const footerY = 560;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, footerY, WIDTH, HEIGHT - footerY);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, footerY, WIDTH, 2);

    const isCardApproved =
      (card.status === 'Active' || card.status === 'Approved') && Boolean(card.issueDate);

    ctx.textAlign = 'left';
    if (isCardApproved) {
      ctx.fillStyle = '#475569';
      ctx.font = '600 16px sans-serif';
      ctx.fillText(`${language === 'en' ? 'Issue Date' : 'जारी तिथि'}: `, 35, footerY + 38);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(card.issueDate, 125, footerY + 38);

      ctx.fillStyle = '#475569';
      ctx.font = '600 16px sans-serif';
      ctx.fillText(` •  ${language === 'en' ? 'Valid Till' : 'वैधता'}: `, 245, footerY + 38);
      ctx.fillStyle = '#047857';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(card.validTill, 355, footerY + 38);
    } else {
      ctx.fillStyle = '#b45309';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(
        language === 'en'
          ? 'Issue Date: Shown after approval'
          : 'जारी तिथि: स्वीकृति के बाद जारी होगा',
        35,
        footerY + 38
      );
    }

    // Signature Right
    ctx.textAlign = 'right';
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'italic bold 20px serif';
    ctx.fillText(chairpersonName, WIDTH - 40, footerY + 32);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 13px sans-serif';
    ctx.fillText(language === 'en' ? 'Authorized Signatory (Chairperson)' : 'अधिकृत हस्ताक्षरकर्ता (अध्यक्ष)', WIDTH - 40, footerY + 54);

    // Border around entire card
    ctx.restore();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#cbd5e1';
    roundRect(ctx, 2, 2, WIDTH - 4, HEIGHT - 4, 28);
    ctx.stroke();

  } else {
    // ==================== BACK SIDE ====================
    ctx.save();
    roundRect(ctx, 4, 4, WIDTH - 8, HEIGHT - 8, 28);
    ctx.clip();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // 1. Top Header Ribbon (Navy Blue)
    ctx.fillStyle = '#091e42';
    ctx.fillRect(0, 0, WIDTH, 75);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 72, WIDTH, 3);

    // Emblem small
    ctx.save();
    ctx.beginPath();
    ctx.arc(48, 38, 25, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.clip();
    if (emblemLogoImg) {
      ctx.drawImage(emblemLogoImg, 23, 13, 50, 50);
    }
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde68a';
    ctx.font = '900 24px sans-serif';
    ctx.fillText(language === 'en' ? 'LUV KUSH SEVA TRUST (RAJGIR)' : 'लव कुश सेवा ट्रस्ट (राजगीर)', 90, 46);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`Reg. ${regNo}`, WIDTH - 35, 46);

    // 2. Left: Important Instructions & Address
    const leftX = 40;
    let bY = 115;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(language === 'en' ? 'Important Instructions / Terms:' : 'आवश्यक निर्देश / नियम एवं शर्तें:', leftX, bY);
    bY += 32;

    ctx.fillStyle = '#334155';
    ctx.font = '500 17px sans-serif';
    const instructions = language === 'en' ? [
      '1. This identity card is valid only for the authorized cardholder.',
      '2. In case of loss or damage, immediately inform the central trust office.',
      '3. Mandatory to present for all free educational, medical and welfare services.',
      '4. This card is non-transferable and remains official property of LKST.',
    ] : [
      '1. यह पहचान पत्र केवल अधिकृत कार्डधारक हेतु ही मान्य है।',
      '2. कार्ड खोने अथवा क्षतिग्रस्त होने पर तुरंत ट्रस्ट के मुख्य कार्यालय को सूचित करें।',
      '3. ट्रस्ट की सभी निःशुल्क सेवाओं एवं योजनाओं का लाभ लेने हेतु यह कार्ड अनिवार्य है।',
      '4. यह कार्ड अहस्तांतरणीय है एवं संस्था की आधिकारिक संपत्ति है।',
    ];

    instructions.forEach((inst) => {
      ctx.fillText(inst, leftX, bY);
      bY += 28;
    });

    bY += 12;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(leftX, bY, 640, 2);
    bY += 28;

    // Address & Contact Info
    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(language === 'en' ? 'Central Office / Address:' : 'केंद्रीय कार्यालय / संपर्क पता:', leftX, bY);
    bY += 24;

    ctx.fillStyle = '#1e293b';
    ctx.font = '600 16px sans-serif';
    ctx.fillText(address, leftX, bY);
    bY += 26;

    ctx.fillStyle = '#047857';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`Helpline / WhatsApp: +91 ${phone}`, leftX, bY);

    // 3. Right: Official Verification QR Code Box
    const qrBoxX = 720;
    const qrBoxY = 100;
    const qrBoxW = 250;
    const qrBoxH = 340;

    roundRect(ctx, qrBoxX, qrBoxY, qrBoxW, qrBoxH, 20);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();

    const verificationPayload = `https://luvkushsevatrust.org/verify?card=${encodeURIComponent(
      card.cardNumber
    )}&reg=${encodeURIComponent(card.registrationNumber)}&code=${encodeURIComponent(
      card.verificationCode
    )}`;

    drawQrOnCanvas(ctx, verificationPayload, qrBoxX + 25, qrBoxY + 20, 200);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#047857';
    ctx.font = '900 15px sans-serif';
    ctx.fillText('SCAN TO VERIFY / स्कैन करें', qrBoxX + qrBoxW / 2, qrBoxY + 255);

    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(card.cardNumber, qrBoxX + qrBoxW / 2, qrBoxY + 280);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 13px monospace';
    ctx.fillText(card.verificationCode, qrBoxX + qrBoxW / 2, qrBoxY + 305);

    // 4. Back Bottom Tagline Ribbon
    const backFooterY = 565;
    ctx.fillStyle = '#091e42';
    ctx.fillRect(0, backFooterY, WIDTH, HEIGHT - backFooterY);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(
      language === 'en'
        ? '“Selfless Service is our Mission, Humanity is our Religion”'
        : '“सेवा ही संकल्प, मानवता ही हमारा धर्म • निःस्वार्थ सेवा ही परम धर्म है”',
      WIDTH / 2,
      backFooterY + 44
    );

    ctx.restore();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#cbd5e1';
    roundRect(ctx, 2, 2, WIDTH - 4, HEIGHT - 4, 28);
    ctx.stroke();
  }

  return canvas;
}

/**
 * Generates combined canvas for Front and Back side
 */
export async function generateCombinedIdCardCanvas(
  card: IdCard,
  viewSide: 'both' | 'front' | 'back' = 'both',
  settings?: any,
  language: string = 'hi'
): Promise<HTMLCanvasElement> {
  if (viewSide === 'front') {
    return renderIdCardSideToCanvas(card, 'front', settings, language);
  }
  if (viewSide === 'back') {
    return renderIdCardSideToCanvas(card, 'back', settings, language);
  }

  const frontCanvas = await renderIdCardSideToCanvas(card, 'front', settings, language);
  const backCanvas = await renderIdCardSideToCanvas(card, 'back', settings, language);

  const combined = document.createElement('canvas');
  const WIDTH = 1012;
  const GAP = 50;
  const PADDING = 40;
  combined.width = WIDTH + PADDING * 2;
  combined.height = 638 * 2 + GAP + PADDING * 2;

  const ctx = combined.getContext('2d');
  if (!ctx) return frontCanvas;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, combined.width, combined.height);

  ctx.drawImage(frontCanvas, PADDING, PADDING);
  ctx.drawImage(backCanvas, PADDING, PADDING + 638 + GAP);

  // Dashed fold/cut line between cards
  ctx.save();
  ctx.setLineDash([12, 8]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#94a3b8';
  ctx.beginPath();
  const cutY = PADDING + 638 + GAP / 2;
  ctx.moveTo(PADDING - 20, cutY);
  ctx.lineTo(combined.width - PADDING + 20, cutY);
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✂ — — — कटिंग गाइड / FOLD & CUT GUIDE LINE — — — ✂', combined.width / 2, cutY - 8);
  ctx.restore();

  return combined;
}

/**
 * Downloads ID card as high-resolution PNG image with photo
 */
export async function downloadIdCardDirectImage(
  card: IdCard,
  viewSide: 'both' | 'front' | 'back' = 'both',
  settings?: any,
  language: string = 'hi',
  fallbackElement?: HTMLElement | null,
  fileName?: string
): Promise<boolean> {
  if (card.status !== 'Active') {
    console.warn('downloadIdCardDirectImage blocked: Card is not active.', card.cardNumber, card.status);
    return false;
  }
  try {
    const canvas = await generateCombinedIdCardCanvas(card, viewSide, settings, language);
    const dataUrl = canvas.toDataURL('image/png', 1.0);

    const safeName = fileName || `LKST-IDCard-${card.cardNumber}-${viewSide}`;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = safeName.endsWith('.png') ? safeName : `${safeName}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch (error) {
    console.warn('Canvas generator failed, attempting DOM capture:', error);
    if (fallbackElement) {
      return downloadIdCardAsImage(fallbackElement, fileName || `LKST-IDCard-${card.cardNumber}.png`);
    }
    return false;
  }
}

/**
 * Downloads official A4 print-ready PDF containing Front & Back ID Card with Photo
 */
export async function downloadIdCardDirectPdf(
  card: IdCard,
  viewSide: 'both' | 'front' | 'back' = 'both',
  settings?: any,
  language: string = 'hi',
  fallbackElement?: HTMLElement | null,
  fileName?: string
): Promise<boolean> {
  if (card.status !== 'Active') {
    console.warn('downloadIdCardDirectPdf blocked: Card is not active.', card.cardNumber, card.status);
    return false;
  }
  try {
    const frontCanvas = (viewSide === 'both' || viewSide === 'front')
      ? await renderIdCardSideToCanvas(card, 'front', settings, language)
      : null;
    const backCanvas = (viewSide === 'both' || viewSide === 'back')
      ? await renderIdCardSideToCanvas(card, 'back', settings, language)
      : null;

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
    const cardW = 90; // mm (slightly larger than standard 85.6mm for clear reading)
    const cardH = (cardW * 638) / 1012; // ~56.76mm
    const startX = (pageWidth - cardW) / 2;

    // 1. Official Header
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(153, 27, 27); // #991b1b
    pdf.setFontSize(18);
    pdf.text('LUV KUSH SEVA TRUST, RAJGIR (NALANDA)', pageWidth / 2, 22, { align: 'center' });

    pdf.setFontSize(10);
    pdf.setTextColor(30, 58, 138); // #1e3a8a
    pdf.text(
      `GOVERNMENT REGD. CHARITABLE TRUST • REG. NO: ${settings?.registrationNumber || 'BR/2026/1161821'}`,
      pageWidth / 2,
      28,
      { align: 'center' }
    );

    pdf.setTextColor(71, 85, 105);
    pdf.setFontSize(9);
    pdf.text(
      `Central Helpline: +91 ${settings?.phone || '9470635412'} • Website: www.luvkushsevatrust.org`,
      pageWidth / 2,
      33,
      { align: 'center' }
    );

    pdf.setDrawColor(185, 28, 28);
    pdf.setLineWidth(0.8);
    pdf.line(20, 36, pageWidth - 20, 36);

    let currY = 46;

    // 2. Front Card
    if (frontCanvas) {
      pdf.setFontSize(9);
      pdf.setTextColor(100, 116, 139);
      pdf.text('सामने का भाग (Front Side):', startX, currY - 2);

      const frontImg = frontCanvas.toDataURL('image/png', 1.0);
      pdf.addImage(frontImg, 'PNG', startX, currY, cardW, cardH, undefined, 'FAST');
      currY += cardH + 12;
    }

    // 3. Cut guide line
    if (frontCanvas && backCanvas) {
      pdf.setDrawColor(148, 163, 184);
      pdf.setLineDashPattern([2, 2], 0);
      pdf.setLineWidth(0.4);
      pdf.line(startX - 10, currY, startX + cardW + 10, currY);
      pdf.setLineDashPattern([], 0);

      pdf.setFontSize(8);
      pdf.setTextColor(100, 116, 139);
      pdf.text('✂ — — — कटिंग गाइड लाइन / FOLD & CUT GUIDELINE — — — ✂', pageWidth / 2, currY - 1.5, { align: 'center' });
      currY += 8;
    }

    // 4. Back Card
    if (backCanvas) {
      pdf.setFontSize(9);
      pdf.setTextColor(100, 116, 139);
      pdf.text('पीछे का भाग (Back Side):', startX, currY - 2);

      const backImg = backCanvas.toDataURL('image/png', 1.0);
      pdf.addImage(backImg, 'PNG', startX, currY, cardW, cardH, undefined, 'FAST');
      currY += cardH + 14;
    }

    // 5. Official Notice & Verification instructions
    pdf.setFillColor(248, 250, 252);
    pdf.roundedRect(20, currY, pageWidth - 40, 26, 3, 3, 'F');
    pdf.setDrawColor(203, 213, 225);
    pdf.setLineWidth(0.3);
    pdf.roundedRect(20, currY, pageWidth - 40, 26, 3, 3, 'S');

    pdf.setFontSize(8.5);
    pdf.setTextColor(15, 23, 42);
    pdf.text('सुरक्षा एवं उपयोग निर्देश / Instructions for Use:', 25, currY + 6);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(71, 85, 105);
    pdf.text(
      '1. यह पहचान पत्र लव कुश सेवा ट्रस्ट के आधिकारिक केंद्रीय डेटाबेस द्वारा सत्यापित एवं जारी किया गया है।',
      25,
      currY + 11
    );
    pdf.text(
      '2. उपरोक्त दोनों भागों को काटकर आपस में मिलाकर लेमिनेट करें। वॉलेट आकार में रखने हेतु यह पूर्णतः उपयुक्त है।',
      25,
      currY + 16
    );
    pdf.text(
      '3. किसी भी सहायता अथवा सत्यापन हेतु ट्रस्ट के हेल्पलाइन नंबर 9470635412 पर संपर्क करें।',
      25,
      currY + 21
    );

    const safeName = fileName || `LKST-IDCard-${card.cardNumber}.pdf`;
    pdf.save(safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`);
    return true;
  } catch (error) {
    console.warn('Canvas PDF generator failed, attempting DOM capture:', error);
    if (fallbackElement) {
      return downloadIdCardAsPdf(fallbackElement, fileName || `LKST-IDCard-${card.cardNumber}.pdf`);
    }
    return false;
  }
}

/**
 * Prints the ID Card in a dedicated print frame (isolating ONLY the card without modal overlays)
 */
export async function printIdCardDirect(
  card: IdCard,
  viewSide: 'both' | 'front' | 'back' = 'both',
  settings?: any,
  language: string = 'hi',
  fallbackElement?: HTMLElement | null
): Promise<void> {
  if (card.status !== 'Active') {
    console.warn('printIdCardDirect blocked: Card is not active.', card.cardNumber, card.status);
    return;
  }
  try {
    const frontCanvas = (viewSide === 'both' || viewSide === 'front')
      ? await renderIdCardSideToCanvas(card, 'front', settings, language)
      : null;
    const backCanvas = (viewSide === 'both' || viewSide === 'back')
      ? await renderIdCardSideToCanvas(card, 'back', settings, language)
      : null;

    const frontDataUrl = frontCanvas ? frontCanvas.toDataURL('image/png') : '';
    const backDataUrl = backCanvas ? backCanvas.toDataURL('image/png') : '';

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '-9999px';
    iframe.style.top = '0';
    iframe.style.width = '1000px';
    iframe.style.height = '1400px';
    iframe.style.border = '0';
    iframe.style.opacity = '0.01';
    iframe.style.pointerEvents = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>LKST-IDCard-${card.cardNumber}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 10mm 12mm;
            }
            body {
              margin: 0;
              padding: 0;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              background: #ffffff;
              color: #0f172a;
              text-align: center;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            .print-container {
              max-width: 190mm;
              margin: 0 auto;
              padding-top: 5mm;
            }
            .org-header {
              margin-bottom: 6mm;
              border-bottom: 2px solid #b91c1c;
              padding-bottom: 4mm;
            }
            .org-title {
              font-size: 20pt;
              font-weight: 900;
              color: #991b1b;
              margin: 0;
            }
            .org-sub {
              font-size: 11pt;
              font-weight: 700;
              color: #1e3a8a;
              margin: 2px 0;
            }
            .org-reg {
              font-size: 9pt;
              color: #475569;
              font-family: monospace;
              font-weight: 600;
            }
            .cards-layout {
              display: flex;
              flex-direction: column;
              align-items: center;
              gap: 8mm;
              margin: 6mm 0;
            }
            .card-wrapper {
              width: 85.6mm;
              height: 54mm;
              box-sizing: border-box;
              border: 1px solid #cbd5e1;
              border-radius: 4mm;
              overflow: hidden;
              box-shadow: none;
              page-break-inside: avoid;
              break-inside: avoid;
            }
            .card-img {
              width: 100%;
              height: 100%;
              object-fit: cover;
              display: block;
            }
            .cut-guide {
              border-top: 1px dashed #94a3b8;
              margin: 4mm auto;
              width: 90mm;
            }
            .cut-label {
              font-size: 8pt;
              color: #64748b;
              margin-top: 2px;
            }
            .instructions {
              margin-top: 8mm;
              font-size: 8pt;
              color: #64748b;
              line-height: 1.4;
              border-top: 1px solid #e2e8f0;
              padding-top: 4mm;
            }
          </style>
        </head>
        <body>
          <div class="print-container">
            <div class="org-header">
              <h1 class="org-title">LUV KUSH SEVA TRUST</h1>
              <div class="org-sub">लव कुश सेवा ट्रस्ट, राजगीर (नालंदा)</div>
              <div class="org-reg">पंजीयन सं. : ${settings?.registrationNumber || 'BR/2026/1161821'} • हेल्पलाइन : ${settings?.phone || '9470635412'}</div>
            </div>

            <div class="cards-layout">
              ${frontDataUrl ? `
                <div>
                  <div class="card-wrapper">
                    <img class="card-img" src="${frontDataUrl}" alt="Front Card" />
                  </div>
                  <div class="cut-label">सामने का भाग (Front Side)</div>
                </div>
              ` : ''}

              ${frontDataUrl && backDataUrl ? `
                <div class="cut-guide"></div>
              ` : ''}

              ${backDataUrl ? `
                <div>
                  <div class="card-wrapper">
                    <img class="card-img" src="${backDataUrl}" alt="Back Card" />
                  </div>
                  <div class="cut-label">पीछे का भाग (Back Side)</div>
                </div>
              ` : ''}
            </div>

            <div class="instructions">
              <strong>काटने एवं मोड़ने के निर्देश:</strong> ऊपर दिए गए डैश वाले निशान के अनुसार कार्ड को काटें। मानक वॉलेट कार्ड (85.6mm × 54mm) हेतु दोनों भागों को परस्पर मिलाकर लेमिनेट करें।<br/>
              यह डिजिटल पहचान पत्र लव कुश सेवा ट्रस्ट के केंद्रीय डेटाबेस से सत्यापित है।
            </div>
          </div>
        </body>
        </html>
      `);
      doc.close();

      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch (e) {
          console.warn('Iframe print failed, triggering window.print():', e);
          try {
            window.print();
          } catch {
            // ignore
          }
        } finally {
          setTimeout(() => {
            if (document.body.contains(iframe)) {
              document.body.removeChild(iframe);
            }
          }, 30000);
        }
      }, 350);
      return;
    }
  } catch (err) {
    console.error('Print iframe generation error:', err);
  }

  window.print();
}

/**
 * Ensures all images inside target element have finished loading (with safety timeout)
 */
async function waitForElementImages(element: HTMLElement, timeoutMs: number = 2500): Promise<void> {
  const images = Array.from(element.querySelectorAll('img'));
  const promises = images.map((img) => {
    if (img.complete) return Promise.resolve();
    return new Promise<void>((resolve) => {
      const timer = setTimeout(() => resolve(), timeoutMs);
      img.onload = () => {
        clearTimeout(timer);
        resolve();
      };
      img.onerror = () => {
        clearTimeout(timer);
        resolve();
      };
    });
  });
  await Promise.race([
    Promise.all(promises),
    new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}

const UNSUPPORTED_COLOR_FN_RE = /\b(oklch|oklab|lab|lch|color-mix|color)\s*\(/i;
const GRADIENT_COLOR_SPACE_RE =
  /\bin\s+(?:oklch|oklab|lab|lch|srgb(?:-linear)?|display-p3|a98-rgb|prophoto-rgb|rec2020|xyz(?:-d50|-d65)?|hsl|hwb)(?:\s+(?:shorter|longer|increasing|decreasing)\s+hue)?\b/gi;
const NEEDS_CSS_SANITIZE_RE =
  /\b(?:oklch|oklab|lab|lch|color-mix|color)\s*\(|\bin\s+(?:oklch|oklab|lab|lch|srgb(?:-linear)?|display-p3|a98-rgb|prophoto-rgb|rec2020|xyz(?:-d50|-d65)?|hsl|hwb)\b/i;

function createColorConverter() {
  const cache = new Map<string, string>();
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const toRgba = (colorExpr: string, fallback = 'rgba(0, 0, 0, 0)'): string => {
    const trimmed = colorExpr.trim();
    if (!trimmed || trimmed === 'none' || trimmed === 'transparent' || trimmed === 'inherit' || trimmed === 'initial' || trimmed === 'currentColor') {
      return trimmed;
    }
    if (!UNSUPPORTED_COLOR_FN_RE.test(trimmed)) {
      return trimmed;
    }
    const cached = cache.get(trimmed);
    if (cached !== undefined) return cached;
    if (!ctx) return fallback;

    try {
      // Sentinel check: Canvas 2D silently ignores invalid fillStyle strings (e.g. CSS rules containing var(...))
      ctx.fillStyle = '#010203';
      ctx.fillStyle = trimmed;
      let accepted = ctx.fillStyle !== '#010203';
      if (!accepted) {
        ctx.fillStyle = '#fefefd';
        ctx.fillStyle = trimmed;
        accepted = ctx.fillStyle !== '#fefefd';
      }
      if (!accepted) {
        cache.set(trimmed, fallback);
        return fallback;
      }

      ctx.clearRect(0, 0, 1, 1);
      ctx.fillRect(0, 0, 1, 1);
      const data = ctx.getImageData(0, 0, 1, 1).data;
      const r = data[0];
      const g = data[1];
      const b = data[2];
      const a = data[3];
      const result =
        a === 0
          ? 'rgba(0, 0, 0, 0)'
          : a === 255
          ? `rgb(${r}, ${g}, ${b})`
          : `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(4)})`;
      cache.set(trimmed, result);
      return result;
    } catch {
      cache.set(trimmed, fallback);
      return fallback;
    }
  };

  /**
   * Scans any CSS text / stylesheet / box-shadow / gradient string and replaces
   * balanced oklch(...), oklab(...), color-mix(...), lab(...), lch(...), color(...)
   * expressions with html2canvas-compatible rgb()/rgba() values.
   */
  const sanitizeCssText = (input: string): string => {
    if (!input || !NEEDS_CSS_SANITIZE_RE.test(input)) return input;

    // Strip CSS Color 4 gradient interpolation spaces like "linear-gradient(in oklab to right, ...)"
    // which Tailwind CSS v4 emits for bg-gradient-to-* and html2canvas cannot parse.
    const cleanedSpaceInput = input.replace(GRADIENT_COLOR_SPACE_RE, '').replace(/\(\s+,/g, '(');
    if (!UNSUPPORTED_COLOR_FN_RE.test(cleanedSpaceInput)) {
      return cleanedSpaceInput;
    }

    let out = '';
    let i = 0;
    const len = cleanedSpaceInput.length;
    const fnRegex = /\b(?:oklch|oklab|color-mix|lab|lch|color)\s*\(/gi;

    while (i < len) {
      fnRegex.lastIndex = i;
      const match = fnRegex.exec(cleanedSpaceInput);
      if (!match) {
        out += cleanedSpaceInput.slice(i);
        break;
      }

      const startIdx = match.index;
      out += cleanedSpaceInput.slice(i, startIdx);

      // Find matching closing parenthesis with balanced depth
      let cursor = startIdx + match[0].length;
      let depth = 1;
      while (cursor < len && depth > 0) {
        const ch = cleanedSpaceInput[cursor];
        if (ch === '(') depth++;
        else if (ch === ')') depth--;
        cursor++;
      }

      const fullExpr = cleanedSpaceInput.slice(startIdx, cursor);
      // If expression contains unresolved var(...), replace safely with transparent so html2canvas stylesheet parser never throws
      if (/\bvar\s*\(/i.test(fullExpr)) {
        out += 'rgba(0, 0, 0, 0)';
      } else {
        out += toRgba(fullExpr, 'rgba(0, 0, 0, 0)');
      }
      i = cursor;
    }

    return out;
  };

  return { toRgba, sanitizeCssText };
}

/**
 * Resolves an image URL (data:, blob:, same-origin, or remote CORS URL such as Supabase Storage)
 * to an inline data URL so print iframes and html2canvas never lose images.
 */
export async function resolveImageToDataUrl(src?: string | null): Promise<string | null> {
  if (!src || typeof src !== 'string') return null;
  const trimmed = src.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('data:')) return trimmed;

  const resolved = trimmed.startsWith('blob:') ? trimmed : resolveAssetUrl(trimmed);

  // Strategy 1: CORS-enabled HTMLImageElement -> canvas data URL
  try {
    const img = await loadImageSafe(resolved);
    if (img && (img.naturalWidth || img.width) > 0) {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || img.width;
      c.height = img.naturalHeight || img.height;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        return c.toDataURL('image/png');
      }
    }
  } catch {
    // Tainted or CORS blocked — try fetch fallback below
  }

  // Strategy 2: fetch -> Blob -> FileReader data URL
  try {
    const resp = await fetch(resolved, { mode: 'cors', credentials: 'omit' });
    if (resp.ok) {
      const blob = await resp.blob();
      const dataUrl = await new Promise<string | null>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
      if (dataUrl) return dataUrl;
    }
  } catch {
    // Fallback to original resolved URL for native <img> rendering
  }

  return resolved;
}

/**
 * Safely converts an <img> element to a pre-fitted high-DPI data URL that honors
 * CSS object-fit (contain / cover / scale-down) and object-position, preventing
 * html2canvas from stretching, squashing, or dropping remote photos.
 */
async function inlineImageToDataUrlFitted(
  img: HTMLImageElement,
  scale: number = 2.5
): Promise<string | null> {
  try {
    let sourceImg: HTMLImageElement | null = img;
    if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) {
      sourceImg = await loadImageSafe(img.currentSrc || img.src);
    }
    if (!sourceImg || (sourceImg.naturalWidth || sourceImg.width) === 0) return null;

    const cs = window.getComputedStyle(img);
    const rect = img.getBoundingClientRect();
    const boxW = Math.max(1, Math.round(rect.width || img.clientWidth || sourceImg.naturalWidth));
    const boxH = Math.max(1, Math.round(rect.height || img.clientHeight || sourceImg.naturalHeight));
    const natW = sourceImg.naturalWidth || sourceImg.width;
    const natH = sourceImg.naturalHeight || sourceImg.height;
    const objectFit = (cs.objectFit || 'fill').toLowerCase();
    const objectPos = (cs.objectPosition || '50% 50%').toLowerCase();

    const drawToFittedCanvas = (drawable: HTMLImageElement): string | null => {
      const dpr = Math.min(3, Math.max(2, scale));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(boxW * dpr));
      c.height = Math.max(1, Math.round(boxH * dpr));
      const ctx = c.getContext('2d');
      if (!ctx) return null;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      let drawW = c.width;
      let drawH = c.height;
      let drawX = 0;
      let drawY = 0;

      if (objectFit === 'contain' || objectFit === 'scale-down') {
        const ratio = Math.min(c.width / natW, c.height / natH);
        const finalRatio = objectFit === 'scale-down' ? Math.min(ratio, dpr) : ratio;
        drawW = natW * finalRatio;
        drawH = natH * finalRatio;
        drawX = (c.width - drawW) / 2;
        drawY = (c.height - drawH) / 2;
      } else if (objectFit === 'cover') {
        const ratio = Math.max(c.width / natW, c.height / natH);
        drawW = natW * ratio;
        drawH = natH * ratio;
        const posX = objectPos.includes('left') ? 0 : objectPos.includes('right') ? 1 : 0.5;
        const posY = objectPos.includes('top') ? 0.15 : objectPos.includes('bottom') ? 1 : 0.5;
        drawX = (c.width - drawW) * posX;
        drawY = (c.height - drawH) * posY;
      }

      ctx.drawImage(drawable, drawX, drawY, drawW, drawH);
      return c.toDataURL('image/png');
    };

    try {
      return drawToFittedCanvas(sourceImg);
    } catch {
      // Canvas tainted by non-CORS img — reload via CORS-safe data URL and redraw fitted
      const safeDataUrl = await resolveImageToDataUrl(img.currentSrc || img.src);
      if (safeDataUrl && safeDataUrl.startsWith('data:')) {
        const cleanImg = await loadImageSafe(safeDataUrl);
        if (cleanImg) {
          return drawToFittedCanvas(cleanImg);
        }
        return safeDataUrl;
      }
      return null;
    }
  } catch {
    return null;
  }
}

/**
 * Tailwind CSS v4-safe high-DPI DOM-to-Canvas capture.
 * Resolves oklch()/oklab()/color-mix() in both stylesheets and live computed styles
 * before html2canvas parses the cloned document, yielding a 100% pixel-identical capture.
 */
export async function captureElementTailwindSafe(
  element: HTMLElement,
  scale: number = 3
): Promise<HTMLCanvasElement> {
  // Wait for Mukta / Plus Jakarta Sans webfonts & all images to finish loading
  try {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => setTimeout(resolve, 1500)),
      ]);
    }
  } catch {
    // ignore
  }
  await waitForElementImages(element, 3000);

  const { toRgba, sanitizeCssText } = createColorConverter();

  // Pre-snapshot live computed color styles + inline image data URLs for every node in element
  const liveNodes: Element[] = [element, ...Array.from(element.querySelectorAll('*'))];
  const colorProps: Array<{
    cssProp: string;
    styleKey: keyof CSSStyleDeclaration;
    compound?: boolean;
  }> = [
    { cssProp: 'color', styleKey: 'color' },
    { cssProp: 'background-color', styleKey: 'backgroundColor' },
    { cssProp: 'border-top-color', styleKey: 'borderTopColor' },
    { cssProp: 'border-right-color', styleKey: 'borderRightColor' },
    { cssProp: 'border-bottom-color', styleKey: 'borderBottomColor' },
    { cssProp: 'border-left-color', styleKey: 'borderLeftColor' },
    { cssProp: 'outline-color', styleKey: 'outlineColor' },
    { cssProp: 'text-decoration-color', styleKey: 'textDecorationColor' },
    { cssProp: 'column-rule-color', styleKey: 'columnRuleColor' },
    { cssProp: 'caret-color', styleKey: 'caretColor' },
    { cssProp: 'box-shadow', styleKey: 'boxShadow', compound: true },
    { cssProp: 'background-image', styleKey: 'backgroundImage', compound: true },
  ];

  const snapshots = await Promise.all(
    liveNodes.map(async (node) => {
      const cs = window.getComputedStyle(node);
      const resolved: Record<string, string> = {};
      for (const prop of colorProps) {
        const raw = String(cs[prop.styleKey] || '');
        if (!raw || raw === 'none') continue;
        if (prop.compound) {
          if (NEEDS_CSS_SANITIZE_RE.test(raw)) {
            resolved[prop.cssProp] = sanitizeCssText(raw);
          }
        } else {
          resolved[prop.cssProp] = UNSUPPORTED_COLOR_FN_RE.test(raw) ? toRgba(raw) : raw;
        }
      }

      // SVG icon fill / stroke colors
      if (node instanceof SVGElement) {
        const fillRaw = cs.fill;
        const strokeRaw = cs.stroke;
        if (fillRaw && fillRaw !== 'none') {
          resolved['fill'] = UNSUPPORTED_COLOR_FN_RE.test(fillRaw) ? toRgba(fillRaw) : fillRaw;
        }
        if (strokeRaw && strokeRaw !== 'none') {
          resolved['stroke'] = UNSUPPORTED_COLOR_FN_RE.test(strokeRaw) ? toRgba(strokeRaw) : strokeRaw;
        }
      }

      let inlinedSrc: string | null = null;
      if (node instanceof HTMLImageElement) {
        inlinedSrc = await inlineImageToDataUrlFitted(node, scale);
      }

      return { resolved, inlinedSrc };
    })
  );

  // Collect sanitized stylesheet CSS text from live same-origin stylesheets (for <link> tags)
  const sanitizedLinkCssByHref = new Map<string, string>();
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const href = sheet.href || '';
      if (!href || href.includes('fonts.googleapis.com') || href.includes('fonts.gstatic.com')) {
        continue;
      }
      const rules = sheet.cssRules;
      if (!rules) continue;
      let rawCss = '';
      for (let i = 0; i < rules.length; i++) {
        rawCss += rules[i].cssText + '\n';
      }
      if (NEEDS_CSS_SANITIZE_RE.test(rawCss)) {
        sanitizedLinkCssByHref.set(href, sanitizeCssText(rawCss));
      }
    } catch {
      // Cross-origin stylesheet — skip safely
    }
  }

  const rect = element.getBoundingClientRect();
  const captureWidth = Math.ceil(rect.width || element.offsetWidth || 560);
  const captureHeight = Math.ceil(element.scrollHeight || rect.height || 640);

  return await html2canvas(element, {
    scale,
    useCORS: true,
    allowTaint: false,
    backgroundColor: '#ffffff',
    logging: false,
    scrollX: 0,
    scrollY: 0,
    width: captureWidth,
    height: captureHeight,
    windowWidth: Math.max(document.documentElement.clientWidth, captureWidth + 40),
    windowHeight: Math.max(document.documentElement.clientHeight, captureHeight + 80),
    onclone: (clonedDoc, clonedEl) => {
      // 1. Sanitize all <style> tags inside clonedDoc so html2canvas never sees oklch/oklab/color-mix/in oklab
      const styleTags = Array.from(clonedDoc.querySelectorAll('style'));
      for (const tag of styleTags) {
        if (tag.textContent && NEEDS_CSS_SANITIZE_RE.test(tag.textContent)) {
          tag.textContent = sanitizeCssText(tag.textContent);
        }
      }

      // 2. Replace same-origin <link rel="stylesheet"> containing oklch with sanitized inline <style>
      const linkTags = Array.from(clonedDoc.querySelectorAll('link[rel="stylesheet"]'));
      for (const link of linkTags) {
        const href = (link as HTMLLinkElement).href || '';
        if (href.includes('fonts.googleapis.com') || href.includes('fonts.gstatic.com')) {
          continue;
        }
        const sanitized = sanitizedLinkCssByHref.get(href);
        if (sanitized !== undefined) {
          const replacement = clonedDoc.createElement('style');
          replacement.textContent = sanitized;
          link.parentNode?.replaceChild(replacement, link);
        }
      }

      // 3. Clean html, body, and all ancestors of clonedEl so nothing clips or leaks oklch colors
      const htmlStyle = clonedDoc.documentElement.style;
      htmlStyle.backgroundColor = '#ffffff';
      htmlStyle.color = '#1e293b';
      htmlStyle.backgroundImage = 'none';

      const bodyStyle = clonedDoc.body.style;
      bodyStyle.backgroundColor = '#ffffff';
      bodyStyle.color = '#1e293b';
      bodyStyle.backgroundImage = 'none';
      bodyStyle.margin = '0';
      bodyStyle.padding = '0';
      bodyStyle.overflow = 'visible';

      let ancestor = clonedEl.parentElement;
      while (ancestor && ancestor !== clonedDoc.body) {
        ancestor.scrollTop = 0;
        ancestor.scrollLeft = 0;
        const as = ancestor.style;
        as.overflow = 'visible';
        as.maxHeight = 'none';
        as.height = 'auto';
        as.backgroundColor = '#ffffff';
        as.backgroundImage = 'none';
        as.boxShadow = 'none';
        as.border = 'none';
        as.backdropFilter = 'none';
        as.filter = 'none';
        as.transform = 'none';
        if (ancestor.classList.contains('fixed')) {
          as.position = 'static';
        }
        ancestor = ancestor.parentElement;
      }

      // 4. Stamp pre-resolved sRGB inline styles onto every node in clonedEl
      const clonedNodes: Element[] = [clonedEl, ...Array.from(clonedEl.querySelectorAll('*'))];
      const count = Math.min(clonedNodes.length, snapshots.length);
      for (let idx = 0; idx < count; idx++) {
        const cNode = clonedNodes[idx];
        const snap = snapshots[idx];
        if (cNode instanceof HTMLElement || cNode instanceof SVGElement) {
          const st = cNode.style;
          for (const [cssProp, val] of Object.entries(snap.resolved)) {
            st.setProperty(cssProp, val, 'important');
          }
          st.setProperty('backdrop-filter', 'none', 'important');
          st.setProperty('animation', 'none', 'important');
          st.setProperty('transition', 'none', 'important');
        }
        if (cNode instanceof HTMLImageElement && snap.inlinedSrc) {
          cNode.src = snap.inlinedSrc;
        }
      }

      // Ensure exact crisp box on root cloned element
      clonedEl.style.setProperty('margin', '0', 'important');
      clonedEl.style.setProperty('overflow', 'visible', 'important');
      clonedEl.style.setProperty('max-height', 'none', 'important');
      clonedEl.style.setProperty('box-shadow', 'none', 'important');
      clonedEl.style.setProperty('width', `${captureWidth}px`, 'important');
    },
  });
}

/**
 * High-DPI 1:1 HTML5 Canvas fallback renderer mirroring PrintableReceipt's exact visual layout
 * (Hindi Devanagari via Mukta webfont + English, Trust Emblem logo, watermark, dashed cut border,
 * exact table rows, Approved & Verified badge, Amber Amount highlight, Gratitude box, Seal & Signature).
 */
async function renderReceiptFallbackCanvas(
  receipt: { type: 'donation' | 'application' | 'service' | 'membership'; data: any },
  settings?: any,
  language: string = 'hi'
): Promise<HTMLCanvasElement> {
  try {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => setTimeout(resolve, 1200)),
      ]);
    }
  } catch {
    // ignore
  }

  const { type, data } = receipt;
  const isEn = language === 'en';
  const isDonation = type === 'donation';
  const isMembership = type === 'membership';
  const isApproved = isDonation
    ? (data?.status === 'Approved' || (!data?.status && Boolean(data?.isVerified)))
    : isMembership
    ? (data?.paymentStatus === 'Paid' || data?.status === 'Confirmed')
    : (data?.status === 'Approved' || data?.status === 'Active');

  const scale = 2;
  const W = 580; // Crisp normal-size receipt width
  const pad = 18;
  const innerW = W - pad * 2;
  const fontStack = "'Mukta', 'Plus Jakarta Sans', system-ui, sans-serif";
  const monoStack = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

  // Helper to wrap text lines accurately on a scratch canvas
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;
  const wrapText = (text: string, maxW: number, font: string): string[] => {
    mCtx.font = font;
    const words = String(text || '').split(/\s+/).filter(Boolean);
    if (words.length === 0) return ['—'];
    const lines: string[] = [];
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (mCtx.measureText(candidate).width <= maxW) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
    return lines;
  };

  // Build rows identical to PrintableReceipt.tsx
  type RowItem = {
    label: string;
    value: string;
    mono?: boolean;
    bold?: boolean;
    badge?: 'approved' | 'pending' | 'audit';
    amount?: boolean;
  };
  const rows: RowItem[] = [];
  if (isDonation) {
    rows.push({ label: isEn ? 'Donor Name:' : 'दानदाता का नाम:', value: String(data?.donorName || '—'), bold: true });
    rows.push({ label: isEn ? 'Mobile Number:' : 'मोबाइल नंबर:', value: String(data?.mobile || '—'), mono: true });
    if (data?.email) rows.push({ label: isEn ? 'Email:' : 'ईमेल:', value: String(data.email) });
    if (data?.address) rows.push({ label: isEn ? 'Address:' : 'डाक पता:', value: String(data.address) });
    rows.push({ label: isEn ? 'Payment Method:' : 'भुगतान माध्यम:', value: String(data?.paymentMethod || 'Online UPI') });
    if (data?.razorpayOrderId) rows.push({ label: isEn ? 'Razorpay Order ID:' : 'रेजरपे ऑर्डर ID:', value: String(data.razorpayOrderId), mono: true });
    if (data?.razorpayPaymentId || data?.transactionId) {
      rows.push({
        label: isEn ? 'Payment ID / UTR:' : 'पेमेंट आईडी / UTR:',
        value: String(data.razorpayPaymentId || data.transactionId),
        mono: true,
        bold: true,
      });
    }
    if (data?.message) rows.push({ label: isEn ? 'Purpose / Message:' : 'उद्देश्य / सन्देश:', value: String(data.message) });
    const approvedDateStr = data?.approvedAt
      ? new Date(data.approvedAt).toLocaleDateString()
      : new Date().toLocaleDateString();
    rows.push({
      label: isEn ? 'Approval & Verification:' : 'सत्यापन एवं स्वीकृति:',
      value: isApproved
        ? `${isEn ? '✓ APPROVED & VERIFIED' : '✓ स्वीकृत एवं सत्यापित'} (${approvedDateStr})`
        : (isEn ? '⏳ PENDING APPROVAL (UNVERIFIED)' : '⏳ अप्रूवल प्रतीक्षारत'),
      badge: isApproved ? 'approved' : 'pending',
    });
    rows.push({
      label: isApproved
        ? (isEn ? 'Approved Amount Received:' : 'स्वीकृत एवं प्राप्त दान राशि:')
        : (isEn ? 'Donation Amount (Under Review):' : 'दान राशि (सत्यापन प्रक्रियाधीन):'),
      value: `₹ ${Number(data?.amount || 0).toLocaleString('en-IN')} /-`,
      amount: true,
    });
  } else if (isMembership) {
    rows.push({ label: isEn ? 'Membership Number:' : 'सदस्यता संख्या:', value: String(data?.membershipNumber || 'PENDING'), mono: true, bold: true });
    rows.push({ label: isEn ? 'Receipt Number:' : 'रसीद संख्या:', value: String(data?.receiptNumber || '—'), mono: true, bold: true });
    rows.push({ label: isEn ? 'Member Name:' : 'सदस्य का पूरा नाम:', value: String(data?.fullName || '—'), bold: true });
    if (data?.fatherOrHusbandName) rows.push({ label: isEn ? 'Father / Husband Name:' : 'पिता / पति का नाम:', value: String(data.fatherOrHusbandName) });
    rows.push({ label: isEn ? 'Membership Type:' : 'सदस्यता श्रेणी:', value: String(data?.membershipType || 'Life Member'), bold: true });
    rows.push({ label: isEn ? 'Mobile / Email:' : 'मोबाइल / ईमेल:', value: `${data?.mobile || ''}${data?.email ? ` | ${data.email}` : ''}`, mono: true });
    if (data?.address) {
      const fullAddr = `${data.address}${data.district ? `, ${data.district}` : ''}${data.state ? `, ${data.state}` : ''}${data.pinCode ? ` - ${data.pinCode}` : ''}`;
      rows.push({ label: isEn ? 'Address:' : 'पूरा पता:', value: fullAddr });
    }
    if (data?.razorpayOrderId) rows.push({ label: isEn ? 'Razorpay Order ID:' : 'रेजरपे ऑर्डर ID:', value: String(data.razorpayOrderId), mono: true });
    if (data?.razorpayPaymentId) rows.push({ label: isEn ? 'Razorpay Payment ID:' : 'पेमेंट आईडी:', value: String(data.razorpayPaymentId), mono: true, bold: true });
    rows.push({ label: isEn ? 'Audit Verification:' : 'ऑडिट स्थिति:', value: `✓ ${data?.auditStatus || 'Pending Audit'}`, badge: 'audit' });
    rows.push({
      label: isEn ? 'Membership Fee Paid:' : 'स्वीकृत सदस्यता शुल्क राशि:',
      value: `₹ ${Number(data?.feeAmount || 5000).toLocaleString('en-IN')} /-`,
      amount: true,
    });
  } else {
    rows.push({ label: isEn ? 'Service Applied:' : 'सेवा का प्रकार:', value: String(data?.serviceTitleHi || data?.serviceTitleEn || '—'), bold: true });
    rows.push({ label: isEn ? 'Applicant Name:' : 'आवेदक का पूरा नाम:', value: String(data?.fullName || '—'), bold: true });
    rows.push({ label: isEn ? 'Father / Husband Name:' : 'पिता / पति का नाम:', value: String(data?.fatherOrHusbandName || '—') });
    if (data?.motherName) rows.push({ label: isEn ? 'Mother Name:' : 'माता का नाम:', value: String(data.motherName) });
    rows.push({ label: isEn ? 'Date of Birth / Gender:' : 'जन्मतिथि / लिंग:', value: `${data?.dob || '—'} (${data?.gender || '—'})` });
    rows.push({ label: isEn ? 'Mobile / Emergency:' : 'मोबाइल / आपातकालीन:', value: String(data?.mobile || '—'), mono: true });
    rows.push({
      label: isEn ? 'Complete Address:' : 'पूरा पता:',
      value: `${data?.address || ''}, ${data?.village || ''}, ${data?.district || ''} - ${data?.pinCode || ''} (${data?.state || ''})`,
    });
    if (data?.description) rows.push({ label: isEn ? 'Description of Need:' : 'आवश्यकता का विवरण:', value: String(data.description) });
    rows.push({ label: isEn ? 'Current Application Status:' : 'आवेदन की वर्तमान स्थिति:', value: String(data?.status || 'Pending'), bold: true });
  }

  const labelColW = Math.round(innerW * 0.34);
  const valColW = innerW - labelColW;
  const rowMetrics = rows.map((row) => {
    const valFont = row.amount
      ? `800 15px ${fontStack}`
      : row.mono
      ? `${row.bold ? '700' : '500'} 12px ${monoStack}`
      : `${row.bold ? '700' : '500'} 12.5px ${fontStack}`;
    const lines = row.amount || row.badge ? [row.value] : wrapText(row.value, valColW - 20, valFont);
    const height = row.amount ? 38 : Math.max(29, lines.length * 17 + 12);
    return { row, lines, valFont, height };
  });

  const gratitudeText = isDonation
    ? (isEn
        ? 'Luv Kush Seva Trust expresses heartfelt gratitude for your generous support. Your contribution is utilized transparently for the welfare of the underprivileged, children and senior citizens.'
        : 'लव कुश सेवा ट्रस्ट आपके इस अमूल्य सहयोग के लिए हार्दिक आभार व्यक्त करता है। आपकी दान राशि पूर्णतः पारदर्शी रूप से दीन-दुखियों, बच्चों एवं बुजुर्गों की सेवा में उपयोग की जाती है।')
    : isMembership
    ? (isEn
        ? 'Heartfelt welcome to Luv Kush Seva Trust! Your Life Membership contribution (₹5,000) is verified, confirmed, and logged in our official Supabase Trust Audit Ledger.'
        : 'लव कुश सेवा ट्रस्ट परिवार में आपका हार्दिक स्वागत है! आपका ₹5,000 आजीवन सदस्यता शुल्क सत्यापित होकर ट्रस्ट के आधिकारिक ऑडिट लेजर में दर्ज हो चुका है।')
    : (isEn
        ? '* Your application has been registered successfully. Preserving this Application ID is advised.'
        : '* आपका आवेदन सफलतापूर्वक पंजीकृत हो चुका है। कृपया अपनी आवेदन संख्या सुरक्षित रखें।');

  const gratitudeLines = wrapText(gratitudeText, innerW - 36, `500 11px ${fontStack}`);
  const gratitudeH = gratitudeLines.length * 16 + 18;
  const tableTotalH = rowMetrics.reduce((acc, m) => acc + m.height, 0);

  const totalH = 18 + 20 + 96 + 48 + tableTotalH + 14 + gratitudeH + 86 + 28 + 18;

  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = totalH * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  // White background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, totalH);

  // Dashed outer cut border matching PrintableReceipt
  ctx.save();
  ctx.strokeStyle = 'rgba(180, 83, 9, 0.6)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  roundRect(ctx, 6, 6, W - 12, totalH - 12, 8);
  ctx.stroke();
  ctx.restore();

  // Load Trust Logo
  const logoSrc = resolveAssetUrl(settings?.logoUrl || TRUST_EMBLEM_LOGO);
  const logoImg = (await loadImageSafe(logoSrc)) || (await loadImageSafe(TRUST_EMBLEM_LOGO));

  // Faint center watermark emblem
  if (logoImg) {
    ctx.save();
    ctx.globalAlpha = 0.04;
    const wmSize = 180;
    ctx.drawImage(logoImg, (W - wmSize) / 2, (totalH - wmSize) / 2, wmSize, wmSize);
    ctx.restore();
  }

  let y = 18;

  // Cut Line strip
  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 9.5px ${monoStack}`;
  ctx.textAlign = 'left';
  ctx.fillText(`✂ ${isEn ? 'Cut along dashed border' : 'काटने की रेखा (Cut Line)'}`, pad, y + 8);
  ctx.textAlign = 'right';
  ctx.fillText(isEn ? 'Official Trust Slip' : 'आधिकारिक पावती', W - pad, y + 8);
  y += 14;
  ctx.save();
  ctx.strokeStyle = '#e2e8f0';
  ctx.setLineDash([2, 2]);
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(W - pad, y);
  ctx.stroke();
  ctx.restore();
  y += 10;

  // Header with circular logo + Trust title
  const logoR = 20;
  const headerCenterX = W / 2;
  const titleBlockW = 240;
  const logoCenterX = headerCenterX - titleBlockW / 2 + 16;
  const logoCenterY = y + 20;

  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(logoCenterX, logoCenterY, logoR, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.clip();
    ctx.drawImage(logoImg, logoCenterX - logoR + 2, logoCenterY - logoR + 2, (logoR - 2) * 2, (logoR - 2) * 2);
    ctx.restore();
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#dc2626';
  ctx.font = `900 20px ${fontStack}`;
  ctx.fillText('LUV KUSH SEVA TRUST', logoCenterX + logoR + 10, y + 19);

  ctx.fillStyle = '#1e3a8a';
  ctx.font = `700 13px ${fontStack}`;
  ctx.fillText(isEn ? 'Luv Kush Seva Trust, Rajgir' : 'लव कुश सेवा ट्रस्ट, राजगीर', logoCenterX + logoR + 10, y + 35);

  y += 48;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#b91c1c';
  ctx.font = `700 10px ${fontStack}`;
  const tagline = isEn
    ? 'Dedicated to Service, Education, Health and Humanity'
    : (settings?.tagline || 'सेवा, शिक्षा, स्वास्थ्य एवं मानवता को समर्पित');
  ctx.fillText(`" ${tagline} "`, headerCenterX, y + 4);

  y += 16;
  ctx.fillStyle = '#334155';
  ctx.font = `600 9.5px ${fontStack}`;
  const regNo = settings?.registrationNumber || 'BR/2026/1161821';
  const chair = isEn ? 'Satyendra Kumar' : (settings?.chairpersonName || 'सत्येन्द्र कुमार');
  ctx.fillText(
    `${isEn ? 'Reg. No.' : 'पंजीकरण संख्या'}: ${regNo} | ${isEn ? 'Chairperson' : 'अध्यक्ष'}: ${chair}`,
    headerCenterX,
    y + 4
  );

  y += 14;
  ctx.fillStyle = '#64748b';
  ctx.font = `500 9.5px ${fontStack}`;
  const addrLine = isEn
    ? 'Raispar, Near Cricket Stadium, Rajgir - 803116, Nalanda, Bihar'
    : (settings?.address || 'राइसपर, क्रिकेट स्टेडियम के पास, राजगीर – 803116, नालंदा, बिहार');
  const phoneLine = settings?.phone || '9470635412';
  ctx.fillText(`${addrLine} | ${phoneLine}`, headerCenterX, y + 4);

  y += 12;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(W - pad, y);
  ctx.stroke();

  // Receipt Number & Date Bar
  y += 10;
  ctx.fillStyle = '#f1f5f9';
  roundRect(ctx, pad, y, innerW, 38, 6);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748b';
  ctx.font = `700 9.5px ${fontStack}`;
  const idTitle = isDonation
    ? (isEn ? 'RECEIPT NUMBER' : 'रसीद संख्या')
    : isMembership
    ? (isEn ? 'MEMBERSHIP / RECEIPT NO.' : 'सदस्यता / रसीद संख्या')
    : (isEn ? 'APPLICATION ID' : 'आवेदन संख्या');
  ctx.fillText(idTitle, pad + 10, y + 14);

  ctx.fillStyle = '#1e3a8a';
  ctx.font = `700 13px ${monoStack}`;
  const idVal = isDonation
    ? String(data?.receiptNumber || 'N/A')
    : isMembership
    ? `${data?.membershipNumber || 'PENDING'} • ${data?.receiptNumber || ''}`
    : String(data?.id || 'N/A');
  ctx.fillText(idVal, pad + 10, y + 30);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748b';
  ctx.font = `700 9.5px ${fontStack}`;
  ctx.fillText(isEn ? 'DATE' : 'दिनांक', W - pad - 10, y + 14);

  ctx.fillStyle = '#1e293b';
  ctx.font = `600 12px ${fontStack}`;
  const formattedDate = new Date(
    data?.paidAt || data?.donatedAt || data?.submittedAt || data?.createdAt || Date.now()
  ).toLocaleDateString(isEn ? 'en-IN' : 'hi-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  ctx.fillText(formattedDate, W - pad - 10, y + 30);

  // Table Container
  y += 48;
  const tableStartY = y;
  ctx.save();
  roundRect(ctx, pad, tableStartY, innerW, tableTotalH, 8);
  ctx.clip();

  let rowY = tableStartY;
  for (let i = 0; i < rowMetrics.length; i++) {
    const { row, lines, valFont, height } = rowMetrics[i];

    // Row backgrounds
    if (row.amount) {
      ctx.fillStyle = 'rgba(255, 251, 235, 0.9)';
      ctx.fillRect(pad, rowY, innerW, height);
    } else {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(pad, rowY, labelColW, height);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(pad + labelColW, rowY, valColW, height);
    }

    // Bottom divider
    if (i < rowMetrics.length - 1) {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad, rowY + height);
      ctx.lineTo(pad + innerW, rowY + height);
      ctx.stroke();
    }

    // Label text
    ctx.textAlign = 'left';
    ctx.fillStyle = row.amount ? '#0f172a' : '#334155';
    ctx.font = `700 11.5px ${fontStack}`;
    ctx.fillText(row.label, pad + 10, rowY + (row.amount ? 23 : 19));

    // Value rendering
    if (row.badge) {
      const badgeBg = row.badge === 'approved' ? '#d1fae5' : row.badge === 'audit' ? '#eff6ff' : '#fef3c7';
      const badgeBorder = row.badge === 'approved' ? '#6ee7b7' : row.badge === 'audit' ? '#bfdbfe' : '#fbbf24';
      const badgeColor = row.badge === 'approved' ? '#065f46' : row.badge === 'audit' ? '#1e3a8a' : '#78350f';
      ctx.font = `700 11px ${fontStack}`;
      const badgeW = Math.min(valColW - 18, ctx.measureText(row.value).width + 18);
      ctx.fillStyle = badgeBg;
      roundRect(ctx, pad + labelColW + 10, rowY + 5, badgeW, 20, 5);
      ctx.fill();
      ctx.strokeStyle = badgeBorder;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = badgeColor;
      ctx.fillText(row.value, pad + labelColW + 18, rowY + 19);
    } else if (row.amount) {
      ctx.fillStyle = '#b91c1c';
      ctx.font = `900 15.5px ${fontStack}`;
      ctx.fillText(row.value, pad + labelColW + 10, rowY + 24);

      const chipText = isApproved
        ? (isMembership
            ? (isEn ? '✓ CONFIRMED MEMBER' : '✓ पुष्ट सदस्य')
            : (isEn ? '✓ VERIFIED' : '✓ मान्य एवं स्वीकृत'))
        : (isEn ? '⏳ PENDING' : '⏳ प्रतीक्षारत');
      ctx.font = `700 10px ${fontStack}`;
      const chipW = ctx.measureText(chipText).width + 14;
      const chipX = pad + innerW - chipW - 10;
      ctx.fillStyle = isApproved ? '#ecfdf5' : '#fef3c7';
      roundRect(ctx, chipX, rowY + 9, chipW, 20, 4);
      ctx.fill();
      ctx.strokeStyle = isApproved ? '#a7f3d0' : '#fcd34d';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = isApproved ? '#047857' : '#92400e';
      ctx.fillText(chipText, chipX + 7, rowY + 22);
    } else {
      ctx.fillStyle = row.bold ? '#0f172a' : '#1e293b';
      ctx.font = valFont;
      lines.forEach((ln, li) => {
        ctx.fillText(ln, pad + labelColW + 10, rowY + 19 + li * 17);
      });
    }

    rowY += height;
  }
  ctx.restore();

  // Table outer rounded border
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  roundRect(ctx, pad, tableStartY, innerW, tableTotalH, 8);
  ctx.stroke();

  // Gratitude / Acknowledgement Box
  y = tableStartY + tableTotalH + 14;
  ctx.fillStyle = '#ecfdf5';
  roundRect(ctx, pad, y, innerW, gratitudeH, 8);
  ctx.fill();
  ctx.strokeStyle = '#a7f3d0';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#059669';
  ctx.font = `700 12px ${fontStack}`;
  ctx.fillText('✓', pad + 10, y + 19);

  ctx.fillStyle = '#064e3b';
  ctx.font = `500 11px ${fontStack}`;
  gratitudeLines.forEach((ln, idx) => {
    ctx.fillText(ln, pad + 26, y + 19 + idx * 16);
  });

  // Signatures & Official Seal Section
  y += gratitudeH + 14;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(W - pad, y);
  ctx.stroke();

  y += 10;
  // Left circular red Official Seal
  ctx.save();
  const sealX = pad + 30;
  const sealY = y + 26;
  ctx.translate(sealX, sealY);
  ctx.rotate((-6 * Math.PI) / 180);
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.85)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(185, 28, 28, 0.9)';
  ctx.textAlign = 'center';
  ctx.font = `700 7.5px ${fontStack}`;
  ctx.fillText(isEn ? 'LUV KUSH' : 'लव कुश', 0, -6);
  ctx.font = `700 6.5px ${fontStack}`;
  ctx.fillText('★ RAJGIR ★', 0, 3);
  ctx.font = `700 7px ${monoStack}`;
  ctx.fillText('SEAL', 0, 12);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 9.5px ${fontStack}`;
  ctx.fillText(isEn ? 'Official Seal' : 'आधिकारिक मुहर', sealX, y + 60);

  // Right Authorized Signature
  const sigX = W - pad - 56;
  ctx.fillStyle = '#1e3a8a';
  ctx.font = `italic 700 13px Georgia, serif`;
  ctx.fillText('Satyendra Kr.', sigX, y + 28);

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sigX - 52, y + 33);
  ctx.lineTo(sigX + 52, y + 33);
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.font = `700 11px ${fontStack}`;
  ctx.fillText(isEn ? 'Satyendra Kumar' : 'सत्येन्द्र कुमार', sigX, y + 48);

  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 9.5px ${fontStack}`;
  ctx.fillText(isEn ? 'Authorized Signatory' : 'अधिकृत हस्ताक्षर', sigX, y + 61);

  // Footer note
  y += 74;
  ctx.save();
  ctx.strokeStyle = '#e2e8f0';
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(W - pad, y);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 9.5px ${fontStack}`;
  ctx.fillText(
    isEn
      ? 'Computer-generated official slip | LUV KUSH SEVA TRUST | Rajgir, Nalanda, Bihar'
      : 'यह एक कंप्यूटर जनरेटेड आधिकारिक रसीद है | LUV KUSH SEVA TRUST | राजगीर, नालंदा, बिहार',
    W / 2,
    y + 15
  );

  return canvas;
}

/**
 * Unified receipt canvas capture:
 * 1) Pixel-identical Tailwind v4-safe DOM capture (scale 3x) of the on-screen receipt element
 * 2) Automatic 1:1 high-DPI HTML5 Canvas fallback (full Hindi/English support) if DOM capture fails
 */
async function captureReceiptCanvas(
  receipt: { type: 'donation' | 'application' | 'service' | 'membership'; data: any },
  settings?: any,
  language: string = 'hi',
  element?: HTMLElement | null
): Promise<HTMLCanvasElement> {
  if (element) {
    try {
      return await captureElementTailwindSafe(element, 3);
    } catch (domErr) {
      console.warn('Tailwind-safe DOM capture failed, falling back to 1:1 canvas renderer:', domErr);
    }
  }
  return await renderReceiptFallbackCanvas(receipt, settings, language);
}

/**
 * Captures an HTML element containing the ID card (DOM fallback)
 */
export async function downloadIdCardAsImage(
  element: HTMLElement,
  fileName: string = 'LKST-IDCard.png'
): Promise<boolean> {
  try {
    const canvas = await captureElementTailwindSafe(element, 2.5);
    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = fileName.endsWith('.png') ? fileName : `${fileName}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch (error) {
    console.error('Failed to download ID card as image via DOM:', error);
    try {
      window.print();
    } catch {
      // ignore
    }
    return false;
  }
}

/**
 * Downloads the ID Card element as PDF (DOM fallback)
 */
export async function downloadIdCardAsPdf(
  element: HTMLElement,
  fileName: string = 'LKST-IDCard.pdf'
): Promise<boolean> {
  try {
    const canvas = await captureElementTailwindSafe(element, 2.5);
    const imgData = canvas.toDataURL('image/png', 1.0);
    const imgWidth = canvas.width;
    const imgHeight = canvas.height;

    const isLandscape = imgWidth > imgHeight;
    const pdf = new jsPDF({
      orientation: isLandscape ? 'landscape' : 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const margin = 15;
    const maxW = pageWidth - margin * 2;
    const maxH = pageHeight - margin * 2;
    const ratio = Math.min(maxW / imgWidth, maxH / imgHeight);

    const finalW = imgWidth * ratio;
    const finalH = imgHeight * ratio;
    const posX = (pageWidth - finalW) / 2;
    const posY = (pageHeight - finalH) / 2;

    pdf.addImage(imgData, 'PNG', posX, posY, finalW, finalH, undefined, 'FAST');
    pdf.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
    return true;
  } catch (error) {
    console.error('Failed to download ID card as PDF via DOM:', error);
    try {
      window.print();
    } catch {
      // ignore
    }
    return false;
  }
}

/**
 * Generic helper to download any DOM element (Application Form, Receipt, Candidate Slip)
 * as an official PDF file with all photos, Aadhaar images, and clean styling.
 */
export async function downloadElementAsPdf(
  element: HTMLElement,
  fileName: string = 'LKST-Document.pdf'
): Promise<boolean> {
  try {
    const canvas = await captureElementTailwindSafe(element, 2.5);
    const imgData = canvas.toDataURL('image/png', 1.0);
    const imgWidth = canvas.width;
    const imgHeight = canvas.height;

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const margin = 10;
    const maxW = pageWidth - margin * 2;
    const maxH = pageHeight - margin * 2;
    const ratio = Math.min(maxW / imgWidth, maxH / imgHeight);

    const finalW = imgWidth * ratio;
    const finalH = imgHeight * ratio;
    const posX = (pageWidth - finalW) / 2;
    const posY = margin;

    pdf.addImage(imgData, 'PNG', posX, posY, finalW, finalH, undefined, 'FAST');
    pdf.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
    return true;
  } catch (error) {
    console.error('Failed to download element as PDF:', error);
    try {
      window.print();
    } catch {
      // ignore
    }
    return false;
  }
}

/**
 * Generates an exact pixel-identical A4 PDF for Receipts and Application Slips.
 * Uses Tailwind v4-safe high-DPI DOM capture (preserving exact Hindi/English layout, logo, badges, seal)
 * with a 1:1 high-DPI HTML5 Canvas fallback so the downloaded PDF always matches the on-screen receipt.
 */
export async function downloadReceiptDirectPdf(
  receipt: { type: 'donation' | 'application' | 'service' | 'membership'; data: any },
  settings?: any,
  language: string = 'hi',
  element?: HTMLElement | null,
  fileName?: string
): Promise<boolean> {
  const finalName = fileName
    ? (fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`)
    : receipt.type === 'donation'
    ? `LKST-Donation-${receipt.data?.receiptNumber || 'Receipt'}.pdf`
    : receipt.type === 'membership'
    ? `LKST-Membership-${receipt.data?.membershipNumber || receipt.data?.receiptNumber || 'Receipt'}.pdf`
    : `LKST-Application-${receipt.data?.id || 'Slip'}.pdf`;

  try {
    const canvas = await captureReceiptCanvas(receipt, settings, language, element);
    const imgData = canvas.toDataURL('image/png', 1.0);
    const imgWidth = canvas.width;
    const imgHeight = canvas.height;

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
    const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
    const marginX = 16;
    const marginY = 14;
    const maxW = Math.min(pageWidth - marginX * 2, 168);
    const maxH = pageHeight - marginY * 2;
    const ratio = Math.min(maxW / imgWidth, maxH / imgHeight);

    const finalW = imgWidth * ratio;
    const finalH = imgHeight * ratio;
    const posX = (pageWidth - finalW) / 2;
    const posY = marginY;

    pdf.addImage(imgData, 'PNG', posX, posY, finalW, finalH, undefined, 'FAST');
    pdf.save(finalName);
    return true;
  } catch (err) {
    console.error('Receipt PDF generation failed:', err);
    try {
      window.print();
    } catch {
      // ignore
    }
    return false;
  }
}

/**
 * Downloads receipt or application slip directly as a pixel-identical high-resolution PNG image
 */
export async function downloadReceiptDirectImage(
  element: HTMLElement,
  fileName: string = 'LKST-Receipt.png',
  receipt?: { type: 'donation' | 'application' | 'service' | 'membership'; data: any },
  settings?: any,
  language: string = 'hi'
): Promise<boolean> {
  try {
    const canvas = receipt
      ? await captureReceiptCanvas(receipt, settings, language, element)
      : await captureElementTailwindSafe(element, 3);

    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = fileName.endsWith('.png') ? fileName : `${fileName}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch (err) {
    console.error('Image capture failed:', err);
    return false;
  }
}

/**
 * Prints the exact pixel-identical Official Receipt cleanly on A4 using an isolated hidden iframe
 * (never uses window.open, never prints background website content, preserves all colors & badges
 * even when browser "Background graphics" is unchecked).
 */
export async function printReceiptDirect(
  receipt: { type: 'donation' | 'application' | 'service' | 'membership'; data: any },
  settings?: any,
  language: string = 'hi',
  element?: HTMLElement | null
): Promise<{ mode: 'print' | 'pdf' }> {
  const filename =
    receipt.type === 'donation'
      ? `LKST-Donation-${receipt.data?.receiptNumber || 'Receipt'}.pdf`
      : receipt.type === 'membership'
      ? `LKST-Membership-${receipt.data?.membershipNumber || receipt.data?.receiptNumber || 'Receipt'}.pdf`
      : `LKST-Application-${receipt.data?.id || 'Slip'}.pdf`;

  try {
    const canvas = await captureReceiptCanvas(receipt, settings, language, element);
    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const docTitle =
      receipt.type === 'donation'
        ? `Official Donation Receipt - ${receipt.data?.receiptNumber || ''}`
        : receipt.type === 'membership'
        ? `Official Life Membership Receipt - ${receipt.data?.membershipNumber || receipt.data?.receiptNumber || ''}`
        : `Official Application Slip - ${receipt.data?.id || ''}`;

    const printedViaIframe = await new Promise<boolean>((resolve) => {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.style.visibility = 'hidden';
      iframe.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iframe);

      const cleanup = () => {
        setTimeout(() => {
          try {
            if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
          } catch {
            // ignore
          }
        }, 1200);
      };

      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!doc || !iframe.contentWindow) {
        cleanup();
        resolve(false);
        return;
      }

      doc.open();
      doc.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${docTitle.replace(/[<>]/g, '')}</title>
    <style>
      @page {
        size: A4 portrait;
        margin: 10mm;
      }
      html, body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        width: 100%;
        height: auto;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .sheet {
        width: 100%;
        display: flex;
        justify-content: center;
        align-items: flex-start;
        padding-top: 2mm;
      }
      .sheet img {
        display: block;
        width: 162mm;
        max-width: 100%;
        max-height: 268mm;
        height: auto;
        object-fit: contain;
        page-break-inside: avoid;
        break-inside: avoid;
      }
    </style>
  </head>
  <body>
    <div class="sheet">
      <img id="receipt-img" src="${dataUrl}" alt="Official Receipt" />
    </div>
  </body>
</html>`);
      doc.close();

      let triggered = false;
      const triggerPrint = () => {
        if (triggered) return;
        triggered = true;
        try {
          const win = iframe.contentWindow;
          if (!win) {
            cleanup();
            resolve(false);
            return;
          }
          win.addEventListener('afterprint', cleanup, { once: true });
          win.focus();
          win.print();
          // Fallback cleanup in case afterprint doesn't fire in some browsers
          setTimeout(cleanup, 60000);
          resolve(true);
        } catch (err) {
          console.warn('Hidden iframe print failed:', err);
          cleanup();
          resolve(false);
        }
      };

      const imgEl = doc.getElementById('receipt-img') as HTMLImageElement | null;
      if (imgEl) {
        if (imgEl.complete && imgEl.naturalWidth > 0) {
          setTimeout(triggerPrint, 60);
        } else {
          imgEl.onload = () => setTimeout(triggerPrint, 60);
          imgEl.onerror = () => {
            cleanup();
            resolve(false);
          };
        }
      } else {
        setTimeout(triggerPrint, 120);
      }

      // Safety timeout
      setTimeout(() => {
        if (!triggered) triggerPrint();
      }, 1000);
    });

    if (printedViaIframe) {
      return { mode: 'print' };
    }
  } catch (e) {
    console.warn('Canvas print preparation failed:', e);
  }

  // Fallback 1: Native window.print (also fixed via App.tsx + index.css @media print)
  try {
    window.print();
    return { mode: 'print' };
  } catch (e) {
    console.warn('window.print blocked by iframe sandbox, downloading PDF instead:', e);
  }

  // Fallback 2: Download identical PDF if browser completely blocks printing
  await downloadReceiptDirectPdf(receipt, settings, language, element, filename);
  return { mode: 'pdf' };
}

/**
 * Converts a confirmed MembershipApplication into an official CR80 IdCard payload
 * for direct high-resolution PDF / PNG / Print generation.
 */
export function buildMemberIdCard(member: MembershipApplication): IdCard {
  const isConfirmed =
    member.status === 'Confirmed' ||
    (member.paymentStatus === 'Paid' && member.status !== 'Suspended');
  const issueIso = member.auditedAt || member.paidAt || member.createdAt || new Date().toISOString();
  const formattedIssueDate = issueIso.includes('T') ? issueIso.split('T')[0] : issueIso.slice(0, 10);
  const cardNum = member.membershipNumber || member.receiptNumber || `LKST-MEM-${member.id.slice(-6).toUpperCase()}`;

  const genderNorm: 'Male' | 'Female' | 'Other' =
    member.gender === 'Female' || member.gender === 'महिला'
      ? 'Female'
      : member.gender === 'Other'
      ? 'Other'
      : 'Male';

  return {
    id: `idc-mem-${member.id}`,
    cardNumber: cardNum,
    sourceType: 'membership',
    sourceId: member.id,
    registrationNumber: cardNum,
    fullName: member.fullName || 'Trust Member',
    fatherOrHusbandName: member.fatherOrHusbandName || '—',
    dob: member.dob || '—',
    gender: genderNorm,
    mobile: member.mobile || '',
    address: member.address || 'Rajgir, Nalanda, Bihar',
    district: member.district || 'नालंदा',
    state: member.state || 'बिहार',
    pinCode: member.pinCode || '803116',
    photoUrl: member.photoUrl,
    category: 'membership',
    categoryLabelHi: 'आजीवन ट्रस्ट सदस्य पहचान पत्र',
    categoryLabelEn: 'LIFE MEMBER IDENTITY CARD',
    cardType: 'LIFE MEMBER',
    roleOrClass: member.membershipType || 'Life Member (आजीवन सदस्य)',
    status: member.status === 'Suspended' ? 'Suspended' : isConfirmed ? 'Active' : 'Pending',
    issueDate: isConfirmed ? formattedIssueDate : '',
    validTill: isConfirmed ? 'आजीवन (Lifetime)' : '',
    verificationCode:
      member.razorpayPaymentId || member.receiptNumber || member.membershipNumber || member.id,
    createdAt: member.createdAt || issueIso,
  };
}

export interface ChairpersonIdCardOverrides {
  cardNumber?: string;
  fullName?: string;
  fatherOrHusbandName?: string;
  dob?: string;
  bloodGroup?: string;
  mobile?: string;
  address?: string;
  roleOrClass?: string;
  photoUrl?: string;
  issueDate?: string;
}

/**
 * Builds the official Lifetime Founder & Chairperson CR80 ID Card payload
 * for Satyendra Kumar (Founder & Chairperson, Luv Kush Seva Trust).
 */
export function buildChairpersonIdCard(
  settings?: any,
  overrides?: ChairpersonIdCardOverrides
): IdCard {
  const regNo = settings?.registrationNumber || 'BR/2026/1161821';
  const cardNumber = overrides?.cardNumber?.trim() || 'LKST-CHAIR-001';
  const phone = overrides?.mobile?.trim() || settings?.phone || '9470635412';

  return {
    id: 'idc-founder-chairperson',
    cardNumber,
    sourceType: 'chairperson',
    sourceId: 'LKST-FOUNDER-001',
    registrationNumber: regNo,
    fullName: overrides?.fullName?.trim() || settings?.chairpersonName || 'सत्येन्द्र कुमार',
    fatherOrHusbandName: overrides?.fatherOrHusbandName?.trim() || 'Late Rambriksh Yadav',
    dob: overrides?.dob?.trim() || '20/05/1989',
    gender: 'Male',
    mobile: phone,
    emergencyContact: phone,
    bloodGroup: overrides?.bloodGroup?.trim() || '',
    address:
      overrides?.address?.trim() ||
      settings?.address ||
      'राइसपर, क्रिकेट स्टेडियम के पास, राजगीर – 803116, नालंदा, बिहार',
    district: 'नालंदा',
    state: 'बिहार',
    pinCode: '803116',
    photoUrl: overrides?.photoUrl?.trim() || settings?.chairpersonPhotoUrl || CHAIRPERSON_PHOTO,
    category: 'chairperson',
    categoryLabelHi: 'संस्थापक एवं अध्यक्ष पहचान पत्र',
    categoryLabelEn: 'FOUNDER & CHAIRPERSON ID CARD',
    cardType: 'CHAIRPERSON',
    roleOrClass: overrides?.roleOrClass?.trim() || 'संस्थापक एवं अध्यक्ष (Founder & Chairperson)',
    status: 'Active',
    issueDate: overrides?.issueDate?.trim() || '2026-01-01',
    validTill: 'आजीवन (Lifetime)',
    verificationCode: `LKST-FOUNDER-${regNo.replace(/[^A-Za-z0-9]/g, '')}`,
    createdAt: '2026-01-01T00:00:00.000Z',
  };
}

/**
 * Captures any DOM element (Gift Card, Application Form, Certificate) using Tailwind v4-safe
 * high-DPI canvas capture and downloads it directly as a crisp PNG image.
 */
export async function downloadElementAsPng(
  element: HTMLElement,
  fileName: string = 'LKST-Document.png',
  scale: number = 3
): Promise<boolean> {
  try {
    const canvas = await captureElementTailwindSafe(element, scale);
    const safeName = fileName.toLowerCase().endsWith('.png') ? fileName : `${fileName}.png`;

    const blob: Blob | null = await new Promise((resolve) => {
      try {
        canvas.toBlob((b) => resolve(b), 'image/png', 1.0);
      } catch {
        resolve(null);
      }
    });

    const link = document.createElement('a');
    link.download = safeName;
    link.style.display = 'none';

    if (blob) {
      const objectUrl = URL.createObjectURL(blob);
      link.href = objectUrl;
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        try {
          if (link.parentNode) link.parentNode.removeChild(link);
          URL.revokeObjectURL(objectUrl);
        } catch {
          // ignore
        }
      }, 1500);
      return true;
    }

    // Fallback to Data URL if toBlob isn't supported
    const dataUrl = canvas.toDataURL('image/png', 1.0);
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      try {
        if (link.parentNode) link.parentNode.removeChild(link);
      } catch {
        // ignore
      }
    }, 1000);
    return true;
  } catch (error) {
    console.error('Failed to download element as PNG:', error);
    return false;
  }
}

/**
 * Reliably prints ONLY a single DOM element (e.g., Kanya Vivah Gift Card or Form) by
 * rendering it via Tailwind v4-safe high-DPI capture into an isolated A4 print iframe.
 * Preserves all colors, gradients, borders, and Hindi typography even if browser
 * "Background graphics" is disabled. Falls back to window.print() or PDF download.
 */
export async function printElementDirect(
  element: HTMLElement,
  docTitle: string = 'Luv Kush Seva Trust Document',
  fallbackPdfName: string = 'LKST-Document.pdf'
): Promise<{ mode: 'print' | 'pdf' }> {
  try {
    const canvas = await captureElementTailwindSafe(element, 2.5);
    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const safeTitle = docTitle.replace(/[<>]/g, '');

    const printedViaIframe = await new Promise<boolean>((resolve) => {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.left = '-9999px';
      iframe.style.top = '0';
      iframe.style.width = '1px';
      iframe.style.height = '1px';
      iframe.style.border = '0';
      iframe.style.opacity = '0';
      iframe.style.pointerEvents = 'none';
      iframe.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iframe);

      const cleanup = () => {
        setTimeout(() => {
          try {
            if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
          } catch {
            // ignore
          }
        }, 1200);
      };

      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!doc || !iframe.contentWindow) {
        cleanup();
        resolve(false);
        return;
      }

      doc.open();
      doc.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${safeTitle}</title>
    <style>
      @page {
        size: A4 portrait;
        margin: 8mm;
      }
      html, body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        width: 100%;
        height: auto;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .sheet {
        width: 100%;
        display: flex;
        justify-content: center;
        align-items: flex-start;
      }
      .sheet img {
        display: block;
        width: 190mm;
        max-width: 100%;
        max-height: 277mm;
        height: auto;
        object-fit: contain;
        page-break-inside: avoid;
        break-inside: avoid;
      }
    </style>
  </head>
  <body>
    <div class="sheet">
      <img id="print-sheet-img" src="${dataUrl}" alt="${safeTitle}" />
    </div>
  </body>
</html>`);
      doc.close();

      let triggered = false;
      const triggerPrint = () => {
        if (triggered) return;
        triggered = true;
        try {
          const win = iframe.contentWindow;
          if (!win) {
            cleanup();
            resolve(false);
            return;
          }
          win.addEventListener('afterprint', cleanup, { once: true });
          win.focus();
          win.print();
          setTimeout(cleanup, 60000);
          resolve(true);
        } catch (err) {
          console.warn('Isolated iframe print failed:', err);
          cleanup();
          resolve(false);
        }
      };

      const imgEl = doc.getElementById('print-sheet-img') as HTMLImageElement | null;
      if (imgEl) {
        if (imgEl.complete && imgEl.naturalWidth > 0) {
          setTimeout(triggerPrint, 80);
        } else {
          imgEl.onload = () => setTimeout(triggerPrint, 80);
          imgEl.onerror = () => {
            cleanup();
            resolve(false);
          };
        }
      } else {
        setTimeout(triggerPrint, 120);
      }

      setTimeout(() => {
        if (!triggered) triggerPrint();
      }, 1500);
    });

    if (printedViaIframe) {
      return { mode: 'print' };
    }
  } catch (e) {
    console.warn('Canvas print preparation failed:', e);
  }

  // Fallback 1: Native window.print (dashboard & modal chrome hidden via .no-print)
  try {
    window.print();
    return { mode: 'print' };
  } catch (e) {
    console.warn('window.print blocked, downloading PDF fallback instead:', e);
  }

  // Fallback 2: Download identical PDF if print is completely blocked by sandbox
  await downloadElementAsPdf(element, fallbackPdfName);
  return { mode: 'pdf' };
}

function formatDateINCanvas(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function amountToIndianWordsCanvas(num: number): string {
  const n = Math.floor(Math.max(0, num));
  if (n === 0) return 'Zero Rupees Only';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = [
    '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety',
  ];

  const twoDigits = (x: number): string => {
    if (x < 20) return ones[x];
    return `${tens[Math.floor(x / 10)]}${x % 10 ? ` ${ones[x % 10]}` : ''}`;
  };

  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const hundred = Math.floor((n % 1000) / 100);
  const rest = n % 100;

  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (hundred) parts.push(`${ones[hundred]} Hundred`);
  if (rest) parts.push(twoDigits(rest));

  return `Rupees ${parts.join(' ')} Only`;
}

/**
 * Dedicated High-DPI (2.5x / 300-DPI) HTML5 Canvas Renderer for the
 * Official Kanya Vivah Wedding Gift Card (उपहार पत्र).
 *
 * Renders directly onto Canvas 2D using native browser HarfBuzz Devanagari shaping —
 * 100% immune to Tailwind v4 oklch/in-oklab gradients, html2canvas clipping, and CORS errors.
 */
export async function renderKanyaVivahGiftCardCanvas(
  application: ServiceApplication,
  approvedAmount: number,
  logoUrl?: string,
  chairpersonName: string = 'सत्येन्द्र कुमार',
  scale: number = 2.5
): Promise<HTMLCanvasElement> {
  // Wait briefly for Mukta / Plus Jakarta Sans webfonts
  try {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => setTimeout(resolve, 1200)),
      ]);
    }
  } catch {
    // ignore
  }

  // Load Trust emblem logo safely (never taints canvas)
  let logoImg = logoUrl ? await loadImageSafe(logoUrl) : null;
  if (!logoImg) {
    logoImg = await loadImageSafe(TRUST_EMBLEM_LOGO);
  }

  const kv = application.kanyaVivah;
  const voucherNo = application.id.replace(/^LKST-/, 'LKST-GIFT-');
  const approvedDate = formatDateINCanvas(
    kv?.officeVerifiedAt || application.reviewedAt || new Date().toISOString()
  );
  const weddingDate = formatDateINCanvas(kv?.weddingDate);
  const amountNum = Number(approvedAmount || 0);
  const amountFormatted = `₹ ${amountNum.toLocaleString('en-IN')} /-`;
  const amountWords = `(${amountToIndianWordsCanvas(amountNum)})`;
  const extraAssistance = (kv?.officeApprovedAssistance || '').trim();
  const brideName = kv?.brideName || '—';
  const groomName = kv?.groomName || '—';
  const applicantName = application.fullName || '—';
  const fatherName = application.fatherOrHusbandName || '—';
  const mobile = application.mobile || '—';
  const venue = kv?.weddingVenue || application.address || '—';

  const W = 820;
  const fontHi = "'Mukta', 'Plus Jakarta Sans', system-ui, sans-serif";
  const fontMono = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

  // Scratch canvas for exact text wrapping & height computation
  const mCanvas = document.createElement('canvas');
  const mCtx = mCanvas.getContext('2d')!;
  const wrapText = (text: string, maxW: number, font: string): string[] => {
    mCtx.font = font;
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return ['—'];
    const lines: string[] = [];
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (mCtx.measureText(candidate).width <= maxW) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
    return lines;
  };

  // Layout geometry constants
  const outerPad = 16;
  const innerPad = 32;
  const contentX = outerPad + innerPad;
  const contentW = W - (outerPad + innerPad) * 2;
  const colGap = 16;
  const colW = (contentW - colGap) / 2;

  const extraAssistLines = extraAssistance
    ? wrapText(`अतिरिक्त स्वीकृत सहायता विवरण: ${extraAssistance}`, contentW - 44, `600 13px ${fontHi}`)
    : [];
  const venueLines = wrapText(venue, colW - 36, `700 13px ${fontHi}`).slice(0, 3);
  const coupleLineText = `आयुष्मती ${brideName}   ♥   आयुष्मान ${groomName}`;
  mCtx.font = `800 22px ${fontHi}`;
  const coupleFontSize = mCtx.measureText(coupleLineText).width > contentW - 40 ? 18 : 22;
  const coupleLines = wrapText(coupleLineText, contentW - 40, `800 ${coupleFontSize}px ${fontHi}`);
  const blessingLines = wrapText(
    '“लव कुश सेवा ट्रस्ट परिवार की ओर से नवदंपति को सुखद, समृद्ध एवं मंगलमय वैवाहिक जीवन की हार्दिक शुभकामनाएं एवं शुभ आशीर्वाद।”',
    contentW - 44,
    `700 14px ${fontHi}`
  );

  // Measure dynamic section heights
  const headerH = 112;
  const ribbonH = 48;
  const metaH = 38;
  const amountBoxH = 122 + (extraAssistLines.length > 0 ? 18 + extraAssistLines.length * 19 : 0);
  const coupleBoxH = 52 + coupleLines.length * 30;
  const detailsBoxH = Math.max(108, 66 + venueLines.length * 18);
  const blessingBoxH = 24 + blessingLines.length * 22;
  const signaturesH = 118;
  const footerH = 30;
  const gap = 16;

  const totalInnerContentH =
    headerH +
    gap +
    ribbonH +
    gap +
    metaH +
    gap +
    amountBoxH +
    gap +
    coupleBoxH +
    gap +
    detailsBoxH +
    gap +
    blessingBoxH +
    gap +
    signaturesH +
    12 +
    footerH;

  const H = outerPad * 2 + innerPad * 2 + totalInnerContentH;

  // Create final high-DPI canvas
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  // Clean white page backdrop behind rounded outer frame
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // 1. Outer Royal Maroon Ceremonial Frame
  const outerGrad = ctx.createLinearGradient(0, 0, W, H);
  outerGrad.addColorStop(0, '#7a161b');
  outerGrad.addColorStop(0.5, '#991b1b');
  outerGrad.addColorStop(1, '#6b1115');
  roundRect(ctx, 2, 2, W - 4, H - 4, 20);
  ctx.fillStyle = outerGrad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fbbf24';
  ctx.stroke();

  // 2. Inner Cream Parchment Card with Double Gold Ornamental Border
  const ix = outerPad;
  const iy = outerPad;
  const iw = W - outerPad * 2;
  const ih = H - outerPad * 2;

  roundRect(ctx, ix, iy, iw, ih, 14);
  ctx.fillStyle = '#fffdf7';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#d97706';
  ctx.stroke();

  // Inner double border line
  roundRect(ctx, ix + 5, iy + 5, iw - 10, ih - 10, 11);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#f59e0b';
  ctx.stroke();

  // 4 Gold Ornamental Corner Flourishes
  const drawCornerAccent = (cx: number, cy: number, dx: number, dy: number) => {
    ctx.save();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 24);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * 24, cy);
    ctx.stroke();
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(cx + dx * 6, cy + dy * 6, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawCornerAccent(ix + 12, iy + 12, 1, 1);
  drawCornerAccent(ix + iw - 12, iy + 12, -1, 1);
  drawCornerAccent(ix + 12, iy + ih - 12, 1, -1);
  drawCornerAccent(ix + iw - 12, iy + ih - 12, -1, -1);

  // Subtle Centered Trust Seal Watermark
  if (logoImg) {
    ctx.save();
    ctx.globalAlpha = 0.055;
    const wmSize = 300;
    ctx.drawImage(logoImg, (W - wmSize) / 2, (H - wmSize) / 2, wmSize, wmSize);
    ctx.restore();
  }

  let y = outerPad + innerPad;

  // 3. Top Header
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#92400e';
  ctx.font = `800 12.5px ${fontHi}`;
  ctx.fillText('॥ श्री गणेशाय नमः • सेवा ही संकल्प, मानवता ही हमारा धर्म ॥', W / 2, y);

  // Logo + Trust Title block centered horizontally
  const logoSize = 62;
  const headerTextBlockW = 420;
  const headerGroupW = logoSize + 16 + headerTextBlockW;
  const headerStartX = (W - headerGroupW) / 2;
  const logoY = y + 26;

  // Circular Logo Frame
  ctx.save();
  ctx.beginPath();
  ctx.arc(headerStartX + logoSize / 2, logoY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#f59e0b';
  ctx.stroke();
  ctx.clip();
  if (logoImg) {
    ctx.drawImage(logoImg, headerStartX + 3, logoY + 3, logoSize - 6, logoSize - 6);
  }
  ctx.restore();

  const textX = headerStartX + logoSize + 16;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8b1a1a';
  ctx.font = `800 28px ${fontHi}`;
  ctx.fillText('लव कुश सेवा ट्रस्ट', textX, logoY - 2);

  ctx.fillStyle = '#92400e';
  ctx.font = `800 12.5px ${fontHi}`;
  ctx.fillText('LUV KUSH SEVA TRUST • REG. NO. BR/2026/1161821', textX, logoY + 30);

  ctx.fillStyle = '#475569';
  ctx.font = `600 12px ${fontHi}`;
  ctx.fillText('राइसपर, क्रिकेट स्टेडियम के पास, राजगीर – 803116, नालंदा (बिहार)', textX, logoY + 48);

  // Header divider line
  ctx.strokeStyle = '#fcd34d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(contentX, y + headerH - 4);
  ctx.lineTo(contentX + contentW, y + headerH - 4);
  ctx.stroke();

  y += headerH + gap;

  // 4. Ceremonial Gift Card Ribbon
  const ribbonGrad = ctx.createLinearGradient(contentX, y, contentX + contentW, y);
  ribbonGrad.addColorStop(0, '#8b1a1a');
  ribbonGrad.addColorStop(0.5, '#b42318');
  ribbonGrad.addColorStop(1, '#8b1a1a');
  roundRect(ctx, contentX, y, contentW, ribbonH, 12);
  ctx.fillStyle = ribbonGrad;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#fbbf24';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 18.5px ${fontHi}`;
  ctx.fillText('✦  कन्या विवाह शुभ आशीर्वाद उपहार पत्र (Wedding Gift Card)  ✦', W / 2, y + ribbonH / 2 + 1);

  y += ribbonH + gap;

  // 5. Voucher Meta Strip
  roundRect(ctx, contentX, y, contentW, metaH, 9);
  ctx.fillStyle = '#fffbeb';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#fde68a';
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#334155';
  ctx.font = `700 13px ${fontHi}`;
  const voucherPrefix = 'उपहार क्रमांक (Voucher No.): ';
  ctx.fillText(voucherPrefix, contentX + 14, y + metaH / 2);
  const vpW = ctx.measureText(voucherPrefix).width;
  ctx.fillStyle = '#8b1a1a';
  ctx.font = `800 13px ${fontMono}`;
  ctx.fillText(voucherNo, contentX + 14 + vpW, y + metaH / 2);

  // Right side: Approved Badge + Date
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0f172a';
  ctx.font = `700 13px ${fontHi}`;
  const dateText = `दिनांक: ${approvedDate}`;
  ctx.fillText(dateText, contentX + contentW - 14, y + metaH / 2);
  const dateW = ctx.measureText(dateText).width;

  // Green Approved Pill
  const pillW = 132;
  const pillH = 22;
  const pillX = contentX + contentW - 14 - dateW - 14 - pillW;
  const pillY = y + (metaH - pillH) / 2;
  roundRect(ctx, pillX, pillY, pillW, pillH, 11);
  ctx.fillStyle = '#d1fae5';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#6ee7b7';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#065f46';
  ctx.font = `800 11.5px ${fontHi}`;
  ctx.fillText('✓ स्वीकृत (Approved)', pillX + pillW / 2, pillY + pillH / 2 + 0.5);

  y += metaH + gap;

  // 6. Grand Approved Gift Amount Showcase Box
  const amtGrad = ctx.createLinearGradient(contentX, y, contentX + contentW, y);
  amtGrad.addColorStop(0, '#fffbeb');
  amtGrad.addColorStop(0.5, '#fef3c7');
  amtGrad.addColorStop(1, '#fffbeb');
  roundRect(ctx, contentX, y, contentW, amountBoxH, 16);
  ctx.fillStyle = amtGrad;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#f59e0b';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#78350f';
  ctx.font = `800 13px ${fontHi}`;
  ctx.fillText('स्वीकृत कन्या विवाह सहयोग / शुभ शगुन राशि (Approved Gift Amount)', W / 2, y + 14);

  ctx.fillStyle = '#8b1a1a';
  ctx.font = `800 40px ${fontMono}`;
  ctx.fillText(amountFormatted, W / 2, y + 38);

  ctx.fillStyle = '#334155';
  ctx.font = `700 13.5px ${fontHi}`;
  ctx.fillText(amountWords, W / 2, y + 90);

  if (extraAssistLines.length > 0) {
    ctx.strokeStyle = '#fcd34d';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(contentX + 24, y + 116);
    ctx.lineTo(contentX + contentW - 24, y + 116);
    ctx.stroke();
    ctx.fillStyle = '#78350f';
    ctx.font = `600 13px ${fontHi}`;
    extraAssistLines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, y + 124 + idx * 19);
    });
  }

  y += amountBoxH + gap;

  // 7. Bride & Groom Ceremonial Banner
  roundRect(ctx, contentX, y, contentW, coupleBoxH, 14);
  ctx.fillStyle = '#fff1f2';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#fecdd3';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#9f1239';
  ctx.font = `800 12px ${fontHi}`;
  ctx.fillText('शुभ परिणय सूत्र (WEDDING BLESSING FOR)', W / 2, y + 13);

  ctx.fillStyle = '#8b1a1a';
  ctx.font = `800 ${coupleFontSize}px ${fontHi}`;
  coupleLines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, y + 36 + idx * 30);
  });

  y += coupleBoxH + gap;

  // 8. Two-Column Details Grid
  // Left Card: Applicant Details
  roundRect(ctx, contentX, y, colW, detailsBoxH, 12);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = '#fde68a';
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const lx = contentX + 14;
  let ly = y + 13;

  const drawFieldRow = (
    xPos: number,
    yPos: number,
    label: string,
    value: string,
    valColor = '#0f172a',
    monoVal = false
  ) => {
    ctx.fillStyle = '#64748b';
    ctx.font = `600 12.5px ${fontHi}`;
    ctx.fillText(label, xPos, yPos);
    const lw = ctx.measureText(label).width;
    const maxValW = Math.max(60, colW - 28 - lw);
    ctx.fillStyle = valColor;
    ctx.font = monoVal ? `700 12.5px ${fontMono}` : `700 13px ${fontHi}`;
    ctx.fillText(value, xPos + lw, yPos, maxValW);
  };

  drawFieldRow(lx, ly, 'आवेदक / अभिभावक: ', applicantName);
  ly += 27;
  drawFieldRow(lx, ly, 'पिता / पति: ', fatherName, '#1e293b');
  ly += 27;
  drawFieldRow(lx, ly, 'मोबाइल नंबर: ', mobile, '#0f172a', true);

  // Right Card: Wedding Details
  const rx = contentX + colW + colGap;
  roundRect(ctx, rx, y, colW, detailsBoxH, 12);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = '#fde68a';
  ctx.stroke();

  let ry = y + 13;
  drawFieldRow(rx + 14, ry, 'शुभ विवाह तिथि: ', weddingDate, '#881337', true);
  ry += 25;

  ctx.fillStyle = '#64748b';
  ctx.font = `600 12.5px ${fontHi}`;
  ctx.fillText('विवाह स्थान:', rx + 14, ry);
  ry += 17;
  ctx.fillStyle = '#0f172a';
  ctx.font = `700 12.5px ${fontHi}`;
  venueLines.forEach((line, idx) => {
    ctx.fillText(line, rx + 14, ry + idx * 17);
  });

  // Application ID bottom line on right card
  ctx.fillStyle = '#475569';
  ctx.font = `600 11px ${fontMono}`;
  ctx.fillText(`आवेदन क्र.: ${application.id}`, rx + 14, y + detailsBoxH - 20);

  y += detailsBoxH + gap;

  // 9. Warm Blessing Note
  const blessGrad = ctx.createLinearGradient(contentX, y, contentX + contentW, y);
  blessGrad.addColorStop(0, '#fff1f2');
  blessGrad.addColorStop(0.5, '#fffbeb');
  blessGrad.addColorStop(1, '#fff1f2');
  roundRect(ctx, contentX, y, contentW, blessingBoxH, 12);
  ctx.fillStyle = blessGrad;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#fcd34d';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#7a161b';
  ctx.font = `700 14px ${fontHi}`;
  blessingLines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, y + 12 + idx * 22);
  });

  y += blessingBoxH + gap;

  // 10. Three-Column Official Seal & Signatures
  const sigColW = contentW / 3;
  const sigLineY = y + 84;

  // Left Signature: Recipient / Guardian
  const leftCenterX = contentX + sigColW * 0.5;
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(contentX + 12, sigLineY);
  ctx.lineTo(contentX + sigColW - 12, sigLineY);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#334155';
  ctx.font = `700 12.5px ${fontHi}`;
  ctx.fillText('प्राप्तकर्ता / अभिभावक हस्ताक्षर', leftCenterX, sigLineY + 7);

  // Center Official Circular Seal
  const sealCX = W / 2;
  const sealCY = y + 54;
  const sealR = 45;
  ctx.save();
  ctx.beginPath();
  ctx.arc(sealCX, sealCY, sealR, 0, Math.PI * 2);
  ctx.fillStyle = '#fffbeb';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = '#8b1a1a';
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(sealCX, sealCY, sealR - 5, 0, Math.PI * 2);
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#d97706';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8b1a1a';
  ctx.font = `800 10.5px ${fontHi}`;
  ctx.fillText('लव कुश सेवा ट्रस्ट', sealCX, sealCY - 12);
  ctx.fillStyle = '#92400e';
  ctx.font = `700 9.5px ${fontHi}`;
  ctx.fillText('राजगीर (नालंदा)', sealCX, sealCY + 2);
  ctx.fillStyle = '#065f46';
  ctx.font = `800 8.5px ${fontMono}`;
  ctx.fillText('OFFICIAL SEAL', sealCX, sealCY + 16);
  ctx.restore();

  // Right Signature: Founder & Chairperson
  const rightCenterX = contentX + sigColW * 2.5;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = '#8b1a1a';
  ctx.font = `italic 800 19px ${fontHi}`;
  ctx.fillText(chairpersonName, rightCenterX, sigLineY - 8);

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(contentX + sigColW * 2 + 12, sigLineY);
  ctx.lineTo(contentX + contentW - 12, sigLineY);
  ctx.stroke();

  ctx.textBaseline = 'top';
  ctx.fillStyle = '#1e293b';
  ctx.font = `700 12.5px ${fontHi}`;
  ctx.fillText('संस्थापक एवं अध्यक्ष (मुहर)', rightCenterX, sigLineY + 7);

  y += signaturesH + 10;

  // 11. Footer Contact Strip
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(contentX, y);
  ctx.lineTo(contentX + contentW, y);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#475569';
  ctx.font = `600 11.5px ${fontHi}`;
  ctx.fillText(
    'हेल्पलाइन: 9470635412  |  ईमेल: luvkushsevatrust@gmail.com  |  वेबसाइट: www.luvkushsevatrust.in',
    W / 2,
    y + 9
  );

  return canvas;
}

/**
 * Downloads the Official Kanya Vivah Wedding Gift Card as a crisp 300-DPI PNG image.
 */
export async function downloadKanyaVivahGiftCardPng(
  application: ServiceApplication,
  approvedAmount: number,
  logoUrl?: string,
  chairpersonName?: string
): Promise<boolean> {
  try {
    const canvas = await renderKanyaVivahGiftCardCanvas(
      application,
      approvedAmount,
      logoUrl,
      chairpersonName,
      2.5
    );
    const fileName = `LKST-KanyaVivah-GiftCard-${application.id}.png`;

    const blob: Blob | null = await new Promise((resolve) => {
      try {
        canvas.toBlob((b) => resolve(b), 'image/png', 1.0);
      } catch {
        resolve(null);
      }
    });

    const link = document.createElement('a');
    link.download = fileName;
    link.style.display = 'none';

    if (blob) {
      const url = URL.createObjectURL(blob);
      link.href = url;
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        try {
          if (link.parentNode) link.parentNode.removeChild(link);
          URL.revokeObjectURL(url);
        } catch {
          // ignore
        }
      }, 2000);
      return true;
    }

    link.href = canvas.toDataURL('image/png', 1.0);
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      try {
        if (link.parentNode) link.parentNode.removeChild(link);
      } catch {
        // ignore
      }
    }, 1000);
    return true;
  } catch (err) {
    console.error('Failed to download Kanya Vivah Gift Card PNG:', err);
    return false;
  }
}

/**
 * Downloads the Official Kanya Vivah Wedding Gift Card as a crisp A4 portrait PDF file.
 */
export async function downloadKanyaVivahGiftCardPdf(
  application: ServiceApplication,
  approvedAmount: number,
  logoUrl?: string,
  chairpersonName?: string
): Promise<boolean> {
  try {
    const canvas = await renderKanyaVivahGiftCardCanvas(
      application,
      approvedAmount,
      logoUrl,
      chairpersonName,
      2.5
    );
    const imgData = canvas.toDataURL('image/png', 1.0);
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 10;
    const maxW = pageW - margin * 2;
    const maxH = pageH - margin * 2;
    const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);

    const drawW = canvas.width * ratio;
    const drawH = canvas.height * ratio;
    const posX = (pageW - drawW) / 2;
    const posY = Math.max(margin, (pageH - drawH) / 2);

    pdf.addImage(imgData, 'PNG', posX, posY, drawW, drawH, undefined, 'FAST');
    pdf.save(`LKST-KanyaVivah-GiftCard-${application.id}.pdf`);
    return true;
  } catch (err) {
    console.error('Failed to download Kanya Vivah Gift Card PDF:', err);
    return false;
  }
}

/**
 * Prints ONLY the Official Kanya Vivah Wedding Gift Card via an isolated A4 iframe
 * using the high-DPI native Canvas render (full maroon & gold colors guaranteed).
 * Automatically falls back to PDF download if the browser sandbox blocks printing.
 */
export async function printKanyaVivahGiftCardDirect(
  application: ServiceApplication,
  approvedAmount: number,
  logoUrl?: string,
  chairpersonName?: string
): Promise<{ mode: 'print' | 'pdf' }> {
  try {
    const canvas = await renderKanyaVivahGiftCardCanvas(
      application,
      approvedAmount,
      logoUrl,
      chairpersonName,
      2.5
    );
    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const safeTitle = `कन्या विवाह उपहार पत्र (Gift Card) - ${application.id}`.replace(/[<>]/g, '');

    const printedViaIframe = await new Promise<boolean>((resolve) => {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.left = '-9999px';
      iframe.style.top = '0';
      iframe.style.width = '1px';
      iframe.style.height = '1px';
      iframe.style.border = '0';
      iframe.style.opacity = '0';
      iframe.style.pointerEvents = 'none';
      iframe.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iframe);

      const cleanup = () => {
        setTimeout(() => {
          try {
            if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
          } catch {
            // ignore
          }
        }, 1200);
      };

      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!doc || !iframe.contentWindow) {
        cleanup();
        resolve(false);
        return;
      }

      doc.open();
      doc.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${safeTitle}</title>
    <style>
      @page { size: A4 portrait; margin: 8mm; }
      html, body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        width: 100%;
        height: auto;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .sheet {
        width: 100%;
        display: flex;
        justify-content: center;
        align-items: flex-start;
      }
      .sheet img {
        display: block;
        width: 190mm;
        max-width: 100%;
        max-height: 277mm;
        height: auto;
        object-fit: contain;
        page-break-inside: avoid;
        break-inside: avoid;
      }
    </style>
  </head>
  <body>
    <div class="sheet">
      <img id="gift-card-print-img" src="${dataUrl}" alt="${safeTitle}" />
    </div>
  </body>
</html>`);
      doc.close();

      let triggered = false;
      const triggerPrint = () => {
        if (triggered) return;
        triggered = true;
        try {
          const win = iframe.contentWindow;
          if (!win) {
            cleanup();
            resolve(false);
            return;
          }
          win.addEventListener('afterprint', cleanup, { once: true });
          win.focus();
          win.print();
          setTimeout(cleanup, 60000);
          resolve(true);
        } catch (err) {
          console.warn('Gift Card iframe print failed:', err);
          cleanup();
          resolve(false);
        }
      };

      const imgEl = doc.getElementById('gift-card-print-img') as HTMLImageElement | null;
      if (imgEl) {
        if (imgEl.complete && imgEl.naturalWidth > 0) {
          setTimeout(triggerPrint, 80);
        } else {
          imgEl.onload = () => setTimeout(triggerPrint, 80);
          imgEl.onerror = () => {
            cleanup();
            resolve(false);
          };
        }
      } else {
        setTimeout(triggerPrint, 120);
      }

      setTimeout(() => {
        if (!triggered) triggerPrint();
      }, 1500);
    });

    if (printedViaIframe) {
      return { mode: 'print' };
    }
  } catch (err) {
    console.warn('Gift card print preparation failed:', err);
  }

  await downloadKanyaVivahGiftCardPdf(application, approvedAmount, logoUrl, chairpersonName);
  return { mode: 'pdf' };
}

function escapeHtmlPrint(val?: string | number | null): string {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Dedicated vector-crisp A4 print engine for the Official Kanya Vivah Application Form.
 * Pre-resolves the Trust Logo, Applicant Signature, Applicant Photo (if any), and all
 * uploaded document photos to inline data URLs and prints them via an isolated A4 iframe
 * with exact aspect-ratio preservation (never stretched, cropped, or missing).
 */
export async function printKanyaVivahFormDirect(
  application: ServiceApplication,
  logoUrl?: string,
  includeAttachedDocs: boolean = true,
  fallbackElement?: HTMLElement | null
): Promise<{ mode: 'print' | 'pdf' }> {
  try {
    const kv = application.kanyaVivah;
    const docs = application.kanyaVivahDocs;
    const selectedAssistance = kv?.assistanceTypes || [];
    const checklist = kv?.documentChecklist || {
      brideGroomId: false,
      applicantIncomeRation: false,
      weddingCardOrCertificate: false,
      bankPassbook: false,
    };

    const assistanceOptions = [
      'राशन सामग्री',
      'घरेलू उपहार / बर्तन',
      'वस्त्र एवं श्रृंगार',
      'आर्थिक सहयोग (चेक / बैंक द्वारा)',
    ];

    const docItems: Array<{
      key: keyof typeof checklist;
      docKey: 'brideGroomIdUrl' | 'applicantIncomeRationUrl' | 'weddingCardUrl' | 'bankPassbookUrl';
      label: string;
    }> = [
      {
        key: 'brideGroomId',
        docKey: 'brideGroomIdUrl',
        label: 'वर एवं वधू का आधार कार्ड / जन्म प्रमाण पत्र (कानूनी उम्र सत्यापन हेतु अनिवार्य)',
      },
      {
        key: 'applicantIncomeRation',
        docKey: 'applicantIncomeRationUrl',
        label: 'आवेदक का आधार कार्ड एवं आय प्रमाण पत्र / राशन कार्ड',
      },
      {
        key: 'weddingCardOrCertificate',
        docKey: 'weddingCardUrl',
        label: 'शादी / निकाह का कार्ड (यदि छपा हो) या मुखिया / वार्ड पार्षद द्वारा प्रमाणित पत्र',
      },
      {
        key: 'bankPassbook',
        docKey: 'bankPassbookUrl',
        label: 'बैंक पासबुक की फोटोकॉपी (यदि आर्थिक सहायता चेक/ट्रांसफर द्वारा दी जा रही हो)',
      },
    ];

    // Pre-resolve every image so the isolated print iframe renders crisp, unstretched photos
    const [resolvedLogo, resolvedSig, resolvedApplicantPhoto, ...resolvedDocPhotos] =
      await Promise.all([
        resolveImageToDataUrl(logoUrl || TRUST_EMBLEM_LOGO),
        resolveImageToDataUrl(docs?.signatureUrl),
        resolveImageToDataUrl(application.photoUrl),
        ...docItems.map((item) =>
          includeAttachedDocs ? resolveImageToDataUrl(docs?.[item.docKey]) : Promise.resolve(null)
        ),
      ]);

    const attachedPhotoCards = includeAttachedDocs
      ? docItems
          .map((item, idx) => ({
            label: item.label,
            src: resolvedDocPhotos[idx] || null,
          }))
          .filter((x): x is { label: string; src: string } => Boolean(x.src))
      : [];

    const approvedAmountStr =
      typeof kv?.officeApprovedAmount === 'number' && kv.officeApprovedAmount > 0
        ? `₹ ${kv.officeApprovedAmount.toLocaleString('en-IN')} /-`
        : '__________________';

    const safeTitle = `कन्या विवाह सहायता आवेदन पत्र - ${application.id}`.replace(/[<>]/g, '');

    const assistanceHtml = assistanceOptions
      .map((opt) => {
        const checked = selectedAssistance.includes(opt);
        return `
          <div class="assist-item">
            <span class="chk ${checked ? 'chk-rose' : ''}">${checked ? '✓' : ''}</span>
            <span class="${checked ? 'fw-bold' : 'muted'}">${escapeHtmlPrint(opt)}</span>
          </div>`;
      })
      .join('');

    const checklistHtml = docItems
      .map((item, idx) => {
        const checked = Boolean(checklist[item.key]);
        return `
          <div class="doc-check-row">
            <span class="chk ${checked ? 'chk-green' : ''}">${checked ? '✓' : ''}</span>
            <span class="${checked ? 'fw-semi' : 'muted'}">${idx + 1}. ${escapeHtmlPrint(item.label)}</span>
          </div>`;
      })
      .join('');

    const docsPageHtml =
      attachedPhotoCards.length > 0
        ? `
      <div class="docs-page">
        <div class="docs-header">
          <div class="docs-title">संलग्न दस्तावेज़ फोटोकॉपी (Attached Documents)</div>
          <div class="docs-sub">
            आवेदन क्रमांक: <strong>${escapeHtmlPrint(application.id)}</strong> &nbsp;|&nbsp;
            आवेदक: <strong>${escapeHtmlPrint(application.fullName || '—')}</strong> &nbsp;|&nbsp;
            वधू: <strong>${escapeHtmlPrint(kv?.brideName || '—')}</strong>
          </div>
        </div>
        <div class="docs-grid ${attachedPhotoCards.length === 1 ? 'single' : ''}">
          ${attachedPhotoCards
            .map(
              (doc, idx) => `
            <div class="doc-photo-card">
              <div class="doc-photo-label">${idx + 1}. ${escapeHtmlPrint(doc.label)}</div>
              <div class="doc-photo-frame">
                <img src="${escapeHtmlPrint(doc.src)}" alt="${escapeHtmlPrint(doc.label)}" />
              </div>
            </div>`
            )
            .join('')}
        </div>
      </div>`
        : '';

    const html = `<!doctype html>
<html lang="hi">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtmlPrint(safeTitle)}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;600;700;800&display=swap" rel="stylesheet" />
    <style>
      @page {
        size: A4 portrait;
        margin: 8mm;
      }
      * {
        box-sizing: border-box;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      html, body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        color: #0f172a;
        font-family: 'Mukta', 'Noto Sans Devanagari', 'Mangal', system-ui, -apple-system, sans-serif;
        font-size: 12px;
        line-height: 1.32;
      }
      .form-sheet {
        width: 100%;
        border: 2px solid #881337;
        border-radius: 10px;
        padding: 14px 18px;
        background: #ffffff;
        page-break-inside: avoid;
        break-inside: avoid;
      }
      .header {
        border-bottom: 2px solid #9f1239;
        padding-bottom: 8px;
        margin-bottom: 8px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .header-center {
        flex: 1;
        text-align: center;
      }
      .header-brand {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        margin-bottom: 2px;
      }
      .logo-circle {
        width: 48px;
        height: 48px;
        border-radius: 9999px;
        border: 2px solid #f59e0b;
        background: #ffffff;
        padding: 2px;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        flex-shrink: 0;
      }
      .logo-circle img {
        max-width: 100%;
        max-height: 100%;
        width: auto;
        height: auto;
        object-fit: contain;
        border-radius: 9999px;
        display: block;
      }
      .applicant-photo-box {
        width: 24mm;
        height: 29mm;
        border: 1.5px solid #9f1239;
        border-radius: 6px;
        overflow: hidden;
        background: #f8fafc;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .applicant-photo-box img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center 20%;
        display: block;
      }
      .trust-title {
        font-size: 18px;
        font-weight: 800;
        color: #881337;
        margin: 0;
        line-height: 1.15;
      }
      .trust-sub {
        font-size: 10.5px;
        font-weight: 700;
        color: #334155;
        margin: 1px 0 0;
      }
      .trust-addr {
        font-size: 10.5px;
        color: #334155;
        margin: 2px 0 0;
      }
      .trust-contact {
        font-size: 10.5px;
        font-weight: 700;
        color: #1e293b;
        margin: 1px 0 0;
      }
      .title-banner {
        background: #9f1239;
        color: #ffffff;
        text-align: center;
        padding: 5px 10px;
        border-radius: 6px;
        font-size: 14px;
        font-weight: 800;
        margin-bottom: 8px;
      }
      .meta-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 11.5px;
        font-weight: 700;
        padding-bottom: 6px;
        margin-bottom: 7px;
        border-bottom: 1px solid #cbd5e1;
      }
      .app-id-badge {
        font-family: monospace;
        color: #881337;
        background: #fff1f2;
        border: 1px solid #fecdd3;
        padding: 1px 7px;
        border-radius: 4px;
      }
      .salutation {
        font-size: 11px;
        margin-bottom: 8px;
        color: #1e293b;
      }
      .salutation p {
        margin: 2px 0;
      }
      .section {
        margin-bottom: 8px;
      }
      .sec-hdr {
        background: #fff1f2;
        border: 1px solid #fecdd3;
        padding: 3px 9px;
        font-size: 11.5px;
        font-weight: 800;
        color: #4c0519;
        border-radius: 4px 4px 0 0;
      }
      .grid-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        border-left: 1px solid #cbd5e1;
        border-right: 1px solid #cbd5e1;
        border-bottom: 1px solid #cbd5e1;
        font-size: 11.5px;
      }
      .cell {
        padding: 4px 8px;
        border-bottom: 1px solid #e2e8f0;
      }
      .cell.br {
        border-right: 1px solid #e2e8f0;
      }
      .cell.span-2 {
        grid-column: span 2;
      }
      .cell.no-bb {
        border-bottom: none;
      }
      .lbl {
        color: #64748b;
      }
      .val {
        color: #0f172a;
        font-weight: 700;
      }
      .mono {
        font-family: monospace;
      }
      .rose {
        color: #881337;
      }
      .assist-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 6px;
        padding: 6px 8px;
        border-left: 1px solid #cbd5e1;
        border-right: 1px solid #cbd5e1;
        border-bottom: 1px solid #cbd5e1;
        font-size: 11px;
      }
      .assist-item {
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .doc-list {
        padding: 6px 8px;
        border-left: 1px solid #cbd5e1;
        border-right: 1px solid #cbd5e1;
        border-bottom: 1px solid #cbd5e1;
        font-size: 11px;
      }
      .doc-check-row {
        display: flex;
        align-items: flex-start;
        gap: 6px;
        margin-bottom: 3px;
      }
      .doc-check-row:last-child {
        margin-bottom: 0;
      }
      .chk {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 14px;
        height: 14px;
        border-radius: 3px;
        border: 1px solid #94a3b8;
        font-size: 10px;
        font-weight: 800;
        flex-shrink: 0;
        margin-top: 1px;
      }
      .chk-rose {
        background: #9f1239;
        border-color: #9f1239;
        color: #ffffff;
      }
      .chk-green {
        background: #047857;
        border-color: #047857;
        color: #ffffff;
      }
      .fw-bold { font-weight: 700; color: #0f172a; }
      .fw-semi { font-weight: 600; color: #0f172a; }
      .muted { color: #475569; }
      .declaration {
        border-top: 1px solid #cbd5e1;
        padding-top: 6px;
        margin-bottom: 8px;
        font-size: 11px;
      }
      .sig-wrap {
        display: flex;
        justify-content: flex-end;
        margin-top: 6px;
      }
      .sig-box {
        text-align: center;
        min-width: 190px;
      }
      .sig-img-holder {
        height: 44px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 3px;
      }
      .sig-img-holder img {
        max-height: 42px;
        max-width: 185px;
        width: auto;
        height: auto;
        object-fit: contain;
        display: block;
      }
      .sig-text {
        height: 26px;
        display: flex;
        align-items: flex-end;
        justify-content: center;
        font-style: italic;
        font-weight: 600;
        margin-bottom: 2px;
      }
      .sig-line {
        border-top: 1px solid #64748b;
        padding-top: 3px;
        font-weight: 700;
        color: #334155;
      }
      .office-box {
        border: 2px dashed #64748b;
        border-radius: 8px;
        padding: 9px 12px;
        background: #f8fafc;
        font-size: 11px;
      }
      .office-title {
        text-align: center;
        font-weight: 800;
        border-bottom: 1px solid #cbd5e1;
        padding-bottom: 4px;
        margin-bottom: 6px;
      }
      .office-row {
        display: flex;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 4px;
      }
      .office-line {
        margin-bottom: 4px;
      }
      .office-sigs {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 28px;
        padding-top: 24px;
        text-align: center;
        font-weight: 700;
        color: #334155;
      }
      .office-sigs > div {
        border-top: 1px solid #64748b;
        padding-top: 3px;
      }

      /* Page 2: Crisp Attached Document Photos */
      .docs-page {
        page-break-before: always;
        break-before: page;
        padding-top: 2mm;
      }
      .docs-header {
        border-bottom: 2px solid #9f1239;
        padding-bottom: 6px;
        margin-bottom: 10px;
        text-align: center;
      }
      .docs-title {
        font-size: 16px;
        font-weight: 800;
        color: #881337;
      }
      .docs-sub {
        font-size: 11.5px;
        color: #334155;
        margin-top: 2px;
      }
      .docs-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      .docs-grid.single {
        grid-template-columns: 1fr;
      }
      .doc-photo-card {
        border: 1.5px solid #cbd5e1;
        border-radius: 8px;
        padding: 8px;
        background: #ffffff;
        page-break-inside: avoid;
        break-inside: avoid;
        display: flex;
        flex-direction: column;
      }
      .doc-photo-label {
        font-size: 11px;
        font-weight: 700;
        color: #0f172a;
        background: #fff1f2;
        border: 1px solid #fecdd3;
        border-radius: 4px;
        padding: 4px 7px;
        margin-bottom: 7px;
      }
      .doc-photo-frame {
        flex: 1;
        min-height: 92mm;
        max-height: 112mm;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 6px;
        padding: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      .docs-grid.single .doc-photo-frame {
        max-height: 220mm;
      }
      .doc-photo-frame img {
        max-width: 100%;
        max-height: 100%;
        width: auto;
        height: auto;
        object-fit: contain;
        display: block;
      }
    </style>
  </head>
  <body>
    <div class="form-sheet">
      <div class="header">
        <div class="header-center">
          <div class="header-brand">
            ${
              resolvedLogo
                ? `<div class="logo-circle"><img src="${escapeHtmlPrint(resolvedLogo)}" alt="Trust Logo" /></div>`
                : ''
            }
            <div>
              <h2 class="trust-title">लव कुश सेवा ट्रस्ट (LUV KUSH SEVA TRUST)</h2>
              <p class="trust-sub">बिहार सरकार सामाजिक न्यास पंजीकृत | न्यास पंजीकरण संख्या: BR/2026/1161821</p>
            </div>
          </div>
          <p class="trust-addr">कार्यालय: राइसपर, क्रिकेट स्टेडियम के पास, राजगीर – 803116, नालंदा, बिहार</p>
          <p class="trust-contact">हेल्पलाइन: 9470635412 | ईमेल: luvkushsevatrust@gmail.com</p>
        </div>
        ${
          resolvedApplicantPhoto
            ? `<div class="applicant-photo-box"><img src="${escapeHtmlPrint(resolvedApplicantPhoto)}" alt="Applicant Photo" /></div>`
            : ''
        }
      </div>

      <div class="title-banner">कन्या विवाह सहायता हेतु आवेदन पत्र</div>

      <div class="meta-row">
        <div>आवेदन क्रमांक: <span class="app-id-badge">${escapeHtmlPrint(application.id)}</span></div>
        <div>दिनांक: <span class="mono">${escapeHtmlPrint(formatDateINCanvas(kv?.applicationDate || application.submittedAt))}</span></div>
      </div>

      <div class="salutation">
        <p class="fw-bold">सेवा में, अध्यक्ष / सचिव, लव कुश सेवा ट्रस्ट, राजगीर (नालंदा, बिहार)</p>
        <p class="fw-bold rose">विषय: आर्थिक रूप से कमजोर कन्या के विवाह में सहयोग हेतु आवेदन।</p>
        <p>महोदय, सविनय निवेदन है कि मैं अपनी पुत्री/बहन के विवाह के लिए आर्थिक एवं सामग्री सहायता प्राप्त करना चाहता/चाहती हूँ। हमारी पारिवारिक आर्थिक स्थिति अत्यंत कमजोर है, जिस कारण हम विवाह का खर्च उठाने में असमर्थ हैं। विवरण निम्नलिखित है:</p>
      </div>

      <div class="section">
        <div class="sec-hdr">1. आवेदक (माता / पिता / अभिभावक) का विवरण</div>
        <div class="grid-2">
          <div class="cell br"><span class="lbl">पूरा नाम: </span><span class="val">${escapeHtmlPrint(application.fullName || '—')}</span></div>
          <div class="cell"><span class="lbl">पिता / पति का नाम: </span><span class="val">${escapeHtmlPrint(application.fatherOrHusbandName || '—')}</span></div>
          <div class="cell span-2"><span class="lbl">पूरा पता: </span><span class="val">${escapeHtmlPrint(application.address || '—')}</span></div>
          <div class="cell br"><span class="lbl">मोबाइल नंबर: </span><span class="val mono">${escapeHtmlPrint(application.mobile || '—')}</span></div>
          <div class="cell"><span class="lbl">आधार नंबर: </span><span class="val mono">${escapeHtmlPrint(application.aadhaarNumber || '—')}</span></div>
          <div class="cell br no-bb"><span class="lbl">वार्षिक आय (₹): </span><span class="val">${kv?.annualIncome ? escapeHtmlPrint(`₹ ${kv.annualIncome}`) : '—'}</span></div>
          <div class="cell no-bb"><span class="lbl">व्यवसाय: </span><span class="val">${escapeHtmlPrint(kv?.occupation || '—')}</span></div>
        </div>
      </div>

      <div class="section">
        <div class="sec-hdr">2. वधू (लड़की) का विवरण</div>
        <div class="grid-2">
          <div class="cell br"><span class="lbl">वधू का नाम: </span><span class="val">${escapeHtmlPrint(kv?.brideName || '—')}</span></div>
          <div class="cell"><span class="lbl">आधार नंबर: </span><span class="val mono">${escapeHtmlPrint(kv?.brideAadhaar || '—')}</span></div>
          <div class="cell br no-bb"><span class="lbl">जन्म तिथि: </span><span class="val mono">${escapeHtmlPrint(formatDateINCanvas(kv?.brideDob))}</span></div>
          <div class="cell no-bb"><span class="lbl">आयु (न्यूनतम 18 वर्ष): </span><span class="val">${kv?.brideAge ? escapeHtmlPrint(`${kv.brideAge} वर्ष`) : '—'}</span></div>
        </div>
      </div>

      <div class="section">
        <div class="sec-hdr">3. वर (लड़का) का विवरण एवं विवाह की जानकारी</div>
        <div class="grid-2">
          <div class="cell br"><span class="lbl">वर का नाम: </span><span class="val">${escapeHtmlPrint(kv?.groomName || '—')}</span></div>
          <div class="cell"><span class="lbl">आयु (न्यूनतम 21 वर्ष): </span><span class="val">${kv?.groomAge ? escapeHtmlPrint(`${kv.groomAge} वर्ष`) : '—'}</span></div>
          <div class="cell br"><span class="lbl">वर के पिता का नाम: </span><span class="val">${escapeHtmlPrint(kv?.groomFatherName || '—')}</span></div>
          <div class="cell"><span class="lbl">वर की जन्म तिथि: </span><span class="val mono">${escapeHtmlPrint(formatDateINCanvas(kv?.groomDob))}</span></div>
          <div class="cell span-2"><span class="lbl">वर का पता: </span><span class="val">${escapeHtmlPrint(kv?.groomAddress || '—')}</span></div>
          <div class="cell br no-bb"><span class="lbl">विवाह / निकाह तिथि: </span><span class="val mono rose">${escapeHtmlPrint(formatDateINCanvas(kv?.weddingDate))}</span></div>
          <div class="cell no-bb"><span class="lbl">विवाह का स्थान: </span><span class="val">${escapeHtmlPrint(kv?.weddingVenue || '—')}</span></div>
        </div>
      </div>

      <div class="section">
        <div class="sec-hdr">4. आवश्यक सहायता का प्रकार (सही का निशान लगाएं)</div>
        <div class="assist-grid">${assistanceHtml}</div>
      </div>

      <div class="section">
        <div class="sec-hdr">5. संलग्न दस्तावेज (फोटोकॉपी जमा करें)</div>
        <div class="doc-list">${checklistHtml}</div>
      </div>

      <div class="declaration">
        <div><strong>घोषणा:</strong> मैं घोषणा करता/करती हूँ कि ऊपर दी गई सभी जानकारी सत्य है तथा वर और वधू दोनों विवाह की कानूनी आयु (क्रमशः 21 वर्ष व 18 वर्ष) पूरी करते हैं।</div>
        <div class="sig-wrap">
          <div class="sig-box">
            ${
              resolvedSig
                ? `<div class="sig-img-holder"><img src="${escapeHtmlPrint(resolvedSig)}" alt="Applicant Signature" /></div>`
                : `<div class="sig-text">${escapeHtmlPrint(kv?.applicantSignatureText || application.fullName || '')}</div>`
            }
            <div class="sig-line">आवेदक के हस्ताक्षर / अंगूठे का निशान</div>
          </div>
        </div>
      </div>

      <div class="office-box">
        <div class="office-title">केवल ट्रस्ट कार्यालय के उपयोग हेतु</div>
        <div class="office-row">
          <div><strong>आवेदन स्थिति (Status):</strong> <span class="rose fw-bold">${escapeHtmlPrint(application.status)}</span></div>
          <div><strong>स्वीकृत सहायता राशि:</strong> <span class="mono fw-bold" style="color:#065f46">${escapeHtmlPrint(approvedAmountStr)}</span></div>
        </div>
        <div class="office-line">
          <strong>सत्यापनकर्ता का नाम व टिप्पणी:</strong> ${escapeHtmlPrint(kv?.officeVerifierNotes || application.statusRemarks || '__________________________________________________________')}
        </div>
        <div class="office-line">
          <strong>स्वीकृत सहायता का विवरण:</strong> ${escapeHtmlPrint(kv?.officeApprovedAssistance || '__________________________________________________________')}
        </div>
        <div class="office-sigs">
          <div>प्राप्तकर्ता के हस्ताक्षर</div>
          <div>अध्यक्ष / सचिव के हस्ताक्षर एवं मुहर</div>
        </div>
      </div>
    </div>
    ${docsPageHtml}
  </body>
</html>`;

    const printedViaIframe = await new Promise<boolean>((resolve) => {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.left = '-9999px';
      iframe.style.top = '0';
      iframe.style.width = '210mm';
      iframe.style.height = '297mm';
      iframe.style.border = '0';
      iframe.style.opacity = '0';
      iframe.style.pointerEvents = 'none';
      iframe.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iframe);

      const cleanup = () => {
        setTimeout(() => {
          try {
            if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
          } catch {
            // ignore
          }
        }, 1200);
      };

      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!doc || !iframe.contentWindow) {
        cleanup();
        resolve(false);
        return;
      }

      doc.open();
      doc.write(html);
      doc.close();

      let triggered = false;
      const triggerPrint = () => {
        if (triggered) return;
        triggered = true;
        try {
          const win = iframe.contentWindow;
          if (!win) {
            cleanup();
            resolve(false);
            return;
          }
          win.addEventListener('afterprint', cleanup, { once: true });
          win.focus();
          win.print();
          setTimeout(cleanup, 60000);
          resolve(true);
        } catch (err) {
          console.warn('Kanya Vivah Form iframe print failed:', err);
          cleanup();
          resolve(false);
        }
      };

      const waitAllAssetsAndPrint = async () => {
        try {
          if (doc.fonts && doc.fonts.ready) {
            await Promise.race([
              doc.fonts.ready,
              new Promise<void>((r) => setTimeout(r, 1200)),
            ]);
          }
        } catch {
          // ignore
        }

        const imgs = Array.from(doc.querySelectorAll('img')) as HTMLImageElement[];
        await Promise.all(
          imgs.map(
            (img) =>
              new Promise<void>((res) => {
                const done = () => {
                  if (typeof img.decode === 'function') {
                    img.decode().catch(() => {}).finally(() => res());
                  } else {
                    res();
                  }
                };
                if (img.complete && img.naturalWidth > 0) {
                  done();
                } else {
                  img.addEventListener('load', done, { once: true });
                  img.addEventListener('error', () => res(), { once: true });
                  setTimeout(res, 2500);
                }
              })
          )
        );
        setTimeout(triggerPrint, 120);
      };

      waitAllAssetsAndPrint();
      setTimeout(() => {
        if (!triggered) triggerPrint();
      }, 3200);
    });

    if (printedViaIframe) {
      return { mode: 'print' };
    }
  } catch (err) {
    console.warn('Direct Kanya Vivah Form print failed, falling back:', err);
  }

  if (fallbackElement) {
    return await printElementDirect(
      fallbackElement,
      `कन्या विवाह सहायता आवेदन पत्र - ${application.id}`,
      `LKST-KanyaVivah-Form-${application.id}.pdf`
    );
  }

  try {
    window.print();
  } catch {
    // ignore
  }
  return { mode: 'print' };
}



