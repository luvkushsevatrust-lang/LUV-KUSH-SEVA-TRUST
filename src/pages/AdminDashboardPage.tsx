import React, { useState, useEffect } from 'react';
import { useTrust } from '../context/TrustContext';
import {
  Users,
  GraduationCap,
  Heart,
  CheckCircle,
  Clock,
  AlertCircle,
  Search,
  Filter,
  Download,
  Settings,
  Bell,
  Trash2,
  Edit,
  Edit3,
  Plus,
  Printer,
  LogOut,
  QrCode,
  Building,
  Upload,
  Eye,
  Shield,
  ShieldCheck,
  CreditCard,
  BadgeCheck,
  ShieldAlert,
  UserCheck,
  Sparkles,
  Image as ImageIcon,
  RefreshCw,
  RotateCcw,
  FileText,
  X,
  ChevronDown,
  ChevronUp,
  Database,
  Cloud,
  Copy,
  Check,
  Save,
  Briefcase,
  Lock,
  Award,
} from 'lucide-react';
import { CareerAdminPanel } from '../components/CareerAdminPanel';
import { MembershipAdminPanel } from '../components/MembershipAdminPanel';
import { KanyaVivahAdminPanel } from '../components/KanyaVivahAdminPanel';
import { SeniorRespectAdminPanel } from '../components/SeniorRespectAdminPanel';
import { SeniorRespectService } from '../lib/seniorRespectService';
import {
  dispatchStatusSmsNotification,
  StatusNotificationRequest,
  StatusNotificationResponse,
} from '../lib/smsNotificationService';
import { StatusSmsModal } from '../components/StatusSmsModal';
import {
  ApplicationStatus,
  ServiceCategory,
  ServiceApplication,
  Student,
  Volunteer,
  Donation,
  IdCard,
  IdCardStatus,
  IdCardCategory,
} from '../types';
import { ID_CARD_CATEGORY_CONFIG, CORE_SERVICES_DATA } from '../data/mockData';
import { AadhaarCardView } from '../components/AadhaarCardView';
import { PrintableCandidateForm } from '../components/PrintableCandidateForm';
import { SUPABASE_SQL_SCHEMA, SupabaseService } from '../lib/supabaseService';
import {
  resolveAssetUrl,
  CHAIRPERSON_PHOTO,
  TRUST_EMBLEM_LOGO,
  TRUST_OFFICE_BUILDING,
  ORPHANAGE_CARE,
  OLD_AGE_CARE,
  HERO_TRUST_SEVA,
  FREE_EDUCATION,
  MEDICAL_CAMP,
  COMMUNITY_WELFARE,
} from '../assets';
import { SUPABASE_PROJECT_ID, SUPABASE_URL, SUPABASE_ANON_KEY } from '../lib/supabase';
import { compressImageFile } from '../utils/imageCompressor';
import {
  buildChairpersonIdCard,
  buildMemberIdCard,
  downloadIdCardDirectImage,
  downloadIdCardDirectPdf,
  ChairpersonIdCardOverrides,
} from '../utils/idCardHelper';

