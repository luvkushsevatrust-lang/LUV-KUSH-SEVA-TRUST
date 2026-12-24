import React from 'react';
import { useTrust } from '../context/TrustContext';
import { ShieldCheck, Lock, QrCode, CreditCard, UserCheck, Mail, Phone, MapPin } from 'lucide-react';

export const PrivacyPolicyPage: React.FC = () => {
  const { settings, language, setCurrentPage } = useTrust();
  const isEn = language === 'en';
  const officeAddress = isEn
    ? 'Raispar, Near Cricket Stadium, Rajgir - 803116, Nalanda, Bihar'
    : settings.address;
  const chairperson = isEn ? 'Satyendra Kumar' : settings.chairpersonName;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-bold text-orange-800 bg-amber-50 border border-amber-300 px-3.5 py-1 rounded-full uppercase tracking-wider">
          <ShieldCheck className="w-3.5 h-3.5 text-orange-700" />
          <span>{isEn ? 'Official Trust Privacy Policy' : 'आधिकारिक गोपनीयता नीति'}</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
          {isEn ? 'Privacy Policy' : 'गोपनीयता नीति (Privacy Policy)'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed">
          {isEn
            ? `Luv Kush Seva Trust, Rajgir, Bihar (Reg. No. ${settings.registrationNumber}) is committed to protecting the personal data, dignity, and financial security of every beneficiary, senior citizen, student, volunteer, member, and donor.`
            : `लव कुश सेवा ट्रस्ट, राजगीर, बिहार (पंजीकरण सं. ${settings.registrationNumber}) प्रत्येक लाभार्थी, वरिष्ठ नागरिक, विद्यार्थी, स्वयंसेवक, सदस्य एवं दानदाता की व्यक्तिगत जानकारी, सम्मान और वित्तीय सुरक्षा की रक्षा के लिए पूर्णतः प्रतिबद्ध है।`}
        </p>
        <p className="text-xs font-mono text-slate-500">
          {isEn
            ? 'Effective Date: January 2026 • Website: www.luvkushsevatrust.in'
            : 'प्रभावी तिथि: जनवरी 2026 • वेबसाइट: www.luvkushsevatrust.in'}
        </p>
      </div>

      {/* Policy Document Body */}
      <div className="bg-white rounded-3xl border border-amber-200/80 p-6 sm:p-10 space-y-8 text-sm text-slate-700 leading-relaxed shadow-sm">
        {/* Highlight Trust Promise */}
        <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
          <Lock className="w-5 h-5 text-orange-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="font-extrabold text-slate-900 text-sm sm:text-base">
              {isEn ? 'Our Commitment to Privacy & Zero Commercial Misuse' : 'निजता और डेटा सुरक्षा का हमारा संकल्प'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-700">
              {isEn
                ? 'We never sell, rent, or trade your personal information, photographs, phone numbers, or identity documents to any third party, marketer, or external agency.'
                : 'हम आपकी व्यक्तिगत जानकारी, फोटो, मोबाइल नंबर अथवा पहचान दस्तावेज़ कभी भी किसी तीसरे पक्ष, विज्ञापन कंपनी या व्यावसायिक संस्था को नहीं बेचते या साझा नहीं करते।'}
            </p>
          </div>
        </div>

        {/* Section 1 */}
        <section className="space-y-2.5">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2">
            {isEn ? '1. Information We Collect' : '1. हम कौन-सी जानकारी एकत्र करते हैं'}
          </h2>
          <p>
            {isEn
              ? 'We collect only the essential details voluntarily submitted by you through our online forms or official Rajgir office for welfare delivery and record verification:'
              : 'हम केवल वही आवश्यक जानकारी एकत्र करते हैं जो आप स्वेच्छा से हमारी वेबसाइट के ऑनलाइन फॉर्म अथवा राजगीर कार्यालय में सेवा प्राप्ति एवं सत्यापन हेतु दर्ज करते हैं:'}
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
            <li>
              <strong>{isEn ? 'Welfare & Senior Citizen Respect Card:' : 'कल्याणकारी सेवाएं एवं बुजुर्ग सम्मान कार्ड:'}</strong>{' '}
              {isEn
                ? 'Full name, father/husband/spouse name, date of birth, age, gender, mobile/emergency contact, residential address, panchayat/ward, photograph, optional ID proof, and special assistance needs.'
                : 'पूरा नाम, पिता/पति/पत्नी का नाम, जन्मतिथि, आयु, लिंग, मोबाइल एवं आपातकालीन संपर्क नंबर, पूरा पता, पंचायत/वार्ड, फोटो, वैकल्पिक पहचान प्रमाण तथा विशेष सहायता की आवश्यकता।'}
            </li>
            <li>
              <strong>{isEn ? 'Kanya Vivah, Orphanage, Widow, Student & Volunteer Forms:' : 'कन्या विवाह, अनाथालय, विधवा संबल, शिक्षा एवं स्वयंसेवक फॉर्म:'}</strong>{' '}
              {isEn
                ? 'Applicant & family details, contact information, educational/eligibility documents, and passport photograph required for transparent verification.'
                : 'आवेदक एवं परिवार का विवरण, संपर्क नंबर, पात्रता/शैक्षणिक प्रमाण तथा सत्यापन हेतु पासपोर्ट फोटो।'}
            </li>
            <li>
              <strong>{isEn ? 'Donations & Life Membership (₹5,000):' : 'दान एवं आजीवन सदस्यता (₹5,000):'}</strong>{' '}
              {isEn
                ? 'Donor/Member name, phone number, email, address, optional PAN (for receipt records), and transaction reference ID.'
                : 'दानदाता/सदस्य का नाम, मोबाइल नंबर, ईमेल, पता, वैकल्पिक PAN (रसीद रिकॉर्ड हेतु) एवं भुगतान संदर्भ संख्या।'}
            </li>
            <li>
              <strong>{isEn ? 'Careers & Inquiries:' : 'करियर / भर्ती एवं संपर्क संदेश:'}</strong>{' '}
              {isEn
                ? 'Qualification details, resume/application info, and messages sent through our Contact page.'
                : 'शैक्षणिक योग्यता, आवेदन विवरण तथा संपर्क पृष्ठ से भेजे गए संदेश।'}
            </li>
          </ul>
        </section>

        {/* Section 2 */}
        <section className="space-y-2.5">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2">
            {isEn ? '2. How We Use Your Information' : '2. जानकारी का उपयोग किस उद्देश्य से किया जाता है'}
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              {isEn
                ? 'Verifying eligibility and preventing duplicate registrations across welfare initiatives.'
                : 'पात्रता का निष्पक्ष सत्यापन करने तथा एक ही व्यक्ति के डुप्लीकेट पंजीकरण को रोकने हेतु।'}
            </li>
            <li>
              {isEn
                ? 'Issuing official Digital ID Cards, Senior Citizen Respect Cards, Membership Certificates, and verified Donation Receipts.'
                : 'अधिकृत डिजिटल स्मार्ट आईडी कार्ड, बुजुर्ग सम्मान कार्ड, सदस्यता प्रमाण पत्र एवं सत्यापित दान रसीद जारी करने हेतु।'}
            </li>
            <li>
              {isEn
                ? 'Coordinating humanitarian services including food/annadaan, clothing distribution, health camps, education, and emergency family communication.'
                : 'भोजन एवं अन्नदान, वस्त्र वितरण, स्वास्थ्य शिविर, निःशुल्क शिक्षा एवं आपात स्थिति में परिवार से संपर्क हेतु।'}
            </li>
            <li>
              {isEn
                ? 'Maintaining transparent statutory trust accounts and government-compliant audit records.'
                : 'संस्था के पारदर्शी वैधानिक खाते एवं ऑडिट रिकॉर्ड बनाए रखने हेतु।'}
            </li>
          </ul>
        </section>

        {/* Section 3: QR Privacy */}
        <section className="space-y-2.5">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
            <QrCode className="w-4 h-4 text-orange-700" />
            <span>
              {isEn ? '3. Smart ID Card & QR Code Privacy (Zero-PII Verification)' : '3. स्मार्ट कार्ड एवं QR कोड की गोपनीयता (Zero-PII सत्यापन)'}
            </span>
          </h2>
          <p>
            {isEn
              ? 'QR codes printed on our Senior Citizen Respect Card and official Trust cards are strictly designed for authenticity verification only. Scanning a QR code verifies only the card status, card/application number, holder name, and issue date—sensitive personal details such as mobile number, home address, date of birth, emergency contacts, or uploaded ID proofs are NEVER exposed in QR codes or public lookup responses.'
              : 'बुजुर्ग सम्मान कार्ड एवं ट्रस्ट के आधिकारिक कार्ड पर दिए गए QR कोड केवल कार्ड की वैधता (Validity) जांचने के लिए हैं। QR कोड स्कैन करने पर केवल कार्ड की स्थिति, कार्ड/आवेदन संख्या, कार्डधारक का नाम और जारी करने की तारीख दिखती है—मोबाइल नंबर, घर का पता, जन्मतिथि, आपातकालीन नंबर या पहचान प्रमाण जैसी संवेदनशील जानकारी कभी भी QR कोड या पब्लिक पेज पर प्रदर्शित नहीं की जाती।'}
          </p>
        </section>

        {/* Section 4: Payment Security */}
        <section className="space-y-2.5">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-orange-700" />
            <span>
              {isEn ? '4. Online Payment & Donor Data Security (Razorpay / UPI)' : '4. ऑनलाइन भुगतान एवं दानदाता सुरक्षा (Razorpay / UPI)'}
            </span>
          </h2>
          <p>
            {isEn
              ? 'Online donations and Life Membership payments are processed securely through Razorpay’s PCI-DSS compliant payment gateway or official Trust bank/UPI accounts. Luv Kush Seva Trust never stores your debit/credit card number, CVV, UPI PIN, or net-banking passwords on our servers. Upon request, donors may also opt to keep their identity private in public acknowledgement lists.'
              : 'ऑनलाइन दान एवं आजीवन सदस्यता भुगतान Razorpay के सुरक्षित (PCI-DSS प्रमाणित) पेमेंट गेटवे अथवा ट्रस्ट के आधिकारिक बैंक/UPI खाते से प्रोसेस होते हैं। लव कुश सेवा ट्रस्ट कभी भी आपके कार्ड नंबर, CVV, UPI पिन या नेट-बैंकिंग पासवर्ड को अपने सर्वर पर सेव नहीं करता। दानदाता की इच्छा पर उनका नाम सार्वजनिक सूची में गोपनीय रखा जा सकता है।'}
          </p>
        </section>

        {/* Section 5: Data Storage & Access Control */}
        <section className="space-y-2.5">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-orange-700" />
            <span>
              {isEn ? '5. Data Storage, Security & Admin-Only Access' : '5. डेटा संग्रहण, सुरक्षा एवं केवल अधिकृत एडमिन एक्सेस'}
            </span>
          </h2>
          <p>
            {isEn
              ? 'All submitted applications, photographs, and optional identity documents are stored in access-controlled cloud databases and protected storage with Row-Level Security (RLS) policies. Full personal information is strictly restricted to authorized Luv Kush Seva Trust administrators solely for verification and service management.'
              : 'सभी आवेदन, फोटो और वैकल्पिक पहचान दस्तावेज़ सुरक्षित क्लाउड डेटाबेस एवं संरक्षित स्टोरेज (Row-Level Security नीतियों सहित) में रखे जाते हैं। व्यक्तिगत विवरण केवल लव कुश सेवा ट्रस्ट के अधिकृत एडमिन के लिए ही उपलब्ध होता है।'}
          </p>
        </section>

        {/* Section 6: Your Rights */}
        <section className="space-y-2.5">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2">
            {isEn ? '6. Correction, Deletion & Consent Rights' : '6. जानकारी में सुधार अथवा हटाने का अधिकार'}
          </h2>
          <p>
            {isEn
              ? 'You have the right to request correction of inaccurate records, update your contact details or photograph, or request removal of your optional documents at any time by contacting our Rajgir office or official email/helpline. Records required by statutory trust accounting laws are retained only for legally mandated periods.'
              : 'आपको किसी भी समय अपने रिकॉर्ड में सुधार करवाने, मोबाइल/पता अपडेट करने अथवा अपने वैकल्पिक दस्तावेज़ हटवाने का पूरा अधिकार है। इसके लिए आप ट्रस्ट के राजगीर कार्यालय, ईमेल अथवा हेल्पलाइन पर संपर्क कर सकते हैं। वैधानिक ऑडिट हेतु आवश्यक रसीद रिकॉर्ड केवल कानूनी अवधि तक सुरक्षित रखे जाते हैं।'}
          </p>
        </section>

        {/* Section 7: Contact / Grievance */}
        <section className="space-y-3 pt-2">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2">
            {isEn ? '7. Grievance & Privacy Contact' : '7. शिकायत निवारण एवं संपर्क विवरण'}
          </h2>
          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-2 text-xs sm:text-sm">
            <p className="font-extrabold text-slate-900">
              {isEn ? 'Luv Kush Seva Trust' : 'लव कुश सेवा ट्रस्ट'} — {isEn ? 'Chairperson:' : 'संस्थापक एवं अध्यक्ष:'} {chairperson}
            </p>
            <div className="flex items-start gap-2 text-slate-700">
              <MapPin className="w-4 h-4 text-orange-700 shrink-0 mt-0.5" />
              <span>{officeAddress}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <a href={`tel:${settings.phone}`} className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-900 hover:text-orange-700">
                <Phone className="w-4 h-4 text-orange-700" />
                <span>+91 {settings.phone}</span>
              </a>
              <a href={`mailto:${settings.email}`} className="inline-flex items-center gap-1.5 font-mono text-slate-800 hover:text-orange-700">
                <Mail className="w-4 h-4 text-orange-700" />
                <span>{settings.email}</span>
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setCurrentPage('terms');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-xs sm:text-sm font-bold text-orange-800 hover:text-orange-950 underline underline-offset-4 cursor-pointer"
            >
              {isEn ? 'Read Terms & Conditions →' : 'नियम एवं शर्तें पढ़ें →'}
            </button>
            <button
              type="button"
              onClick={() => {
                setCurrentPage('contact');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-4 py-2 bg-orange-700 hover:bg-orange-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              {isEn ? 'Contact Trust Office' : 'ट्रस्ट कार्यालय से संपर्क करें'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
