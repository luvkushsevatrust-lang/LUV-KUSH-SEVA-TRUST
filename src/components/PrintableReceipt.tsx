import React, { useRef, useState, useEffect } from 'react';
import { useTrust } from '../context/TrustContext';
import {
  X,
  Printer,
  CheckCircle,
  Download,
  CreditCard,
  ZoomIn,
  ZoomOut,
  Image as ImageIcon,
  Loader2,
  FileText,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import {
  downloadReceiptDirectPdf,
  downloadReceiptDirectImage,
  printReceiptDirect,
} from '../utils/idCardHelper';
import { SafeImage } from './SafeImage';
import { TRUST_EMBLEM_LOGO } from '../assets';

export const PrintableReceipt: React.FC = () => {
  const { activeReceipt, setActiveReceipt, settings, language, t } = useTrust();
  const receiptRef = useRef<HTMLDivElement>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingImage, setIsDownloadingImage] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const [actionToast, setActionToast] = useState<string | null>(null);

  useEffect(() => {
    if (actionToast) {
      const timer = setTimeout(() => setActionToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [actionToast]);

  if (!activeReceipt) return null;

  const { type, data } = activeReceipt;
  const isDonation = type === 'donation';
  const isMembership = type === 'membership';
  const isApproved = isDonation
    ? (data?.status === 'Approved' || (!data?.status && Boolean(data?.isVerified)))
    : isMembership
    ? (data?.paymentStatus === 'Paid' || data?.status === 'Confirmed')
    : (data?.status === 'Approved' || data?.status === 'Active');

  const handlePrint = async () => {
    if (!isApproved) {
      setActionToast(
        language === 'en'
          ? 'Cannot print: This record is pending approval! Print and download are only enabled after admin approval.'
          : 'प्रिंट नहीं हो सकता: यह रिकॉर्ड अभी अनुमोदन प्रतीक्षारत (Pending) है! व्यवस्थापक (Admin) द्वारा स्वीकृत (Approve) होने के बाद ही प्रिंट या डाउनलोड संभव है।'
      );
      return;
    }
    setIsPrinting(true);
    try {
      const result = await printReceiptDirect(activeReceipt, settings, language, receiptRef.current);
      setActionToast(
        result?.mode === 'pdf'
          ? (language === 'en'
              ? 'Browser blocked direct print — exact Official Receipt PDF has been downloaded for printing.'
              : 'ब्राउज़र ने डायरेक्ट प्रिंट रोका — प्रिंट करने हेतु आधिकारिक रसीद PDF डाउनलोड कर दी गई है।')
          : (language === 'en'
              ? 'Official receipt sent to Print preview cleanly!'
              : 'आधिकारिक रसीद प्रिंट प्रीव्यू के लिए तैयार है!')
      );
    } catch (e) {
      console.warn('Print error fallback:', e);
      try {
        window.print();
      } catch {
        // ignore
      }
    } finally {
      setIsPrinting(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!isApproved) {
      setActionToast(
        language === 'en'
          ? 'Cannot download: Pending admin approval! Available only after approval.'
          : 'डाउनलोड नहीं हो सकता: व्यवस्थापक का अप्रूवल प्रतीक्षारत (Pending) है! स्वीकृत होने के उपरांत ही डाउनलोड संभव है।'
      );
      return;
    }
    setIsDownloadingPdf(true);
    try {
      const filename =
        type === 'donation'
          ? `LKST-Donation-${data.receiptNumber || 'Receipt'}.pdf`
          : type === 'membership'
          ? `LKST-Membership-${data.membershipNumber || data.receiptNumber || 'Receipt'}.pdf`
          : `LKST-Application-${data.id || data.registrationNumber || 'Doc'}.pdf`;
      const ok = await downloadReceiptDirectPdf(
        activeReceipt,
        settings,
        language,
        receiptRef.current,
        filename
      );
      if (ok) {
        setActionToast(
          language === 'en'
            ? 'Official PDF document downloaded successfully!'
            : 'आधिकारिक PDF दस्तावेज सफलतापूर्वक डाउनलोड हो गया!'
        );
      }
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadImage = async () => {
    if (!isApproved) {
      setActionToast(
        language === 'en'
          ? 'Cannot download: Pending admin approval.'
          : 'डाउनलोड नहीं हो सकता: व्यवस्थापक अप्रूवल लंबित (Pending) है।'
      );
      return;
    }
    if (!receiptRef.current) return;
    setIsDownloadingImage(true);
    try {
      const filename =
        type === 'donation'
          ? `LKST-Donation-${data.receiptNumber || 'Receipt'}.png`
          : type === 'membership'
          ? `LKST-Membership-${data.membershipNumber || data.receiptNumber || 'Receipt'}.png`
          : `LKST-Application-${data.id || data.registrationNumber || 'Doc'}.png`;
      const ok = await downloadReceiptDirectImage(
        receiptRef.current,
        filename,
        activeReceipt,
        settings,
        language
      );
      if (ok) {
        setActionToast(
          language === 'en'
            ? 'PNG Receipt image downloaded successfully!'
            : 'रसीद फोटो (PNG) सफलतापूर्वक डाउनलोड हो गई!'
        );
      } else {
        await downloadReceiptDirectPdf(activeReceipt, settings, language, receiptRef.current);
        setActionToast(
          language === 'en'
            ? 'Official PDF receipt downloaded successfully!'
            : 'आधिकारिक रसीद PDF दस्तावेज सफलतापूर्वक डाउनलोड हो गया!'
        );
      }
    } finally {
      setIsDownloadingImage(false);
    }
  };

  return (
    <div className="print-receipt-overlay fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-xs flex items-start justify-center p-2 sm:p-3 print:static print:inset-auto print:bg-white print:p-0 print:overflow-visible">
      {/* Container with responsive compact or normal width */}
      <div
        className={`print-receipt-dialog bg-white rounded-2xl shadow-2xl ${
          isCompact ? 'max-w-md' : 'max-w-xl'
        } w-full my-auto flex flex-col max-h-[94vh] overflow-hidden border border-slate-300 print:max-h-none print:overflow-visible print:my-0 print:border-none print:shadow-none transition-all duration-200`}
      >
        {/* Actions Bar (Hidden during print) */}
        <div className="no-print shrink-0 bg-slate-900 px-3 sm:px-4 py-2 text-white flex flex-wrap items-center justify-between gap-2 border-b border-slate-700">
          <span className="font-bold text-xs text-amber-300 flex items-center gap-1.5">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {type === 'donation'
                ? language === 'en'
                  ? 'Official Donation Receipt'
                  : 'आधिकारिक दान पावती रसीद'
                : type === 'membership'
                ? language === 'en'
                  ? 'Official Life Membership Receipt'
                  : 'आधिकारिक आजीवन सदस्यता रसीद'
                : language === 'en'
                ? 'Official Application Slip'
                : 'आधिकारिक आवेदन पावती रसीद'}
            </span>
          </span>

          <div className="flex items-center gap-1.5">
            {/* Size Toggle (Compact / Normal) */}
            <button
              onClick={() => setIsCompact(!isCompact)}
              className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold rounded-lg border border-slate-600 transition-colors cursor-pointer"
              title={
                isCompact
                  ? language === 'en'
                    ? 'Switch to Normal Size'
                    : 'बड़ा आकार देखें'
                  : language === 'en'
                  ? 'Switch to Compact Size'
                  : 'छोटा आकार देखें'
              }
            >
              {isCompact ? (
                <>
                  <ZoomIn className="w-3 h-3 text-amber-400" />
                  <span>{language === 'en' ? 'Expand' : 'बड़ा करें'}</span>
                </>
              ) : (
                <>
                  <ZoomOut className="w-3 h-3 text-amber-400" />
                  <span>{language === 'en' ? 'Compact' : 'छोटा करें'}</span>
                </>
              )}
            </button>

            {/* Direct PDF Download Button */}
            <button
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf || isPrinting || isDownloadingImage || !isApproved}
              className={`flex items-center gap-1 px-3 py-1 ${
                !isApproved
                  ? 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-60'
                  : 'bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-800 text-white cursor-pointer active:scale-95'
              } text-[11px] font-bold rounded-lg shadow-xs transition-colors`}
              title={
                !isApproved
                  ? language === 'en'
                    ? 'Disabled: Pending Admin Approval'
                    : 'अक्षम: व्यवस्थापक अप्रूवल लंबित'
                  : language === 'en'
                  ? 'Download Official PDF'
                  : 'आधिकारिक PDF डाउनलोड करें'
              }
            >
              {isDownloadingPdf ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>{language === 'en' ? 'Saving...' : 'सहेज रहे हैं...'}</span>
                </>
              ) : (
                <>
                  <FileText className="w-3 h-3 text-amber-300" />
                  <span>PDF {!isApproved ? (language === 'en' ? '🔒 (Pending)' : '🔒 (लंबित)') : ''}</span>
                </>
              )}
            </button>

            {/* Direct PNG Image Download Button */}
            <button
              onClick={handleDownloadImage}
              disabled={isDownloadingPdf || isPrinting || isDownloadingImage || !isApproved}
              className={`flex items-center gap-1 px-2.5 py-1 ${
                !isApproved
                  ? 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-60'
                  : 'bg-teal-600 hover:bg-teal-700 disabled:bg-teal-800 text-white cursor-pointer active:scale-95'
              } text-[11px] font-bold rounded-lg shadow-xs transition-colors`}
              title={
                !isApproved
                  ? language === 'en'
                    ? 'Disabled: Pending Admin Approval'
                    : 'अक्षम: व्यवस्थापक अप्रूवल लंबित'
                  : language === 'en'
                  ? 'Download as Image (PNG)'
                  : 'फोटो डाउनलोड करें (PNG)'
              }
            >
              <ImageIcon className="w-3 h-3 text-teal-200" />
              <span>PNG {!isApproved ? '🔒' : ''}</span>
            </button>

            {/* Print Button */}
            <button
              onClick={handlePrint}
              disabled={isPrinting || isDownloadingPdf || !isApproved}
              className={`flex items-center gap-1 px-3 py-1 ${
                !isApproved
                  ? 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-60'
                  : 'bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white cursor-pointer active:scale-95'
              } text-[11px] font-bold rounded-lg shadow-xs transition-colors`}
              title={
                !isApproved
                  ? language === 'en'
                    ? 'Disabled: Pending Admin Approval'
                    : 'अक्षम: व्यवस्थापक अप्रूवल लंबित'
                  : language === 'en'
                  ? 'Print Document'
                  : 'प्रिंट करें'
              }
            >
              {isPrinting ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>{language === 'en' ? 'Printing...' : 'प्रिंट...'}</span>
                </>
              ) : (
                <>
                  <Printer className="w-3 h-3 text-yellow-300" />
                  <span>{language === 'en' ? 'Print' : 'प्रिंट'} {!isApproved ? (language === 'en' ? '🔒 (Pending)' : '🔒 (लंबित)') : ''}</span>
                </>
              )}
            </button>

            {/* Close Button */}
            <button
              onClick={() => setActiveReceipt(null)}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer ml-1"
              title={language === 'en' ? 'Close' : 'बंद करें'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Warning bar if unapproved record */}
        {!isApproved && (
          <div className="no-print shrink-0 bg-amber-500 text-slate-950 font-black text-xs px-4 py-2 flex items-center justify-between border-b border-amber-600 shadow-sm">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-950 shrink-0 animate-pulse" />
              <span>
                {language === 'en'
                  ? 'APPROVAL PENDING: Official document can ONLY be printed or downloaded after Admin Approval.'
                  : 'अनुमोदन प्रतीक्षारत (PENDING): आधिकारिक रसीद/पावती केवल व्यवस्थापक द्वारा स्वीकृत (Approve) होने के बाद ही प्रिंट या डाउनलोड की जा सकती है।'}
              </span>
            </div>
          </div>
        )}

        {/* Action Status Feedback Toast Bar */}
        {actionToast && (
          <div className="no-print shrink-0 bg-emerald-600 text-white text-xs font-semibold px-4 py-2 flex items-center justify-between border-b border-emerald-500 shadow-inner">
            <span className="flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-amber-300 shrink-0" />
              <span>{actionToast}</span>
            </span>
            <button
              onClick={() => setActionToast(null)}
              className="text-white/80 hover:text-white p-0.5 rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Scrollable Receipt Area */}
        <div className="print-receipt-scroll overflow-y-auto flex-1 min-h-0 p-1.5 sm:p-2.5 bg-slate-100/70 print:overflow-visible print:p-0 print:bg-white">
        {/* Printable Official Slip Document (Clean, Compact, Cut-Ready) */}
        <div
          ref={receiptRef}
          className={`print-receipt-sheet p-3 sm:p-4 bg-white text-slate-800 space-y-2 border-2 border-dashed border-amber-700/60 rounded-lg relative text-[11px] mx-auto ${
            !isApproved ? 'unapproved-receipt-locked' : ''
          }`}
        >
          {/* Subtle Cut Line Indicator */}
          <div className="flex items-center justify-between text-[8.5px] font-mono text-slate-400 border-b border-dotted border-slate-200 pb-1 -mt-0.5">
            <span>✂ {language === 'en' ? 'Cut along dashed border' : 'काटने की रेखा (Cut Line)'}</span>
            <span>{language === 'en' ? 'Official Trust Slip' : 'आधिकारिक पावती'}</span>
          </div>
          {/* Unapproved Status Diagonal Watermark Overlay */}
          {!isApproved && (
            <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none overflow-hidden select-none">
              <div className="transform -rotate-25 border-4 border-amber-600/60 bg-amber-100/90 backdrop-blur-xs px-6 py-3 rounded-2xl shadow-2xl text-center">
                <span className="text-xl sm:text-2xl font-black text-amber-800 uppercase tracking-widest block font-mono">
                  ⚠️ PENDING APPROVAL
                </span>
                <span className="text-xs font-black text-amber-950 block mt-1">
                  अनुमोदन प्रतीक्षारत — प्रिंट अमान्य
                </span>
              </div>
            </div>
          )}

          {/* Subtle Watermark Emblem Background */}
          <div className="absolute inset-0 flex items-center justify-center opacity-[0.035] pointer-events-none">
            <SafeImage
              src={settings?.logoUrl || TRUST_EMBLEM_LOGO}
              alt="Seal"
              loading="eager"
              className="w-36 h-36 object-contain"
            />
          </div>

          {/* Top Trust Header */}
          <div className="text-center pb-1.5 border-b border-slate-800">
            <div className="flex items-center justify-center gap-2 mb-0.5">
              <div className="w-9 h-9 rounded-full border border-amber-500 p-0.5 bg-white shadow-2xs overflow-hidden flex items-center justify-center shrink-0">
                <SafeImage
                  src={settings?.logoUrl || TRUST_EMBLEM_LOGO}
                  alt="Luv Kush Seva Trust Official Emblem"
                  loading="eager"
                  className="w-full h-full object-contain rounded-full"
                />
              </div>
              <div className="text-left">
                <h2 className="text-base sm:text-lg font-black text-red-600 tracking-tight leading-none">
                  LUV KUSH SEVA TRUST
                </h2>
                <h3 className="text-[11px] sm:text-xs font-bold text-blue-900 leading-tight">
                  {language === 'en' ? 'Luv Kush Seva Trust, Rajgir' : 'लव कुश सेवा ट्रस्ट, राजगीर'}
                </h3>
              </div>
            </div>

            <p className="text-[9px] font-bold text-red-700 uppercase tracking-wider leading-tight">
              " {language === 'en' ? 'Dedicated to Service, Education, Health and Humanity' : settings.tagline} "
            </p>
            <p className="text-[8.5px] text-slate-600 mt-0.5 font-medium leading-tight">
              {t.banner.regNumberLabel}: <strong className="font-mono text-slate-900">{settings.registrationNumber}</strong> | {language === 'en' ? 'Chairperson' : 'अध्यक्ष'}: <strong className="text-slate-900">{language === 'en' ? 'Satyendra Kumar' : settings.chairpersonName}</strong>
            </p>
            <p className="text-[8.5px] text-slate-500 leading-tight">
              {language === 'en' ? 'Raispar, Near Cricket Stadium, Rajgir - 803116, Nalanda, Bihar' : settings.address} | {settings.phone}
            </p>
          </div>

          {/* Document Title Badge */}
          <div className="flex items-center justify-between bg-slate-100 px-2.5 py-1 rounded-md border border-slate-300">
            <div>
              <span className="text-[9px] text-slate-500 uppercase block font-bold leading-none">
                {type === 'donation'
                  ? (language === 'en' ? 'Receipt Number' : 'रसीद संख्या')
                  : type === 'membership'
                  ? (language === 'en' ? 'Membership / Receipt No.' : 'सदस्यता / रसीद संख्या')
                  : (language === 'en' ? 'Application ID' : 'आवेदन संख्या')}
              </span>
              <span className="text-xs font-bold font-mono text-blue-900">
                {type === 'donation'
                  ? data.receiptNumber
                  : type === 'membership'
                  ? `${data.membershipNumber || 'PENDING'} • ${data.receiptNumber || ''}`
                  : data.id}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[9px] text-slate-500 uppercase block font-bold leading-none">
                {language === 'en' ? 'Date' : 'दिनांक'}
              </span>
              <span className="text-[11px] font-semibold text-slate-800">
                {new Date(data.paidAt || data.donatedAt || data.submittedAt || data.createdAt || Date.now()).toLocaleDateString(language === 'en' ? 'en-IN' : 'hi-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            </div>
          </div>

          {/* Detail Content Table */}
          {type === 'donation' ? (
            <div className="space-y-3">
              <div className="border border-slate-300 rounded-lg overflow-hidden text-xs">
                <table className="w-full text-left border-collapse">
                  <tbody>
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 w-1/3 text-[11px]">
                        {language === 'en' ? 'Donor Name:' : 'दानदाता का नाम:'}
                      </td>
                      <td className="py-1 px-2 font-semibold text-slate-900">{data.donorName}</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                        {language === 'en' ? 'Mobile Number:' : 'मोबाइल नंबर:'}
                      </td>
                      <td className="py-1 px-2 font-mono text-slate-800">{data.mobile}</td>
                    </tr>
                    {data.email && (
                      <tr className="border-b border-slate-200">
                        <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                          {language === 'en' ? 'Email:' : 'ईमेल:'}
                        </td>
                        <td className="py-1 px-2 text-slate-800">{data.email}</td>
                      </tr>
                    )}
                    {data.address && (
                      <tr className="border-b border-slate-200">
                        <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                          {language === 'en' ? 'Address:' : 'डाक पता:'}
                        </td>
                        <td className="py-1 px-2 text-slate-800">{data.address}</td>
                      </tr>
                    )}
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                        {language === 'en' ? 'Payment Method:' : 'भुगतान माध्यम:'}
                      </td>
                      <td className="py-1 px-2 text-slate-800">{data.paymentMethod}</td>
                    </tr>
                    {data.razorpayOrderId && (
                      <tr className="border-b border-slate-200">
                        <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                          {language === 'en' ? 'Razorpay Order ID:' : 'रेजरपे ऑर्डर ID:'}
                        </td>
                        <td className="py-1 px-2 font-mono text-slate-800">{data.razorpayOrderId}</td>
                      </tr>
                    )}
                    {(data.razorpayPaymentId || data.transactionId) && (
                      <tr className="border-b border-slate-200">
                        <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                          {language === 'en' ? 'Payment ID / UTR:' : 'पेमेंट आईडी / UTR:'}
                        </td>
                        <td className="py-1 px-2 font-mono text-slate-800 font-bold">
                          {data.razorpayPaymentId || data.transactionId}
                        </td>
                      </tr>
                    )}
                    {data.message && (
                      <tr className="border-b border-slate-200">
                        <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                          {language === 'en' ? 'Purpose / Message:' : 'उद्देश्य / सन्देश:'}
                        </td>
                        <td className="py-1 px-2 text-slate-800">{data.message}</td>
                      </tr>
                    )}
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                        {language === 'en' ? 'Approval & Verification:' : 'सत्यापन एवं स्वीकृति:'}
                      </td>
                      <td className="py-1 px-2">
                        {isApproved ? (
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-800 text-[11px] bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-300">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{language === 'en' ? 'APPROVED & VERIFIED' : 'स्वीकृत एवं सत्यापित'}</span>
                            <span className="text-[10px] text-slate-600 font-normal">
                              ({data.approvedAt ? new Date(data.approvedAt).toLocaleDateString() : new Date().toLocaleDateString()})
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-bold text-amber-950 text-[11px] bg-amber-100 px-2 py-0.5 rounded-md border border-amber-400">
                            <Clock className="w-3.5 h-3.5 text-amber-700 animate-pulse" />
                            <span>{language === 'en' ? 'PENDING APPROVAL (UNVERIFIED)' : 'अप्रूवल प्रतीक्षारत (अपुष्ट - सत्यापन लंबित)'}</span>
                          </span>
                        )}
                      </td>
                    </tr>
                    <tr className="bg-amber-50/80 font-bold">
                      <td className="py-1.5 px-2 text-slate-900 text-[11px]">
                        {isApproved
                          ? (language === 'en' ? 'Approved Amount Received:' : 'स्वीकृत एवं प्राप्त दान राशि:')
                          : (language === 'en' ? 'Donation Amount (Under Review):' : 'दान राशि (सत्यापन प्रक्रियाधीन):')}
                      </td>
                      <td className="py-1.5 px-2 text-red-700 text-sm font-black">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span>₹ {Number(data.amount || 0).toLocaleString('en-IN')} /-</span>
                          {isApproved ? (
                            <span className="text-[9.5px] text-emerald-700 font-bold uppercase tracking-wider bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                              {language === 'en' ? '✓ Verified' : '✓ मान्य एवं स्वीकृत'}
                            </span>
                          ) : (
                            <span className="text-[9.5px] text-amber-800 font-bold uppercase tracking-wider bg-amber-100 px-1.5 py-0.5 rounded border border-amber-300">
                              {language === 'en' ? '⏳ Pending Approval' : '⏳ व्यवस्थापक अप्रूवल प्रतीक्षारत'}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 p-2 rounded-lg text-[10px] leading-snug text-emerald-900 flex items-start gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  {language === 'en'
                    ? 'Luv Kush Seva Trust expresses heartfelt gratitude for your generous support. Your contribution is utilized transparently for the welfare of the underprivileged, children and senior citizens.'
                    : 'लव कुश सेवा ट्रस्ट आपके इस अमूल्य सहयोग के लिए हार्दिक आभार व्यक्त करता है। आपकी दान राशि पूर्णतः पारदर्शी रूप से दीन-दुखियों, बच्चों एवं बुजुर्गों की सेवा में उपयोग की जाती है।'}
                </span>
              </div>
            </div>
          ) : isMembership ? (
            <div className="space-y-2">
              <div className="border border-slate-300 rounded-lg overflow-hidden text-[11px]">
                <table className="w-full text-left border-collapse">
                  <tbody>
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 w-1/3 text-[11px]">
                        {language === 'en' ? 'Membership Number:' : 'सदस्यता संख्या:'}
                      </td>
                      <td className="py-1 px-2 font-mono font-bold text-blue-900">
                        {data.membershipNumber || 'PENDING'}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                        {language === 'en' ? 'Receipt Number:' : 'रसीद संख्या:'}
                      </td>
                      <td className="py-1 px-2 font-mono font-semibold text-slate-900">
                        {data.receiptNumber || '—'}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                        {language === 'en' ? 'Member Name:' : 'सदस्य का पूरा नाम:'}
                      </td>
                      <td className="py-1 px-2 font-semibold text-slate-900">{data.fullName}</td>
                    </tr>
                    {data.fatherOrHusbandName && (
                      <tr className="border-b border-slate-200">
                        <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                          {language === 'en' ? 'Father / Husband Name:' : 'पिता / पति का नाम:'}
                        </td>
                        <td className="py-1 px-2 text-slate-800">{data.fatherOrHusbandName}</td>
                      </tr>
                    )}
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                        {language === 'en' ? 'Membership Type:' : 'सदस्यता श्रेणी:'}
                      </td>
                      <td className="py-1 px-2 font-bold text-emerald-800">
                        {data.membershipType || 'Life Member'}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                        {language === 'en' ? 'Mobile / Email:' : 'मोबाइल / ईमेल:'}
                      </td>
                      <td className="py-1 px-2 font-mono text-slate-800">
                        {data.mobile} {data.email ? `| ${data.email}` : ''}
                      </td>
                    </tr>
                    {data.address && (
                      <tr className="border-b border-slate-200">
                        <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                          {language === 'en' ? 'Address:' : 'पूरा पता:'}
                        </td>
                        <td className="py-1 px-2 text-slate-800">
                          {data.address}
                          {data.district ? `, ${data.district}` : ''}
                          {data.state ? `, ${data.state}` : ''}
                          {data.pinCode ? ` - ${data.pinCode}` : ''}
                        </td>
                      </tr>
                    )}
                    {data.razorpayOrderId && (
                      <tr className="border-b border-slate-200">
                        <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                          {language === 'en' ? 'Razorpay Order ID:' : 'रेजरपे ऑर्डर ID:'}
                        </td>
                        <td className="py-1 px-2 font-mono text-slate-800">{data.razorpayOrderId}</td>
                      </tr>
                    )}
                    {data.razorpayPaymentId && (
                      <tr className="border-b border-slate-200">
                        <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                          {language === 'en' ? 'Razorpay Payment ID:' : 'पेमेंट आईडी:'}
                        </td>
                        <td className="py-1 px-2 font-mono font-bold text-slate-900">{data.razorpayPaymentId}</td>
                      </tr>
                    )}
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                        {language === 'en' ? 'Audit Verification:' : 'ऑडिट स्थिति:'}
                      </td>
                      <td className="py-1 px-2">
                        <span className={`inline-flex items-center gap-1 font-bold text-[11px] px-2 py-0.5 rounded-md border ${
                          data.auditStatus === 'Audited & Verified'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : data.auditStatus === 'Flagged'
                            ? 'bg-red-100 text-red-800 border-red-300'
                            : 'bg-blue-50 text-blue-900 border-blue-200'
                        }`}>
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>{data.auditStatus || 'Pending Audit'}</span>
                        </span>
                      </td>
                    </tr>
                    <tr className="bg-amber-50/80 font-bold">
                      <td className="py-1.5 px-2 text-slate-900 text-[11px]">
                        {language === 'en' ? 'Membership Fee Paid:' : 'स्वीकृत सदस्यता शुल्क राशि:'}
                      </td>
                      <td className="py-1.5 px-2 text-red-700 text-sm font-black">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span>₹ {Number(data.feeAmount || 5000).toLocaleString('en-IN')} /-</span>
                          {isApproved ? (
                            <span className="text-[9.5px] text-emerald-700 font-bold uppercase tracking-wider bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                              {language === 'en' ? '✓ Confirmed Member' : '✓ पुष्ट सदस्य'}
                            </span>
                          ) : (
                            <span className="text-[9.5px] text-amber-800 font-bold uppercase tracking-wider bg-amber-100 px-1.5 py-0.5 rounded border border-amber-300">
                              {language === 'en' ? '⏳ Payment Pending' : '⏳ भुगतान लंबित'}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 p-2 rounded-lg text-[10px] leading-snug text-emerald-900 flex items-start gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  {language === 'en'
                    ? 'Heartfelt welcome to Luv Kush Seva Trust! Your Life Membership contribution (₹5,000) is verified, confirmed, and logged in our official Supabase Trust Audit Ledger.'
                    : 'लव कुश सेवा ट्रस्ट परिवार में आपका हार्दिक स्वागत है! आपका ₹5,000 आजीवन सदस्यता शुल्क सत्यापित होकर ट्रस्ट के आधिकारिक ऑडिट लेजर में दर्ज हो चुका है।'}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="border border-slate-300 rounded-lg overflow-hidden text-[11px]">
                <table className="w-full text-left border-collapse">
                  <tbody>
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 w-1/3 text-[11px]">
                        {language === 'en' ? 'Service Applied:' : 'सेवा का प्रकार:'}
                      </td>
                      <td className="py-1 px-2 font-bold text-blue-900">{data.serviceTitleHi}</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                        {language === 'en' ? 'Applicant Name:' : 'आवेदक का पूरा नाम:'}
                      </td>
                      <td className="py-1 px-2 font-semibold text-slate-900">{data.fullName}</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                        {language === 'en' ? 'Father / Husband Name:' : 'पिता / पति का नाम:'}
                      </td>
                      <td className="py-1 px-2 text-slate-800">{data.fatherOrHusbandName}</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                        {language === 'en' ? 'Mother Name:' : 'माता का नाम:'}
                      </td>
                      <td className="py-1 px-2 text-slate-800">{data.motherName}</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                        {language === 'en' ? 'Date of Birth / Gender:' : 'जन्मतिथि / लिंग:'}
                      </td>
                      <td className="py-1 px-2 text-slate-800">{data.dob} ({data.gender})</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                        {language === 'en' ? 'Mobile / Emergency:' : 'मोबाइल / आपातकालीन:'}
                      </td>
                      <td className="py-1 px-2 font-mono text-slate-800">
                        {data.mobile} {data.emergencyContact ? `(इमर्जेंसी: ${data.emergencyContact})` : ''}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                        {language === 'en' ? 'Complete Address:' : 'पूरा पता:'}
                      </td>
                      <td className="py-1 px-2 text-slate-800">
                        {data.address}, {data.village}, {data.district} - {data.pinCode} ({data.state})
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="py-1 px-2 bg-slate-50 font-bold text-slate-700 text-[11px]">
                        {language === 'en' ? 'Description of Need:' : 'आवश्यकता का विवरण:'}
                      </td>
                      <td className="py-1 px-2 text-slate-700">{data.description}</td>
                    </tr>
                    <tr className="bg-slate-50">
                      <td className="py-1 px-2 font-bold text-slate-700 text-[11px]">
                        {language === 'en' ? 'Current Application Status:' : 'आवेदन की वर्तमान स्थिति:'}
                      </td>
                      <td className="py-1 px-2 font-bold text-blue-900">{data.status}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Uploaded Documents Strip */}
              {(data.photoUrl || data.aadhaarFrontUrl || data.aadhaarBackUrl || data.aadhaarNumber) && (
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-300 space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                    <span className="text-[10px] font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1">
                      <CreditCard className="w-3.5 h-3.5 text-emerald-700" />
                      <span>{language === 'en' ? 'Attached Documents' : 'संलग्न दस्तावेज'}</span>
                    </span>
                    {data.aadhaarNumber && (
                      <span className="text-[10px] font-mono font-bold text-slate-700 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                        UIDAI: {data.aadhaarNumber}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {/* Applicant Photo */}
                    <div className="p-1.5 bg-white rounded border border-slate-200 text-center space-y-0.5">
                      <span className="text-[9px] font-bold text-slate-600 block uppercase">
                        {language === 'en' ? 'Photo' : 'फोटो'}
                      </span>
                      {data.photoUrl ? (
                        <div className="w-16 h-20 mx-auto rounded border border-slate-300 overflow-hidden bg-slate-100 flex items-center justify-center">
                          <img src={data.photoUrl} alt="Photo" className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="w-16 h-20 mx-auto rounded border border-dashed border-slate-300 flex items-center justify-center text-[9px] text-slate-400">
                          {language === 'en' ? 'No Photo' : 'उपलब्ध नहीं'}
                        </div>
                      )}
                    </div>

                    {/* Aadhaar Front */}
                    <div className="p-1.5 bg-white rounded border border-slate-200 text-center space-y-0.5">
                      <span className="text-[9px] font-bold text-emerald-800 block uppercase">
                        {language === 'en' ? 'Aadhaar (F)' : 'आधार (आगे)'}
                      </span>
                      {data.aadhaarFrontUrl ? (
                        <div className="w-full h-20 rounded border border-slate-300 overflow-hidden bg-slate-100 flex items-center justify-center">
                          <img src={data.aadhaarFrontUrl} alt="Aadhaar Front" className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="w-full h-20 rounded border border-dashed border-slate-300 flex items-center justify-center text-[9px] text-slate-400">
                          {language === 'en' ? 'Not Uploaded' : 'नहीं है'}
                        </div>
                      )}
                    </div>

                    {/* Aadhaar Back */}
                    <div className="p-1.5 bg-white rounded border border-slate-200 text-center space-y-0.5">
                      <span className="text-[9px] font-bold text-emerald-800 block uppercase">
                        {language === 'en' ? 'Aadhaar (B)' : 'आधार (पीछे)'}
                      </span>
                      {data.aadhaarBackUrl ? (
                        <div className="w-full h-20 rounded border border-slate-300 overflow-hidden bg-slate-100 flex items-center justify-center">
                          <img src={data.aadhaarBackUrl} alt="Aadhaar Back" className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="w-full h-20 rounded border border-dashed border-slate-300 flex items-center justify-center text-[9px] text-slate-400">
                          {language === 'en' ? 'Not Uploaded' : 'नहीं है'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <p className="text-[10px] text-slate-500 italic">
                {language === 'en'
                  ? '* Your application has been registered successfully. Preserving this Application ID is advised.'
                  : '* आपका आवेदन सफलतापूर्वक पंजीकृत हो चुका है। कृपया अपनी आवेदन संख्या सुरक्षित रखें।'}
              </p>
            </div>
          )}

          {/* Signatures & Seal Section */}
          <div className="pt-2 flex items-end justify-between border-t border-slate-200 text-[11px]">
            <div className="text-center">
              <div className="w-11 h-11 rounded-full border border-red-700 text-red-700 flex flex-col items-center justify-center p-0.5 uppercase font-bold text-[6.5px] leading-tight rotate-[-6deg] opacity-80">
                <span>{language === 'en' ? 'LUV KUSH' : 'लव कुश'}</span>
                <span className="text-[5.5px]">★ RAJGIR ★</span>
                <span className="text-[6px] font-mono">SEAL</span>
              </div>
              <span className="block mt-0.5 text-[8.5px] text-slate-400">
                {language === 'en' ? 'Official Seal' : 'आधिकारिक मुहर'}
              </span>
            </div>

            <div className="text-center">
              <div className="border-b border-slate-800 w-24 mb-0.5">
                <span className="font-serif italic font-bold text-[11px] text-blue-900">
                  Satyendra Kr.
                </span>
              </div>
              <span className="block font-bold text-slate-800 text-[10px]">
                {language === 'en' ? 'Satyendra Kumar' : 'सत्येन्द्र कुमार'}
              </span>
              <span className="text-[8.5px] text-slate-400">
                {t.idCard.authorizedSignature}
              </span>
            </div>
          </div>

          <div className="text-center text-[8.5px] text-slate-400 pt-1 border-t border-dashed border-slate-200">
            {language === 'en'
              ? 'Computer-generated official slip | LUV KUSH SEVA TRUST | Rajgir, Nalanda, Bihar'
              : 'यह एक कंप्यूटर जनरेटेड आधिकारिक रसीद है | LUV KUSH SEVA TRUST | राजगीर, नालंदा, बिहार'}
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};