export const AdminDashboardPage: React.FC = () => {
  const {
    isAdmin,
    adminLogout,
    settings,
    updateSettings,
    applications,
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
    generateIdCardForRecord,
    volunteers,
    updateVolunteer,
    updateVolunteerStatus,
    deleteVolunteer,
    donations,
    addDonation,
    verifyDonation,
    updateDonation,
    updateDonationStatus,
    deleteDonation,
    announcements,
    addAnnouncement,
    deleteAnnouncement,
    setActiveReceipt,
    setActiveIdCard,
    setVerifyModalCard,
    setCurrentPage,
    language,
    t,
    supabaseStatus,
    syncWithSupabase,
    jobApplications,
    idCardOrders,
    approveIdCardOrder,
    refreshIdCardOrders,
    memberships,
  } = useTrust();

  const [activeTab, setActiveTab] = useState<
    'overview' | 'applications' | 'kanya_vivah' | 'senior_respect' | 'students' | 'id_cards' | 'donations' | 'memberships' | 'volunteers' | 'announcements' | 'settings' | 'service_images' | 'supabase' | 'careers'
  >('overview');
  const [pendingKanyaVivahEditId, setPendingKanyaVivahEditId] = useState<string | null>(null);
  const [seniorRespectCounts, setSeniorRespectCounts] = useState<{ total: number; pending: number }>({
    total: 0,
    pending: 0,
  });
  const [smsNotification, setSmsNotification] = useState<StatusNotificationResponse | null>(null);

  const triggerAdminStatusSms = async (req: StatusNotificationRequest) => {
    const res = await dispatchStatusSmsNotification(req);
    if (res.delivered) {
      setActionToast({
        message:
          language === 'en'
            ? `${req.status} SMS sent automatically to +91 ${res.mobile10}!`
            : `आवेदक (+91 ${res.mobile10}) को ${req.status === 'Approved' ? 'स्वीकृति व डाउनलोड लिंक' : 'अस्वीकृति'} SMS अपने-आप भेज दिया गया!`,
        type: 'success',
      });
    } else {
      setSmsNotification(res);
    }
  };

  useEffect(() => {
    let active = true;
    SeniorRespectService.adminFetchApplications()
      .then((res) => {
        if (!active) return;
        const list = res.applications || [];
        setSeniorRespectCounts({
          total: list.length,
          pending: list.filter((a) => a.status === 'Pending').length,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Founder & Chairperson (Satyendra Kumar) Official ID Card state
  const [chairpersonIdOverrides, setChairpersonIdOverrides] = useState<ChairpersonIdCardOverrides>(() => {
    try {
      const saved = localStorage.getItem('lkst_chairperson_id_overrides');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [showChairpersonIdEdit, setShowChairpersonIdEdit] = useState(false);
  const [chairIdDraft, setChairIdDraft] = useState<ChairpersonIdCardOverrides>({});
  const [chairIdBusy, setChairIdBusy] = useState<'png' | 'pdf' | null>(null);

  const chairpersonIdCard = buildChairpersonIdCard(settings, chairpersonIdOverrides);

  const handleOpenChairpersonIdEdit = () => {
    setChairIdDraft({
      cardNumber: chairpersonIdCard.cardNumber,
      fullName: chairpersonIdCard.fullName,
      fatherOrHusbandName: chairpersonIdCard.fatherOrHusbandName === '—' ? '' : chairpersonIdCard.fatherOrHusbandName,
      dob: chairpersonIdCard.dob === '—' ? '' : chairpersonIdCard.dob,
      bloodGroup: chairpersonIdCard.bloodGroup || '',
      mobile: chairpersonIdCard.mobile,
      address: chairpersonIdCard.address,
      roleOrClass: chairpersonIdCard.roleOrClass,
      photoUrl: chairpersonIdCard.photoUrl,
    });
    setShowChairpersonIdEdit(true);
  };

  const handleSaveChairpersonIdOverrides = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: ChairpersonIdCardOverrides = { ...chairIdDraft };
    setChairpersonIdOverrides(cleaned);
    try {
      localStorage.setItem('lkst_chairperson_id_overrides', JSON.stringify(cleaned));
    } catch {
      // ignore storage quota
    }
    setShowChairpersonIdEdit(false);
    setActionToast({
      message:
        language === 'en'
          ? 'Founder & Chairperson ID Card details saved!'
          : 'संस्थापक एवं अध्यक्ष पहचान पत्र विवरण सफलतापूर्वक सेव हो गया!',
      type: 'success',
    });
  };

  const handleDownloadChairpersonCard = async (format: 'png' | 'pdf') => {
    if (chairIdBusy) return;
    setChairIdBusy(format);
    try {
      const ok =
        format === 'png'
          ? await downloadIdCardDirectImage(
              chairpersonIdCard,
              'both',
              settings,
              language,
              null,
              `LKST-Founder-Chairperson-ID-${chairpersonIdCard.cardNumber}.png`
            )
          : await downloadIdCardDirectPdf(
              chairpersonIdCard,
              'both',
              settings,
              language,
              null,
              `LKST-Founder-Chairperson-ID-${chairpersonIdCard.cardNumber}.pdf`
            );
      setActionToast({
        message: ok
          ? format === 'png'
            ? language === 'en'
              ? 'Founder & Chairperson ID Card PNG downloaded!'
              : 'संस्थापक एवं अध्यक्ष पहचान पत्र PNG डाउनलोड हो गया!'
            : language === 'en'
            ? 'Founder & Chairperson ID Card PDF downloaded!'
            : 'संस्थापक एवं अध्यक्ष पहचान पत्र PDF डाउनलोड हो गया!'
          : language === 'en'
          ? 'Download failed. Please open preview and try again.'
          : 'डाउनलोड में समस्या आई। कृपया प्रीव्यू खोलकर पुनः प्रयास करें।',
        type: ok ? 'success' : 'info',
      });
    } finally {
      setChairIdBusy(null);
    }
  };

  const [copiedSql, setCopiedSql] = useState(false);
  const [isManualSyncing, setIsManualSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  // Application filters
  const [appCategoryFilter, setAppCategoryFilter] = useState<string>('all');
  const [appStatusFilter, setAppStatusFilter] = useState<string>('all');
  const [appSearchQuery, setAppSearchQuery] = useState('');

  // Selected Application for Status Update Modal
  const [selectedApp, setSelectedApp] = useState<ServiceApplication | null>(null);
  const [newStatus, setNewStatus] = useState<ApplicationStatus>('Approved');
  const [statusRemark, setStatusRemark] = useState('');

  // ID Cards Management filters & state
  const [idCategoryFilter, setIdCategoryFilter] = useState<string>('all');
  const [idStatusFilter, setIdStatusFilter] = useState<string>('all');
  const [idSearchQuery, setIdSearchQuery] = useState('');
  const [selectedCardForEdit, setSelectedCardForEdit] = useState<IdCard | null>(null);

  // Student filters
  const [studentStatusFilter, setStudentStatusFilter] = useState<string>('all');
  const [studentSearchQuery, setStudentSearchQuery] = useState('');

  // Volunteer filters
  const [volunteerStatusFilter, setVolunteerStatusFilter] = useState<string>('all');
  const [volunteerSearchQuery, setVolunteerSearchQuery] = useState('');

  // Safe Deletion Confirmation Modal State (replaces native window.confirm blocked in iframes)
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<{
    type: 'id_card' | 'application' | 'student' | 'volunteer' | 'donation' | 'announcement';
    id: string;
    title: string;
    details?: string;
  } | null>(null);

  // Floating Toast Notification
  const [actionToast, setActionToast] = useState<{
    message: string;
    type?: 'success' | 'info';
  } | null>(null);

  // New ID Card Modal state
  const [showNewIdCardModal, setShowNewIdCardModal] = useState(false);
  const [newCardCategory, setNewCardCategory] = useState<IdCardCategory>('student');
  const [newCardName, setNewCardName] = useState('');
  const [newCardFather, setNewCardFather] = useState('');
  const [newCardDob, setNewCardDob] = useState('2005-01-01');
  const [newCardGender, setNewCardGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [newCardMobile, setNewCardMobile] = useState('');
  const [newCardAddress, setNewCardAddress] = useState('राजगीर, नालंदा, बिहार');
  const [newCardDistrict, setNewCardDistrict] = useState('नालंदा');
  const [newCardRole, setNewCardRole] = useState('');
  const [newCardBlood, setNewCardBlood] = useState('B+');
  const [newCardRegNo, setNewCardRegNo] = useState('');
  const [newCardPhotoPreview, setNewCardPhotoPreview] = useState('');
  const [newCardAadhaarFrontPreview, setNewCardAadhaarFrontPreview] = useState('');
  const [newCardAadhaarBackPreview, setNewCardAadhaarBackPreview] = useState('');

  // New Student modal
  const [showNewStudentModal, setShowNewStudentModal] = useState(false);
  const [newStuName, setNewStuName] = useState('');
  const [newStuFather, setNewStuFather] = useState('');
  const [newStuMother, setNewStuMother] = useState('');
  const [newStuDob, setNewStuDob] = useState('2010-01-01');
  const [newStuGender, setNewStuGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [newStuClass, setNewStuClass] = useState('कक्षा 1');
  const [newStuSchool, setNewStuSchool] = useState('');
  const [newStuMobile, setNewStuMobile] = useState('');
  const [newStuAddress, setNewStuAddress] = useState('राजगीर, नालंदा');
  const [newStuCategory, setNewStuCategory] = useState<'General' | 'OBC' | 'EBC' | 'SC' | 'ST'>('OBC');
  const [newStuPhotoPreview, setNewStuPhotoPreview] = useState('');
  const [newStuAadhaarFrontPreview, setNewStuAadhaarFrontPreview] = useState('');
  const [newStuAadhaarBackPreview, setNewStuAadhaarBackPreview] = useState('');

  // New Announcement
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annImportant, setAnnImportant] = useState(false);
  const [annImagePreview, setAnnImagePreview] = useState('');
  const [previewingImageModal, setPreviewingImageModal] = useState<string | null>(null);

  // Candidate / Application Edit Modal State
  const [editingApp, setEditingApp] = useState<ServiceApplication | null>(null);
  const [editAppFullName, setEditAppFullName] = useState('');
  const [editAppFather, setEditAppFather] = useState('');
  const [editAppMother, setEditAppMother] = useState('');
  const [editAppDob, setEditAppDob] = useState('');
  const [editAppGender, setEditAppGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [editAppMobile, setEditAppMobile] = useState('');
  const [editAppAlternateMobile, setEditAppAlternateMobile] = useState('');
  const [editAppEmergencyContact, setEditAppEmergencyContact] = useState('');
  const [editAppEmail, setEditAppEmail] = useState('');
  const [editAppAadhaarNumber, setEditAppAadhaarNumber] = useState('');
  const [editAppCategory, setEditAppCategory] = useState<ServiceCategory>('orphanage');
  const [editAppAddress, setEditAppAddress] = useState('');
  const [editAppVillage, setEditAppVillage] = useState('');
  const [editAppDistrict, setEditAppDistrict] = useState('');
  const [editAppState, setEditAppState] = useState('');
  const [editAppPinCode, setEditAppPinCode] = useState('');
  const [editAppDescription, setEditAppDescription] = useState('');
  const [editAppStatus, setEditAppStatus] = useState<ApplicationStatus>('Pending');
  const [editAppRemarks, setEditAppRemarks] = useState('');
  const [editAppPhotoPreview, setEditAppPhotoPreview] = useState('');
  const [editAppAadhaarFrontPreview, setEditAppAadhaarFrontPreview] = useState('');
  const [editAppAadhaarBackPreview, setEditAppAadhaarBackPreview] = useState('');
  const [showAppAadhaarDetail, setShowAppAadhaarDetail] = useState(false);

  // Student Edit Modal State
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editStuName, setEditStuName] = useState('');
  const [editStuFather, setEditStuFather] = useState('');
  const [editStuMother, setEditStuMother] = useState('');
  const [editStuDob, setEditStuDob] = useState('');
  const [editStuGender, setEditStuGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [editStuClass, setEditStuClass] = useState('कक्षा 1');
  const [editStuSchool, setEditStuSchool] = useState('');
  const [editStuMobile, setEditStuMobile] = useState('');
  const [editStuAddress, setEditStuAddress] = useState('');
  const [editStuCategory, setEditStuCategory] = useState<'General' | 'OBC' | 'EBC' | 'SC' | 'ST'>('OBC');
  const [editStuPhotoPreview, setEditStuPhotoPreview] = useState('');
  const [editStuAadhaarFrontPreview, setEditStuAadhaarFrontPreview] = useState('');
  const [editStuAadhaarBackPreview, setEditStuAadhaarBackPreview] = useState('');
  const [editStuAadhaarNumber, setEditStuAadhaarNumber] = useState('');

  // Volunteer Edit Modal State
  const [editingVolunteer, setEditingVolunteer] = useState<Volunteer | null>(null);
  const [editVolName, setEditVolName] = useState('');
  const [editVolMobile, setEditVolMobile] = useState('');
  const [editVolEmail, setEditVolEmail] = useState('');
  const [editVolAge, setEditVolAge] = useState(25);
  const [editVolGender, setEditVolGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [editVolAddress, setEditVolAddress] = useState('');
  const [editVolDistrict, setEditVolDistrict] = useState('नालंदा');
  const [editVolPreferredService, setEditVolPreferredService] = useState('');
  const [editVolOccupation, setEditVolOccupation] = useState('');
  const [editVolSkills, setEditVolSkills] = useState('');
  const [editVolAvailableTime, setEditVolAvailableTime] = useState('');
  const [editVolAadhaarNumber, setEditVolAadhaarNumber] = useState('');
  const [editVolStatus, setEditVolStatus] = useState<'Pending' | 'Approved' | 'Active'>('Active');
  const [editVolPhotoPreview, setEditVolPhotoPreview] = useState('');
  const [editVolAadhaarFrontPreview, setEditVolAadhaarFrontPreview] = useState('');
  const [editVolAadhaarBackPreview, setEditVolAadhaarBackPreview] = useState('');

  // Printable Candidate Dossier Modal State (Direct Print / PDF)
  const [printableCandidate, setPrintableCandidate] = useState<{
    candidate: ServiceApplication | Student;
    type: 'application' | 'student';
  } | null>(null);

  // Donations Management State (Edit & Approval)
  const [donationFilter, setDonationFilter] = useState<'all' | 'Approved' | 'Pending' | 'Rejected'>('all');
  const [gatewayFilter, setGatewayFilter] = useState<'all' | 'razorpay' | 'manual'>('all');
  const [donationPurposeFilter, setDonationPurposeFilter] = useState<string>('all');
  const [donationStartDate, setDonationStartDate] = useState<string>('');
  const [donationEndDate, setDonationEndDate] = useState<string>('');
  const [donationSearchQuery, setDonationSearchQuery] = useState('');
  const [viewingDonationDetail, setViewingDonationDetail] = useState<Donation | null>(null);
  const [isReconciling, setIsReconciling] = useState(false);
  const [editingDonation, setEditingDonation] = useState<Donation | null>(null);
  const [editDonDonorName, setEditDonDonorName] = useState('');
  const [editDonMobile, setEditDonMobile] = useState('');
  const [editDonEmail, setEditDonEmail] = useState('');
  const [editDonAmount, setEditDonAmount] = useState<number>(0);
  const [editDonPaymentMethod, setEditDonPaymentMethod] = useState<'UPI' | 'QR Code' | 'Bank Transfer' | 'Online (Razorpay)' | 'Razorpay'>('UPI');
  const [editDonTransactionId, setEditDonTransactionId] = useState('');
  const [editDonStatus, setEditDonStatus] = useState<'Approved' | 'Pending' | 'Rejected'>('Approved');
  const [editDonRemarks, setEditDonRemarks] = useState('');
  const [editDonReceiptNumber, setEditDonReceiptNumber] = useState('');

  // Add Manual Donation Modal State
  const [showAddDonationModal, setShowAddDonationModal] = useState(false);
  const [newDonDonorName, setNewDonDonorName] = useState('');
  const [newDonMobile, setNewDonMobile] = useState('');
  const [newDonEmail, setNewDonEmail] = useState('');
  const [newDonAmount, setNewDonAmount] = useState<number>(1000);
  const [newDonPaymentMethod, setNewDonPaymentMethod] = useState<'UPI' | 'QR Code' | 'Bank Transfer'>('UPI');
  const [newDonTransactionId, setNewDonTransactionId] = useState('');
  const [newDonStatus, setNewDonStatus] = useState<'Approved' | 'Pending'>('Approved');
  const [newDonRemarks, setNewDonRemarks] = useState('');

  // Settings State
  const [tempSettings, setTempSettings] = useState(settings);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [bankDetailsSaved, setBankDetailsSaved] = useState(false);

  // Keep tempSettings synced whenever settings changes from context
  useEffect(() => {
    setTempSettings(settings);
  }, [settings]);

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <Shield className="w-12 h-12 text-red-600 mx-auto" />
        <h2 className="text-xl font-bold text-slate-800">
          {language === 'en' ? 'Protected Administrative Area' : 'सुरक्षित प्रशासनिक क्षेत्र'}
        </h2>
        <p className="text-xs text-slate-600">
          {language === 'en'
            ? 'This dashboard can only be accessed by authorized administrators of Luv Kush Seva Trust.'
            : 'इस डैशबोर्ड का उपयोग केवल लव कुश सेवा ट्रस्ट के अधिकृत व्यवस्थापकों द्वारा ही किया जा सकता है।'}
        </p>
        <button
          onClick={() => setCurrentPage('admin-login')}
          className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl cursor-pointer"
        >
          {t.admin.loginBtn}
        </button>
      </div>
    );
  }

  // Filtered applications
  const filteredApps = applications.filter((app) => {
    const matchCat = appCategoryFilter === 'all' || app.serviceCategory === appCategoryFilter;
    const matchStatus = appStatusFilter === 'all' || app.status === appStatusFilter;
    const matchSearch =
      appSearchQuery === '' ||
      app.fullName.toLowerCase().includes(appSearchQuery.toLowerCase()) ||
      app.id.toLowerCase().includes(appSearchQuery.toLowerCase()) ||
      app.mobile.includes(appSearchQuery);
    return matchCat && matchStatus && matchSearch;
  });

  // Exclude Kanya Vivah Sahayata records from ID Cards (Kanya Vivah uses Gift Card only)
  const kanyaVivahAppIdSet = new Set(
    applications.filter((a) => a.serviceCategory === 'kanya_vivah').map((a) => a.id)
  );
  const nonKanyaIdCards = idCards.filter(
    (card) =>
      !kanyaVivahAppIdSet.has(card.sourceId) &&
      !kanyaVivahAppIdSet.has(card.registrationNumber) &&
      !String(card.registrationNumber || '').toUpperCase().startsWith('LKST-KV-') &&
      !String(card.sourceId || '').toUpperCase().startsWith('LKST-KV-')
  );
  // Include Trust Life Members (memberships) in the Admin ID Cards tab
  const existingCardNumbers = new Set(
    nonKanyaIdCards.map((c) => String(c.cardNumber || '').toUpperCase())
  );
  const memberIdCards = memberships
    .map((m) => buildMemberIdCard(m))
    .filter((mc) => !existingCardNumbers.has(String(mc.cardNumber || '').toUpperCase()));
  const eligibleIdCards = [...memberIdCards, ...nonKanyaIdCards];

  // Filtered ID Cards
  const filteredIdCards = eligibleIdCards.filter((card) => {
    const matchCat = idCategoryFilter === 'all' || card.category === idCategoryFilter;
    const matchStatus = idStatusFilter === 'all' || card.status === idStatusFilter;
    const query = idSearchQuery.toLowerCase().trim();
    const matchSearch =
      query === '' ||
      card.cardNumber.toLowerCase().includes(query) ||
      card.fullName.toLowerCase().includes(query) ||
      card.registrationNumber.toLowerCase().includes(query) ||
      card.mobile.includes(query);
    return matchCat && matchStatus && matchSearch;
  });

  // Statistics
  const totalApps = applications.length;
  const pendingApps = applications.filter((a) => a.status === 'Pending').length;
  const approvedApps = applications.filter((a) => a.status === 'Approved').length;
  const rejectedApps = applications.filter((a) => a.status === 'Rejected').length;
  const totalStudents = students.length;
  const pendingStudents = students.filter((s) => s.status === 'Pending').length;
  const totalVolunteers = volunteers.length;
  const pendingVolunteers = volunteers.filter((v) => v.status === 'Pending').length;
  const totalIdCards = eligibleIdCards.length;
  const pendingIdCards = eligibleIdCards.filter((c) => c.status === 'Pending').length;
  const activeIdCards = eligibleIdCards.filter((c) => c.status === 'Active' || c.status === 'Approved').length;

  // Filtered students
  const filteredStudents = students.filter((stu) => {
    if (studentStatusFilter === 'Pending' && stu.status !== 'Pending') return false;
    if (studentStatusFilter === 'Approved' && stu.status !== 'Approved') return false;
    if (studentSearchQuery.trim()) {
      const q = studentSearchQuery.toLowerCase().trim();
      const match =
        stu.name.toLowerCase().includes(q) ||
        (stu.registrationNumber && stu.registrationNumber.toLowerCase().includes(q)) ||
        (stu.mobile && stu.mobile.includes(q)) ||
        (stu.studentClass && stu.studentClass.toLowerCase().includes(q)) ||
        (stu.fatherName && stu.fatherName.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  // Filtered volunteers
  const filteredVolunteers = volunteers.filter((vol) => {
    if (volunteerStatusFilter === 'Pending' && vol.status !== 'Pending') return false;
    if (volunteerStatusFilter === 'Active' && vol.status !== 'Active' && vol.status !== 'Approved') return false;
    if (volunteerSearchQuery.trim()) {
      const q = volunteerSearchQuery.toLowerCase().trim();
      const match =
        vol.name.toLowerCase().includes(q) ||
        (vol.id && vol.id.toLowerCase().includes(q)) ||
        (vol.mobile && vol.mobile.includes(q)) ||
        (vol.preferredService && vol.preferredService.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  // Donations summaries
  const approvedDonationsList = donations.filter((d) => d.status === 'Approved');
  const pendingDonationsList = donations.filter((d) => d.status === 'Pending' || (!d.status && !d.isVerified));
  const rejectedDonationsList = donations.filter((d) => d.status === 'Rejected');
  const totalDonationsAmount = approvedDonationsList.reduce((sum, d) => sum + (d.amount || 0), 0);
  const totalPendingDonationsAmount = pendingDonationsList.reduce((sum, d) => sum + (d.amount || 0), 0);

  // Filtered donations with Purpose, Date Range, Status & Search
  const filteredDonations = donations.filter((don) => {
    const isAppr = don.status === 'Approved';
    const isPend = don.status === 'Pending' || (!don.status && !don.isVerified);
    const isRej = don.status === 'Rejected';
    const isRazorpay = don.paymentGateway === 'razorpay' || Boolean(don.razorpayPaymentId);

    if (donationFilter === 'Approved' && !isAppr) return false;
    if (donationFilter === 'Pending' && !isPend) return false;
    if (donationFilter === 'Rejected' && !isRej) return false;

    if (gatewayFilter === 'razorpay' && !isRazorpay) return false;
    if (gatewayFilter === 'manual' && isRazorpay) return false;

    // Filter by Donation Purpose
    if (donationPurposeFilter !== 'all') {
      const p = donationPurposeFilter.toLowerCase();
      const msg = (don.message || '').toLowerCase();
      if (!msg.includes(p)) return false;
    }

    // Filter by Date Range
    if (donationStartDate) {
      const donDate = new Date(don.donatedAt || Date.now()).toISOString().split('T')[0];
      if (donDate < donationStartDate) return false;
    }
    if (donationEndDate) {
      const donDate = new Date(don.donatedAt || Date.now()).toISOString().split('T')[0];
      if (donDate > donationEndDate) return false;
    }

    if (donationSearchQuery.trim()) {
      const q = donationSearchQuery.toLowerCase().trim();
      const match =
        don.donorName.toLowerCase().includes(q) ||
        don.receiptNumber.toLowerCase().includes(q) ||
        don.mobile.includes(q) ||
        (don.transactionId && don.transactionId.toLowerCase().includes(q)) ||
        (don.email && don.email.toLowerCase().includes(q)) ||
        (don.address && don.address.toLowerCase().includes(q)) ||
        (don.razorpayPaymentId && don.razorpayPaymentId.toLowerCase().includes(q)) ||
        (don.razorpayOrderId && don.razorpayOrderId.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  // Export Donation Records to CSV
  const exportDonationsToCsv = () => {
    const headers = [
      'Receipt Number',
      'Donor Name',
      'Mobile',
      'Email',
      'Address',
      'Amount (INR)',
      'Purpose',
      'Payment Gateway',
      'Razorpay Payment ID',
      'Razorpay Order ID',
      'Transaction ID',
      'Status',
      'Donated At',
    ];
    const rows = filteredDonations.map((d) => [
      `"${d.receiptNumber || ''}"`,
      `"${(d.donorName || '').replace(/"/g, '""')}"`,
      `"${d.mobile || ''}"`,
      `"${d.email || ''}"`,
      `"${(d.address || '').replace(/"/g, '""')}"`,
      d.amount || 0,
      `"${(d.message || '').replace(/"/g, '""')}"`,
      `"${d.paymentGateway || (d.razorpayPaymentId ? 'razorpay' : 'manual')}"`,
      `"${d.razorpayPaymentId || ''}"`,
      `"${d.razorpayOrderId || ''}"`,
      `"${d.transactionId || ''}"`,
      `"${d.status || (d.isVerified ? 'Approved' : 'Pending')}"`,
      `"${new Date(d.donatedAt || Date.now()).toLocaleString()}"`,
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `LKST-Donations-Report-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setActionToast({
      message: language === 'en' ? 'Donation report exported to CSV successfully!' : 'दान रिपोर्ट CSV में सफलतापूर्वक डाउनलोड हो गई!',
      type: 'success',
    });
  };

  // Reconcile Razorpay Gateway Status
  const handleReconcileRazorpay = async () => {
    setIsReconciling(true);
    try {
      const res = await fetch('/api/health');
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (res.ok && ct.includes('application/json')) {
        const health = await res.json().catch(() => null);
        if (health?.status === 'ok' && health?.razorpayConfigured) {
          setActionToast({
            message:
              language === 'en'
                ? '✓ Razorpay Payment Gateway reconciled & operational!'
                : '✓ रेजरपे गेटवे एवं डेटाबेस रिकॉर्ड्स रीकॉन्साइल व ऑनलाइन हैं!',
            type: 'success',
          });
          return;
        }
      }
      const conn = await SupabaseService.testConnection();
      setActionToast({
        message: conn.success
          ? language === 'en'
            ? '✓ Cloud database & payment services reachable.'
            : '✓ क्लाउड डेटाबेस एवं पेमेंट सेवाएँ ऑनलाइन हैं।'
          : language === 'en'
            ? `Gateway check failed: ${conn.message}`
            : `गेटवे जांच असफल: ${conn.message}`,
        type: conn.success ? 'success' : 'info',
      });
    } catch {
      setActionToast({
        message:
          language === 'en'
            ? 'Unable to reach payment gateway right now.'
            : 'अभी पेमेंट गेटवे से संपर्क नहीं हो पा रहा है।',
        type: 'info',
      });
    } finally {
      setIsReconciling(false);
    }
  };

  const openEditDonation = (don: Donation) => {
    setEditingDonation(don);
    setEditDonDonorName(don.donorName);
    setEditDonMobile(don.mobile);
    setEditDonEmail(don.email || '');
    setEditDonAmount(don.amount);
    setEditDonPaymentMethod(don.paymentMethod);
    setEditDonTransactionId(don.transactionId || '');
    setEditDonStatus(don.status || (don.isVerified ? 'Approved' : 'Pending'));
    setEditDonRemarks(don.approvalRemarks || '');
    setEditDonReceiptNumber(don.receiptNumber);
  };

  const handleSaveDonationEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDonation) return;
    updateDonation(editingDonation.id, {
      donorName: editDonDonorName.trim(),
      mobile: editDonMobile.trim(),
      email: editDonEmail.trim() || undefined,
      amount: Number(editDonAmount),
      paymentMethod: editDonPaymentMethod,
      transactionId: editDonTransactionId.trim() || undefined,
      status: editDonStatus,
      isVerified: editDonStatus === 'Approved',
      approvalRemarks: editDonRemarks.trim() || undefined,
      receiptNumber: editDonReceiptNumber.trim() || editingDonation.receiptNumber,
    });
    setEditingDonation(null);
    setActionToast({
      message: language === 'en' ? 'Donation record updated successfully!' : 'दान रिकॉर्ड सफलतापूर्वक संशोधित हुआ!',
      type: 'success',
    });
  };

  const handleQuickApproveDonation = (don: Donation) => {
    updateDonationStatus(don.id, 'Approved', 'Approved by Admin');
    setActionToast({
      message: language === 'en' ? `Donation ${don.receiptNumber} approved! Amount counted in total.` : `दान ${don.receiptNumber} स्वीकृत! राशि कुल योग में जोड़ी गई।`,
      type: 'success',
    });
  };

  const handleQuickRejectDonation = (don: Donation) => {
    updateDonationStatus(don.id, 'Rejected', 'Rejected by Admin');
    setActionToast({
      message: language === 'en' ? `Donation ${don.receiptNumber} marked as rejected.` : `दान ${don.receiptNumber} अस्वीकृत किया गया।`,
      type: 'info',
    });
  };

  const handleApproveAndPrint = (don: Donation) => {
    const isAppr = don.status === 'Approved';

    if (!isAppr) {
      setActionToast({
        message:
          language === 'en'
            ? `Cannot print: ${don.receiptNumber} is pending! Please click 'Edit' to approve first.`
            : `लंबित दान (${don.receiptNumber}) प्रिंट नहीं हो सकता! कृपया पहले 'एडिट' में जाकर इसे स्वीकृत (Approve) करें।`,
        type: 'info',
      });
      return;
    }

    setActiveReceipt({
      type: 'donation',
      data: {
        ...don,
        status: 'Approved',
        isVerified: true,
        approvedAt: don.approvedAt || new Date().toISOString(),
      },
    });
  };

  const handleCreateManualDonation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDonDonorName.trim() || !newDonMobile.trim() || !newDonAmount) return;
    addDonation({
      donorName: newDonDonorName.trim(),
      mobile: newDonMobile.trim(),
      email: newDonEmail.trim() || undefined,
      amount: Number(newDonAmount),
      paymentMethod: newDonPaymentMethod,
      transactionId: newDonTransactionId.trim() || `OFFLINE-${Date.now().toString().slice(-6)}`,
      status: newDonStatus,
      message: newDonRemarks.trim() || undefined,
    });
    setShowAddDonationModal(false);
    setNewDonDonorName('');
    setNewDonMobile('');
    setNewDonEmail('');
    setNewDonAmount(1000);
    setNewDonTransactionId('');
    setNewDonRemarks('');
    setActionToast({
      message: language === 'en' ? 'New donation recorded & approved!' : 'नया दान सफलतापूर्वक दर्ज एवं स्वीकृत हुआ!',
      type: 'success',
    });
  };

  const handleUpdateStatus = () => {
    if (selectedApp) {
      const targetApp = selectedApp;
      const chosenStatus = newStatus;
      const chosenRemark = statusRemark;
      updateApplicationStatus(targetApp.id, chosenStatus, chosenRemark);
      setSelectedApp(null);
      if (chosenStatus === 'Approved' || chosenStatus === 'Rejected') {
        const linkedCard = idCards.find(
          (c) => c.sourceId === targetApp.id || c.registrationNumber === targetApp.id
        );
        void triggerAdminStatusSms({
          mobile: targetApp.mobile,
          applicantName: targetApp.fullName,
          status: chosenStatus,
          kind: 'application',
          referenceId: targetApp.id,
          cardNumber: linkedCard?.cardNumber,
          reason: chosenStatus === 'Rejected' ? chosenRemark : undefined,
        });
      }
    }
  };

  const handleExecuteDelete = () => {
    if (!deleteConfirmItem) return;

    const { type, id, title } = deleteConfirmItem;

    if (type === 'id_card') {
      deleteIdCard(id);
      setActionToast({
        message:
          language === 'en'
            ? `ID Card (${title}) deleted successfully.`
            : `पहचान पत्र (${title}) सफलतापूर्वक हटा दिया गया।`,
        type: 'success',
      });
    } else if (type === 'application') {
      deleteApplication(id);
      setActionToast({
        message:
          language === 'en'
            ? `Application (${title}) deleted successfully.`
            : `आवेदन (${title}) सफलतापूर्वक हटा दिया गया।`,
        type: 'success',
      });
    } else if (type === 'student') {
      deleteStudent(id);
      setActionToast({
        message:
          language === 'en'
            ? `Student record (${title}) deleted successfully.`
            : `छात्र रिकॉर्ड (${title}) सफलतापूर्वक हटा दिया गया।`,
        type: 'success',
      });
    } else if (type === 'volunteer') {
      deleteVolunteer(id);
      setActionToast({
        message:
          language === 'en'
            ? `Volunteer (${title}) deleted successfully.`
            : `स्वयंसेवक रिकॉर्ड (${title}) सफलतापूर्वक हटा दिया गया।`,
        type: 'success',
      });
    } else if (type === 'donation') {
      deleteDonation(id);
      setActionToast({
        message:
          language === 'en'
            ? `Donation receipt (${title}) deleted successfully.`
            : `दान रसीद (${title}) सफलतापूर्वक हटा दी गई।`,
        type: 'success',
      });
    } else if (type === 'announcement') {
      deleteAnnouncement(id);
      setActionToast({
        message:
          language === 'en'
            ? `Announcement (${title}) deleted successfully.`
            : `सूचना (${title}) सफलतापूर्वक हटा दी गई।`,
        type: 'success',
      });
    }

    setDeleteConfirmItem(null);
    setTimeout(() => {
      setActionToast(null);
    }, 4000);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(tempSettings);
    setSettingsSaved(true);
    setActionToast({
      message:
        language === 'en'
          ? 'Settings & Bank Account Details saved successfully!'
          : 'सेटिंग्स व बैंक खाता विवरण सफलतापूर्वक सुरक्षित कर लिया गया!',
      type: 'success',
    });
    setTimeout(() => {
      setSettingsSaved(false);
      setActionToast(null);
    }, 3500);
  };

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressed = await compressImageFile(file, 600, 600, 0.8);
        setTempSettings((prev) => ({
          ...prev,
          donationQrUrl: compressed,
        }));
      } catch {
        const reader = new FileReader();
        reader.onloadend = () => {
          setTempSettings((prev) => ({
            ...prev,
            donationQrUrl: reader.result as string,
          }));
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleCreateStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStuName.trim()) return;

    addStudent({
      name: newStuName,
      fatherName: newStuFather,
      motherName: newStuMother,
      dob: newStuDob,
      gender: newStuGender,
      studentClass: newStuClass,
      schoolOrInstitute: newStuSchool || 'लव कुश शिक्षा केंद्र, राजगीर',
      mobile: newStuMobile,
      address: newStuAddress,
      district: 'नालंदा',
      state: 'बिहार',
      pinCode: '803116',
      category: newStuCategory,
      photoUrl: newStuPhotoPreview,
      aadhaarFrontUrl: newStuAadhaarFrontPreview,
      aadhaarBackUrl: newStuAadhaarBackPreview,
    });

    setShowNewStudentModal(false);
    setNewStuName('');
    setNewStuFather('');
    setNewStuMother('');
    setNewStuMobile('');
    setNewStuPhotoPreview('');
    setNewStuAadhaarFrontPreview('');
    setNewStuAadhaarBackPreview('');
  };

  const handleCreateIdCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCardName.trim()) return;

    const pseudoRecord = {
      id: newCardRegNo.trim() || `LKST-MAN-${Date.now().toString().slice(-4)}`,
      registrationNumber: newCardRegNo.trim() || `LKST-MAN-${Date.now().toString().slice(-4)}`,
      name: newCardName,
      fullName: newCardName,
      fatherName: newCardFather,
      fatherOrHusbandName: newCardFather,
      dob: newCardDob,
      gender: newCardGender,
      mobile: newCardMobile,
      address: newCardAddress,
      district: newCardDistrict,
      bloodGroup: newCardBlood,
      serviceCategory: newCardCategory,
      studentClass: newCardRole,
      occupation: newCardRole,
      photoUrl: newCardPhotoPreview,
      aadhaarFrontUrl: newCardAadhaarFrontPreview,
      aadhaarBackUrl: newCardAadhaarBackPreview,
    };

    let sourceType: 'application' | 'student' | 'volunteer' = 'application';
    if (newCardCategory === 'student') sourceType = 'student';
    else if (newCardCategory === 'volunteer') sourceType = 'volunteer';

    const created = generateIdCardForRecord(sourceType, pseudoRecord, 'Active');

    setShowNewIdCardModal(false);
    setNewCardName('');
    setNewCardFather('');
    setNewCardMobile('');
    setNewCardRole('');
    setNewCardRegNo('');
    setNewCardPhotoPreview('');
    setNewCardAadhaarFrontPreview('');
    setNewCardAadhaarBackPreview('');

    // Open created ID Card
    setActiveIdCard(created);
  };

  const handleAddAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim()) return;

    addAnnouncement({
      title: annTitle,
      content: annContent,
      date: new Date().toISOString().split('T')[0],
      isImportant: annImportant,
      imageUrl: annImagePreview || undefined,
    });

    setAnnTitle('');
    setAnnContent('');
    setAnnImportant(false);
    setAnnImagePreview('');
  };

  const handleOpenEditApp = async (app: ServiceApplication) => {
    if (app.serviceCategory === 'kanya_vivah') {
      setPendingKanyaVivahEditId(app.id);
      setActiveTab('kanya_vivah');
      return;
    }
    setEditingApp(app);
    setEditAppFullName(app.fullName || '');
    setEditAppFather(app.fatherOrHusbandName || '');
    setEditAppMother(app.motherName || '');
    setEditAppDob(app.dob || '');
    setEditAppGender(app.gender || 'Male');
    setEditAppMobile(app.mobile || '');
    setEditAppAlternateMobile(app.alternateMobile || '');
    setEditAppEmergencyContact(app.emergencyContact || '');
    setEditAppEmail(app.email || '');
    setEditAppAadhaarNumber(app.aadhaarNumber || '');
    setEditAppCategory(app.serviceCategory || 'orphanage');
    setEditAppAddress(app.address || '');
    setEditAppVillage(app.village || '');
    setEditAppDistrict(app.district || 'नालंदा');
    setEditAppState(app.state || 'बिहार');
    setEditAppPinCode(app.pinCode || '803116');
    setEditAppDescription(app.description || '');
    setEditAppStatus(app.status || 'Pending');
    setEditAppRemarks(app.statusRemarks || '');
    setEditAppPhotoPreview(app.photoUrl || '');
    setEditAppAadhaarFrontPreview(app.aadhaarFrontUrl || '');
    setEditAppAadhaarBackPreview(app.aadhaarBackUrl || '');
    setShowAppAadhaarDetail(false);

    if (app.aadhaarFrontUrl === undefined || app.aadhaarBackUrl === undefined) {
      const details = await SupabaseService.fetchApplicationDetails(app.id);
      if (details) {
        setEditingApp((prev) => (prev && prev.id === app.id ? { ...prev, ...details } : prev));
        if (details.aadhaarFrontUrl) setEditAppAadhaarFrontPreview(details.aadhaarFrontUrl);
        if (details.aadhaarBackUrl) setEditAppAadhaarBackPreview(details.aadhaarBackUrl);
        if (details.alternateMobile) setEditAppAlternateMobile(details.alternateMobile);
        if (details.emergencyContact) setEditAppEmergencyContact(details.emergencyContact);
        if (details.village) setEditAppVillage(details.village);
        if (details.description) setEditAppDescription(details.description);
      }
    }
  };

  const handleOpenPrintableDossier = async (
    candidate: ServiceApplication | Student,
    type: 'application' | 'student'
  ) => {
    setPrintableCandidate({ candidate, type });
    if (candidate.aadhaarFrontUrl === undefined || candidate.aadhaarBackUrl === undefined) {
      const details =
        type === 'application'
          ? await SupabaseService.fetchApplicationDetails(candidate.id)
          : await SupabaseService.fetchStudentDetails(candidate.id);
      if (details) {
        setPrintableCandidate((prev) =>
          prev && prev.candidate.id === candidate.id
            ? { ...prev, candidate: { ...prev.candidate, ...details } as ServiceApplication | Student }
            : prev
        );
      }
    }
  };

  const handleSaveAppEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApp) return;

    updateApplication(editingApp.id, {
      fullName: editAppFullName,
      fatherOrHusbandName: editAppFather,
      motherName: editAppMother,
      dob: editAppDob,
      gender: editAppGender,
      mobile: editAppMobile,
      alternateMobile: editAppAlternateMobile,
      emergencyContact: editAppEmergencyContact,
      email: editAppEmail,
      aadhaarNumber: editAppAadhaarNumber,
      serviceCategory: editAppCategory,
      address: editAppAddress,
      village: editAppVillage,
      district: editAppDistrict,
      state: editAppState,
      pinCode: editAppPinCode,
      description: editAppDescription,
      status: editAppStatus,
      statusRemarks: editAppRemarks,
      photoUrl: editAppPhotoPreview,
      aadhaarFrontUrl: editAppAadhaarFrontPreview,
      aadhaarBackUrl: editAppAadhaarBackPreview,
    });

    setEditingApp(null);
  };

  const handleReloadAppAadhaar = () => {
    if (editingApp) {
      setEditAppAadhaarFrontPreview(editingApp.aadhaarFrontUrl || '');
      setEditAppAadhaarBackPreview(editingApp.aadhaarBackUrl || '');
      setEditAppAadhaarNumber(editingApp.aadhaarNumber || '7845 9210 3456');
    }
  };

  const handleOpenEditStudent = async (stu: Student) => {
    setEditingStudent(stu);
    setEditStuName(stu.name || '');
    setEditStuFather(stu.fatherName || '');
    setEditStuMother(stu.motherName || '');
    setEditStuDob(stu.dob || '');
    setEditStuGender(stu.gender || 'Male');
    setEditStuClass(stu.studentClass || 'कक्षा 1');
    setEditStuSchool(stu.schoolOrInstitute || '');
    setEditStuMobile(stu.mobile || '');
    setEditStuAddress(stu.address || '');
    setEditStuCategory(stu.category || 'OBC');
    setEditStuAadhaarNumber(stu.aadhaarNumber || '7845 9210 3456');
    setEditStuPhotoPreview(stu.photoUrl || '');
    setEditStuAadhaarFrontPreview(stu.aadhaarFrontUrl || '');
    setEditStuAadhaarBackPreview(stu.aadhaarBackUrl || '');

    if (stu.aadhaarFrontUrl === undefined || stu.aadhaarBackUrl === undefined) {
      const details = await SupabaseService.fetchStudentDetails(stu.id);
      if (details) {
        setEditingStudent((prev) => (prev && prev.id === stu.id ? { ...prev, ...details } : prev));
        if (details.aadhaarFrontUrl) setEditStuAadhaarFrontPreview(details.aadhaarFrontUrl);
        if (details.aadhaarBackUrl) setEditStuAadhaarBackPreview(details.aadhaarBackUrl);
      }
    }
  };

  const handleReloadStudentAadhaar = () => {
    if (editingStudent) {
      setEditStuAadhaarFrontPreview(editingStudent.aadhaarFrontUrl || '');
      setEditStuAadhaarBackPreview(editingStudent.aadhaarBackUrl || '');
      setEditStuAadhaarNumber(editingStudent.aadhaarNumber || '7845 9210 3456');
    }
  };

  const handleSaveStudentEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;

    updateStudent(editingStudent.id, {
      name: editStuName,
      fatherName: editStuFather,
      motherName: editStuMother,
      dob: editStuDob,
      gender: editStuGender,
      studentClass: editStuClass,
      schoolOrInstitute: editStuSchool,
      mobile: editStuMobile,
      address: editStuAddress,
      category: editStuCategory,
      aadhaarNumber: editStuAadhaarNumber,
      photoUrl: editStuPhotoPreview,
      aadhaarFrontUrl: editStuAadhaarFrontPreview,
      aadhaarBackUrl: editStuAadhaarBackPreview,
    });

    setEditingStudent(null);
  };

  const handleOpenEditVolunteer = async (vol: Volunteer) => {
    setEditingVolunteer(vol);
    setEditVolName(vol.name);
    setEditVolMobile(vol.mobile);
    setEditVolEmail(vol.email || '');
    setEditVolAge(vol.age || 25);
    setEditVolGender(vol.gender || 'Male');
    setEditVolAddress(vol.address || '');
    setEditVolDistrict(vol.district || 'नालंदा');
    setEditVolPreferredService(vol.preferredService || '');
    setEditVolOccupation(vol.occupation || '');
    setEditVolSkills(vol.skills || '');
    setEditVolAvailableTime(vol.availableTime || '');
    setEditVolAadhaarNumber(vol.aadhaarNumber || '');
    setEditVolStatus(vol.status || 'Active');
    setEditVolPhotoPreview(vol.photoUrl || '');
    setEditVolAadhaarFrontPreview(vol.aadhaarFrontUrl || '');
    setEditVolAadhaarBackPreview(vol.aadhaarBackUrl || '');

    if (vol.aadhaarFrontUrl === undefined || vol.aadhaarBackUrl === undefined) {
      const details = await SupabaseService.fetchVolunteerDetails(vol.id);
      if (details) {
        setEditingVolunteer((prev) => (prev && prev.id === vol.id ? { ...prev, ...details } : prev));
        if (details.aadhaarFrontUrl) setEditVolAadhaarFrontPreview(details.aadhaarFrontUrl);
        if (details.aadhaarBackUrl) setEditVolAadhaarBackPreview(details.aadhaarBackUrl);
        if (details.age) setEditVolAge(details.age);
        if (details.district) setEditVolDistrict(details.district);
      }
    }
  };

  const handleSaveVolunteerEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVolunteer) return;

    updateVolunteer(editingVolunteer.id, {
      name: editVolName,
      mobile: editVolMobile,
      email: editVolEmail,
      age: Number(editVolAge),
      gender: editVolGender,
      address: editVolAddress,
      district: editVolDistrict,
      preferredService: editVolPreferredService,
      occupation: editVolOccupation,
      skills: editVolSkills,
      availableTime: editVolAvailableTime,
      aadhaarNumber: editVolAadhaarNumber,
      status: editVolStatus,
      photoUrl: editVolPhotoPreview,
      aadhaarFrontUrl: editVolAadhaarFrontPreview,
      aadhaarBackUrl: editVolAadhaarBackPreview,
    });

    setActionToast({
      message:
        language === 'en'
          ? `Volunteer "${editVolName}" updated successfully.`
          : `स्वयंसेवक "${editVolName}" का विवरण सफलतापूर्वक अपडेट किया गया।`,
      type: 'success',
    });

    setEditingVolunteer(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8 print:p-0 print:m-0 print:max-w-none print:space-y-0">
      
      {/* Admin Header */}
      <div className="no-print bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-red-600 text-white font-bold text-[11px] uppercase tracking-wider">
              {language === 'en' ? 'Super Admin Control Panel' : 'सुपर एडमिन नियंत्रण कक्ष'}
            </span>
            <span className="text-xs text-blue-200">
              {t.banner.regNumberLabel}: {settings.registrationNumber}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black mt-1">
            {t.admin.dashboardTitle}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            {language === 'en'
              ? `Office: Raispar, Near Cricket Stadium, Rajgir - 803116, Nalanda, Bihar | Chairperson: Satyendra Kumar`
              : `कार्यालय: ${settings.address} | अध्यक्ष: ${settings.chairpersonName}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setActiveTab('service_images')}
            className={`px-4 py-2 text-xs font-bold rounded-xl shadow transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'service_images'
                ? 'bg-amber-400 text-slate-950 ring-2 ring-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
          >
            <ImageIcon className="w-4 h-4 text-amber-300" />
            <span>{language === 'en' ? '6 Project Images' : '6 सेवा फोटो बदलें'}</span>
          </button>

          <button
            onClick={() => setActiveTab('id_cards')}
            className="px-4 py-2 bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold text-xs rounded-xl shadow transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            <span>{language === 'en' ? `ID Cards (${totalIdCards})` : `ID Card प्रबंधन (${totalIdCards})`}</span>
          </button>

          <button
            onClick={() => setCurrentPage('home')}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-xl border border-white/20 transition-colors cursor-pointer"
          >
            {language === 'en' ? 'View Website' : 'वेबसाइट देखें'}
          </button>
          
          <button
            onClick={adminLogout}
            className="px-4 py-2 bg-red-600/80 hover:bg-red-600 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.admin.logoutBtn}</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="no-print flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'overview', label: t.admin.tabOverview, icon: Shield },
          { id: 'id_cards', label: t.admin.tabIdCards, count: totalIdCards, pending: pendingIdCards, icon: CreditCard, highlight: true },
          { id: 'applications', label: t.admin.tabApplications, count: totalApps, pending: pendingApps, icon: Users },
          {
            id: 'kanya_vivah',
            label: language === 'en' ? 'Kanya Vivah Aid' : 'कन्या विवाह सहायता',
            count: applications.filter((a) => a.serviceCategory === 'kanya_vivah').length,
            pending: applications.filter((a) => a.serviceCategory === 'kanya_vivah' && a.status === 'Pending').length,
            icon: Heart,
            highlight: true,
          },
          {
            id: 'senior_respect',
            label: language === 'en' ? 'Senior Respect Card' : 'बुजुर्ग सम्मान कार्ड',
            count: seniorRespectCounts.total,
            pending: seniorRespectCounts.pending,
            icon: Award,
            highlight: true,
          },
          { id: 'careers', label: language === 'en' ? 'Careers & Jobs' : 'करियर एवं भर्ती', count: jobApplications.length, pending: jobApplications.filter((j) => j.status === 'Pending').length, icon: Briefcase, isCareer: true },
          { id: 'students', label: t.admin.tabStudents, count: totalStudents, pending: pendingStudents, icon: GraduationCap },
          { id: 'volunteers', label: t.admin.tabVolunteers, count: totalVolunteers, pending: pendingVolunteers, icon: UserCheck },
          { id: 'donations', label: t.admin.tabDonations, icon: Heart },
          {
            id: 'memberships',
            label: language === 'en' ? 'Memberships & Audit' : 'सदस्यता व ऑडिट',
            count: memberships.length,
            pending: memberships.filter((m) => m.paymentStatus === 'Paid' && m.auditStatus === 'Pending Audit').length,
            icon: Award,
            highlight: true,
          },
          { id: 'announcements', label: t.admin.tabAnnouncements, icon: Bell },
          { id: 'service_images', label: language === 'en' ? '6 Project Images' : 'सेवा छवियां (Images)', icon: ImageIcon, isImages: true },
          { id: 'settings', label: t.admin.tabSettings, icon: Settings },
          { id: 'supabase', label: 'Supabase Cloud DB', icon: Database, isSupabase: true },
        ].map((tab) => {
          const Icon = tab.icon;
          const displayLabel = (tab as any).count !== undefined
            ? `${tab.label} (${(tab as any).count})`
            : tab.label;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-blue-900 text-white shadow-sm'
                  : (tab as any).isCareer
                  ? 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border border-emerald-300'
                  : (tab as any).isSupabase
                  ? 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border border-emerald-300'
                  : tab.highlight
                  ? 'bg-amber-100 text-amber-900 hover:bg-amber-200 border border-amber-300'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{displayLabel}</span>
              {(tab as any).pending !== undefined && (tab as any).pending > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950 border border-amber-500 shadow-2xs">
                  ⏳ {(tab as any).pending} {language === 'en' ? 'Pending' : 'लंबित'}
                </span>
              )}
              {(tab as any).isSupabase && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Admin Tab Animated Container */}
      <div key={activeTab} className="lkst-tab-open">
      {/* TAB 1: OVERVIEW / DASHBOARD */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-slate-500 text-[11px] block">{t.admin.statTotalApplications}</span>
              <strong className="text-2xl font-bold text-slate-900 font-mono">{totalApps}</strong>
              <span className="text-[10px] text-blue-600 block mt-1 font-semibold">
                {language === 'en' ? 'All Services' : 'सभी सेवाएं'}
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-slate-500 text-[11px] block">{t.admin.statPendingApplications}</span>
              <strong className="text-2xl font-bold text-amber-600 font-mono">{pendingApps}</strong>
              <span className="text-[10px] text-amber-600 block mt-1 font-semibold">
                {language === 'en' ? 'Pending' : 'प्रतीक्षारत'}
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-slate-500 text-[11px] block">{t.admin.statApprovedApplications}</span>
              <strong className="text-2xl font-bold text-emerald-700 font-mono">{approvedApps}</strong>
              <span className="text-[10px] text-emerald-600 block mt-1 font-semibold">
                {language === 'en' ? 'Approved' : 'सत्यापित'}
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-slate-500 text-[11px] block">
                {language === 'en' ? 'Rejected' : 'अस्वीकृत'}
              </span>
              <strong className="text-2xl font-bold text-rose-700 font-mono">{rejectedApps}</strong>
              <span className="text-[10px] text-rose-600 block mt-1 font-semibold">
                {language === 'en' ? 'Rejected' : 'अमान्य'}
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border-2 border-amber-400 bg-amber-50/40 shadow-sm">
              <span className="text-amber-900 text-[11px] block font-bold">{t.admin.statIdCards}</span>
              <strong className="text-2xl font-bold text-amber-950 font-mono">{totalIdCards}</strong>
              <span className="text-[10px] text-emerald-700 block mt-1 font-bold">
                {activeIdCards} {language === 'en' ? 'Active' : 'सक्रिय'}
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-slate-500 text-[11px] block">{t.admin.statDonations}</span>
              <strong className="text-xl font-bold text-red-600 font-mono">
                ₹{totalDonationsAmount.toLocaleString('en-IN')}
              </strong>
              <span className="text-[10px] text-slate-500 block mt-1">
                {donations.length} {language === 'en' ? 'Receipts' : 'रसीदें'}
              </span>
            </div>
          </div>

          {/* Recent Applications & Pending ID Verification Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pending Applications Box */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-500" />
                  <span>{language === 'en' ? 'Pending Service Applications' : 'प्रतीक्षारत सेवा आवेदन'}</span>
                </h3>
                <button
                  onClick={() => setActiveTab('applications')}
                  className="text-xs font-bold text-blue-800 hover:underline cursor-pointer"
                >
                  {language === 'en' ? 'View All →' : 'सभी देखें →'}
                </button>
              </div>

              <div className="divide-y divide-slate-100 text-xs">
                {applications.filter((a) => a.status === 'Pending').length === 0 ? (
                  <p className="text-slate-400 py-4 text-center">
                    {language === 'en' ? 'No pending applications.' : 'कोई प्रतीक्षारत आवेदन नहीं है।'}
                  </p>
                ) : (
                  applications
                    .filter((a) => a.status === 'Pending')
                    .slice(0, 4)
                    .map((app) => (
                      <div key={app.id} className="py-3 flex items-center justify-between gap-4">
                        <div>
                          <strong className="text-slate-900 block font-bold">{app.fullName}</strong>
                          <span className="text-slate-500 block text-[11px]">
                            {language === 'en' ? app.serviceCategory : app.serviceTitleHi} • {app.mobile}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleOpenEditApp(app)}
                            className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg text-xs cursor-pointer inline-flex items-center gap-1"
                            title={language === 'en' ? 'Edit Form & Aadhaar' : 'फॉर्म व आधार एडिट'}
                          >
                            <Edit className="w-3 h-3" />
                            <span>{language === 'en' ? 'Edit' : 'एडिट'}</span>
                          </button>
                          <button
                            onClick={() => {
                              setSelectedApp(app);
                              setNewStatus('Approved');
                              setStatusRemark(
                                language === 'en' ? 'Approved upon verification' : 'सत्यापन उपरांत स्वीकृत'
                              );
                            }}
                            className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg cursor-pointer"
                          >
                            {language === 'en' ? 'Approve & Issue ID' : 'स्वीकृत व ID जारी करें'}
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>

            {/* Quick ID Card Overview */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-blue-700" />
                  <span>{language === 'en' ? 'Recently Issued ID Cards' : 'नवीनतम जारी पहचान पत्र'}</span>
                </h3>
                <button
                  onClick={() => setActiveTab('id_cards')}
                  className="text-xs font-bold text-blue-800 hover:underline cursor-pointer"
                >
                  {language === 'en' ? 'All ID Cards →' : 'सभी ID Cards →'}
                </button>
              </div>

              {/* Founder & Chairperson Quick ID Card Row */}
              <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-50 via-rose-50/70 to-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={chairpersonIdCard.photoUrl || CHAIRPERSON_PHOTO}
                    alt={chairpersonIdCard.fullName}
                    className="w-11 h-11 rounded-xl object-cover object-top border-2 border-amber-400 bg-white shrink-0"
                  />
                  <div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-rose-800 bg-white px-2 py-0.5 rounded-full border border-rose-200">
                      <Award className="w-3 h-3 text-amber-600" />
                      {language === 'en' ? 'Founder & Chairperson' : 'संस्थापक एवं अध्यक्ष'}
                    </span>
                    <div className="font-extrabold text-xs sm:text-sm text-slate-900 mt-0.5">
                      {chairpersonIdCard.fullName}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveIdCard(chairpersonIdCard)}
                    className="px-2.5 py-1.5 bg-rose-800 hover:bg-rose-900 text-white text-[11px] font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{language === 'en' ? 'View ID' : 'ID देखें'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(chairIdBusy)}
                    onClick={() => handleDownloadChairpersonCard('png')}
                    className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-[11px] font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>PNG</span>
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(chairIdBusy)}
                    onClick={() => handleDownloadChairpersonCard('pdf')}
                    className="px-2.5 py-1.5 bg-blue-800 hover:bg-blue-900 disabled:opacity-60 text-white text-[11px] font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>
                </div>
              </div>

              <div className="divide-y divide-slate-100 text-xs">
                {eligibleIdCards.slice(0, 4).map((card, idx) => (
                  <div key={`${card.id}-${card.cardNumber || ''}-${idx}`} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="text-slate-900 font-bold">{card.fullName}</strong>
                        <span className="font-mono text-red-700 text-[10px] font-bold">
                          {card.cardNumber}
                        </span>
                      </div>
                      <span className="text-slate-500 text-[11px]">
                        {language === 'en' ? card.categoryLabelEn : card.categoryLabelHi} • {card.district}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setActiveIdCard(card)}
                        className="px-2.5 py-1 bg-blue-50 text-blue-800 hover:bg-blue-100 font-bold rounded-lg cursor-pointer"
                      >
                        {language === 'en' ? 'Print' : 'प्रिंट'}
                      </button>
                      <button
                        onClick={() => setVerifyModalCard(card)}
                        className="p-1 text-slate-500 hover:text-emerald-700 cursor-pointer"
                        title={language === 'en' ? 'Verify' : 'सत्यापन विवरण'}
                      >
                        <BadgeCheck className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 2: ID CARDS MANAGEMENT (NEW COMPLETE SYSTEM)
      ======================================================== */}
      {activeTab === 'id_cards' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          
          {/* Header & New Card CTA */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-blue-700" />
                <h2 className="text-lg font-bold text-slate-900">
                  {t.admin.tabIdCards} {language === 'en' ? 'Management' : 'प्रबंधन'}
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {language === 'en'
                  ? 'ID card generation, status tracking, and printing for all beneficiaries, students, and volunteers.'
                  : 'सभी स्वीकृत आवेदकों, विद्यार्थियों एवं स्वयंसेवकों के लिए पहचान पत्र निर्माण, स्थिति और प्रिंट व्यवस्था।'}
              </p>
            </div>

            <button
              onClick={() => setShowNewIdCardModal(true)}
              className="px-4 py-2.5 bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs rounded-xl shadow flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.admin.issueIdCardBtn}</span>
            </button>
          </div>

          {/* Dedicated Founder & Chairperson (Satyendra Kumar) Official ID Card Section */}
          <div className="bg-gradient-to-br from-[#7f1d1d] via-[#991b1b] to-[#6b1115] rounded-2xl p-5 text-white border-2 border-amber-400 shadow-md space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-amber-300 bg-amber-50 shadow-lg shrink-0">
                  <img
                    src={chairpersonIdCard.photoUrl || CHAIRPERSON_PHOTO}
                    alt={chairpersonIdCard.fullName}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                    <Award className="w-3 h-3" />
                    <span>{language === 'en' ? 'Official Founder & Chairperson ID Card' : 'आधिकारिक संस्थापक एवं अध्यक्ष पहचान पत्र'}</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-white leading-tight">
                    {chairpersonIdCard.fullName}
                  </h3>
                  <p className="text-xs text-amber-200 font-semibold">
                    {chairpersonIdCard.roleOrClass} • <span className="font-mono">{chairpersonIdCard.cardNumber}</span> • {chairpersonIdCard.validTill}
                  </p>
                  <p className="text-[11px] text-rose-100">
                    पिता: <span className="font-bold text-white">{chairpersonIdCard.fatherOrHusbandName}</span> • जन्म तिथि:{' '}
                    <span className="font-mono font-bold text-white">{chairpersonIdCard.dob}</span> • मोबाइल:{' '}
                    <span className="font-mono font-bold">{chairpersonIdCard.mobile}</span> • Reg. No.:{' '}
                    <span className="font-mono font-bold">{chairpersonIdCard.registrationNumber}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveIdCard(chairpersonIdCard)}
                  className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold rounded-xl shadow inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>{language === 'en' ? 'View & Print ID Card' : 'ID कार्ड देखें / प्रिंट करें'}</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(chairIdBusy)}
                  onClick={() => handleDownloadChairpersonCard('png')}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-extrabold rounded-xl shadow inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>{chairIdBusy === 'png' ? 'PNG बन रहा...' : language === 'en' ? 'Download PNG' : 'PNG डाउनलोड'}</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(chairIdBusy)}
                  onClick={() => handleDownloadChairpersonCard('pdf')}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-extrabold rounded-xl shadow inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{chairIdBusy === 'pdf' ? 'PDF बन रहा...' : language === 'en' ? 'Download PDF' : 'PDF डाउनलोड'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    showChairpersonIdEdit ? setShowChairpersonIdEdit(false) : handleOpenChairpersonIdEdit()
                  }
                  className="px-3 py-2 bg-white/15 hover:bg-white/25 text-white text-xs font-bold rounded-xl border border-white/25 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>{showChairpersonIdEdit ? 'बंद करें' : language === 'en' ? 'Edit Details' : 'विवरण एडिट'}</span>
                </button>
              </div>
            </div>

            {/* Optional Inline Edit Drawer for Chairperson ID Card Details */}
            {showChairpersonIdEdit && (
              <form
                onSubmit={handleSaveChairpersonIdOverrides}
                className="bg-white text-slate-900 rounded-xl p-4 space-y-3 border border-amber-300"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="text-xs font-extrabold text-rose-900">
                    संस्थापक एवं अध्यक्ष पहचान पत्र विवरण संपादित करें (पिता का नाम, जन्म तिथि, ब्लड ग्रुप आदि)
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowChairpersonIdEdit(false)}
                    className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">पूरा नाम</label>
                    <input
                      type="text"
                      value={chairIdDraft.fullName || ''}
                      onChange={(e) => setChairIdDraft((p) => ({ ...p, fullName: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">पिता का नाम</label>
                    <input
                      type="text"
                      value={chairIdDraft.fatherOrHusbandName || ''}
                      onChange={(e) => setChairIdDraft((p) => ({ ...p, fatherOrHusbandName: e.target.value }))}
                      placeholder="पिता का नाम दर्ज करें"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">जन्म तिथि (DOB)</label>
                    <input
                      type="text"
                      value={chairIdDraft.dob || ''}
                      onChange={(e) => setChairIdDraft((p) => ({ ...p, dob: e.target.value }))}
                      placeholder="DD/MM/YYYY (उदा. 20/05/1989)"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">ब्लड ग्रुप (Blood Group)</label>
                    <input
                      type="text"
                      value={chairIdDraft.bloodGroup || ''}
                      onChange={(e) => setChairIdDraft((p) => ({ ...p, bloodGroup: e.target.value }))}
                      placeholder="उदा. B+, O+"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">कार्ड नंबर</label>
                    <input
                      type="text"
                      value={chairIdDraft.cardNumber || ''}
                      onChange={(e) => setChairIdDraft((p) => ({ ...p, cardNumber: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">मोबाइल नंबर</label>
                    <input
                      type="tel"
                      value={chairIdDraft.mobile || ''}
                      onChange={(e) => setChairIdDraft((p) => ({ ...p, mobile: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">पद / Designation</label>
                    <input
                      type="text"
                      value={chairIdDraft.roleOrClass || ''}
                      onChange={(e) => setChairIdDraft((p) => ({ ...p, roleOrClass: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block font-bold text-slate-700 mb-1">पता (Address)</label>
                    <input
                      type="text"
                      value={chairIdDraft.address || ''}
                      onChange={(e) => setChairIdDraft((p) => ({ ...p, address: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">फोटो बदलें (वैकल्पिक)</label>
                    <label className="w-full px-3 py-2 border border-slate-300 bg-slate-50 hover:bg-amber-50 rounded-lg inline-flex items-center justify-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-rose-700" />
                      <span>नई फोटो चुनें</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (ev) => {
                          const file = ev.target.files?.[0];
                          if (!file) return;
                          const compressed = await compressImageFile(file, 450, 550, 0.85, 80 * 1024);
                          if (compressed) {
                            setChairIdDraft((p) => ({ ...p, photoUrl: compressed }));
                          }
                          ev.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowChairpersonIdEdit(false)}
                    className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
                  >
                    रद्द करें
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>विवरण सेव करें</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Smart ID Card Orders & Service Fee Ledger (Separated from Donations) */}
          <div className="bg-gradient-to-r from-amber-500/10 via-amber-50 to-orange-50 rounded-2xl border-2 border-amber-300 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-200 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-600 text-white uppercase tracking-wider">
                    {language === 'en' ? 'Service Fee Ledger' : 'सर्विस फीस लेजर'}
                  </span>
                  <span className="text-xs text-amber-900 font-bold">
                    {language === 'en' ? '₹200 Special Service & Free Smart ID Orders' : '₹200 विशेष सेवा एवं निःशुल्क स्मार्ट कार्ड आवेदन'}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-black text-slate-900 mt-1">
                  {language === 'en'
                    ? 'Smart ID Card Approval & Issue Gate'
                    : 'स्मार्ट पहचान पत्र अनुमोदन एवं जारीकरण नियंत्रण'}
                </h3>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  {language === 'en'
                    ? 'Note: ₹200 fees are administrative charges recorded in id_card_orders, strictly isolated from charitable donations. Cards remain locked until you click Approve.'
                    : 'सूचना: ₹200 का शुल्क प्रशासनिक सेवा शुल्क है और धर्मार्थ दान से पूर्णतः अलग है। कार्ड तब तक लॉक रहता है जब तक आप स्वीकृति प्रदान नहीं करते।'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="text-right text-xs bg-white px-3 py-1.5 rounded-xl border border-amber-300 font-bold shadow-2xs">
                  <span className="text-[10px] text-slate-500 block uppercase">Paid Service Orders</span>
                  <span className="text-amber-800 font-mono font-black text-sm">
                    {idCardOrders.filter((o) => o.isPaid).length} (₹{idCardOrders.filter((o) => o.isPaid).reduce((s, o) => s + (o.amountFee || 0), 0).toLocaleString('en-IN')})
                  </span>
                </div>
              </div>
            </div>

            {/* Orders List */}
            {idCardOrders.length === 0 ? (
              <div className="text-center py-4 text-xs text-slate-500">
                {language === 'en' ? 'No Smart ID Card registration orders recorded yet.' : 'अभी कोई स्मार्ट कार्ड पंजीकरण ऑर्डर दर्ज नहीं है।'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-amber-100/60 text-slate-700 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-2.5">Applicant / Mobile</th>
                      <th className="py-2 px-2.5">Tier & Fee</th>
                      <th className="py-2 px-2.5">Payment / Gateway</th>
                      <th className="py-2 px-2.5">Approval Status</th>
                      <th className="py-2 px-2.5 text-right">Card Issuance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-200/60 text-[11px]">
                    {idCardOrders.map((order) => (
                      <tr key={order.orderId} className="hover:bg-amber-100/30">
                        <td className="py-2 px-2.5 font-bold text-slate-900">
                          <div>{order.fullName}</div>
                          <div className="font-mono text-[10px] text-slate-500">{order.mobile}</div>
                        </td>
                        <td className="py-2 px-2.5">
                          {order.tier === 'special_service_200' ? (
                            <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 font-bold font-mono">
                              Special ₹200
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                              Free Associate
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-2.5">
                          {order.isPaid ? (
                            <div className="text-emerald-700 font-bold flex items-center gap-1 font-mono text-[10px]">
                              <CheckCircle className="w-3 h-3 text-emerald-600" />
                              <span>Paid ({order.paymentId || 'Verified'})</span>
                            </div>
                          ) : (
                            <span className="text-slate-500 text-[10px]">Free Tier (₹0)</span>
                          )}
                        </td>
                        <td className="py-2 px-2.5">
                          {order.adminApproved ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span>Approved & Issued</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">
                              <Lock className="w-3 h-3 text-amber-700" />
                              <span>Locked (Pending)</span>
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-2.5 text-right">
                          {!order.adminApproved ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await approveIdCardOrder(order.orderId || order.id, 'Trust Admin');
                                setActionToast({
                                  message: language === 'en' ? `ID Card for ${order.fullName} approved and issued!` : `${order.fullName} का पहचान पत्र स्वीकृत एवं जारी कर दिया गया!`,
                                  type: 'success',
                                });
                              }}
                              className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg text-[10.5px] cursor-pointer shadow-xs inline-flex items-center gap-1"
                            >
                              <BadgeCheck className="w-3 h-3 text-amber-300" />
                              <span>{language === 'en' ? 'Approve & Issue ID' : 'अनुमोदन व कार्ड जारी करें'}</span>
                            </button>
                          ) : (
                            <span className="text-[10px] text-emerald-700 font-bold">Active in ID Cards List</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Filters & Search */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={idSearchQuery}
                onChange={(e) => setIdSearchQuery(e.target.value)}
                placeholder={
                  language === 'en'
                    ? 'Search by name, card no, reg ID or phone...'
                    : 'नाम, कार्ड नंबर, Reg ID या फोन से खोजें...'
                }
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            {/* Category Filter */}
            <div>
              <select
                value={idCategoryFilter}
                onChange={(e) => setIdCategoryFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none"
              >
                <option value="all">{language === 'en' ? 'All Categories' : 'सभी श्रेणियां'}</option>
                <option value="membership">{language === 'en' ? 'Trust Life Member ID Card' : 'आजीवन सदस्य पहचान पत्र (Member)'}</option>
                <option value="student">{language === 'en' ? 'Student ID Card' : 'विद्यार्थी पहचान पत्र'}</option>
                <option value="orphanage">{language === 'en' ? 'Orphanage ID Card' : 'अनाथ आश्रम'}</option>
                <option value="old_age">{language === 'en' ? 'Senior Citizen ID Card' : 'वृद्ध आश्रम'}</option>
                <option value="widow">{language === 'en' ? 'Widow Support ID Card' : 'विधवा संबल'}</option>
                <option value="medical">{language === 'en' ? 'Medical Assistance ID Card' : 'निःशुल्क चिकित्सा'}</option>
                <option value="education">{language === 'en' ? 'Education Support ID Card' : 'शिक्षा सहायता'}</option>
                <option value="volunteer">{language === 'en' ? 'Volunteer ID Card' : 'स्वयंसेवक'}</option>
                <option value="beneficiary">{language === 'en' ? 'Beneficiary ID Card' : 'सामान्य लाभार्थी'}</option>
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <select
                value={idStatusFilter}
                onChange={(e) => setIdStatusFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none"
              >
                <option value="all">{language === 'en' ? 'All Statuses' : 'सभी स्थितियां'}</option>
                <option value="Active">{language === 'en' ? 'Active' : 'सक्रिय'}</option>
                <option value="Approved">{language === 'en' ? 'Approved' : 'स्वीकृत'}</option>
                <option value="Pending">{language === 'en' ? 'Pending' : 'प्रतीक्षारत'}</option>
                <option value="Suspended">{language === 'en' ? 'Suspended' : 'निलंबित'}</option>
                <option value="Expired">{language === 'en' ? 'Expired' : 'समाप्त'}</option>
                <option value="Rejected">{language === 'en' ? 'Rejected' : 'अस्वीकृत'}</option>
              </select>
            </div>
          </div>

          {/* Status Quick Filter Chips */}
          <div className="flex flex-wrap items-center gap-2 pt-1 pb-1">
            <button
              onClick={() => setIdStatusFilter('all')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                idStatusFilter === 'all'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {language === 'en' ? 'All ID Cards' : 'सभी ID Cards'} ({totalIdCards})
            </button>
            <button
              onClick={() => setIdStatusFilter('Pending')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                idStatusFilter === 'Pending'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300'
              }`}
            >
              <span>⏳ {language === 'en' ? 'Pending Approval' : 'प्रतीक्षारत (Pending)'}</span>
              <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 font-black text-[10px]">
                {pendingIdCards}
              </span>
            </button>
            <button
              onClick={() => {
                setIdStatusFilter('Active');
                setIdCategoryFilter('all');
              }}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                idStatusFilter === 'Active' && idCategoryFilter === 'all'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300'
              }`}
            >
              <span>✓ {language === 'en' ? 'Active' : 'सक्रिय (Active)'}</span>
              <span className="px-1.5 py-0.2 rounded-full bg-emerald-200 text-emerald-950 font-black text-[10px]">
                {activeIdCards}
              </span>
            </button>
            <button
              onClick={() => {
                setIdCategoryFilter(idCategoryFilter === 'membership' ? 'all' : 'membership');
                setIdStatusFilter('all');
              }}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                idCategoryFilter === 'membership'
                  ? 'bg-rose-800 text-white shadow-xs'
                  : 'bg-rose-50 hover:bg-rose-100 text-rose-900 border border-rose-300'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>{language === 'en' ? 'Life Members' : 'आजीवन सदस्य (Members)'}</span>
              <span className="px-1.5 py-0.2 rounded-full bg-rose-200 text-rose-950 font-black text-[10px]">
                {memberIdCards.length}
              </span>
            </button>
          </div>

          {/* ID Cards Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-2xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold">
                <tr>
                  <th className="py-3 px-3">{language === 'en' ? 'ID Card No.' : 'कार्ड संख्या'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Cardholder Name' : 'कार्डधारक'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Category' : 'पहचान श्रेणी'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Reg No.' : 'पंजीकरण सं.'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Mobile' : 'मोबाइल'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Validity' : 'वैधता'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Status' : 'स्थिति'}</th>
                  <th className="py-3 px-3 text-right">{language === 'en' ? 'Actions' : 'कार्य'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredIdCards.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      {language === 'en' ? 'No ID card records found.' : 'कोई पहचान पत्र रिकॉर्ड नहीं मिला।'}
                    </td>
                  </tr>
                ) : (
                  filteredIdCards.map((card, idx) => {
                    const cfg = ID_CARD_CATEGORY_CONFIG[card.category] || ID_CARD_CATEGORY_CONFIG.beneficiary;
                    const catLabel = language === 'en' ? (card.categoryLabelEn || card.category) : card.categoryLabelHi;
                    const isCardActive = card.status === 'Active' || card.status === 'Approved';
                    return (
                      <tr key={`${card.id}-${card.cardNumber || ''}-${idx}`} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-3 font-mono font-black text-red-700">
                          {card.cardNumber}
                        </td>
                        <td className="py-3 px-3">
                          <strong className="text-slate-900 block">{card.fullName}</strong>
                          <span className="text-[10px] text-slate-400">{card.fatherOrHusbandName}</span>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${cfg.badgeClass}`}>
                            {catLabel}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600">{card.registrationNumber}</td>
                        <td className="py-3 px-3 font-mono">{card.mobile}</td>
                        <td className="py-3 px-3 font-medium text-slate-700">
                          {isCardActive && card.issueDate ? (
                            <div className="leading-tight">
                              <span className="block text-[10px] text-slate-500 font-mono">
                                {language === 'en' ? 'Issued:' : 'जारी:'} <strong className="text-slate-800">{card.issueDate}</strong>
                              </span>
                              <span className="block text-[10px] text-emerald-700 font-semibold">
                                {language === 'en' ? 'Valid:' : 'वैध:'} {card.validTill}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[10px] text-amber-700 font-bold">
                              {language === 'en' ? 'After Approval' : 'स्वीकृति के बाद जारी'}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              isCardActive
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : card.status === 'Pending'
                                ? 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse'
                                : 'bg-rose-100 text-rose-800 border border-rose-300'
                            }`}
                          >
                            {language === 'en'
                              ? card.status
                              : card.status === 'Active'
                              ? 'सक्रिय'
                              : card.status === 'Approved'
                              ? 'स्वीकृत'
                              : card.status === 'Pending'
                              ? 'प्रतीक्षारत'
                              : card.status === 'Suspended'
                              ? 'निलंबित'
                              : card.status === 'Expired'
                              ? 'समाप्त'
                              : 'अस्वीकृत'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right space-x-1 whitespace-nowrap">
                          {/* Quick Approve Action if pending (non-membership cards) */}
                          {!isCardActive && card.sourceType !== 'membership' && (
                            <button
                              onClick={() => {
                                updateIdCard(card.id, { status: 'Active' });
                                setActionToast({
                                  message:
                                    language === 'en'
                                      ? `ID Card "${card.cardNumber}" approved and activated! Print option unlocked.`
                                      : `पहचान पत्र "${card.cardNumber}" स्वीकृत व सक्रिय किया गया! प्रिंट विकल्प चालू हुआ।`,
                                  type: 'success',
                                });
                                void triggerAdminStatusSms({
                                  mobile: card.mobile,
                                  applicantName: card.fullName,
                                  status: 'Approved',
                                  kind: 'id_card',
                                  referenceId: card.registrationNumber,
                                  cardNumber: card.cardNumber,
                                });
                              }}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[11px] cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                              title={language === 'en' ? 'Approve & Activate ID Card' : 'पहचान पत्र स्वीकृत व सक्रिय करें'}
                            >
                              <CheckCircle className="w-3.5 h-3.5 inline" />
                              <span>{language === 'en' ? 'Approve' : 'स्वीकृति दें'}</span>
                            </button>
                          )}

                          {/* Quick Reject Action for Pending ID Cards */}
                          {card.status === 'Pending' && card.sourceType !== 'membership' && (
                            <button
                              onClick={() => {
                                updateIdCard(card.id, { status: 'Rejected' });
                                void triggerAdminStatusSms({
                                  mobile: card.mobile,
                                  applicantName: card.fullName,
                                  status: 'Rejected',
                                  kind: 'id_card',
                                  referenceId: card.registrationNumber,
                                  cardNumber: card.cardNumber,
                                  reason: language === 'en' ? 'Details could not be verified' : 'विवरण सत्यापित नहीं हो सका',
                                });
                              }}
                              className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded font-bold text-[11px] cursor-pointer"
                              title={language === 'en' ? 'Reject ID Card & Notify' : 'अस्वीकृत करें व SMS भेजें'}
                            >
                              {language === 'en' ? 'Reject' : 'अस्वीकृत'}
                            </button>
                          )}

                          {/* Quick Re-send SMS / WhatsApp Download Link for Active or Rejected ID Cards */}
                          {(isCardActive || card.status === 'Rejected') && (
                            <button
                              onClick={() =>
                                void triggerAdminStatusSms({
                                  mobile: card.mobile,
                                  applicantName: card.fullName,
                                  status: isCardActive ? 'Approved' : 'Rejected',
                                  kind: 'id_card',
                                  referenceId: card.registrationNumber,
                                  cardNumber: card.cardNumber,
                                })
                              }
                              className="px-2 py-1 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded font-bold text-[11px] cursor-pointer"
                              title={language === 'en' ? 'Send Download Link SMS / WhatsApp' : 'SMS / WhatsApp डाउनलोड लिंक भेजें'}
                            >
                              SMS
                            </button>
                          )}

                          {/* View & Print (Only active after approval) */}
                          {isCardActive ? (
                            <button
                              onClick={() => setActiveIdCard(card)}
                              className="px-2.5 py-1 bg-blue-900 hover:bg-blue-950 text-white rounded font-bold text-[11px] cursor-pointer"
                              title={language === 'en' ? 'View and print card' : 'कार्ड देखें व प्रिंट करें'}
                            >
                              <Printer className="w-3.5 h-3.5 inline mr-1" />
                              {language === 'en' ? 'Card' : 'कार्ड'}
                            </button>
                          ) : (
                            <button
                              disabled
                              className="px-2.5 py-1 bg-slate-200 text-slate-400 rounded font-bold text-[11px] cursor-not-allowed border border-slate-300 inline-flex items-center gap-1"
                              title={language === 'en' ? 'Locked: Approval required before printing' : 'प्रिंट लॉक: पहले स्वीकृति दें'}
                            >
                              <Printer className="w-3.5 h-3.5 inline" />
                              <span>{language === 'en' ? 'Card 🔒' : 'कार्ड 🔒'}</span>
                            </button>
                          )}

                          {/* Digital Verification */}
                          <button
                            onClick={() => setVerifyModalCard(card)}
                            className="px-2 py-1 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 rounded font-bold text-[11px] cursor-pointer"
                            title={language === 'en' ? 'Verification details' : 'सत्यापन विवरण'}
                          >
                            <BadgeCheck className="w-3.5 h-3.5 inline" />
                          </button>

                          {card.sourceType === 'membership' ? (
                            <button
                              onClick={() => setActiveTab('memberships')}
                              className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-800 rounded font-bold text-[11px] cursor-pointer"
                              title={language === 'en' ? 'Manage in Memberships & Audit tab' : 'सदस्यता टैब में प्रबंधित करें'}
                            >
                              <Award className="w-3.5 h-3.5 inline" />
                            </button>
                          ) : (
                            <>
                              {/* Quick Edit Status */}
                              <button
                                onClick={() => setSelectedCardForEdit(card)}
                                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] cursor-pointer"
                                title={language === 'en' ? 'Change status' : 'स्थिति बदलें'}
                              >
                                <Edit className="w-3.5 h-3.5 inline" />
                              </button>

                              {/* Delete Card */}
                              <button
                                onClick={() => {
                                  setDeleteConfirmItem({
                                    type: 'id_card',
                                    id: card.id,
                                    title: card.cardNumber,
                                    details: `${card.fullName} (${catLabel}) • ${card.mobile || ''}`,
                                  });
                                }}
                                className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-700 rounded cursor-pointer transition-colors"
                                title={language === 'en' ? 'Delete ID Card' : 'पहचान पत्र हटाएं'}
                              >
                                <Trash2 className="w-3.5 h-3.5 inline" />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: APPLICATIONS MANAGEMENT */}
      {activeTab === 'applications' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {language === 'en' ? 'Service Applications Management' : 'सेवा सहायता आवेदन प्रबंधन'}
              </h2>
              <p className="text-xs text-slate-500">
                {language === 'en'
                  ? 'Review applications for orphanage, senior care, widow support, healthcare, and education.'
                  : 'अनाथ आश्रम, वृद्ध आश्रम, विधवा संबल, चिकित्सा एवं शिक्षा सहायता आवेदनों की समीक्षा।'}
              </p>
            </div>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={appSearchQuery}
                onChange={(e) => setAppSearchQuery(e.target.value)}
                placeholder={
                  language === 'en' ? 'Search by name, ID or phone...' : 'आवेदक नाम, आईडी या फोन...'
                }
                className="w-full pl-9 pr-3 py-2 text-xs border rounded-xl"
              />
            </div>
            <div>
              <select
                value={appCategoryFilter}
                onChange={(e) => setAppCategoryFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs border rounded-xl"
              >
                <option value="all">{language === 'en' ? 'All Service Categories' : 'सभी सेवा श्रेणियां'}</option>
                <option value="orphanage">{language === 'en' ? 'Orphanage' : 'अनाथ आश्रम'}</option>
                <option value="old_age">{language === 'en' ? 'Old Age Home' : 'वृद्ध आश्रम'}</option>
                <option value="widow">{language === 'en' ? 'Widow Support' : 'विधवा आश्रम / संबल'}</option>
                <option value="education">{language === 'en' ? 'Free Education' : 'निःशुल्क शिक्षा'}</option>
                <option value="medical">{language === 'en' ? 'Free Medical' : 'निःशुल्क चिकित्सा'}</option>
                <option value="kanya_vivah">{language === 'en' ? 'Kanya Vivah Assistance' : 'कन्या विवाह सहायता'}</option>
              </select>
            </div>
            <div>
              <select
                value={appStatusFilter}
                onChange={(e) => setAppStatusFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs border rounded-xl"
              >
                <option value="all">{language === 'en' ? 'All Statuses' : 'सभी स्थितियां'}</option>
                <option value="Pending">{language === 'en' ? 'Pending' : 'प्रतीक्षारत'}</option>
                <option value="Under Review">{language === 'en' ? 'Under Review' : 'समीक्षाधीन'}</option>
                <option value="Approved">{language === 'en' ? 'Approved' : 'स्वीकृत'}</option>
                <option value="Rejected">{language === 'en' ? 'Rejected' : 'अस्वीकृत'}</option>
              </select>
            </div>
          </div>

          {/* Applications Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-2xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold">
                <tr>
                  <th className="py-3 px-3">{language === 'en' ? 'Application ID' : 'आवेदन आईडी'}</th>
                  <th className="py-3 px-3">{t.admin.applicantColumn}</th>
                  <th className="py-3 px-3">{t.admin.serviceColumn}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Mobile' : 'मोबाइल'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Location' : 'स्थान'}</th>
                  <th className="py-3 px-3">{t.admin.statusColumn}</th>
                  <th className="py-3 px-3 text-right">{t.admin.actionsColumn}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredApps.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      {language === 'en' ? 'No applications found.' : 'कोई आवेदन नहीं मिला'}
                    </td>
                  </tr>
                ) : (
                  filteredApps.map((app, idx) => {
                    const isKanyaVivah = app.serviceCategory === 'kanya_vivah';
                    const card = isKanyaVivah
                      ? undefined
                      : eligibleIdCards.find(
                          (c) => c.sourceId === app.id || c.registrationNumber === app.id
                        );
                    const serviceTitle = language === 'en' ? app.serviceCategory : app.serviceTitleHi;
                    return (
                      <tr key={`${app.id}-${idx}`} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-3 font-mono font-bold text-blue-900">{app.id}</td>
                        <td className="py-3 px-3">
                          <strong className="text-slate-900 block">{app.fullName}</strong>
                          <span className="text-[11px] text-slate-400">{app.fatherOrHusbandName}</span>
                          {(app.photoUrl || app.aadhaarFrontUrl || app.aadhaarBackUrl) && (
                            <div className="flex items-center gap-1 mt-1 flex-wrap">
                              {app.photoUrl && (
                                <span className="inline-block px-1.5 py-0.2 text-[9px] bg-blue-50 text-blue-700 rounded font-semibold border border-blue-200">
                                  {language === 'en' ? 'Photo' : 'फोटो'}
                                </span>
                              )}
                              {app.aadhaarFrontUrl && (
                                <span className="inline-block px-1.5 py-0.2 text-[9px] bg-emerald-50 text-emerald-700 rounded font-semibold border border-emerald-200">
                                  {language === 'en' ? 'Aadhaar (F)' : 'आधार (आगे)'}
                                </span>
                              )}
                              {app.aadhaarBackUrl && (
                                <span className="inline-block px-1.5 py-0.2 text-[9px] bg-emerald-50 text-emerald-700 rounded font-semibold border border-emerald-200">
                                  {language === 'en' ? 'Aadhaar (B)' : 'आधार (पीछे)'}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3">{serviceTitle}</td>
                        <td className="py-3 px-3 font-mono">{app.mobile}</td>
                        <td className="py-3 px-3">{app.district}, {app.village}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              app.status === 'Approved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : app.status === 'Under Review'
                                ? 'bg-amber-100 text-amber-800'
                                : app.status === 'Rejected'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-slate-100 text-slate-800'
                            }`}
                          >
                            {language === 'en'
                              ? app.status
                              : app.status === 'Approved'
                              ? 'स्वीकृत'
                              : app.status === 'Under Review'
                              ? 'समीक्षाधीन'
                              : app.status === 'Rejected'
                              ? 'अस्वीकृत'
                              : 'प्रतीक्षारत'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right space-x-1 whitespace-nowrap">
                          {/* उम्मीदवार फॉर्म एडिट */}
                          <button
                            onClick={() => handleOpenEditApp(app)}
                            className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded font-bold text-[11px] cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                            title={language === 'en' ? 'Edit Candidate Form & Aadhaar' : 'उम्मीदवार फॉर्म व आधार एडिट करें'}
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>{language === 'en' ? 'Edit Form' : 'फॉर्म एडिट'}</span>
                          </button>

                          {/* Print या PDF ऑप्शन (स्वीकृति के बाद ही उपलब्ध) */}
                          {app.status === 'Approved' ? (
                            <button
                              onClick={() => handleOpenPrintableDossier(app, 'application')}
                              className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-800 rounded font-bold text-[11px] cursor-pointer inline-flex items-center gap-1"
                              title={language === 'en' ? 'Print or Save PDF' : 'प्रपत्र प्रिंट या PDF'}
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>{language === 'en' ? 'Print/PDF' : 'प्रिंट/PDF'}</span>
                            </button>
                          ) : (
                            <button
                              disabled
                              className="px-2.5 py-1 bg-slate-100 text-slate-400 rounded font-bold text-[11px] cursor-not-allowed inline-flex items-center gap-1 border border-slate-200"
                              title={language === 'en' ? 'Printing is locked until application is approved' : 'अनुमोदन के बिना प्रिंट वर्जित है (पहले स्वीकृति दें)'}
                            >
                              <Printer className="w-3.5 h-3.5 opacity-40" />
                              <span>{language === 'en' ? 'Print 🔒' : 'प्रिंट 🔒'}</span>
                            </button>
                          )}

                          {/* विवरण देखें */}
                          <button
                            onClick={() => setActiveReceipt({ type: 'application', data: app })}
                            className="px-2 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded font-bold text-[11px] cursor-pointer"
                            title={language === 'en' ? 'View Details' : 'विवरण देखें'}
                          >
                            {language === 'en' ? 'Details' : 'विवरण'}
                          </button>

                          {/* Quick action: स्वीकृत करें if pending/under review */}
                          {app.status !== 'Approved' && (
                            <button
                              onClick={() => {
                                updateApplicationStatus(
                                  app.id,
                                  'Approved',
                                  language === 'en' ? 'Approved by admin' : 'कार्यालय द्वारा स्वीकृत'
                                );
                                setActionToast({ message: language === 'en' ? 'Application approved successfully!' : 'आवेदन सफलतापूर्वक स्वीकृत किया गया!' });
                                void triggerAdminStatusSms({
                                  mobile: app.mobile,
                                  applicantName: app.fullName,
                                  status: 'Approved',
                                  kind: 'application',
                                  referenceId: app.id,
                                  cardNumber: card?.cardNumber,
                                });
                              }}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[11px] cursor-pointer shadow-xs inline-flex items-center gap-1"
                              title={language === 'en' ? 'Approve & Unlock Print' : 'स्वीकृति दें (प्रिंट अनलॉक करें)'}
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>{language === 'en' ? 'Approve' : 'स्वीकृति दें'}</span>
                            </button>
                          )}

                          {/* Quick action: अस्वीकृत करें if not rejected */}
                          {app.status !== 'Rejected' && (
                            <button
                              onClick={() => {
                                const rejectMsg = language === 'en' ? 'Incomplete documentation' : 'दस्तावेज अपूर्ण';
                                updateApplicationStatus(
                                  app.id,
                                  'Rejected',
                                  rejectMsg
                                );
                                void triggerAdminStatusSms({
                                  mobile: app.mobile,
                                  applicantName: app.fullName,
                                  status: 'Rejected',
                                  kind: 'application',
                                  referenceId: app.id,
                                  reason: rejectMsg,
                                });
                              }}
                              className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded font-bold text-[11px] cursor-pointer"
                              title={language === 'en' ? 'Reject' : 'अस्वीकृत करें'}
                            >
                              {language === 'en' ? 'Reject' : 'अस्वीकृत करें'}
                            </button>
                          )}

                          {(app.status === 'Approved' || app.status === 'Rejected') && (
                            <button
                              onClick={() =>
                                void triggerAdminStatusSms({
                                  mobile: app.mobile,
                                  applicantName: app.fullName,
                                  status: app.status === 'Approved' ? 'Approved' : 'Rejected',
                                  kind: 'application',
                                  referenceId: app.id,
                                  cardNumber: card?.cardNumber,
                                  reason: app.status === 'Rejected' ? app.statusRemarks : undefined,
                                })
                              }
                              className="px-2 py-1 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded font-bold text-[11px] cursor-pointer"
                              title={language === 'en' ? 'Send Status SMS / WhatsApp' : 'SMS / WhatsApp भेजें'}
                            >
                              SMS
                            </button>
                          )}

                          {/* ID Card link if exists or can be issued (not applicable for Kanya Vivah Sahayata) */}
                          {!isKanyaVivah && (
                            card ? (
                              <button
                                onClick={() => setActiveIdCard(card)}
                                className="px-2 py-1 bg-amber-100 text-amber-900 hover:bg-amber-200 rounded font-bold text-[11px] cursor-pointer"
                                title={language === 'en' ? 'View ID Card' : 'पहचान पत्र देखें'}
                              >
                                <CreditCard className="w-3.5 h-3.5 inline mr-1" />
                                {language === 'en' ? 'ID Card' : 'पहचान पत्र'}
                              </button>
                            ) : (
                              app.status === 'Approved' && (
                                <button
                                  onClick={() => {
                                    const newC = generateIdCardForRecord('application', app, 'Active');
                                    setActiveIdCard(newC);
                                  }}
                                  className="px-2 py-1 bg-blue-50 text-blue-800 hover:bg-blue-100 rounded font-bold text-[11px] cursor-pointer"
                                  title={language === 'en' ? 'Issue ID Card' : 'पहचान पत्र जारी करें'}
                                >
                                  {language === 'en' ? '+ Issue ID' : '+ पहचान पत्र'}
                                </button>
                              )
                            )
                          )}

                          <button
                            onClick={() => {
                              setSelectedApp(app);
                              setNewStatus(app.status);
                              setStatusRemark(app.statusRemarks || '');
                            }}
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] cursor-pointer"
                            title={language === 'en' ? 'Change status' : 'विस्तृत स्थिति बदलें'}
                          >
                            <Edit className="w-3.5 h-3.5 inline" />
                          </button>
                          <button
                            onClick={() => {
                              setDeleteConfirmItem({
                                type: 'application',
                                id: app.id,
                                title: app.id,
                                details: `${app.fullName} • ${app.serviceTitleHi || app.serviceCategory} • ${app.mobile}`,
                              });
                            }}
                            className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-700 rounded cursor-pointer transition-colors"
                            title={language === 'en' ? 'Delete' : 'हटाएं'}
                          >
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: STUDENTS MANAGEMENT */}
      {activeTab === 'students' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  {language === 'en' ? 'Student Registry & ID Cards' : 'विद्यार्थी सूची एवं पहचान पत्र'}
                </h2>
                {pendingStudents > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-500 text-slate-950 animate-pulse">
                    ⏳ {pendingStudents} {language === 'en' ? 'Pending' : 'लंबित'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                {language === 'en'
                  ? 'Official records of students enrolled in free education. Approval is required before printing dossiers or activating ID cards.'
                  : 'निःशुल्क शिक्षा, छात्रवृत्ति व कोचिंग अध्ययनरत विद्यार्थियों का आधिकारिक रिकॉर्ड। प्रपत्र प्रिंट एवं आईडी कार्ड के लिए प्रशासनिक स्वीकृति आवश्यक है।'}
              </p>
            </div>
            <button
              onClick={() => setShowNewStudentModal(true)}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl shadow flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.admin.addStudentBtn}</span>
            </button>
          </div>

          {/* Search & Status Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase">{language === 'en' ? 'Status:' : 'स्थिति:'}</span>
              <button
                type="button"
                onClick={() => setStudentStatusFilter('all')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  studentStatusFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {language === 'en' ? 'All' : 'सभी'} ({students.length})
              </button>
              <button
                type="button"
                onClick={() => setStudentStatusFilter('Pending')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  studentStatusFilter === 'Pending'
                    ? 'bg-amber-500 text-slate-950 font-black ring-2 ring-amber-300'
                    : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200'
                }`}
              >
                ⏳ {language === 'en' ? 'Pending' : 'प्रतीक्षारत'} ({pendingStudents})
              </button>
              <button
                type="button"
                onClick={() => setStudentStatusFilter('Approved')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  studentStatusFilter === 'Approved'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                }`}
              >
                ✓ {language === 'en' ? 'Approved' : 'स्वीकृत'} ({students.length - pendingStudents})
              </button>
            </div>

            <div className="w-full sm:w-64">
              <input
                type="text"
                value={studentSearchQuery}
                onChange={(e) => setStudentSearchQuery(e.target.value)}
                placeholder={language === 'en' ? 'Search student, roll, mobile...' : 'छात्र नाम, अनुक्रमांक या फोन...'}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-2xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold">
                <tr>
                  <th className="py-3 px-3">{language === 'en' ? 'Registration No.' : 'पंजीकरण संख्या'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Student Name' : 'छात्र का नाम'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Class' : 'कक्षा'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Parents' : 'माता / पिता'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Mobile' : 'मोबाइल'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Status' : 'स्थिति'}</th>
                  <th className="py-3 px-3 text-right">{t.admin.actionsColumn}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      {language === 'en' ? 'No students found matching your criteria.' : 'कोई छात्र रिकॉर्ड नहीं मिला।'}
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((stu, idx) => {
                    const card = idCards.find(
                      (c) => c.sourceId === stu.id || c.registrationNumber === stu.registrationNumber
                    );
                    const isApproved = stu.status === 'Approved';

                    return (
                      <tr key={`${stu.id}-${stu.registrationNumber || ''}-${idx}`} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3 font-mono font-bold text-red-700">{stu.registrationNumber}</td>
                        <td className="py-3 px-3 font-bold text-slate-900">{stu.name}</td>
                        <td className="py-3 px-3">{stu.studentClass}</td>
                        <td className="py-3 px-3 text-slate-600">{stu.fatherName}</td>
                        <td className="py-3 px-3 font-mono">{stu.mobile}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              isApproved
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-amber-100 text-amber-900 border border-amber-300'
                            }`}
                          >
                            {isApproved
                              ? (language === 'en' ? '✓ Approved' : '✓ स्वीकृत')
                              : (language === 'en' ? '⏳ Pending' : '⏳ प्रतीक्षारत')}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right space-x-1 whitespace-nowrap">
                          {/* छात्र फॉर्म एडिट */}
                          <button
                            onClick={() => handleOpenEditStudent(stu)}
                            className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded font-bold text-[11px] cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                            title={language === 'en' ? 'Edit Student Form & Aadhaar' : 'छात्र फॉर्म व आधार एडिट करें'}
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>{language === 'en' ? 'Edit Form' : 'फॉर्म एडिट'}</span>
                          </button>

                          {/* छात्र Print या PDF (केवल स्वीकृति के बाद) */}
                          {isApproved ? (
                            <button
                              onClick={() => handleOpenPrintableDossier(stu, 'student')}
                              className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-800 rounded font-bold text-[11px] cursor-pointer inline-flex items-center gap-1"
                              title={language === 'en' ? 'Print or Save PDF' : 'छात्र प्रपत्र प्रिंट या PDF'}
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>{language === 'en' ? 'Print/PDF' : 'प्रिंट/PDF'}</span>
                            </button>
                          ) : (
                            <button
                              disabled
                              className="px-2.5 py-1 bg-slate-100 text-slate-400 rounded font-bold text-[11px] cursor-not-allowed inline-flex items-center gap-1 border border-slate-200"
                              title={language === 'en' ? 'Print locked until approval' : 'अनुमोदन के बिना प्रिंट वर्जित है (पहले स्वीकृति दें)'}
                            >
                              <Printer className="w-3.5 h-3.5 opacity-40" />
                              <span>{language === 'en' ? 'Print 🔒' : 'प्रिंट 🔒'}</span>
                            </button>
                          )}

                          {/* पहचान पत्र (केवल स्वीकृति के बाद) */}
                          {isApproved ? (
                            <button
                              onClick={() => {
                                if (card) {
                                  setActiveIdCard(card);
                                } else {
                                  const newCard = generateIdCardForRecord('student', stu, 'Active');
                                  setActiveIdCard(newCard);
                                }
                              }}
                              className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-800 rounded font-bold cursor-pointer inline-flex items-center gap-1"
                              title={language === 'en' ? 'View ID Card' : 'छात्र पहचान पत्र देखें'}
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>{language === 'en' ? 'ID Card' : 'ID कार्ड'}</span>
                            </button>
                          ) : (
                            <button
                              disabled
                              className="px-2.5 py-1 bg-slate-100 text-slate-400 rounded font-bold text-[11px] cursor-not-allowed inline-flex items-center gap-1 border border-slate-200"
                              title={language === 'en' ? 'ID Card locked until approval' : 'स्वीकृति के बिना पहचान पत्र लॉक है'}
                            >
                              <CreditCard className="w-3.5 h-3.5 opacity-40" />
                              <span>{language === 'en' ? 'ID 🔒' : 'कार्ड 🔒'}</span>
                            </button>
                          )}

                          {/* Quick Approval Action */}
                          {!isApproved && (
                            <button
                              onClick={() => {
                                updateStudentStatus(
                                  stu.id,
                                  'Approved',
                                  language === 'en' ? 'Approved by admin' : 'कार्यालय द्वारा स्वीकृत'
                                );
                                setActionToast({
                                  message: language === 'en' ? 'Student approved successfully!' : 'छात्र सफलतापूर्वक स्वीकृत! प्रिंट व कार्ड अनलॉक हो गया।',
                                });
                                void triggerAdminStatusSms({
                                  mobile: stu.mobile,
                                  applicantName: stu.name,
                                  status: 'Approved',
                                  kind: 'student',
                                  referenceId: stu.registrationNumber || stu.id,
                                });
                              }}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[11px] cursor-pointer shadow-xs inline-flex items-center gap-1"
                              title={language === 'en' ? 'Approve & Unlock Print/ID' : 'स्वीकृति दें (प्रिंट व कार्ड अनलॉक करें)'}
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>{language === 'en' ? 'Approve' : 'स्वीकृति दें'}</span>
                            </button>
                          )}

                          <button
                            onClick={() => {
                              setDeleteConfirmItem({
                                type: 'student',
                                id: stu.id,
                                title: stu.registrationNumber || stu.id,
                                details: `${stu.name} (${stu.studentClass}) • ${stu.mobile}`,
                              });
                            }}
                            className="px-2 py-1 bg-red-50 text-red-700 hover:bg-red-100 rounded cursor-pointer transition-colors"
                            title={language === 'en' ? 'Delete' : 'हटाएं'}
                          >
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: VOLUNTEERS */}
      {activeTab === 'volunteers' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  {language === 'en' ? 'Volunteers Registry & ID Cards' : 'स्वयंसेवक रिकॉर्ड एवं परिचय पत्र'}
                </h2>
                {pendingVolunteers > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-500 text-slate-950 animate-pulse">
                    ⏳ {pendingVolunteers} {language === 'en' ? 'Pending' : 'लंबित'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                {language === 'en'
                  ? 'Community workers and seva trust volunteer records. Administrative approval is required to activate Sevadar ID cards.'
                  : 'ट्रस्ट के साथ जुड़े सामाजिक कार्यकर्ताओं का ब्यौरा। सेवादार पहचान पत्र सक्रिय करने हेतु प्रशासनिक स्वीकृति आवश्यक है।'}
              </p>
            </div>
          </div>

          {/* Search & Status Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase">{language === 'en' ? 'Status:' : 'स्थिति:'}</span>
              <button
                type="button"
                onClick={() => setVolunteerStatusFilter('all')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  volunteerStatusFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {language === 'en' ? 'All' : 'सभी'} ({volunteers.length})
              </button>
              <button
                type="button"
                onClick={() => setVolunteerStatusFilter('Pending')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  volunteerStatusFilter === 'Pending'
                    ? 'bg-amber-500 text-slate-950 font-black ring-2 ring-amber-300'
                    : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200'
                }`}
              >
                ⏳ {language === 'en' ? 'Pending' : 'प्रतीक्षारत'} ({pendingVolunteers})
              </button>
              <button
                type="button"
                onClick={() => setVolunteerStatusFilter('Active')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  volunteerStatusFilter === 'Active'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                }`}
              >
                ✓ {language === 'en' ? 'Active' : 'स्वीकृत'} ({volunteers.length - pendingVolunteers})
              </button>
            </div>

            <div className="w-full sm:w-64">
              <input
                type="text"
                value={volunteerSearchQuery}
                onChange={(e) => setVolunteerSearchQuery(e.target.value)}
                placeholder={language === 'en' ? 'Search volunteer name, mobile, service...' : 'स्वयंसेवक नाम, मोबाइल या सेवा...'}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-2xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold">
                <tr>
                  <th className="py-3 px-3">{language === 'en' ? 'Volunteer ID' : 'आईडी'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Volunteer' : 'स्वयंसेवक'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Preferred Service' : 'पसंदीदा सेवा'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Occupation / Skills' : 'पेशा / हुनर'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Mobile' : 'मोबाइल'}</th>
                  <th className="py-3 px-3">{language === 'en' ? 'Status' : 'स्थिति'}</th>
                  <th className="py-3 px-3 text-right">{t.admin.actionsColumn}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredVolunteers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      {language === 'en' ? 'No volunteers found matching your criteria.' : 'कोई स्वयंसेवक रिकॉर्ड नहीं मिला।'}
                    </td>
                  </tr>
                ) : (
                  filteredVolunteers.map((vol, idx) => {
                    const card = idCards.find((c) => c.sourceId === vol.id);
                    const isApproved = vol.status === 'Active' || vol.status === 'Approved';

                    return (
                      <tr key={`${vol.id}-${idx}`} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3 font-mono font-bold text-emerald-800">{vol.id}</td>
                        <td className="py-3 px-3 font-bold text-slate-900">
                          {vol.name} ({vol.age} {language === 'en' ? 'yrs' : 'वर्ष'})
                        </td>
                        <td className="py-3 px-3 text-blue-900 font-semibold">{vol.preferredService}</td>
                        <td className="py-3 px-3 text-slate-600">{vol.occupation} • {vol.skills}</td>
                        <td className="py-3 px-3 font-mono">{vol.mobile}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              isApproved
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-amber-100 text-amber-900 border border-amber-300'
                            }`}
                          >
                            {isApproved
                              ? (language === 'en' ? '✓ Active' : '✓ स्वीकृत')
                              : (language === 'en' ? '⏳ Pending' : '⏳ प्रतीक्षारत')}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right space-x-1 whitespace-nowrap">
                          {/* Edit Volunteer Button */}
                          <button
                            onClick={() => handleOpenEditVolunteer(vol)}
                            className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded font-bold text-[11px] cursor-pointer inline-flex items-center gap-1 shadow-2xs transition-colors"
                            title={language === 'en' ? 'Edit Volunteer Details' : 'स्वयंसेवक विवरण संपादित करें'}
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>{language === 'en' ? 'Edit' : 'एडिट'}</span>
                          </button>

                          {/* पहचान पत्र (केवल स्वीकृति के बाद) */}
                          {isApproved ? (
                            card ? (
                              <button
                                onClick={() => setActiveIdCard(card)}
                                className="px-2.5 py-1 bg-blue-50 text-blue-800 hover:bg-blue-100 font-bold rounded cursor-pointer inline-flex items-center gap-1"
                                title={language === 'en' ? 'View ID Card' : 'पहचान पत्र देखें'}
                              >
                                <CreditCard className="w-3.5 h-3.5" />
                                <span>{language === 'en' ? 'ID Card' : 'ID कार्ड'}</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  const created = generateIdCardForRecord('volunteer', vol, 'Active');
                                  setActiveIdCard(created);
                                }}
                                className="px-2.5 py-1 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-bold rounded cursor-pointer inline-flex items-center gap-1"
                                title={language === 'en' ? 'Issue ID Card' : 'पहचान पत्र जारी करें'}
                              >
                                <CreditCard className="w-3.5 h-3.5" />
                                <span>{language === 'en' ? '+ ID Card' : '+ ID कार्ड'}</span>
                              </button>
                            )
                          ) : (
                            <button
                              disabled
                              className="px-2.5 py-1 bg-slate-100 text-slate-400 rounded font-bold text-[11px] cursor-not-allowed inline-flex items-center gap-1 border border-slate-200"
                              title={language === 'en' ? 'ID Card locked until approval' : 'स्वीकृति के बिना पहचान पत्र लॉक है'}
                            >
                              <CreditCard className="w-3.5 h-3.5 opacity-40" />
                              <span>{language === 'en' ? 'ID 🔒' : 'कार्ड 🔒'}</span>
                            </button>
                          )}

                          {/* Quick Approval Action */}
                          {!isApproved && (
                            <button
                              onClick={() => {
                                updateVolunteerStatus(vol.id, 'Active');
                                setActionToast({
                                  message: language === 'en' ? 'Volunteer approved successfully!' : 'स्वयंसेवक सफलतापूर्वक स्वीकृत! सेवादार पहचान पत्र अनलॉक हो गया।',
                                });
                                void triggerAdminStatusSms({
                                  mobile: vol.mobile,
                                  applicantName: vol.name,
                                  status: 'Approved',
                                  kind: 'volunteer',
                                  referenceId: vol.id,
                                });
                              }}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[11px] cursor-pointer shadow-xs inline-flex items-center gap-1"
                              title={language === 'en' ? 'Approve & Unlock ID Card' : 'स्वीकृति दें (पहचान पत्र अनलॉक करें)'}
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>{language === 'en' ? 'Approve' : 'स्वीकृति दें'}</span>
                            </button>
                          )}

                          <button
                            onClick={() => {
                              setDeleteConfirmItem({
                                type: 'volunteer',
                                id: vol.id,
                                title: vol.id,
                                details: `${vol.name} • ${vol.preferredService} • ${vol.mobile}`,
                              });
                            }}
                            className="px-2 py-1 bg-red-50 text-red-700 hover:bg-red-100 rounded cursor-pointer transition-colors"
                            title={language === 'en' ? 'Delete' : 'हटाएं'}
                          >
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: DONATIONS MANAGEMENT */}
      {activeTab === 'donations' && (
        <div className="space-y-6">
          {/* Dedicated UPI ID, QR Code & Payment Settings Editor */}
          <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-amber-400/30 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-bold shrink-0 shadow-md">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 bg-amber-400/20 px-2 py-0.5 rounded-full border border-amber-400/30">
                      {language === 'en' ? 'Payment Settings' : 'दान एवं भुगतान सेटिंग्स'}
                    </span>
                    <span className="text-xs text-slate-400">
                      {language === 'en' ? 'Live on Donation Page' : 'वेबसाइट दान पृष्ठ पर सक्रिय'}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-white mt-0.5">
                    {language === 'en'
                      ? 'Trust UPI ID, QR Code & Bank Account Editor'
                      : 'ट्रस्ट UPI ID, QR कोड एवं बैंक खाता संपादन'}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage('donation')}
                  className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-amber-300" />
                  <span>{language === 'en' ? 'View Donation Page' : 'दान पेज देखें'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">
              {/* UPI ID Field & Save */}
              <div className="lg:col-span-6 bg-slate-900/90 rounded-2xl p-4 border border-slate-800 space-y-3">
                <label className="block text-xs font-bold text-amber-300">
                  {language === 'en' ? 'Trust UPI ID (VPA)' : 'ट्रस्ट UPI ID'} *
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={tempSettings.upiId}
                    onChange={(e) => setTempSettings({ ...tempSettings, upiId: e.target.value })}
                    className="flex-1 px-3.5 py-2 bg-slate-950 border border-slate-700 text-white rounded-xl text-xs font-mono font-bold focus:border-amber-400 focus:outline-hidden"
                    placeholder="luvkushsevatrust@sbi"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = tempSettings.upiId.trim();
                      if (!trimmed) return;
                      updateSettings({ upiId: trimmed });
                      setActionToast({
                        message: language === 'en' ? 'UPI ID updated successfully!' : 'UPI ID सफलतापूर्वक अपडेट हो गया!',
                        type: 'success',
                      });
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Save className="w-3.5 h-3.5 text-amber-300" />
                    <span>{language === 'en' ? 'Save UPI' : 'UPI सुरक्षित करें'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">
                  {language === 'en'
                    ? 'All donation buttons and QR intents use this UPI ID.'
                    : 'सभी दान बटन और क्यूआर कोड इसी UPI ID से जुड़े हैं।'}
                </p>
              </div>

              {/* QR Code Upload & Preview */}
              <div className="lg:col-span-6 bg-slate-900/90 rounded-2xl p-4 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-amber-300">
                    {language === 'en' ? 'Official UPI QR Code' : 'वास्तविक दान QR कोड'}
                  </label>
                  {tempSettings.donationQrUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setTempSettings((prev) => ({ ...prev, donationQrUrl: '' }));
                        updateSettings({ donationQrUrl: '' });
                        setActionToast({
                          message: language === 'en' ? 'Reset to default QR!' : 'डिफ़ॉल्ट QR कोड रीसेट कर दिया गया!',
                          type: 'info',
                        });
                      }}
                      className="text-[10px] text-red-400 hover:text-red-300 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>{language === 'en' ? 'Reset QR' : 'हटाएं (डिफ़ॉल्ट)'}</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl border-2 border-amber-400 bg-white p-1 shrink-0 overflow-hidden flex items-center justify-center shadow-xs">
                    {tempSettings.donationQrUrl ? (
                      <img
                        src={tempSettings.donationQrUrl}
                        alt="QR Preview"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <QrCode className="w-8 h-8 text-slate-800" />
                    )}
                  </div>

                  <div className="flex-1 space-y-1.5">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold rounded-xl text-xs shadow transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{language === 'en' ? 'Upload QR Photo' : 'नया QR फोटो लगाएं'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            try {
                              const compressed = await compressImageFile(file, 800, 800, 0.85);
                              setTempSettings((prev) => ({ ...prev, donationQrUrl: compressed }));
                              updateSettings({ donationQrUrl: compressed });
                              setActionToast({
                                message: language === 'en' ? 'QR Code updated & saved!' : 'QR कोड सफलतापूर्वक अपडेट हो गया!',
                                type: 'success',
                              });
                            } catch {
                              const r = new FileReader();
                              r.onloadend = () => {
                                const res = r.result as string;
                                setTempSettings((prev) => ({ ...prev, donationQrUrl: res }));
                                updateSettings({ donationQrUrl: res });
                                setActionToast({
                                  message: language === 'en' ? 'QR Code updated & saved!' : 'QR कोड सफलतापूर्वक अपडेट हो गया!',
                                  type: 'success',
                                });
                              };
                              r.readAsDataURL(file);
                            }
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                    <p className="text-[10.5px] text-slate-400">
                      {language === 'en' ? 'PhonePe / GPay / Bank QR screenshot.' : 'बैंक या UPI ऐप का वास्तविक QR स्क्रीनशॉट।'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Bank Details Row */}
            <div className="bg-slate-900/90 rounded-2xl p-4 border border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Building className="w-4 h-4 text-blue-400" />
                  <span>{language === 'en' ? 'Bank Account Details for Direct Transfer' : 'बैंक खाता विवरण (सीधा बैंक ट्रांसफर)'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    updateSettings({
                      bankDetails: {
                        ...(tempSettings?.bankDetails || {}),
                      },
                    });
                    setActionToast({
                      message: language === 'en' ? 'Bank account details saved!' : 'बैंक खाता विवरण सुरक्षित कर दिया गया!',
                      type: 'success',
                    });
                  }}
                  className="px-4 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-lg shadow transition-colors flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                >
                  <Save className="w-3.5 h-3.5 text-amber-300" />
                  <span>{language === 'en' ? 'Save Bank Details' : 'बैंक विवरण सुरक्षित करें'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block mb-1">{language === 'en' ? 'Bank Name' : 'बैंक का नाम'}</span>
                  <input
                    type="text"
                    value={tempSettings?.bankDetails?.bankName || ''}
                    onChange={(e) =>
                      setTempSettings({
                        ...tempSettings,
                        bankDetails: { ...(tempSettings?.bankDetails || {}), bankName: e.target.value },
                      })
                    }
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 text-white rounded-lg text-xs"
                    placeholder="State Bank of India"
                  />
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block mb-1">{language === 'en' ? 'Account Holder' : 'खाताधारक का नाम'}</span>
                  <input
                    type="text"
                    value={tempSettings?.bankDetails?.accountHolderName || ''}
                    onChange={(e) =>
                      setTempSettings({
                        ...tempSettings,
                        bankDetails: { ...(tempSettings?.bankDetails || {}), accountHolderName: e.target.value },
                      })
                    }
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 text-white rounded-lg text-xs font-bold"
                    placeholder="LUV KUSH SEVA TRUST"
                  />
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block mb-1">{language === 'en' ? 'Account Number' : 'खाता संख्या'}</span>
                  <input
                    type="text"
                    value={tempSettings?.bankDetails?.accountNumber || ''}
                    onChange={(e) =>
                      setTempSettings({
                        ...tempSettings,
                        bankDetails: { ...(tempSettings?.bankDetails || {}), accountNumber: e.target.value },
                      })
                    }
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 text-white rounded-lg text-xs font-mono font-bold"
                    placeholder="42891029384"
                  />
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block mb-1">{language === 'en' ? 'IFSC Code' : 'IFSC कोड'}</span>
                  <input
                    type="text"
                    value={tempSettings?.bankDetails?.ifscCode || ''}
                    onChange={(e) =>
                      setTempSettings({
                        ...tempSettings,
                        bankDetails: { ...(tempSettings?.bankDetails || {}), ifscCode: e.target.value.toUpperCase() },
                      })
                    }
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 text-white rounded-lg text-xs font-mono uppercase"
                    placeholder="SBIN0003598"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <span>{language === 'en' ? 'Donations Management & Approval' : 'सहयोग राशि एवं दान सत्यापन प्रबंधन'}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {language === 'en'
                    ? 'Only officially approved donations are counted in trust total and eligible for verified receipts.'
                    : 'केवल स्वीकृत (Approved) दान राशि ही कुल योग में गिनी जाती है और प्रमाणित रसीद हेतु मान्य है।'}
                </p>
              </div>

              {/* Statistics & Quick Actions (Phase 8 Requirements) */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="text-xs font-bold bg-emerald-50 text-emerald-900 px-3.5 py-1.5 rounded-2xl border border-emerald-200 shadow-2xs">
                  <span className="block text-[9px] text-emerald-700 uppercase font-extrabold tracking-wider">
                    {language === 'en' ? 'Verified Total Amount' : 'कुल स्वीकृत दान राशि'}
                  </span>
                  <strong className="text-emerald-700 text-base font-black font-mono">
                    ₹{totalDonationsAmount.toLocaleString('en-IN')}
                  </strong>
                  <span className="text-[10px] text-emerald-600 font-medium ml-1">
                    ({approvedDonationsList.length} {language === 'en' ? 'approved' : 'स्वीकृत'})
                  </span>
                </div>

                <div className="text-xs font-bold bg-amber-50 text-amber-900 px-3 py-1.5 rounded-2xl border border-amber-200 shadow-2xs">
                  <span className="block text-[9px] text-amber-700 uppercase font-extrabold tracking-wider">
                    {language === 'en' ? 'Pending Payments' : 'लंबित भुगतान'}
                  </span>
                  <strong className="text-amber-800 text-sm font-black font-mono">
                    {pendingDonationsList.length}
                  </strong>
                </div>

                <div className="text-xs font-bold bg-red-50 text-red-900 px-3 py-1.5 rounded-2xl border border-red-200 shadow-2xs">
                  <span className="block text-[9px] text-red-700 uppercase font-extrabold tracking-wider">
                    {language === 'en' ? 'Failed / Rejected' : 'अस्वीकृत / विफल'}
                  </span>
                  <strong className="text-red-800 text-sm font-black font-mono">
                    {rejectedDonationsList.length}
                  </strong>
                </div>

                {/* Export to CSV Button */}
                <button
                  type="button"
                  onClick={exportDonationsToCsv}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                  title={language === 'en' ? 'Export filtered records to CSV' : 'दान रिकॉर्ड CSV में डाउनलोड करें'}
                >
                  <Download className="w-3.5 h-3.5 text-amber-300" />
                  <span>{language === 'en' ? 'Export CSV' : 'CSV निर्यात'}</span>
                </button>

                {/* Reconcile with Razorpay Button */}
                <button
                  type="button"
                  onClick={handleReconcileRazorpay}
                  disabled={isReconciling}
                  className="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 disabled:bg-blue-900 text-white text-xs font-bold rounded-xl shadow transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                  title={language === 'en' ? 'Reconcile payment statuses with Razorpay' : 'रेजरपे भुगतान स्थिति रीकॉन्साइल करें'}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isReconciling ? 'animate-spin' : ''}`} />
                  <span>{isReconciling ? (language === 'en' ? 'Checking...' : 'जाँच जारी...') : (language === 'en' ? 'Reconcile' : 'रीकॉन्साइल')}</span>
                </button>

                {/* Record New Manual Donation */}
                <button
                  type="button"
                  onClick={() => setShowAddDonationModal(true)}
                  className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{language === 'en' ? 'Record Donation' : 'नया दान दर्ज'}</span>
                </button>
              </div>
            </div>

            {/* Filter Tabs & Search Bar (Phase 8 Multi-Filters) */}
            <div className="space-y-3 pt-1 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Status Tabs */}
                <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setDonationFilter('all')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer shrink-0 ${
                      donationFilter === 'all'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {language === 'en' ? 'All' : 'सभी'} ({donations.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setDonationFilter('Approved')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer shrink-0 ${
                      donationFilter === 'Approved'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-emerald-700 hover:bg-emerald-50'
                    }`}
                  >
                    {language === 'en' ? 'Approved' : 'स्वीकृत'} ({approvedDonationsList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setDonationFilter('Pending')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer shrink-0 ${
                      donationFilter === 'Pending'
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'text-amber-700 hover:bg-amber-50'
                    }`}
                  >
                    {language === 'en' ? 'Pending' : 'लंबित'} ({pendingDonationsList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setDonationFilter('Rejected')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer shrink-0 ${
                      donationFilter === 'Rejected'
                        ? 'bg-red-600 text-white shadow-xs'
                        : 'text-red-700 hover:bg-red-50'
                    }`}
                  >
                    {language === 'en' ? 'Rejected' : 'अस्वीकृत'} ({rejectedDonationsList.length})
                  </button>
                </div>

                {/* Gateway Filter Toggle */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto text-[11px]">
                  <button
                    type="button"
                    onClick={() => setGatewayFilter('all')}
                    className={`px-2.5 py-1 font-bold rounded-lg transition-colors cursor-pointer shrink-0 ${
                      gatewayFilter === 'all'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {language === 'en' ? 'All Gateways' : 'सभी गेटवे'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setGatewayFilter('razorpay')}
                    className={`px-2.5 py-1 font-bold rounded-lg transition-colors cursor-pointer shrink-0 flex items-center gap-1 ${
                      gatewayFilter === 'razorpay'
                        ? 'bg-blue-900 text-white shadow-xs'
                        : 'text-blue-800 hover:bg-blue-50'
                    }`}
                  >
                    <ShieldCheck className="w-3 h-3 text-blue-300" />
                    <span>Razorpay ({donations.filter((d) => d.paymentGateway === 'razorpay' || d.razorpayPaymentId).length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGatewayFilter('manual')}
                    className={`px-2.5 py-1 font-bold rounded-lg transition-colors cursor-pointer shrink-0 ${
                      gatewayFilter === 'manual'
                        ? 'bg-slate-700 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>Manual UTR ({donations.filter((d) => d.paymentGateway !== 'razorpay' && !d.razorpayPaymentId).length})</span>
                  </button>
                </div>
              </div>

              {/* Purpose Filter & Date Range Filter & Search Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-1 text-xs">
                {/* Purpose Filter Dropdown */}
                <div className="sm:col-span-4">
                  <select
                    value={donationPurposeFilter}
                    onChange={(e) => setDonationPurposeFilter(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="all">{language === 'en' ? 'All Purposes (सभी उद्देश्य)' : 'सभी उद्देश्य (All Purposes)'}</option>
                    <option value="Food Distribution">1. Food Distribution (अन्नदान)</option>
                    <option value="Medical Camps">2. Medical Camps (चिकित्सा शिविर)</option>
                    <option value="Education Support">3. Education Support (शिक्षा सहयोग)</option>
                    <option value="वृद्धाश्रम">4. वृद्धाश्रम सहायता (Old Age Care)</option>
                    <option value="General Donation">5. General Donation (सामान्य दान)</option>
                  </select>
                </div>

                {/* Date Range: Start Date & End Date */}
                <div className="sm:col-span-4 flex items-center gap-1.5">
                  <input
                    type="date"
                    value={donationStartDate}
                    onChange={(e) => setDonationStartDate(e.target.value)}
                    className="w-1/2 px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-700 focus:outline-none text-[11px]"
                    title={language === 'en' ? 'Start Date' : 'प्रारंभ तिथि'}
                  />
                  <span className="text-slate-400 font-bold">-</span>
                  <input
                    type="date"
                    value={donationEndDate}
                    onChange={(e) => setDonationEndDate(e.target.value)}
                    className="w-1/2 px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-700 focus:outline-none text-[11px]"
                    title={language === 'en' ? 'End Date' : 'अंतिम तिथि'}
                  />
                  {(donationStartDate || donationEndDate) && (
                    <button
                      type="button"
                      onClick={() => {
                        setDonationStartDate('');
                        setDonationEndDate('');
                      }}
                      className="p-1 text-red-500 hover:text-red-700 text-xs font-bold"
                      title="Clear Dates"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Search Bar */}
                <div className="sm:col-span-4 relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={donationSearchQuery}
                    onChange={(e) => setDonationSearchQuery(e.target.value)}
                    placeholder={
                      language === 'en'
                        ? 'Search donor, mobile, PID, receipt...'
                        : 'दानदाता, मोबाइल, PID, रसीद से खोजें...'
                    }
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold">
                  <tr>
                    <th className="py-3 px-3">{language === 'en' ? 'Receipt No.' : 'रसीद संख्या'}</th>
                    <th className="py-3 px-3">{language === 'en' ? 'Donor / Contact' : 'दानदाता / संपर्क'}</th>
                    <th className="py-3 px-3">{language === 'en' ? 'Amount (₹)' : 'राशि (₹)'}</th>
                    <th className="py-3 px-3">{language === 'en' ? 'Gateway / Ref ID' : 'गेटवे / आईडी'}</th>
                    <th className="py-3 px-3">{language === 'en' ? 'Approval Status' : 'स्वीकृति स्थिति'}</th>
                    <th className="py-3 px-3 text-right">{language === 'en' ? 'Actions' : 'कार्य'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDonations.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                        {language === 'en' ? 'No donations match this filter.' : 'कोई दान रिकॉर्ड उपलब्ध नहीं है।'}
                      </td>
                    </tr>
                  ) : (
                    filteredDonations.map((don, idx) => {
                      const isApproved = don.status === 'Approved';
                      const isRejected = don.status === 'Rejected';
                      const isRazorpay = don.paymentGateway === 'razorpay' || Boolean(don.razorpayPaymentId);

                      return (
                        <tr
                          key={`${don.id}-${don.receiptNumber || ''}-${idx}`}
                          className={`hover:bg-slate-50/80 transition-colors ${
                            !isApproved && !isRejected ? 'bg-amber-50/20' : ''
                          }`}
                        >
                          <td className="py-3 px-3 font-mono font-bold text-blue-900">
                            <div>{don.receiptNumber}</div>
                            <span className="text-[10px] text-slate-400 font-normal">
                              {new Date(don.donatedAt || Date.now()).toLocaleDateString()}
                            </span>
                          </td>

                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-900">{don.donorName}</div>
                            <div className="font-mono text-[11px] text-slate-500">{don.mobile}</div>
                            {don.panCard && (
                              <div className="text-[10px] font-mono font-bold text-emerald-800 bg-emerald-50 px-1 py-0.2 rounded w-fit mt-0.5">
                                PAN: {don.panCard}
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-3">
                            <div className="font-black text-sm text-red-700 font-mono">
                              ₹{Number(don.amount || 0).toLocaleString('en-IN')}
                            </div>
                            {isApproved ? (
                              <span className="text-[9.5px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                                {language === 'en' ? 'Counted in Total' : 'योग में शामिल'}
                              </span>
                            ) : (
                              <span className="text-[9.5px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                                {language === 'en' ? 'Not Counted' : 'योग से बाहर'}
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-3">
                            {isRazorpay ? (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-900 border border-blue-300">
                                  <ShieldCheck className="w-3 h-3 text-blue-700" />
                                  <span>Razorpay Online</span>
                                </span>
                                {don.razorpayPaymentId && (
                                  <div className="font-mono text-[10px] text-slate-800 font-bold bg-slate-100 px-1.5 py-0.5 rounded select-all">
                                    PID: {don.razorpayPaymentId}
                                  </div>
                                )}
                                {don.razorpayOrderId && (
                                  <div className="font-mono text-[9px] text-slate-500 truncate max-w-[140px]" title={don.razorpayOrderId}>
                                    OID: {don.razorpayOrderId}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
                                  <span>Manual UTR (Historical)</span>
                                </span>
                                {don.transactionId ? (
                                  <div className="font-mono text-[10.5px] text-blue-900 font-bold select-all">
                                    {don.transactionId}
                                  </div>
                                ) : (
                                  <div className="text-[10px] text-slate-400 italic">
                                    {language === 'en' ? 'No UTR' : 'UTR नहीं'}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-3">
                            <div className="flex flex-col gap-1.5">
                              {isApproved ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 w-fit">
                                  <CheckCircle className="w-3 h-3 text-emerald-600" />
                                  <span>{language === 'en' ? 'Approved' : 'स्वीकृत'}</span>
                                </span>
                              ) : isRejected ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-red-100 text-red-800 border border-red-300 w-fit">
                                  <X className="w-3 h-3 text-red-600" />
                                  <span>{language === 'en' ? 'Rejected' : 'अस्वीकृत'}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-100 text-amber-800 border border-amber-300 w-fit">
                                  <AlertCircle className="w-3 h-3 text-amber-600" />
                                  <span>{language === 'en' ? 'Pending' : 'लंबित'}</span>
                                </span>
                              )}

                            </div>
                          </td>

                          <td className="py-3 px-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* View Full Details Modal Button (Phase 8 Requirement) */}
                              <button
                                type="button"
                                onClick={() => setViewingDonationDetail(don)}
                                className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                title={language === 'en' ? 'View Complete Details' : 'पूरा विवरण देखें'}
                              >
                                <Eye className="w-3.5 h-3.5 text-blue-700" />
                                <span className="hidden sm:inline">{language === 'en' ? 'Details' : 'विवरण'}</span>
                              </button>

                              {/* Edit Option (Selector 1 requirement) */}
                              <button
                                type="button"
                                onClick={() => openEditDonation(don)}
                                className="p-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                title={language === 'en' ? 'Edit Donation Record' : 'दान रिकॉर्ड संशोधित करें'}
                              >
                                <Edit3 className="w-3.5 h-3.5 text-amber-700" />
                                <span className="hidden sm:inline">{language === 'en' ? 'Edit' : 'एडिट'}</span>
                              </button>

                              {/* Print Button: Only enabled for Approved Donations */}
                              {isApproved ? (
                                <button
                                  type="button"
                                  onClick={() => handleApproveAndPrint(don)}
                                  className="px-2.5 py-1.5 bg-blue-900 hover:bg-blue-950 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-xs cursor-pointer transition-colors"
                                  title={language === 'en' ? 'Print Approved Receipt' : 'स्वीकृत रसीद प्रिंट निकालें'}
                                >
                                  <Printer className="w-3.5 h-3.5 text-amber-300" />
                                  <span>{language === 'en' ? 'Print' : 'प्रिंट'}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActionToast({
                                      message:
                                        language === 'en'
                                          ? `Cannot print pending donation (${don.receiptNumber}). Please click 'Edit' to approve first.`
                                          : `लंबित दान (${don.receiptNumber}) प्रिंट नहीं हो सकता! कृपया पहले 'एडिट' में जाकर इसे स्वीकृत (Approve) करें।`,
                                      type: 'info',
                                    });
                                  }}
                                  className="px-2.5 py-1.5 bg-slate-100 text-slate-400 border border-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-not-allowed opacity-60"
                                  title={
                                    language === 'en'
                                      ? 'Pending: Cannot print until approved via Edit'
                                      : 'लंबित: प्रिंट करने से पहले एडिट में जाकर स्वीकृत करना आवश्यक है'
                                  }
                                >
                                  <Printer className="w-3.5 h-3.5 text-slate-400" />
                                  <span>{language === 'en' ? 'Print' : 'प्रिंट'}</span>
                                </button>
                              )}

                              {/* Delete */}
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteConfirmItem({
                                    type: 'donation',
                                    id: don.id,
                                    title: don.receiptNumber,
                                    details: `${don.donorName} • ₹${Number(don.amount || 0).toLocaleString('en-IN')} • ${don.mobile}`,
                                  });
                                }}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                title={language === 'en' ? 'Delete Donation' : 'दान रिकॉर्ड हटाएं'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: ANNOUNCEMENTS */}
      {activeTab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              {language === 'en' ? 'Post New Announcement' : 'नई सूचना जोड़ें'}
            </h3>
            <form onSubmit={handleAddAnnouncement} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'en' ? 'Announcement Title *' : 'सूचना का शीर्षक *'}
                </label>
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder={
                    language === 'en' ? 'e.g. Free Eye Checkup Camp Notice' : 'उदा. आगामी रक्तदान शिविर सूचना'
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'en' ? 'Detailed Content *' : 'विस्तृत विवरण *'}
                </label>
                <textarea
                  required
                  rows={4}
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                  placeholder={
                    language === 'en' ? 'Write the complete announcement content...' : 'सूचना का पूरा विवरण लिखें...'
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              {/* Announcement Photo / Poster Upload */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'en' ? 'Announcement Image / Poster (Photo Upload)' : 'सूचना की फोटो / पोस्टर अपलोड (वैकल्पिक)'}
                </label>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 border-2 border-dashed border-blue-400 hover:border-blue-600 rounded-xl bg-white text-blue-900 font-bold text-xs shadow-xs hover:bg-blue-50 transition-colors">
                      <Upload className="w-4 h-4 text-blue-600" />
                      <span>{language === 'en' ? 'Upload Image / Photo' : 'फोटो / पोस्टर चुनें'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            try {
                              const compressed = await compressImageFile(file, 800, 800, 0.75);
                              setAnnImagePreview(compressed);
                            } catch {
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                setAnnImagePreview(reader.result as string);
                              };
                              reader.readAsDataURL(file);
                            }
                          }
                        }}
                      />
                    </label>
                    <span className="text-[11px] text-slate-500">
                      {language === 'en' ? 'JPG, PNG, WebP (Camp photo, notice banner, etc.)' : 'JPG, PNG, WebP (शिविर, पोस्टर या कार्यक्रम की फोटो)'}
                    </span>
                  </div>

                  {annImagePreview && (
                    <div className="relative rounded-xl border border-slate-300 overflow-hidden bg-white max-w-sm shadow-sm group">
                      <img
                        src={annImagePreview}
                        alt="Announcement Preview"
                        className="w-full h-40 object-cover"
                      />
                      <div className="p-2 bg-slate-900/90 text-white text-[11px] flex items-center justify-between">
                        <span className="flex items-center gap-1.5 font-semibold text-emerald-300">
                          <CheckCircle className="w-3.5 h-3.5" />
                          {language === 'en' ? 'Photo Attached' : 'फोटो संलग्न की गई'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setAnnImagePreview('')}
                          className="text-red-300 hover:text-red-100 flex items-center gap-1 font-bold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{language === 'en' ? 'Remove' : 'हटाएं'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={annImportant}
                  onChange={(e) => setAnnImportant(e.target.checked)}
                  className="w-4 h-4 text-red-600 rounded"
                />
                <span className="font-bold text-slate-700">
                  {language === 'en' ? 'Mark as Important Notice' : 'इसे महत्वपूर्ण चिह्नित करें'}
                </span>
              </label>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-900 text-white font-bold rounded-xl shadow cursor-pointer flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>{language === 'en' ? 'Publish Announcement' : 'सूचना प्रकाशित करें'}</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              {language === 'en' ? 'Published Announcements' : 'प्रकाशित सूचनाएं'}
            </h3>
            <div className="space-y-4">
              {announcements.map((ann, idx) => (
                <div key={`${ann.id}-${idx}`} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-start justify-between gap-4 text-xs">
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] text-slate-500 font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200">{ann.date}</span>
                      {ann.isImportant && (
                        <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-bold text-[9px]">
                          {language === 'en' ? 'Important' : 'महत्वपूर्ण'}
                        </span>
                      )}
                      {ann.imageUrl && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 font-bold text-[9px] flex items-center gap-1">
                          <ImageIcon className="w-3 h-3" />
                          {language === 'en' ? 'Photo Attached' : 'फोटो संलग्न'}
                        </span>
                      )}
                    </div>
                    <strong className="block text-slate-900 text-sm leading-snug">{ann.title}</strong>
                    <p className="text-slate-600 leading-relaxed">{ann.content}</p>

                    {ann.imageUrl && (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => setPreviewingImageModal(ann.imageUrl || null)}
                          className="group relative inline-block rounded-xl overflow-hidden border border-slate-300 shadow-xs cursor-pointer hover:border-blue-500 transition-colors"
                        >
                          <img
                            src={resolveAssetUrl(ann.imageUrl)}
                            alt={ann.title}
                            className="w-48 h-28 object-cover group-hover:scale-105 transition-transform"
                          />
                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[11px] font-bold gap-1">
                            <Eye className="w-3.5 h-3.5" />
                            <span>{language === 'en' ? 'View Photo' : 'फोटो देखें'}</span>
                          </div>
                        </button>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteConfirmItem({
                        type: 'announcement',
                        id: ann.id,
                        title: ann.title,
                        details: ann.content,
                      });
                    }}
                    className="p-2 bg-red-50 text-red-700 hover:bg-red-100 rounded-xl cursor-pointer self-start shrink-0 transition-colors"
                    title={language === 'en' ? 'Delete Announcement' : 'सूचना हटाएं'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Announcement Image Preview Modal */}
      {previewingImageModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative max-w-3xl w-full bg-slate-900 rounded-2xl overflow-hidden border border-slate-700 shadow-2xl">
            <div className="p-3 bg-slate-950 flex items-center justify-between text-white border-b border-slate-800">
              <span className="text-xs font-bold flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-amber-400" />
                {language === 'en' ? 'Announcement Photo Preview' : 'सूचना फोटो पूर्वावलोकन'}
              </span>
              <button
                type="button"
                onClick={() => setPreviewingImageModal(null)}
                className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                ✕ {language === 'en' ? 'Close' : 'बंद करें'}
              </button>
            </div>
            <div className="p-4 flex items-center justify-center bg-black/50 max-h-[75vh] overflow-auto">
              <img
                src={resolveAssetUrl(previewingImageModal)}
                alt="Announcement Full Preview"
                className="max-h-[70vh] w-auto max-w-full rounded-lg object-contain shadow-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 8: TRUST SETTINGS & ID CARD CONFIG */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="border-b pb-4">
            <h2 className="text-lg font-bold text-slate-900">
              {language === 'en'
                ? 'Trust Settings & ID Card Configuration'
                : 'ट्रस्ट सेटिंग्स एवं पहचान पत्र प्रारूप नियंत्रण'}
            </h2>
            <p className="text-xs text-slate-500">
              {language === 'en'
                ? 'Manage ID card numbering format, validity duration, official bank details, UPI ID, and QR code upload.'
                : 'ID Card नंबरिंग फॉर्मेट, वैधता अवधि, बैंक विवरण, यूपीआई आईडी तथा वास्तविक क्यूआर कोड अपलोड करें।'}
            </p>
          </div>

          {settingsSaved && (
            <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-3 rounded-xl text-xs font-bold flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              <span>
                {language === 'en' ? 'Settings saved successfully!' : 'सेटिंग्स सफलतापूर्वक सहेज ली गई हैं!'}
              </span>
            </div>
          )}

          <form onSubmit={handleSaveSettings} className="space-y-6 text-xs">
            
            {/* ID CARD SYSTEM CONFIGURATION BOX */}
            <div className="bg-blue-50/70 p-5 rounded-2xl border border-blue-200 space-y-4">
              <h3 className="font-bold text-sm text-blue-950 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-blue-700" />
                <span>
                  {language === 'en'
                    ? 'ID Card Numbering & Format Settings'
                    : 'पहचान पत्र नंबरिंग एवं प्रारूप सेटिंग्स'}
                </span>
              </h3>
              <p className="text-slate-600 leading-relaxed text-[11px]">
                {language === 'en'
                  ? 'Set the ID card prefix, next sequential number, and card validity period in years.'
                  : 'यहाँ से ID Card का उपसर्ग (Prefix), अगला जारी होने वाला अनुक्रम, एवं कार्ड वैधता अवधि निर्धारित करें।'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'ID Card Prefix (e.g. LKST-2026-)' : 'ID Card Prefix (उदा. LKST-2026-)'}
                  </label>
                  <input
                    type="text"
                    value={tempSettings.idCardConfig?.prefix || 'LKST-2026-'}
                    onChange={(e) =>
                      setTempSettings({
                        ...tempSettings,
                        idCardConfig: {
                          ...tempSettings.idCardConfig,
                          prefix: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-xl font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Next Sequence Number' : 'अगला नंबर'}
                  </label>
                  <input
                    type="number"
                    value={tempSettings.idCardConfig?.nextNumber || 1}
                    onChange={(e) =>
                      setTempSettings({
                        ...tempSettings,
                        idCardConfig: {
                          ...tempSettings.idCardConfig,
                          nextNumber: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-xl font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Validity Period (Years)' : 'वैधता अवधि (वर्षों में)'}
                  </label>
                  <input
                    type="number"
                    value={tempSettings.idCardConfig?.validityYears || 3}
                    onChange={(e) =>
                      setTempSettings({
                        ...tempSettings,
                        idCardConfig: {
                          ...tempSettings.idCardConfig,
                          validityYears: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-xl font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Card Helpline Number' : 'कार्ड हेल्पलाइन नंबर'}
                  </label>
                  <input
                    type="text"
                    value={tempSettings.idCardConfig?.emergencyHelpline || '9470635412'}
                    onChange={(e) =>
                      setTempSettings({
                        ...tempSettings,
                        idCardConfig: {
                          ...tempSettings.idCardConfig,
                          emergencyHelpline: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-xl font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Real Donation QR Code Upload */}
            <div className="bg-amber-50/70 p-5 rounded-2xl border border-amber-200 space-y-3">
              <h3 className="font-bold text-sm text-amber-900 flex items-center gap-2">
                <QrCode className="w-5 h-5 text-amber-700" />
                <span>
                  {language === 'en'
                    ? 'Upload Official Donation QR Code'
                    : 'वास्तविक दान QR कोड अपलोड करें'}
                </span>
              </h3>
              <p className="text-slate-600 leading-relaxed text-[11px]">
                {language === 'en'
                  ? 'Upload the official UPI QR code image of the Trust bank account.'
                  : 'यहाँ ट्रस्ट के बैंक खाते का वास्तविक UPI QR कोड चित्र अपलोड करें।'}
              </p>

              <div className="flex items-center gap-6">
                <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 bg-blue-900 hover:bg-blue-950 text-white font-bold rounded-xl shadow transition-colors">
                  <Upload className="w-4 h-4" />
                  <span>{language === 'en' ? 'Select New QR Code Image' : 'नया QR कोड चित्र चुनें'}</span>
                  <input type="file" accept="image/*" onChange={handleQrUpload} className="hidden" />
                </label>

                {tempSettings.donationQrUrl && (
                  <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-amber-400 bg-white p-1">
                    <img src={tempSettings.donationQrUrl} alt="Real QR Preview" className="w-full h-full object-contain" />
                  </div>
                )}
              </div>
            </div>

            {/* Basic Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'en' ? 'Trust Name (English)' : 'ट्रस्ट का नाम (English)'}
                </label>
                <input
                  type="text"
                  value={tempSettings.name}
                  onChange={(e) => setTempSettings({ ...tempSettings, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'en' ? 'Trust Name (Hindi)' : 'न्यास नाम (हिन्दी)'}
                </label>
                <input
                  type="text"
                  value={tempSettings.nameHi}
                  onChange={(e) => setTempSettings({ ...tempSettings, nameHi: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'en' ? 'Government Reg Number' : 'सरकारी पंजीकरण संख्या'}
                </label>
                <input
                  type="text"
                  value={tempSettings.registrationNumber}
                  onChange={(e) => setTempSettings({ ...tempSettings, registrationNumber: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'en' ? 'Chairperson Name' : 'कार्यालय अध्यक्ष का नाम'}
                </label>
                <input
                  type="text"
                  value={tempSettings.chairpersonName}
                  onChange={(e) => setTempSettings({ ...tempSettings, chairpersonName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl font-bold"
                />
              </div>

              {/* Official Trust Website Logo & Icon Upload */}
              <div className="sm:col-span-2 p-5 bg-sky-50/90 rounded-2xl border-2 border-sky-300 space-y-4 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="block font-black text-slate-900 text-sm sm:text-base">
                      {language === 'en' ? 'Official Trust Website Logo & Browser Icon' : 'ट्रस्ट आधिकारिक वेबसाइट लोगो एवं ब्राउज़र आइकन (Official Logo & Icon)'}
                    </label>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {language === 'en'
                        ? 'Displays identically and clearly across the header banner, sticky navbar, footer, ID cards, and browser tab favicon'
                        : 'वेबसाइट के मुख्य हेडर बैनर, नेवबार, फुटर, आईडी कार्ड तथा ब्राउज़र टैब आइकन (Favicon) में 100% स्पष्ट व सेम-टू-सेम दिखेगा'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTempSettings({ ...tempSettings, logoUrl: '/trust_logo_clear.png' })}
                      className="px-2.5 py-1 text-xs text-blue-700 bg-blue-100 hover:bg-blue-200 rounded-lg border border-blue-300 font-bold cursor-pointer transition-colors"
                    >
                      {language === 'en' ? 'Set High-Clarity Logo' : 'स्पष्ट HD लोगो सेट करें'}
                    </button>
                    {tempSettings.logoUrl && (
                      <button
                        type="button"
                        onClick={() => setTempSettings({ ...tempSettings, logoUrl: '' })}
                        className="px-2.5 py-1 text-xs text-red-600 bg-red-50 hover:bg-red-100 rounded-lg border border-red-200 font-semibold cursor-pointer transition-colors"
                      >
                        {language === 'en' ? 'Reset' : 'रीसेट'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  {/* Round Badge Preview Only */}
                  <div className="text-center shrink-0">
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-amber-400 bg-white shadow-md p-1.5 flex items-center justify-center overflow-hidden ring-4 ring-blue-900/10 mx-auto">
                      <img
                        src={tempSettings.logoUrl || TRUST_EMBLEM_LOGO}
                        alt="Trust Round Logo"
                        className="w-full h-full object-contain rounded-full"
                      />
                    </div>
                    <span className="block text-[10px] font-bold text-slate-600 mt-1.5">
                      {language === 'en' ? 'Official Round Logo' : 'आधिकारिक राउंड लोगो (Round Logo)'}
                    </span>
                  </div>

                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition-colors">
                        <Upload className="w-4 h-4 text-amber-300" />
                        <span>{language === 'en' ? 'Upload Official Logo' : 'वेबसाइट लोगो अपलोड करें (Upload Logo)'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImageFile(file, 600, 600, 0.8);
                                setTempSettings({ ...tempSettings, logoUrl: compressed });
                              } catch {
                                const r = new FileReader();
                                r.onloadend = () => {
                                  setTempSettings({ ...tempSettings, logoUrl: r.result as string });
                                };
                                r.readAsDataURL(file);
                              }
                            }
                          }}
                        />
                      </label>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {language === 'en'
                        ? 'Supported: High-resolution PNG, JPG, WEBP, SVG (Automatically synced in header, footer, id cards, and tab icon)'
                        : 'समर्थित प्रारूप: PNG, JPG, WEBP, SVG (अपलोड करते ही हेडर, फुटर, आईडी कार्ड तथा ब्राउज़र टैब आइकन में स्वतः क्लियर सेट होगा)'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Chairperson Official Photo Upload */}
              <div className="sm:col-span-2 p-4 bg-amber-50/70 rounded-2xl border border-amber-300 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="block font-bold text-slate-900 text-sm">
                      {language === 'en' ? 'Chairperson Official Portrait Photo' : 'अध्यक्ष (सत्येन्द्र कुमार) आधिकारिक फ़ोटो'}
                    </label>
                    <p className="text-xs text-slate-600">
                      {language === 'en'
                        ? 'Upload your official photograph (ChatGPT Image / Passport Photo) to display on homepage and about page'
                        : 'वेबसाइट के मुख्य पृष्ठ एवं परिचय में अपनी असली फ़ोटो प्रदर्शित करें'}
                    </p>
                  </div>
                  {tempSettings.chairpersonPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setTempSettings({ ...tempSettings, chairpersonPhotoUrl: '' })}
                      className="self-start sm:self-auto px-2.5 py-1 text-xs text-red-600 bg-red-50 hover:bg-red-100 rounded-lg border border-red-200 font-semibold cursor-pointer"
                    >
                      {language === 'en' ? 'Reset to Default' : 'डिफ़ॉल्ट पर रीसेट करें'}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl border-2 border-amber-400 overflow-hidden bg-white shadow-sm shrink-0">
                    <img
                      src={tempSettings.chairpersonPhotoUrl || CHAIRPERSON_PHOTO}
                      alt="Chairperson Preview"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold shadow-md transition-colors">
                      <Upload className="w-4 h-4 text-amber-300" />
                      <span>{language === 'en' ? 'Choose Image File' : 'अपनी असली फ़ोटो चुनें (Upload Photo)'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            try {
                              const compressed = await compressImageFile(file, 600, 600, 0.75);
                              setTempSettings({ ...tempSettings, chairpersonPhotoUrl: compressed });
                            } catch {
                              const r = new FileReader();
                              r.onloadend = () => {
                                setTempSettings({ ...tempSettings, chairpersonPhotoUrl: r.result as string });
                              };
                              r.readAsDataURL(file);
                            }
                          }
                        }}
                      />
                    </label>
                    <p className="text-[11px] text-slate-500">
                      {language === 'en'
                        ? 'Supported: JPG, PNG, WEBP (Instant high-res preview)'
                        : 'समर्थित: JPG, PNG, WEBP (चुनते ही तुरंत सुरक्षित सेव होगी)'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Trust Office & Health Center Building Real Photo Upload */}
              <div className="sm:col-span-2 p-4 bg-emerald-50/70 rounded-2xl border border-emerald-300 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="block font-bold text-slate-900 text-sm">
                      {language === 'en'
                        ? 'Trust Head Office & Health Center Photo (Building & Premises)'
                        : 'ट्रस्ट प्रधान कार्यालय एवं चिकित्सा केंद्र भवन की असली फ़ोटो'}
                    </label>
                    <p className="text-xs text-slate-600">
                      {language === 'en'
                        ? 'Upload your official building photo (e.g. WhatsApp Image / Camera Photo) displayed on the main hero banner'
                        : 'वेबसाइट के मुख्य बैनर पर लव कुश चिकित्सा केंद्र एवं ट्रस्ट कार्यालय की असली तस्वीर सेट करें'}
                    </p>
                  </div>
                  {tempSettings.officeBuildingPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setTempSettings({ ...tempSettings, officeBuildingPhotoUrl: '' })}
                      className="self-start sm:self-auto px-2.5 py-1 text-xs text-red-600 bg-red-50 hover:bg-red-100 rounded-lg border border-red-200 font-semibold cursor-pointer"
                    >
                      {language === 'en' ? 'Reset to Default' : 'डिफ़ॉल्ट पर रीसेट करें'}
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="w-40 sm:w-48 aspect-video rounded-xl border-2 border-emerald-400 overflow-hidden bg-white shadow-sm shrink-0">
                    <img
                      src={tempSettings.officeBuildingPhotoUrl || TRUST_OFFICE_BUILDING}
                      alt="Building Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold shadow-md transition-colors">
                      <Upload className="w-4 h-4 text-amber-300" />
                      <span>{language === 'en' ? 'Choose Image File' : 'भवन की फ़ोटो चुनें (Upload Building Photo)'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            try {
                              const compressed = await compressImageFile(file, 960, 720, 0.72, 95 * 1024);
                              setTempSettings({ ...tempSettings, officeBuildingPhotoUrl: compressed });
                            } catch {
                              const r = new FileReader();
                              r.onloadend = () => {
                                setTempSettings({ ...tempSettings, officeBuildingPhotoUrl: r.result as string });
                              };
                              r.readAsDataURL(file);
                            }
                          }
                        }}
                      />
                    </label>
                    <p className="text-[11px] text-slate-500">
                      {language === 'en'
                        ? 'Supported: JPG, PNG, WEBP (Instant high-res preview on homepage)'
                        : 'समर्थित: JPG, PNG, WEBP (चुनते ही तुरंत सुरक्षित सेव होगी)'}
                    </p>
                  </div>
                </div>
              </div>

              {/* 6 Services Images Quick Jump Card */}
              <div className="sm:col-span-2 p-4 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-2xl text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md border border-blue-700">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-sm">
                      {language === 'en'
                        ? 'Manage 6 Social Welfare Project Images'
                        : 'प्रमुख 6 सेवा प्रकल्प छवियां प्रबंधन'}
                    </h3>
                    <p className="text-xs text-slate-300">
                      {language === 'en'
                        ? 'Customize photos for Orphanage, Old Age Home, Widow Welfare, Education, Medical & Relief work'
                        : 'अनाथ आश्रम, वृद्ध आश्रम, विधवा कल्याण, शिक्षा, चिकित्सा व समाज सेवा की फोटो बदलें'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('service_images')}
                  className="px-4 py-2 bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold text-xs rounded-xl transition-colors cursor-pointer self-start sm:self-auto shrink-0 shadow flex items-center gap-1.5"
                >
                  <span>{language === 'en' ? 'Manage 6 Images' : '6 छवियां प्रबंधित करें'}</span>
                  <span>➔</span>
                </button>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'en' ? 'Official Phone / WhatsApp' : 'आधिकारिक फोन / WhatsApp'}
                </label>
                <input
                  type="text"
                  value={tempSettings.phone}
                  onChange={(e) => setTempSettings({ ...tempSettings, phone: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'en' ? 'Official Email' : 'आधिकारिक ईमेल'}
                </label>
                <input
                  type="email"
                  value={tempSettings.email}
                  onChange={(e) => setTempSettings({ ...tempSettings, email: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'en' ? 'Registered Office Address' : 'कार्यालय का पूरा पता'}
                </label>
                <input
                  type="text"
                  value={tempSettings.address}
                  onChange={(e) => setTempSettings({ ...tempSettings, address: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'en' ? 'Trust UPI ID' : 'ट्रस्ट UPI ID'}
                </label>
                <input
                  type="text"
                  value={tempSettings.upiId}
                  onChange={(e) => setTempSettings({ ...tempSettings, upiId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl font-mono"
                />
              </div>
            </div>

            {/* Bank Info */}
            <div className="pt-4 border-t border-slate-100 bg-slate-50/80 p-5 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Building className="w-4 h-4 text-blue-700" />
                  <span>
                    {language === 'en' ? 'Official Bank Account Details' : 'ट्रस्ट बैंक खाता विवरण'}
                  </span>
                </h3>

                <button
                  type="button"
                  onClick={() => {
                    updateSettings({
                      bankDetails: {
                        ...(tempSettings?.bankDetails || {}),
                      },
                    });
                    setBankDetailsSaved(true);
                    setActionToast({
                      message:
                        language === 'en'
                          ? 'Official Bank Account details saved successfully!'
                          : 'आधिकारिक बैंक खाता विवरण सफलतापूर्वक सुरक्षित कर लिया गया!',
                      type: 'success',
                    });
                    setTimeout(() => {
                      setBankDetailsSaved(false);
                      setActionToast(null);
                    }, 3500);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold shadow transition-colors cursor-pointer self-start sm:self-auto"
                >
                  {bankDetailsSaved ? (
                    <>
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{language === 'en' ? 'Saved!' : 'बैंक विवरण सहेजा गया!'}</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5 text-amber-300" />
                      <span>{language === 'en' ? 'Save Bank Details' : 'बैंक विवरण सुरक्षित करें'}</span>
                    </>
                  )}
                </button>
              </div>

              {bankDetailsSaved && (
                <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {language === 'en'
                      ? 'Official Bank Account Details updated and active across donations & receipts!'
                      : 'आधिकारिक बैंक खाता विवरण सुरक्षित हो गया है और दान पृष्ठ पर सक्रिय है!'}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Bank Name' : 'बैंक का नाम'}
                  </label>
                  <input
                    type="text"
                    value={tempSettings?.bankDetails?.bankName || ''}
                    onChange={(e) =>
                      setTempSettings({
                        ...tempSettings,
                        bankDetails: {
                          ...(tempSettings?.bankDetails || {}),
                          bankName: e.target.value,
                        },
                      })
                    }
                    placeholder="भारतीय स्टेट बैंक (State Bank of India)"
                    className="w-full px-3 py-2 border rounded-xl bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Account Holder Name' : 'खाताधारक का नाम (Account Holder)'}
                  </label>
                  <input
                    type="text"
                    value={tempSettings?.bankDetails?.accountHolderName || ''}
                    onChange={(e) =>
                      setTempSettings({
                        ...tempSettings,
                        bankDetails: {
                          ...(tempSettings?.bankDetails || {}),
                          accountHolderName: e.target.value,
                        },
                      })
                    }
                    placeholder="LUV KUSH SEVA TRUST"
                    className="w-full px-3 py-2 border rounded-xl font-bold bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Account Number' : 'खाता संख्या'}
                  </label>
                  <input
                    type="text"
                    value={tempSettings?.bankDetails?.accountNumber || ''}
                    onChange={(e) =>
                      setTempSettings({
                        ...tempSettings,
                        bankDetails: {
                          ...(tempSettings?.bankDetails || {}),
                          accountNumber: e.target.value,
                        },
                      })
                    }
                    placeholder="42891029384"
                    className="w-full px-3 py-2 border rounded-xl font-mono font-bold bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'IFSC Code' : 'IFSC कोड'}
                  </label>
                  <input
                    type="text"
                    value={tempSettings?.bankDetails?.ifscCode || ''}
                    onChange={(e) =>
                      setTempSettings({
                        ...tempSettings,
                        bankDetails: {
                          ...(tempSettings?.bankDetails || {}),
                          ifscCode: e.target.value.toUpperCase(),
                        },
                      })
                    }
                    placeholder="SBIN0003598"
                    className="w-full px-3 py-2 border rounded-xl font-mono uppercase bg-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Branch' : 'शाखा'}
                  </label>
                  <input
                    type="text"
                    value={tempSettings?.bankDetails?.branch || ''}
                    onChange={(e) =>
                      setTempSettings({
                        ...tempSettings,
                        bankDetails: {
                          ...(tempSettings?.bankDetails || {}),
                          branch: e.target.value,
                        },
                      })
                    }
                    placeholder="राजगीर मुख्य शाखा, नालंदा (बिहार)"
                    className="w-full px-3 py-2 border rounded-xl bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="submit"
                className="py-3 px-6 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-md transition-colors cursor-pointer flex items-center gap-2"
              >
                {settingsSaved ? (
                  <>
                    <CheckCircle className="w-4 h-4 text-emerald-300" />
                    <span>{language === 'en' ? 'Saved Successfully!' : 'सफलतापूर्वक सुरक्षित हो गया!'}</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-amber-300" />
                    <span>{t.admin.saveSettingsBtn}</span>
                  </>
                )}
              </button>

              {settingsSaved && (
                <span className="text-emerald-700 font-bold text-xs flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  {language === 'en'
                    ? 'All settings and bank details are safely updated!'
                    : 'सभी सेटिंग्स व बैंक खाता विवरण सुरक्षित कर दिया गया!'}
                </span>
              )}
            </div>
          </form>
        </div>
      )}

      {/* TAB: 6 SOCIAL WELFARE SERVICES IMAGES */}
      {activeTab === 'service_images' && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-xs font-bold">
                <ImageIcon className="w-3.5 h-3.5" />
                <span>
                  {language === 'en'
                    ? 'Official 6 Core Projects Visual Media'
                    : 'प्रमुख 6 सेवा प्रकल्प फोटो प्रबंधन'}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black">
                {language === 'en' ? 'Manage 6 Service Project Images' : 'सेवा प्रकल्पों की छवियां बदलें'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                {language === 'en'
                  ? 'Update and customize photographs displayed across the homepage, about page, and service details modals for all 6 welfare missions of Luv Kush Seva Trust.'
                  : 'यहाँ से आप होमपेज और पूरी वेबसाइट पर दिखने वाले 6 प्रमुख सेवा प्रकल्पों (अनाथ आश्रम, वृद्ध आश्रम, विधवा कल्याण, निःशुल्क शिक्षा, निःशुल्क चिकित्सा, समाज सेवा) की तस्वीरें 1-क्लिक में बदल या अपडेट कर सकते हैं।'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setCurrentPage('home')}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold border border-white/20 transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Eye className="w-4 h-4 text-amber-300" />
                <span>{language === 'en' ? 'View Live on Homepage' : 'होमपेज पर देखें'}</span>
              </button>
            </div>
          </div>

          {/* 6 Services Image Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {CORE_SERVICES_DATA.map((srv, idx) => {
              const defaultMap: Record<string, string> = {
                orphanage: ORPHANAGE_CARE,
                old_age: OLD_AGE_CARE,
                widow: HERO_TRUST_SEVA,
                education: FREE_EDUCATION,
                medical: MEDICAL_CAMP,
                social_welfare: COMMUNITY_WELFARE,
              };

              const defaultImg = defaultMap[srv.id] || srv.imageUrl;
              const hasCustomImg = !!tempSettings.serviceImages?.[srv.id];
              const displayImg = tempSettings.serviceImages?.[srv.id] || defaultImg;
              const title = language === 'en' ? srv.titleEn : srv.titleHi;
              const tagline = language === 'en' ? srv.taglineEn : srv.taglineHi;

              return (
                <div
                  key={srv.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-md hover:shadow-lg transition-all overflow-hidden flex flex-col justify-between"
                >
                  {/* Card Header Strip */}
                  <div
                    className={`px-4 py-3 text-white flex items-center justify-between ${
                      idx === 0
                        ? 'bg-emerald-700'
                        : idx === 1
                        ? 'bg-blue-800'
                        : idx === 2
                        ? 'bg-rose-700'
                        : idx === 3
                        ? 'bg-teal-700'
                        : idx === 4
                        ? 'bg-sky-700'
                        : 'bg-red-700'
                    }`}
                  >
                    <div>
                      <div className="text-[10px] font-bold text-amber-200 uppercase tracking-wider">
                        0{idx + 1} • {srv.id.toUpperCase()}
                      </div>
                      <h3 className="font-black text-sm tracking-wide">{title}</h3>
                    </div>
                    {hasCustomImg ? (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-400 text-slate-950 shadow-xs flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        <span>{language === 'en' ? 'Custom Active' : 'कस्टम फ़ोटो सक्रिय'}</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-white/20 text-white backdrop-blur-xs">
                        {language === 'en' ? 'Default' : 'मूल फ़ोटो'}
                      </span>
                    )}
                  </div>

                  {/* Image Display Container */}
                  <div className="relative aspect-video w-full bg-slate-900 overflow-hidden group">
                    <img
                      src={displayImg}
                      alt={title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end p-3">
                      <p className="text-white text-xs font-semibold drop-shadow line-clamp-1">
                        "{tagline}"
                      </p>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="p-4 bg-slate-50/80 border-t border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-2 px-3 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold shadow transition-colors text-center">
                        <Upload className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>{language === 'en' ? 'Upload New Image' : 'नई फ़ोटो लगाएं'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImageFile(file, 800, 600, 0.72, 85 * 1024);
                                const updatedMap = {
                                  ...(tempSettings.serviceImages || {}),
                                  [srv.id]: compressed,
                                };
                                setTempSettings({ ...tempSettings, serviceImages: updatedMap });
                                updateSettings({ serviceImages: updatedMap });
                                setActionToast({
                                  message:
                                    language === 'en'
                                      ? `${title} image updated successfully!`
                                      : `${title} की फ़ोटो सफलतापूर्वक अपडेट हो गई!`,
                                  type: 'success',
                                });
                              } catch {
                                const r = new FileReader();
                                r.onloadend = () => {
                                  const updatedMap = {
                                    ...(tempSettings.serviceImages || {}),
                                    [srv.id]: r.result as string,
                                  };
                                  setTempSettings({ ...tempSettings, serviceImages: updatedMap });
                                  updateSettings({ serviceImages: updatedMap });
                                  setActionToast({
                                    message:
                                      language === 'en'
                                        ? `${title} image updated successfully!`
                                        : `${title} की फ़ोटो सफलतापूर्वक अपडेट हो गई!`,
                                    type: 'success',
                                  });
                                };
                                r.readAsDataURL(file);
                              }
                            }
                          }}
                        />
                      </label>

                      {hasCustomImg && (
                        <button
                          type="button"
                          onClick={() => {
                            const updatedMap = { ...(tempSettings.serviceImages || {}) };
                            delete updatedMap[srv.id];
                            setTempSettings({ ...tempSettings, serviceImages: updatedMap });
                            updateSettings({ serviceImages: updatedMap });
                            setActionToast({
                              message:
                                language === 'en'
                                  ? `${title} image reset to original default!`
                                  : `${title} की फ़ोटो मूल डिफ़ॉल्ट पर रीसेट कर दी गई!`,
                              type: 'info',
                            });
                          }}
                          className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                          title={language === 'en' ? 'Reset to default image' : 'मूल फ़ोटो पर वापस लाएं'}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{language === 'en' ? 'Reset' : 'रीसेट'}</span>
                        </button>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-500 leading-tight">
                      {language === 'en'
                        ? 'Supported: JPG, PNG, WEBP (Instantly live on homepage)'
                        : 'समर्थित: JPG, PNG, WEBP (अपलोड करते ही तुरंत लाइव होगा)'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 9: SUPABASE CLOUD DATABASE SYNC */}
      {activeTab === 'supabase' && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-emerald-900/50">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold">
                  <Database className="w-3.5 h-3.5" />
                  <span>Supabase PostgreSQL Cloud Storage</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-white">
                  {language === 'en' ? 'Supabase Database Management' : 'सुपाबेस क्लाउड डेटाबेस प्रबंधन'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                  {language === 'en'
                    ? 'All service applications, student admissions, volunteer registrations, ID cards, donations, and announcements are configured to save directly into your Supabase database.'
                    : 'सभी सेवा आवेदन, छात्र प्रवेश, स्वयंसेवक पंजीकरण, डिजिटल पहचान पत्र, दान रसीदें और सूचनाएं सीधे आपके Supabase डेटाबेस में सुरक्षित होने के लिए तैयार हैं।'}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <button
                  type="button"
                  disabled={isManualSyncing || supabaseStatus.isSyncing}
                  onClick={async () => {
                    setIsManualSyncing(true);
                    setSyncFeedback(null);
                    const ok = await syncWithSupabase();
                    setIsManualSyncing(false);
                    if (ok) {
                      setSyncFeedback(
                        language === 'en'
                          ? 'Successfully synchronized all records with Supabase!'
                          : 'सभी रिकॉर्ड्स सफलतापूर्वक Supabase में सिंक हो गए हैं!'
                      );
                    } else {
                      setSyncFeedback(
                        language === 'en'
                          ? 'Sync initiated. Note: If tables are not created yet, please run the SQL script below.'
                          : 'सिंक प्रारंभ हुआ। यदि तालिकाएं अभी नहीं बनी हैं, तो कृपया नीचे दिए गए SQL कोड को रन करें।'
                      );
                    }
                  }}
                  className="px-5 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-slate-950 font-black text-xs sm:text-sm rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${
                      isManualSyncing || supabaseStatus.isSyncing ? 'animate-spin' : ''
                    }`}
                  />
                  <span>
                    {isManualSyncing || supabaseStatus.isSyncing
                      ? language === 'en'
                        ? 'Syncing Now...'
                        : 'सिंक हो रहा है...'
                      : language === 'en'
                      ? 'Sync All Data to Supabase'
                      : 'सारा डेटा Supabase में सिंक करें'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
                    setCopiedSql(true);
                    setTimeout(() => setCopiedSql(false), 3000);
                  }}
                  className="px-4 py-3 bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm rounded-xl border border-white/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {copiedSql ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-300">
                        {language === 'en' ? 'SQL Copied!' : 'SQL कॉपी हो गया!'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-slate-300" />
                      <span>{language === 'en' ? 'Copy SQL Script' : 'SQL टेबल कोड कॉपी करें'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Sync Feedback Alert */}
            {syncFeedback && (
              <div className="mt-4 p-3 bg-emerald-950/80 border border-emerald-500/60 rounded-xl text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{syncFeedback}</span>
              </div>
            )}

            {/* Connection Credentials Banner */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-6 border-t border-slate-700/60 text-xs">
              <div className="p-3 rounded-xl bg-slate-950/50 border border-slate-800">
                <span className="text-slate-400 text-[11px] block">Project ID:</span>
                <span className="font-mono font-bold text-amber-300 text-sm">{SUPABASE_PROJECT_ID}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/50 border border-slate-800">
                <span className="text-slate-400 text-[11px] block">Supabase Endpoint:</span>
                <span className="font-mono text-slate-200 text-xs truncate block">{SUPABASE_URL}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/50 border border-slate-800">
                <span className="text-slate-400 text-[11px] block">Last Sync Status:</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  <span className="font-semibold text-emerald-300">
                    {supabaseStatus.lastSyncedAt ? `${language === 'en' ? 'Synced at' : 'अंतिम सिंक:'} ${supabaseStatus.lastSyncedAt}` : (language === 'en' ? 'Auto-sync active' : 'ऑटो-सिंक सक्रिय')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Database Entities Card Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-1">
              <span className="text-slate-500 text-[11px] block">Applications</span>
              <div className="text-2xl font-black text-slate-900 font-mono">{totalApps}</div>
              <span className="text-[10px] text-emerald-700 font-bold block bg-emerald-50 px-2 py-0.5 rounded-md inline-block">
                Table: applications
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-1">
              <span className="text-slate-500 text-[11px] block">ID Cards</span>
              <div className="text-2xl font-black text-slate-900 font-mono">{totalIdCards}</div>
              <span className="text-[10px] text-blue-700 font-bold block bg-blue-50 px-2 py-0.5 rounded-md inline-block">
                Table: id_cards
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-1">
              <span className="text-slate-500 text-[11px] block">Students</span>
              <div className="text-2xl font-black text-slate-900 font-mono">{totalStudents}</div>
              <span className="text-[10px] text-purple-700 font-bold block bg-purple-50 px-2 py-0.5 rounded-md inline-block">
                Table: students
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-1">
              <span className="text-slate-500 text-[11px] block">Volunteers</span>
              <div className="text-2xl font-black text-slate-900 font-mono">{totalVolunteers}</div>
              <span className="text-[10px] text-amber-800 font-bold block bg-amber-50 px-2 py-0.5 rounded-md inline-block">
                Table: volunteers
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-1">
              <span className="text-slate-500 text-[11px] block">Donations</span>
              <div className="text-2xl font-black text-slate-900 font-mono">{donations.length}</div>
              <span className="text-[10px] text-rose-700 font-bold block bg-rose-50 px-2 py-0.5 rounded-md inline-block">
                Table: donations
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-1">
              <span className="text-slate-500 text-[11px] block">Announcements</span>
              <div className="text-2xl font-black text-slate-900 font-mono">{announcements.length}</div>
              <span className="text-[10px] text-teal-700 font-bold block bg-teal-50 px-2 py-0.5 rounded-md inline-block">
                Table: announcements
              </span>
            </div>
          </div>

          {/* Quick Setup Instructions & SQL Script Box */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Cloud className="w-5 h-5 text-emerald-600" />
                  <span>
                    {language === 'en'
                      ? 'One-Time Database Table Setup (Supabase SQL Editor)'
                      : 'एक बार की तालिका सेटअप विधि (Supabase SQL Editor)'}
                  </span>
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {language === 'en'
                    ? 'If your Supabase project is fresh, run this script once in your Supabase SQL Editor to initialize all tables.'
                    : 'यदि आपका Supabase प्रोजेक्ट नया है, तो सभी टेबल व अनुमतियाँ बनाने के लिए इस SQL कोड को Supabase में एक बार चलाएं।'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
                  setCopiedSql(true);
                  setTimeout(() => setCopiedSql(false), 3000);
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow transition-colors flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
              >
                {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSql ? (language === 'en' ? 'Copied!' : 'कॉपी हो गया!') : (language === 'en' ? 'Copy SQL Code' : 'SQL कोड कॉपी करें')}</span>
              </button>
            </div>

            {/* Steps Guide */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-700">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="w-6 h-6 rounded-full bg-blue-900 text-white font-bold flex items-center justify-center text-[11px] mb-2">
                  1
                </span>
                <strong className="block text-slate-900 font-bold">
                  {language === 'en' ? 'Open SQL Editor' : 'SQL एडिटर खोलें'}
                </strong>
                <p className="text-slate-600 text-[11px]">
                  {language === 'en'
                    ? `Go to your Supabase project (yjbowhkgwatrwmuyvkja) and click on the "SQL Editor" icon in the left menu.`
                    : `अपने Supabase प्रोजेक्ट (yjbowhkgwatrwmuyvkja) में जाएं और बाएं मेनू से "SQL Editor" पर क्लिक करें।`}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="w-6 h-6 rounded-full bg-blue-900 text-white font-bold flex items-center justify-center text-[11px] mb-2">
                  2
                </span>
                <strong className="block text-slate-900 font-bold">
                  {language === 'en' ? 'Paste & Click RUN' : 'पेस्ट करें और RUN दबाएं'}
                </strong>
                <p className="text-slate-600 text-[11px]">
                  {language === 'en'
                    ? 'Click "New Query", paste the copied SQL script, and click the green "Run" button.'
                    : '"New Query" पर क्लिक करें, कॉपी किया गया SQL कोड पेस्ट करें और हरे रंग का "RUN" बटन दबाएं।'}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="w-6 h-6 rounded-full bg-blue-900 text-white font-bold flex items-center justify-center text-[11px] mb-2">
                  3
                </span>
                <strong className="block text-slate-900 font-bold">
                  {language === 'en' ? 'Verify Live Tables' : 'लाइव टेबल देखें'}
                </strong>
                <p className="text-slate-600 text-[11px]">
                  {language === 'en'
                    ? 'Go to "Table Editor" to see applications, id_cards, students, volunteers, donations and settings live!'
                    : '"Table Editor" में जाएं और सभी तालिकाओं में लाइव डेटा देखें!'}
                </p>
              </div>
            </div>

            {/* Collapsible SQL Preview */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 block">
                {language === 'en' ? 'PostgreSQL Table Schema Preview:' : 'PostgreSQL टेबल स्कीमा प्रीव्यू:'}
              </span>
              <pre className="p-4 bg-slate-950 text-emerald-400 rounded-2xl text-[11px] font-mono overflow-x-auto max-h-72 border border-slate-800 leading-relaxed shadow-inner">
                {SUPABASE_SQL_SCHEMA}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* TAB 10: CAREERS & RECRUITMENT MANAGEMENT */}
      {activeTab === 'careers' && (
        <CareerAdminPanel />
      )}

      {/* TAB 11: TRUST MEMBERSHIPS & AUDIT */}
      {activeTab === 'memberships' && (
        <MembershipAdminPanel />
      )}

      {/* TAB 12: KANYA VIVAH SAHAYATA APPLICATIONS */}
      {activeTab === 'kanya_vivah' && (
        <KanyaVivahAdminPanel
          initialEditAppId={pendingKanyaVivahEditId}
          onInitialEditConsumed={() => setPendingKanyaVivahEditId(null)}
        />
      )}

      {/* TAB 13: SENIOR CITIZEN RESPECT CARD (बुजुर्ग सम्मान कार्ड) */}
      {activeTab === 'senior_respect' && (
        <SeniorRespectAdminPanel onCountChange={setSeniorRespectCounts} />
      )}
      </div>

      {/* ========================================================
          MODALS & DIALOGS
      ======================================================== */}

      {/* Application Status Change Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4 border border-slate-200 animate-fadeIn">
            <h3 className="font-bold text-base text-slate-900">
              {language === 'en'
                ? `Update Application Status: ${selectedApp.id}`
                : `आवेदन स्थिति अद्यतन करें: ${selectedApp.id}`}
            </h3>
            <p className="text-xs text-slate-600">
              {language === 'en' ? 'Applicant: ' : 'आवेदक: '}
              <strong>{selectedApp.fullName}</strong> ({language === 'en' ? selectedApp.serviceCategory : selectedApp.serviceTitleHi})
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {language === 'en' ? 'Select New Status *' : 'नई स्थिति चुनें *'}
              </label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as ApplicationStatus)}
                className="w-full px-3 py-2 text-xs border rounded-xl"
              >
                <option value="Pending">{language === 'en' ? 'Pending' : 'प्रतीक्षारत'}</option>
                <option value="Under Review">{language === 'en' ? 'Under Review' : 'समीक्षाधीन'}</option>
                <option value="Approved">{language === 'en' ? 'Approved' : 'स्वीकृत'}</option>
                <option value="Rejected">{language === 'en' ? 'Rejected' : 'अस्वीकृत'}</option>
                <option value="Completed">{language === 'en' ? 'Completed' : 'पूर्ण'}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {language === 'en' ? 'Office Remarks / Notes' : 'कार्यालय टिप्पणी / रिमार्क'}
              </label>
              <textarea
                rows={2}
                value={statusRemark}
                onChange={(e) => setStatusRemark(e.target.value)}
                placeholder={
                  language === 'en'
                    ? 'e.g. Physical verification completed, approved...'
                    : 'उदा. भौतिक सत्यापन पूर्ण, सहायता स्वीकृत...'
                }
                className="w-full px-3 py-2 text-xs border rounded-xl"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setSelectedApp(null)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                {language === 'en' ? 'Cancel' : 'रद्द करें'}
              </button>
              <button
                onClick={handleUpdateStatus}
                className="px-4 py-1.5 bg-blue-900 text-white font-bold text-xs rounded-lg shadow cursor-pointer"
              >
                {language === 'en' ? 'Save Status' : 'सुरक्षित करें'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit ID Card Status Modal */}
      {selectedCardForEdit && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-xl max-w-md w-full p-6 space-y-4 border border-slate-200 animate-fadeIn">
            <h3 className="font-bold text-base text-slate-900">
              {language === 'en'
                ? `Update ID Card Status: ${selectedCardForEdit.cardNumber}`
                : `पहचान पत्र स्थिति अद्यतन: ${selectedCardForEdit.cardNumber}`}
            </h3>
            <p className="text-xs text-slate-600">
              {language === 'en' ? 'Holder: ' : 'धारक: '}
              <strong>{selectedCardForEdit.fullName}</strong> ({language === 'en' ? selectedCardForEdit.categoryLabelEn : selectedCardForEdit.categoryLabelHi})
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'en' ? 'Card Status *' : 'कार्ड स्थिति *'}
                </label>
                <select
                  value={selectedCardForEdit.status}
                  onChange={(e) =>
                    setSelectedCardForEdit({
                      ...selectedCardForEdit,
                      status: e.target.value as IdCardStatus,
                    })
                  }
                  className="w-full px-3 py-2 border rounded-xl font-bold"
                >
                  <option value="Active">{language === 'en' ? 'Active' : 'सक्रिय'}</option>
                  <option value="Approved">{language === 'en' ? 'Approved' : 'स्वीकृत'}</option>
                  <option value="Pending">{language === 'en' ? 'Pending' : 'प्रतीक्षारत'}</option>
                  <option value="Suspended">{language === 'en' ? 'Suspended' : 'निलंबित'}</option>
                  <option value="Expired">{language === 'en' ? 'Expired' : 'समाप्त'}</option>
                  <option value="Rejected">{language === 'en' ? 'Rejected' : 'अस्वीकृत'}</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'en' ? 'Issue Date (auto-set on approval)' : 'जारी तिथि (स्वीकृति पर स्वतः सेट)'}
                </label>
                <input
                  type="date"
                  value={selectedCardForEdit.issueDate || ''}
                  onChange={(e) =>
                    setSelectedCardForEdit({
                      ...selectedCardForEdit,
                      issueDate: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'en' ? 'Valid Till' : 'वैधता तिथि'}
                </label>
                <input
                  type="text"
                  value={selectedCardForEdit.validTill}
                  onChange={(e) =>
                    setSelectedCardForEdit({
                      ...selectedCardForEdit,
                      validTill: e.target.value,
                    })
                  }
                  placeholder={language === 'en' ? 'e.g. 2029-03-31 or Lifetime' : 'उदा. 2029-03-31 या आजीवन'}
                  className="w-full px-3 py-2 border rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'en' ? 'Role / Class / Designation' : 'पद / भूमिका / वर्ग'}
                </label>
                <input
                  type="text"
                  value={selectedCardForEdit.roleOrClass || ''}
                  onChange={(e) =>
                    setSelectedCardForEdit({
                      ...selectedCardForEdit,
                      roleOrClass: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <button
                onClick={() => setSelectedCardForEdit(null)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                {language === 'en' ? 'Cancel' : 'रद्द करें'}
              </button>
              <button
                onClick={() => {
                  const edited = selectedCardForEdit;
                  updateIdCard(edited.id, {
                    status: edited.status,
                    issueDate: edited.issueDate,
                    validTill: edited.validTill,
                    roleOrClass: edited.roleOrClass,
                  });
                  setSelectedCardForEdit(null);
                  if (edited.status === 'Active' || edited.status === 'Approved' || edited.status === 'Rejected') {
                    void triggerAdminStatusSms({
                      mobile: edited.mobile,
                      applicantName: edited.fullName,
                      status: edited.status === 'Rejected' ? 'Rejected' : 'Approved',
                      kind: 'id_card',
                      referenceId: edited.registrationNumber,
                      cardNumber: edited.cardNumber,
                    });
                  }
                }}
                className="px-4 py-1.5 bg-blue-900 text-white font-bold text-xs rounded-lg shadow cursor-pointer"
              >
                {language === 'en' ? 'Update Card' : 'अद्यतन करें'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Safe In-App Delete Confirmation Modal (Avoids window.confirm blocked by iframes) */}
      {deleteConfirmItem && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-base text-slate-900">
                  {deleteConfirmItem.type === 'id_card'
                    ? (language === 'en' ? 'Delete ID Card' : 'पहचान पत्र हटाएं')
                    : deleteConfirmItem.type === 'application'
                    ? (language === 'en' ? 'Delete Application' : 'आवेदन हटाएं')
                    : deleteConfirmItem.type === 'student'
                    ? (language === 'en' ? 'Delete Student Record' : 'विद्यार्थी रिकॉर्ड हटाएं')
                    : deleteConfirmItem.type === 'donation'
                    ? (language === 'en' ? 'Delete Donation Record' : 'दान रिकॉर्ड हटाएं')
                    : deleteConfirmItem.type === 'announcement'
                    ? (language === 'en' ? 'Delete Announcement' : 'सूचना हटाएं')
                    : (language === 'en' ? 'Delete Volunteer' : 'स्वयंसेवक रिकॉर्ड हटाएं')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {language === 'en'
                    ? 'Are you sure you want to permanently delete this record? This action cannot be undone.'
                    : 'क्या आप वाकई इस रिकॉर्ड को स्थायी रूप से हटाना चाहते हैं? यह कार्य पूर्ववत नहीं किया जा सकता।'}
                </p>
              </div>
              <button
                onClick={() => setDeleteConfirmItem(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 bg-red-50/70 border border-red-200 rounded-2xl text-xs space-y-1.5">
              <div className="font-bold text-red-950 flex items-center gap-1.5 font-mono text-sm">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{deleteConfirmItem.title}</span>
              </div>
              {deleteConfirmItem.details && (
                <div className="text-[11px] text-slate-700 pl-5.5 font-sans">
                  {deleteConfirmItem.details}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteConfirmItem(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer transition-colors"
              >
                {language === 'en' ? 'Cancel' : 'रद्द करें'}
              </button>
              <button
                type="button"
                onClick={handleExecuteDelete}
                className="px-5 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 active:scale-95 text-white rounded-xl shadow-md cursor-pointer flex items-center gap-1.5 transition-all"
              >
                <Trash2 className="w-4 h-4" />
                <span>{language === 'en' ? 'Yes, Delete' : 'हाँ, हटाएं'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Toast Notification */}
      {actionToast && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-900/95 text-white shadow-2xl border border-slate-700 backdrop-blur-md animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold">{actionToast.message}</span>
          <button
            onClick={() => setActionToast(null)}
            className="text-slate-400 hover:text-white ml-2 text-xs cursor-pointer p-0.5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* New ID Card Issue Modal */}
      {showNewIdCardModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-xl max-w-lg w-full p-6 space-y-4 border border-slate-200">
            <div className="flex items-center justify-between pb-2 border-b">
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  {language === 'en' ? 'Issue New Official ID Card' : 'नवीन पहचान पत्र (ID Card) जारी करें'}
                </h3>
                <span className="text-[11px] text-slate-400">
                  {language === 'en'
                    ? 'Card number will be allocated sequentially.'
                    : 'कार्ड नंबर स्वतः अद्वितीय क्रम में आवंटित होगा।'}
                </span>
              </div>
              <button
                onClick={() => setShowNewIdCardModal(false)}
                className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateIdCard} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'ID Card Category *' : 'पहचान पत्र श्रेणी *'}
                  </label>
                  <select
                    value={newCardCategory}
                    onChange={(e) => setNewCardCategory(e.target.value as IdCardCategory)}
                    className="w-full px-3 py-2 border rounded-xl font-bold bg-amber-50"
                  >
                    <option value="student">{language === 'en' ? 'Student ID Card' : 'विद्यार्थी पहचान पत्र'}</option>
                    <option value="orphanage">{language === 'en' ? 'Orphanage ID Card' : 'अनाथ आश्रम पहचान पत्र'}</option>
                    <option value="old_age">{language === 'en' ? 'Senior Citizen ID Card' : 'वरिष्ठ नागरिक पहचान पत्र'}</option>
                    <option value="widow">{language === 'en' ? 'Widow Support ID Card' : 'विधवा संबल पहचान पत्र'}</option>
                    <option value="medical">{language === 'en' ? 'Medical Assistance Card' : 'निःशुल्क चिकित्सा कार्ड'}</option>
                    <option value="education">{language === 'en' ? 'Education Support Card' : 'शिक्षा सहायता कार्ड'}</option>
                    <option value="volunteer">{language === 'en' ? 'Volunteer ID Card' : 'स्वयंसेवक पहचान पत्र'}</option>
                    <option value="beneficiary">{language === 'en' ? 'Beneficiary ID Card' : 'सामान्य लाभार्थी'}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? "Cardholder's Full Name *" : 'कार्डधारक का पूरा नाम *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newCardName}
                    onChange={(e) => setNewCardName(e.target.value)}
                    placeholder={language === 'en' ? 'e.g. Rahul Kumar' : 'उदा. राहुल कुमार'}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? "Father's / Husband's Name *" : 'पिता / पति का नाम *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newCardFather}
                    onChange={(e) => setNewCardFather(e.target.value)}
                    placeholder={language === 'en' ? "Father's Name" : 'पिता या पति का नाम'}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Date of Birth (DOB) *' : 'जन्मतिथि (DOB) *'}
                  </label>
                  <input
                    type="date"
                    required
                    value={newCardDob}
                    onChange={(e) => setNewCardDob(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Gender *' : 'लिंग *'}
                  </label>
                  <select
                    value={newCardGender}
                    onChange={(e) => setNewCardGender(e.target.value as any)}
                    className="w-full px-3 py-2 border rounded-xl"
                  >
                    <option value="Male">{language === 'en' ? 'Male' : 'पुरुष'}</option>
                    <option value="Female">{language === 'en' ? 'Female' : 'महिला'}</option>
                    <option value="Other">{language === 'en' ? 'Other' : 'अन्य'}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Mobile Number *' : 'मोबाइल नंबर *'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={newCardMobile}
                    onChange={(e) => setNewCardMobile(e.target.value)}
                    placeholder="9470635412"
                    className="w-full px-3 py-2 border rounded-xl font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Blood Group' : 'रक्त समूह'}
                  </label>
                  <select
                    value={newCardBlood}
                    onChange={(e) => setNewCardBlood(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl"
                  >
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Role / Class / Designation' : 'भूमिका / कक्षा / पद'}
                  </label>
                  <input
                    type="text"
                    value={newCardRole}
                    onChange={(e) => setNewCardRole(e.target.value)}
                    placeholder={language === 'en' ? 'e.g. Class 10th, Volunteer' : 'उदा. कक्षा 10वीं, सेवादार'}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Registration / Source ID' : 'पंजीकरण / आवेदन आईडी'}
                  </label>
                  <input
                    type="text"
                    value={newCardRegNo}
                    onChange={(e) => setNewCardRegNo(e.target.value)}
                    placeholder={language === 'en' ? 'e.g. LKST-REG-9801' : 'उदा. LKST-REG-9801'}
                    className="w-full px-3 py-2 border rounded-xl font-mono"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Residential Address' : 'निवास का पता'}
                  </label>
                  <input
                    type="text"
                    value={newCardAddress}
                    onChange={(e) => setNewCardAddress(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>

                {/* Photo & Aadhaar Card Uploads */}
                <div className="col-span-2 pt-2 border-t border-slate-200 space-y-3">
                  <span className="block font-bold text-slate-800 text-xs uppercase tracking-wider">
                    {language === 'en' ? 'Photo & Aadhaar Card Upload (Front & Back)' : 'फोटो एवं आधार कार्ड अपलोड (सामने व पीछे)'}
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {/* 1. Photo */}
                    <div className="p-2.5 bg-slate-50 border rounded-xl space-y-1.5">
                      <span className="font-bold text-slate-700 block text-[11px]">{language === 'en' ? 'Passport Photo' : 'पासपोर्ट फोटो'}</span>
                      <label className="cursor-pointer flex flex-col items-center justify-center p-2 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-lg bg-white text-center">
                        <Upload className="w-4 h-4 text-blue-600 mb-0.5" />
                        <span className="text-[10px] text-slate-600 font-medium">{language === 'en' ? 'Upload Photo' : 'फोटो चुनें'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImageFile(file, 600, 600, 0.75);
                                setNewCardPhotoPreview(compressed);
                              } catch {
                                const r = new FileReader();
                                r.onloadend = () => setNewCardPhotoPreview(r.result as string);
                                r.readAsDataURL(file);
                              }
                            }
                          }}
                        />
                      </label>
                      {newCardPhotoPreview && (
                        <div className="relative w-12 h-14 rounded border mx-auto overflow-hidden shadow-xs">
                          <img src={newCardPhotoPreview} alt="Preview" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setNewCardPhotoPreview('')}
                            className="absolute top-0.5 right-0.5 p-0.5 bg-red-600 text-white rounded-full"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* 2. Aadhaar Front */}
                    <div className="p-2.5 bg-slate-50 border rounded-xl space-y-1.5">
                      <span className="font-bold text-slate-700 block text-[11px] flex items-center gap-1">
                        <CreditCard className="w-3 h-3 text-emerald-600" />
                        <span>{language === 'en' ? 'Aadhaar (Front)' : 'आधार (सामने)'}</span>
                      </span>
                      <label className="cursor-pointer flex flex-col items-center justify-center p-2 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-lg bg-white text-center">
                        <Upload className="w-4 h-4 text-emerald-600 mb-0.5" />
                        <span className="text-[10px] text-slate-600 font-medium">{language === 'en' ? 'Upload Front' : 'सामने का भाग'}</span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImageFile(file, 800, 800, 0.7);
                                setNewCardAadhaarFrontPreview(compressed);
                              } catch {
                                const r = new FileReader();
                                r.onloadend = () => setNewCardAadhaarFrontPreview(r.result as string);
                                r.readAsDataURL(file);
                              }
                            }
                          }}
                        />
                      </label>
                      {newCardAadhaarFrontPreview && (
                        <div className="relative w-16 h-10 rounded border mx-auto overflow-hidden shadow-xs">
                          <img src={newCardAadhaarFrontPreview} alt="Front" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setNewCardAadhaarFrontPreview('')}
                            className="absolute top-0.5 right-0.5 p-0.5 bg-red-600 text-white rounded-full"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* 3. Aadhaar Back */}
                    <div className="p-2.5 bg-slate-50 border rounded-xl space-y-1.5">
                      <span className="font-bold text-slate-700 block text-[11px] flex items-center gap-1">
                        <CreditCard className="w-3 h-3 text-emerald-600" />
                        <span>{language === 'en' ? 'Aadhaar (Back)' : 'आधार (पीछे)'}</span>
                      </span>
                      <label className="cursor-pointer flex flex-col items-center justify-center p-2 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-lg bg-white text-center">
                        <Upload className="w-4 h-4 text-emerald-600 mb-0.5" />
                        <span className="text-[10px] text-slate-600 font-medium">{language === 'en' ? 'Upload Back' : 'पीछे का भाग'}</span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImageFile(file, 800, 800, 0.7);
                                setNewCardAadhaarBackPreview(compressed);
                              } catch {
                                const r = new FileReader();
                                r.onloadend = () => setNewCardAadhaarBackPreview(r.result as string);
                                r.readAsDataURL(file);
                              }
                            }
                          }}
                        />
                      </label>
                      {newCardAadhaarBackPreview && (
                        <div className="relative w-16 h-10 rounded border mx-auto overflow-hidden shadow-xs">
                          <img src={newCardAadhaarBackPreview} alt="Back" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setNewCardAadhaarBackPreview('')}
                            className="absolute top-0.5 right-0.5 p-0.5 bg-red-600 text-white rounded-full"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowNewIdCardModal(false)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  {language === 'en' ? 'Cancel' : 'रद्द करें'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 bg-blue-900 hover:bg-blue-950 text-white font-bold rounded-lg shadow cursor-pointer"
                >
                  {language === 'en' ? 'Issue ID Card' : 'पहचान पत्र जारी करें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Student Modal */}
      {showNewStudentModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-xl max-w-lg w-full p-6 space-y-4 border border-slate-200">
            <h3 className="font-bold text-base text-slate-900">
              {language === 'en' ? 'Register New Student' : 'नवीन छात्र पंजीकरण'}
            </h3>
            <form onSubmit={handleCreateStudent} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Student Full Name *' : 'छात्र का नाम *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newStuName}
                    onChange={(e) => setNewStuName(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? "Father's Name *" : 'पिता का नाम *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newStuFather}
                    onChange={(e) => setNewStuFather(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? "Mother's Name *" : 'माता का नाम *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newStuMother}
                    onChange={(e) => setNewStuMother(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Class *' : 'कक्षा *'}
                  </label>
                  <select
                    value={newStuClass}
                    onChange={(e) => setNewStuClass(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl font-medium"
                  >
                    <option value="कक्षा 1">{language === 'en' ? 'Class 1st (कक्षा 1)' : 'कक्षा 1 (Class 1st)'}</option>
                    <option value="कक्षा 2">{language === 'en' ? 'Class 2nd (कक्षा 2)' : 'कक्षा 2 (Class 2nd)'}</option>
                    <option value="कक्षा 3">{language === 'en' ? 'Class 3rd (कक्षा 3)' : 'कक्षा 3 (Class 3rd)'}</option>
                    <option value="कक्षा 4">{language === 'en' ? 'Class 4th (कक्षा 4)' : 'कक्षा 4 (Class 4th)'}</option>
                    <option value="कक्षा 5">{language === 'en' ? 'Class 5th (कक्षा 5)' : 'कक्षा 5 (Class 5th)'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Date of Birth *' : 'जन्मतिथि *'}
                  </label>
                  <input
                    type="date"
                    required
                    value={newStuDob}
                    onChange={(e) => setNewStuDob(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Mobile Number *' : 'मोबाइल नंबर *'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={newStuMobile}
                    onChange={(e) => setNewStuMobile(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl font-mono"
                  />
                </div>

                {/* Student Photo & Aadhaar Card Uploads */}
                <div className="col-span-2 pt-2 border-t border-slate-200 space-y-3">
                  <span className="block font-bold text-slate-800 text-xs uppercase tracking-wider">
                    {language === 'en' ? 'Student Photo & Aadhaar Card (Front & Back)' : 'छात्र फोटो एवं आधार कार्ड (सामने व पीछे)'}
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {/* 1. Student Photo */}
                    <div className="p-2.5 bg-slate-50 border rounded-xl space-y-1.5">
                      <span className="font-bold text-slate-700 block text-[11px]">{language === 'en' ? 'Passport Photo' : 'पासपोर्ट फोटो'}</span>
                      <label className="cursor-pointer flex flex-col items-center justify-center p-2 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-lg bg-white text-center">
                        <Upload className="w-4 h-4 text-blue-600 mb-0.5" />
                        <span className="text-[10px] text-slate-600 font-medium">{language === 'en' ? 'Upload Photo' : 'फोटो चुनें'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImageFile(file, 600, 600, 0.75);
                                setNewStuPhotoPreview(compressed);
                              } catch {
                                const r = new FileReader();
                                r.onloadend = () => setNewStuPhotoPreview(r.result as string);
                                r.readAsDataURL(file);
                              }
                            }
                          }}
                        />
                      </label>
                      {newStuPhotoPreview && (
                        <div className="relative w-12 h-14 rounded border mx-auto overflow-hidden shadow-xs">
                          <img src={newStuPhotoPreview} alt="Student Preview" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setNewStuPhotoPreview('')}
                            className="absolute top-0.5 right-0.5 p-0.5 bg-red-600 text-white rounded-full"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* 2. Aadhaar Front */}
                    <div className="p-2.5 bg-slate-50 border rounded-xl space-y-1.5">
                      <span className="font-bold text-slate-700 block text-[11px] flex items-center gap-1">
                        <CreditCard className="w-3 h-3 text-emerald-600" />
                        <span>{language === 'en' ? 'Aadhaar (Front)' : 'आधार (सामने)'}</span>
                      </span>
                      <label className="cursor-pointer flex flex-col items-center justify-center p-2 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-lg bg-white text-center">
                        <Upload className="w-4 h-4 text-emerald-600 mb-0.5" />
                        <span className="text-[10px] text-slate-600 font-medium">{language === 'en' ? 'Upload Front' : 'सामने का भाग'}</span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImageFile(file, 800, 800, 0.7);
                                setNewStuAadhaarFrontPreview(compressed);
                              } catch {
                                const r = new FileReader();
                                r.onloadend = () => setNewStuAadhaarFrontPreview(r.result as string);
                                r.readAsDataURL(file);
                              }
                            }
                          }}
                        />
                      </label>
                      {newStuAadhaarFrontPreview && (
                        <div className="relative w-16 h-10 rounded border mx-auto overflow-hidden shadow-xs">
                          <img src={newStuAadhaarFrontPreview} alt="Front" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setNewStuAadhaarFrontPreview('')}
                            className="absolute top-0.5 right-0.5 p-0.5 bg-red-600 text-white rounded-full"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* 3. Aadhaar Back */}
                    <div className="p-2.5 bg-slate-50 border rounded-xl space-y-1.5">
                      <span className="font-bold text-slate-700 block text-[11px] flex items-center gap-1">
                        <CreditCard className="w-3 h-3 text-emerald-600" />
                        <span>{language === 'en' ? 'Aadhaar (Back)' : 'आधार (पीछे)'}</span>
                      </span>
                      <label className="cursor-pointer flex flex-col items-center justify-center p-2 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-lg bg-white text-center">
                        <Upload className="w-4 h-4 text-emerald-600 mb-0.5" />
                        <span className="text-[10px] text-slate-600 font-medium">{language === 'en' ? 'Upload Back' : 'पीछे का भाग'}</span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImageFile(file, 800, 800, 0.7);
                                setNewStuAadhaarBackPreview(compressed);
                              } catch {
                                const r = new FileReader();
                                r.onloadend = () => setNewStuAadhaarBackPreview(r.result as string);
                                r.readAsDataURL(file);
                              }
                            }
                          }}
                        />
                      </label>
                      {newStuAadhaarBackPreview && (
                        <div className="relative w-16 h-10 rounded border mx-auto overflow-hidden shadow-xs">
                          <img src={newStuAadhaarBackPreview} alt="Back" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setNewStuAadhaarBackPreview('')}
                            className="absolute top-0.5 right-0.5 p-0.5 bg-red-600 text-white rounded-full"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowNewStudentModal(false)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  {language === 'en' ? 'Cancel' : 'रद्द करें'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow cursor-pointer"
                >
                  {language === 'en' ? 'Register Student & Issue ID' : 'छात्र पंजीकृत करें एवं ID जारी करें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          EDIT CANDIDATE APPLICATION MODAL (COMPACT & BALANCED)
      ======================================================== */}
      {editingApp && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-4 sm:p-6 space-y-4 border border-slate-200 my-4 text-xs">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold shadow-2xs shrink-0">
                  <Edit className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-slate-900 leading-tight">
                    {language === 'en' ? 'Edit Application Form' : 'आवेदन फॉर्म संपादन'}
                  </h3>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                    <span className="font-mono font-bold text-red-700">{editingApp.id}</span>
                    <span>•</span>
                    <span className="font-medium text-slate-700">{editingApp.serviceTitleHi}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {/* Print या PDF Option */}
                <button
                  type="button"
                  onClick={() =>
                    setPrintableCandidate({
                      candidate: {
                        ...editingApp,
                        fullName: editAppFullName,
                        fatherOrHusbandName: editAppFather,
                        motherName: editAppMother,
                        dob: editAppDob,
                        gender: editAppGender,
                        mobile: editAppMobile,
                        alternateMobile: editAppAlternateMobile,
                        emergencyContact: editAppEmergencyContact,
                        email: editAppEmail,
                        aadhaarNumber: editAppAadhaarNumber,
                        serviceCategory: editAppCategory,
                        address: editAppAddress,
                        village: editAppVillage,
                        district: editAppDistrict,
                        state: editAppState,
                        pinCode: editAppPinCode,
                        description: editAppDescription,
                        status: editAppStatus,
                        statusRemarks: editAppRemarks,
                        photoUrl: editAppPhotoPreview,
                        aadhaarFrontUrl: editAppAadhaarFrontPreview,
                        aadhaarBackUrl: editAppAadhaarBackPreview,
                      },
                      type: 'application',
                    })
                  }
                  className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-900 rounded-lg font-bold text-[11px] flex items-center gap-1 border border-blue-200 transition-colors cursor-pointer"
                  title={language === 'en' ? 'Print or PDF candidate form' : 'प्रपत्र प्रिंट या PDF निकालें'}
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{language === 'en' ? 'Print/PDF' : 'प्रिंट/PDF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setEditingApp(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                  title={language === 'en' ? 'Close' : 'बंद करें'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Edit Form */}
            <form onSubmit={handleSaveAppEdit} className="space-y-4 text-xs">
              
              {/* Section 1: Candidate Personal Details */}
              <div className="space-y-2.5">
                <span className="font-extrabold text-slate-900 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-blue-700" />
                  <span>1. {language === 'en' ? 'Personal & Contact Details' : 'व्यक्तिगत एवं संपर्क विवरण'}</span>
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                      {language === 'en' ? 'Full Name *' : 'अभ्यर्थी का पूरा नाम *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={editAppFullName}
                      onChange={(e) => setEditAppFullName(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-semibold focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                      {language === 'en' ? 'Father / Husband Name *' : 'पिता / पति का नाम *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={editAppFather}
                      onChange={(e) => setEditAppFather(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                      {language === 'en' ? "Mother's Name *" : 'माता का नाम *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={editAppMother}
                      onChange={(e) => setEditAppMother(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                      {language === 'en' ? 'Date of Birth (DOB) *' : 'जन्मतिथि (DOB) *'}
                    </label>
                    <input
                      type="date"
                      required
                      value={editAppDob}
                      onChange={(e) => setEditAppDob(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                      {language === 'en' ? 'Gender *' : 'लिंग *'}
                    </label>
                    <select
                      value={editAppGender}
                      onChange={(e) => setEditAppGender(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-medium bg-white focus:ring-2 focus:ring-amber-500"
                    >
                      <option value="Male">{language === 'en' ? 'Male (पुरुष)' : 'पुरुष (Male)'}</option>
                      <option value="Female">{language === 'en' ? 'Female (महिला)' : 'महिला (Female)'}</option>
                      <option value="Other">{language === 'en' ? 'Other (अन्य)' : 'अन्य (Other)'}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                      {language === 'en' ? 'Mobile Number *' : 'मोबाइल नंबर *'}
                    </label>
                    <input
                      type="tel"
                      required
                      value={editAppMobile}
                      onChange={(e) => setEditAppMobile(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono font-bold focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                      {language === 'en' ? 'Alternate Mobile' : 'वैकल्पिक मोबाइल'}
                    </label>
                    <input
                      type="tel"
                      value={editAppAlternateMobile}
                      onChange={(e) => setEditAppAlternateMobile(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                      {language === 'en' ? 'Emergency Contact' : 'आपातकालीन संपर्क'}
                    </label>
                    <input
                      type="text"
                      value={editAppEmergencyContact}
                      onChange={(e) => setEditAppEmergencyContact(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                      {language === 'en' ? 'Service Category *' : 'सेवा सहायता वर्ग *'}
                    </label>
                    <select
                      value={editAppCategory}
                      onChange={(e) => setEditAppCategory(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-semibold bg-white focus:ring-2 focus:ring-amber-500"
                    >
                      <option value="orphanage">अनाथ आश्रम (Orphanage Care)</option>
                      <option value="old_age">वृद्ध आश्रम (Senior Citizen Care)</option>
                      <option value="widow">विधवा आश्रम / संबल सहायता (Widow Support)</option>
                      <option value="education">निःशुल्क शिक्षा (Free Education)</option>
                      <option value="medical">निःशुल्क चिकित्सा (Free Medical Care)</option>
                      <option value="social_welfare">सामाजिक कल्याण (Social Welfare)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                      {language === 'en' ? 'Application Status *' : 'आवेदन स्थिति *'}
                    </label>
                    <select
                      value={editAppStatus}
                      onChange={(e) => setEditAppStatus(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-bold text-slate-900 bg-amber-50 focus:ring-2 focus:ring-amber-500"
                    >
                      <option value="Pending">प्रतीक्षारत (Pending)</option>
                      <option value="Under Review">समीक्षाधीन (Under Review)</option>
                      <option value="Approved">स्वीकृत (Approved)</option>
                      <option value="Rejected">अस्वीकृत (Rejected)</option>
                      <option value="Completed">पूर्ण (Completed)</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                      {language === 'en' ? 'Complete Residential Address *' : 'निवास का पूरा पता *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={editAppAddress}
                      onChange={(e) => setEditAppAddress(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                      {language === 'en' ? 'District / Village' : 'जिला / ग्राम'}
                    </label>
                    <input
                      type="text"
                      value={editAppDistrict}
                      onChange={(e) => setEditAppDistrict(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                      {language === 'en' ? 'Need Description' : 'आवश्यकता / विवरण'}
                    </label>
                    <input
                      type="text"
                      value={editAppDescription}
                      onChange={(e) => setEditAppDescription(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Aadhaar Card & Documents (Compact + Collapsible Full View) */}
              <div className="space-y-3 pt-3 border-t border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-slate-900 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-emerald-700" />
                    <span>2. {language === 'en' ? 'Aadhaar & Photo Verification' : 'आधार व फोटो सत्यापन'}</span>
                  </span>

                  <div className="flex items-center gap-2">
                    <span className="text-[10.5px] font-bold text-slate-600">आधार संख्या:</span>
                    <input
                      type="text"
                      value={editAppAadhaarNumber}
                      onChange={(e) => setEditAppAadhaarNumber(e.target.value)}
                      placeholder="XXXX XXXX XXXX"
                      className="px-2 py-0.5 border border-slate-300 rounded-md font-mono font-bold text-xs text-red-700 bg-white"
                    />
                  </div>
                </div>

                {/* Compact Document Previews */}
                <div className="grid grid-cols-3 gap-2.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  {/* Photo Preview */}
                  <div className="bg-white p-2 rounded-lg border border-slate-200 text-center space-y-1">
                    <span className="text-[10px] font-bold text-slate-700 block">
                      {language === 'en' ? 'Photo' : 'फोटो'}
                    </span>
                    {editAppPhotoPreview ? (
                      <div className="relative w-14 h-18 mx-auto rounded overflow-hidden border border-slate-300 shadow-2xs">
                        <img src={editAppPhotoPreview} alt="Photo" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setEditAppPhotoPreview('')}
                          className="absolute top-0.5 right-0.5 p-0.5 bg-red-600 text-white rounded-full cursor-pointer"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full h-18 border border-dashed border-slate-300 rounded cursor-pointer hover:bg-slate-50">
                        <Upload className="w-4 h-4 text-slate-400 mb-0.5" />
                        <span className="text-[9px] text-slate-500">{language === 'en' ? 'Upload' : 'अपलोड'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              try {
                                const compressed = await compressImageFile(f, 600, 600, 0.75);
                                setEditAppPhotoPreview(compressed);
                              } catch {
                                const r = new FileReader();
                                r.onload = (ev) => setEditAppPhotoPreview(ev.target?.result as string);
                                r.readAsDataURL(f);
                              }
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>

                  {/* Aadhaar Front */}
                  <div className="bg-white p-2 rounded-lg border border-slate-200 text-center space-y-1">
                    <span className="text-[10px] font-bold text-slate-700 block">
                      {language === 'en' ? 'Aadhaar (F)' : 'आधार (आगे)'}
                    </span>
                    {editAppAadhaarFrontPreview ? (
                      <div className="relative w-full h-18 rounded overflow-hidden border border-slate-300 shadow-2xs">
                        <img src={editAppAadhaarFrontPreview} alt="Aadhaar Front" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setEditAppAadhaarFrontPreview('')}
                          className="absolute top-0.5 right-0.5 p-0.5 bg-red-600 text-white rounded-full cursor-pointer"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full h-18 border border-dashed border-slate-300 rounded cursor-pointer hover:bg-slate-50">
                        <Upload className="w-4 h-4 text-slate-400 mb-0.5" />
                        <span className="text-[9px] text-slate-500">{language === 'en' ? 'Upload Front' : 'आगे का भाग'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              try {
                                const compressed = await compressImageFile(f, 800, 800, 0.7);
                                setEditAppAadhaarFrontPreview(compressed);
                              } catch {
                                const r = new FileReader();
                                r.onload = (ev) => setEditAppAadhaarFrontPreview(ev.target?.result as string);
                                r.readAsDataURL(f);
                              }
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>

                  {/* Aadhaar Back */}
                  <div className="bg-white p-2 rounded-lg border border-slate-200 text-center space-y-1">
                    <span className="text-[10px] font-bold text-slate-700 block">
                      {language === 'en' ? 'Aadhaar (B)' : 'आधार (पीछे)'}
                    </span>
                    {editAppAadhaarBackPreview ? (
                      <div className="relative w-full h-18 rounded overflow-hidden border border-slate-300 shadow-2xs">
                        <img src={editAppAadhaarBackPreview} alt="Aadhaar Back" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setEditAppAadhaarBackPreview('')}
                          className="absolute top-0.5 right-0.5 p-0.5 bg-red-600 text-white rounded-full cursor-pointer"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full h-18 border border-dashed border-slate-300 rounded cursor-pointer hover:bg-slate-50">
                        <Upload className="w-4 h-4 text-slate-400 mb-0.5" />
                        <span className="text-[9px] text-slate-500">{language === 'en' ? 'Upload Back' : 'पीछे का भाग'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              try {
                                const compressed = await compressImageFile(f, 800, 800, 0.7);
                                setEditAppAadhaarBackPreview(compressed);
                              } catch {
                                const r = new FileReader();
                                r.onload = (ev) => setEditAppAadhaarBackPreview(ev.target?.result as string);
                                r.readAsDataURL(f);
                              }
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Optional Toggle for Full Simulated Aadhaar Card */}
                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAppAadhaarDetail(!showAppAadhaarDetail)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-emerald-700" />
                    <span>
                      {showAppAadhaarDetail
                        ? (language === 'en' ? 'Hide Full Aadhaar View' : 'विस्तृत आधार दृश्य छिपाएं')
                        : (language === 'en' ? 'View / Edit Full Aadhaar Card' : 'विस्तृत आधार कार्ड दृश्य देखें')}
                    </span>
                    {showAppAadhaarDetail ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {/* Full Aadhaar Card View if toggled */}
                {showAppAadhaarDetail && (
                  <div className="pt-2 animate-in fade-in duration-200">
                    <AadhaarCardView
                      fullName={editAppFullName || editingApp.fullName}
                      fatherOrHusbandName={editAppFather}
                      dob={editAppDob}
                      gender={editAppGender}
                      aadhaarNumber={editAppAadhaarNumber}
                      address={editAppAddress}
                      district={editAppDistrict}
                      state={editAppState}
                      pinCode={editAppPinCode}
                      photoUrl={editAppPhotoPreview}
                      aadhaarFrontUrl={editAppAadhaarFrontPreview}
                      aadhaarBackUrl={editAppAadhaarBackPreview}
                      onFrontChange={setEditAppAadhaarFrontPreview}
                      onBackChange={setEditAppAadhaarBackPreview}
                      onReload={handleReloadAppAadhaar}
                      editable={true}
                      language={language}
                    />
                  </div>
                )}
              </div>

              {/* Modal Footer Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingApp(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer font-bold text-xs transition-colors"
                >
                  {language === 'en' ? 'Cancel' : 'रद्द करें'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-md cursor-pointer flex items-center gap-1.5 text-xs transition-all active:scale-95"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>{language === 'en' ? 'Save Changes' : 'बदलाव सुरक्षित करें'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          EDIT STUDENT MODAL (FORM EDIT + CLASSES 1-5 + AADHAAR + PRINT/PDF)
      ======================================================== */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full p-6 sm:p-8 space-y-6 border border-slate-300 my-6">
            
            {/* Modal Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold shadow-xs">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-slate-900">
                    {language === 'en' ? 'Edit Student Record & Enrollment' : 'विद्यार्थी फॉर्म संपादन एवं नामांकन विवरण'}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-bold text-red-700">{editingStudent.registrationNumber}</span>
                    <span>•</span>
                    <span>कक्षा: {editStuClass}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Print या PDF Option */}
                <button
                  type="button"
                  onClick={() =>
                    setPrintableCandidate({
                      candidate: {
                        ...editingStudent,
                        name: editStuName,
                        fatherName: editStuFather,
                        motherName: editStuMother,
                        dob: editStuDob,
                        gender: editStuGender,
                        studentClass: editStuClass,
                        schoolOrInstitute: editStuSchool,
                        mobile: editStuMobile,
                        address: editStuAddress,
                        category: editStuCategory,
                        aadhaarNumber: editStuAadhaarNumber,
                        photoUrl: editStuPhotoPreview,
                        aadhaarFrontUrl: editStuAadhaarFrontPreview,
                        aadhaarBackUrl: editStuAadhaarBackPreview,
                      },
                      type: 'student',
                    })
                  }
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow transition-colors cursor-pointer"
                  title={language === 'en' ? 'Print or PDF student form' : 'विद्यार्थी प्रपत्र प्रिंट या PDF निकालें'}
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{language === 'en' ? 'Print / PDF Form' : 'प्रिंट या PDF फॉर्म'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Edit Form */}
            <form onSubmit={handleSaveStudentEdit} className="space-y-6 text-xs">
              
              {/* Section 1: Academic & Personal Details */}
              <div className="space-y-3">
                <span className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-emerald-700" />
                  <span>1. {language === 'en' ? 'Student Personal & Academic Details' : 'विद्यार्थी व्यक्तिगत एवं शैक्षणिक विवरण'}</span>
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {language === 'en' ? 'Student Full Name *' : 'विद्यार्थी का नाम *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={editStuName}
                      onChange={(e) => setEditStuName(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {language === 'en' ? "Father's Name *" : 'पिता का नाम *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={editStuFather}
                      onChange={(e) => setEditStuFather(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {language === 'en' ? "Mother's Name *" : 'माता का नाम *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={editStuMother}
                      onChange={(e) => setEditStuMother(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {language === 'en' ? 'Class (1st to 5th) *' : 'कक्षा (1 से 5वीं तक) *'}
                    </label>
                    <select
                      value={editStuClass}
                      onChange={(e) => setEditStuClass(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl font-bold text-slate-900 bg-amber-50"
                    >
                      <option value="कक्षा 1">कक्षा 1 (Class 1st)</option>
                      <option value="कक्षा 2">कक्षा 2 (Class 2nd)</option>
                      <option value="कक्षा 3">कक्षा 3 (Class 3rd)</option>
                      <option value="कक्षा 4">कक्षा 4 (Class 4th)</option>
                      <option value="कक्षा 5">कक्षा 5 (Class 5th)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {language === 'en' ? 'Date of Birth *' : 'जन्मतिथि *'}
                    </label>
                    <input
                      type="date"
                      required
                      value={editStuDob}
                      onChange={(e) => setEditStuDob(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {language === 'en' ? 'Gender *' : 'लिंग *'}
                    </label>
                    <select
                      value={editStuGender}
                      onChange={(e) => setEditStuGender(e.target.value as any)}
                      className="w-full px-3 py-2 border rounded-xl font-medium"
                    >
                      <option value="Male">{language === 'en' ? 'Male (पुरुष)' : 'पुरुष (Male)'}</option>
                      <option value="Female">{language === 'en' ? 'Female (महिला)' : 'महिला (Female)'}</option>
                      <option value="Other">{language === 'en' ? 'Other (अन्य)' : 'अन्य (Other)'}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {language === 'en' ? 'Mobile Number *' : 'मोबाइल नंबर *'}
                    </label>
                    <input
                      type="tel"
                      required
                      value={editStuMobile}
                      onChange={(e) => setEditStuMobile(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {language === 'en' ? 'Category *' : 'सामाजिक वर्ग *'}
                    </label>
                    <select
                      value={editStuCategory}
                      onChange={(e) => setEditStuCategory(e.target.value as any)}
                      className="w-full px-3 py-2 border rounded-xl font-semibold"
                    >
                      <option value="General">सामान्य (General)</option>
                      <option value="OBC">पिछड़ा वर्ग (OBC)</option>
                      <option value="EBC">अत्यंत पिछड़ा वर्ग (EBC)</option>
                      <option value="SC">अनुसूचित जाति (SC)</option>
                      <option value="ST">अनुसूचित जनजाति (ST)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {language === 'en' ? 'School / Primary Institute' : 'प्राथमिक विद्यालय का नाम'}
                    </label>
                    <input
                      type="text"
                      value={editStuSchool}
                      onChange={(e) => setEditStuSchool(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block font-bold text-slate-700 mb-1">
                      {language === 'en' ? 'Residential Address' : 'निवास का पता'}
                    </label>
                    <input
                      type="text"
                      value={editStuAddress}
                      onChange={(e) => setEditStuAddress(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Student Aadhaar Card Show & Reload */}
              <div className="space-y-3 pt-3 border-t border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-emerald-700" />
                    <span>2. {language === 'en' ? 'Student Aadhaar Card & Identity' : 'छात्र आधार कार्ड प्रदर्शन एवं सत्यापन'}</span>
                  </span>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-600">आधार संख्या:</span>
                    <input
                      type="text"
                      value={editStuAadhaarNumber}
                      onChange={(e) => setEditStuAadhaarNumber(e.target.value)}
                      placeholder="XXXX XXXX XXXX"
                      className="px-2.5 py-1 border border-slate-300 rounded-lg font-mono font-bold text-xs text-red-700 bg-white"
                    />
                  </div>
                </div>

                {/* Aadhaar Card Viewer & Live Controls */}
                <AadhaarCardView
                  fullName={editStuName || editingStudent.name}
                  fatherOrHusbandName={editStuFather}
                  dob={editStuDob}
                  gender={editStuGender}
                  aadhaarNumber={editStuAadhaarNumber}
                  address={editStuAddress || 'राजगीर, नालंदा, बिहार'}
                  district="नालंदा"
                  state="बिहार"
                  pinCode="803116"
                  photoUrl={editStuPhotoPreview}
                  aadhaarFrontUrl={editStuAadhaarFrontPreview}
                  aadhaarBackUrl={editStuAadhaarBackPreview}
                  onFrontChange={setEditStuAadhaarFrontPreview}
                  onBackChange={setEditStuAadhaarBackPreview}
                  onReload={handleReloadStudentAadhaar}
                  editable={true}
                  language={language}
                />
              </div>

              {/* Modal Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
                <div className="flex items-center gap-2">
                  {/* Print / PDF Option */}
                  <button
                    type="button"
                    onClick={() =>
                      setPrintableCandidate({
                        candidate: {
                          ...editingStudent,
                          name: editStuName,
                          fatherName: editStuFather,
                          motherName: editStuMother,
                          dob: editStuDob,
                          gender: editStuGender,
                          studentClass: editStuClass,
                          schoolOrInstitute: editStuSchool,
                          mobile: editStuMobile,
                          address: editStuAddress,
                          category: editStuCategory,
                          aadhaarNumber: editStuAadhaarNumber,
                          photoUrl: editStuPhotoPreview,
                          aadhaarFrontUrl: editStuAadhaarFrontPreview,
                          aadhaarBackUrl: editStuAadhaarBackPreview,
                        },
                        type: 'student',
                      })
                    }
                    className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-300 font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-blue-700" />
                    <span>{language === 'en' ? 'Print / PDF Form' : 'प्रिंट या PDF फॉर्म देखें'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReloadStudentAadhaar}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    title={language === 'en' ? 'Reload stored Aadhaar' : 'मूल आधार रीलोड करें'}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{language === 'en' ? 'Reload Aadhaar' : 'आधार रीलोड'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingStudent(null)}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer font-bold"
                  >
                    {language === 'en' ? 'Cancel' : 'रद्द करें'}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-md cursor-pointer flex items-center gap-1.5"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>{language === 'en' ? 'Save Changes' : 'बदलाव सुरक्षित करें'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          EDIT VOLUNTEER MODAL
      ======================================================== */}
      {editingVolunteer && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full p-6 sm:p-8 space-y-6 border border-slate-300 my-6">
            {/* Modal Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-800">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-slate-900">
                    {language === 'en' ? 'Edit Volunteer Record' : 'स्वयंसेवक विवरण संपादन'}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-bold text-emerald-800">{editingVolunteer.id}</span>
                    <span>•</span>
                    <span className="font-medium text-slate-700">{editVolPreferredService || 'सेवादार'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    editVolStatus === 'Active' || editVolStatus === 'Approved'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border border-amber-300'
                  }`}
                >
                  {editVolStatus}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingVolunteer(null)}
                  className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Edit Volunteer Form */}
            <form onSubmit={handleSaveVolunteerEdit} className="space-y-6 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {/* Full Name */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Full Name *' : 'स्वयंसेवक का पूरा नाम *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={editVolName}
                    onChange={(e) => setEditVolName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 font-bold"
                  />
                </div>

                {/* Mobile Number */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Mobile Number *' : 'मोबाइल नंबर *'}
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={editVolMobile}
                    onChange={(e) => setEditVolMobile(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-amber-500 font-bold"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Email Address' : 'ईमेल पता'}
                  </label>
                  <input
                    type="email"
                    value={editVolEmail}
                    onChange={(e) => setEditVolEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Age */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Age (Years) *' : 'उम्र (वर्ष) *'}
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={90}
                    required
                    value={editVolAge}
                    onChange={(e) => setEditVolAge(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 font-bold"
                  />
                </div>

                {/* Gender */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Gender *' : 'लिंग *'}
                  </label>
                  <select
                    value={editVolGender}
                    onChange={(e) => setEditVolGender(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold bg-white focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Male">{language === 'en' ? 'Male (पुरुष)' : 'पुरुष'}</option>
                    <option value="Female">{language === 'en' ? 'Female (महिला)' : 'महिला'}</option>
                    <option value="Other">{language === 'en' ? 'Other (अन्य)' : 'अन्य'}</option>
                  </select>
                </div>

                {/* Status */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Status *' : 'स्थिति *'}
                  </label>
                  <select
                    value={editVolStatus}
                    onChange={(e) => setEditVolStatus(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold bg-amber-50 focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Active">{language === 'en' ? 'Active (सक्रिय सेवादार)' : 'सक्रिय'}</option>
                    <option value="Approved">{language === 'en' ? 'Approved (स्वीकृत)' : 'स्वीकृत'}</option>
                    <option value="Pending">{language === 'en' ? 'Pending (प्रतीक्षारत)' : 'प्रतीक्षारत'}</option>
                  </select>
                </div>

                {/* Preferred Service */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Preferred Service *' : 'पसंदीदा सेवा क्षेत्र *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={editVolPreferredService}
                    onChange={(e) => setEditVolPreferredService(e.target.value)}
                    placeholder={language === 'en' ? 'e.g. Free Education, Blood Camp' : 'उदा. अनाथ आश्रम, रक्तदान, निःशुल्क शिक्षा'}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Occupation */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Occupation / Profession *' : 'पेशा / व्यवसाय *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={editVolOccupation}
                    onChange={(e) => setEditVolOccupation(e.target.value)}
                    placeholder={language === 'en' ? 'e.g. Teacher, Student, Social Worker' : 'उदा. शिक्षक, छात्र, सामाजिक कार्यकर्ता'}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Skills */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Skills / Expertise' : 'हुनर / कौशल'}
                  </label>
                  <input
                    type="text"
                    value={editVolSkills}
                    onChange={(e) => setEditVolSkills(e.target.value)}
                    placeholder={language === 'en' ? 'e.g. Teaching, First Aid, IT' : 'उदा. शिक्षण, प्राथमिक उपचार, प्रबंधन'}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Available Time */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Available Time *' : 'उपलब्ध समय *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={editVolAvailableTime}
                    onChange={(e) => setEditVolAvailableTime(e.target.value)}
                    placeholder={language === 'en' ? 'e.g. Weekends, 2 hrs daily' : 'उदा. रविवार, प्रतिदिन 2 घंटे, अवकाश दिवस'}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* District */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'District *' : 'ज़िला *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={editVolDistrict}
                    onChange={(e) => setEditVolDistrict(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 font-bold"
                  />
                </div>

                {/* Aadhaar Number */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Aadhaar Number' : 'आधार संख्या'}
                  </label>
                  <input
                    type="text"
                    maxLength={14}
                    value={editVolAadhaarNumber}
                    onChange={(e) => setEditVolAadhaarNumber(e.target.value)}
                    placeholder="XXXX XXXX XXXX"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Address (Full Width) */}
                <div className="sm:col-span-2 md:col-span-3">
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Complete Residential Address *' : 'स्थायी निवास का पूरा पता *'}
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={editVolAddress}
                    onChange={(e) => setEditVolAddress(e.target.value)}
                    placeholder={language === 'en' ? 'Village/Ward, Post, Block, District' : 'ग्राम/वार्ड, पोस्ट, प्रखंड, ज़िला'}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Photo & Aadhaar Documents Upload */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-emerald-700" />
                  <span>{language === 'en' ? 'Volunteer Photo & Verification Documents' : 'स्वयंसेवक फोटो व पहचान दस्तावेज'}</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Photo Upload */}
                  <div className="p-3 bg-white rounded-xl border border-slate-200 text-center space-y-2">
                    <span className="text-[11px] font-bold text-slate-700 block">
                      {language === 'en' ? 'Passport Size Photo' : 'पासपोर्ट साइज फोटो'}
                    </span>
                    {editVolPhotoPreview ? (
                      <div className="relative w-20 h-24 mx-auto rounded-lg overflow-hidden border border-slate-300 shadow-xs">
                        <img src={editVolPhotoPreview} alt="Preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setEditVolPhotoPreview('')}
                          className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 cursor-pointer shadow-xs"
                          title={language === 'en' ? 'Remove' : 'हटाएं'}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
                        <Upload className="w-5 h-5 text-slate-400 mb-1" />
                        <span className="text-[10px] text-slate-500">{language === 'en' ? 'Upload Photo' : 'फोटो अपलोड'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImageFile(file, 600, 600, 0.75);
                                setEditVolPhotoPreview(compressed);
                              } catch {
                                const r = new FileReader();
                                r.onload = (ev) => setEditVolPhotoPreview(ev.target?.result as string);
                                r.readAsDataURL(file);
                              }
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>

                  {/* Aadhaar Front */}
                  <div className="p-3 bg-white rounded-xl border border-slate-200 text-center space-y-2">
                    <span className="text-[11px] font-bold text-slate-700 block">
                      {language === 'en' ? 'Aadhaar Card (Front)' : 'आधार कार्ड (आगे का भाग)'}
                    </span>
                    {editVolAadhaarFrontPreview ? (
                      <div className="relative w-full h-24 mx-auto rounded-lg overflow-hidden border border-slate-300 shadow-xs">
                        <img src={editVolAadhaarFrontPreview} alt="Aadhaar Front" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setEditVolAadhaarFrontPreview('')}
                          className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 cursor-pointer shadow-xs"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
                        <Upload className="w-5 h-5 text-slate-400 mb-1" />
                        <span className="text-[10px] text-slate-500">{language === 'en' ? 'Upload Front' : 'आगे का भाग अपलोड'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImageFile(file, 800, 800, 0.7);
                                setEditVolAadhaarFrontPreview(compressed);
                              } catch {
                                const r = new FileReader();
                                r.onload = (ev) => setEditVolAadhaarFrontPreview(ev.target?.result as string);
                                r.readAsDataURL(file);
                              }
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>

                  {/* Aadhaar Back */}
                  <div className="p-3 bg-white rounded-xl border border-slate-200 text-center space-y-2">
                    <span className="text-[11px] font-bold text-slate-700 block">
                      {language === 'en' ? 'Aadhaar Card (Back)' : 'आधार कार्ड (पीछे का भाग)'}
                    </span>
                    {editVolAadhaarBackPreview ? (
                      <div className="relative w-full h-24 mx-auto rounded-lg overflow-hidden border border-slate-300 shadow-xs">
                        <img src={editVolAadhaarBackPreview} alt="Aadhaar Back" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setEditVolAadhaarBackPreview('')}
                          className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 cursor-pointer shadow-xs"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
                        <Upload className="w-5 h-5 text-slate-400 mb-1" />
                        <span className="text-[10px] text-slate-500">{language === 'en' ? 'Upload Back' : 'पीछे का भाग अपलोड'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImageFile(file, 800, 800, 0.7);
                                setEditVolAadhaarBackPreview(compressed);
                              } catch {
                                const r = new FileReader();
                                r.onload = (ev) => setEditVolAadhaarBackPreview(ev.target?.result as string);
                                r.readAsDataURL(file);
                              }
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingVolunteer(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer font-bold transition-colors"
                >
                  {language === 'en' ? 'Cancel' : 'रद्द करें'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-md cursor-pointer flex items-center gap-1.5 transition-all active:scale-95"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>{language === 'en' ? 'Save Volunteer Changes' : 'स्वयंसेवक बदलाव सुरक्षित करें'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          EDIT DONATION RECORD MODAL
      ======================================================== */}
      {editingDonation && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-4 sm:p-5 space-y-3.5 border border-slate-200 animate-fadeIn my-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="font-black text-sm sm:text-base text-slate-900 flex items-center gap-1.5">
                  <Edit3 className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    {language === 'en'
                      ? `Edit Donation: ${editingDonation.receiptNumber}`
                      : `दान रिकॉर्ड संशोधन: ${editingDonation.receiptNumber}`}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  {language === 'en'
                    ? 'Modify donor details, transaction amount, and official approval status.'
                    : 'दानदाता विवरण, सहयोग राशि एवं आधिकारिक स्वीकृति स्थिति संशोधित करें।'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingDonation(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDonationEdit} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Donor Name */}
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                    {language === 'en' ? 'Donor Full Name *' : 'दानदाता का पूरा नाम *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={editDonDonorName}
                    onChange={(e) => setEditDonDonorName(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-bold text-xs focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Mobile */}
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                    {language === 'en' ? 'Mobile Number *' : 'मोबाइल नंबर *'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={editDonMobile}
                    onChange={(e) => setEditDonMobile(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono font-bold text-xs focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Amount */}
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                    {language === 'en' ? 'Donation Amount (₹) *' : 'दान राशि (₹) *'}
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1.5 text-slate-400 font-bold text-xs">₹</span>
                    <input
                      type="number"
                      required
                      min="1"
                      value={editDonAmount}
                      onChange={(e) => setEditDonAmount(Number(e.target.value))}
                      className="w-full pl-6 pr-2.5 py-1.5 border border-slate-300 rounded-lg font-mono text-xs font-black text-red-700 focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <span className="text-[10px] text-emerald-700 block mt-0.5 font-semibold">
                    {editDonStatus === 'Approved'
                      ? (language === 'en' ? '✓ Will be counted in total amount' : '✓ कुल स्वीकृत योग में गिनी जाएगी')
                      : (language === 'en' ? '⚠ Not counted until marked Approved' : '⚠ स्वीकृत करने तक योग में नहीं जोड़ी जाएगी')}
                  </span>
                </div>

                {/* Payment Method */}
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                    {language === 'en' ? 'Payment Method' : 'भुगतान माध्यम'}
                  </label>
                  <select
                    value={editDonPaymentMethod}
                    onChange={(e) => setEditDonPaymentMethod(e.target.value as any)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-semibold text-xs focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="UPI">UPI App (PhonePe, GPay, Paytm)</option>
                    <option value="QR Code">Official QR Code</option>
                    <option value="Bank Transfer">Bank Transfer (NEFT/IMPS)</option>
                  </select>
                </div>

                {/* Transaction ID / UTR */}
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                    {language === 'en' ? 'Transaction ID / UTR Ref' : 'ट्रांजेक्शन ID / UTR संख्या'}
                  </label>
                  <input
                    type="text"
                    value={editDonTransactionId}
                    onChange={(e) => setEditDonTransactionId(e.target.value)}
                    placeholder="e.g. 428912389102"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono text-blue-950 font-bold text-xs focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Receipt Number */}
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                    {language === 'en' ? 'Receipt Number' : 'रसीद संख्या'}
                  </label>
                  <input
                    type="text"
                    value={editDonReceiptNumber}
                    onChange={(e) => setEditDonReceiptNumber(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono font-bold text-xs focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Approval Status */}
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-900 mb-1 text-[11px]">
                    {language === 'en' ? 'Official Approval Status *' : 'आधिकारिक स्वीकृति स्थिति *'}
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditDonStatus('Approved')}
                      className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-all ${
                        editDonStatus === 'Approved'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{language === 'en' ? 'Approved (Counted)' : 'स्वीकृत (योग शामिल)'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditDonStatus('Pending')}
                      className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-all ${
                        editDonStatus === 'Pending'
                          ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                          : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                      }`}
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{language === 'en' ? 'Pending' : 'लंबित (समीक्षा)'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditDonStatus('Rejected')}
                      className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-all ${
                        editDonStatus === 'Rejected'
                          ? 'bg-red-600 text-white border-red-600 shadow-sm'
                          : 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100'
                      }`}
                    >
                      <X className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{language === 'en' ? 'Rejected' : 'अस्वीकृत'}</span>
                    </button>
                  </div>
                </div>

                {/* Remarks */}
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                    {language === 'en' ? 'Approval Remarks / Office Note' : 'कार्यालय टिप्पणी / स्वीकृति विवरण'}
                  </label>
                  <input
                    type="text"
                    value={editDonRemarks}
                    onChange={(e) => setEditDonRemarks(e.target.value)}
                    placeholder={language === 'en' ? 'e.g. Verified with bank statement...' : 'उदा. बैंक खाते में प्राप्त राशि का सत्यापन किया गया...'}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingDonation(null)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer font-bold"
                >
                  {language === 'en' ? 'Cancel' : 'रद्द करें'}
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg shadow-sm cursor-pointer flex items-center gap-1.5 transition-all active:scale-95"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{language === 'en' ? 'Save Changes' : 'बदलाव सुरक्षित करें'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          ADD MANUAL DONATION MODAL
      ======================================================== */}
      {showAddDonationModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 sm:p-7 space-y-5 border border-slate-200 animate-fadeIn my-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-base sm:text-lg text-slate-900 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-red-600" />
                  <span>{language === 'en' ? 'Record New Donation' : 'नया दान दर्ज करें'}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  {language === 'en'
                    ? 'Record offline donations, cash contributions, or manual entries.'
                    : 'ऑफ़लाइन, नकद अथवा बैंक ट्रांसफर द्वारा प्राप्त दान दर्ज करें।'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddDonationModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateManualDonation} className="space-y-4 text-xs">
              <div className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Donor Full Name *' : 'दानदाता का पूरा नाम *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newDonDonorName}
                    onChange={(e) => setNewDonDonorName(e.target.value)}
                    placeholder="उदा. रमेश कुमार"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {language === 'en' ? 'Mobile Number *' : 'मोबाइल नंबर *'}
                    </label>
                    <input
                      type="tel"
                      required
                      value={newDonMobile}
                      onChange={(e) => setNewDonMobile(e.target.value)}
                      placeholder="98XXXXXXXX"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono font-bold focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {language === 'en' ? 'Donation Amount (₹) *' : 'दान राशि (₹) *'}
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={newDonAmount}
                      onChange={(e) => setNewDonAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono text-sm font-black text-red-700 focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {language === 'en' ? 'Payment Method' : 'भुगतान माध्यम'}
                    </label>
                    <select
                      value={newDonPaymentMethod}
                      onChange={(e) => setNewDonPaymentMethod(e.target.value as any)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl font-semibold"
                    >
                      <option value="UPI">UPI App</option>
                      <option value="QR Code">QR Code</option>
                      <option value="Bank Transfer">Bank Transfer / Cash</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {language === 'en' ? 'Transaction ID / Receipt Ref' : 'ट्रांजेक्शन ID / रसीद Ref'}
                    </label>
                    <input
                      type="text"
                      value={newDonTransactionId}
                      onChange={(e) => setNewDonTransactionId(e.target.value)}
                      placeholder="e.g. CASH-101 / UTR"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Initial Status' : 'स्वीकृति स्थिति'}
                  </label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-1.5 cursor-pointer font-bold text-emerald-800">
                      <input
                        type="radio"
                        name="manualStatus"
                        checked={newDonStatus === 'Approved'}
                        onChange={() => setNewDonStatus('Approved')}
                      />
                      <span>{language === 'en' ? 'Approved (Count in Total)' : 'स्वीकृत (योग में जोड़ें)'}</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer font-bold text-amber-800">
                      <input
                        type="radio"
                        name="manualStatus"
                        checked={newDonStatus === 'Pending'}
                        onChange={() => setNewDonStatus('Pending')}
                      />
                      <span>{language === 'en' ? 'Pending' : 'लंबित'}</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'en' ? 'Purpose / Remarks' : 'उद्देश्य / टिप्पणी'}
                  </label>
                  <input
                    type="text"
                    value={newDonRemarks}
                    onChange={(e) => setNewDonRemarks(e.target.value)}
                    placeholder={language === 'en' ? 'e.g. For Orphanage Care, Annadanam...' : 'उदा. अनाथ आश्रम सेवा, भोजन सहयोग...'}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddDonationModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer font-bold"
                >
                  {language === 'en' ? 'Cancel' : 'रद्द करें'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{language === 'en' ? 'Save & Record' : 'दर्ज करें'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          VIEW DONATION COMPLETE DETAILS MODAL (PHASE 8 REQUIREMENT)
      ======================================================== */}
      {viewingDonationDetail && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-slate-900 font-extrabold text-base">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <span>
                  {language === 'en'
                    ? 'Complete Donation & Payment Details'
                    : 'दान एवं भुगतान का संपूर्ण विवरण'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewingDonationDetail(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-2.5">
              <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                <span className="text-slate-500 font-semibold">
                  {language === 'en' ? 'Receipt Number:' : 'रसीद संख्या:'}
                </span>
                <span className="font-mono font-black text-blue-900 text-sm">
                  {viewingDonationDetail.receiptNumber}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-semibold">
                  {language === 'en' ? 'Donor Full Name:' : 'दानदाता का नाम:'}
                </span>
                <strong className="text-slate-900">{viewingDonationDetail.donorName}</strong>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-semibold">
                  {language === 'en' ? 'Mobile Number:' : 'मोबाइल नंबर:'}
                </span>
                <span className="font-mono text-slate-800 font-bold">{viewingDonationDetail.mobile}</span>
              </div>

              {viewingDonationDetail.email && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-semibold">
                    {language === 'en' ? 'Email Address:' : 'ईमेल पता:'}
                  </span>
                  <span className="text-slate-800">{viewingDonationDetail.email}</span>
                </div>
              )}

              {viewingDonationDetail.address && (
                <div className="flex justify-between items-start">
                  <span className="text-slate-500 font-semibold">
                    {language === 'en' ? 'Full Postal Address:' : 'डाक पता:'}
                  </span>
                  <span className="text-slate-800 text-right max-w-[280px]">
                    {viewingDonationDetail.address}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-semibold">
                  {language === 'en' ? 'Donation Amount:' : 'दान राशि:'}
                </span>
                <span className="text-emerald-700 font-black text-base font-mono">
                  ₹{Number(viewingDonationDetail.amount || 0).toLocaleString('en-IN')} /-
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-semibold">
                  {language === 'en' ? 'Donation Purpose:' : 'दान का उद्देश्य:'}
                </span>
                <span className="text-slate-800 font-medium text-right max-w-[280px]">
                  {viewingDonationDetail.message || 'General Donation'}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-semibold">
                  {language === 'en' ? 'Payment Gateway:' : 'भुगतान गेटवे:'}
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-700" />
                  <span>{viewingDonationDetail.paymentGateway === 'razorpay' ? 'Razorpay Online' : 'Manual Transfer'}</span>
                </span>
              </div>

              {viewingDonationDetail.razorpayOrderId && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-semibold">
                    {language === 'en' ? 'Razorpay Order ID:' : 'रेजरपे ऑर्डर ID:'}
                  </span>
                  <span className="font-mono text-slate-800 select-all font-medium">
                    {viewingDonationDetail.razorpayOrderId}
                  </span>
                </div>
              )}

              {(viewingDonationDetail.razorpayPaymentId || viewingDonationDetail.transactionId) && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-semibold">
                    {language === 'en' ? 'Payment ID / UTR:' : 'पेमेंट आईडी / UTR:'}
                  </span>
                  <span className="font-mono text-slate-800 font-bold select-all">
                    {viewingDonationDetail.razorpayPaymentId || viewingDonationDetail.transactionId}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-semibold">
                  {language === 'en' ? 'Payment Status:' : 'भुगतान स्थिति:'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    viewingDonationDetail.status === 'Approved'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : viewingDonationDetail.status === 'Rejected'
                      ? 'bg-red-100 text-red-800 border border-red-300'
                      : 'bg-amber-100 text-amber-800 border border-amber-300'
                  }`}
                >
                  {viewingDonationDetail.status === 'Approved' ? (
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                  ) : viewingDonationDetail.status === 'Rejected' ? (
                    <X className="w-3.5 h-3.5 text-red-600" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                  )}
                  <span>{viewingDonationDetail.status || 'Pending'}</span>
                </span>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                <span className="text-slate-500 font-semibold">
                  {language === 'en' ? 'Date & Time:' : 'दिनांक एवं समय:'}
                </span>
                <span className="text-slate-700">
                  {new Date(viewingDonationDetail.donatedAt || Date.now()).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setViewingDonationDetail(null)}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer font-bold text-xs"
              >
                {language === 'en' ? 'Close' : 'बंद करें'}
              </button>
              {viewingDonationDetail.status === 'Approved' && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveReceipt({ type: 'donation', data: viewingDonationDetail });
                    setViewingDonationDetail(null);
                  }}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow cursor-pointer flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-amber-300" />
                  <span>{language === 'en' ? 'Download Official Receipt' : 'आधिकारिक रसीद डाउनलोड करें'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          PRINTABLE CANDIDATE DOSSIER MODAL (PRINT & SAVE AS PDF)
      ======================================================== */}
      {printableCandidate && (
        <PrintableCandidateForm
          candidate={printableCandidate.candidate}
          type={printableCandidate.type}
          onClose={() => setPrintableCandidate(null)}
          language={language}
        />
      )}

      {/* Status SMS & Direct Download Link Notification Modal */}
      <StatusSmsModal
        notification={smsNotification}
        language={language}
        onClose={() => setSmsNotification(null)}
      />

    </div>
  );
};
