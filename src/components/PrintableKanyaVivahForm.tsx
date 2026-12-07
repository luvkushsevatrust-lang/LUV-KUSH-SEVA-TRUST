import React from 'react';
import { ServiceApplication } from '../types';
import { SafeImage } from './SafeImage';
import { TRUST_EMBLEM_LOGO } from '../assets';

export const KANYA_VIVAH_ASSISTANCE_OPTIONS = [
  'राशन सामग्री',
  'घरेलू उपहार / बर्तन',
  'वस्त्र एवं श्रृंगार',
  'आर्थिक सहयोग (चेक / बैंक द्वारा)',
] as const;

export const KANYA_VIVAH_DOCUMENT_ITEMS = [
  {
    key: 'brideGroomId' as const,
    docKey: 'brideGroomIdUrl' as const,
    label: 'वर एवं वधू का आधार कार्ड / जन्म प्रमाण पत्र (कानूनी उम्र सत्यापन हेतु अनिवार्य)',
  },
  {
    key: 'applicantIncomeRation' as const,
    docKey: 'applicantIncomeRationUrl' as const,
    label: 'आवेदक का आधार कार्ड एवं आय प्रमाण पत्र / राशन कार्ड',
  },
  {
    key: 'weddingCardOrCertificate' as const,
    docKey: 'weddingCardUrl' as const,
    label: 'शादी / निकाह का कार्ड (यदि छपा हो) या मुखिया / वार्ड पार्षद द्वारा प्रमाणित पत्र',
  },
  {
    key: 'bankPassbook' as const,
    docKey: 'bankPassbookUrl' as const,
    label: 'बैंक पासबुक की फोटोकॉपी (यदि आर्थिक सहायता चेक/ट्रांसफर द्वारा दी जा रही हो)',
  },
];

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

interface PrintableKanyaVivahFormProps {
  application: ServiceApplication;
  logoUrl?: string;
  includeAttachedDocs?: boolean;
}

