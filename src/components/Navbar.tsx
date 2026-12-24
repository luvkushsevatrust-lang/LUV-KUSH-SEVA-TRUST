import React, { useState } from 'react';
import { useTrust } from '../context/TrustContext';
import { SafeImage } from './SafeImage';
import { TRUST_EMBLEM_LOGO } from '../assets';
import {
  Menu,
  X,
  Heart,
  CreditCard,
  Search,
  LogIn,
  GraduationCap,
  Shield,
  ChevronDown,
  LogOut,
  Briefcase,
  Award,
} from 'lucide-react';

interface NavbarProps {
  onOpenStatusModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenStatusModal }) => {
  const {
    currentPage,
    setCurrentPage,
    isAdmin,
    adminLogout,
    currentStudent,
    studentLogout,
    language,
    t,
    settings,
  } = useTrust();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [servicesDropdownOpen, setServicesDropdownOpen] = useState(false);
  const [loginDropdownOpen, setLoginDropdownOpen] = useState(false);

  const navLinks = [
    { id: 'home', label: t.nav.home },
    { id: 'about', label: t.nav.about },
    {
      id: 'services',
      label: t.nav.services,
      hasDropdown: true,
      items: [
        { id: 'service-orphanage', label: t.nav.orphanage },
        { id: 'service-oldage', label: t.nav.oldAge },
        { id: 'service-widow', label: t.nav.widow },
        { id: 'service-education', label: t.nav.education },
        { id: 'service-medical', label: t.nav.medical },
        {
          id: 'senior-respect-card',
          label:
            language === 'en'
              ? 'Senior Citizen Respect Card'
              : 'बुजुर्ग सम्मान कार्ड',
        },
        {
          id: 'kanya-vivah-registration',
          label:
            language === 'en'
              ? 'Apply for Kanya Vivah Assistance'
              : 'कन्या विवाह सहायता हेतु आवेदन करें',
        },
        { id: 'services', label: t.nav.allServices },
      ],
    },
    { id: 'careers', label: t.nav.careers || (language === 'hi' ? 'करियर / नौकरी' : 'Career / Job'), icon: Briefcase },
    { id: 'volunteer-registration', label: t.nav.volunteer },
    { id: 'student-registration', label: t.nav.studentRegistration },
    { id: 'id-card', label: t.nav.idCard, icon: CreditCard },
    { id: 'contact', label: t.nav.contact },
  ];

  const handleNavClick = (pageId: string) => {
    setCurrentPage(pageId);
    setMobileMenuOpen(false);
    setServicesDropdownOpen(false);
    setLoginDropdownOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2">
          {/* Mobile Left: Brand Emblem & Title */}
          <div className="lg:hidden flex items-center min-w-0">
            <button
              onClick={() => handleNavClick('home')}
              className="inline-flex items-center gap-2 py-1 text-left cursor-pointer min-w-0"
            >
              <div className="w-8 h-8 rounded-full border-2 border-amber-400 bg-white p-0.5 overflow-hidden flex items-center justify-center shrink-0">
                <SafeImage
                  src={settings.logoUrl || TRUST_EMBLEM_LOGO}
                  alt="Luv Kush Seva Trust Emblem"
                  className="w-full h-full object-contain rounded-full"
                />
              </div>
              <div className="leading-tight truncate">
                <span className="block text-xs font-black text-red-700 tracking-tight truncate">
                  LUV KUSH SEVA TRUST
                </span>
                <span className="block text-[10px] font-bold text-blue-900 truncate">
                  {settings.nameHi}
                </span>
              </div>
            </button>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-1 min-w-0">
            <nav className="flex items-center gap-0.5 xl:gap-1">
              {navLinks.map((link) => {
                const isActive =
                  currentPage === link.id ||
                  (link.items && link.items.some((item) => item.id === currentPage));

                if (link.hasDropdown) {
                  return (
                    <div
                      key={link.id}
                      className="relative"
                      onMouseEnter={() => setServicesDropdownOpen(true)}
                      onMouseLeave={() => setServicesDropdownOpen(false)}
                    >
                      <button
                        onClick={() => handleNavClick('services')}
                        className={`px-2.5 xl:px-3 py-2 rounded-lg text-xs xl:text-sm font-bold transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'text-slate-700 hover:bg-slate-100 hover:text-red-700'
                        }`}
                      >
                        <span>{link.label}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${
                            servicesDropdownOpen ? 'rotate-180 text-red-600' : ''
                          }`}
                        />
                      </button>

                      {servicesDropdownOpen && (
                        <div className="absolute top-full left-0 w-68 bg-white rounded-xl shadow-xl border border-slate-200 py-2 mt-1 z-50 lkst-dropdown-open">
                          {link.items?.map((item) => (
                            <button
                              key={item.id}
                              onClick={() => handleNavClick(item.id)}
                              className={`w-full text-left px-4 py-2 text-xs sm:text-sm font-semibold transition-colors flex items-center justify-between cursor-pointer ${
                                currentPage === item.id
                                  ? 'bg-red-50 text-red-700 font-bold'
                                  : 'text-slate-700 hover:bg-amber-50 hover:text-red-700'
                              }`}
                            >
                              <span>{item.label}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                const Icon = link.icon;
                return (
                  <button
                    key={link.id}
                    onClick={() => handleNavClick(link.id)}
                    className={`px-2.5 xl:px-3 py-2 rounded-lg text-xs xl:text-sm font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-red-700'
                    }`}
                  >
                    {Icon && <Icon className="w-3.5 h-3.5 text-red-600" />}
                    <span>{link.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Desktop Action Controls */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">

            <button
              onClick={() => handleNavClick('membership')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-700 hover:bg-indigo-800 text-white rounded-lg text-xs font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Award className="w-3.5 h-3.5 text-amber-300" />
              <span>{language === 'en' ? 'Member' : 'सदस्य बनें'}</span>
            </button>

            <button
              onClick={() => handleNavClick('donation')}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white rounded-lg text-xs font-bold shadow-md transition-all cursor-pointer whitespace-nowrap"
            >
              <Heart className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
              <span>{t.nav.donate}</span>
            </button>

            {isAdmin ? (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleNavClick('admin-dashboard')}
                  className="px-3 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs"
                >
                  <Shield className="w-3.5 h-3.5 text-amber-400" />
                  <span>{t.nav.adminDashboard}</span>
                </button>
                <button
                  onClick={adminLogout}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                  title={t.nav.logout}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : currentStudent ? (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleNavClick('student-dashboard')}
                  className="px-3 py-1.5 text-xs font-bold text-white bg-blue-900 hover:bg-blue-950 rounded-lg cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                >
                  <GraduationCap className="w-3.5 h-3.5 text-amber-300" />
                  <span>{t.nav.studentDashboard}</span>
                </button>
                <button
                  onClick={studentLogout}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                  title={t.nav.logout}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div
                className="relative"
                onMouseEnter={() => setLoginDropdownOpen(true)}
                onMouseLeave={() => setLoginDropdownOpen(false)}
              >
                <button className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-800 hover:bg-slate-100 border border-slate-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                  <LogIn className="w-3.5 h-3.5 text-red-600" />
                  <span>{t.nav.login}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      loginDropdownOpen ? 'rotate-180 text-red-600' : ''
                    }`}
                  />
                </button>

                {loginDropdownOpen && (
                  <div className="absolute top-full right-0 w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 mt-1 z-50 lkst-dropdown-open">
                    <button
                      onClick={() => handleNavClick('student-login')}
                      className="w-full text-left px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-900 flex items-center gap-2 cursor-pointer"
                    >
                      <GraduationCap className="w-4 h-4 text-amber-600" />
                      <span>{t.nav.studentLogin}</span>
                    </button>
                    <button
                      onClick={() => handleNavClick('admin-login')}
                      className="w-full text-left px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-red-50 hover:text-red-700 flex items-center gap-2 cursor-pointer"
                    >
                      <Shield className="w-4 h-4 text-red-600" />
                      <span>{t.nav.adminLogin}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mobile Quick Actions & Menu Toggle */}
          <div className="flex items-center gap-1.5 lg:hidden shrink-0">
            <button
              onClick={() => handleNavClick('membership')}
              className="px-2.5 py-1.5 bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 whitespace-nowrap shadow-xs"
            >
              <Award className="w-3.5 h-3.5 text-amber-300" />
              <span>{language === 'en' ? 'Member' : 'सदस्य'}</span>
            </button>
            <button
              onClick={() => handleNavClick('donation')}
              className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-bold flex items-center gap-1 whitespace-nowrap shadow-xs"
            >
              <Heart className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
              <span>{t.nav.donate}</span>
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-800 hover:text-red-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 pt-3 pb-6 space-y-2 shadow-xl lkst-drawer-open">
          <div className="flex items-center gap-2 pb-3 mb-2 border-b border-slate-100">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenStatusModal();
              }}
              className="flex-1 py-2 px-3 bg-blue-50 text-blue-900 border border-blue-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5 text-blue-700" />
              <span>{t.nav.appStatus}</span>
            </button>
            <button
              onClick={() => handleNavClick('id-card')}
              className="flex-1 py-2 px-3 bg-amber-50 text-amber-900 border border-amber-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <CreditCard className="w-3.5 h-3.5 text-amber-700" />
              <span>{t.nav.idCard}</span>
            </button>
          </div>

          <button
            onClick={() => handleNavClick('membership')}
            className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 bg-indigo-50 text-indigo-900 border border-indigo-200"
          >
            <Award className="w-4 h-4 text-indigo-700 shrink-0" />
            <span>{language === 'en' ? 'Become a Life Member (₹5,000)' : 'आजीवन सदस्य बनें (₹5,000)'}</span>
          </button>

          <button
            onClick={() => handleNavClick('senior-respect-card')}
            className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 bg-amber-50 text-orange-900 border border-amber-300"
          >
            <Award className="w-4 h-4 text-orange-700 shrink-0" />
            <span>
              {language === 'en'
                ? 'Senior Citizen Respect Card'
                : 'बुजुर्ग सम्मान कार्ड (आवेदन / जांच)'}
            </span>
          </button>

          <button
            onClick={() => handleNavClick('kanya-vivah-registration')}
            className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 bg-rose-50 text-rose-800 border border-rose-200"
          >
            <Heart className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              {language === 'en'
                ? 'Apply for Kanya Vivah Assistance'
                : 'कन्या विवाह सहायता हेतु आवेदन करें'}
            </span>
          </button>

          <div className="pt-1 space-y-1">
            {navLinks.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-bold ${
                  currentPage === item.id
                    ? 'bg-red-50 text-red-700'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            {isAdmin ? (
              <div className="space-y-2">
                <button
                  onClick={() => handleNavClick('admin-dashboard')}
                  className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2"
                >
                  <Shield className="w-4 h-4 text-amber-400" />
                  <span>{t.nav.adminDashboard}</span>
                </button>
                <button
                  onClick={adminLogout}
                  className="w-full py-2 bg-red-50 text-red-700 border border-red-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t.admin.logoutBtn}</span>
                </button>
              </div>
            ) : currentStudent ? (
              <div className="space-y-2">
                <button
                  onClick={() => handleNavClick('student-dashboard')}
                  className="w-full py-2.5 bg-blue-900 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2"
                >
                  <GraduationCap className="w-4 h-4 text-amber-300" />
                  <span>{t.nav.studentDashboard}</span>
                </button>
                <button
                  onClick={studentLogout}
                  className="w-full py-2 bg-red-50 text-red-700 border border-red-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t.student.logout}</span>
                </button>
              </div>
            ) : (
              <>
                <button
                  onClick={() => handleNavClick('student-login')}
                  className="w-full py-2.5 bg-amber-50 text-amber-900 border border-amber-200 rounded-xl text-sm font-bold flex items-center justify-center gap-2"
                >
                  <GraduationCap className="w-4 h-4 text-amber-700" />
                  <span>{t.nav.studentLogin}</span>
                </button>
                <button
                  onClick={() => handleNavClick('admin-login')}
                  className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2"
                >
                  <Shield className="w-4 h-4 text-amber-400" />
                  <span>{t.nav.adminLogin}</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
