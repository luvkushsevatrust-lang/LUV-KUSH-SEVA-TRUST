import React from 'react';
import { useTrust } from '../context/TrustContext';
import { BG_THEMES } from '../data/bgThemeConfig';
import { BgTheme } from '../types';
import { SafeImage } from './SafeImage';
import {
  Heart,
  Phone,
  Mail,
  MapPin,
  Shield,
  CreditCard,
  UserCheck,
  Palette,
  Award,
} from 'lucide-react';
import { TRUST_EMBLEM_LOGO } from '../assets';

export const Footer: React.FC = () => {
  const { setCurrentPage, language, t, settings, bgTheme, setBgTheme } = useTrust();

  const handleNav = (pageId: string) => {
    setCurrentPage(pageId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-slate-950 text-slate-300 pt-14 pb-8 border-t-4 border-red-600 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-10">
          {/* Column 1: Trust Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-full bg-white border-2 border-amber-400 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow">
                <SafeImage
                  src={settings.logoUrl || TRUST_EMBLEM_LOGO}
                  alt="Luv Kush Seva Trust Emblem"
                  className="w-full h-full object-contain rounded-full"
                  loading="lazy"
                />
              </div>
              <div>
                <h3 className="text-white font-black text-lg leading-snug">
                  {language === 'en' ? 'Luv Kush Seva Trust' : 'लव कुश सेवा ट्रस्ट'}
                </h3>
                <p className="text-xs text-amber-400 font-bold">
                  {language === 'en' ? 'Rajgir, Nalanda, Bihar' : 'राजगीर, नालंदा, बिहार'}
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              “{language === 'en' ? 'Service is Our Duty, Humanity is Our Religion' : 'सेवा ही हमारा धर्म, मानवता ही हमारा कर्म।'}”
              <br />
              <span className="text-xs text-slate-400 block mt-1.5">{t.footer.trustDesc}</span>
            </p>

            <div className="pt-3 border-t border-slate-800 text-xs space-y-1 text-slate-400">
              <p className="text-amber-300 font-bold">{t.banner.govtRegd}</p>
              <p className="font-mono text-slate-300">
                {t.banner.regNumberLabel}: {settings.registrationNumber}
              </p>
              <p>
                {t.footer.chairpersonText}:{' '}
                <span className="text-white font-semibold">
                  {language === 'en' ? 'Satyendra Kumar' : settings.chairpersonName}
                </span>
              </p>
            </div>
          </div>

          {/* Column 2: Services */}
          <div>
            <h4 className="text-white font-bold text-base mb-4 pb-2 border-b border-slate-800 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              <span>{t.footer.servicesTitle}</span>
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  onClick={() => handleNav('service-orphanage')}
                  className="text-slate-300 hover:text-amber-300 transition-colors text-left cursor-pointer"
                >
                  {t.nav.orphanage}
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('service-oldage')}
                  className="text-slate-300 hover:text-amber-300 transition-colors text-left cursor-pointer"
                >
                  {t.nav.oldAge}
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('service-widow')}
                  className="text-slate-300 hover:text-amber-300 transition-colors text-left cursor-pointer"
                >
                  {t.nav.widow}
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('service-education')}
                  className="text-slate-300 hover:text-amber-300 transition-colors text-left cursor-pointer"
                >
                  {t.nav.education}
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('service-medical')}
                  className="text-slate-300 hover:text-amber-300 transition-colors text-left cursor-pointer"
                >
                  {t.nav.medical}
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('senior-respect-card')}
                  className="text-amber-300 hover:text-white font-semibold transition-colors text-left cursor-pointer"
                >
                  {language === 'en' ? 'Senior Citizen Respect Card' : 'बुजुर्ग सम्मान कार्ड'}
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('kanya-vivah-registration')}
                  className="text-rose-300 hover:text-white font-semibold transition-colors text-left cursor-pointer"
                >
                  {language === 'en'
                    ? 'Apply for Kanya Vivah Assistance'
                    : 'कन्या विवाह सहायता हेतु आवेदन करें'}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Quick Links */}
          <div>
            <h4 className="text-white font-bold text-base mb-4 pb-2 border-b border-slate-800 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>{t.footer.quickLinksTitle}</span>
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  onClick={() => handleNav('about')}
                  className="text-slate-300 hover:text-amber-300 transition-colors text-left cursor-pointer"
                >
                  {t.nav.about}
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('volunteer-registration')}
                  className="text-slate-300 hover:text-amber-300 transition-colors text-left flex items-center gap-2 cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t.nav.volunteer}</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('student-registration')}
                  className="text-slate-300 hover:text-amber-300 transition-colors text-left cursor-pointer"
                >
                  {t.nav.studentRegistration}
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('id-card')}
                  className="text-sky-300 hover:text-white transition-colors text-left flex items-center gap-2 font-semibold cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5 text-sky-400" />
                  <span>{t.nav.idCard}</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('membership')}
                  className="text-indigo-300 hover:text-white transition-colors text-left flex items-center gap-2 font-semibold cursor-pointer"
                >
                  <Award className="w-3.5 h-3.5 text-amber-300" />
                  <span>{language === 'en' ? 'Become a Member (₹5,000)' : 'सदस्य बनें (₹5,000)'}</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('donation')}
                  className="text-amber-400 hover:text-amber-300 transition-colors text-left flex items-center gap-2 font-bold cursor-pointer"
                >
                  <Heart className="w-3.5 h-3.5 fill-red-500 text-red-500" />
                  <span>{t.nav.donate}</span>
                </button>
              </li>
              <li className="pt-2">
                <button
                  onClick={() => handleNav('admin-login')}
                  className="text-slate-500 hover:text-slate-300 text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>{t.nav.adminLogin}</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact */}
          <div>
            <h4 className="text-white font-bold text-base mb-4 pb-2 border-b border-slate-800 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>{t.footer.contactTitle}</span>
            </h4>
            <div className="space-y-3 text-sm text-slate-300">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-red-500 shrink-0 mt-1" />
                <span className="leading-relaxed text-xs sm:text-sm">
                  {language === 'en'
                    ? 'Raispar, Near Cricket Stadium, Rajgir - 803116, Nalanda, Bihar'
                    : settings.address}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <a
                  href={`tel:${settings.phone}`}
                  className="hover:text-white font-mono text-emerald-300 font-bold"
                >
                  +91 {settings.phone}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-sky-400 shrink-0" />
                <a
                  href={`mailto:${settings.email}`}
                  className="font-mono text-xs hover:text-white break-all"
                >
                  {settings.email}
                </a>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => handleNav('contact')}
                  className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl text-center transition-colors shadow cursor-pointer"
                >
                  {language === 'en' ? 'Send Message' : 'संदेश भेजें'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal & Theme Sub-footer */}
        <div className="pt-6 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center text-xs text-slate-400 gap-4">
          <p className="text-center md:text-left">
            © 2026{' '}
            {language === 'en'
              ? 'Luv Kush Seva Trust, Rajgir (Nalanda, Bihar). All rights reserved.'
              : 'लव कुश सेवा ट्रस्ट, राजगीर (नालंदा, बिहार)। सर्वाधिकार सुरक्षित।'}
          </p>

          {/* Background Theme Selector */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Palette className="w-3.5 h-3.5 text-amber-400" />
              <span>{language === 'en' ? 'Background' : 'पृष्ठभूमि'}:</span>
            </span>
            <div className="flex items-center gap-1.5 bg-slate-900 px-2.5 py-1 rounded-full border border-slate-700">
              {(Object.keys(BG_THEMES) as BgTheme[]).map((key) => {
                const theme = BG_THEMES[key];
                const isSelected = bgTheme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setBgTheme(key)}
                    title={language === 'en' ? theme.nameEn : theme.nameHi}
                    className={`w-3.5 h-3.5 rounded-full transition-transform cursor-pointer ${
                      isSelected
                        ? 'ring-2 ring-amber-400 scale-110 border border-white'
                        : 'border border-slate-500 opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: theme.bgHex }}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-5">
            <button
              onClick={() => handleNav('privacy-policy')}
              className="text-slate-300 hover:text-amber-300 font-semibold transition-colors underline-offset-4 hover:underline cursor-pointer"
            >
              {t.footer.privacyPolicy}
            </button>
            <button
              onClick={() => handleNav('terms')}
              className="text-slate-300 hover:text-amber-300 font-semibold transition-colors underline-offset-4 hover:underline cursor-pointer"
            >
              {t.footer.terms}
            </button>
            <button
              onClick={() => handleNav('contact')}
              className="text-slate-300 hover:text-amber-300 transition-colors cursor-pointer"
            >
              {t.nav.contact}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
