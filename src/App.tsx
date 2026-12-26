import React, { useEffect, useState } from 'react';
import { TrustProvider, useTrust } from './context/TrustContext';
import { TrustBannerHeader } from './components/TrustBannerHeader';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ApplicationStatusModal } from './components/ApplicationStatusModal';
import { PrintableReceipt } from './components/PrintableReceipt';
import { PrintableIdCard } from './components/PrintableIdCard';
import { IdCardVerificationModal } from './components/IdCardVerificationModal';
import { SEOHead } from './components/SEOHead';
import { TrustChatbot } from './components/TrustChatbot';

// Pages
import { HomePage } from './pages/HomePage';
import { AboutPage, ServicesPage } from './pages/AboutPage';
import { ServiceRegistrationPage } from './pages/ServiceRegistrationPage';
import { VolunteerRegistrationPage } from './pages/VolunteerRegistrationPage';
import { DonationPage } from './pages/DonationPage';
import { StudentRegistrationPage } from './pages/StudentRegistrationPage';
import { StudentLoginPage } from './pages/StudentLoginPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { IdCardPortalPage } from './pages/IdCardPortalPage';
import { ContactPage } from './pages/ContactPage';
import { LoginPage } from './pages/LoginPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CareerPage } from './pages/CareerPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsPage } from './pages/TermsPage';
import { MembershipPage } from './pages/MembershipPage';
import { KanyaVivahPage } from './pages/KanyaVivahPage';
import { SeniorRespectCardPage } from './pages/SeniorRespectCardPage';
import { OrphanagePdfContent } from './components/OrphanagePdfContent';
import { OldAgePdfContent } from './components/OldAgePdfContent';
import { BG_THEMES } from './data/bgThemeConfig';
import { SeniorRespectService } from './lib/seniorRespectService';

const AppContent: React.FC = () => {
  const {
    currentPage,
    activeReceipt,
    activeIdCard,
    setActiveIdCard,
    verifyModalCard,
    setVerifyModalCard,
    bgTheme,
  } = useTrust();
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    // Sync any earlier local-only Senior Citizen Respect Card forms to Supabase cloud
    SeniorRespectService.syncPendingLocalApplications().catch(() => {});
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  // Smooth scroll-reveal animation across sections and cards on page switch
  useEffect(() => {
    const mainEl = document.querySelector('main');
    if (!mainEl) return;

    const targets = Array.from(
      mainEl.querySelectorAll<HTMLElement>('section, form, article')
    );

    if (targets.length === 0) return;

    if (typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('lkst-reveal-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('lkst-reveal-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: '0px 0px -30px 0px' }
    );

    targets.forEach((el, idx) => {
      if (idx === 0) {
        el.classList.remove('lkst-reveal');
        el.classList.add('lkst-reveal-visible');
      } else {
        el.classList.add('lkst-reveal');
        observer.observe(el);
      }
    });

    // Safety fallback so nothing ever stays invisible
    const fallbackTimer = window.setTimeout(() => {
      targets.forEach((el) => el.classList.add('lkst-reveal-visible'));
    }, 1200);

    return () => {
      window.clearTimeout(fallbackTimer);
      observer.disconnect();
    };
  }, [currentPage]);

  const currentTheme = BG_THEMES[bgTheme] || BG_THEMES.sandalwood;

  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage />;
      case 'about':
        return <AboutPage />;
      case 'services':
        return <ServicesPage />;
      case 'service-orphanage':
        return (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
            <OrphanagePdfContent showActions={true} />
          </div>
        );
      case 'service-oldage':
        return (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
            <OldAgePdfContent showActions={true} />
          </div>
        );
      case 'orphanage-registration':
        return <ServiceRegistrationPage initialCategory="orphanage" />;
      case 'old-age-registration':
        return <ServiceRegistrationPage initialCategory="old_age" />;
      case 'widow-registration':
        return <ServiceRegistrationPage initialCategory="widow" />;
      case 'education-registration':
        return <ServiceRegistrationPage initialCategory="education" />;
      case 'medical-registration':
        return <ServiceRegistrationPage initialCategory="medical" />;
      case 'kanya-vivah-registration':
      case 'kanya-vivah':
        return <KanyaVivahPage />;
      case 'senior-respect-card':
      case 'bujurg-samman-card':
        return <SeniorRespectCardPage />;
      case 'volunteer-registration':
        return <VolunteerRegistrationPage />;
      case 'donation':
        return <DonationPage />;
      case 'membership':
        return <MembershipPage />;
      case 'student-registration':
        return <StudentRegistrationPage />;
      case 'student-login':
        return <StudentLoginPage />;
      case 'student-dashboard':
        return <StudentDashboardPage />;
      case 'careers':
      case 'career':
        return <CareerPage />;
      case 'id-card':
      case 'admit-card': // legacy alias safely mapped to ID card portal
        return <IdCardPortalPage />;
      case 'contact':
        return <ContactPage />;
      case 'login':
        return <LoginPage />;
      case 'admin-login':
        return <AdminLoginPage />;
      case 'admin-dashboard':
        return <AdminDashboardPage />;
      case 'privacy':
      case 'privacy-policy':
        return <PrivacyPolicyPage />;
      case 'terms':
        return <TermsPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div 
      className="min-h-screen flex flex-col text-stone-900 transition-colors duration-300"
      style={{ backgroundColor: currentTheme.bgHex }}
    >
      {/* Dynamic SEO & Social Metadata Head */}
      <SEOHead />

      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm no-print">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Top Authentic Banner - faithful to uploaded reference */}
      <div className="no-print">
        <TrustBannerHeader onOpenStatusModal={() => setStatusModalOpen(true)} />
        <Navbar onOpenStatusModal={() => setStatusModalOpen(true)} />
      </div>

      {/* Main Dynamic View */}
      <main className={`flex-1 ${activeIdCard || activeReceipt ? 'no-print' : ''}`}>
        <div key={currentPage} className="lkst-page-open">
          {renderCurrentPage()}
        </div>
      </main>

      {/* Footer */}
      <Footer />

      {/* Global Modals & Dialogs */}
      <ApplicationStatusModal
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
      />

      <PrintableReceipt />

      {/* ID Card Print & Wallet Viewer Modal */}
      <PrintableIdCard
        card={activeIdCard}
        onClose={() => setActiveIdCard(null)}
      />

      {/* ID Card Security Verification Modal */}
      <IdCardVerificationModal
        card={verifyModalCard}
        onClose={() => setVerifyModalCard(null)}
      />

      {/* Floating Trust AI Assistant Chatbot */}
      <TrustChatbot />
    </div>
  );
};

export default function App() {
  return (
    <TrustProvider>
      <AppContent />
    </TrustProvider>
  );
}
