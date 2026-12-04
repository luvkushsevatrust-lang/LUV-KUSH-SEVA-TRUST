import React from 'react';
import { Download, Printer } from 'lucide-react';

const ORPHANAGE_RULES_PDF_URL =
  '/assets/aistudio/Luv_Kush_Seva_Trust_Orphanage_Widow_Rules_and_ID_Card_720cb55b.pdf';

interface OrphanagePdfContentProps {
  showActions?: boolean;
}

export const OrphanagePdfContent: React.FC<OrphanagePdfContentProps> = ({
  showActions = true,
}) => {
  return (
    <div className="space-y-8 text-slate-900">
      {/* Action Bar: Download Official PDF & Print */}
      {showActions && (
        <div className="no-print flex flex-wrap items-center justify-end gap-2.5">
          <a
            href={ORPHANAGE_RULES_PDF_URL}
            download="Luv_Kush_Seva_Trust_Orphanage_Widow_Rules_and_ID_Card.pdf"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#8b2318] hover:bg-[#731c13] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>आधिकारिक PDF डाउनलोड करें</span>
          </a>
          <button
            type="button"
            onClick={() => {
              try {
                window.print();
              } catch {
                // ignore
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-[#7a2015] border border-amber-300 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>प्रिंट करें</span>
          </button>
        </div>
      )}

      {/* ==================== PAGE 1: प्रवेश नियम एवं शर्तें ==================== */}
      <section className="bg-white rounded-2xl border border-amber-200 shadow-sm p-5 sm:p-8 space-y-6">
        {/* Official Trust Header */}
        <header className="text-center space-y-1.5 pb-4 border-b-2 border-[#a85a1c]">
          <h2 className="text-xl sm:text-3xl font-black text-[#8b2318] tracking-tight">
            लव कुश सेवा ट्रस्ट (LUV KUSH SEVA TRUST)
          </h2>
          <p className="text-xs sm:text-sm font-bold text-[#a14612]">
            &quot;सेवा ही संकल्प, मानवता ही हमारा धर्म&quot;
          </p>
          <p className="text-xs sm:text-sm text-slate-800">
            न्यास पंजीकरण संख्या: <strong className="font-bold">BR/2026/1161821</strong> | संस्थापक एवं अध्यक्ष:{' '}
            <strong className="font-bold">सत्येन्द्र कुमार</strong>
          </p>
          <p className="text-[11px] sm:text-xs text-slate-700 leading-relaxed">
            पता: राइसपर, क्रिकेट स्टेडियम के पास, राजगीर – 803116, जिला- नालंदा (बिहार) | हेल्पलाइन: 9470635412,
            9570997162 | वेबसाइट: www.luvkushsevatrust.in
          </p>
        </header>

        {/* Banner Title */}
        <div className="bg-[#fdf2dc] border border-[#e3b768] rounded-md py-2.5 px-4 text-center">
          <h3 className="text-sm sm:text-lg font-extrabold text-[#7a2015]">
            बाल आश्रम (अनाथालय) एवं विधवा आश्रम — प्रवेश नियम एवं शर्तें
          </h3>
        </div>

        {/* Section 1: बाल आश्रम (अनाथालय) */}
        <div className="space-y-2.5">
          <h4 className="text-sm sm:text-base font-extrabold text-[#a13d14]">
            1. बाल आश्रम (अनाथालय) प्रवेश एवं संरक्षण नियम (किशोर न्याय अधिनियम के अनुरूप)
          </h4>
          <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-slate-800 leading-relaxed">
            <li>
              <strong>पात्रता (Eligibility):</strong> 0 से 18 वर्ष तक के अनाथ, परित्यक्त (लावारिस), बेसहारा या ऐसे बच्चे
              जिनके माता-पिता पालन-पोषण करने में पूर्णतः असमर्थ हैं।
            </li>
            <li>
              <strong>अनिवार्य कानूनी प्रक्रिया (CWC अनुमति):</strong> किसी भी लावारिस या अनाथ बच्चे को आश्रम में स्थायी
              रूप से रखने से पहले स्थानीय पुलिस थाने में सूचना देना तथा जिला बाल कल्याण समिति (
              <strong>Child Welfare Committee - CWC, नालंदा</strong>) के समक्ष प्रस्तुत कर लिखित आदेश प्राप्त करना
              अनिवार्य है।
            </li>
            <li>
              <strong>आवश्यक दस्तावेज़:</strong> बच्चे की हालिया फोटो, उपलब्ध पहचान/जन्म प्रमाण पत्र, लाने वाले
              व्यक्ति/पुलिस/प्रशासन का सुपुर्दगी पत्र (Handover Letter) और आधार कार्ड।
            </li>
            <li>
              <strong>शिक्षा एवं स्वास्थ्य:</strong> प्रवेश से पूर्व सरकारी अस्पताल से मेडिकल जांच अनिवार्य है। आश्रम में
              बच्चों को निःशुल्क आवास, पौष्टिक भोजन, वस्त्र और औपचारिक शिक्षा प्रदान की जाएगी।
            </li>
          </ul>
        </div>

        {/* Section 2: विधवा एवं निराश्रित महिला आश्रम */}
        <div className="space-y-2.5">
          <h4 className="text-sm sm:text-base font-extrabold text-[#a13d14]">
            2. विधवा एवं निराश्रित महिला आश्रम प्रवेश नियम
          </h4>
          <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-slate-800 leading-relaxed">
            <li>
              <strong>पात्रता (Eligibility):</strong> ऐसी विधवा, परित्यक्ता या निराश्रित महिलाएं जिनका कोई सहारा नहीं है
              और जो अपनी स्वेच्छा से आश्रम में सुरक्षित जीवन यापन करना चाहती हैं।
            </li>
            <li>
              <strong>आवश्यक दस्तावेज़:</strong> आवेदिका का आधार कार्ड, पति का मृत्यु प्रमाण पत्र (यदि उपलब्ध हो), हालिया
              पासपोर्ट साइज फोटो, तथा स्वेच्छा सहमति पत्र (Consent Form)।
            </li>
            <li>
              <strong>पुलिस सूचना एवं सत्यापन:</strong> महिला सुरक्षा की दृष्टि से, प्रवेश के 24 घंटे के भीतर नजदीकी पुलिस
              थाने (राजगीर) में महिला के आगमन और पहचान की लिखित सूचना देकर रिसीविंग प्राप्त करना अनिवार्य है।
            </li>
            <li>
              <strong>स्वावलंबन एवं अनुशासन:</strong> आश्रम में निवास, भोजन और प्राथमिक चिकित्सा निःशुल्क रहेगी। महिलाओं
              को आत्मनिर्भर बनाने हेतु सिलाई, कढ़ाई एवं अन्य कौशल प्रशिक्षण दिए जाएंगे।
            </li>
          </ul>
        </div>

        {/* Section 3: सामान्य आचरण एवं ट्रस्ट अस्वीकरण */}
        <div className="space-y-2.5">
          <h4 className="text-sm sm:text-base font-extrabold text-[#a13d14]">
            3. सामान्य आचरण एवं ट्रस्ट अस्वीकरण (Disclaimer)
          </h4>
          <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-slate-800 leading-relaxed">
            <li>
              आश्रम परिसर में किसी भी प्रकार के नशीले पदार्थों का सेवन, हिंसा, अभद्र व्यवहार या बिना अनुमति परिसर से बाहर
              जाना सख्त वर्जित है।
            </li>
            <li>
              <strong>संपत्ति एवं पारिवारिक विवाद अस्वीकरण:</strong> लव कुश सेवा ट्रस्ट केवल मानवीय आधार पर आश्रय एवं
              सेवा प्रदान करता है। ट्रस्ट का किसी भी निवासी (बच्चे या महिला) की पैतृक संपत्ति, बैंक खाते या
              पारिवारिक/न्यायालयीन विवाद से कोई सरोकार नहीं होगा।
            </li>
          </ul>
        </div>

        {/* Website Publication Note */}
        <div className="bg-[#fdf6e7] border-l-4 border-[#c98723] rounded-r-md p-3.5 text-xs sm:text-sm text-slate-800 leading-relaxed">
          <strong>वेबसाइट प्रकाशन नोट:</strong> उपरोक्त नियम एवं शर्तें ट्रस्ट की आधिकारिक वेबसाइट (
          <strong>www.luvkushsevatrust.in</strong>) के &quot;सेवा प्रकल्प / प्रवेश नियम&quot; अनुभाग में प्रकाशित करने
          तथा आश्रम कार्यालय के सूचना पट्ट पर चस्पा करने हेतु अनुमोदित हैं।
        </div>
      </section>
    </div>
  );
};
