import React from 'react';
import { useTrust } from '../context/TrustContext';
import { MapPin, Phone, Heart, ShieldCheck, Search } from 'lucide-react';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeColorSwitcher } from './ThemeColorSwitcher';
import { SafeImage } from './SafeImage';
import { TRUST_EMBLEM_LOGO } from '../assets';

interface TrustBannerHeaderProps {
  onOpenStatusModal?: () => void;
}

export const TrustBannerHeader: React.FC<TrustBannerHeaderProps> = ({ onOpenStatusModal }) => {
  const { settings, setCurrentPage, language, t } = useTrust();

  const activeLogoSrc = settings.logoUrl || TRUST_EMBLEM_LOGO;

  return (
    <div className="w-full shadow-md select-none overflow-hidden">
      {/* Top Crimson Bar */}
      <div className="bg-gradient-to-r from-red-800 via-red-700 to-orange-700 text-white py-1.5 px-3 sm:px-4 border-b border-amber-400/40">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          {/* Left: Registration Status */}
          <div className="hidden md:flex items-center gap-1.5 font-semibold text-amber-200">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>{t.banner.govtRegd}</span>
            <span className="text-white/40">|</span>
            <span className="font-mono text-white">
              {t.banner.regNumberLabel}: {settings.registrationNumber}
            </span>
          </div>

          {/* Center: Motto */}
          <div className="flex-1 text-center font-bold tracking-wide text-amber-100 flex items-center justify-center gap-1.5 truncate">
            <Heart className="w-3.5 h-3.5 text-amber-300 fill-amber-300 shrink-0 hidden sm:inline" />
            <span className="truncate">
              {language === 'en'
                ? '“Service is Our Duty, Humanity is Our Religion”'
                : '“सेवा ही हमारा धर्म, मानवता ही हमारा कर्म।”'}
            </span>
          </div>

          {/* Right: Theme Color & Language Switchers */}
          <div className="shrink-0 flex items-center gap-2">
            <ThemeColorSwitcher />
            <LanguageSwitcher />
          </div>
        </div>
      </div>

      {/* Main Vibrant Banner */}
      <div className="bg-gradient-to-r from-sky-50 via-white to-amber-50/70 py-3 sm:py-4 px-3 sm:px-6 border-b-2 border-red-600/80">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-4">
          {/* Left & Center: Official Emblem + Trust Name */}
          <div
            onClick={() => setCurrentPage('home')}
            className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-3 sm:gap-4 cursor-pointer group"
            title={language === 'en' ? 'Luv Kush Seva Trust - Home' : 'लव कुश सेवा ट्रस्ट - मुख्य पृष्ठ'}
          >
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full border-[3px] border-amber-400 p-1 bg-white shadow-lg overflow-hidden flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <SafeImage
                src={activeLogoSrc}
                alt="Luv Kush Seva Trust Emblem"
                className="w-full h-full object-contain rounded-full"
                loading="eager"
              />
            </div>

            <div className="space-y-1">
              <div className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight leading-none drop-shadow-xs">
                <span className="text-red-700">LUV KUSH</span>{' '}
                <span className="text-blue-900">SEVA TRUST</span>
              </div>
              <p className="text-sm sm:text-base font-extrabold text-slate-800">
                {language === 'en'
                  ? 'Registered Charitable Trust • Rajgir, Nalanda, Bihar – 803116'
                  : `${settings.nameHi}, राजगीर (नालंदा, बिहार – 803116)`}
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-mono font-bold">
                  {t.banner.regNumberLabel}: {settings.registrationNumber}
                </span>
                <span className="text-red-700 font-bold">
                  {language === 'en'
                    ? 'Selfless Service is the Highest Duty'
                    : settings.secondaryTagline}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Chairperson, Helpline & Application Status */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-center sm:items-stretch lg:items-end gap-2 shrink-0 w-full sm:w-auto">
            <div className="bg-gradient-to-r from-red-700 to-red-800 text-white rounded-xl px-4 py-2 text-center lg:text-right shadow-md border border-amber-300/60 w-full sm:w-auto">
              <span className="block text-[10px] font-bold text-amber-300 uppercase tracking-wider">
                {language === 'en' ? 'Founder & Chairperson' : 'संस्थापक एवं अध्यक्ष'}
              </span>
              <strong className="block text-sm sm:text-base font-black text-white">
                {language === 'en' ? 'Satyendra Kumar' : settings.chairpersonName}
              </strong>
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-end gap-2 text-xs font-bold text-slate-700">
              {onOpenStatusModal && (
                <button
                  type="button"
                  onClick={onOpenStatusModal}
                  className="inline-flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 px-3 py-1 rounded-full font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Search className="w-3.5 h-3.5 text-blue-700" />
                  <span>{t.nav.appStatus}</span>
                </button>
              )}
              <a
                href={`tel:${settings.phone}`}
                className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full font-mono transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                <span>+91 {settings.phone}</span>
              </a>
              <span className="hidden xl:inline-flex items-center gap-1 text-slate-600">
                <MapPin className="w-3.5 h-3.5 text-red-600" />
                <span>{language === 'en' ? 'Raispar, Rajgir' : 'राइसपर, राजगीर'}</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
