import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  TrustSettings,
  ServiceApplication,
  Student,
  IdCard,
  IdCardStatus,
  IdCardCategory,
  Volunteer,
  Donation,
  Announcement,
  ApplicationStatus,
  BgTheme,
  JobVacancy,
  JobApplication,
  JobApplicationStatus,
  PlacementAddressInfo,
  IdCardOrder,
  MembershipApplication,
  MembershipAuditStatus,
  MembershipRecordStatus,
} from '../types';
import { BG_THEMES } from '../data/bgThemeConfig';
import { Language, Translations, getTranslation } from '../translations';
import {
  INITIAL_TRUST_SETTINGS,
  INITIAL_APPLICATIONS,
  INITIAL_STUDENTS,
  INITIAL_ID_CARDS,
  INITIAL_VOLUNTEERS,
  INITIAL_DONATIONS,
  INITIAL_ANNOUNCEMENTS,
  ID_CARD_CATEGORY_CONFIG,
} from '../data/mockData';
import { INITIAL_JOB_VACANCIES, INITIAL_PLACEMENT_ADDRESS } from '../data/mockJobs';
import { supabase } from '../lib/supabase';
import { SupabaseService } from '../lib/supabaseService';
import { SupabaseCareerService } from '../lib/supabaseCareerService';
import { resolveAssetUrl, TRUST_EMBLEM_LOGO } from '../assets';
import { safeSetItem, safeRemoveItem, cleanupStorageQuota } from '../utils/safeStorage';
import { compressBase64DataUrl } from '../utils/imageCompressor';
import { buildMemberIdCard } from '../utils/idCardHelper';

interface TrustContextType {
  settings: TrustSettings;
  updateSettings: (newSettings: Partial<TrustSettings>) => void;

  // Supabase Cloud Storage Sync
  supabaseStatus: {
    isConnected: boolean;
    isSyncing: boolean;
    lastSyncedAt: string | null;
    error: string | null;
  };
  syncWithSupabase: () => Promise<boolean>;

  applications: ServiceApplication[];
  addApplication: (
    data: Omit<ServiceApplication, 'id' | 'status' | 'submittedAt'>
  ) => ServiceApplication;
  submitKanyaVivahApplication: (
    data: Omit<ServiceApplication, 'id' | 'status' | 'submittedAt'>
  ) => Promise<{ application: ServiceApplication; savedToCloud: boolean }>;
  updateKanyaVivahReview: (
    id: string,
    params: {
      status: ApplicationStatus;
      statusRemarks?: string;
      officeVerifierNotes: string;
      officeApprovedAssistance: string;
      officeApprovedAmount?: number;
      officeVerifiedBy?: string;
    }
  ) => Promise<{ success: boolean; error?: string }>;
  updateKanyaVivahDetails: (
    id: string,
    payload: {
      fullName: string;
      fatherOrHusbandName: string;
      mobile: string;
      aadhaarNumber?: string;
      address: string;
      village: string;
      district: string;
      state: string;
      pinCode: string;
      description?: string;
      kanyaVivah: Partial<NonNullable<ServiceApplication['kanyaVivah']>>;
      kanyaVivahDocs?: ServiceApplication['kanyaVivahDocs'];
    }
  ) => Promise<{ success: boolean; error?: string }>;
  refreshApplications: () => Promise<void>;
  updateApplicationStatus: (
    id: string,
    status: ApplicationStatus,
    remarks?: string
  ) => void;
  updateApplication: (id: string, data: Partial<ServiceApplication>) => void;
  deleteApplication: (id: string) => void;

  students: Student[];
  addStudent: (
    data: Omit<Student, 'id' | 'registrationNumber' | 'status' | 'registeredAt'>
  ) => Student;
  updateStudent: (id: string, data: Partial<Student>) => void;
  updateStudentStatus: (
    id: string,
    status: ApplicationStatus,
    remarks?: string
  ) => void;
  deleteStudent: (id: string) => void;

  // ID Cards
  idCards: IdCard[];
  addIdCard: (data: Omit<IdCard, 'id' | 'createdAt'>) => IdCard;
  updateIdCard: (id: string, data: Partial<IdCard>) => void;
  deleteIdCard: (id: string) => void;
  generateNextCardNumber: () => string;
  generateIdCardForRecord: (
    type: 'application' | 'student' | 'volunteer',
    record: any,
    customStatus?: IdCardStatus
  ) => IdCard;

  volunteers: Volunteer[];
  addVolunteer: (
    data: Omit<Volunteer, 'id' | 'status' | 'registeredAt'>
  ) => Volunteer;
  updateVolunteer: (id: string, data: Partial<Volunteer>) => void;
  updateVolunteerStatus: (
    id: string,
    status: 'Pending' | 'Approved' | 'Active'
  ) => void;
  deleteVolunteer: (id: string) => void;

  donations: Donation[];
  addDonation: (
    data: Omit<Donation, 'id' | 'receiptNumber' | 'isVerified' | 'donatedAt'> & { status?: 'Pending' | 'Approved' | 'Rejected' }
  ) => Donation;
  recordRazorpayDonation: (params: {
    donorName: string;
    mobile: string;
    email?: string;
    address?: string;
    panCard?: string;
    amount: number;
    orderId: string;
    paymentId: string;
    purpose?: string;
    receiptNumber?: string;
  }) => Donation;
  verifyDonation: (id: string, verified: boolean) => void;
  updateDonation: (id: string, updatedData: Partial<Donation>) => void;
  updateDonationStatus: (
    id: string,
    status: 'Pending' | 'Approved' | 'Rejected',
    remarks?: string
  ) => void;
  deleteDonation: (id: string) => void;

  // Smart ID Card Orders (₹200 Service Fee Ledger)
  idCardOrders: IdCardOrder[];
  recordIdCardOrder: (order: Partial<IdCardOrder>) => Promise<boolean>;
  approveIdCardOrder: (orderId: string, adminName?: string) => Promise<boolean>;
  refreshIdCardOrders: () => Promise<void>;

  // Trust Memberships (₹5,000 Life Membership & Admin Audit)
  memberships: MembershipApplication[];
  refreshMemberships: () => Promise<void>;
  auditMembershipRecord: (params: {
    id: string;
    membershipNumber?: string;
    previousAuditStatus?: string;
    auditStatus: MembershipAuditStatus;
    auditNotes: string;
    status?: MembershipRecordStatus;
  }) => Promise<{ success: boolean; error?: string }>;

  announcements: Announcement[];
  addAnnouncement: (item: Omit<Announcement, 'id'>) => void;
  deleteAnnouncement: (id: string) => void;

  // Career & Recruitment (Career / Job Portal)
  jobs: JobVacancy[];
  addJob: (data: Omit<JobVacancy, 'id' | 'postedAt'>) => JobVacancy;
  updateJob: (id: string, data: Partial<JobVacancy>) => void;
  deleteJob: (id: string) => void;
  toggleJobStatus: (id: string) => void;

  jobApplications: JobApplication[];
  submitJobApplication: (
    data: Omit<JobApplication, 'id' | 'status' | 'submittedAt'>
  ) => Promise<JobApplication>;
  updateJobApplicationStatus: (
    id: string,
    newStatus: JobApplicationStatus,
    remarks?: string,
    interview?: { date?: string; time?: string; address?: string }
  ) => Promise<void>;
  deleteJobApplication: (id: string) => void;

  placementAddress: PlacementAddressInfo;
  updatePlacementAddress: (info: Partial<PlacementAddressInfo>) => void;
  uploadPlacementPdf: (file: File) => Promise<{ url: string; fileName: string }>;
  deletePlacementPdf: () => void;

  // Auth
  currentStudent: Student | null;
  studentLogin: (identifier: string, dobOrPass: string) => Promise<boolean>;
  studentLogout: () => void;

