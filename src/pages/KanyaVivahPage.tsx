import React, { useState } from 'react';
import { useTrust } from '../context/TrustContext';
import { ServiceApplication, KanyaVivahDocs, KanyaVivahDocumentChecklist } from '../types';
import { SafeImage } from '../components/SafeImage';
import {
  PrintableKanyaVivahForm,
  KANYA_VIVAH_ASSISTANCE_OPTIONS,
  KANYA_VIVAH_DOCUMENT_ITEMS,
} from '../components/PrintableKanyaVivahForm';
import { TRUST_EMBLEM_LOGO } from '../assets';
import { compressImageFile } from '../utils/imageCompressor';
import {
  Heart,
  CheckCircle,
  Printer,
  Upload,
  X,
  AlertCircle,
  FileText,
  ArrowLeft,
  ShieldCheck,
  Loader2,
  Phone,
  Sparkles,
} from 'lucide-react';

function calculateAgeFromDob(dobStr: string): string {
  if (!dobStr) return '';
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return '';
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age >= 0 ? String(age) : '';
}

export const KanyaVivahPage: React.FC = () => {
  const { settings, submitKanyaVivahApplication, setCurrentPage, language } = useTrust();

  const todayIso = new Date().toISOString().split('T')[0];

  // Section 1: Applicant (Parent/Guardian)
  const [applicationDate, setApplicationDate] = useState(todayIso);
  const [applicantName, setApplicantName] = useState('');
  const [fatherOrHusbandName, setFatherOrHusbandName] = useState('');
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState('नालंदा');
  const [stateName, setStateName] = useState('बिहार');
  const [pinCode, setPinCode] = useState('803116');
  const [mobile, setMobile] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [annualIncome, setAnnualIncome] = useState('');
  const [occupation, setOccupation] = useState('');

  // Section 2: Bride
  const [brideName, setBrideName] = useState('');
  const [brideAadhaar, setBrideAadhaar] = useState('');
  const [brideDob, setBrideDob] = useState('');
  const [brideAge, setBrideAge] = useState('');

  // Section 3: Groom & Wedding
  const [groomName, setGroomName] = useState('');
  const [groomDob, setGroomDob] = useState('');
  const [groomAge, setGroomAge] = useState('');
  const [groomFatherName, setGroomFatherName] = useState('');
  const [weddingDate, setWeddingDate] = useState('');
  const [groomAddress, setGroomAddress] = useState('');
  const [weddingVenue, setWeddingVenue] = useState('');

  // Section 4: Assistance Type
  const [assistanceTypes, setAssistanceTypes] = useState<string[]>([]);

  // Section 5: Document Checklist + Optional Compressed Uploads
  const [documentChecklist, setDocumentChecklist] = useState<KanyaVivahDocumentChecklist>({
    brideGroomId: true,
    applicantIncomeRation: true,
    weddingCardOrCertificate: false,
    bankPassbook: false,
  });
  const [docs, setDocs] = useState<KanyaVivahDocs>({});
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  // Declaration & Signature
  const [declarationAccepted, setDeclarationAccepted] = useState(false);
  const [applicantSignatureText, setApplicantSignatureText] = useState('');

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedApp, setSubmittedApp] = useState<ServiceApplication | null>(null);
  const [savedToCloud, setSavedToCloud] = useState(false);

  const toggleAssistance = (option: string) => {
    setAssistanceTypes((prev) =>
      prev.includes(option) ? prev.filter((item) => item !== option) : [...prev, option]
    );
  };

  const handleBrideDobChange = (val: string) => {
    setBrideDob(val);
    const computed = calculateAgeFromDob(val);
    if (computed) setBrideAge(computed);
  };

  const handleGroomDobChange = (val: string) => {
    setGroomDob(val);
    const computed = calculateAgeFromDob(val);
    if (computed) setGroomAge(computed);
  };

  const handleDocUpload = async (
    field: keyof KanyaVivahDocs,
    e: React.ChangeEvent<HTMLInputElement>,
    checklistKey?: keyof KanyaVivahDocumentChecklist
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('कृपया दस्तावेज / हस्ताक्षर के लिए केवल फोटो (JPG/PNG) अपलोड करें।');
      return;
    }
    setErrorMsg(null);
    setUploadingKey(field);
    try {
      const compressed = await compressImageFile(file, 800, 600, 0.72, 75 * 1024);
      if (compressed) {
        setDocs((prev) => ({ ...prev, [field]: compressed }));
        if (checklistKey) {
          setDocumentChecklist((prev) => ({ ...prev, [checklistKey]: true }));
        }
      }
    } catch {
      setErrorMsg('फाइल अपलोड करने में समस्या आई। कृपया पुनः प्रयास करें।');
    } finally {
      setUploadingKey(null);
      e.target.value = '';
    }
  };

  const removeDoc = (field: keyof KanyaVivahDocs) => {
    setDocs((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanMobile = mobile.replace(/\D/g, '');
    if (cleanMobile.length !== 10) {
      setErrorMsg('कृपया सही 10 अंकों का मोबाइल नंबर दर्ज करें।');
      return;
    }

    const cleanApplicantAadhaar = aadhaarNumber.replace(/\D/g, '');
    if (cleanApplicantAadhaar && cleanApplicantAadhaar.length !== 12) {
      setErrorMsg('आवेदक का आधार नंबर 12 अंकों का होना चाहिए।');
      return;
    }

    const cleanBrideAadhaar = brideAadhaar.replace(/\D/g, '');
    if (cleanBrideAadhaar && cleanBrideAadhaar.length !== 12) {
      setErrorMsg('वधू का आधार नंबर 12 अंकों का होना चाहिए।');
      return;
    }

    const parsedBrideAge = Number(brideAge);
    if (Number.isNaN(parsedBrideAge) || parsedBrideAge < 18) {
      setErrorMsg('कानूनी नियमानुसार वधू (लड़की) की न्यूनतम आयु 18 वर्ष होनी अनिवार्य है।');
      return;
    }

    const parsedGroomAge = Number(groomAge);
    if (Number.isNaN(parsedGroomAge) || parsedGroomAge < 21) {
      setErrorMsg('कानूनी नियमानुसार वर (लड़का) की न्यूनतम आयु 21 वर्ष होनी अनिवार्य है।');
      return;
    }

    if (assistanceTypes.length === 0) {
      setErrorMsg('कृपया सेक्शन 4 में कम से कम एक आवश्यक सहायता का प्रकार चुनें।');
      return;
    }

    if (!declarationAccepted) {
      setErrorMsg('कृपया आवेदन जमा करने से पहले घोषणा (Declaration) पर सहमति का निशान लगाएं।');
      return;
    }

    setSubmitting(true);
    try {
      const { application, savedToCloud: cloudOk } = await submitKanyaVivahApplication({
        serviceCategory: 'kanya_vivah',
        serviceTitleHi: 'कन्या विवाह सहायता',
        fullName: applicantName.trim(),
        fatherOrHusbandName: fatherOrHusbandName.trim(),
        motherName: '',
        dob: brideDob || applicationDate,
        gender: 'Female',
        mobile: cleanMobile,
        address: address.trim(),
        village: '',
        district: district.trim() || 'नालंदा',
        state: stateName.trim() || 'बिहार',
        pinCode: pinCode.trim() || '803116',
        aadhaarNumber: cleanApplicantAadhaar,
        description: `वधू: ${brideName.trim()} (${parsedBrideAge} वर्ष) | वर: ${groomName.trim()} (${parsedGroomAge} वर्ष) | विवाह तिथि: ${weddingDate} | सहायता: ${assistanceTypes.join(', ')}`,
        emergencyContact: cleanMobile,
        kanyaVivah: {
          applicationDate,
          annualIncome: annualIncome.trim(),
          occupation: occupation.trim(),
          brideName: brideName.trim(),
          brideAadhaar: cleanBrideAadhaar,
          brideDob,
          brideAge: String(parsedBrideAge),
          groomName: groomName.trim(),
          groomDob,
          groomAge: String(parsedGroomAge),
          groomFatherName: groomFatherName.trim(),
          weddingDate,
          groomAddress: groomAddress.trim(),
          weddingVenue: weddingVenue.trim(),
          assistanceTypes,
          documentChecklist,
          declarationAccepted,
          applicantSignatureText: applicantSignatureText.trim() || applicantName.trim(),
        },
        kanyaVivahDocs: Object.keys(docs).length > 0 ? docs : undefined,
      });

      setSubmittedApp(application);
      setSavedToCloud(cloudOk);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setErrorMsg('आवेदन जमा करते समय त्रुटि आई। कृपया पुनः प्रयास करें।');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmittedApp(null);
    setApplicantName('');
    setFatherOrHusbandName('');
    setAddress('');
    setMobile('');
    setAadhaarNumber('');
    setAnnualIncome('');
    setOccupation('');
    setBrideName('');
    setBrideAadhaar('');
    setBrideDob('');
    setBrideAge('');
    setGroomName('');
    setGroomDob('');
    setGroomAge('');
    setGroomFatherName('');
    setWeddingDate('');
    setGroomAddress('');
    setWeddingVenue('');
    setAssistanceTypes([]);
    setDocs({});
    setDeclarationAccepted(false);
    setApplicantSignatureText('');
    setErrorMsg(null);
  };

  if (submittedApp) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Confirmation Banner (hidden on print) */}
        <div className="no-print bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-6 text-center space-y-3 shadow-sm">
          <div className="w-14 h-14 bg-emerald-600 text-white rounded-full flex items-center justify-center mx-auto shadow-md">
            <CheckCircle className="w-8 h-8" />
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-emerald-950">
            कन्या विवाह सहायता आवेदन सफलतापूर्वक दर्ज हो गया है!
          </h1>
          <p className="text-xs sm:text-sm text-emerald-800 max-w-2xl mx-auto">
            आपका आवेदन क्रमांक{' '}
            <strong className="font-mono bg-white px-2.5 py-0.5 rounded border border-emerald-300 text-rose-900">
              {submittedApp.id}
            </strong>{' '}
            {savedToCloud
              ? 'ट्रस्ट के आधिकारिक रिकॉर्ड (Supabase) और एडमिन पैनल में सुरक्षित रूप से सेव हो गया है।'
              : 'सुरक्षित रूप से दर्ज हो गया है। कृपया इसे प्रिंट कर लें।'}
          </p>
          <p className="text-xs text-slate-600">
            ट्रस्ट कार्यालय द्वारा दस्तावेजों के सत्यापन के बाद आपसे मोबाइल नंबर <strong>{submittedApp.mobile}</strong> पर संपर्क किया जाएगा।
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-5 py-2.5 bg-rose-700 hover:bg-rose-800 text-white font-bold text-xs sm:text-sm rounded-xl shadow flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>भरा हुआ फॉर्म प्रिंट / PDF सेव करें</span>
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs sm:text-sm rounded-xl cursor-pointer"
            >
              नया आवेदन भरें
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage('home')}
              className="px-5 py-2.5 bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs sm:text-sm rounded-xl cursor-pointer"
            >
              मुख्य पृष्ठ पर जाएं
            </button>
          </div>
        </div>

        {/* Exact Printable Official Form Copy */}
        <PrintableKanyaVivahForm
          application={submittedApp}
          logoUrl={settings.logoUrl}
        />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setCurrentPage('home')}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-700 hover:text-rose-700 bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{language === 'en' ? 'Back to Home' : 'मुख्य पृष्ठ पर लौटें'}</span>
        </button>
      </div>

      {/* Main Official Form Container matching PDF */}
      <div className="bg-white rounded-3xl shadow-xl border-2 border-rose-900/20 overflow-hidden">
        {/* Authentic Trust Header Banner */}
        <div className="bg-gradient-to-r from-rose-900 via-red-800 to-rose-900 text-white px-5 sm:px-8 py-6 text-center space-y-2 border-b-4 border-amber-400">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <div className="w-14 h-14 rounded-full bg-white border-2 border-amber-300 p-1 shadow-lg overflow-hidden shrink-0">
              <SafeImage
                src={settings.logoUrl || TRUST_EMBLEM_LOGO}
                alt="Luv Kush Seva Trust Emblem"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-wide text-white">
                लव कुश सेवा ट्रस्ट (LUV KUSH SEVA TRUST)
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-amber-200">
                बिहार सरकार सामाजिक न्यास पंजीकृत | न्यास पंजीकरण संख्या: BR/2026/1161821
              </p>
            </div>
          </div>
          <p className="text-xs text-rose-100">
            कार्यालय: राइसपर, क्रिकेट स्टेडियम के पास, राजगीर – 803116, नालंदा, बिहार
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-amber-200 font-semibold">
            <span className="inline-flex items-center gap-1">
              <Phone className="w-3.5 h-3.5" /> हेल्पलाइन: 9470635412
            </span>
            <span>|</span>
            <span>ईमेल: luvkushsevatrust@gmail.com</span>
          </div>
        </div>

        {/* Form Title Bar */}
        <div className="bg-amber-50 border-b border-amber-200 px-5 sm:px-8 py-4 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-800 text-white text-sm sm:text-base font-extrabold shadow-xs">
            <Heart className="w-4 h-4 fill-amber-300 text-amber-300" />
            <span>कन्या विवाह सहायता हेतु आवेदन पत्र</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-8 space-y-7">
          {/* Top Serial & Date + Official Salutation */}
          <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 text-xs sm:text-sm">
              <div className="font-bold text-slate-700">
                आवेदन क्रमांक:{' '}
                <span className="font-mono text-rose-800 bg-rose-50 px-2.5 py-1 rounded border border-rose-200">
                  सबमिट करने पर स्वतः जारी होगा (LKST-KV-2026-XXXX)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label className="font-bold text-slate-700">दिनांक:</label>
                <input
                  type="date"
                  required
                  value={applicationDate}
                  onChange={(e) => setApplicationDate(e.target.value)}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs sm:text-sm bg-white font-mono"
                />
              </div>
            </div>

            <div className="text-xs sm:text-sm text-slate-800 space-y-1.5 leading-relaxed">
              <p className="font-bold">सेवा में, अध्यक्ष / सचिव, लव कुश सेवा ट्रस्ट, राजगीर (नालंदा, बिहार)</p>
              <p className="font-bold text-rose-900">
                विषय: आर्थिक रूप से कमजोर कन्या के विवाह में सहयोग हेतु आवेदन।
              </p>
              <p className="text-slate-700">
                महोदय, सविनय निवेदन है कि मैं अपनी पुत्री/बहन के विवाह के लिए आर्थिक एवं सामग्री सहायता प्राप्त करना चाहता/चाहती हूँ। हमारी पारिवारिक आर्थिक स्थिति अत्यंत कमजोर है, जिस कारण हम विवाह का खर्च उठाने में असमर्थ हैं। विवरण निम्नलिखित है:
              </p>
            </div>
          </div>

          {/* Inline Error Banner */}
          {errorMsg && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs sm:text-sm font-semibold flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* SECTION 1: Applicant Details */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b-2 border-rose-200">
              <span className="w-7 h-7 rounded-lg bg-rose-800 text-white font-black text-sm flex items-center justify-center shrink-0">
                1
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-rose-950">
                आवेदक (माता / पिता / अभिभावक) का विवरण
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  पूरा नाम <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="आवेदक का पूरा नाम लिखें"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  पिता / पति का नाम <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fatherOrHusbandName}
                  onChange={(e) => setFatherOrHusbandName(e.target.value)}
                  placeholder="पिता या पति का पूरा नाम"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  पूरा पता (ग्राम, पोस्ट, थाना, प्रखंड, जिला, पिनकोड) <span className="text-red-600">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="अपना संपूर्ण आवासीय पता लिखें..."
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  जिला
                </label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">राज्य</label>
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">पिनकोड</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-rose-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  मोबाइल नंबर (10 अंक) <span className="text-red-600">*</span>
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="उदा. 9876543210"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  आधार नंबर (12 अंक) <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={12}
                  value={aadhaarNumber}
                  onChange={(e) => setAadhaarNumber(e.target.value.replace(/\D/g, ''))}
                  placeholder="12 अंकों का आधार नंबर"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  वार्षिक आय (₹) <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={annualIncome}
                  onChange={(e) => setAnnualIncome(e.target.value)}
                  placeholder="उदा. 60,000"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  व्यवसाय <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  placeholder="उदा. मजदूरी / कृषि / निजी कार्य"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* SECTION 2: Bride Details */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b-2 border-rose-200">
              <span className="w-7 h-7 rounded-lg bg-rose-800 text-white font-black text-sm flex items-center justify-center shrink-0">
                2
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-rose-950">
                वधू (लड़की) का विवरण
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  वधू का नाम <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={brideName}
                  onChange={(e) => setBrideName(e.target.value)}
                  placeholder="वधू का पूरा नाम लिखें"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  आधार नंबर (12 अंक) <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={12}
                  value={brideAadhaar}
                  onChange={(e) => setBrideAadhaar(e.target.value.replace(/\D/g, ''))}
                  placeholder="वधू का 12 अंकों का आधार नंबर"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  जन्म तिथि <span className="text-red-600">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={brideDob}
                  onChange={(e) => handleBrideDobChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  आयु (न्यूनतम 18 वर्ष) <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={18}
                  max={60}
                  value={brideAge}
                  onChange={(e) => setBrideAge(e.target.value)}
                  placeholder="न्यूनतम 18 वर्ष"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* SECTION 3: Groom & Wedding Details */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b-2 border-rose-200">
              <span className="w-7 h-7 rounded-lg bg-rose-800 text-white font-black text-sm flex items-center justify-center shrink-0">
                3
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-rose-950">
                वर (लड़का) का विवरण एवं विवाह की जानकारी
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  वर का नाम <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={groomName}
                  onChange={(e) => setGroomName(e.target.value)}
                  placeholder="वर का पूरा नाम लिखें"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  आयु (न्यूनतम 21 वर्ष) <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={21}
                  max={65}
                  value={groomAge}
                  onChange={(e) => setGroomAge(e.target.value)}
                  placeholder="न्यूनतम 21 वर्ष"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  वर के पिता का नाम <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={groomFatherName}
                  onChange={(e) => setGroomFatherName(e.target.value)}
                  placeholder="वर के पिता का पूरा नाम"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  वर की जन्म तिथि <span className="text-red-600">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={groomDob}
                  onChange={(e) => handleGroomDobChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  वर का पता <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={groomAddress}
                  onChange={(e) => setGroomAddress(e.target.value)}
                  placeholder="वर का ग्राम, पोस्ट, जिला आदि"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-rose-900 mb-1">
                  विवाह / निकाह तिथि <span className="text-red-600">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={weddingDate}
                  onChange={(e) => setWeddingDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 border-2 border-rose-300 bg-rose-50/40 rounded-xl text-sm font-mono font-semibold focus:ring-2 focus:ring-rose-500 focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  विवाह का स्थान <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={weddingVenue}
                  onChange={(e) => setWeddingVenue(e.target.value)}
                  placeholder="जहाँ विवाह संपन्न होना है"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* SECTION 4: Assistance Type */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b-2 border-rose-200">
              <span className="w-7 h-7 rounded-lg bg-rose-800 text-white font-black text-sm flex items-center justify-center shrink-0">
                4
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-rose-950">
                आवश्यक सहायता का प्रकार (सही का निशान लगाएं) <span className="text-red-600">*</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {KANYA_VIVAH_ASSISTANCE_OPTIONS.map((option) => {
                const isSelected = assistanceTypes.includes(option);
                return (
                  <label
                    key={option}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-rose-50 border-rose-600 text-rose-950 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-rose-300 text-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleAssistance(option)}
                      className="w-4 h-4 accent-rose-700 rounded cursor-pointer"
                    />
                    <span className="text-sm font-bold">{option}</span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* SECTION 5: Attached Documents Checklist + Optional Upload */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b-2 border-rose-200">
              <span className="w-7 h-7 rounded-lg bg-rose-800 text-white font-black text-sm flex items-center justify-center shrink-0">
                5
              </span>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-rose-950">
                  संलग्न दस्तावेज (फोटोकॉपी जमा करें / ऑनलाइन फोटो अपलोड करें)
                </h2>
                <p className="text-[11px] text-slate-500">
                  आप नीचे चेकबॉक्स चुनकर दस्तावेजों की फोटो (वैकल्पिक, ऑटो-कंप्रेस्ड) सीधे अपलोड कर सकते हैं या कार्यालय में फोटोकॉपी जमा कर सकते हैं।
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {KANYA_VIVAH_DOCUMENT_ITEMS.map((item, idx) => {
                const checked = documentChecklist[item.key];
                const uploadedUrl = docs[item.docKey];
                const isUploading = uploadingKey === item.docKey;

                return (
                  <div
                    key={item.key}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <label className="flex items-start gap-3 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setDocumentChecklist((prev) => ({
                            ...prev,
                            [item.key]: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 mt-1 accent-emerald-700 rounded cursor-pointer shrink-0"
                      />
                      <span className="text-xs sm:text-sm font-semibold text-slate-800 leading-snug">
                        {idx + 1}. {item.label}
                      </span>
                    </label>

                    <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
                      {uploadedUrl ? (
                        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-300 px-2.5 py-1 rounded-lg">
                          <img
                            src={uploadedUrl}
                            alt={item.label}
                            className="w-8 h-8 object-cover rounded border border-emerald-200"
                          />
                          <span className="text-[11px] font-bold text-emerald-800">संलग्न ✓</span>
                          <button
                            type="button"
                            onClick={() => removeDoc(item.docKey)}
                            className="p-1 text-red-600 hover:bg-red-100 rounded cursor-pointer"
                            title="हटाएं"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-rose-50 border border-slate-300 hover:border-rose-400 text-slate-700 text-xs font-bold rounded-lg cursor-pointer transition-colors">
                          {isUploading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-700" />
                          ) : (
                            <Upload className="w-3.5 h-3.5 text-rose-700" />
                          )}
                          <span>{isUploading ? 'अपलोड हो रहा...' : 'फोटो अपलोड (वैकल्पिक)'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleDocUpload(item.docKey, e, item.key)}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Declaration & Applicant Signature */}
          <section className="bg-amber-50/70 border-2 border-amber-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={declarationAccepted}
                onChange={(e) => setDeclarationAccepted(e.target.checked)}
                className="w-4 h-4 mt-1 accent-rose-800 rounded cursor-pointer shrink-0"
              />
              <span className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                <strong>घोषणा:</strong> मैं घोषणा करता/करती हूँ कि ऊपर दी गई सभी जानकारी सत्य है तथा वर और वधू दोनों विवाह की कानूनी आयु (क्रमशः 21 वर्ष व 18 वर्ष) पूरी करते हैं।
              </span>
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-amber-200/80">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  आवेदक के हस्ताक्षर (पूरा नाम लिखें) <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={applicantSignatureText}
                  onChange={(e) => setApplicantSignatureText(e.target.value)}
                  placeholder="आवेदक का नाम (डिजिटल हस्ताक्षर)"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  हस्ताक्षर / अंगूठे के निशान की फोटो (वैकल्पिक)
                </label>
                <div className="flex items-center gap-2">
                  {docs.signatureUrl ? (
                    <div className="flex items-center gap-2 bg-white border border-emerald-300 px-3 py-1.5 rounded-xl">
                      <img
                        src={docs.signatureUrl}
                        alt="Signature"
                        className="h-8 object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => removeDoc('signatureUrl')}
                        className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-rose-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 cursor-pointer">
                      <Upload className="w-4 h-4 text-rose-700" />
                      <span>हस्ताक्षर फोटो चुनें</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleDocUpload('signatureUrl', e)}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Office Use Preview Info Note */}
          <div className="p-3.5 bg-slate-100 rounded-xl border border-dashed border-slate-400 text-xs text-slate-600 flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-slate-700 shrink-0" />
            <span>
              <strong>केवल ट्रस्ट कार्यालय के उपयोग हेतु:</strong> आवेदन जमा होने के बाद सत्यापनकर्ता की टिप्पणी एवं स्वीकृत सहायता का विवरण ट्रस्ट एडमिन पैनल द्वारा अद्यतन किया जाएगा।
            </span>
          </div>

          {/* Submit CTA */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
              <span>निःशुल्क आवेदन — आपका डेटा सीधे ट्रस्ट के आधिकारिक रिकॉर्ड में सुरक्षित रहेगा।</span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-rose-700 via-red-700 to-rose-800 hover:from-rose-800 hover:to-red-900 disabled:opacity-60 text-white font-black text-sm sm:text-base rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>आवेदन सेव हो रहा है...</span>
                </>
              ) : (
                <>
                  <FileText className="w-5 h-5" />
                  <span>कन्या विवाह सहायता आवेदन जमा करें</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
