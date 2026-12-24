import React from 'react';
import { useTrust } from '../context/TrustContext';
import { FileText, ShieldCheck, AlertCircle, Scale, CreditCard, Phone, Mail, MapPin } from 'lucide-react';

export const TermsPage: React.FC = () => {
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
          <FileText className="w-3.5 h-3.5 text-orange-700" />
          <span>{isEn ? 'Institutional Rules & Legal Terms' : 'संस्थान के नियम एवं शर्तें'}</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
          {isEn ? 'Terms & Conditions' : 'नियम एवं शर्तें (Terms & Conditions)'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed">
          {isEn
            ? `By accessing www.luvkushsevatrust.in, registering for welfare programs, applying for cards, becoming a member, or contributing a donation, you agree to the following institutional terms of Luv Kush Seva Trust (Reg. No. ${settings.registrationNumber}).`
            : `वेबसाइट www.luvkushsevatrust.in का उपयोग करने, किसी भी कल्याणकारी सेवा/कार्ड हेतु आवेदन करने, सदस्यता लेने अथवा दान देने पर आप लव कुश सेवा ट्रस्ट (पंजीकरण सं. ${settings.registrationNumber}) के निम्नलिखित नियमों एवं शर्तों से सहमत होते हैं।`}
        </p>
        <p className="text-xs font-mono text-slate-500">
          {isEn
            ? `Founder & Chairperson: Satyendra Kumar • Reg. No. ${settings.registrationNumber}`
            : `संस्थापक एवं अध्यक्ष: ${settings.chairpersonName} • पंजीकरण सं. ${settings.registrationNumber}`}
        </p>
      </div>

      {/* Main Content */}
      <div className="bg-white rounded-3xl border border-amber-200/80 p-6 sm:p-10 space-y-8 text-sm text-slate-700 leading-relaxed shadow-sm">
        {/* Highlight Banner */}
        <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-orange-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="font-extrabold text-slate-900 text-sm sm:text-base">
              {isEn ? 'Non-Profit Humanitarian Charter' : 'गैर-लाभकारी जनसेवा का उद्देश्य'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-700">
              {isEn
                ? 'Luv Kush Seva Trust, Rajgir (Nalanda, Bihar) is a registered public charitable trust dedicated to serving orphans, senior citizens, widows, economically weaker students, needy brides’ families, and patients without discrimination of caste, religion, or gender.'
                : 'लव कुश सेवा ट्रस्ट, राजगीर (नालंदा, बिहार) एक पंजीकृत जनहितकारी सामाजिक न्यास है, जो बिना किसी जाति, धर्म या लिंग भेदभाव के अनाथ बच्चों, वरिष्ठ नागरिकों, विधवा माताओं, जरूरतमंद विद्यार्थियों, निर्धन कन्या विवाह एवं रोगियों की सेवा हेतु समर्पित है।'}
            </p>
          </div>
        </div>

        {/* Section 1 */}
        <section className="space-y-2.5">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2">
            {isEn ? '1. Registration, Accuracy & Verification' : '1. पंजीकरण, सही जानकारी एवं सत्यापन प्रक्रिया'}
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              {isEn
                ? 'All details submitted in registration forms (Senior Citizen Respect Card, Kanya Vivah Assistance, Orphanage, Old Age Care, Widow Support, Free Education, Medical Aid, Volunteer, or Careers) must be truthful and accurate.'
                : 'किसी भी आवेदन फॉर्म (बुजुर्ग सम्मान कार्ड, कन्या विवाह सहायता, अनाथालय, वृद्धाश्रम, विधवा संबल, निःशुल्क शिक्षा, चिकित्सा सहायता, स्वयंसेवक अथवा भर्ती) में दी गई सभी जानकारियां सत्य एवं प्रमाणिक होनी चाहिए।'}
            </li>
            <li>
              {isEn
                ? 'Submitting an online form generates a unique Application Number for tracking; final approval and official card issuance take place only after review and verification by authorized Trust administrators.'
                : 'ऑनलाइन फॉर्म जमा करने पर एक यूनिक आवेदन संख्या (Application Number) प्राप्त होती है; अंतिम स्वीकृति एवं आधिकारिक कार्ड जारी करना ट्रस्ट के अधिकृत पदाधिकारियों द्वारा सत्यापन के बाद ही किया जाता है।'}
            </li>
            <li>
              {isEn
                ? 'Duplicate registrations for the same beneficiary using identical credentials are automatically restricted to ensure fair distribution of support.'
                : 'सहायता का निष्पक्ष वितरण सुनिश्चित करने के लिए एक ही व्यक्ति द्वारा बार-बार किए गए डुप्लीकेट पंजीकरण स्वतः प्रतिबंधित किए जाते हैं।'}
            </li>
          </ul>
        </section>

        {/* Section 2: Senior Citizen Respect Card & Assistance Policy */}
        <section className="space-y-2.5">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-orange-700" />
            <span>
              {isEn ? '2. Senior Citizen Respect Card & Service Availability Policy' : '2. बुजुर्ग सम्मान कार्ड एवं सहायता उपलब्धता नीति'}
            </span>
          </h2>
          <p>
            {isEn
              ? 'All eligible elders—married, unmarried, or childless—are honoured equally under the Senior Citizen Respect Card initiative, with priority support for economically weak and needy elders. However, holding a Senior Citizen Respect Card or any Trust ID card alone does not automatically guarantee any fixed financial grant or service; all assistance (food/annadaan, clothing, health aid, social support, or marriage assistance) is provided strictly based on Trust eligibility verification, priority of need, and available Trust resources.'
              : 'बुजुर्ग सम्मान कार्ड के अंतर्गत विवाहित, अविवाहित अथवा निःसंतान सभी पात्र वरिष्ठ नागरिकों का समान सम्मान किया जाता है तथा आर्थिक रूप से कमजोर एवं जरूरतमंद बुजुर्गों को प्राथमिकता दी जाती है। स्पष्ट किया जाता है कि केवल कार्ड धारक होने मात्र से किसी भी सेवा या आर्थिक सहायता की स्वतः गारंटी नहीं होती; सभी सहायताएं (भोजन/अन्नदान, वस्त्र वितरण, स्वास्थ्य सहायता, सामाजिक सहयोग अथवा कन्या विवाह सहायता) संस्था की पात्रता, प्राथमिकता एवं उपलब्ध संसाधनों के अनुसार ही प्रदान की जाती हैं।'}
          </p>
        </section>

        {/* Section 3: ID Cards */}
        <section className="space-y-2.5">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2">
            {isEn ? '3. Official ID Cards & Conduct Rules' : '3. आधिकारिक पहचान पत्र एवं आचरण नियम'}
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              {isEn
                ? 'All digital and printed ID cards issued by Luv Kush Seva Trust are strictly non-transferable and valid only for the named holder.'
                : 'लव कुश सेवा ट्रस्ट द्वारा जारी सभी डिजिटल व प्रिंटेड पहचान पत्र अहस्तांतरणीय हैं और केवल संबंधित व्यक्ति के लिए ही मान्य हैं।'}
            </li>
            <li>
              {isEn
                ? 'Unauthorized collection of funds in the Trust’s name, forgery, or misuse of any Trust ID card, seal, or logo is strictly prohibited and will lead to immediate cancellation and legal action.'
                : 'ट्रस्ट के नाम पर अनधिकृत रूप से धन संग्रह करना, पहचान पत्र में छेड़छाड़ करना अथवा ट्रस्ट के लोगो/मुहर का दुरुपयोग करना सख्त वर्जित है। ऐसा पाए जाने पर कार्ड तत्काल निरस्त कर कानूनी कार्यवाही की जाएगी।'}
            </li>
          </ul>
        </section>

        {/* Section 4: Donations, Membership & Refund Policy */}
        <section className="space-y-2.5">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-orange-700" />
            <span>
              {isEn ? '4. Donations, Life Membership & Refund / Cancellation Policy' : '4. दान, आजीवन सदस्यता एवं रिफंड / रद्दीकरण नीति'}
            </span>
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              {isEn
                ? 'All donations made to Luv Kush Seva Trust via Razorpay, UPI, or bank transfer are voluntary charitable contributions utilized strictly for public welfare programs, with instant digital receipts.'
                : 'Razorpay, UPI अथवा बैंक ट्रांसफर द्वारा ट्रस्ट को दिया गया प्रत्येक दान पूर्णतः स्वैच्छिक सामाजिक सहयोग है, जिसका उपयोग केवल जनसेवा कार्यों में होता है और तत्काल डिजिटल पावती रसीद जारी की जाती है।'}
            </li>
            <li>
              {isEn
                ? 'Life Membership (₹5,000) is subject to successful payment verification and Trust audit approval before official Life Member ID card issuance.'
                : 'आजीवन सदस्यता (₹5,000) का आधिकारिक पहचान पत्र सफल भुगतान सत्यापन एवं ट्रस्ट ऑडिट स्वीकृति के पश्चात जारी किया जाता है।'}
            </li>
            <li>
              {isEn
                ? 'Refunds: Because charitable contributions are allocated promptly toward welfare relief, completed donations are generally non-refundable. However, in the event of an accidental duplicate payment or technical deduction error, donors may write to our official email within 7 days with the transaction ID for verification and refund resolution.'
                : 'रिफंड नीति: सामाजिक सेवा कार्यों में उपयोग होने के कारण सफल दान राशि सामान्यतः वापस (Refund) नहीं की जाती। यदि किसी तकनीकी त्रुटि के कारण एक ही भुगतान दो बार कट गया हो, तो 7 दिनों के भीतर ट्रांज़ैक्शन आईडी सहित हमारे आधिकारिक ईमेल/हेल्पलाइन पर सूचना देने पर जांच कर उचित समाधान किया जाएगा।'}
            </li>
          </ul>
        </section>

        {/* Section 5: Intellectual Property & Modifications */}
        <section className="space-y-2.5">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2">
            {isEn ? '5. Website Content & Policy Updates' : '5. वेबसाइट सामग्री एवं नियमों में संशोधन'}
          </h2>
          <p>
            {isEn
              ? 'All logos, official emblems, photographs, texts, and digital card designs on this website belong to Luv Kush Seva Trust and may not be reproduced commercially without written permission. The Trust reserves the right to update these Terms & Conditions whenever necessary for legal compliance or program improvements.'
              : 'इस वेबसाइट पर प्रयुक्त लोगो, आधिकारिक मुहर, फोटो, लेख और डिजिटल कार्ड डिजाइन लव कुश सेवा ट्रस्ट की संपत्ति हैं; लिखित अनुमति के बिना इनका व्यावसायिक उपयोग वर्जित है। ट्रस्ट को वैधानिक आवश्यकता अथवा सेवा सुधार हेतु इन नियमों में संशोधन का अधिकार सुरक्षित है।'}
          </p>
        </section>

        {/* Section 6: Jurisdiction */}
        <section className="space-y-3">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
            <Scale className="w-4 h-4 text-orange-700" />
            <span>{isEn ? '6. Governing Law & Jurisdiction' : '6. लागू कानून एवं न्यायिक क्षेत्राधिकार'}</span>
          </h2>
          <p>
            {isEn
              ? 'These terms are governed by the laws of India. Any dispute arising in connection with the Trust’s online portal or services shall be subject exclusively to the jurisdiction of the competent courts in Nalanda District, Bihar.'
              : 'ये सभी नियम एवं शर्तें भारतीय कानून के अधीन हैं। ट्रस्ट की वेबसाइट अथवा सेवाओं से संबंधित किसी भी विवाद का न्यायिक क्षेत्राधिकार केवल नालंदा जिला (बिहार) के सक्षम न्यायालयों के अधीन होगा।'}
          </p>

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
                setCurrentPage('privacy-policy');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-xs sm:text-sm font-bold text-orange-800 hover:text-orange-950 underline underline-offset-4 cursor-pointer"
            >
              {isEn ? '← Read Privacy Policy' : '← गोपनीयता नीति पढ़ें'}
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