export const PrintableKanyaVivahForm: React.FC<PrintableKanyaVivahFormProps> = ({
  application,
  logoUrl,
  includeAttachedDocs = false,
}) => {
  const kv = application.kanyaVivah;
  const docs = application.kanyaVivahDocs;
  const selectedAssistance = kv?.assistanceTypes || [];
  const checklist = kv?.documentChecklist || {
    brideGroomId: false,
    applicantIncomeRation: false,
    weddingCardOrCertificate: false,
    bankPassbook: false,
  };

  return (
    <div className="bg-white text-slate-900 border-2 border-rose-900/80 rounded-xl p-5 sm:p-7 max-w-4xl mx-auto shadow-sm print-page text-[13px] leading-snug">
      {/* Official Trust Header (exact match with PDF) */}
      <div className="border-b-2 border-rose-800 pb-3 mb-3 text-center relative">
        <div className="flex items-center justify-center gap-3 mb-1">
          <div className="w-12 h-12 rounded-full border-2 border-amber-500 bg-white p-0.5 flex items-center justify-center overflow-hidden shrink-0">
            <SafeImage
              src={logoUrl || TRUST_EMBLEM_LOGO}
              alt="Luv Kush Seva Trust Emblem"
              className="max-w-full max-h-full w-auto h-auto object-contain rounded-full"
            />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-rose-900 tracking-wide">
              लव कुश सेवा ट्रस्ट (LUV KUSH SEVA TRUST)
            </h2>
            <p className="text-[11px] font-bold text-slate-700">
              बिहार सरकार सामाजिक न्यास पंजीकृत | न्यास पंजीकरण संख्या: BR/2026/1161821
            </p>
          </div>
          {application.photoUrl && (
            <div className="w-16 h-20 rounded-lg border-2 border-rose-800/80 overflow-hidden bg-slate-50 shrink-0 hidden sm:block">
              <SafeImage
                src={application.photoUrl}
                alt={application.fullName}
                className="w-full h-full object-cover object-top"
              />
            </div>
          )}
        </div>
        <p className="text-[11px] text-slate-700">
          कार्यालय: राइसपर, क्रिकेट स्टेडियम के पास, राजगीर – 803116, नालंदा, बिहार
        </p>
        <p className="text-[11px] font-semibold text-slate-800">
          हेल्पलाइन: 9470635412 | ईमेल: luvkushsevatrust@gmail.com
        </p>
      </div>

      {/* Form Title Banner */}
      <div className="bg-rose-800 text-white text-center py-1.5 px-3 rounded-md mb-3">
        <h3 className="text-sm sm:text-base font-extrabold tracking-wide">
          कन्या विवाह सहायता हेतु आवेदन पत्र
        </h3>
      </div>

      {/* Top Row: Application Number & Date */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold mb-3 pb-2 border-b border-slate-300">
        <div>
          आवेदन क्रमांक:{' '}
          <span className="font-mono text-rose-900 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
            {application.id}
          </span>
        </div>
        <div>
          दिनांक:{' '}
          <span className="font-mono text-slate-900">
            {formatDateIN(kv?.applicationDate || application.submittedAt)}
          </span>
        </div>
      </div>

      {/* Salutation & Subject */}
      <div className="text-xs text-slate-800 space-y-1 mb-4">
        <p className="font-bold">सेवा में, अध्यक्ष / सचिव, लव कुश सेवा ट्रस्ट, राजगीर (नालंदा, बिहार)</p>
        <p className="font-bold text-rose-900">
          विषय: आर्थिक रूप से कमजोर कन्या के विवाह में सहयोग हेतु आवेदन।
        </p>
        <p className="text-slate-700 leading-relaxed">
          महोदय, सविनय निवेदन है कि मैं अपनी पुत्री/बहन के विवाह के लिए आर्थिक एवं सामग्री सहायता प्राप्त करना चाहता/चाहती हूँ। हमारी पारिवारिक आर्थिक स्थिति अत्यंत कमजोर है, जिस कारण हम विवाह का खर्च उठाने में असमर्थ हैं। विवरण निम्नलिखित है:
        </p>
      </div>

      {/* Section 1: Applicant Details */}
      <div className="mb-3.5">
        <div className="bg-rose-50 border border-rose-200 px-3 py-1 font-extrabold text-rose-950 text-xs rounded-t">
          1. आवेदक (माता / पिता / अभिभावक) का विवरण
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 border-x border-b border-slate-300 text-xs">
          <div className="p-2 border-b border-slate-200 sm:border-r">
            <span className="text-slate-500">पूरा नाम: </span>
            <strong className="text-slate-900">{application.fullName || '—'}</strong>
          </div>
          <div className="p-2 border-b border-slate-200">
            <span className="text-slate-500">पिता / पति का नाम: </span>
            <strong className="text-slate-900">{application.fatherOrHusbandName || '—'}</strong>
          </div>
          <div className="p-2 border-b border-slate-200 sm:col-span-2">
            <span className="text-slate-500">पूरा पता: </span>
            <strong className="text-slate-900">{application.address || '—'}</strong>
          </div>
          <div className="p-2 border-b border-slate-200 sm:border-r">
            <span className="text-slate-500">मोबाइल नंबर: </span>
            <strong className="font-mono text-slate-900">{application.mobile || '—'}</strong>
          </div>
          <div className="p-2 border-b border-slate-200">
            <span className="text-slate-500">आधार नंबर: </span>
            <strong className="font-mono text-slate-900">{application.aadhaarNumber || '—'}</strong>
          </div>
          <div className="p-2 sm:border-r border-b sm:border-b-0 border-slate-200">
            <span className="text-slate-500">वार्षिक आय (₹): </span>
            <strong className="text-slate-900">{kv?.annualIncome ? `₹ ${kv.annualIncome}` : '—'}</strong>
          </div>
          <div className="p-2">
            <span className="text-slate-500">व्यवसाय: </span>
            <strong className="text-slate-900">{kv?.occupation || '—'}</strong>
          </div>
        </div>
      </div>

      {/* Section 2: Bride Details */}
      <div className="mb-3.5">
        <div className="bg-rose-50 border border-rose-200 px-3 py-1 font-extrabold text-rose-950 text-xs rounded-t">
          2. वधू (लड़की) का विवरण
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 border-x border-b border-slate-300 text-xs">
          <div className="p-2 border-b border-slate-200 sm:border-r">
            <span className="text-slate-500">वधू का नाम: </span>
            <strong className="text-slate-900">{kv?.brideName || '—'}</strong>
          </div>
          <div className="p-2 border-b border-slate-200">
            <span className="text-slate-500">आधार नंबर: </span>
            <strong className="font-mono text-slate-900">{kv?.brideAadhaar || '—'}</strong>
          </div>
          <div className="p-2 sm:border-r border-b sm:border-b-0 border-slate-200">
            <span className="text-slate-500">जन्म तिथि: </span>
            <strong className="font-mono text-slate-900">{formatDateIN(kv?.brideDob)}</strong>
          </div>
          <div className="p-2">
            <span className="text-slate-500">आयु (न्यूनतम 18 वर्ष): </span>
            <strong className="text-slate-900">{kv?.brideAge ? `${kv.brideAge} वर्ष` : '—'}</strong>
          </div>
        </div>
      </div>

      {/* Section 3: Groom & Wedding Details */}
      <div className="mb-3.5">
        <div className="bg-rose-50 border border-rose-200 px-3 py-1 font-extrabold text-rose-950 text-xs rounded-t">
          3. वर (लड़का) का विवरण एवं विवाह की जानकारी
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 border-x border-b border-slate-300 text-xs">
          <div className="p-2 border-b border-slate-200 sm:border-r">
            <span className="text-slate-500">वर का नाम: </span>
            <strong className="text-slate-900">{kv?.groomName || '—'}</strong>
          </div>
          <div className="p-2 border-b border-slate-200">
            <span className="text-slate-500">आयु (न्यूनतम 21 वर्ष): </span>
            <strong className="text-slate-900">{kv?.groomAge ? `${kv.groomAge} वर्ष` : '—'}</strong>
          </div>
          <div className="p-2 border-b border-slate-200 sm:border-r">
            <span className="text-slate-500">वर के पिता का नाम: </span>
            <strong className="text-slate-900">{kv?.groomFatherName || '—'}</strong>
          </div>
          <div className="p-2 border-b border-slate-200">
            <span className="text-slate-500">वर की जन्म तिथि: </span>
            <strong className="font-mono text-slate-900">{formatDateIN(kv?.groomDob)}</strong>
          </div>
          <div className="p-2 sm:col-span-2 border-b border-slate-200">
            <span className="text-slate-500">वर का पता: </span>
            <strong className="text-slate-900">{kv?.groomAddress || '—'}</strong>
          </div>
          <div className="p-2 sm:border-r border-b sm:border-b-0 border-slate-200">
            <span className="text-slate-500">विवाह / निकाह तिथि: </span>
            <strong className="font-mono text-rose-900">{formatDateIN(kv?.weddingDate)}</strong>
          </div>
          <div className="p-2">
            <span className="text-slate-500">विवाह का स्थान: </span>
            <strong className="text-slate-900">{kv?.weddingVenue || '—'}</strong>
          </div>
        </div>
      </div>

      {/* Section 4: Assistance Type */}
      <div className="mb-3.5">
        <div className="bg-rose-50 border border-rose-200 px-3 py-1 font-extrabold text-rose-950 text-xs rounded-t">
          4. आवश्यक सहायता का प्रकार (सही का निशान लगाएं)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 border-x border-b border-slate-300 text-xs">
          {KANYA_VIVAH_ASSISTANCE_OPTIONS.map((opt) => {
            const checked = selectedAssistance.includes(opt);
            return (
              <div key={opt} className="flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center justify-center w-4 h-4 rounded-xs border text-[11px] font-black shrink-0 ${
                    checked
                      ? 'bg-rose-800 border-rose-800 text-white'
                      : 'border-slate-400 text-transparent'
                  }`}
                >
                  ✓
                </span>
                <span className={checked ? 'font-bold text-slate-900' : 'text-slate-600'}>
                  {opt}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 5: Attached Documents */}
      <div className="mb-4">
        <div className="bg-rose-50 border border-rose-200 px-3 py-1 font-extrabold text-rose-950 text-xs rounded-t">
          5. संलग्न दस्तावेज (फोटोकॉपी जमा करें)
        </div>
        <div className="p-2.5 border-x border-b border-slate-300 space-y-1.5 text-xs">
          {KANYA_VIVAH_DOCUMENT_ITEMS.map((item, index) => {
            const checked = Boolean(checklist[item.key]);
            return (
              <div key={item.key} className="flex items-start gap-2">
                <span
                  className={`inline-flex items-center justify-center w-4 h-4 mt-0.5 rounded-xs border text-[11px] font-black shrink-0 ${
                    checked
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'border-slate-400 text-transparent'
                  }`}
                >
                  ✓
                </span>
                <span className={checked ? 'font-semibold text-slate-900' : 'text-slate-600'}>
                  {index + 1}. {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Declaration & Applicant Signature */}
      <div className="border-t border-slate-300 pt-3 mb-4 text-xs">
        <p className="text-slate-800 leading-relaxed mb-4">
          <strong>घोषणा:</strong> मैं घोषणा करता/करती हूँ कि ऊपर दी गई सभी जानकारी सत्य है तथा वर और वधू दोनों विवाह की कानूनी आयु (क्रमशः 21 वर्ष व 18 वर्ष) पूरी करते हैं।
        </p>
        <div className="flex justify-end">
          <div className="text-center min-w-[200px]">
            {docs?.signatureUrl ? (
              <div className="h-12 flex items-center justify-center mb-1">
                <img
                  src={docs.signatureUrl}
                  alt="Applicant Signature"
                  crossOrigin={docs.signatureUrl.startsWith('http') ? 'anonymous' : undefined}
                  className="max-h-11 max-w-[180px] w-auto h-auto object-contain mx-auto"
                />
              </div>
            ) : (
              <div className="h-7 flex items-end justify-center font-semibold text-slate-900 italic">
                {kv?.applicantSignatureText || application.fullName}
              </div>
            )}
            <div className="border-t border-slate-500 pt-1 font-bold text-slate-700">
              आवेदक के हस्ताक्षर / अंगूठे का निशान
            </div>
          </div>
        </div>
      </div>

      {/* Office Use Only Box (Exact Match with PDF) */}
      <div className="border-2 border-dashed border-slate-500 rounded-lg p-3.5 bg-slate-50/70 text-xs space-y-2.5">
        <div className="text-center font-extrabold text-slate-900 uppercase tracking-wide border-b border-slate-300 pb-1">
          केवल ट्रस्ट कार्यालय के उपयोग हेतु
        </div>

        <div className="grid grid-cols-1 gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-bold text-slate-700">आवेदन स्थिति (Status): </span>
              <span className="font-bold text-rose-900">{application.status}</span>
            </div>
            <div>
              <span className="font-bold text-slate-700">स्वीकृत सहायता राशि: </span>
              <span className="font-mono font-extrabold text-emerald-800">
                {typeof kv?.officeApprovedAmount === 'number' && kv.officeApprovedAmount > 0
                  ? `₹ ${kv.officeApprovedAmount.toLocaleString('en-IN')} /-`
                  : '__________________'}
              </span>
            </div>
          </div>
          <div>
            <span className="font-bold text-slate-700">सत्यापनकर्ता का नाम व टिप्पणी: </span>
            <span className="text-slate-900">
              {kv?.officeVerifierNotes || application.statusRemarks || '__________________________________________________________'}
            </span>
          </div>
          <div>
            <span className="font-bold text-slate-700">स्वीकृत सहायता का विवरण: </span>
            <span className="text-slate-900">
              {kv?.officeApprovedAssistance || '__________________________________________________________'}
            </span>
          </div>
        </div>

        <div className="pt-7 grid grid-cols-2 gap-6 text-center font-bold text-slate-700">
          <div>
            <div className="border-t border-slate-500 pt-1">प्राप्तकर्ता के हस्ताक्षर</div>
          </div>
          <div>
            <div className="border-t border-slate-500 pt-1">अध्यक्ष / सचिव के हस्ताक्षर एवं मुहर</div>
          </div>
        </div>
      </div>

      {/* Optional Page 2: Crisp Attached Document Photos (never stretched or cut) */}
      {includeAttachedDocs &&
        docs &&
        KANYA_VIVAH_DOCUMENT_ITEMS.some((item) => Boolean(docs[item.docKey])) && (
          <div className="mt-6 pt-5 border-t-2 border-rose-800 print:break-before-page">
            <div className="text-center mb-4">
              <h4 className="text-sm sm:text-base font-extrabold text-rose-900">
                संलग्न दस्तावेज़ फोटोकॉपी (Attached Documents)
              </h4>
              <p className="text-[11px] text-slate-600">
                आवेदन क्रमांक: <strong className="font-mono">{application.id}</strong> • आवेदक:{' '}
                <strong>{application.fullName || '—'}</strong>
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {KANYA_VIVAH_DOCUMENT_ITEMS.map((item, idx) => {
                const url = docs[item.docKey];
                if (!url) return null;
                return (
                  <div
                    key={item.docKey}
                    className="border border-slate-300 rounded-lg p-2.5 bg-white break-inside-avoid flex flex-col"
                  >
                    <div className="text-[11px] font-bold text-rose-950 bg-rose-50 border border-rose-200 rounded px-2 py-1 mb-2">
                      {idx + 1}. {item.label}
                    </div>
                    <div className="flex-1 min-h-[200px] max-h-[300px] bg-slate-50 border border-slate-200 rounded flex items-center justify-center p-2 overflow-hidden">
                      <img
                        src={url}
                        alt={item.label}
                        crossOrigin={url.startsWith('http') ? 'anonymous' : undefined}
                        className="max-w-full max-h-[280px] w-auto h-auto object-contain mx-auto block"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
    </div>
  );
};