  isAdmin: boolean;
  adminLogin: (user: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  adminLogout: () => void;

  // Navigation
  currentPage: string;
  setCurrentPage: (page: string, params?: Record<string, any>) => void;
  pageParams: Record<string, any>;

  // Receipts and Modals
  activeReceipt: { type: 'application' | 'donation' | 'membership'; data: any } | null;
  setActiveReceipt: (receipt: { type: 'application' | 'donation' | 'membership'; data: any } | null) => void;

  activeIdCard: IdCard | null;
  setActiveIdCard: (card: IdCard | null) => void;

  verifyModalCard: IdCard | null;
  setVerifyModalCard: (card: IdCard | null) => void;

  // Search Utilities
  searchApplication: (appId: string, mobile: string) => Promise<ServiceApplication | undefined>;
  searchIdCard: (
    query: string,
    dob?: string
  ) => Promise<{ card?: IdCard; error?: string }>;

  // Internationalization / Bilingual system
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;

  // Background Theme System
  bgTheme: BgTheme;
  setBgTheme: (theme: BgTheme) => void;
}

const TrustContext = createContext<TrustContextType | undefined>(undefined);

export const TrustProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Bilingual Language State ('hi' | 'en') with persistence
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('lkst_language');
    return saved === 'en' ? 'en' : 'hi';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    safeSetItem('lkst_language', lang);
  };

  const t = getTranslation(language);

  // Background Theme State (Default: 'sandalwood' - warm serene sandalwood ivory, not white!)
  const [bgTheme, setBgThemeState] = useState<BgTheme>(() => {
    const saved = localStorage.getItem('lkst_bg_theme') as BgTheme;
    if (saved && ['sandalwood', 'amber', 'sand', 'sage', 'sky', 'white'].includes(saved)) {
      return saved;
    }
    return 'sandalwood';
  });

  const setBgTheme = (theme: BgTheme) => {
    setBgThemeState(theme);
    safeSetItem('lkst_bg_theme', theme);
  };

  // Sync background color with document.body and root html
  useEffect(() => {
    const config = BG_THEMES[bgTheme] || BG_THEMES.sandalwood;
    document.body.style.backgroundColor = config.bgHex;
    document.documentElement.style.backgroundColor = config.bgHex;
  }, [bgTheme]);

  // Persistent Settings
  const [settings, setSettings] = useState<TrustSettings>(() => {
    const saved = localStorage.getItem('lkst_settings');
    if (!saved) return INITIAL_TRUST_SETTINGS;
    try {
      const parsed = JSON.parse(saved);
      const merged: TrustSettings = {
        ...INITIAL_TRUST_SETTINGS,
        ...parsed,
        bankDetails: {
          ...INITIAL_TRUST_SETTINGS.bankDetails,
          ...(parsed?.bankDetails || {}),
        },
        stats: {
          ...INITIAL_TRUST_SETTINGS.stats,
          ...(parsed?.stats || {}),
        },
        idCardConfig: {
          ...INITIAL_TRUST_SETTINGS.idCardConfig,
          ...(parsed?.idCardConfig || {}),
        },
        serviceImages: {
          ...(INITIAL_TRUST_SETTINGS.serviceImages || {}),
          ...(parsed?.serviceImages || {}),
        },
      };

      // Auto-heal address from old spelling if present
      if (
        merged.address &&
        (merged.address.includes('राईसर') ||
          merged.address.includes('Raisar') ||
          merged.address.includes('राइचपार') ||
          merged.address.includes('Raicpar') ||
          merged.address.includes('क्रिकेट स्टेडियम के नजदीक'))
      ) {
        merged.address = 'राइसपर, क्रिकेट स्टेडियम के पास, राजगीर – 803116, नालंदा, बिहार।';
      }

      return merged;
    } catch {
      return INITIAL_TRUST_SETTINGS;
    }
  });

  // Dynamic sync of browser icon/favicon with website logo
  useEffect(() => {
    const iconLinks = document.querySelectorAll<HTMLLinkElement>("link[rel*='icon']");
    if (iconLinks.length > 0) {
      iconLinks.forEach((link) => {
        if (settings.logoUrl) {
          link.href = settings.logoUrl;
        } else {
          link.href = link.sizes?.value?.includes('32') ? '/favicon-32x32.png' : '/favicon.ico';
        }
      });
    }
    const appleTouchLink = document.querySelector<HTMLLinkElement>("link[rel='apple-touch-icon']");
    if (appleTouchLink) {
      appleTouchLink.href = settings.logoUrl || '/apple-touch-icon.png';
    }
  }, [settings.logoUrl]);

  // Persistent Applications
  const [applications, setApplications] = useState<ServiceApplication[]>(() => {
    const saved = localStorage.getItem('lkst_applications');
    return saved ? JSON.parse(saved) : INITIAL_APPLICATIONS;
  });

  // Persistent Students
  const [students, setStudents] = useState<Student[]>(() => {
    const saved = localStorage.getItem('lkst_students');
    return saved ? JSON.parse(saved) : INITIAL_STUDENTS;
  });

  // Helper to deduplicate cards and ensure every card has a strictly unique key/ID
  const sanitizeIdCards = (cards: IdCard[]): IdCard[] => {
    const seenIds = new Set<string>();
    const seenSources = new Set<string>();
    const result: IdCard[] = [];

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      if (!card) continue;

      // Kanya Vivah Sahayata applications do not use ID cards (only Gift Cards)
      const regUpper = String(card.registrationNumber || '').toUpperCase();
      const srcUpper = String(card.sourceId || '').toUpperCase();
      if (
        regUpper.startsWith('LKST-KV-') ||
        srcUpper.startsWith('LKST-KV-') ||
        String(card.category) === 'kanya_vivah'
      ) {
        continue;
      }

      // Deduplicate by source record if present (one card per student/application/volunteer)
      const sourceKey = card.sourceId ? `${card.sourceType || 'card'}-${card.sourceId}` : '';
      if (sourceKey && seenSources.has(sourceKey)) {
        continue;
      }
      if (sourceKey) seenSources.add(sourceKey);

      // Ensure strictly unique ID
      let safeId = card.id;
      if (!safeId || seenIds.has(safeId)) {
        safeId = `LKST-IDC-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
      }
      seenIds.add(safeId);

      result.push({
        ...card,
        id: safeId,
      });
    }

    return result;
  };

  // Persistent ID Cards (replacing Admit Cards)
  const [idCards, setIdCards] = useState<IdCard[]>(() => {
    const saved = localStorage.getItem('lkst_id_cards');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const sanitized = sanitizeIdCards(parsed);
          // Auto-heal localStorage if duplicates were stripped
          if (
            sanitized.length !== parsed.length ||
            sanitized.some((c, idx) => c.id !== parsed[idx]?.id)
          ) {
            safeSetItem('lkst_id_cards', JSON.stringify(sanitized));
          }
          return sanitized;
        }
      } catch {
        // ignore
      }
    }
    return sanitizeIdCards(INITIAL_ID_CARDS);
  });

  // Persistent Volunteers
  const [volunteers, setVolunteers] = useState<Volunteer[]>(() => {
    const saved = localStorage.getItem('lkst_volunteers');
    return saved ? JSON.parse(saved) : INITIAL_VOLUNTEERS;
  });

  // Persistent Donations
  const [donations, setDonations] = useState<Donation[]>(() => {
    const saved = localStorage.getItem('lkst_donations');
    return saved ? JSON.parse(saved) : INITIAL_DONATIONS;
  });

  // Persistent Smart ID Card Orders (₹200 Service Fee Ledger)
  const [idCardOrders, setIdCardOrders] = useState<IdCardOrder[]>(() => {
    const saved = localStorage.getItem('lkst_id_card_orders');
    return saved ? JSON.parse(saved) : [];
  });

  // Trust Memberships (hydrated when authenticated as admin)
  const [memberships, setMemberships] = useState<MembershipApplication[]>([]);

  // Persistent Announcements
  const [announcements, setAnnouncements] = useState<Announcement[]>(() => {
    const saved = localStorage.getItem('lkst_announcements');
    if (!saved) return INITIAL_ANNOUNCEMENTS;
    try {
      const parsed: Announcement[] = JSON.parse(saved);
      return parsed.map((a) => {
        const initMatch = INITIAL_ANNOUNCEMENTS.find((i) => i.id === a.id);
        if (!a.imageUrl && initMatch?.imageUrl) {
          return { ...a, imageUrl: initMatch.imageUrl };
        }
        if (a.imageUrl) {
          return { ...a, imageUrl: resolveAssetUrl(a.imageUrl) };
        }
        return a;
      });
    } catch {
      return INITIAL_ANNOUNCEMENTS;
    }
  });

  // Current authenticated student
  const [currentStudent, setCurrentStudent] = useState<Student | null>(() => {
    const saved = localStorage.getItem('lkst_current_student');
    return saved ? JSON.parse(saved) : null;
  });

  // Persistent Job Vacancies (Career / Recruitment)
  const [jobs, setJobs] = useState<JobVacancy[]>(() => {
    const saved = localStorage.getItem('lkst_career_jobs_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_JOB_VACANCIES;
  });

  // Persistent Job Applications
  const [jobApplications, setJobApplications] = useState<JobApplication[]>(() => {
    const saved = localStorage.getItem('lkst_career_applications_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    return [];
  });

  // Persistent Placement Address
  const [placementAddress, setPlacementAddress] = useState<PlacementAddressInfo>(() => {
    const saved = localStorage.getItem('lkst_career_placement_v1');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return INITIAL_PLACEMENT_ADDRESS;
  });

  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  // Helper to determine initial page from browser URL pathname or SMS/QR deep links
  const getInitialPageFromUrl = (): string => {
    if (typeof window === 'undefined') return 'home';
    const sp = new URLSearchParams(window.location.search);
    if (sp.get('verify_src') || sp.get('download_src')) return 'senior-respect-card';
    if (sp.get('download_card')) return 'id-card';
    const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
    if (!path) return 'home';
    if (path === 'admit-card') return 'id-card';
    return path;
  };

  // Active navigation
  const [currentPage, setCurrentPageState] = useState<string>(() => getInitialPageFromUrl());
  const [pageParams, setPageParams] = useState<Record<string, any>>(() => {
    if (typeof window === 'undefined') return {};
    const sp = new URLSearchParams(window.location.search);
    const verifySrc = (sp.get('verify_src') || '').replace(/[^A-Za-z0-9\-]/g, '').trim().slice(0, 40);
    if (verifySrc) {
      return { tab: 'verify', verifyCode: verifySrc };
    }
    const downloadSrc = (sp.get('download_src') || '').replace(/[^A-Za-z0-9\-]/g, '').trim().slice(0, 40);
    if (downloadSrc) {
      return { tab: 'download', lookupQuery: downloadSrc };
    }
    const downloadCard = (sp.get('download_card') || '').replace(/[^A-Za-z0-9\-]/g, '').trim().slice(0, 40);
    if (downloadCard) {
      return { downloadCard };
    }
    return {};
  });

  // Active Receipts and Modals
  const [activeReceipt, setActiveReceipt] = useState<{
    type: 'application' | 'donation' | 'membership';
    data: any;
  } | null>(null);

  const [activeIdCard, setActiveIdCard] = useState<IdCard | null>(null);
  const [verifyModalCard, setVerifyModalCard] = useState<IdCard | null>(null);

  // Supabase Sync Status Tracking
  const [supabaseStatus, setSupabaseStatus] = useState<{
    isConnected: boolean;
    isSyncing: boolean;
    lastSyncedAt: string | null;
    error: string | null;
  }>({
    isConnected: true,
    isSyncing: false,
    lastSyncedAt: null,
    error: null,
  });

  // Manual or Auto Sync all data to Supabase
  const syncWithSupabase = async (): Promise<boolean> => {
    setSupabaseStatus((prev) => ({ ...prev, isSyncing: true, error: null }));
    try {
      const res = await SupabaseService.syncAllToSupabase({
        applications,
        students,
        idCards,
        volunteers,
        donations,
        announcements,
        settings,
      });
      setSupabaseStatus({
        isConnected: res.success,
        isSyncing: false,
        lastSyncedAt: new Date().toLocaleTimeString(),
        error: res.error || null,
      });
      return res.success;
    } catch (err: any) {
      setSupabaseStatus({
        isConnected: false,
        isSyncing: false,
        lastSyncedAt: null,
        error: err?.message || 'Sync failed',
      });
      return false;
    }
  };

  const PUBLIC_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
  const adminDataLoadedRef = React.useRef(false);
  const careerDataLoadedRef = React.useRef(false);

  const isCacheFresh = (tsKey: string): boolean => {
    try {
      const ts = Number(localStorage.getItem(tsKey) || 0);
      return ts > 0 && Date.now() - ts < PUBLIC_CACHE_TTL_MS;
    } catch {
      return false;
    }
  };

  const markCacheFresh = (tsKey: string) => {
    safeSetItem(tsKey, String(Date.now()));
  };

  const loadAdminDatasets = async (force = false) => {
    if (adminDataLoadedRef.current && !force) return;
    adminDataLoadedRef.current = true;
    try {
      const [
        cloudApps,
        cloudStudents,
        cloudCards,
        cloudVols,
        cloudDonations,
        cloudIdCardOrders,
        cloudMemberships,
        cloudJobApps,
        cloudAnnouncements,
        cloudSettings,
      ] = await Promise.all([
        SupabaseService.fetchApplications(),
        SupabaseService.fetchStudents(),
        SupabaseService.fetchIdCards(),
        SupabaseService.fetchVolunteers(),
        SupabaseService.fetchDonations(),
        SupabaseService.fetchIdCardOrders(),
        SupabaseService.fetchMemberships(),
        SupabaseCareerService.getApplications(),
        SupabaseService.fetchAnnouncements(),
        SupabaseService.fetchSettings(),
      ]);

      if (cloudApps && cloudApps.length > 0) setApplications(cloudApps);
      if (cloudStudents && cloudStudents.length > 0) setStudents(cloudStudents);
      if (cloudCards && cloudCards.length > 0) setIdCards(sanitizeIdCards(cloudCards));
      if (cloudVols && cloudVols.length > 0) setVolunteers(cloudVols);
      if (cloudDonations && cloudDonations.length > 0) setDonations(cloudDonations);
      if (cloudIdCardOrders && cloudIdCardOrders.length > 0) setIdCardOrders(cloudIdCardOrders);
      if (cloudMemberships) setMemberships(cloudMemberships);
      if (cloudJobApps && cloudJobApps.length > 0) setJobApplications(cloudJobApps);
      if (cloudAnnouncements && cloudAnnouncements.length > 0) {
        setAnnouncements(cloudAnnouncements);
        markCacheFresh('lkst_cache_announcements_ts');
      }
      if (cloudSettings) {
        setSettings(cloudSettings);
        markCacheFresh('lkst_cache_settings_ts');

        // Auto-shrink oversized legacy Base64 images (>120KB) in trust_settings once on Admin load
        (async () => {
          try {
            const THRESHOLD = 160_000;
            let changed = false;
            const next: TrustSettings = {
              ...cloudSettings,
              serviceImages: { ...(cloudSettings.serviceImages || {}) },
            };

            if (next.logoUrl && next.logoUrl.startsWith('data:image/') && next.logoUrl.length > THRESHOLD) {
              const c = await compressBase64DataUrl(next.logoUrl, 480, 480, 0.75, 80 * 1024);
              if (c.length < next.logoUrl.length) {
                next.logoUrl = c;
                changed = true;
              }
            }
            if (next.chairpersonPhotoUrl && next.chairpersonPhotoUrl.startsWith('data:image/') && next.chairpersonPhotoUrl.length > THRESHOLD) {
              const c = await compressBase64DataUrl(next.chairpersonPhotoUrl, 600, 600, 0.72, 85 * 1024);
              if (c.length < next.chairpersonPhotoUrl.length) {
                next.chairpersonPhotoUrl = c;
                changed = true;
              }
            }
            if (next.officeBuildingPhotoUrl && next.officeBuildingPhotoUrl.startsWith('data:image/') && next.officeBuildingPhotoUrl.length > THRESHOLD) {
              const c = await compressBase64DataUrl(next.officeBuildingPhotoUrl, 960, 720, 0.72, 95 * 1024);
              if (c.length < next.officeBuildingPhotoUrl.length) {
                next.officeBuildingPhotoUrl = c;
                changed = true;
              }
            }
            if (next.donationQrUrl && next.donationQrUrl.startsWith('data:image/') && next.donationQrUrl.length > THRESHOLD) {
              const c = await compressBase64DataUrl(next.donationQrUrl, 500, 500, 0.75, 80 * 1024);
              if (c.length < next.donationQrUrl.length) {
                next.donationQrUrl = c;
                changed = true;
              }
            }
            for (const key of Object.keys(next.serviceImages || {})) {
              const val = next.serviceImages![key];
              if (val && val.startsWith('data:image/') && val.length > THRESHOLD) {
                const c = await compressBase64DataUrl(val, 800, 600, 0.72, 85 * 1024);
                if (c.length < val.length) {
                  next.serviceImages![key] = c;
                  changed = true;
                }
              }
            }

            if (changed) {
              setSettings(next);
              safeSetItem('lkst_settings', JSON.stringify(next));
              markCacheFresh('lkst_cache_settings_ts');
              await SupabaseService.saveSettings(next);
            }
          } catch {
            // non-critical background optimization
          }
        })();
      }
      setSupabaseStatus((prev) => ({
        ...prev,
        isConnected: true,
        lastSyncedAt: new Date().toLocaleTimeString(),
      }));
    } catch (err: any) {
      adminDataLoadedRef.current = false;
      console.warn('[Supabase] Admin dataset hydration failed:', err?.message);
    }
  };

  // Initial Public Hydration (Settings + Announcements ONLY, TTL-cached) + Admin Session Verification
  useEffect(() => {
    let isMounted = true;
    const loadInitialPublicData = async () => {
      try {
        let verifiedAdmin = false;
        const storedToken = localStorage.getItem('lkst_admin_token');
        if (storedToken) {
          let verifiedByExpress = false;
          let rejectedByExpress = false;
          try {
            const sessionRes = await fetch('/api/admin/session', {
              headers: { Authorization: `Bearer ${storedToken}` },
            });
            const ct = (sessionRes.headers.get('content-type') || '').toLowerCase();
            if (ct.includes('application/json')) {
              const sessionData = await sessionRes.json().catch(() => null);
              if (sessionRes.ok && sessionData?.authenticated === true) {
                verifiedAdmin = true;
                verifiedByExpress = true;
              } else if (sessionRes.status === 401) {
                rejectedByExpress = true;
                safeRemoveItem('lkst_admin_token');
              }
            }
          } catch {
            // Express proxy not present; check Supabase Auth session below
          }

          if (!verifiedByExpress && !rejectedByExpress) {
            const { data: sbSession } = await supabase.auth.getSession();
            if (sbSession?.session?.user?.app_metadata?.role === 'admin') {
              verifiedAdmin = true;
              safeSetItem('lkst_admin_token', sbSession.session.access_token);
            } else {
              safeRemoveItem('lkst_admin_token');
            }
          }
        }
        if (isMounted) {
          setIsAdmin(verifiedAdmin);
        }

        const needSettings =
          !isCacheFresh('lkst_cache_settings_ts') || !localStorage.getItem('lkst_settings');
        const needAnnouncements =
          !isCacheFresh('lkst_cache_announcements_ts') || !localStorage.getItem('lkst_announcements');

        if (needSettings || needAnnouncements) {
          const [cloudSettings, cloudAnnouncements] = await Promise.all([
            needSettings ? SupabaseService.fetchSettings() : Promise.resolve(null),
            needAnnouncements ? SupabaseService.fetchAnnouncements() : Promise.resolve(null),
          ]);
          if (!isMounted) return;
          if (cloudSettings) {
            setSettings(cloudSettings);
            markCacheFresh('lkst_cache_settings_ts');
          }
          if (cloudAnnouncements && cloudAnnouncements.length > 0) {
            setAnnouncements(cloudAnnouncements);
            markCacheFresh('lkst_cache_announcements_ts');
          }
        }

        if (isMounted) {
          setSupabaseStatus((prev) => ({
            ...prev,
            isConnected: true,
            lastSyncedAt: prev.lastSyncedAt || new Date().toLocaleTimeString(),
          }));
        }
      } catch (err: any) {
        console.warn('[Supabase] Initial hydration skipped:', err?.message);
      }
    };

    loadInitialPublicData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Route & Role-Based Lazy Hydration (never loads admin or career data on general public routes)
  useEffect(() => {
    const isAdminRoute = currentPage === 'admin-dashboard' || currentPage === 'admin';
    if (
      (currentPage === 'careers' || currentPage === 'career' || isAdminRoute) &&
      !careerDataLoadedRef.current
    ) {
      careerDataLoadedRef.current = true;
      const needJobs =
        !isCacheFresh('lkst_cache_jobs_ts') || !localStorage.getItem('lkst_career_jobs_v1');
      const needPlacement =
        !isCacheFresh('lkst_cache_placement_ts') ||
        !localStorage.getItem('lkst_career_placement_v1');

      if (needJobs || needPlacement) {
        Promise.all([
          needJobs ? SupabaseCareerService.getJobs() : Promise.resolve(null),
          needPlacement ? SupabaseCareerService.getPlacementAddress() : Promise.resolve(null),
        ]).then(([cloudJobs, cloudPlacement]) => {
          if (cloudJobs && cloudJobs.length > 0) {
            setJobs(cloudJobs);
            markCacheFresh('lkst_cache_jobs_ts');
          }
          if (cloudPlacement) {
            setPlacementAddress(cloudPlacement);
            markCacheFresh('lkst_cache_placement_ts');
          }
        });
      }
    }

    if (isAdmin && isAdminRoute && !adminDataLoadedRef.current) {
      loadAdminDatasets();
    }
  }, [currentPage, isAdmin]);

  // Run storage quota cleanup on initial startup to clear any bloated items
  useEffect(() => {
    cleanupStorageQuota();
  }, []);

  // Sync to LocalStorage safely (prevents QuotaExceededError crashes)
  useEffect(() => {
    safeSetItem('lkst_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    safeSetItem('lkst_applications', JSON.stringify(applications));
  }, [applications]);

  useEffect(() => {
    safeSetItem('lkst_students', JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    safeSetItem('lkst_id_cards', JSON.stringify(idCards));
  }, [idCards]);

  useEffect(() => {
    safeSetItem('lkst_volunteers', JSON.stringify(volunteers));
  }, [volunteers]);

  useEffect(() => {
    safeSetItem('lkst_donations', JSON.stringify(donations));
  }, [donations]);

  useEffect(() => {
    safeSetItem('lkst_announcements', JSON.stringify(announcements));
  }, [announcements]);

  useEffect(() => {
    safeSetItem('lkst_career_jobs_v1', JSON.stringify(jobs));
  }, [jobs]);

  useEffect(() => {
    safeSetItem('lkst_career_applications_v1', JSON.stringify(jobApplications));
  }, [jobApplications]);

  useEffect(() => {
    safeSetItem('lkst_career_placement_v1', JSON.stringify(placementAddress));
  }, [placementAddress]);

  useEffect(() => {
    if (currentStudent) {
      safeSetItem('lkst_current_student', JSON.stringify(currentStudent));
    } else {
      safeRemoveItem('lkst_current_student');
    }
  }, [currentStudent]);

  useEffect(() => {
    if (!isAdmin) {
      safeRemoveItem('lkst_is_admin');
    }
  }, [isAdmin]);

  // Listen to browser Back/Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const page = getInitialPageFromUrl();
      setCurrentPageState(page);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const setCurrentPage = (page: string, params: Record<string, any> = {}) => {
    // If old admit-card route was invoked, redirect cleanly to id-card
    const targetPage = page === 'admit-card' ? 'id-card' : page;
    setCurrentPageState(targetPage);
    setPageParams(params);

    if (typeof window !== 'undefined') {
      const targetPath = targetPage === 'home' ? '/' : `/${targetPage}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ page: targetPage }, '', targetPath);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateSettings = (newSettings: Partial<TrustSettings>) => {
    setSettings((prev) => {
      const updated: TrustSettings = {
        ...prev,
        ...newSettings,
        bankDetails: {
          ...INITIAL_TRUST_SETTINGS.bankDetails,
          ...(prev?.bankDetails || {}),
          ...(newSettings?.bankDetails || {}),
        },
        stats: {
          ...INITIAL_TRUST_SETTINGS.stats,
          ...(prev?.stats || {}),
          ...(newSettings?.stats || {}),
        },
        idCardConfig: {
          ...INITIAL_TRUST_SETTINGS.idCardConfig,
          ...(prev?.idCardConfig || {}),
          ...(newSettings?.idCardConfig || {}),
        },
        serviceImages: {
          ...(prev?.serviceImages || {}),
          ...(newSettings?.serviceImages || {}),
        },
      };
      // Synchronously write to safe localStorage and update TTL
      safeSetItem('lkst_settings', JSON.stringify(updated));
      markCacheFresh('lkst_cache_settings_ts');
      SupabaseService.saveSettings(updated);
      return updated;
    });
  };

  /**
   * Generates next unique ID Card Number (e.g. LKST-2026-000001, LKST-2026-000002)
   * Guaranteed never duplicate.
   */
  const generateNextCardNumber = (): string => {
    const prefix = settings.idCardConfig?.prefix || 'LKST-2026-';

    // Find the highest existing serial number with this prefix
    let maxNum = 0;
    idCards.forEach((card) => {
      if (card.cardNumber.startsWith(prefix)) {
        const numPart = card.cardNumber.replace(prefix, '');
        const parsed = parseInt(numPart, 10);
        if (!isNaN(parsed) && parsed > maxNum) {
          maxNum = parsed;
        }
      }
    });

    const nextVal = Math.max(maxNum + 1, settings.idCardConfig?.nextNumber || 1);

    // Update settings nextNumber for future
    updateSettings({
      idCardConfig: {
        ...settings.idCardConfig,
        nextNumber: nextVal + 1,
      },
    });

    return `${prefix}${String(nextVal).padStart(6, '0')}`;
  };

  const addApplication = (
    data: Omit<ServiceApplication, 'id' | 'status' | 'submittedAt'>
  ): ServiceApplication => {
    const prefix = data.serviceCategory === 'kanya_vivah' ? 'LKST-KV-2026-' : 'LKST-APP-2026-';
    const newId = `${prefix}${Math.floor(1000 + Math.random() * 9000)}`;
    const newApp: ServiceApplication = {
      ...data,
      id: newId,
      status: 'Pending',
      submittedAt: new Date().toISOString(),
    };
    setApplications((prev) => [newApp, ...prev]);
    SupabaseService.saveApplication(newApp);
    return newApp;
  };

  const submitKanyaVivahApplication = async (
    data: Omit<ServiceApplication, 'id' | 'status' | 'submittedAt'>
  ): Promise<{ application: ServiceApplication; savedToCloud: boolean }> => {
    const newId = `LKST-KV-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newApp: ServiceApplication = {
      ...data,
      id: newId,
      serviceCategory: 'kanya_vivah',
      serviceTitleHi: 'कन्या विवाह सहायता',
      status: 'Pending',
      submittedAt: new Date().toISOString(),
    };
    const savedToCloud = await SupabaseService.saveApplication(newApp);
    // Strip heavy optional Base64 doc blobs from local state cache (they are safely stored in Supabase and fetched lazily in Admin)
    const lightApp: ServiceApplication = { ...newApp, kanyaVivahDocs: undefined };
    setApplications((prev) => [lightApp, ...prev.filter((a) => a.id !== lightApp.id)]);
    return { application: newApp, savedToCloud };
  };

  const updateKanyaVivahReview = async (
    id: string,
    params: {
      status: ApplicationStatus;
      statusRemarks?: string;
      officeVerifierNotes: string;
      officeApprovedAssistance: string;
      officeApprovedAmount?: number;
      officeVerifiedBy?: string;
    }
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await SupabaseService.updateKanyaVivahOfficeReview(id, params);
    const verifiedAt = res.verifiedAt || new Date().toISOString();
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id !== id) return app;
        return {
          ...app,
          status: params.status,
          statusRemarks: params.statusRemarks ?? params.officeVerifierNotes,
          reviewedAt: verifiedAt,
          kanyaVivah: app.kanyaVivah
            ? {
                ...app.kanyaVivah,
                officeVerifierNotes: params.officeVerifierNotes,
                officeApprovedAssistance: params.officeApprovedAssistance,
                officeApprovedAmount:
                  typeof params.officeApprovedAmount === 'number' && params.officeApprovedAmount >= 0
                    ? params.officeApprovedAmount
                    : app.kanyaVivah.officeApprovedAmount,
                officeVerifiedBy: params.officeVerifiedBy || 'Trust Admin',
                officeVerifiedAt: verifiedAt,
              }
            : app.kanyaVivah,
        };
      })
    );
    return { success: res.success, error: res.error };
  };

  const updateKanyaVivahDetails = async (
    id: string,
    payload: {
      fullName: string;
      fatherOrHusbandName: string;
      mobile: string;
      aadhaarNumber?: string;
      address: string;
      village: string;
      district: string;
      state: string;
      pinCode: string;
      description?: string;
      kanyaVivah: Partial<NonNullable<ServiceApplication['kanyaVivah']>>;
      kanyaVivahDocs?: ServiceApplication['kanyaVivahDocs'];
    }
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await SupabaseService.updateKanyaVivahApplicationDetails(id, payload);
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id !== id) return app;
        return {
          ...app,
          fullName: payload.fullName,
          fatherOrHusbandName: payload.fatherOrHusbandName,
          mobile: payload.mobile,
          aadhaarNumber: payload.aadhaarNumber ?? app.aadhaarNumber,
          address: payload.address,
          village: payload.village,
          district: payload.district,
          state: payload.state,
          pinCode: payload.pinCode,
          ...(payload.description !== undefined ? { description: payload.description } : {}),
          kanyaVivah: {
            applicationDate: app.kanyaVivah?.applicationDate || new Date().toISOString().split('T')[0],
            annualIncome: app.kanyaVivah?.annualIncome || '',
            occupation: app.kanyaVivah?.occupation || '',
            brideName: app.kanyaVivah?.brideName || '',
            brideAadhaar: app.kanyaVivah?.brideAadhaar || '',
            brideDob: app.kanyaVivah?.brideDob || '',
            brideAge: app.kanyaVivah?.brideAge || '',
            groomName: app.kanyaVivah?.groomName || '',
            groomDob: app.kanyaVivah?.groomDob || '',
            groomAge: app.kanyaVivah?.groomAge || '',
            groomFatherName: app.kanyaVivah?.groomFatherName || '',
            weddingDate: app.kanyaVivah?.weddingDate || '',
            groomAddress: app.kanyaVivah?.groomAddress || '',
            weddingVenue: app.kanyaVivah?.weddingVenue || '',
            assistanceTypes: app.kanyaVivah?.assistanceTypes || [],
            documentChecklist: app.kanyaVivah?.documentChecklist || {
              brideGroomId: false,
              applicantIncomeRation: false,
              weddingCardOrCertificate: false,
              bankPassbook: false,
            },
            declarationAccepted: app.kanyaVivah?.declarationAccepted ?? true,
            applicantSignatureText: app.kanyaVivah?.applicantSignatureText || payload.fullName,
            ...app.kanyaVivah,
            ...payload.kanyaVivah,
          },
        };
      })
    );
    return { success: res.success, error: res.error };
  };

  const refreshApplications = async () => {
    const latest = await SupabaseService.fetchApplications();
    if (latest) {
      setApplications(latest);
    }
  };

  const updateApplicationStatus = (
    id: string,
    status: ApplicationStatus,
    remarks?: string
  ) => {
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === id) {
          const updated = {
            ...app,
            status,
            statusRemarks: remarks !== undefined ? remarks : app.statusRemarks,
            reviewedAt: new Date().toISOString(),
          };
          SupabaseService.updateApplicationStatusOnly(id, status, updated.statusRemarks);

          // Synchronize associated ID card (not applicable for Kanya Vivah assistance applications)
          if (updated.serviceCategory !== 'kanya_vivah') {
            const existingCard = idCards.find(
              (c) => c.sourceId === id || c.registrationNumber === id
            );
            if (status === 'Approved') {
              if (existingCard) {
                updateIdCard(existingCard.id, { status: 'Active' });
              } else {
                generateIdCardForRecord('application', updated, 'Active');
              }
            } else if (existingCard) {
              updateIdCard(existingCard.id, {
                status: status === 'Rejected' ? 'Rejected' : 'Pending',
              });
            }
          }

          return updated;
        }
        return app;
      })
    );
  };

  const updateApplication = (id: string, data: Partial<ServiceApplication>) => {
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === id) {
          const updated = { ...app, ...data };
          SupabaseService.saveApplication(updated);
          if (updated.serviceCategory !== 'kanya_vivah') {
            if (data.status === 'Approved') {
              const existingCard = idCards.find(
                (c) => c.sourceId === id || c.registrationNumber === id
              );
              if (existingCard) {
                updateIdCard(existingCard.id, {
                  status: 'Active',
                  fullName: data.fullName ?? existingCard.fullName,
                  fatherOrHusbandName: data.fatherOrHusbandName ?? existingCard.fatherOrHusbandName,
                  motherName: data.motherName ?? existingCard.motherName,
                  dob: data.dob ?? existingCard.dob,
                  gender: data.gender ?? existingCard.gender,
                  mobile: data.mobile ?? existingCard.mobile,
                  address: data.address ?? existingCard.address,
                  district: data.district ?? existingCard.district,
                  photoUrl: data.photoUrl !== undefined ? data.photoUrl : existingCard.photoUrl,
                  aadhaarFrontUrl: data.aadhaarFrontUrl !== undefined ? data.aadhaarFrontUrl : existingCard.aadhaarFrontUrl,
                  aadhaarBackUrl: data.aadhaarBackUrl !== undefined ? data.aadhaarBackUrl : existingCard.aadhaarBackUrl,
                });
              } else {
                generateIdCardForRecord('application', updated, 'Active');
              }
            } else {
              const existingCard = idCards.find(
                (c) => c.sourceId === id || c.registrationNumber === id
              );
              if (existingCard) {
                updateIdCard(existingCard.id, {
                  fullName: data.fullName ?? existingCard.fullName,
                  fatherOrHusbandName: data.fatherOrHusbandName ?? existingCard.fatherOrHusbandName,
                  motherName: data.motherName ?? existingCard.motherName,
                  dob: data.dob ?? existingCard.dob,
                  gender: data.gender ?? existingCard.gender,
                  mobile: data.mobile ?? existingCard.mobile,
                  address: data.address ?? existingCard.address,
                  district: data.district ?? existingCard.district,
                  photoUrl: data.photoUrl !== undefined ? data.photoUrl : existingCard.photoUrl,
                  aadhaarFrontUrl: data.aadhaarFrontUrl !== undefined ? data.aadhaarFrontUrl : existingCard.aadhaarFrontUrl,
                  aadhaarBackUrl: data.aadhaarBackUrl !== undefined ? data.aadhaarBackUrl : existingCard.aadhaarBackUrl,
                });
              }
            }
          }
          return updated;
        }
        return app;
      })
    );
  };

  const deleteApplication = (id: string) => {
    setApplications((prev) => {
      const updated = prev.filter((app) => app.id !== id);
      safeSetItem('lkst_applications', JSON.stringify(updated));
      return updated;
    });
    SupabaseService.deleteApplication(id);
  };

  const getTodayLocalIsoDate = (): string => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const isApprovedIdStatus = (status?: IdCardStatus | string): boolean =>
    status === 'Active' || status === 'Approved';

  const computeValidityFromIssueDate = (
    baseDateStr: string,
    category: IdCardCategory | string,
    validityYears: number
  ): string => {
    if (category === 'orphanage' || category === 'old_age' || category === 'membership') {
      return 'आजीवन (Lifetime)';
    }
    const base = new Date(`${baseDateStr}T00:00:00`);
    if (Number.isNaN(base.getTime())) {
      const fallback = new Date();
      fallback.setFullYear(fallback.getFullYear() + validityYears);
      const y = fallback.getFullYear();
      const m = String(fallback.getMonth() + 1).padStart(2, '0');
      const d = String(fallback.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    base.setFullYear(base.getFullYear() + validityYears);
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, '0');
    const d = String(base.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  /**
   * Helper to generate and persist an authentic ID Card for any application, student, or volunteer
   */
  const generateIdCardForRecord = (
    type: 'application' | 'student' | 'volunteer',
    record: any,
    customStatus: IdCardStatus = 'Active'
  ): IdCard => {
    // If an ID card already exists for this record, activate & stamp issue date if newly approved
    const existing = idCards.find(
      (c) =>
        (record.id && c.sourceId === record.id) ||
        (record.registrationNumber && c.registrationNumber === record.registrationNumber) ||
        (record.id && c.registrationNumber === record.id)
    );
    if (existing) {
      if (isApprovedIdStatus(customStatus) && (!isApprovedIdStatus(existing.status) || !existing.issueDate)) {
        updateIdCard(existing.id, { status: customStatus });
      }
      return existing;
    }

    const newCardNumber = generateNextCardNumber();
    const verifCode = `LKST-VRF-${Math.floor(10000 + Math.random() * 90000)}`;
    const validityYears = settings.idCardConfig?.validityYears || 3;
    const approvedNow = isApprovedIdStatus(customStatus);
    const issueDateStr = approvedNow ? getTodayLocalIsoDate() : '';
    const isLifetimeCategory =
      type === 'application' &&
      (record.serviceCategory === 'orphanage' || record.serviceCategory === 'old_age');
    const validTillStr = approvedNow
      ? isLifetimeCategory
        ? 'आजीवन (Lifetime)'
        : computeValidityFromIssueDate(issueDateStr, record.serviceCategory || type, validityYears)
      : '';

    let category: IdCardCategory = 'beneficiary';
    let categoryLabelHi = 'न्यास लाभार्थी पहचान पत्र';
    let cardType = 'Beneficiary ID Card';
    let roleOrClass = '';

    if (type === 'student') {
      category = 'student';
      categoryLabelHi = 'विद्यार्थी पहचान पत्र';
      cardType = 'Student ID Card';
      roleOrClass = record.studentClass || 'विद्यार्थी';
    } else if (type === 'volunteer') {
      category = 'volunteer';
      categoryLabelHi = 'स्वयंसेवक पहचान पत्र';
      cardType = 'Volunteer ID Card';
      roleOrClass = record.occupation ? `${record.occupation} (सेवादार)` : 'सत्यापित सेवादार';
    } else if (type === 'application') {
      switch (record.serviceCategory) {
        case 'orphanage':
          category = 'orphanage';
          categoryLabelHi = 'अनाथ आश्रम पहचान पत्र';
          cardType = 'Orphanage ID Card';
          roleOrClass = 'आश्रम आश्रित';
          break;
        case 'old_age':
          category = 'old_age';
          categoryLabelHi = 'वरिष्ठ नागरिक पहचान पत्र';
          cardType = 'Senior Citizen ID Card';
          roleOrClass = 'वरिष्ठ नागरिक लाभार्थी';
          break;
        case 'widow':
          category = 'widow';
          categoryLabelHi = 'विधवा संबल पहचान पत्र';
          cardType = 'Widow Support ID Card';
          roleOrClass = 'संबल लाभार्थी';
          break;
        case 'education':
          category = 'education';
          categoryLabelHi = 'शिक्षा सहायता पहचान पत्र';
          cardType = 'Education Support ID Card';
          roleOrClass = 'शिक्षा लाभार्थी';
          break;
        case 'medical':
          category = 'medical';
          categoryLabelHi = 'निःशुल्क चिकित्सा सहायता कार्ड';
          cardType = 'Medical Assistance ID Card';
          roleOrClass = 'चिकित्सा लाभार्थी';
          break;
        default:
          category = 'beneficiary';
          categoryLabelHi = 'न्यास लाभार्थी पहचान पत्र';
          cardType = 'Beneficiary ID Card';
          roleOrClass = 'सामान्य लाभार्थी';
      }
    }

    const uniqueCardId = `LKST-IDC-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const newCard: IdCard = {
      id: uniqueCardId,
      cardNumber: newCardNumber,
      sourceType: type,
      sourceId: record.id,
      registrationNumber: record.registrationNumber || record.id,
      fullName: record.name || record.fullName,
      fatherOrHusbandName: record.fatherName || record.fatherOrHusbandName || 'N/A',
      motherName: record.motherName || '',
      dob: record.dob || '2000-01-01',
      gender: record.gender || 'Other',
      mobile: record.mobile,
      emergencyContact: record.emergencyContact || record.mobile,
      address: record.address || 'राजगीर, नालंदा',
      district: record.district || 'नालंदा',
      state: record.state || 'बिहार',
      pinCode: record.pinCode || '803116',
      bloodGroup: record.bloodGroup || 'B+',
      photoUrl: record.photoUrl,
      category,
      categoryLabelHi,
      cardType,
      roleOrClass,
      status: customStatus,
      issueDate: issueDateStr,
      validTill: validTillStr,
      verificationCode: verifCode,
      instructions: [
        'यह पहचान पत्र लव कुश सेवा ट्रस्ट (पंजी BR/2026/1161821) द्वारा जारी अधिकृत परिचय पत्र है।',
        'यह कार्ड अहस्तांतरणीय है। खो जाने पर संस्था कार्यालय राइसपर, राजगीर में तुरंत सूचित करें।',
        'संस्था की निःशुल्क सुविधाओं एवं सहायता प्राप्त करने हेतु यह कार्ड प्रस्तुत करना अनिवार्य है।',
        'सत्यापन हेतु पृष्ठ भाग पर अंकित सुरक्षित QR कोड को किसी भी कैमरे से स्कैन करें।',
      ],
      createdAt: new Date().toISOString(),
    };

    setIdCards((prev) => {
      // Ensure no duplicates by ID or sourceId
      const exists = prev.some(
        (c) => c.id === newCard.id || (record.id && c.sourceId === record.id)
      );
      if (exists) return prev;
      return [newCard, ...prev];
    });
    SupabaseService.saveIdCard(newCard);
    return newCard;
  };

  const addStudent = (
    data: Omit<Student, 'id' | 'registrationNumber' | 'status' | 'registeredAt'>
  ): Student => {
    const uniqueSuffix = adminDataLoadedRef.current
      ? String(100 + students.length + 1)
      : `${String(Date.now()).slice(-3)}${Math.floor(10 + Math.random() * 89)}`;
    const uniqueRegNum = adminDataLoadedRef.current
      ? `LKST-REG-${9800 + students.length + 1}`
      : `LKST-REG-${String(Date.now()).slice(-4)}${Math.floor(10 + Math.random() * 89)}`;
    const newId = `LKST-STU-2026-${uniqueSuffix}`;
    const newRegNum = uniqueRegNum;
    const newStudent: Student = {
      ...data,
      id: newId,
      registrationNumber: newRegNum,
      status: 'Pending',
      registeredAt: new Date().toISOString(),
      password: data.password || 'password123',
    };

    setStudents((prev) => [newStudent, ...prev]);
    SupabaseService.saveStudent(newStudent);

    // Automatically generate a Student ID Card in Pending status (requires admin approval to print/activate)
    const createdCard = generateIdCardForRecord('student', newStudent, 'Pending');
    newStudent.idCardNumber = createdCard.cardNumber;

    return newStudent;
  };

  const updateStudent = (id: string, data: Partial<Student>) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          const updated = { ...s, ...data };
          SupabaseService.saveStudent(updated);

          if (data.status) {
            const existingCard = idCards.find(
              (c) => c.sourceId === id || c.registrationNumber === s.registrationNumber
            );
            if (data.status === 'Approved') {
              if (existingCard) {
                updateIdCard(existingCard.id, { status: 'Active' });
              } else {
                generateIdCardForRecord('student', updated, 'Active');
              }
            } else if (existingCard) {
              updateIdCard(existingCard.id, {
                status: data.status === 'Rejected' ? 'Rejected' : 'Pending',
              });
            }
          }
          return updated;
        }
        return s;
      })
    );
  };

  const updateStudentStatus = (
    id: string,
    status: ApplicationStatus,
    remarks?: string
  ) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          const updated = {
            ...s,
            status,
            statusRemarks: remarks !== undefined ? remarks : s.statusRemarks,
          };
          SupabaseService.updateStudentStatusOnly(id, status);

          const existingCard = idCards.find(
            (c) => c.sourceId === id || c.registrationNumber === s.registrationNumber
          );
          if (status === 'Approved') {
            if (existingCard) {
              updateIdCard(existingCard.id, { status: 'Active' });
            } else {
              generateIdCardForRecord('student', updated, 'Active');
            }
          } else if (existingCard) {
            updateIdCard(existingCard.id, {
              status: status === 'Rejected' ? 'Rejected' : 'Pending',
            });
          }

          return updated;
        }
        return s;
      })
    );
  };

  const deleteStudent = (id: string) => {
    setStudents((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      safeSetItem('lkst_students', JSON.stringify(updated));
      return updated;
    });
    SupabaseService.deleteStudent(id);
  };

  const addIdCard = (data: Omit<IdCard, 'id' | 'createdAt'>): IdCard => {
    const uniqueCardId = `LKST-IDC-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const approvedNow = isApprovedIdStatus(data.status);
    const issueDate = approvedNow ? data.issueDate || getTodayLocalIsoDate() : '';
    const validTill = approvedNow
      ? data.validTill ||
        computeValidityFromIssueDate(
          issueDate,
          data.category,
          settings.idCardConfig?.validityYears || 3
        )
      : '';
    const newCard: IdCard = {
      ...data,
      id: uniqueCardId,
      issueDate,
      validTill,
      createdAt: new Date().toISOString(),
    };
    setIdCards((prev) => [newCard, ...prev.filter((c) => c.id !== uniqueCardId)]);
    SupabaseService.saveIdCard(newCard);
    return newCard;
  };

  const updateIdCard = (id: string, data: Partial<IdCard>) => {
    setIdCards((prev) =>
      prev.map((card) => {
        if (card.id === id) {
          const prevApproved = isApprovedIdStatus(card.status);
          const nextStatus = data.status ?? card.status;
          const nextApproved = isApprovedIdStatus(nextStatus);
          const validityYears = settings.idCardConfig?.validityYears || 3;

          let nextIssueDate = data.issueDate !== undefined ? data.issueDate : card.issueDate;
          let nextValidTill = data.validTill !== undefined ? data.validTill : card.validTill;

          // When newly approved/activated (or missing an issue date while approved), stamp approval date!
          if (nextApproved && (!prevApproved || !nextIssueDate)) {
            const approvedDate = data.issueDate || getTodayLocalIsoDate();
            nextIssueDate = approvedDate;
            const isLifetime =
              (card.validTill && (card.validTill.includes('Lifetime') || card.validTill.includes('आजीवन'))) ||
              card.category === 'orphanage' ||
              card.category === 'old_age' ||
              card.category === 'membership';
            if (isLifetime) {
              nextValidTill = 'आजीवन (Lifetime)';
            } else if (!data.validTill || !prevApproved) {
              nextValidTill = computeValidityFromIssueDate(approvedDate, card.category, validityYears);
            }
          } else if (nextStatus === 'Pending' || nextStatus === 'Rejected') {
            nextIssueDate = '';
            nextValidTill = '';
          }

          const updated: IdCard = {
            ...card,
            ...data,
            issueDate: nextIssueDate,
            validTill: nextValidTill,
            updatedAt: new Date().toISOString(),
          };
          SupabaseService.saveIdCard(updated);
          return updated;
        }
        return card;
      })
    );
  };

  const deleteIdCard = (id: string) => {
    setIdCards((prev) => {
      const updated = prev.filter((card) => card.id !== id && card.cardNumber !== id);
      safeSetItem('lkst_id_cards', JSON.stringify(updated));
      return updated;
    });
    SupabaseService.deleteIdCard(id);
    if (activeIdCard && (activeIdCard.id === id || activeIdCard.cardNumber === id)) {
      setActiveIdCard(null);
    }
  };

  const addVolunteer = (
    data: Omit<Volunteer, 'id' | 'status' | 'registeredAt'>
  ): Volunteer => {
    const newId = `LKST-VOL-2026-${Math.floor(10 + Math.random() * 90)}`;
    const newVol: Volunteer = {
      ...data,
      id: newId,
      status: 'Pending',
      registeredAt: new Date().toISOString(),
    };
    setVolunteers((prev) => [newVol, ...prev]);
    SupabaseService.saveVolunteer(newVol);

    // Automatically generate a Volunteer ID Card in Pending status (requires admin approval to print/activate)
    generateIdCardForRecord('volunteer', newVol, 'Pending');

    return newVol;
  };

  const updateVolunteer = (id: string, data: Partial<Volunteer>) => {
    setVolunteers((prev) => {
      const updatedList = prev.map((v) => {
        if (v.id === id) {
          const updated = { ...v, ...data };
          SupabaseService.saveVolunteer(updated);
          return updated;
        }
        return v;
      });
        safeSetItem('lkst_volunteers', JSON.stringify(updatedList));
        return updatedList;
    });

    // Also synchronize associated ID card if present
    setIdCards((prev) =>
      prev.map((card) => {
        if (card.sourceType === 'volunteer' && (card.sourceId === id || card.registrationNumber === id)) {
          const prevApproved = isApprovedIdStatus(card.status);
          const nextStatus: IdCardStatus =
            data.status === 'Active' || data.status === 'Approved'
              ? 'Active'
              : data.status === 'Pending'
              ? 'Pending'
              : card.status;
          const nextApproved = isApprovedIdStatus(nextStatus);
          const validityYears = settings.idCardConfig?.validityYears || 3;

          let nextIssueDate = card.issueDate;
          let nextValidTill = card.validTill;

          if (nextApproved && (!prevApproved || !nextIssueDate)) {
            nextIssueDate = getTodayLocalIsoDate();
            nextValidTill = computeValidityFromIssueDate(nextIssueDate, card.category, validityYears);
          } else if (nextStatus === 'Pending') {
            nextIssueDate = '';
            nextValidTill = '';
          }

          const updatedCard: IdCard = {
            ...card,
            fullName: data.name ?? card.fullName,
            mobile: data.mobile ?? card.mobile,
            address: data.address ?? card.address,
            district: data.district ?? card.district,
            gender: data.gender ?? card.gender,
            roleOrClass: data.occupation ? `${data.occupation} (सेवादार)` : card.roleOrClass,
            photoUrl: data.photoUrl ?? card.photoUrl,
            aadhaarNumber: data.aadhaarNumber ?? card.aadhaarNumber,
            status: nextStatus,
            issueDate: nextIssueDate,
            validTill: nextValidTill,
            updatedAt: new Date().toISOString(),
          };
          SupabaseService.saveIdCard(updatedCard);
          return updatedCard;
        }
        return card;
      })
    );
  };

  const updateVolunteerStatus = (
    id: string,
    status: 'Pending' | 'Approved' | 'Active'
  ) => {
    setVolunteers((prev) =>
      prev.map((v) => {
        if (v.id === id) {
          const updated = { ...v, status };
          SupabaseService.updateVolunteerStatusOnly(id, status);
          const existingCard = idCards.find(
            (c) => c.sourceId === id || c.registrationNumber === id
          );
          if (status === 'Active' || status === 'Approved') {
            if (existingCard) {
              updateIdCard(existingCard.id, { status: 'Active' });
            } else {
              generateIdCardForRecord('volunteer', updated, 'Active');
            }
          } else if (existingCard) {
            updateIdCard(existingCard.id, { status: 'Pending' });
          }
          return updated;
        }
        return v;
      })
    );
  };

  const deleteVolunteer = (id: string) => {
    setVolunteers((prev) => {
      const updated = prev.filter((v) => v.id !== id);
      safeSetItem('lkst_volunteers', JSON.stringify(updated));
      return updated;
    });
    SupabaseService.deleteVolunteer(id);
  };

  const addDonation = (
    data: Omit<Donation, 'id' | 'receiptNumber' | 'isVerified' | 'donatedAt'> & { status?: 'Pending' | 'Approved' | 'Rejected' }
  ): Donation => {
    const isApproved = data.status === 'Approved';
    const newDon: Donation = {
      ...data,
      id: `don-${Date.now()}`,
      receiptNumber: `LKST-REC-2026-${Math.floor(600 + Math.random() * 400)}`,
      isVerified: isApproved,
      status: data.status || 'Pending',
      approvedAt: isApproved ? new Date().toISOString() : undefined,
      approvedBy: isApproved ? 'Admin' : undefined,
      donatedAt: new Date().toISOString(),
    };
    setDonations((prev) => [newDon, ...prev]);
    SupabaseService.saveDonation(newDon);
    return newDon;
  };

  /**
   * Dedicated Razorpay Verified Donation Recorder
   * Automatically marks status as 'Approved' and unlocks instant receipt generation.
   */
  const recordRazorpayDonation = (params: {
    donorName: string;
    mobile: string;
    email?: string;
    address?: string;
    panCard?: string;
    amount: number;
    orderId: string;
    paymentId: string;
    purpose?: string;
    receiptNumber?: string;
  }): Donation => {
    const newDon: Donation = {
      id: `don-${Date.now()}`,
      receiptNumber: params.receiptNumber || `LKST-REC-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      donorName: params.donorName,
      mobile: params.mobile,
      email: params.email,
      address: params.address,
      panCard: params.panCard,
      amount: params.amount,
      paymentMethod: 'Online (Razorpay)',
      transactionId: params.paymentId,
      message: params.purpose || 'सामान्य धर्मार्थ सहयोग (Razorpay Verified)',
      isVerified: true,
      status: 'Approved',
      paymentGateway: 'razorpay',
      razorpayOrderId: params.orderId,
      razorpayPaymentId: params.paymentId,
      approvedAt: new Date().toISOString(),
      approvedBy: 'Razorpay Auto-Verified',
      donatedAt: new Date().toISOString(),
    };

    setDonations((prev) => {
      const updated = [
        newDon,
        ...prev.filter(
          (d) =>
            d.razorpayPaymentId !== params.paymentId &&
            d.transactionId !== params.paymentId &&
            d.razorpayOrderId !== params.orderId
        ),
      ];
      safeSetItem('lkst_donations', JSON.stringify(updated));
      return updated;
    });

    // Authoritative donation record is already written server-side by verify-razorpay-payment
    setActiveReceipt({ type: 'donation', data: newDon });
    return newDon;
  };

  const recordIdCardOrder = async (order: Partial<IdCardOrder>): Promise<boolean> => {
    const fullOrder: IdCardOrder = {
      id: order.id || `ico-${Date.now()}`,
      orderId: order.orderId || `order_${Date.now()}`,
      paymentId: order.paymentId,
      tier: order.tier || 'general_associate_free',
      applicantId: order.applicantId,
      fullName: order.fullName || 'Anonymous',
      mobile: order.mobile || '',
      email: order.email,
      serviceCategory: order.serviceCategory,
      amountFee: order.amountFee ?? (order.tier === 'special_service_200' ? 200 : 0),
      isPaid: Boolean(order.isPaid),
      adminApproved: Boolean(order.adminApproved),
      adminApprovedAt: order.adminApprovedAt,
      adminApprovedBy: order.adminApprovedBy,
      cardIssued: Boolean(order.cardIssued),
      idCardId: order.idCardId,
      createdAt: order.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setIdCardOrders((prev) => {
      const filtered = prev.filter((o) => o.orderId !== fullOrder.orderId);
      const updated = [fullOrder, ...filtered];
      safeSetItem('lkst_id_card_orders', JSON.stringify(updated));
      return updated;
    });

    return await SupabaseService.saveIdCardOrder(fullOrder);
  };

  const approveIdCardOrder = async (orderId: string, adminName: string = 'Admin'): Promise<boolean> => {
    const order = idCardOrders.find((o) => o.orderId === orderId);
    if (!order) return false;

    // Find applicant to generate active card
    const applicant = applications.find((a) => a.id === order.applicantId) || {
      id: order.applicantId || `app-${Date.now()}`,
      fullName: order.fullName,
      mobile: order.mobile,
      email: order.email,
      serviceCategory: order.serviceCategory || 'beneficiary',
      serviceTitleHi: 'विशेष सेवा (सत्यापित)',
    };

    // Kanya Vivah Sahayata does not issue ID cards
    if (order.serviceCategory === 'kanya_vivah' || applicant.serviceCategory === 'kanya_vivah') {
      return false;
    }

    const newCard = generateIdCardForRecord('application', applicant, 'Active');

    const updatedOrder: IdCardOrder = {
      ...order,
      adminApproved: true,
      adminApprovedAt: new Date().toISOString(),
      adminApprovedBy: adminName,
      cardIssued: true,
      idCardId: newCard.id,
      updatedAt: new Date().toISOString(),
    };

    setIdCardOrders((prev) => {
      const updated = prev.map((o) => (o.orderId === orderId ? updatedOrder : o));
      safeSetItem('lkst_id_card_orders', JSON.stringify(updated));
      return updated;
    });

    await SupabaseService.saveIdCardOrder(updatedOrder);
    return true;
  };

  const refreshIdCardOrders = async () => {
    const fetched = await SupabaseService.fetchIdCardOrders();
    if (fetched) {
      setIdCardOrders(fetched);
      safeSetItem('lkst_id_card_orders', JSON.stringify(fetched));
    }
  };

  const verifyDonation = (id: string, verified: boolean) => {
    setDonations((prev) =>
      prev.map((d) => {
        if (d.id === id) {
          const updated: Donation = {
            ...d,
            isVerified: verified,
            status: verified ? 'Approved' : 'Pending',
            approvedAt: verified ? new Date().toISOString() : undefined,
            approvedBy: verified ? 'Admin' : undefined,
          };
          SupabaseService.saveDonation(updated);
          return updated;
        }
        return d;
      })
    );
  };

  const updateDonation = (id: string, updatedData: Partial<Donation>) => {
    setDonations((prev) =>
      prev.map((d) => {
        if (d.id === id) {
          const isAppr = updatedData.status === 'Approved' || (updatedData.status === undefined && (updatedData.isVerified ?? d.isVerified));
          const updated: Donation = {
            ...d,
            ...updatedData,
            isVerified: isAppr,
            status: updatedData.status || (isAppr ? 'Approved' : (d.status || 'Pending')),
            approvedAt: isAppr ? (d.approvedAt || new Date().toISOString()) : undefined,
          };
          SupabaseService.saveDonation(updated);
          return updated;
        }
        return d;
      })
    );
  };

  const updateDonationStatus = (
    id: string,
    status: 'Pending' | 'Approved' | 'Rejected',
    remarks?: string
  ) => {
    setDonations((prev) =>
      prev.map((d) => {
        if (d.id === id) {
          const isAppr = status === 'Approved';
          const updated: Donation = {
            ...d,
            status,
            isVerified: isAppr,
            approvalRemarks: remarks !== undefined ? remarks : d.approvalRemarks,
            approvedAt: isAppr ? new Date().toISOString() : undefined,
            approvedBy: isAppr ? 'Admin' : undefined,
          };
          SupabaseService.saveDonation(updated);
          return updated;
        }
        return d;
      })
    );
  };

  const deleteDonation = (id: string) => {
    setDonations((prev) => {
      const updated = prev.filter((d) => d.id !== id && d.receiptNumber !== id);
      safeSetItem('lkst_donations', JSON.stringify(updated));
      return updated;
    });
    SupabaseService.deleteDonation(id);
  };

  const addAnnouncement = (item: Omit<Announcement, 'id'>) => {
    const newAnn: Announcement = {
      ...item,
      id: `ann-${Date.now()}`,
    };
    setAnnouncements((prev) => [newAnn, ...prev]);
    SupabaseService.saveAnnouncement(newAnn);
  };

  const deleteAnnouncement = (id: string) => {
    setAnnouncements((prev) => {
      const updated = prev.filter((a) => a.id !== id);
      safeSetItem('lkst_announcements', JSON.stringify(updated));
      return updated;
    });
    SupabaseService.deleteAnnouncement(id);
  };

  const studentLogin = async (identifier: string, dobOrPass: string): Promise<boolean> => {
    const cleanId = identifier.trim().toLowerCase();
    const cleanAuth = dobOrPass.trim();

    let found = students.find(
      (s) =>
        (s.id.toLowerCase() === cleanId ||
          s.registrationNumber.toLowerCase() === cleanId ||
          s.mobile === cleanId) &&
        ((Boolean(s.dob) && s.dob === cleanAuth) ||
          (Boolean(s.password) && s.password === cleanAuth))
    );

    if (!found) {
      const cloudStudent = await SupabaseService.lookupStudentForLogin(identifier);
      if (
        cloudStudent &&
        ((Boolean(cloudStudent.dob) && cloudStudent.dob === cleanAuth) ||
          (Boolean(cloudStudent.password) && cloudStudent.password === cleanAuth))
      ) {
        found = cloudStudent;
        setStudents((prev) => [
          cloudStudent,
          ...prev.filter((s) => s.id !== cloudStudent.id),
        ]);
        const cardRes = await SupabaseService.lookupPublicIdCard(
          cloudStudent.registrationNumber || cloudStudent.id
        );
        if (cardRes?.card) {
          setIdCards((prev) => sanitizeIdCards([cardRes.card!, ...prev]));
        }
      }
    }

    if (found) {
      setCurrentStudent(found);
      return true;
    }
    return false;
  };

  const studentLogout = () => {
    setCurrentStudent(null);
    setCurrentPage('home');
  };

  const adminLogin = async (
    user: string,
    pass: string
  ): Promise<{ success: boolean; error?: string }> => {
    const cleanUser = user.trim();
    const cleanPass = pass.trim();

    if (!cleanUser || !cleanPass) {
      return { success: false, error: 'Username and password are required.' };
    }

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanUser, password: cleanPass }),
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.success && data?.token) {
        safeSetItem('lkst_admin_token', data.token);
        setIsAdmin(true);
        await loadAdminDatasets(true);
        return { success: true };
      }

      if (res.status === 401) {
        return { success: false, error: data?.error || 'Invalid admin credentials.' };
      }

      if (res.status === 503 && !cleanUser.includes('@')) {
        return {
          success: false,
          error: data?.error || 'Server admin authentication is not configured.',
        };
      }
    } catch {
      // Backend proxy unreachable; fall back to Supabase Auth admin sign-in below
    }

    // Fallback: Supabase Auth admin sign-in when deployed without Express server
    if (cleanUser.includes('@')) {
      const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
        email: cleanUser,
        password: cleanPass,
      });
      if (
        !authErr &&
        authData?.session &&
        authData.user?.app_metadata?.role === 'admin'
      ) {
        safeSetItem('lkst_admin_token', authData.session.access_token);
        setIsAdmin(true);
        await loadAdminDatasets(true);
        return { success: true };
      }
      return {
        success: false,
        error: authErr?.message || 'Invalid admin credentials or missing admin role.',
      };
    }

    return {
      success: false,
      error: 'Unable to authenticate admin account. Check backend configuration.',
    };
  };

  const refreshMemberships = async () => {
    const latest = await SupabaseService.fetchMemberships();
    if (latest) {
      setMemberships(latest);
    }
  };

  const auditMembershipRecord = async (params: {
    id: string;
    membershipNumber?: string;
    previousAuditStatus?: string;
    auditStatus: MembershipAuditStatus;
    auditNotes: string;
    status?: MembershipRecordStatus;
  }): Promise<{ success: boolean; error?: string }> => {
    const res = await SupabaseService.auditMembership(params);
    if (res.success) {
      setMemberships((prev) =>
        prev.map((m) =>
          m.id === params.id
            ? {
                ...m,
                auditStatus: params.auditStatus,
                auditNotes: params.auditNotes,
                status: params.status || m.status,
                auditedBy: res.auditedBy || 'Admin',
                auditedAt: res.auditedAt || new Date().toISOString(),
              }
            : m
        )
      );
      return { success: true };
    }
    return { success: false, error: res.error || 'Failed to update audit record.' };
  };

  const adminLogout = () => {
    safeRemoveItem('lkst_admin_token');
    safeRemoveItem('lkst_is_admin');
    supabase.auth.signOut().catch(() => {});
    adminDataLoadedRef.current = false;
    setMemberships([]);
    setIsAdmin(false);
    setCurrentPage('home');
  };

  const searchApplication = async (
    appId: string,
    mobile: string
  ): Promise<ServiceApplication | undefined> => {
    const cleanId = appId.trim().toUpperCase();
    const cleanMobile = mobile.trim();
    const localMatch = applications.find(
      (a) =>
        (a.id.toUpperCase() === cleanId || a.id.includes(cleanId)) &&
        (a.mobile.includes(cleanMobile) || cleanMobile === '')
    );
    if (localMatch) return localMatch;

    const remoteMatch = await SupabaseService.lookupPublicApplication(appId, mobile);
    if (remoteMatch) {
      setApplications((prev) => [remoteMatch, ...prev.filter((a) => a.id !== remoteMatch.id)]);
      if (remoteMatch.status === 'Approved') {
        const cardRes = await SupabaseService.lookupPublicIdCard(remoteMatch.id);
        if (cardRes?.card) {
          setIdCards((prev) => sanitizeIdCards([cardRes.card!, ...prev]));
        }
      }
      return remoteMatch;
    }
    return undefined;
  };

  /**
   * Search ID Card by:
   * 1. ID Card Number (e.g. LKST-2026-000001)
   * 2. Registration/Application/Student ID (e.g. LKST-REG-9801, LKST-APP-2026-1001)
   * 3. Mobile number + DOB (optional)
   */
  const searchIdCard = async (
    query: string,
    dob?: string
  ): Promise<{ card?: IdCard; error?: string }> => {
    const cleanQuery = query.trim().toUpperCase();
    const cleanDob = dob ? dob.trim() : '';

    // 1. Check local cache first (zero network egress for cached/sample cards)
    let found = idCards.find((c) => c.cardNumber.toUpperCase() === cleanQuery);

    if (!found) {
      found = idCards.find(
        (c) =>
          c.registrationNumber.toUpperCase() === cleanQuery ||
          c.sourceId.toUpperCase() === cleanQuery
      );
    }

    if (!found) {
      found = idCards.find(
        (c) =>
          (c.mobile === query.trim() || c.mobile.includes(query.trim())) &&
          (cleanDob === '' || c.dob === cleanDob)
      );
    }

    // 2. Targeted 1-row Supabase lookup if not found in local cache
    let matchedApp = applications.find(
      (a) =>
        a.id.toUpperCase() === cleanQuery ||
        (a.mobile === query.trim() && (cleanDob === '' || a.dob === cleanDob))
    );
    let matchedStudent = students.find(
      (s) =>
        s.registrationNumber.toUpperCase() === cleanQuery ||
        s.id.toUpperCase() === cleanQuery ||
        (s.mobile === query.trim() && (cleanDob === '' || s.dob === cleanDob))
    );

    if (!found && !matchedApp && !matchedStudent) {
      const cloudRes = await SupabaseService.lookupPublicIdCard(query, dob);
      if (cloudRes?.card) {
        const cReg = String(cloudRes.card.registrationNumber || '').toUpperCase();
        const cSrc = String(cloudRes.card.sourceId || '').toUpperCase();
        if (!cReg.startsWith('LKST-KV-') && !cSrc.startsWith('LKST-KV-')) {
          found = cloudRes.card;
          setIdCards((prev) => sanitizeIdCards([cloudRes.card!, ...prev]));
        }
      } else if (cloudRes?.app) {
        matchedApp = cloudRes.app;
        setApplications((prev) => [cloudRes.app!, ...prev.filter((a) => a.id !== cloudRes.app!.id)]);
      } else if (cloudRes?.student) {
        matchedStudent = cloudRes.student;
        setStudents((prev) => [
          cloudRes.student!,
          ...prev.filter((s) => s.id !== cloudRes.student!.id),
        ]);
      }
    }

    // Never return or issue an ID Card for Kanya Vivah Sahayata applications
    const isMatchedKanyaVivah =
      matchedApp?.serviceCategory === 'kanya_vivah' ||
      Boolean(matchedApp?.id && matchedApp.id.toUpperCase().startsWith('LKST-KV-')) ||
      (found &&
        applications.some(
          (a) =>
            a.serviceCategory === 'kanya_vivah' &&
            (a.id === found!.sourceId || a.id === found!.registrationNumber)
        ));

    if (isMatchedKanyaVivah) {
      return {
        error:
          'कन्या विवाह सहायता योजना के लिए पहचान पत्र (ID Card) जारी नहीं किया जाता है। स्वीकृति के पश्चात ट्रस्ट कार्यालय से आधिकारिक उपहार पत्र (Gift Card) प्रदान किया जाता है।',
      };
    }

    if (found) {
      if (found.status === 'Pending') {
        return {
          card: found,
          error:
            'आपका आवेदन सत्यापन प्रक्रिया में है। पहचान पत्र स्वीकृति (Approval) के उपरांत ही सक्रिय व डाउनलोड योग्य होगा।',
        };
      }
      if (found.status === 'Suspended' || found.status === 'Rejected') {
        return {
          card: found,
          error: `यह पहचान पत्र वर्तमान में ${found.status === 'Suspended' ? 'निलंबित (Suspended)' : 'अस्वीकृत (Rejected)'} है। अधिक जानकारी हेतु हेल्पलाइन 9470635412 पर संपर्क करें।`,
        };
      }
      return { card: found };
    }

    if (matchedApp) {
      if (matchedApp.status === 'Approved') {
        const created = generateIdCardForRecord('application', matchedApp, 'Active');
        return { card: created };
      }
      return {
        error: `आवेदन संख्या ${matchedApp.id} प्राप्त हुई, किंतु वर्तमान स्थिति "${matchedApp.status}" है। स्वीकृति के पश्चात पहचान पत्र स्वतः सक्रिय होगा।`,
      };
    }

    if (matchedStudent) {
      const created = generateIdCardForRecord('student', matchedStudent, 'Active');
      return { card: created };
    }

    // 3. Check Trust Memberships (local state + live cloud /api/membership-lookup)
    const rawTrimmed = query.trim();
    const digitsOnly = rawTrimmed.replace(/\D/g, '');
    const last10 = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : rawTrimmed;

    const dobMatches = (memberDob?: string): boolean => {
      if (!cleanDob) return true;
      if (!memberDob) return true;
      const norm = (v: string) => v.trim().replace(/\//g, '-');
      if (norm(memberDob) === norm(cleanDob)) return true;
      // Match DD-MM-YYYY against YYYY-MM-DD
      const parts = norm(memberDob).split('-');
      if (parts.length === 3 && parts[0].length === 2 && parts[2].length === 4) {
        return `${parts[2]}-${parts[1]}-${parts[0]}` === norm(cleanDob);
      }
      return false;
    };

    let matchedMember = memberships.find((m) => {
      const memNum = (m.membershipNumber || '').toUpperCase();
      const recNum = (m.receiptNumber || '').toUpperCase();
      const payId = (m.razorpayPaymentId || '').toUpperCase();
      const mMobile = (m.mobile || '').replace(/\D/g, '');
      const mLast10 = mMobile.length >= 10 ? mMobile.slice(-10) : mMobile;
      const idMatch =
        memNum === cleanQuery ||
        recNum === cleanQuery ||
        m.id.toUpperCase() === cleanQuery ||
        (payId && payId === cleanQuery);
      const mobileMatch = Boolean(last10) && (m.mobile === rawTrimmed || mLast10 === last10);
      return (idMatch || mobileMatch) && dobMatches(m.dob);
    });

    if (!matchedMember && rawTrimmed.length >= 6) {
      const remoteMember = await SupabaseService.lookupConfirmedMembership(rawTrimmed);
      if (remoteMember && dobMatches(remoteMember.dob)) {
        matchedMember = remoteMember;
        setMemberships((prev) => [
          remoteMember,
          ...prev.filter((m) => m.id !== remoteMember.id),
        ]);
      }
    }

    if (matchedMember) {
      const memberCard = buildMemberIdCard(matchedMember);
      if (memberCard.status === 'Suspended') {
        return {
          card: memberCard,
          error:
            'यह सदस्यता पहचान पत्र वर्तमान में निलंबित (Suspended) है। अधिक जानकारी हेतु हेल्पलाइन 9470635412 पर संपर्क करें।',
        };
      }
      if (memberCard.status !== 'Active') {
        return {
          card: memberCard,
          error:
            'आपकी सदस्यता अभी पुष्टि/भुगतान प्रक्रिया में है। सदस्यता पुष्ट (Confirmed) होने के उपरांत ही पहचान पत्र सक्रिय व डाउनलोड योग्य होगा।',
        };
      }
      return { card: memberCard };
    }

    return {
      error:
        'दर्ज किया गया पहचान पत्र नंबर, सदस्यता संख्या (LKST-MEM-...), पंजीकरण संख्या अथवा मोबाइल नंबर रिकॉर्ड में नहीं मिला। कृपया सही विवरण जांचें।',
    };
  };

  // Career & Recruitment Methods
  const addJob = (data: Omit<JobVacancy, 'id' | 'postedAt'>): JobVacancy => {
    const newId = `LKST-JOB-${String(Date.now()).slice(-4)}`;
    const newJob: JobVacancy = {
      ...data,
      id: newId,
      postedAt: new Date().toISOString().split('T')[0],
      status: data.status || 'Active',
    };
    setJobs((prev) => [newJob, ...prev]);
    SupabaseCareerService.saveJob(newJob);
    return newJob;
  };

  const updateJob = (id: string, data: Partial<JobVacancy>) => {
    setJobs((prev) =>
      prev.map((job) => {
        if (job.id === id) {
          const updated = { ...job, ...data, updatedAt: new Date().toISOString() };
          SupabaseCareerService.saveJob(updated);
          return updated;
        }
        return job;
      })
    );
  };

  const deleteJob = (id: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== id));
    SupabaseCareerService.deleteJob(id);
  };

  const toggleJobStatus = (id: string) => {
    setJobs((prev) =>
      prev.map((job) => {
        if (job.id === id) {
          const newStatus = job.status === 'Active' ? 'Inactive' : 'Active';
          const updated: JobVacancy = { ...job, status: newStatus, updatedAt: new Date().toISOString() };
          SupabaseCareerService.saveJob(updated);
          return updated;
        }
        return job;
      })
    );
  };

  const submitJobApplication = async (
    data: Omit<JobApplication, 'id' | 'status' | 'submittedAt'>
  ): Promise<JobApplication> => {
    const seq = adminDataLoadedRef.current
      ? String(1000 + jobApplications.length + 1)
      : `${String(Date.now()).slice(-4)}${Math.floor(10 + Math.random() * 89)}`;
    const newId = `LKST-JOB-2026-${seq}`;
    const newApp: JobApplication = {
      ...data,
      id: newId,
      status: 'Pending',
      submittedAt: new Date().toISOString(),
    };
    setJobApplications((prev) => [newApp, ...prev]);
    await SupabaseCareerService.submitApplication(newApp);
    return newApp;
  };

  const updateJobApplicationStatus = async (
    id: string,
    newStatus: JobApplicationStatus,
    remarks?: string,
    interview?: { date?: string; time?: string; address?: string }
  ): Promise<void> => {
    const current = jobApplications.find((a) => a.id === id);
    const prevStatus = current?.status || 'Pending';

    setJobApplications((prev) =>
      prev.map((app) => {
        if (app.id === id) {
          return {
            ...app,
            status: newStatus,
            statusRemarks: remarks || app.statusRemarks,
            interviewDate: interview?.date ?? app.interviewDate,
            interviewTime: interview?.time ?? app.interviewTime,
            interviewAddress: interview?.address ?? app.interviewAddress,
            reviewedAt: new Date().toISOString(),
          };
        }
        return app;
      })
    );

    await SupabaseCareerService.updateApplicationStatus(id, newStatus, prevStatus, remarks, interview);
  };

  const deleteJobApplication = (id: string) => {
    setJobApplications((prev) => prev.filter((a) => a.id !== id));
    SupabaseCareerService.deleteApplication(id);
  };

  const updatePlacementAddress = (info: Partial<PlacementAddressInfo>) => {
    setPlacementAddress((prev) => {
      const updated: PlacementAddressInfo = {
        ...prev,
        ...info,
        updatedAt: new Date().toISOString(),
      };
      safeSetItem('lkst_career_placement_v1', JSON.stringify(updated));
      SupabaseCareerService.savePlacementAddress(updated);
      return updated;
    });
  };

  const uploadPlacementPdf = async (file: File): Promise<{ url: string; fileName: string }> => {
    const res = await SupabaseCareerService.uploadDocument(file, 'placement_pdf');
    updatePlacementAddress({
      placementPdfUrl: res.url,
      placementPdfName: res.fileName,
    });
    return res;
  };

  const deletePlacementPdf = () => {
    updatePlacementAddress({
      placementPdfUrl: '',
      placementPdfName: '',
    });
  };

  return (
    <TrustContext.Provider
      value={{
        settings,
        updateSettings,
        applications,
        addApplication,
        submitKanyaVivahApplication,
        updateKanyaVivahReview,
        updateKanyaVivahDetails,
        refreshApplications,
        updateApplicationStatus,
        updateApplication,
        deleteApplication,
        students,
        addStudent,
        updateStudent,
        updateStudentStatus,
        deleteStudent,
        idCards,
        addIdCard,
        updateIdCard,
        deleteIdCard,
        generateNextCardNumber,
        generateIdCardForRecord,
        volunteers,
        addVolunteer,
        updateVolunteer,
        updateVolunteerStatus,
        deleteVolunteer,
        donations,
        addDonation,
        recordRazorpayDonation,
        verifyDonation,
        updateDonation,
        updateDonationStatus,
        deleteDonation,
        idCardOrders,
        recordIdCardOrder,
        approveIdCardOrder,
        refreshIdCardOrders,
        memberships,
        refreshMemberships,
        auditMembershipRecord,
        announcements,
        addAnnouncement,
        deleteAnnouncement,
        // Career & Recruitment
        jobs,
        addJob,
        updateJob,
        deleteJob,
        toggleJobStatus,
        jobApplications,
        submitJobApplication,
        updateJobApplicationStatus,
        deleteJobApplication,
        placementAddress,
        updatePlacementAddress,
        uploadPlacementPdf,
        deletePlacementPdf,
        currentStudent,
        studentLogin,
        studentLogout,
        isAdmin,
        adminLogin,
        adminLogout,
        currentPage,
        setCurrentPage,
        pageParams,
        activeReceipt,
        setActiveReceipt,
        activeIdCard,
        setActiveIdCard,
        verifyModalCard,
        setVerifyModalCard,
        searchApplication,
        searchIdCard,
        language,
        setLanguage,
        t,
        bgTheme,
        setBgTheme,
        supabaseStatus,
        syncWithSupabase,
      }}
    >
      {children}
    </TrustContext.Provider>
  );
};

export const useTrust = () => {
  const context = useContext(TrustContext);
  if (!context) {
    throw new Error('useTrust must be used within a TrustProvider');
  }
  return context;
};

export const useLanguage = () => {
  const { language, setLanguage, t } = useTrust();
  return { language, setLanguage, t };
};
