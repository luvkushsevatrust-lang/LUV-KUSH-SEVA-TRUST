import React from 'react';
import { Download, Printer } from 'lucide-react';

const OLD_AGE_GUIDELINES_PDF_URL =
  '/assets/aistudio/Luv_Kush_Seva_Trust_Website_Guidelines_and_Register_71985477.pdf';

interface OldAgePdfContentProps {
  showActions?: boolean;
}

const REGISTER_ROWS = [1, 2, 3, 4, 5, 6, 7, 8];

export const OldAgePdfContent: React.FC<OldAgePdfContentProps> = ({
  showActions = true,
}) => {
  return (
    <div className="space-y-8 text-slate-900">
      {/* Action Bar: Download Official PDF & Print */}
      {showActions && (
        <div className="no-print flex flex-wrap items-center justify-end gap-2.5">
          <a
            href={OLD_AGE_GUIDELINES_PDF_URL}
            download="Luv_Kush_Seva_Trust_Old_Age_Home_Guidelines_and_Register.pdf"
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

      {/* ==================== PAGE 1: वृद्धाश्रम प्रवेश नियम एवं शर्तें ==================== */}
      <section className="bg-white rounded-2xl border border-amber-200 shadow-sm p-5 sm:p-8 space-y-6">
        {/* Official Trust Header */}
        <header className="text-center space-y-1.5 pb-4 border-b-2 border-[#a85a1c]">
          <h2 className="text-xl sm:text-3xl font-black text-[#8b2318] tracking-tight">
            लव कुश सेवा ट्रस्ट (Luv Kush Seva Trust)
          </h2>
          <p className="text-xs sm:text-sm font-bold text-[#a14612]">
            &quot;सेवा ही संकल्प, मानवता ही हमारा धर्म&quot;
          </p>
          <p className="text-xs sm:text-sm text-slate-800">
            <strong className="font-bold">न्यास पंजीकरण संख्या:</strong> BR/2026/1161821 |{' '}
            <strong className="font-bold">संस्थापक एवं अध्यक्ष:</strong> सत्येन्द्र कुमार
          </p>
          <p className="text-[11px] sm:text-xs text-slate-700 leading-relaxed">
            <strong className="font-bold">कार्यालय एवं आश्रम पता:</strong> राइसपर, क्रिकेट स्टेडियम के पास, राजगीर –
            803116, जिला- नालंदा (बिहार)
          </p>
          <p className="text-[11px] sm:text-xs text-slate-700 leading-relaxed">
            <strong className="font-bold">हेल्पलाइन:</strong> 9470635412, 9570997162 |{' '}
            <strong className="font-bold">ईमेल:</strong> luvkushsevatrust@gmail.com |{' '}
            <strong className="font-bold">वेबसाइट:</strong> www.luvkushsevatrust.in
          </p>
        </header>

        {/* Banner Title */}
        <div className="bg-[#fdf2dc] border border-[#e3b768] rounded-md py-2.5 px-4 text-center">
          <h3 className="text-sm sm:text-lg font-extrabold text-[#7a2015]">
            वृद्धाश्रम प्रवेश नियम एवं शर्तें (वेबसाइट प्रकाशन हेतु प्रारूप)
          </h3>
        </div>

        {/* Intro Paragraph */}
        <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
          <strong>लव कुश सेवा ट्रस्ट</strong> द्वारा संचालित वृद्धाश्रम में बेसहारा, निराश्रित एवं परित्यक्त वरिष्ठ
          नागरिकों (बुजुर्गों) को निःशुल्क आश्रय, भोजन एवं देखभाल प्रदान की जाती है। आश्रम में प्रवेश हेतु निम्नलिखित
          नियम एवं शर्तें लागू होंगी:
        </p>

        {/* 1. पात्रता (Eligibility Criteria) */}
        <div className="space-y-2.5">
          <h4 className="text-sm sm:text-base font-extrabold text-[#a13d14]">
            1. पात्रता (Eligibility Criteria)
          </h4>
          <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-slate-800 leading-relaxed">
            <li>
              आवेदक की आयु सामान्यतः <strong>60 वर्ष या उससे अधिक</strong> होनी चाहिए।
            </li>
            <li>
              ऐसे बुजुर्ग जिन्हें परिवार द्वारा त्याग दिया गया है, जो बेसहारा हैं, या जिन्हें अस्पताल/प्रशासन द्वारा
              मानवीय आधार पर रेफर किया गया है, उन्हें प्राथमिकता दी जाएगी।
            </li>
            <li>
              प्रवेश पूर्णतः आवेदक की <strong>स्वेच्छा एवं सहमति</strong> पर आधारित होगा। किसी भी व्यक्ति को जबरदस्ती
              आश्रम में नहीं रखा जाएगा।
            </li>
          </ul>
        </div>

        {/* 2. आवश्यक दस्तावेज एवं पुलिस सत्यापन */}
        <div className="space-y-2.5">
          <h4 className="text-sm sm:text-base font-extrabold text-[#a13d14]">
            2. आवश्यक दस्तावेज एवं पुलिस सत्यापन (Documents &amp; Police Intimation)
          </h4>
          <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-slate-800 leading-relaxed">
            <li>
              <strong>पहचान प्रमाण:</strong> आधार कार्ड, वोटर आईडी, राशन कार्ड या अन्य कोई सरकारी पहचान पत्र। (दस्तावेज न
              होने की स्थिति में स्थानीय पुलिस थाने का सत्यापन अनिवार्य होगा)।
            </li>
            <li>
              <strong>स्वास्थ्य प्रमाण पत्र:</strong> प्रवेश से पूर्व किसी सरकारी अस्पताल या मान्यता प्राप्त चिकित्सक
              द्वारा जारी सामान्य स्वास्थ्य जांच रिपोर्ट (यह सुनिश्चित करने हेतु कि कोई गंभीर संक्रामक रोग न हो)।
            </li>
            <li>
              <strong>पुलिस सूचना:</strong> आश्रम में प्रत्येक नए प्रवेश की लिखित सूचना नजदीकी पुलिस थाने (राजगीर/संबंधित
              थाना) में दर्ज कराना अनिवार्य है।
            </li>
            <li>
              <strong>अस्पताल/प्रशासन से सुपुर्दगी:</strong> यदि कोई बुजुर्ग अस्पताल से लाया जा रहा है, तो संबंधित
              डॉक्टर/अस्पताल प्रशासन का लिखित सुपुर्दगी पत्र (Handover Letter) आवश्यक होगा।
            </li>
          </ul>
        </div>

        {/* 3. आश्रम के आचरण एवं अनुशासन नियम */}
        <div className="space-y-2.5">
          <h4 className="text-sm sm:text-base font-extrabold text-[#a13d14]">
            3. आश्रम के आचरण एवं अनुशासन नियम (Code of Conduct)
          </h4>
          <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-slate-800 leading-relaxed">
            <li>
              आश्रम परिसर में किसी भी प्रकार के नशीले पदार्थों (बीड़ी, सिगरेट, तंबाकू, शराब आदि) का सेवन पूर्णतः वर्जित
              है।
            </li>
            <li>
              सभी निवासियों को आपसी प्रेम, सद्भाव और आश्रम की दिनचर्या (भोजन, विश्राम एवं प्रार्थना समय) का पालन करना
              होगा।
            </li>
            <li>
              आश्रम की संपत्ति को नुकसान पहुँचाना या स्टाफ व अन्य बुजुर्गों के साथ दुर्व्यवहार करना अनुशासनहीनता माना
              जाएगा।
            </li>
          </ul>
        </div>

        {/* 4. ट्रस्ट द्वारा प्रदान की जाने वाली सुविधाएँ एवं दायित्व */}
        <div className="space-y-2.5">
          <h4 className="text-sm sm:text-base font-extrabold text-[#a13d14]">
            4. ट्रस्ट द्वारा प्रदान की जाने वाली सुविधाएँ एवं दायित्व
          </h4>
          <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-slate-800 leading-relaxed">
            <li>
              आश्रम में रहने वाले बुजुर्गों को शुद्ध सात्विक भोजन, स्वच्छ आवास, वस्त्र एवं प्राथमिक चिकित्सा सुविधा
              प्रदान की जाएगी।
            </li>
            <li>
              गंभीर बीमारी की स्थिति में ट्रस्ट द्वारा नजदीकी सरकारी अस्पताल में इलाज की व्यवस्था की जाएगी तथा परिजन
              (यदि संपर्क सूत्र उपलब्ध हो) को सूचित किया जाएगा।
            </li>
          </ul>
        </div>

        {/* Disclaimer & Contact Box */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs sm:text-sm text-slate-800 leading-relaxed">
          <p>
            <strong>अस्वीकरण (Disclaimer):</strong> लव कुश सेवा ट्रस्ट किसी भी बुजुर्ग की व्यक्तिगत चल-अचल संपत्ति के
            विवाद में हस्तक्षेप नहीं करता है। आश्रम केवल मानवीय आधार पर सेवा एवं संरक्षण प्रदान करने हेतु प्रतिबद्ध है।
          </p>
          <p>
            <strong>संपर्क सूत्र:</strong> किसी भी बेसहारा बुजुर्ग की सहायता हेतु हमारी हेल्पलाइन{' '}
            <strong>9470635412 / 9570997162</strong> पर संपर्क करें या <strong>www.luvkushsevatrust.in</strong> पर
            विजिट करें।
          </p>
        </div>
      </section>
    </div>
  );
};

export const OldAgeAdmissionRegisterSection: React.FC<OldAgePdfContentProps> = ({
  showActions = true,
}) => {
  return (
    <section className="bg-white rounded-2xl border border-amber-200 shadow-sm p-5 sm:p-8 space-y-5 text-slate-900">
      {showActions && (
        <div className="no-print flex flex-wrap items-center justify-end gap-2.5">
          <a
            href={OLD_AGE_GUIDELINES_PDF_URL}
            download="Luv_Kush_Seva_Trust_Old_Age_Home_Guidelines_and_Register.pdf"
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

      {/* Header */}
      <header className="text-center space-y-1.5 pb-4 border-b-2 border-[#a85a1c]">
        <h2 className="text-xl sm:text-2xl font-black text-[#8b2318] tracking-tight">
          लव कुश सेवा ट्रस्ट (Luv Kush Seva Trust)
        </h2>
        <p className="text-[11px] sm:text-xs text-slate-700">
          <strong className="font-bold">पंजीकरण संख्या:</strong> BR/2026/1161821 | राइसपर, क्रिकेट स्टेडियम के पास,
          राजगीर (नालंदा) | <strong className="font-bold">वेबसाइट:</strong> www.luvkushsevatrust.in
        </p>
      </header>

      {/* Sub-banner */}
      <div className="bg-[#fdf2dc] border border-[#e3b768] rounded-md py-2.5 px-4 text-center">
        <h3 className="text-sm sm:text-lg font-extrabold text-[#7a2015]">
          वृद्धाश्रम निवासी प्रवेश एवं रिकॉर्ड रजिस्टर (Ashram Admission Register Format)
        </h3>
      </div>

      {/* Responsive 8-Column Register Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-400">
        <table className="w-full min-w-[760px] border-collapse text-xs text-slate-800">
          <thead>
            <tr className="bg-[#fdf2dc] text-[#7a2015] font-extrabold text-center">
              <th className="border border-slate-400 px-2 py-2.5 w-12">क्र. सं.</th>
              <th className="border border-slate-400 px-2 py-2.5 w-24">प्रवेश तिथि व समय</th>
              <th className="border border-slate-400 px-2 py-2.5">निवासी का नाम, उम्र व स्थायी पता</th>
              <th className="border border-slate-400 px-2 py-2.5 w-28">पहचान पत्र विवरण (आधार/अन्य)</th>
              <th className="border border-slate-400 px-2 py-2.5">लाने वाले व्यक्ति / अस्पताल / पुलिस का विवरण व मो. नं.</th>
              <th className="border border-slate-400 px-2 py-2.5 w-28">स्वास्थ्य स्थिति एवं रक्त समूह</th>
              <th className="border border-slate-400 px-2 py-2.5 w-28">थाना सूचना पत्रांक व दिनांक</th>
              <th className="border border-slate-400 px-2 py-2.5 w-28">निवासी व प्रभारी के हस्ताक्षर</th>
            </tr>
          </thead>
          <tbody>
            {REGISTER_ROWS.map((num) => (
              <tr key={num} className="h-10 bg-white">
                <td className="border border-slate-400 px-2 py-2 text-center font-semibold">{num}.</td>
                <td className="border border-slate-400 px-2 py-2">&nbsp;</td>
                <td className="border border-slate-400 px-2 py-2">&nbsp;</td>
                <td className="border border-slate-400 px-2 py-2">&nbsp;</td>
                <td className="border border-slate-400 px-2 py-2">&nbsp;</td>
                <td className="border border-slate-400 px-2 py-2">&nbsp;</td>
                <td className="border border-slate-400 px-2 py-2">&nbsp;</td>
                <td className="border border-slate-400 px-2 py-2">&nbsp;</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Register Maintenance Instructions */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs sm:text-sm text-slate-800">
        <p className="font-extrabold text-slate-900">रजिस्टर संधारण हेतु आवश्यक निर्देश:</p>
        <ul className="list-disc pl-5 space-y-1.5 leading-relaxed">
          <li>प्रत्येक नए बुजुर्ग के आगमन के 24 घंटे के भीतर इस रजिस्टर में प्रविष्टि (Entry) करना अनिवार्य है।</li>
          <li>
            प्रवेश के समय बुजुर्ग की एक पासपोर्ट साइज फोटो अलग से व्यक्तिगत फाइल में चिपकाएं तथा पुलिस रिसीविंग व
            अस्पताल डिस्चार्ज पेपर संलग्न रखें।
          </li>
        </ul>
      </div>

      {/* Footer note */}
      <p className="text-center text-[11px] text-slate-500 pt-1">
        आधिकारिक अभिलेख – लव कुश सेवा ट्रस्ट, राजगीर (नालंदा) | वेबसाइट: www.luvkushsevatrust.in
      </p>
    </section>
  );
};
