import React, { useEffect, useState } from 'react';
import { Download, FileText, Printer, Loader2, ShieldCheck } from 'lucide-react';
import { TrustSettings } from '../types';
import { TRUST_EMBLEM_LOGO } from '../assets';
import { getCardPhotoUrl } from '../utils/idCardHelper';
import {
  buildSeniorRespectQrUrl,
  downloadSeniorRespectCardPdf,
  downloadSeniorRespectCardPng,
  generateScannableQrDataUrl,
  printSeniorRespectCardDirect,
  SENIOR_RESPECT_SLOGAN_HI,
  SeniorRespectCardFaceData,
} from '../utils/seniorRespectCardHelper';

interface SeniorRespectDigitalCardProps {
  card: SeniorRespectCardFaceData;
  settings?: TrustSettings;
  language: 'hi' | 'en';
  showActions?: boolean;
}

function formatDateDisplay(iso?: string): string {
  if (!iso) return '—';
  const parts = iso.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : iso;
}

export const SeniorRespectDigitalCard: React.FC<SeniorRespectDigitalCardProps> = ({
  card,
  settings,
  language,
  showActions = true,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [busyAction, setBusyAction] = useState<'png' | 'pdf' | 'print' | null>(null);
  const [viewSide, setViewSide] = useState<'front' | 'back' | 'both'>('both');

  const cardDisplayNo = card.cardNumber || card.applicationNumber;
  const regNo = settings?.registrationNumber || 'BR/2026/1161821';
  const helpline = settings?.phone || '9470635412';
  const photoSrc = getCardPhotoUrl({
    photoUrl: card.photoUrl,
    fullName: card.fullName,
    gender: card.gender,
  });

  useEffect(() => {
    let active = true;
    const url = buildSeniorRespectQrUrl(card);
    generateScannableQrDataUrl(url, 220)
      .then((data) => {
        if (active) setQrDataUrl(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [card.cardNumber, card.applicationNumber]);

  const handleAction = async (kind: 'png' | 'pdf' | 'print') => {
    if (busyAction) return;
    setBusyAction(kind);
    try {
      if (kind === 'png') {
        await downloadSeniorRespectCardPng(card, settings);
      } else if (kind === 'pdf') {
        await downloadSeniorRespectCardPdf(card, settings);
      } else {
        await printSeniorRespectCardDirect(card, settings);
      }
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Side Toggle + Export Action Bar */}
      {showActions && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-amber-50/70 border border-amber-200 rounded-xl p-3">
          <div className="inline-flex items-center gap-1 p-1 bg-white border border-amber-200 rounded-lg">
            {(['both', 'front', 'back'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewSide(mode)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  viewSide === mode
                    ? 'bg-orange-700 text-white'
                    : 'text-stone-700 hover:bg-amber-50'
                }`}
              >
                {mode === 'both'
                  ? language === 'en'
                    ? 'Front & Back'
                    : 'आगे व पीछे'
                  : mode === 'front'
                  ? language === 'en'
                    ? 'Front Side'
                    : 'सामने का भाग'
                  : language === 'en'
                  ? 'Back Side'
                  : 'पीछे का भाग'}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => handleAction('pdf')}
              className="px-4 py-2 bg-orange-700 hover:bg-orange-800 disabled:opacity-60 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {busyAction === 'pdf' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileText className="w-3.5 h-3.5" />
              )}
              <span>{language === 'en' ? 'Download PDF' : 'PDF डाउनलोड करें'}</span>
            </button>

            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => handleAction('png')}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {busyAction === 'png' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{language === 'en' ? 'Download PNG' : 'PNG डाउनलोड करें'}</span>
            </button>

            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => handleAction('print')}
              className="px-4 py-2 bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {busyAction === 'print' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Printer className="w-3.5 h-3.5" />
              )}
              <span>{language === 'en' ? 'Print Card' : 'प्रिंट करें'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Cards Preview Stack */}
      <div className="space-y-5">
        {/* FRONT CARD */}
        {(viewSide === 'both' || viewSide === 'front') && (
          <div className="w-full max-w-[740px] mx-auto rounded-2xl overflow-hidden border-2 border-amber-400/90 bg-gradient-to-br from-white via-[#fffdf7] to-[#fef7e6] shadow-md">
            {/* Saffron Header */}
            <div className="bg-gradient-to-r from-[#9a3412] via-[#c2410c] to-[#b45309] text-white px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white p-1 border-2 border-amber-200 shrink-0 overflow-hidden">
                  <img
                    src={settings?.logoUrl || TRUST_EMBLEM_LOGO}
                    alt="Luv Kush Seva Trust Logo"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain rounded-full"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-base sm:text-xl font-black tracking-tight leading-tight">
                    LUV KUSH SEVA TRUST
                  </div>
                  <div className="text-[11px] sm:text-xs text-amber-100 font-semibold">
                    लव कुश सेवा ट्रस्ट, राजगीर (नालंदा), बिहार
                  </div>
                  <div className="text-[10px] sm:text-[11px] text-amber-200 mt-0.5 truncate">
                    “{SENIOR_RESPECT_SLOGAN_HI}”
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0 hidden sm:block">
                <div className="text-[11px] font-mono font-bold text-amber-100">Reg. {regNo}</div>
                <div className="text-[10px] font-semibold text-white/90">RAJGIR, BIHAR</div>
              </div>
            </div>

            {/* Gold Stripe + Card Title Ribbon */}
            <div className="h-1.5 bg-gradient-to-r from-amber-500 via-amber-200 to-amber-600" />
            <div className="bg-amber-50/90 border-b border-amber-300/80 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs sm:text-sm font-extrabold text-orange-900">
                बुजुर्ग सम्मान कार्ड <span className="text-amber-500 mx-1">|</span> SENIOR CITIZEN RESPECT CARD
              </div>
              <div className="text-xs sm:text-sm font-mono font-extrabold text-amber-900 tabular-nums">
                {cardDisplayNo}
              </div>
            </div>

            {/* Body Grid */}
            <div className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              {/* Photo */}
              <div className="sm:col-span-3 flex flex-col items-center">
                <div className="w-28 h-34 sm:w-32 sm:h-38 rounded-xl border-2 border-amber-500 bg-amber-50 overflow-hidden shadow-xs">
                  <img
                    src={photoSrc}
                    alt={card.fullName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="mt-2 w-28 sm:w-32 text-center bg-orange-900 text-amber-100 text-[10px] font-bold py-1 px-1.5 rounded-md">
                  सम्मानित वरिष्ठ नागरिक
                </div>
              </div>

              {/* Cardholder Core Details */}
              <div className="sm:col-span-6 space-y-3 text-left">
                <div>
                  <div className="text-[10px] font-bold text-orange-900/80">
                    कार्डधारक का पूरा नाम / Full Name
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-stone-900 leading-snug break-words">
                    {card.fullName}
                  </div>
                </div>

                <div className="border-t border-amber-200/80 pt-2.5 grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-[10px] font-semibold text-stone-500">
                      कार्ड नंबर / Card Number
                    </div>
                    <div className="text-sm font-mono font-extrabold text-orange-900 tabular-nums">
                      {cardDisplayNo}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-stone-500">
                      जारी तिथि / Issue Date
                    </div>
                    <div className="text-sm font-mono font-bold text-stone-900 tabular-nums">
                      {formatDateDisplay(card.issueDate)}
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-amber-900 bg-amber-100/70 border border-amber-300/70 rounded-lg px-3 py-1.5 font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-orange-800 shrink-0" />
                  <span>आवेदन संख्या: <span className="font-mono">{card.applicationNumber}</span></span>
                </div>
              </div>

              {/* Real Scannable QR Code */}
              <div className="sm:col-span-3 flex flex-col items-center">
                <div className="bg-white border border-amber-300 rounded-xl p-2 flex flex-col items-center">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`Verify ${cardDisplayNo}`}
                      className="w-24 h-24 sm:w-28 sm:h-28 object-contain"
                    />
                  ) : (
                    <div className="w-24 h-24 sm:w-28 sm:h-28 bg-amber-50 flex items-center justify-center text-[10px] text-amber-800">
                      QR
                    </div>
                  )}
                  <span className="text-[9px] font-bold text-orange-900 mt-1">SCAN TO VERIFY</span>
                  <span className="text-[9px] text-stone-500">वैधता जांचें</span>
                </div>
              </div>
            </div>

            {/* Footer: Founder, Official Seal & Signature */}
            <div className="bg-amber-50/90 border-t border-amber-300/80 px-4 sm:px-6 py-3 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-5">
                <div className="text-[10px] font-semibold text-stone-500">
                  संस्थापक एवं अध्यक्ष / Founder & Chairperson
                </div>
                <div className="text-sm sm:text-base font-black text-orange-900">
                  Satyendra Kumar (सत्येन्द्र कुमार)
                </div>
                <div className="text-[10px] text-stone-600">Luv Kush Seva Trust, Rajgir, Bihar</div>
              </div>

              <div className="sm:col-span-3">
                <div className="h-14 rounded-lg bg-white border border-dashed border-amber-500 flex flex-col items-center justify-end pb-1.5 px-2">
                  <span className="text-[9px] font-bold text-amber-800 text-center">
                    आधिकारिक मुहर / Official Seal
                  </span>
                </div>
              </div>

              <div className="sm:col-span-4">
                <div className="h-14 rounded-lg bg-white border border-amber-200 flex flex-col items-center justify-end pb-1.5 px-3">
                  <div className="w-full border-b border-stone-300 mb-1" />
                  <span className="text-[9px] font-bold text-stone-600 text-center">
                    हस्ताक्षर / Authorized Signature
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* BACK CARD */}
        {(viewSide === 'both' || viewSide === 'back') && (
          <div className="w-full max-w-[740px] mx-auto rounded-2xl overflow-hidden border-2 border-amber-400/90 bg-gradient-to-br from-white via-[#fffdf7] to-[#fef7e6] shadow-md">
            <div className="bg-gradient-to-r from-[#9a3412] to-[#b45309] text-white px-4 sm:px-6 py-3 flex items-center justify-between gap-2">
              <div className="text-xs sm:text-sm font-extrabold">
                बुजुर्ग सम्मान कार्ड — सेवाएं एवं महत्वपूर्ण निर्देश
              </div>
              <div className="text-xs font-mono font-bold text-amber-200 tabular-nums">
                {cardDisplayNo}
              </div>
            </div>
            <div className="h-1 bg-amber-400" />

            <div className="p-4 sm:p-6 space-y-4">
              <div className="text-center py-2 px-3 bg-amber-50 border border-amber-300 rounded-lg text-xs sm:text-sm font-extrabold text-orange-900">
                “{SENIOR_RESPECT_SLOGAN_HI}”
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-8 space-y-2.5 text-xs text-stone-700">
                  <div className="font-bold text-orange-900">
                    संस्था द्वारा संचालित वरिष्ठ नागरिक कल्याण सेवाएं:
                  </div>
                  <ul className="space-y-1 text-[11px] sm:text-xs text-stone-700">
                    <li>• भोजन एवं अन्नदान सेवा (Food & Annadaan Service)</li>
                    <li>• वस्त्र वितरण (Clothing & Blanket Distribution)</li>
                    <li>• स्वास्थ्य सहायता (Health Checkup & Medical Support)</li>
                    <li>• जरूरतमंद बुजुर्गों की सहायता (Priority Aid for Needy Elders)</li>
                    <li>• सम्मान एवं सामाजिक सहयोग (Respect & Social Care)</li>
                  </ul>

                  <div className="p-3 rounded-lg bg-orange-50/80 border border-orange-200 text-[11px] text-stone-700 leading-relaxed">
                    <strong className="text-orange-900 block mb-0.5">
                      आवश्यक सूचना (Policy Notice):
                    </strong>
                    विवाहित, अविवाहित या निःसंतान सभी पात्र वरिष्ठ नागरिकों का समान सम्मान है। इस कार्ड के होने मात्र से सेवाओं का लाभ स्वतः सुनिश्चित नहीं होता; सहायता संस्था की पात्रता एवं उपलब्ध संसाधनों के अनुसार दी जाएगी।
                  </div>
                </div>

                <div className="sm:col-span-4 flex flex-col items-center">
                  <div className="bg-white border border-amber-300 rounded-xl p-3 flex flex-col items-center w-full max-w-[170px]">
                    {qrDataUrl && (
                      <img
                        src={qrDataUrl}
                        alt={`QR Verify ${cardDisplayNo}`}
                        className="w-28 h-28 object-contain"
                      />
                    )}
                    <div className="text-[10px] font-bold text-orange-900 mt-1.5">ONLINE VERIFICATION</div>
                    <div className="text-[10px] font-mono text-stone-600 tabular-nums">{cardDisplayNo}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#9a3412] text-amber-100 px-4 sm:px-6 py-3 text-[11px] space-y-0.5">
              <div className="font-semibold">
                कार्यालय: राइसपर, क्रिकेट स्टेडियम के पास, राजगीर – 803116, नालंदा, बिहार
              </div>
              <div className="font-mono text-white/95">
                Helpline: +91 {helpline} · Email: luvkushsevatrust@gmail.com · Reg: {regNo}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
