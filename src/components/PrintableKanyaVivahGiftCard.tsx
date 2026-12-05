import React from 'react';
import { ServiceApplication } from '../types';
import { SafeImage } from './SafeImage';
import { TRUST_EMBLEM_LOGO } from '../assets';
import { Gift, Heart, Sparkles, CheckCircle, Calendar, MapPin, Phone } from 'lucide-react';

interface PrintableKanyaVivahGiftCardProps {
  application: ServiceApplication;
  approvedAmount: number;
  logoUrl?: string;
  chairpersonName?: string;
}

function formatDateIN(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function amountToIndianWords(num: number): string {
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

export const PrintableKanyaVivahGiftCard: React.FC<PrintableKanyaVivahGiftCardProps> = ({
  application,
  approvedAmount,
  logoUrl,
  chairpersonName = 'सत्येन्द्र कुमार',
}) => {
  const kv = application.kanyaVivah;
  const voucherNo = application.id.replace(/^LKST-/, 'LKST-GIFT-');
  const approvedDate = formatDateIN(kv?.officeVerifiedAt || application.reviewedAt || new Date().toISOString());

  return (
    <div className="max-w-3xl mx-auto print-page">
      {/* Outer Ceremonial Royal Maroon & Gold Frame */}
      <div className="bg-gradient-to-br from-[#7a161b] via-[#991b1b] to-[#6b1115] p-2.5 sm:p-3.5 rounded-2xl shadow-xl border-2 border-amber-400">
        {/* Inner Gold Ornamental Border */}
        <div className="bg-[#fffdf7] rounded-xl border-[3px] border-double border-amber-600 p-5 sm:p-7 relative overflow-hidden text-slate-900">
          {/* Corner Ornamental Accents */}
          <div className="absolute top-2 left-2 w-7 h-7 border-t-[3px] border-l-[3px] border-amber-600 rounded-tl-md pointer-events-none" />
          <div className="absolute top-2 right-2 w-7 h-7 border-t-[3px] border-r-[3px] border-amber-600 rounded-tr-md pointer-events-none" />
          <div className="absolute bottom-2 left-2 w-7 h-7 border-b-[3px] border-l-[3px] border-amber-600 rounded-bl-md pointer-events-none" />
          <div className="absolute bottom-2 right-2 w-7 h-7 border-b-[3px] border-r-[3px] border-amber-600 rounded-br-md pointer-events-none" />

          {/* Subtle Emblem Watermark */}
          <div className="absolute inset-0 flex items-center justify-center opacity-[0.04] pointer-events-none select-none">
            <SafeImage
              src={logoUrl || TRUST_EMBLEM_LOGO}
              alt="Trust Seal"
              className="w-72 h-72 object-contain"
            />
          </div>

          <div className="relative z-10 space-y-5">
            {/* Top Header */}
            <div className="text-center border-b-2 border-amber-300/90 pb-4">
              <p className="text-[11px] font-extrabold text-amber-800 tracking-widest mb-1.5">
                ॥ श्री गणेशाय नमः • सेवा ही संकल्प, मानवता ही हमारा धर्म ॥
              </p>

              <div className="flex items-center justify-center gap-3">
                <div className="w-14 h-14 rounded-full border-2 border-amber-500 bg-white p-0.5 shadow-sm overflow-hidden shrink-0">
                  <SafeImage
                    src={logoUrl || TRUST_EMBLEM_LOGO}
                    alt="Luv Kush Seva Trust Logo"
                    className="w-full h-full object-contain rounded-full"
                  />
                </div>
                <div className="text-left">
                  <h2 className="text-xl sm:text-2xl font-black text-[#8b1a1a] tracking-wide leading-tight">
                    लव कुश सेवा ट्रस्ट
                  </h2>
                  <p className="text-xs font-extrabold text-amber-800 tracking-wider uppercase">
                    LUV KUSH SEVA TRUST • REG. NO. BR/2026/1161821
                  </p>
                  <p className="text-[11px] text-slate-600 font-medium">
                    राइसपर, क्रिकेट स्टेडियम के पास, राजगीर – 803116, नालंदा (बिहार)
                  </p>
                </div>
              </div>
            </div>

            {/* Ceremonial Gift Card Ribbon */}
            <div className="bg-gradient-to-r from-[#8b1a1a] via-[#b42318] to-[#8b1a1a] text-white rounded-xl py-2.5 px-4 shadow-sm border border-amber-400/80 text-center">
              <div className="inline-flex items-center justify-center gap-2">
                <Gift className="w-5 h-5 text-amber-300 shrink-0" />
                <h3 className="text-base sm:text-lg font-black tracking-wide">
                  कन्या विवाह शुभ आशीर्वाद उपहार पत्र (Wedding Gift Card)
                </h3>
                <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
              </div>
            </div>

            {/* Voucher Meta Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-amber-50/90 border border-amber-200 rounded-lg px-3.5 py-2">
              <div className="font-bold text-slate-700">
                उपहार क्रमांक (Voucher No.):{' '}
                <span className="font-mono text-[#8b1a1a] font-black">{voucherNo}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full text-[11px]">
                  <CheckCircle className="w-3 h-3" />
                  स्वीकृत (Approved)
                </span>
                <span className="font-bold text-slate-700">
                  दिनांक: <span className="font-mono text-slate-900">{approvedDate}</span>
                </span>
              </div>
            </div>

            {/* Grand Approved Gift Amount Showcase */}
            <div className="bg-gradient-to-r from-amber-50 via-[#fff7db] to-amber-50 border-2 border-amber-500 rounded-2xl p-4 sm:p-5 text-center shadow-inner">
              <p className="text-xs font-extrabold text-amber-900 uppercase tracking-wider mb-1">
                स्वीकृत कन्या विवाह सहयोग / शुभ शगुन राशि (Approved Gift Amount)
              </p>
              <div className="text-3xl sm:text-4xl font-black text-[#8b1a1a] font-mono tracking-tight">
                ₹ {Number(approvedAmount || 0).toLocaleString('en-IN')} /-
              </div>
              <p className="text-xs font-bold text-slate-700 mt-1">
                ({amountToIndianWords(approvedAmount)})
              </p>
              {kv?.officeApprovedAssistance && (
                <div className="mt-2.5 pt-2 border-t border-amber-300/80 text-xs font-semibold text-amber-950">
                  <span className="font-extrabold">अतिरिक्त स्वीकृत सहायता विवरण: </span>
                  {kv.officeApprovedAssistance}
                </div>
              )}
            </div>

            {/* Bride & Groom Ceremonial Banner */}
            <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-4 text-center space-y-2">
              <p className="text-[11px] font-bold text-rose-800 uppercase tracking-wider">
                शुभ परिणय सूत्र (Wedding Blessing For)
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-lg sm:text-xl font-black text-slate-900">
                <span className="text-[#8b1a1a]">आयुष्मती {kv?.brideName || '—'}</span>
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-rose-100 border border-rose-300 text-rose-700">
                  <Heart className="w-4 h-4 fill-rose-600" />
                </span>
                <span className="text-[#8b1a1a]">आयुष्मान {kv?.groomName || '—'}</span>
              </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-white border border-amber-200/90 rounded-xl p-3 space-y-1.5">
                <div>
                  <span className="text-slate-500 font-semibold">आवेदक / अभिभावक: </span>
                  <strong className="text-slate-900">{application.fullName || '—'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold">पिता / पति: </span>
                  <strong className="text-slate-800">{application.fatherOrHusbandName || '—'}</strong>
                </div>
                <div className="flex items-center gap-1 text-slate-700">
                  <Phone className="w-3 h-3 text-amber-700 shrink-0" />
                  <span className="font-mono font-bold">{application.mobile || '—'}</span>
                </div>
              </div>

              <div className="bg-white border border-amber-200/90 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-rose-700 shrink-0" />
                  <span className="text-slate-500 font-semibold">शुभ विवाह तिथि: </span>
                  <strong className="font-mono text-rose-900">{formatDateIN(kv?.weddingDate)}</strong>
                </div>
                <div className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-rose-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 font-semibold">विवाह स्थान: </span>
                    <strong className="text-slate-900">{kv?.weddingVenue || application.address || '—'}</strong>
                  </div>
                </div>
                <div className="text-[11px] text-slate-600 truncate">
                  <span className="font-semibold">आवेदन क्र.: </span>
                  <span className="font-mono">{application.id}</span>
                </div>
              </div>
            </div>

            {/* Warm Blessing Note */}
            <div className="text-center bg-gradient-to-r from-rose-50 via-amber-50 to-rose-50 border border-amber-300/80 rounded-xl px-4 py-3">
              <p className="text-xs sm:text-sm font-bold text-[#7a161b] leading-relaxed">
                “लव कुश सेवा ट्रस्ट परिवार की ओर से नवदंपति को सुखद, समृद्ध एवं मंगलमय वैवाहिक जीवन की हार्दिक शुभकामनाएं एवं शुभ आशीर्वाद।”
              </p>
            </div>

            {/* Official Seal & Signatures */}
            <div className="pt-3 grid grid-cols-3 gap-4 items-end text-center text-xs">
              <div className="space-y-8">
                <div className="h-6" />
                <div className="border-t border-slate-500 pt-1 font-bold text-slate-700">
                  प्राप्तकर्ता / अभिभावक हस्ताक्षर
                </div>
              </div>

              <div className="flex flex-col items-center justify-center">
                <div className="w-20 h-20 rounded-full border-2 border-dashed border-[#8b1a1a] bg-amber-50/70 flex flex-col items-center justify-center p-1 text-center leading-tight">
                  <span className="text-[9px] font-black text-[#8b1a1a]">लव कुश सेवा ट्रस्ट</span>
                  <span className="text-[8px] font-bold text-amber-800 my-0.5">राजगीर (नालंदा)</span>
                  <span className="text-[8px] font-extrabold text-emerald-800 uppercase">OFFICIAL SEAL</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-sm font-black text-[#8b1a1a] italic pt-4">
                  {chairpersonName}
                </div>
                <div className="border-t border-slate-500 pt-1 font-bold text-slate-800">
                  संस्थापक एवं अध्यक्ष (मुहर)
                </div>
              </div>
            </div>

            {/* Footer Contact Strip */}
            <div className="pt-2 border-t border-amber-200/80 text-center text-[10px] font-semibold text-slate-600">
              हेल्पलाइन: 9470635412 | ईमेल: luvkushsevatrust@gmail.com | वेबसाइट: www.luvkushsevatrust.in
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
