import React, { useEffect, useState } from 'react';
import { useTrust } from '../context/TrustContext';
import {
  SeniorRespectService,
  SENIOR_RESPECT_SERVICES_META,
} from '../lib/seniorRespectService';
import { SeniorRespectDigitalCard } from '../components/SeniorRespectDigitalCard';
import {
  SENIOR_RESPECT_SLOGAN_EN,
  SENIOR_RESPECT_SLOGAN_HI,
  SeniorRespectCardFaceData,
} from '../utils/seniorRespectCardHelper';
import {
  SeniorRespectServiceType,
  SeniorRespectVerificationResult,
} from '../types';
import { compressImageFile } from '../utils/imageCompressor';
import { TRUST_EMBLEM_LOGO } from '../assets';
import {
  Award,
  CheckCircle2,
  FileCheck2,
  HeartHandshake,
  Info,
  Loader2,
  Phone,
  QrCode,
  Search,
  ShieldCheck,
  Upload,
  UserCheck,
  AlertTriangle,
  ArrowRight,
  Clock,
  XCircle,
} from 'lucide-react';

type PortalTab = 'apply' | 'know-more' | 'download' | 'verify';

function calculateAgeFromDob(dobStr: string): string {
  if (!dobStr) return '';
  const dob = new Date(`${dobStr}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return '';
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age >= 0 ? String(age) : '';
}

export const SeniorRespectCardPage: React.FC = () => {
  const { settings, language, setLanguage, pageParams } = useTrust();

  const initialTab: PortalTab =
    pageParams?.tab === 'know-more' ||
    pageParams?.tab === 'download' ||
    pageParams?.tab === 'verify' ||
    pageParams?.tab === 'apply'
      ? pageParams.tab
      : 'apply';

  const [activeTab, setActiveTab] = useState<PortalTab>(initialTab);

  const [pendingLocalSyncCount, setPendingLocalSyncCount] = useState<number>(() =>
    SeniorRespectService.getPendingLocalCount()
  );
  const [syncingLocalNow, setSyncingLocalNow] = useState(false);
  const [syncSuccessBanner, setSyncSuccessBanner] = useState<string | null>(null);

  // Sync tab changes when navigated from Home/Services buttons, Application Status modal, or ?verify_src=...
  useEffect(() => {
    if (
      pageParams?.tab === 'know-more' ||
      pageParams?.tab === 'download' ||
      pageParams?.tab === 'verify' ||
      pageParams?.tab === 'apply'
    ) {
      setActiveTab(pageParams.tab);
    }
    if (typeof pageParams?.verifyCode === 'string' && pageParams.verifyCode.trim()) {
      setVerifyCodeInput(pageParams.verifyCode.trim());
      runVerification(pageParams.verifyCode.trim());
    }
    if (typeof pageParams?.lookupQuery === 'string' && pageParams.lookupQuery.trim()) {
      const q = pageParams.lookupQuery.trim();
      const d = typeof pageParams?.lookupDob === 'string' ? pageParams.lookupDob.trim() : '';
      setLookupQuery(q);
      if (d) {
        setLookupDob(d);
        setLookupBusy(true);
        setLookupSearched(false);
        setLookupRecord(null);
        SeniorRespectService.lookupOwnCard(q, d)
          .then((res) => {
            setLookupSearched(true);
            if (res.found && res.record) {
              setLookupRecord(res.record);
            }
          })
          .finally(() => setLookupBusy(false));
      } else {
        setLookupBusy(true);
        setLookupSearched(false);
        setLookupRecord(null);
        SeniorRespectService.lookupApprovedCardByCode(q)
          .then((res) => {
            if (res.found && res.record) {
              setLookupSearched(true);
              setLookupRecord(res.record);
            }
          })
          .finally(() => setLookupBusy(false));
      }
    }
  }, [pageParams?.tab, pageParams?.verifyCode, pageParams?.lookupQuery, pageParams?.lookupDob]);

  // Auto-sync any previously saved local-only forms from this mobile up to Supabase cloud
  useEffect(() => {
    let active = true;
    SeniorRespectService.syncPendingLocalApplicationsDetailed().then((res) => {
      if (!active) return;
      setPendingLocalSyncCount(res.pendingLocalCount);
      if (res.syncedCount > 0) {
        setSyncSuccessBanner(
          language === 'en'
            ? `${res.syncedCount} previously saved form(s) from this mobile have now synced to Trust Cloud & Admin Dashboard.`
            : `इस मोबाइल में पहले से भरा हुआ ${res.syncedCount} फॉर्म अब ट्रस्ट क्लाउड व एडमिन डैशबोर्ड में सफलतापूर्वक सिंक हो गया है।`
        );
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleManualLocalSync = async () => {
    setSyncingLocalNow(true);
    try {
      const res = await SeniorRespectService.syncPendingLocalApplicationsDetailed();
      setPendingLocalSyncCount(res.pendingLocalCount);
      if (res.syncedCount > 0) {
        setSyncSuccessBanner(
          language === 'en'
            ? `${res.syncedCount} form(s) synced to Admin Dashboard successfully!`
            : `${res.syncedCount} फॉर्म एडमिन डैशबोर्ड में सफलतापूर्वक सिंक हो गए!`
        );
        setSubmittedResult((prev) => (prev ? { ...prev, savedToCloud: true } : prev));
      }
    } finally {
      setSyncingLocalNow(false);
    }
  };

  // Registration Form State (All 15 Required Fields)
  const [fullName, setFullName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [dob, setDob] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [mobile, setMobile] = useState('');
  const [alternateMobile, setAlternateMobile] = useState('');
  const [address, setAddress] = useState('');
  const [panchayatWard, setPanchayatWard] = useState('');
  const [district, setDistrict] = useState('नालंदा (Nalanda)');
  const [stateName, setStateName] = useState('बिहार (Bihar)');
  const [familyContactName, setFamilyContactName] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [idProofUrl, setIdProofUrl] = useState('');
  const [idProofName, setIdProofName] = useState('');
  const [specialAssistance, setSpecialAssistance] = useState('');
  const [declarationAccepted, setDeclarationAccepted] = useState(true);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingIdProof, setUploadingIdProof] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    applicationNumber: string;
    fullName: string;
    savedToCloud: boolean;
  } | null>(null);

  // Check Status / Download Card Tab State
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupDob, setLookupDob] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupSearched, setLookupSearched] = useState(false);
  const [lookupRecord, setLookupRecord] = useState<
    (SeniorRespectCardFaceData & { rejectionReason?: string }) | null
  >(null);

  // Public QR / Card Verification Tab State (Zero PII)
  const [verifyCodeInput, setVerifyCodeInput] = useState('');
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyResult, setVerifyResult] = useState<SeniorRespectVerificationResult | null>(null);

  const handleDobChange = (val: string) => {
    setDob(val);
    const computed = calculateAgeFromDob(val);
    if (computed) setAge(computed);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setFormError(null);
    try {
      const compressed = await compressImageFile(file, 640, 800, 0.8, 120 * 1024);
      setPhotoUrl(compressed);
    } catch {
      setFormError(
        language === 'en'
          ? 'Could not process the selected photo. Please upload a valid JPG or PNG photo.'
          : 'चयनित फोटो प्रोसेस नहीं हो सकी। कृपया मान्य JPG या PNG फोटो अपलोड करें।'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleIdProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingIdProof(true);
    setFormError(null);
    try {
      if (file.type === 'application/pdf') {
        if (file.size > 450 * 1024) {
          setFormError(
            language === 'en'
              ? 'PDF ID proof must be under 450 KB. Please upload a smaller PDF or an image photo.'
              : 'PDF पहचान प्रमाण 450 KB से कम होना चाहिए। कृपया छोटी फाइल या फोटो अपलोड करें।'
          );
          return;
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        setIdProofUrl(dataUrl);
        setIdProofName(file.name);
      } else {
        const compressed = await compressImageFile(file, 1000, 1000, 0.78, 160 * 1024);
        setIdProofUrl(compressed);
        setIdProofName(file.name);
      }
    } catch {
      setFormError(
        language === 'en'
          ? 'Could not read the ID proof file.'
          : 'पहचान प्रमाण फाइल पढ़ने में त्रुटि हुई।'
      );
    } finally {
      setUploadingIdProof(false);
    }
  };

  const handleSubmitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanMobile = mobile.replace(/\D/g, '').slice(-10);
    const cleanEmergency = emergencyContact.replace(/\D/g, '').slice(-10);
    const numericAge = Number(age);

    if (!fullName.trim() || !guardianName.trim() || !dob || !address.trim() || !panchayatWard.trim() || !district.trim() || !familyContactName.trim()) {
      setFormError(
        language === 'en'
          ? 'Please complete all required fields marked with *.'
          : 'कृपया * चिह्नित सभी आवश्यक जानकारी भरें।'
      );
      return;
    }
    if (cleanMobile.length !== 10) {
      setFormError(
        language === 'en'
          ? 'Please enter a valid 10-digit mobile number.'
          : 'कृपया मान्य 10 अंकों का मोबाइल नंबर दर्ज करें।'
      );
      return;
    }
    if (cleanEmergency.length !== 10) {
      setFormError(
        language === 'en'
          ? 'Please enter a valid 10-digit emergency contact number.'
          : 'कृपया मान्य 10 अंकों का आपातकालीन संपर्क नंबर दर्ज करें।'
      );
      return;
    }
    if (!Number.isFinite(numericAge) || numericAge < 50 || numericAge > 125) {
      setFormError(
        language === 'en'
          ? 'Eligible senior citizen age should be 50 years or above (60+ preferred).'
          : 'पात्र वरिष्ठ नागरिक की आयु 50 वर्ष या उससे अधिक (60+ प्राथमिकता) होनी चाहिए।'
      );
      return;
    }
    if (!photoUrl) {
      setFormError(
        language === 'en'
          ? 'Please upload the senior citizen’s passport photo for the digital card.'
          : 'कृपया डिजिटल कार्ड के लिए बुजुर्ग की पासपोर्ट साइज फोटो अपलोड करें।'
      );
      return;
    }
    if (!declarationAccepted) {
      setFormError(
        language === 'en'
          ? 'Please accept the eligibility and resource policy declaration.'
          : 'कृपया पात्रता एवं सेवा नीति घोषणा को स्वीकार करें।'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await SeniorRespectService.registerApplication({
        fullName: fullName.trim(),
        guardianName: guardianName.trim(),
        dob,
        age: Math.round(numericAge),
        gender,
        mobile: cleanMobile,
        alternateMobile: alternateMobile.replace(/\D/g, '').slice(-10) || undefined,
        address: address.trim(),
        panchayatWard: panchayatWard.trim(),
        district: district.trim(),
        state: stateName.trim() || 'बिहार (Bihar)',
        familyContactName: familyContactName.trim(),
        emergencyContact: cleanEmergency,
        photoUrl,
        idProofUrl: idProofUrl || undefined,
        idProofName: idProofName || undefined,
        specialAssistance: specialAssistance.trim() || undefined,
      });

      if (!res.success) {
        if (res.duplicate) {
          setFormError(
            language === 'en'
              ? `Duplicate registration prevented: An active application already exists (${res.existingApplicationNumber || 'Existing Record'}). Please check your card status instead.`
              : `डुप्लीकेट पंजीकरण रोका गया: इस मोबाइल नंबर एवं विवरण से आवेदन पहले से दर्ज है (${res.existingApplicationNumber || 'पूर्व आवेदन'})। कृपया "कार्ड डाउनलोड / स्थिति जांचें" टैब का उपयोग करें।`
          );
        } else {
          setFormError(res.error || 'Submission failed. Please try again.');
        }
        return;
      }

      setSubmittedResult({
        applicationNumber: res.applicationNumber!,
        fullName: fullName.trim(),
        savedToCloud: Boolean(res.savedToCloud),
      });
      setLookupQuery(res.applicationNumber!);
      setLookupDob(dob);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmittedResult(null);
    setFullName('');
    setGuardianName('');
    setDob('');
    setAge('');
    setGender('Male');
    setMobile('');
    setAlternateMobile('');
    setAddress('');
    setPanchayatWard('');
    setFamilyContactName('');
    setEmergencyContact('');
    setPhotoUrl('');
    setIdProofUrl('');
    setIdProofName('');
    setSpecialAssistance('');
    setFormError(null);
  };

  const handleLookupCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupQuery.trim() || !lookupDob.trim()) return;
    setLookupBusy(true);
    setLookupSearched(false);
    setLookupRecord(null);
    try {
      const res = await SeniorRespectService.lookupOwnCard(lookupQuery.trim(), lookupDob.trim());
      setLookupSearched(true);
      if (res.found && res.record) {
        setLookupRecord(res.record);
      }
    } finally {
      setLookupBusy(false);
    }
  };

  const runVerification = async (codeToCheck: string) => {
    const clean = codeToCheck.trim();
    if (clean.length < 6) return;
    setVerifyBusy(true);
    setVerifyResult(null);
    try {
      const res = await SeniorRespectService.verifyCardByCode(clean);
      setVerifyResult(res);
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runVerification(verifyCodeInput);
  };

  const serviceKeys = Object.keys(SENIOR_RESPECT_SERVICES_META) as SeniorRespectServiceType[];

  return (
    <div className="min-h-screen bg-[#fffdf7] pb-16">
      {/* Saffron, White & Light Gold Dignified Header */}
      <section className="bg-gradient-to-br from-[#9a3412] via-[#c2410c] to-[#b45309] text-white border-b-4 border-amber-400">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="space-y-4 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-xs text-amber-200 font-semibold">
                <span>Luv Kush Seva Trust, Rajgir, Bihar</span>
                <span aria-hidden="true">·</span>
                <span>Reg. {settings.registrationNumber}</span>
                <span aria-hidden="true">·</span>
                <span>{language === 'en' ? 'Senior Citizen Initiative' : 'वरिष्ठ नागरिक सम्मान पहल'}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight text-balance">
                {language === 'en'
                  ? 'Senior Citizen Respect Card'
                  : 'बुजुर्ग सम्मान कार्ड'}
                <span className="block text-lg sm:text-2xl font-bold text-amber-200 mt-1.5">
                  {language === 'en'
                    ? 'बुजुर्ग सम्मान कार्ड — Luv Kush Seva Trust'
                    : 'Senior Citizen Respect Card — लव कुश सेवा ट्रस्ट'}
                </span>
              </h1>

              <p className="text-base sm:text-lg font-bold text-amber-100 leading-relaxed">
                “{language === 'en' ? SENIOR_RESPECT_SLOGAN_EN : SENIOR_RESPECT_SLOGAN_HI}”
              </p>

              <p className="text-sm text-orange-100/95 leading-relaxed max-w-2xl">
                {language === 'en'
                  ? 'A dignified digital recognition card for respected elders — married, unmarried, or childless — honoring their place in society and coordinating priority welfare care for needy senior citizens.'
                  : 'विवाहित, अविवाहित अथवा निःसंतान सभी पात्र वरिष्ठ नागरिकों के सम्मान एवं जरूरतमंद बुजुर्गों को प्राथमिकता के आधार पर सहायता प्रदान करने हेतु लव कुश सेवा ट्रस्ट, राजगीर की समर्पित पहल।'}
              </p>
            </div>

            {/* Right Trust Seal & Language Switch */}
            <div className="bg-white/10 backdrop-blur-xs border border-amber-300/35 rounded-2xl p-5 flex flex-col items-center text-center space-y-3 shrink-0 lg:w-72">
              <div className="w-16 h-16 rounded-full bg-white p-1 border-2 border-amber-300 overflow-hidden shadow-md">
                <img
                  src={settings.logoUrl || TRUST_EMBLEM_LOGO}
                  alt="Luv Kush Seva Trust Emblem"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-full"
                />
              </div>
              <div>
                <div className="text-xs text-amber-200 font-semibold">
                  {language === 'en' ? 'Founder & Chairperson' : 'संस्थापक एवं अध्यक्ष'}
                </div>
                <div className="text-base font-extrabold text-white">Satyendra Kumar</div>
                <div className="text-xs text-orange-100 font-mono mt-0.5">+91 {settings.phone}</div>
              </div>

              <div className="flex items-center gap-1 p-1 bg-black/25 rounded-lg w-full">
                <button
                  type="button"
                  onClick={() => setLanguage('hi')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                    language === 'hi' ? 'bg-amber-400 text-stone-950' : 'text-amber-100 hover:bg-white/10'
                  }`}
                >
                  हिन्दी
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                    language === 'en' ? 'bg-amber-400 text-stone-950' : 'text-amber-100 hover:bg-white/10'
                  }`}
                >
                  English
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Segmented Navigation Bar */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-5 relative z-10">
        <div className="bg-white border border-amber-200 rounded-2xl p-2 shadow-sm grid grid-cols-2 lg:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('apply')}
            className={`px-4 py-3 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'apply'
                ? 'bg-orange-700 text-white'
                : 'text-stone-700 hover:bg-amber-50'
            }`}
          >
            <FileCheck2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{language === 'en' ? 'Apply Online' : 'ऑनलाइन आवेदन फॉर्म'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('know-more')}
            className={`px-4 py-3 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'know-more'
                ? 'bg-orange-700 text-white'
                : 'text-stone-700 hover:bg-amber-50'
            }`}
          >
            <Info className="w-4 h-4 shrink-0" />
            <span className="truncate">{language === 'en' ? 'Know More & Eligibility' : 'जानकारी एवं पात्रता'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('download')}
            className={`px-4 py-3 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'download'
                ? 'bg-orange-700 text-white'
                : 'text-stone-700 hover:bg-amber-50'
            }`}
          >
            <Award className="w-4 h-4 shrink-0" />
            <span className="truncate">{language === 'en' ? 'Status & Download Card' : 'स्थिति व कार्ड डाउनलोड'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('verify')}
            className={`px-4 py-3 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'verify'
                ? 'bg-orange-700 text-white'
                : 'text-stone-700 hover:bg-amber-50'
            }`}
          >
            <QrCode className="w-4 h-4 shrink-0" />
            <span className="truncate">{language === 'en' ? 'Verify QR / Card' : 'QR / कार्ड सत्यापन'}</span>
          </button>
        </div>
      </div>

      {/* Auto/Manual Cloud Sync Notice for earlier offline/local forms on this device */}
      {(pendingLocalSyncCount > 0 || syncSuccessBanner) && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-5">
          {syncSuccessBanner && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs sm:text-sm font-semibold flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{syncSuccessBanner}</span>
            </div>
          )}
          {pendingLocalSyncCount > 0 && (
            <div className="mt-2 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span className="font-semibold">
                  {language === 'en'
                    ? `${pendingLocalSyncCount} offline form(s) on this mobile are waiting to sync to Admin Dashboard.`
                    : `इस मोबाइल में ${pendingLocalSyncCount} फॉर्म अभी क्लाउड सिंक के लिए लंबित है — एडमिन डैशबोर्ड में भेजने के लिए बटन दबाएं।`}
                </span>
              </div>
              <button
                type="button"
                disabled={syncingLocalNow}
                onClick={handleManualLocalSync}
                className="shrink-0 px-4 py-2 bg-orange-700 hover:bg-orange-800 disabled:opacity-60 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                {syncingLocalNow
                  ? language === 'en'
                    ? 'Syncing...'
                    : 'सिंक हो रहा है...'
                  : language === 'en'
                  ? 'Sync to Admin Now'
                  : 'अभी एडमिन में सिंक करें'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Content Container */}
      <div key={activeTab} className="max-w-6xl mx-auto px-4 sm:px-6 mt-8 lkst-tab-open">
        {/* ============================================================ */}
        {/* TAB 1: KNOW MORE & ELIGIBILITY                               */}
        {/* ============================================================ */}
        {activeTab === 'know-more' && (
          <div className="space-y-8">
            <div className="bg-white border border-amber-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="space-y-2 border-b border-amber-100 pb-5">
                <div className="text-xs font-bold text-orange-800">
                  {language === 'en' ? 'Eligibility & Honour Policy' : 'कार्ड की पात्रता एवं सम्मान नीति'}
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-stone-900 text-balance">
                  {language === 'en'
                    ? 'Equal Dignity for Every Respected Senior Citizen'
                    : 'हर वरिष्ठ नागरिक के लिए समान सम्मान और संबल'}
                </h2>
                <p className="text-sm text-stone-600 max-w-3xl leading-relaxed">
                  {language === 'en'
                    ? 'The Senior Citizen Respect Card by Luv Kush Seva Trust, Rajgir honors elders as parents of our community and maintains an organized registry so volunteers can reach those who need help most.'
                    : 'लव कुश सेवा ट्रस्ट, राजगीर द्वारा जारी बुजुर्ग सम्मान कार्ड हमारे समाज के वरिष्ठ नागरिकों को माता-पिता तुल्य सम्मान देने तथा जरूरतमंद बुजुर्गों तक समय पर सेवा पहुंचाने का एक संगठित माध्यम है।'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2 p-5 rounded-xl bg-amber-50/60 border border-amber-200/80">
                  <UserCheck className="w-6 h-6 text-orange-700" />
                  <h3 className="text-base font-extrabold text-stone-900">
                    {language === 'en' ? 'Open to All Eligible Elders' : 'सभी पात्र वरिष्ठ नागरिक'}
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    {language === 'en'
                      ? 'All eligible senior citizens can apply online with basic family and contact details.'
                      : 'सभी पात्र वरिष्ठ नागरिक आसान हिंदी और अंग्रेजी फॉर्म के माध्यम से आवेदन कर सकते हैं।'}
                  </p>
                </div>

                <div className="space-y-2 p-5 rounded-xl bg-amber-50/60 border border-amber-200/80">
                  <HeartHandshake className="w-6 h-6 text-orange-700" />
                  <h3 className="text-base font-extrabold text-stone-900">
                    {language === 'en' ? 'Equal Respect Without Distinction' : 'बिना भेदभाव समान सम्मान'}
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    {language === 'en'
                      ? 'Married, unmarried, or elders who have no children receive equal dignity and respect.'
                      : 'विवाहित, अविवाहित या जिनके बच्चे नहीं हैं — सभी बुजुर्गों के लिए समान सम्मान और आदर।'}
                  </p>
                </div>

                <div className="space-y-2 p-5 rounded-xl bg-amber-50/60 border border-amber-200/80">
                  <ShieldCheck className="w-6 h-6 text-orange-700" />
                  <h3 className="text-base font-extrabold text-stone-900">
                    {language === 'en' ? 'Priority for Needy Elders' : 'जरूरतमंद बुजुर्गों को प्राथमिकता'}
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    {language === 'en'
                      ? 'Economically weak, destitute, and needy senior citizens are prioritized for welfare assistance.'
                      : 'आर्थिक रूप से कमजोर एवं जरूरतमंद बुजुर्गों को प्राथमिकता के आधार पर सहायता प्रदान की जाएगी।'}
                  </p>
                </div>
              </div>

              {/* Trust Services List */}
              <div className="pt-4 border-t border-amber-100 space-y-4">
                <h3 className="text-lg font-extrabold text-stone-900">
                  {language === 'en'
                    ? 'Assistance & Care Services Managed by the Trust'
                    : 'संस्था द्वारा संचालित सहायता एवं सेवाएं'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {serviceKeys.map((key, idx) => {
                    const item = SENIOR_RESPECT_SERVICES_META[key];
                    return (
                      <div
                        key={key}
                        className="p-4 rounded-xl bg-white border border-stone-200 space-y-1.5"
                      >
                        <div className="text-xs font-mono font-bold text-orange-700">
                          0{idx + 1}.
                        </div>
                        <div className="text-sm font-extrabold text-stone-900">
                          {language === 'en' ? item.en : item.hi}
                        </div>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          {language === 'en' ? item.descEn : item.descHi}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mandatory Resource Availability Policy Notice */}
              <div className="p-5 rounded-xl bg-orange-50 border border-orange-200 space-y-1.5">
                <div className="text-sm font-extrabold text-orange-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-orange-700" />
                  <span>
                    {language === 'en' ? 'Important Assistance Policy' : 'आवश्यक सेवा नीति सूचना'}
                  </span>
                </div>
                <p className="text-sm text-stone-700 leading-relaxed">
                  {language === 'en'
                    ? 'Holding a Senior Citizen Respect Card does not automatically guarantee any service or monetary benefit. All welfare services are extended according to Trust eligibility verification and available resources.'
                    : 'इन सेवाओं का लाभ केवल कार्ड होने मात्र से स्वतः सुनिश्चित नहीं होता; सहायता संस्था की पात्रता जांच एवं उपलब्ध संसाधनों के अनुसार ही प्रदान की जाएगी।'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <div className="text-xs text-stone-600 flex items-center gap-2">
                  <Phone className="w-4 h-4 text-orange-700" />
                  <span>
                    {language === 'en' ? 'Trust Helpline:' : 'संस्था हेल्पलाइन:'}{' '}
                    <strong className="font-mono text-stone-900">+91 {settings.phone}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('apply')}
                  className="px-6 py-3 bg-orange-700 hover:bg-orange-800 text-white text-sm font-bold rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <span>
                    {language === 'en'
                      ? 'Apply for Senior Citizen Respect Card'
                      : 'बुजुर्ग सम्मान कार्ड हेतु आवेदन करें'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: BILINGUAL 15-FIELD REGISTRATION FORM                  */}
        {/* ============================================================ */}
        {activeTab === 'apply' && (
          <div className="bg-white border border-amber-200 rounded-2xl p-6 sm:p-8 shadow-xs">
            {submittedResult ? (
              <div className="max-w-2xl mx-auto text-center py-6 space-y-6">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-9 h-9" />
                </div>

                <div className="space-y-2">
                  <h2 className="text-2xl sm:text-3xl font-black text-stone-900">
                    {language === 'en'
                      ? 'Application Submitted Successfully!'
                      : 'आवेदन सफलतापूर्वक दर्ज हो गया है!'}
                  </h2>
                  <p className="text-sm text-stone-600">
                    {language === 'en'
                      ? `Thank you for registering ${submittedResult.fullName}. Please save your unique Application Number below.`
                      : `${submittedResult.fullName} जी का पंजीकरण सफलतापूर्वक प्राप्त हो गया है। कृपया नीचे दिया गया यूनिक आवेदन नंबर सुरक्षित रखें।`}
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-amber-50 border-2 border-amber-300 space-y-2">
                  <div className="text-xs font-bold text-orange-900">
                    {language === 'en' ? 'Unique Application Number' : 'आपका यूनिक आवेदन नंबर (Application Number)'}
                  </div>
                  <div className="text-2xl sm:text-3xl font-mono font-black text-orange-900 tabular-nums tracking-wide">
                    {submittedResult.applicationNumber}
                  </div>
                  <div className="text-xs text-stone-600 pt-1">
                    {language === 'en'
                      ? 'Status: Pending Admin Approval — Once approved by Luv Kush Seva Trust Admin, your Automatic Card Number and printable Digital Respect Card with QR Code will be unlocked.'
                      : 'स्थिति: एडमिन स्वीकृति प्रतीक्षारत — लव कुश सेवा ट्रस्ट के एडमिन द्वारा स्वीकृति मिलने के बाद आपका ऑटोमैटिक कार्ड नंबर एवं QR कोड वाला डिजिटल बुजुर्ग सम्मान कार्ड डाउनलोड के लिए उपलब्ध हो जाएगा।'}
                  </div>
                  <div className="pt-2">
                    {submittedResult.savedToCloud ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {language === 'en'
                          ? 'Saved to Trust Cloud — Visible on Admin Dashboard'
                          : 'क्लाउड में सुरक्षित — एडमिन डैशबोर्ड पर तुरंत उपलब्ध'}
                      </span>
                    ) : (
                      <div className="flex flex-col items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-200 text-amber-950 text-[11px] font-bold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {language === 'en'
                            ? 'Saved offline on this device — Tap below to sync to Admin Dashboard'
                            : 'नेटवर्क समस्या के कारण फोन में सेव हुआ — एडमिन में भेजने के लिए नीचे क्लिक करें'}
                        </span>
                        <button
                          type="button"
                          disabled={syncingLocalNow}
                          onClick={handleManualLocalSync}
                          className="px-4 py-1.5 bg-orange-700 hover:bg-orange-800 text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          {syncingLocalNow
                            ? language === 'en'
                              ? 'Syncing...'
                              : 'सिंक हो रहा है...'
                            : language === 'en'
                            ? 'Retry Cloud Sync'
                            : 'अभी क्लाउड में भेजें'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('download')}
                    className="px-6 py-3 bg-orange-700 hover:bg-orange-800 text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    {language === 'en' ? 'Track Status / Download Card' : 'आवेदन स्थिति व कार्ड देखें'}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-6 py-3 bg-stone-100 hover:bg-stone-200 text-stone-800 text-sm font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    {language === 'en' ? 'Register Another Senior Citizen' : 'अन्य बुजुर्ग का आवेदन भरें'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitRegistration} className="space-y-8">
                <div className="border-b border-amber-100 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-stone-900">
                      {language === 'en'
                        ? 'Senior Citizen Respect Card Registration Form'
                        : 'बुजुर्ग सम्मान कार्ड — ऑनलाइन पंजीकरण फॉर्म'}
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-600 mt-1">
                      {language === 'en'
                        ? 'Simple bilingual registration. All personal details are kept strictly confidential for authorized Trust administration only.'
                        : 'सरल हिंदी एवं अंग्रेजी पंजीकरण फॉर्म। आपकी सभी व्यक्तिगत जानकारी केवल संस्था के अधिकृत एडमिन के पास सुरक्षित रहेगी।'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('know-more')}
                    className="text-xs font-bold text-orange-800 hover:underline self-start sm:self-auto cursor-pointer whitespace-nowrap"
                  >
                    {language === 'en' ? 'Read Eligibility Policy →' : 'पात्रता एवं नीति पढ़ें →'}
                  </button>
                </div>

                {formError && (
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm font-semibold flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Section A: Personal Details (Fields 1–7) */}
                <div className="space-y-4">
                  <h3 className="text-sm font-extrabold text-orange-900 border-b border-amber-100 pb-2">
                    {language === 'en'
                      ? '01. Senior Citizen Personal Details'
                      : '01. वरिष्ठ नागरिक का व्यक्तिगत विवरण'}
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Field 1 */}
                    <div>
                      <label className="block text-xs font-bold text-stone-800 mb-1.5">
                        1. {language === 'en' ? 'Senior Citizen Full Name *' : 'बुजुर्ग का पूरा नाम (Full Name) *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={language === 'en' ? 'Enter full name' : 'उदा. श्री रामेश्वर प्रसाद'}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    {/* Field 2 */}
                    <div>
                      <label className="block text-xs font-bold text-stone-800 mb-1.5">
                        2. {language === 'en' ? 'Father / Husband / Spouse Name *' : 'पिता / पति / पत्नी का नाम *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={guardianName}
                        onChange={(e) => setGuardianName(e.target.value)}
                        placeholder={language === 'en' ? 'Father / Husband / Spouse name' : 'पिता / पति / पत्नी का पूरा नाम'}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    {/* Field 3 */}
                    <div>
                      <label className="block text-xs font-bold text-stone-800 mb-1.5">
                        3. {language === 'en' ? 'Date of Birth (DOB) *' : 'जन्मतिथि (Date of Birth) *'}
                      </label>
                      <input
                        type="date"
                        required
                        value={dob}
                        onChange={(e) => handleDobChange(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    {/* Field 4 & 5 */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1.5">
                          4. {language === 'en' ? 'Age (Years) *' : 'आयु (वर्ष) *'}
                        </label>
                        <input
                          type="number"
                          required
                          min={50}
                          max={125}
                          value={age}
                          onChange={(e) => setAge(e.target.value)}
                          placeholder="65"
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1.5">
                          5. {language === 'en' ? 'Gender *' : 'लिंग (Gender) *'}
                        </label>
                        <select
                          value={gender}
                          onChange={(e) => setGender(e.target.value as 'Male' | 'Female' | 'Other')}
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                        >
                          <option value="Male">{language === 'en' ? 'Male' : 'पुरुष (Male)'}</option>
                          <option value="Female">{language === 'en' ? 'Female' : 'महिला (Female)'}</option>
                          <option value="Other">{language === 'en' ? 'Other' : 'अन्य (Other)'}</option>
                        </select>
                      </div>
                    </div>

                    {/* Field 6 */}
                    <div>
                      <label className="block text-xs font-bold text-stone-800 mb-1.5">
                        6. {language === 'en' ? 'Mobile Number (10 digits) *' : 'मोबाइल नंबर (10 अंक) *'}
                      </label>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="9470XXXXXX"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono tabular-nums"
                      />
                    </div>

                    {/* Field 7 */}
                    <div>
                      <label className="block text-xs font-bold text-stone-800 mb-1.5">
                        7. {language === 'en' ? 'Alternate Contact Number (Optional)' : 'वैकल्पिक संपर्क नंबर (वैकल्पिक)'}
                      </label>
                      <input
                        type="tel"
                        maxLength={10}
                        value={alternateMobile}
                        onChange={(e) => setAlternateMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder={language === 'en' ? 'Optional 10-digit number' : 'वैकल्पिक मोबाइल नंबर'}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                {/* Section B: Address & Family Emergency Contact (Fields 8–12) */}
                <div className="space-y-4">
                  <h3 className="text-sm font-extrabold text-orange-900 border-b border-amber-100 pb-2">
                    {language === 'en'
                      ? '02. Address & Family Emergency Contact'
                      : '02. पता एवं परिवार / आपातकालीन संपर्क'}
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Field 8 */}
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-stone-800 mb-1.5">
                        8. {language === 'en' ? 'Complete Residential Address *' : 'पूरा पता (Complete Address) *'}
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder={
                          language === 'en'
                            ? 'Village / Mohalla, Post, Police Station, Landmark, Pin Code'
                            : 'ग्राम / मोहल्ला, पोस्ट, थाना, पिनकोड सहित पूरा पता लिखें'
                        }
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    {/* Field 9 */}
                    <div>
                      <label className="block text-xs font-bold text-stone-800 mb-1.5">
                        9. {language === 'en' ? 'Panchayat / Ward *' : 'पंचायत / वार्ड (Panchayat / Ward) *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={panchayatWard}
                        onChange={(e) => setPanchayatWard(e.target.value)}
                        placeholder={language === 'en' ? 'e.g. Ward 07 / Rajgir' : 'उदा. वार्ड संख्या 07 / पंचायत नाम'}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    {/* Field 10 */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1.5">
                          10a. {language === 'en' ? 'District *' : 'जिला (District) *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={district}
                          onChange={(e) => setDistrict(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1.5">
                          10b. {language === 'en' ? 'State *' : 'राज्य (State) *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={stateName}
                          onChange={(e) => setStateName(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                    </div>

                    {/* Field 11 */}
                    <div>
                      <label className="block text-xs font-bold text-stone-800 mb-1.5">
                        11.{' '}
                        {language === 'en'
                          ? 'Family / Caretaker Contact Person Name *'
                          : 'परिवार में संपर्क व्यक्ति का नाम (या परिचित/पड़ोसी) *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={familyContactName}
                        onChange={(e) => setFamilyContactName(e.target.value)}
                        placeholder={
                          language === 'en'
                            ? 'Family member, relative, or trusted neighbour'
                            : 'परिवार सदस्य, रिश्तेदार या विश्वसनीय परिचित का नाम'
                        }
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    {/* Field 12 */}
                    <div>
                      <label className="block text-xs font-bold text-stone-800 mb-1.5">
                        12. {language === 'en' ? 'Emergency Contact Number (10 digits) *' : 'आपातकालीन संपर्क नंबर (10 अंक) *'}
                      </label>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        value={emergencyContact}
                        onChange={(e) => setEmergencyContact(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="9835XXXXXX"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                {/* Section C: Photo, Optional ID Proof & Special Assistance (Fields 13–15) */}
                <div className="space-y-4">
                  <h3 className="text-sm font-extrabold text-orange-900 border-b border-amber-100 pb-2">
                    {language === 'en'
                      ? '03. Photo, Optional ID Proof & Special Assistance'
                      : '03. फोटो, पहचान प्रमाण एवं विशेष सहायता की आवश्यकता'}
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Field 13: Photo Upload */}
                    <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200 space-y-3">
                      <label className="block text-xs font-bold text-stone-800">
                        13. {language === 'en' ? 'Senior Citizen Passport Photo *' : 'बुजुर्ग की पासपोर्ट फोटो अपलोड *'}
                      </label>
                      <div className="flex items-center gap-4">
                        <div className="w-20 h-24 rounded-lg border border-amber-300 bg-white overflow-hidden shrink-0 flex items-center justify-center">
                          {photoUrl ? (
                            <img
                              src={photoUrl}
                              alt="Uploaded elder preview"
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <Upload className="w-6 h-6 text-amber-500" />
                          )}
                        </div>
                        <div className="space-y-2 flex-1 min-w-0">
                          <label className="inline-flex items-center gap-2 px-4 py-2 bg-orange-700 hover:bg-orange-800 text-white text-xs font-bold rounded-lg cursor-pointer transition-colors">
                            {uploadingPhoto ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Upload className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {photoUrl
                                ? language === 'en'
                                  ? 'Change Photo'
                                  : 'फोटो बदलें'
                                : language === 'en'
                                ? 'Upload Photo'
                                : 'फोटो चुनें'}
                            </span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={handlePhotoUpload}
                              className="hidden"
                            />
                          </label>
                          <p className="text-[11px] text-stone-600">
                            {language === 'en'
                              ? 'Clear front-facing JPG/PNG photo. Printed on the Digital Respect Card.'
                              : 'साफ सामने का चेहरा दिखने वाली JPG/PNG फोटो अपलोड करें।'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Field 14: Optional ID Proof */}
                    <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
                      <label className="block text-xs font-bold text-stone-800">
                        14. {language === 'en' ? 'Identity Proof (Optional)' : 'पहचान प्रमाण (वैकल्पिक / Optional)'}
                      </label>
                      <div className="space-y-2">
                        <label className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 text-xs font-bold rounded-lg cursor-pointer transition-colors">
                          {uploadingIdProof ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {idProofUrl
                              ? language === 'en'
                                ? 'Replace ID Proof'
                                : 'पहचान प्रमाण बदलें'
                              : language === 'en'
                              ? 'Upload Aadhaar / Voter ID (Optional)'
                              : 'आधार / वोटर आईडी चुनें (वैकल्पिक)'}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,application/pdf"
                            onChange={handleIdProofUpload}
                            className="hidden"
                          />
                        </label>
                        {idProofName && (
                          <div className="text-xs font-semibold text-emerald-700 truncate">
                            ✓ {idProofName}
                          </div>
                        )}
                        <p className="text-[11px] text-stone-500">
                          {language === 'en'
                            ? 'Stored securely. Visible only to authorized Trust Admin — never shown on card or QR code.'
                            : 'सुरक्षित स्टोरेज में रखा जाता है। केवल अधिकृत एडमिन देख सकते हैं — कार्ड या QR पर नहीं दिखेगा।'}
                        </p>
                      </div>
                    </div>

                    {/* Field 15: Special Assistance Needed */}
                    <div className="md:col-span-2 space-y-2">
                      <label className="block text-xs font-bold text-stone-800">
                        15.{' '}
                        {language === 'en'
                          ? 'Special Assistance Required (If any)'
                          : 'विशेष सहायता की आवश्यकता (यदि हो)'}
                      </label>
                      <div className="flex flex-wrap gap-2 pb-1">
                        {serviceKeys.map((key) => {
                          const label = language === 'en' ? SENIOR_RESPECT_SERVICES_META[key].en : SENIOR_RESPECT_SERVICES_META[key].hi;
                          const isSelected = specialAssistance.includes(label);
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => {
                                if (isSelected) {
                                  setSpecialAssistance((prev) =>
                                    prev
                                      .split(', ')
                                      .filter((item) => item !== label)
                                      .join(', ')
                                  );
                                } else {
                                  setSpecialAssistance((prev) => (prev ? `${prev}, ${label}` : label));
                                }
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-orange-700 text-white border-orange-700'
                                  : 'bg-amber-50/70 text-stone-700 border-amber-200 hover:bg-amber-100'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                      <textarea
                        rows={2}
                        value={specialAssistance}
                        onChange={(e) => setSpecialAssistance(e.target.value)}
                        placeholder={
                          language === 'en'
                            ? 'Describe any medical, food, clothing, or special care need (optional)...'
                            : 'यदि भोजन, वस्त्र, स्वास्थ्य या अन्य किसी विशेष सहायता की आवश्यकता हो तो यहाँ लिखें (वैकल्पिक)...'
                        }
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Declaration & Submit */}
                <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs text-stone-700 leading-relaxed">
                    <input
                      type="checkbox"
                      checked={declarationAccepted}
                      onChange={(e) => setDeclarationAccepted(e.target.checked)}
                      className="mt-0.5 rounded border-amber-400 text-orange-700 focus:ring-orange-500"
                    />
                    <span>
                      {language === 'en'
                        ? 'I confirm that all details provided above are accurate. I understand that holding the Senior Citizen Respect Card does not automatically guarantee any service; assistance is provided per Luv Kush Seva Trust eligibility and available resources.'
                        : 'मैं प्रमाणित करता/करती हूँ कि ऊपर दी गई सभी जानकारी सत्य है। मैं समझता/समझती हूँ कि कार्ड होने मात्र से किसी सेवा का लाभ स्वतः सुनिश्चित नहीं होता; सहायता संस्था की पात्रता एवं उपलब्ध संसाधनों के अनुसार दी जाएगी।'}
                    </span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <p className="text-xs text-stone-500">
                    {language === 'en'
                      ? 'Free Registration · Duplicate applications are automatically prevented'
                      : 'निःशुल्क पंजीकरण · डुप्लीकेट आवेदन स्वतः रोके जाते हैं'}
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-7 py-3.5 bg-orange-700 hover:bg-orange-800 disabled:opacity-60 text-white text-sm font-bold rounded-xl shadow-sm transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{language === 'en' ? 'Submitting...' : 'आवेदन जमा हो रहा है...'}</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {language === 'en'
                            ? 'Submit Respect Card Application'
                            : 'बुजुर्ग सम्मान कार्ड आवेदन जमा करें'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: CHECK STATUS & DOWNLOAD APPROVED DIGITAL CARD         */}
        {/* ============================================================ */}
        {activeTab === 'download' && (
          <div className="space-y-6">
            <div className="bg-white border border-amber-200 rounded-2xl p-6 sm:p-8 space-y-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-stone-900">
                  {language === 'en'
                    ? 'Check Application Status & Download Digital Card'
                    : 'आवेदन स्थिति जांचें एवं बुजुर्ग सम्मान कार्ड डाउनलोड करें'}
                </h2>
                <p className="text-xs sm:text-sm text-stone-600 mt-1">
                  {language === 'en'
                    ? 'Enter your Application Number, Card Number, or 10-digit Mobile Number along with Date of Birth.'
                    : 'अपना आवेदन नंबर, कार्ड नंबर या 10 अंकों का मोबाइल नंबर और जन्मतिथि दर्ज करें।'}
                </p>
              </div>

              <form onSubmit={handleLookupCard} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-5">
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    {language === 'en'
                      ? 'Application No. / Card No. / Mobile *'
                      : 'आवेदन नंबर / कार्ड नंबर / मोबाइल नंबर *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={lookupQuery}
                    onChange={(e) => setLookupQuery(e.target.value)}
                    placeholder="LKST-SRC-2026-0001 / Mobile"
                    className="w-full px-3.5 py-2.5 text-sm border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    {language === 'en' ? 'Date of Birth (Verification) *' : 'जन्मतिथि (सत्यापन हेतु) *'}
                  </label>
                  <input
                    type="date"
                    required
                    value={lookupDob}
                    onChange={(e) => setLookupDob(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div className="md:col-span-3">
                  <button
                    type="submit"
                    disabled={lookupBusy}
                    className="w-full py-2.5 px-4 bg-orange-700 hover:bg-orange-800 disabled:opacity-60 text-white text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {lookupBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Search className="w-4 h-4" />
                    )}
                    <span>{language === 'en' ? 'Search Card' : 'कार्ड खोजें'}</span>
                  </button>
                </div>
              </form>

              {lookupSearched && !lookupRecord && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
                  {language === 'en'
                    ? 'No matching application found. Please verify your Application/Card/Mobile Number and Date of Birth.'
                    : 'कोई मेल खाता आवेदन नहीं मिला। कृपया अपना आवेदन/कार्ड/मोबाइल नंबर और जन्मतिथि जांचें।'}
                </div>
              )}

              {lookupRecord && lookupRecord.status === 'Pending' && (
                <div className="p-5 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-3">
                  <Clock className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="text-base font-extrabold text-stone-900">
                      {lookupRecord.fullName} — {language === 'en' ? 'Pending Admin Approval' : 'एडमिन स्वीकृति प्रतीक्षारत'}
                    </div>
                    <div className="text-xs text-stone-600 font-mono">
                      Application No: {lookupRecord.applicationNumber}
                    </div>
                    <p className="text-sm text-stone-700 pt-1">
                      {language === 'en'
                        ? 'Your application has been received and is under verification by Luv Kush Seva Trust Admin. Once approved, your Digital Respect Card will appear here for download.'
                        : 'आपका आवेदन प्राप्त हो गया है और लव कुश सेवा ट्रस्ट एडमिन द्वारा समीक्षाधीन है। स्वीकृति मिलते ही आपका डिजिटल बुजुर्ग सम्मान कार्ड यहाँ डाउनलोड के लिए उपलब्ध हो जाएगा।'}
                    </p>
                  </div>
                </div>
              )}

              {lookupRecord && lookupRecord.status === 'Rejected' && (
                <div className="p-5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3">
                  <XCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="text-base font-extrabold text-red-900">
                      {lookupRecord.fullName} — {language === 'en' ? 'Application Not Approved' : 'आवेदन अस्वीकृत'}
                    </div>
                    <div className="text-xs text-red-700 font-mono">
                      Application No: {lookupRecord.applicationNumber}
                    </div>
                    {lookupRecord.rejectionReason && (
                      <p className="text-sm text-red-800 pt-1">
                        {language === 'en' ? 'Reason:' : 'कारण:'} {lookupRecord.rejectionReason}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {lookupRecord && lookupRecord.status === 'Approved' && (
                <div className="pt-4 border-t border-amber-100 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      <span>
                        {language === 'en'
                          ? 'Approved! Your Official Senior Citizen Respect Card is ready.'
                          : 'स्वीकृत! आपका आधिकारिक डिजिटल बुजुर्ग सम्मान कार्ड तैयार है।'}
                      </span>
                    </div>
                    <span className="text-xs font-mono font-bold text-orange-900 tabular-nums">
                      {lookupRecord.cardNumber}
                    </span>
                  </div>

                  <SeniorRespectDigitalCard
                    card={lookupRecord}
                    settings={settings}
                    language={language}
                    showActions={true}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: PUBLIC ZERO-PII QR CODE & CARD VALIDITY VERIFICATION  */}
        {/* ============================================================ */}
        {activeTab === 'verify' && (
          <div className="bg-white border border-amber-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-black text-stone-900">
                {language === 'en'
                  ? 'QR Code & Respect Card Authenticity Verification'
                  : 'QR कोड एवं बुजुर्ग सम्मान कार्ड वैधता जांच'}
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                {language === 'en'
                  ? 'Verify whether a Senior Citizen Respect Card was genuinely issued by Luv Kush Seva Trust. For privacy protection, personal details (phone, address, ID proof) are never exposed.'
                  : 'जांचें कि बुजुर्ग सम्मान कार्ड लव कुश सेवा ट्रस्ट द्वारा आधिकारिक रूप से जारी और वैध है या नहीं। गोपनीयता सुरक्षा हेतु मोबाइल नंबर, पता या पहचान प्रमाण सार्वजनिक रूप से नहीं दिखाया जाता।'}
              </p>
            </div>

            <form onSubmit={handleVerifySubmit} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                required
                value={verifyCodeInput}
                onChange={(e) => setVerifyCodeInput(e.target.value)}
                placeholder={
                  language === 'en'
                    ? 'Enter Card Number (e.g. LKST-SRC-2026-0001)'
                    : 'कार्ड नंबर दर्ज करें (उदा. LKST-SRC-2026-0001)'
                }
                className="flex-1 px-4 py-3 text-sm border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono"
              />
              <button
                type="submit"
                disabled={verifyBusy}
                className="px-6 py-3 bg-orange-700 hover:bg-orange-800 disabled:opacity-60 text-white text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                {verifyBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>{language === 'en' ? 'Verify Card' : 'वैधता जांचें'}</span>
              </button>
            </form>

            {verifyResult && (
              <div
                className={`p-6 rounded-2xl border ${
                  verifyResult.valid
                    ? 'bg-emerald-50/70 border-emerald-300'
                    : verifyResult.found
                    ? 'bg-amber-50 border-amber-300'
                    : 'bg-red-50 border-red-200'
                }`}
              >
                {verifyResult.valid ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
                      <div>
                        <div className="text-lg font-black text-emerald-900">
                          {language === 'en'
                            ? 'VALID & VERIFIED RESPECT CARD'
                            : 'वैध एवं सत्यापित बुजुर्ग सम्मान कार्ड'}
                        </div>
                        <div className="text-xs text-emerald-800">
                          {verifyResult.trustName || 'Luv Kush Seva Trust, Rajgir, Bihar'}
                        </div>
                      </div>
                    </div>

                    <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-emerald-200 text-sm">
                      <div>
                        <dt className="text-xs text-stone-500">
                          {language === 'en' ? 'Card Holder Name' : 'कार्डधारक का नाम'}
                        </dt>
                        <dd className="font-extrabold text-stone-900 mt-0.5">{verifyResult.fullName}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-stone-500">
                          {language === 'en' ? 'Card Number' : 'कार्ड नंबर'}
                        </dt>
                        <dd className="font-mono font-extrabold text-orange-900 mt-0.5 tabular-nums">
                          {verifyResult.cardNumber}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-stone-500">
                          {language === 'en' ? 'Issue Date' : 'जारी करने की तिथि'}
                        </dt>
                        <dd className="font-mono font-bold text-stone-900 mt-0.5 tabular-nums">
                          {verifyResult.issueDate || '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-stone-500">
                          {language === 'en' ? 'Issuing Authority' : 'जारीकर्ता संस्थापक'}
                        </dt>
                        <dd className="font-bold text-stone-900 mt-0.5">
                          {verifyResult.founderName || 'Satyendra Kumar'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                ) : verifyResult.found ? (
                  <div className="flex items-start gap-3">
                    <Clock className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-base font-extrabold text-stone-900">
                        {verifyResult.fullName} — {language === 'en' ? `Status: ${verifyResult.status}` : `स्थिति: ${verifyResult.status === 'Pending' ? 'प्रतीक्षारत' : 'अस्वीकृत'}`}
                      </div>
                      <p className="text-xs text-stone-700 mt-1">
                        {language === 'en'
                          ? 'This application exists in Trust records but has not been issued an active Respect Card yet.'
                          : 'यह आवेदन संस्था के रिकॉर्ड में दर्ज है, परंतु अभी सक्रिय बुजुर्ग सम्मान कार्ड जारी नहीं हुआ है।'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    <XCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-base font-extrabold text-red-900">
                        {language === 'en' ? 'Record Not Found / Invalid Card' : 'कार्ड अमान्य / रिकॉर्ड नहीं मिला'}
                      </div>
                      <p className="text-xs text-red-800 mt-1">
                        {language === 'en'
                          ? 'No Senior Citizen Respect Card matches the entered code. Please check the number and try again.'
                          : 'दर्ज किए गए नंबर से कोई बुजुर्ग सम्मान कार्ड मेल नहीं खाया। कृपया सही कार्ड नंबर जांचें।'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
