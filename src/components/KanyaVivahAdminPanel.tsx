import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTrust } from '../context/TrustContext';
import { ApplicationStatus, KanyaVivahDocs, ServiceApplication } from '../types';
import { SupabaseService } from '../lib/supabaseService';
import {
  PrintableKanyaVivahForm,
  KANYA_VIVAH_ASSISTANCE_OPTIONS,
  KANYA_VIVAH_DOCUMENT_ITEMS,
} from './PrintableKanyaVivahForm';
import { PrintableKanyaVivahGiftCard } from './PrintableKanyaVivahGiftCard';
import { compressImageFile } from '../utils/imageCompressor';
import {
  downloadKanyaVivahGiftCardPdf,
  downloadKanyaVivahGiftCardPng,
  printKanyaVivahFormDirect,
  printKanyaVivahGiftCardDirect,
} from '../utils/idCardHelper';
import {
  Heart,
  Search,
  RefreshCw,
  Download,
  Eye,
  Printer,
  Trash2,
  X,
  CheckCircle,
  Clock,
  AlertCircle,
  Save,
  Loader2,
  FileText,
  Calendar,
  Phone,
  ShieldCheck,
  Gift,
  IndianRupee,
  Image as ImageIcon,
  Pencil,
  Upload,
} from 'lucide-react';

function calculateAgeFromDobAdmin(dobStr: string): string {
  if (!dobStr) return '';
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return '';
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age >= 0 ? String(age) : '';
}

interface KanyaVivahAdminPanelProps {
  initialEditAppId?: string | null;
  onInitialEditConsumed?: () => void;
}

export const KanyaVivahAdminPanel: React.FC<KanyaVivahAdminPanelProps> = ({
  initialEditAppId,
  onInitialEditConsumed,
}) => {
  const {
    applications,
    settings,
    language,
    updateKanyaVivahReview,
    updateKanyaVivahDetails,
    deleteApplication,
    refreshApplications,
  } = useTrust();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [refreshing, setRefreshing] = useState(false);

  // View / Office Review modal state
  const [selectedApp, setSelectedApp] = useState<ServiceApplication | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [modalView, setModalView] = useState<'review' | 'edit-form' | 'form-print' | 'gift-card'>('review');
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);
  const [exportActionBusy, setExportActionBusy] = useState<'print' | 'png' | 'pdf' | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [includeDocsOnPrint, setIncludeDocsOnPrint] = useState(true);
  const printableFormRef = useRef<HTMLDivElement | null>(null);
  const printableGiftCardRef = useRef<HTMLDivElement | null>(null);

  const waitForNextPaint = () =>
    new Promise<void>((resolve) => {
      requestAnimationFrame(() => setTimeout(resolve, 160));
    });

  const handlePrintFormClick = async () => {
    if (!selectedApp || exportActionBusy) return;
    setExportNotice(null);
    setExportActionBusy('print');
    try {
      if (modalView !== 'form-print') {
        setModalView('form-print');
        await waitForNextPaint();
      }
      let appToPrint = selectedApp;
      if (!appToPrint.kanyaVivahDocs || loadingDetails) {
        try {
          const full = await SupabaseService.fetchApplicationDetails(appToPrint.id);
          if (full) {
            appToPrint = {
              ...appToPrint,
              photoUrl: full.photoUrl || appToPrint.photoUrl,
              kanyaVivah: full.kanyaVivah || appToPrint.kanyaVivah,
              kanyaVivahDocs: full.kanyaVivahDocs || appToPrint.kanyaVivahDocs,
            };
            setSelectedApp(appToPrint);
          }
        } catch {
          // use current selectedApp
        }
      }
      const res = await printKanyaVivahFormDirect(
        appToPrint,
        settings.logoUrl,
        includeDocsOnPrint,
        printableFormRef.current
      );
      if (res.mode === 'pdf') {
        setExportNotice('प्रिंट विंडो ब्लॉक होने के कारण PDF फाइल डाउनलोड कर दी गई है।');
      }
    } finally {
      setExportActionBusy(null);
    }
  };

  const handlePrintGiftCardClick = async () => {
    if (!selectedApp || exportActionBusy) return;
    setExportNotice(null);
    setExportActionBusy('print');
    try {
      if (modalView !== 'gift-card') {
        setModalView('gift-card');
        await waitForNextPaint();
      }
      const amt = Number(selectedApp.kanyaVivah?.officeApprovedAmount || 0);
      const res = await printKanyaVivahGiftCardDirect(
        selectedApp,
        amt,
        settings.logoUrl,
        settings.chairpersonName
      );
      if (res.mode === 'pdf') {
        setExportNotice('प्रिंट विंडो ब्लॉक होने के कारण गिफ्ट कार्ड PDF डाउनलोड कर दिया गया है।');
      }
    } finally {
      setExportActionBusy(null);
    }
  };

  const handleDownloadGiftCardPng = async () => {
    if (!selectedApp || exportActionBusy) return;
    setExportNotice(null);
    setExportActionBusy('png');
    try {
      if (modalView !== 'gift-card') {
        setModalView('gift-card');
        await waitForNextPaint();
      }
      const amt = Number(selectedApp.kanyaVivah?.officeApprovedAmount || 0);
      const ok = await downloadKanyaVivahGiftCardPng(
        selectedApp,
        amt,
        settings.logoUrl,
        settings.chairpersonName
      );
      setExportNotice(
        ok
          ? 'गिफ्ट कार्ड PNG इमेज सफलतापूर्वक डाउनलोड हो गई है!'
          : 'PNG डाउनलोड में समस्या आई। कृपया पुनः प्रयास करें।'
      );
    } finally {
      setExportActionBusy(null);
    }
  };

  const handleDownloadGiftCardPdf = async () => {
    if (!selectedApp || exportActionBusy) return;
    setExportNotice(null);
    setExportActionBusy('pdf');
    try {
      if (modalView !== 'gift-card') {
        setModalView('gift-card');
        await waitForNextPaint();
      }
      const amt = Number(selectedApp.kanyaVivah?.officeApprovedAmount || 0);
      const ok = await downloadKanyaVivahGiftCardPdf(
        selectedApp,
        amt,
        settings.logoUrl,
        settings.chairpersonName
      );
      setExportNotice(
        ok
          ? 'गिफ्ट कार्ड PDF सफलतापूर्वक डाउनलोड हो गया है!'
          : 'PDF डाउनलोड में समस्या आई। कृपया पुनः प्रयास करें।'
      );
    } finally {
      setExportActionBusy(null);
    }
  };

  // Office Use Editable Fields
  const [editStatus, setEditStatus] = useState<ApplicationStatus>('Pending');
  const [editVerifierNotes, setEditVerifierNotes] = useState('');
  const [editApprovedAssistance, setEditApprovedAssistance] = useState('');
  const [editApprovedAmount, setEditApprovedAmount] = useState('');
  const [savingReview, setSavingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Full Filled Application Form Edit State
  const [formEditData, setFormEditData] = useState({
    applicationDate: '',
    fullName: '',
    fatherOrHusbandName: '',
    mobile: '',
    aadhaarNumber: '',
    address: '',
    village: '',
    district: '',
    state: 'बिहार',
    pinCode: '',
    occupation: '',
    annualIncome: '',
    brideName: '',
    brideAadhaar: '',
    brideDob: '',
    brideAge: '',
    groomName: '',
    groomDob: '',
    groomAge: '',
    groomFatherName: '',
    weddingDate: '',
    groomAddress: '',
    weddingVenue: '',
    assistanceTypes: [] as string[],
    documentChecklist: {
      brideGroomId: false,
      applicantIncomeRation: false,
      weddingCardOrCertificate: false,
      bankPassbook: false,
    },
    applicantSignatureText: '',
  });
  const [savingFormEdit, setSavingFormEdit] = useState(false);
  const [formEditFeedback, setFormEditFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [editDocs, setEditDocs] = useState<KanyaVivahDocs>({});
  const [docsModified, setDocsModified] = useState(false);
  const [uploadingEditDocKey, setUploadingEditDocKey] = useState<string | null>(null);

  const hydrateFormEditState = (app: ServiceApplication) => {
    const kv = app.kanyaVivah;
    setFormEditData({
      applicationDate: kv?.applicationDate || (app.submittedAt ? app.submittedAt.split('T')[0] : ''),
      fullName: app.fullName || '',
      fatherOrHusbandName: app.fatherOrHusbandName || '',
      mobile: app.mobile || '',
      aadhaarNumber: app.aadhaarNumber || '',
      address: app.address || '',
      village: app.village || '',
      district: app.district || 'नालंदा',
      state: app.state || 'बिहार',
      pinCode: app.pinCode || '',
      occupation: kv?.occupation || '',
      annualIncome: kv?.annualIncome || '',
      brideName: kv?.brideName || '',
      brideAadhaar: kv?.brideAadhaar || '',
      brideDob: kv?.brideDob || '',
      brideAge: kv?.brideAge || '',
      groomName: kv?.groomName || '',
      groomDob: kv?.groomDob || '',
      groomAge: kv?.groomAge || '',
      groomFatherName: kv?.groomFatherName || '',
      weddingDate: kv?.weddingDate || '',
      groomAddress: kv?.groomAddress || '',
      weddingVenue: kv?.weddingVenue || '',
      assistanceTypes: Array.isArray(kv?.assistanceTypes) ? [...kv.assistanceTypes] : [],
      documentChecklist: {
        brideGroomId: Boolean(kv?.documentChecklist?.brideGroomId),
        applicantIncomeRation: Boolean(kv?.documentChecklist?.applicantIncomeRation),
        weddingCardOrCertificate: Boolean(kv?.documentChecklist?.weddingCardOrCertificate),
        bankPassbook: Boolean(kv?.documentChecklist?.bankPassbook),
      },
      applicantSignatureText: kv?.applicantSignatureText || app.fullName || '',
    });
    setEditDocs(app.kanyaVivahDocs ? { ...app.kanyaVivahDocs } : {});
    setDocsModified(false);
    setFormEditFeedback(null);
  };

  const handleEditDocUpload = async (
    docKey: keyof KanyaVivahDocs,
    e: React.ChangeEvent<HTMLInputElement>,
    checklistKey?: keyof typeof formEditData.documentChecklist
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormEditFeedback({
        type: 'error',
        text: 'कृपया दस्तावेज़ / हस्ताक्षर के लिए केवल फोटो (JPG/PNG) चुनें।',
      });
      return;
    }
    setUploadingEditDocKey(docKey);
    setFormEditFeedback(null);
    try {
      const compressed = await compressImageFile(file, 800, 600, 0.72, 75 * 1024);
      if (compressed) {
        setEditDocs((prev) => ({ ...prev, [docKey]: compressed }));
        setDocsModified(true);
        if (checklistKey) {
          setFormEditData((prev) => ({
            ...prev,
            documentChecklist: { ...prev.documentChecklist, [checklistKey]: true },
          }));
        }
      }
    } catch {
      setFormEditFeedback({
        type: 'error',
        text: 'फोटो अपलोड करने में समस्या आई। कृपया पुनः प्रयास करें।',
      });
    } finally {
      setUploadingEditDocKey(null);
      e.target.value = '';
    }
  };

  const handleRemoveEditDoc = (docKey: keyof KanyaVivahDocs) => {
    setEditDocs((prev) => {
      const next = { ...prev };
      delete next[docKey];
      return next;
    });
    setDocsModified(true);
  };

  // Safe Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<ServiceApplication | null>(null);

  const kanyaVivahApps = useMemo(
    () => applications.filter((a) => a.serviceCategory === 'kanya_vivah'),
    [applications]
  );

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return kanyaVivahApps.filter((app) => {
      if (statusFilter !== 'all' && app.status !== statusFilter) return false;
      if (!q) return true;
      const kv = app.kanyaVivah;
      return (
        app.id.toLowerCase().includes(q) ||
        (app.fullName || '').toLowerCase().includes(q) ||
        (app.mobile || '').includes(q) ||
        (kv?.brideName || '').toLowerCase().includes(q) ||
        (kv?.groomName || '').toLowerCase().includes(q) ||
        (kv?.weddingVenue || '').toLowerCase().includes(q)
      );
    });
  }, [kanyaVivahApps, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    return {
      total: kanyaVivahApps.length,
      pending: kanyaVivahApps.filter((a) => a.status === 'Pending').length,
      underReview: kanyaVivahApps.filter((a) => a.status === 'Under Review').length,
      approved: kanyaVivahApps.filter((a) => a.status === 'Approved').length,
      completed: kanyaVivahApps.filter((a) => a.status === 'Completed').length,
      rejected: kanyaVivahApps.filter((a) => a.status === 'Rejected').length,
    };
  }, [kanyaVivahApps]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshApplications();
    } finally {
      setRefreshing(false);
    }
  };

  const openAppModal = async (
    app: ServiceApplication,
    initialView: 'review' | 'edit-form' | 'form-print' | 'gift-card' = 'review'
  ) => {
    setSelectedApp(app);
    setModalView(initialView);
    setEditStatus(app.status);
    setEditVerifierNotes(app.kanyaVivah?.officeVerifierNotes || app.statusRemarks || '');
    setEditApprovedAssistance(app.kanyaVivah?.officeApprovedAssistance || '');
    setEditApprovedAmount(
      app.kanyaVivah?.officeApprovedAmount ? String(app.kanyaVivah.officeApprovedAmount) : ''
    );
    hydrateFormEditState(app);
    setReviewFeedback(null);
    setExportNotice(null);
    setLoadingDetails(true);
    try {
      const full = await SupabaseService.fetchApplicationDetails(app.id);
      if (full) {
        const merged: ServiceApplication = {
          ...app,
          photoUrl: full.photoUrl || app.photoUrl,
          kanyaVivah: full.kanyaVivah || app.kanyaVivah,
          kanyaVivahDocs: full.kanyaVivahDocs || app.kanyaVivahDocs,
        };
        setSelectedApp(merged);
        setEditVerifierNotes(merged.kanyaVivah?.officeVerifierNotes || merged.statusRemarks || '');
        setEditApprovedAssistance(merged.kanyaVivah?.officeApprovedAssistance || '');
        setEditApprovedAmount(
          merged.kanyaVivah?.officeApprovedAmount ? String(merged.kanyaVivah.officeApprovedAmount) : ''
        );
        hydrateFormEditState(merged);
      }
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleSaveFormEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp || savingFormEdit) return;

    if (!formEditData.fullName.trim() || !formEditData.brideName.trim() || !formEditData.groomName.trim()) {
      setFormEditFeedback({
        type: 'error',
        text: 'कृपया आवेदक का नाम, वधू (कन्या) का नाम और वर का नाम अनिवार्य रूप से भरें।',
      });
      return;
    }

    setSavingFormEdit(true);
    setFormEditFeedback(null);
    try {
      const kvUpdate = {
        applicationDate: formEditData.applicationDate.trim(),
        occupation: formEditData.occupation.trim(),
        annualIncome: formEditData.annualIncome.trim(),
        brideName: formEditData.brideName.trim(),
        brideAadhaar: formEditData.brideAadhaar.trim(),
        brideDob: formEditData.brideDob.trim(),
        brideAge: formEditData.brideAge.trim(),
        groomName: formEditData.groomName.trim(),
        groomDob: formEditData.groomDob.trim(),
        groomAge: formEditData.groomAge.trim(),
        groomFatherName: formEditData.groomFatherName.trim(),
        weddingDate: formEditData.weddingDate.trim(),
        groomAddress: formEditData.groomAddress.trim(),
        weddingVenue: formEditData.weddingVenue.trim(),
        assistanceTypes: formEditData.assistanceTypes,
        documentChecklist: formEditData.documentChecklist,
        applicantSignatureText: formEditData.applicantSignatureText.trim() || formEditData.fullName.trim(),
      };

      const cleanDocs: KanyaVivahDocs = {};
      (Object.keys(editDocs) as Array<keyof KanyaVivahDocs>).forEach((k) => {
        if (editDocs[k]) cleanDocs[k] = editDocs[k];
      });
      const updatedDescription = `वधू: ${formEditData.brideName.trim()} (${formEditData.brideAge.trim() || '—'} वर्ष) | वर: ${formEditData.groomName.trim()} (${formEditData.groomAge.trim() || '—'} वर्ष) | विवाह तिथि: ${formEditData.weddingDate.trim() || '—'} | सहायता: ${formEditData.assistanceTypes.join(', ')}`;

      const res = await updateKanyaVivahDetails(selectedApp.id, {
        fullName: formEditData.fullName.trim(),
        fatherOrHusbandName: formEditData.fatherOrHusbandName.trim(),
        mobile: formEditData.mobile.trim(),
        aadhaarNumber: formEditData.aadhaarNumber.trim(),
        address: formEditData.address.trim(),
        village: formEditData.village.trim(),
        district: formEditData.district.trim(),
        state: formEditData.state.trim() || 'बिहार',
        pinCode: formEditData.pinCode.trim(),
        description: updatedDescription,
        kanyaVivah: kvUpdate,
        ...(docsModified ? { kanyaVivahDocs: cleanDocs } : {}),
      });

      setSelectedApp((prev) =>
        prev
          ? {
              ...prev,
              fullName: formEditData.fullName.trim(),
              fatherOrHusbandName: formEditData.fatherOrHusbandName.trim(),
              mobile: formEditData.mobile.trim(),
              aadhaarNumber: formEditData.aadhaarNumber.trim(),
              address: formEditData.address.trim(),
              village: formEditData.village.trim(),
              district: formEditData.district.trim(),
              state: formEditData.state.trim() || 'बिहार',
              pinCode: formEditData.pinCode.trim(),
              description: updatedDescription,
              kanyaVivah: {
                ...(prev.kanyaVivah || {
                  declarationAccepted: true,
                }),
                ...kvUpdate,
                declarationAccepted: prev.kanyaVivah?.declarationAccepted ?? true,
              },
              ...(docsModified ? { kanyaVivahDocs: cleanDocs } : {}),
            }
          : null
      );

      setReviewFeedback({
        type: 'success',
        text: res.success
          ? 'आवेदन फॉर्म और दस्तावेज़ का विवरण सफलतापूर्वक अपडेट एवं सेव कर दिया गया है!'
          : 'विवरण स्थानीय रूप से अपडेट हो गया है (Supabase सिंक की जांच करें)।',
      });
      setModalView('review');
    } finally {
      setSavingFormEdit(false);
    }
  };

  useEffect(() => {
    if (!initialEditAppId) return;
    const match = kanyaVivahApps.find((a) => a.id === initialEditAppId);
    if (match) {
      openAppModal(match, 'edit-form');
      onInitialEditConsumed?.();
    }
  }, [initialEditAppId, kanyaVivahApps]);

  const handleSaveOfficeReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp || savingReview) return;

    const parsedAmount = editApprovedAmount.trim() ? Number(editApprovedAmount) : 0;
    if (Number.isNaN(parsedAmount) || parsedAmount < 0) {
      setReviewFeedback({
        type: 'error',
        text: 'कृपया स्वीकृत राशि के लिए एक मान्य संख्या (₹) दर्ज करें।',
      });
      return;
    }

    if ((editStatus === 'Approved' || editStatus === 'Completed') && parsedAmount <= 0) {
      setReviewFeedback({
        type: 'error',
        text: 'आवेदन स्वीकृत (Approved) करने के लिए कृपया स्वीकृत सहायता राशि (₹) दर्ज करें ताकि गिफ्ट कार्ड तैयार हो सके।',
      });
      return;
    }

    setSavingReview(true);
    setReviewFeedback(null);
    try {
      const res = await updateKanyaVivahReview(selectedApp.id, {
        status: editStatus,
        statusRemarks: editVerifierNotes.trim(),
        officeVerifierNotes: editVerifierNotes.trim(),
        officeApprovedAssistance: editApprovedAssistance.trim(),
        officeApprovedAmount: parsedAmount,
        officeVerifiedBy: settings.chairpersonName || 'Trust Admin',
      });
      if (res.success) {
        const nowIso = new Date().toISOString();
        setSelectedApp((prev) =>
          prev
            ? {
                ...prev,
                status: editStatus,
                statusRemarks: editVerifierNotes.trim(),
                reviewedAt: nowIso,
                kanyaVivah: prev.kanyaVivah
                  ? {
                      ...prev.kanyaVivah,
                      officeVerifierNotes: editVerifierNotes.trim(),
                      officeApprovedAssistance: editApprovedAssistance.trim(),
                      officeApprovedAmount: parsedAmount,
                      officeVerifiedAt: nowIso,
                    }
                  : prev.kanyaVivah,
              }
            : null
        );
        setReviewFeedback({
          type: 'success',
          text:
            (editStatus === 'Approved' || editStatus === 'Completed') && parsedAmount > 0
              ? `स्वीकृति एवं ₹${parsedAmount.toLocaleString('en-IN')} राशि सफलतापूर्वक सेव हो गई! अब आप गिफ्ट कार्ड प्रिंट कर सकते हैं।`
              : 'कार्यालय सत्यापन एवं स्थिति Supabase रिकॉर्ड में सफलतापूर्वक सेव हो गई।',
        });
      } else {
        setReviewFeedback({
          type: 'error',
          text: res.error || 'डेटा सेव करने में त्रुटि आई। कृपया पुनः प्रयास करें।',
        });
      }
    } finally {
      setSavingReview(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Application ID',
      'Application Date',
      'Applicant Name',
      'Father/Husband Name',
      'Mobile',
      'Applicant Aadhaar',
      'Annual Income',
      'Occupation',
      'Address',
      'Bride Name',
      'Bride Aadhaar',
      'Bride DOB',
      'Bride Age',
      'Groom Name',
      'Groom Age',
      'Groom Father Name',
      'Wedding Date',
      'Groom Address',
      'Wedding Venue',
      'Assistance Requested',
      'Status',
      'Approved Amount (INR)',
      'Verifier Notes',
      'Approved Assistance',
    ];

    const escapeCsv = (val: unknown) => {
      const s = String(val ?? '');
      return `"${s.replace(/"/g, '""')}"`;
    };

    const rows = filteredApps.map((app) => {
      const kv = app.kanyaVivah;
      return [
        app.id,
        kv?.applicationDate || app.submittedAt?.slice(0, 10) || '',
        app.fullName,
        app.fatherOrHusbandName,
        app.mobile,
        app.aadhaarNumber || '',
        kv?.annualIncome || '',
        kv?.occupation || '',
        app.address,
        kv?.brideName || '',
        kv?.brideAadhaar || '',
        kv?.brideDob || '',
        kv?.brideAge || '',
        kv?.groomName || '',
        kv?.groomAge || '',
        kv?.groomFatherName || '',
        kv?.weddingDate || '',
        kv?.groomAddress || '',
        kv?.weddingVenue || '',
        (kv?.assistanceTypes || []).join(' | '),
        app.status,
        kv?.officeApprovedAmount || '',
        kv?.officeVerifierNotes || app.statusRemarks || '',
        kv?.officeApprovedAssistance || '',
      ]
        .map(escapeCsv)
        .join(',');
    });

    const csv = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kanya-vivah-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status: ApplicationStatus) => {
    switch (status) {
      case 'Approved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle className="w-3 h-3" /> स्वीकृत (Approved)
          </span>
        );
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
            <CheckCircle className="w-3 h-3" /> पूर्ण (Completed)
          </span>
        );
      case 'Under Review':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
            <Clock className="w-3 h-3" /> समीक्षाधीन
          </span>
        );
      case 'Rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800 border border-red-300">
            <AlertCircle className="w-3 h-3" /> अस्वीकृत
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
            <Clock className="w-3 h-3" /> लंबित (Pending)
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-rose-900 via-red-800 to-rose-900 text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md no-print">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <Heart className="w-6 h-6 text-amber-300 fill-amber-300" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black">
              {language === 'en'
                ? 'Kanya Vivah Assistance Applications'
                : 'कन्या विवाह सहायता आवेदन प्रबंधन'}
            </h2>
            <p className="text-xs text-rose-100">
              Supabase डेटाबेस (applications / kanya_vivah) से लाइव सिंक — दस्तावेज़ सत्यापन, स्वीकृति एवं प्रिंट
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="px-3.5 py-2 bg-white/15 hover:bg-white/25 text-white text-xs font-bold rounded-xl border border-white/25 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'रिफ्रेश हो रहा...' : 'Supabase रिफ्रेश'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredApps.length === 0}
            className="px-3.5 py-2 bg-amber-400 hover:bg-amber-500 disabled:opacity-50 text-slate-950 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV एक्सपोर्ट</span>
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 no-print">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-semibold block">कुल आवेदन</span>
          <strong className="text-2xl font-black text-slate-900 font-mono">{stats.total}</strong>
        </div>
        <div className="bg-amber-50 p-3.5 rounded-xl border border-amber-200">
          <span className="text-[11px] text-amber-800 font-semibold block">लंबित (Pending)</span>
          <strong className="text-2xl font-black text-amber-700 font-mono">{stats.pending}</strong>
        </div>
        <div className="bg-sky-50 p-3.5 rounded-xl border border-sky-200">
          <span className="text-[11px] text-sky-800 font-semibold block">समीक्षाधीन</span>
          <strong className="text-2xl font-black text-sky-700 font-mono">{stats.underReview}</strong>
        </div>
        <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200">
          <span className="text-[11px] text-emerald-800 font-semibold block">स्वीकृत (Approved)</span>
          <strong className="text-2xl font-black text-emerald-700 font-mono">{stats.approved}</strong>
        </div>
        <div className="bg-blue-50 p-3.5 rounded-xl border border-blue-200">
          <span className="text-[11px] text-blue-800 font-semibold block">पूर्ण (Completed)</span>
          <strong className="text-2xl font-black text-blue-700 font-mono">{stats.completed}</strong>
        </div>
        <div className="bg-red-50 p-3.5 rounded-xl border border-red-200">
          <span className="text-[11px] text-red-800 font-semibold block">अस्वीकृत</span>
          <strong className="text-2xl font-black text-red-700 font-mono">{stats.rejected}</strong>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row gap-3 no-print">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="आवेदन क्रमांक, आवेदक नाम, वधू, वर या मोबाइल से खोजें..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl bg-white"
        >
          <option value="all">सभी स्थितियां (All Statuses)</option>
          <option value="Pending">लंबित (Pending)</option>
          <option value="Under Review">समीक्षाधीन (Under Review)</option>
          <option value="Approved">स्वीकृत (Approved)</option>
          <option value="Completed">पूर्ण (Completed)</option>
          <option value="Rejected">अस्वीकृत (Rejected)</option>
        </select>
      </div>

      {/* Applications Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden no-print">
        {filteredApps.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2 text-slate-500">
            <FileText className="w-10 h-10 text-rose-300 mx-auto" />
            <p className="font-bold text-slate-700 text-sm">
              अभी कोई कन्या विवाह सहायता आवेदन उपलब्ध नहीं है।
            </p>
            <p className="text-xs">
              जैसे ही कोई आवेदक ऑनलाइन फॉर्म भरेगा, उसका पूरा रिकॉर्ड यहाँ और Supabase में तुरंत दिखाई देगा।
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-rose-50 border-b border-rose-200 text-rose-950 font-extrabold uppercase">
                <tr>
                  <th className="py-3 px-3.5">आवेदन क्रमांक / दिनांक</th>
                  <th className="py-3 px-3.5">आवेदक व संपर्क</th>
                  <th className="py-3 px-3.5">वधू एवं वर विवरण</th>
                  <th className="py-3 px-3.5">विवाह तिथि व स्थान</th>
                  <th className="py-3 px-3.5">आवश्यक सहायता</th>
                  <th className="py-3 px-3.5">स्थिति</th>
                  <th className="py-3 px-3.5 text-right">कार्रवाई</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredApps.map((app) => {
                  const kv = app.kanyaVivah;
                  return (
                    <tr key={app.id} className="hover:bg-rose-50/30 transition-colors align-top">
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <span className="font-mono font-bold text-rose-900 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 block w-fit">
                          {app.id}
                        </span>
                        <span className="text-[11px] text-slate-500 block mt-1">
                          {kv?.applicationDate || app.submittedAt?.slice(0, 10)}
                        </span>
                      </td>
                      <td className="py-3 px-3.5">
                        <strong className="text-slate-900 block">{app.fullName}</strong>
                        <span className="text-[11px] text-slate-500 block">
                          पिता/पति: {app.fatherOrHusbandName || '—'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-700 mt-0.5">
                          <Phone className="w-3 h-3 text-emerald-600" /> {app.mobile}
                        </span>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="space-y-0.5">
                          <div>
                            <span className="text-slate-500">वधू:</span>{' '}
                            <strong className="text-slate-900">{kv?.brideName || '—'}</strong>{' '}
                            {kv?.brideAge && <span className="text-[11px] text-slate-500">({kv.brideAge} वर्ष)</span>}
                          </div>
                          <div>
                            <span className="text-slate-500">वर:</span>{' '}
                            <strong className="text-slate-900">{kv?.groomName || '—'}</strong>{' '}
                            {kv?.groomAge && <span className="text-[11px] text-slate-500">({kv.groomAge} वर्ष)</span>}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3.5">
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-rose-800">
                          <Calendar className="w-3 h-3" /> {kv?.weddingDate || '—'}
                        </span>
                        <span className="text-[11px] text-slate-600 block mt-0.5 max-w-[180px] truncate" title={kv?.weddingVenue}>
                          {kv?.weddingVenue || '—'}
                        </span>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                          {(kv?.assistanceTypes || []).map((t) => (
                            <span
                              key={t}
                              className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-bold"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        {getStatusBadge(app.status)}
                        {typeof kv?.officeApprovedAmount === 'number' && kv.officeApprovedAmount > 0 && (
                          <span className="block text-[11px] font-mono font-black text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5 mt-1 w-fit">
                            स्वीकृत राशि: ₹{kv.officeApprovedAmount.toLocaleString('en-IN')}
                          </span>
                        )}
                        {kv?.officeApprovedAssistance && (
                          <span className="block text-[10px] text-emerald-700 font-semibold mt-1 max-w-[150px] truncate" title={kv.officeApprovedAssistance}>
                            सहायता: {kv.officeApprovedAssistance}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openAppModal(app, 'review')}
                            className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer"
                            title="विवरण देखें और सत्यापित करें"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>देखें / सत्यापित</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openAppModal(app, 'edit-form')}
                            className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer"
                            title="आवेदन फॉर्म एडिट करें"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>एडिट</span>
                          </button>
                          {(app.status === 'Approved' || app.status === 'Completed') &&
                            typeof kv?.officeApprovedAmount === 'number' &&
                            kv.officeApprovedAmount > 0 && (
                              <button
                                type="button"
                                onClick={() => openAppModal(app, 'gift-card')}
                                className="px-2.5 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer"
                                title="कन्या विवाह गिफ्ट कार्ड प्रिंट करें"
                              >
                                <Gift className="w-3.5 h-3.5 text-rose-700" />
                                <span>गिफ्ट कार्ड</span>
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={() => openAppModal(app, 'form-print')}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
                            title="आधिकारिक फॉर्म प्रिंट करें"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(app)}
                            className="p-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg cursor-pointer"
                            title="हटाएं"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* View / Office Review / Print Modal */}
      {selectedApp && (() => {
        const savedApprovedAmount = selectedApp.kanyaVivah?.officeApprovedAmount || 0;
        const canPrintGiftCard =
          (selectedApp.status === 'Approved' || selectedApp.status === 'Completed') &&
          savedApprovedAmount > 0;

        return (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/75 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 print-id-modal-container">
          <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full overflow-hidden border border-slate-200 my-2 print-id-modal">
            {/* Modal Toolbar (hidden on print) */}
            <div className="no-print bg-slate-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-amber-300 fill-amber-300" />
                <span className="font-bold text-sm">
                  कन्या विवाह आवेदन: <span className="font-mono text-amber-300">{selectedApp.id}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {modalView !== 'review' && (
                  <button
                    type="button"
                    onClick={() => setModalView('review')}
                    className="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white text-xs font-bold rounded-lg cursor-pointer"
                  >
                    सत्यापन फॉर्म पर लौटें
                  </button>
                )}

                {modalView !== 'edit-form' && (
                  <button
                    type="button"
                    onClick={() => {
                      hydrateFormEditState(selectedApp);
                      setModalView('edit-form');
                    }}
                    className="px-3 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>फॉर्म एडिट करें</span>
                  </button>
                )}

                {modalView !== 'form-print' && (
                  <button
                    type="button"
                    onClick={() => setModalView('form-print')}
                    className="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white text-xs font-bold rounded-lg cursor-pointer"
                  >
                    फॉर्म प्रीव्यू
                  </button>
                )}

                {canPrintGiftCard && (
                  <button
                    type="button"
                    disabled={Boolean(exportActionBusy)}
                    onClick={handlePrintGiftCardClick}
                    className="px-3 py-1.5 bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-700 hover:to-amber-600 disabled:opacity-60 text-white text-xs font-extrabold rounded-lg inline-flex items-center gap-1.5 shadow cursor-pointer"
                  >
                    {exportActionBusy === 'print' && modalView === 'gift-card' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Gift className="w-3.5 h-3.5" />
                    )}
                    <span>गिफ्ट कार्ड प्रिंट करें</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={Boolean(exportActionBusy)}
                  onClick={handlePrintFormClick}
                  className="px-3 py-1.5 bg-amber-400 hover:bg-amber-500 disabled:opacity-60 text-slate-950 text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {exportActionBusy === 'print' && modalView === 'form-print' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Printer className="w-3.5 h-3.5" />
                  )}
                  <span>फॉर्म प्रिंट करें</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="p-1.5 hover:bg-white/15 rounded-lg text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6 space-y-6 print:p-0 print:space-y-0">
              {loadingDetails && (
                <div className="no-print flex items-center gap-2 text-xs text-blue-800 bg-blue-50 border border-blue-200 px-3.5 py-2 rounded-xl">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Supabase से संलग्न दस्तावेज लोड हो रहे हैं...</span>
                </div>
              )}

              {modalView === 'gift-card' && canPrintGiftCard ? (
                <div className="space-y-4">
                  <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-300 rounded-xl px-4 py-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
                      <Gift className="w-4 h-4 text-rose-700" />
                      <span>
                        आधिकारिक कन्या विवाह उपहार पत्र तैयार है — स्वीकृत राशि:{' '}
                        <strong className="font-mono text-emerald-800">
                          ₹{savedApprovedAmount.toLocaleString('en-IN')} /-
                        </strong>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={Boolean(exportActionBusy)}
                        onClick={handlePrintGiftCardClick}
                        className="px-3.5 py-1.5 bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white text-xs font-extrabold rounded-lg inline-flex items-center gap-1.5 shadow cursor-pointer"
                      >
                        {exportActionBusy === 'print' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Printer className="w-3.5 h-3.5" />
                        )}
                        <span>{exportActionBusy === 'print' ? 'प्रिंट तैयार हो रहा...' : 'गिफ्ट कार्ड प्रिंट करें'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(exportActionBusy)}
                        onClick={handleDownloadGiftCardPng}
                        className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-extrabold rounded-lg inline-flex items-center gap-1.5 shadow cursor-pointer"
                      >
                        {exportActionBusy === 'png' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ImageIcon className="w-3.5 h-3.5" />
                        )}
                        <span>{exportActionBusy === 'png' ? 'PNG बन रहा है...' : 'PNG डाउनलोड करें'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(exportActionBusy)}
                        onClick={handleDownloadGiftCardPdf}
                        className="px-3.5 py-1.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-extrabold rounded-lg inline-flex items-center gap-1.5 shadow cursor-pointer"
                      >
                        {exportActionBusy === 'pdf' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>{exportActionBusy === 'pdf' ? 'PDF बन रहा है...' : 'PDF डाउनलोड करें'}</span>
                      </button>
                    </div>
                  </div>
                  {exportNotice && (
                    <div className="no-print bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl px-4 py-2 text-xs font-bold flex items-center justify-between gap-2">
                      <span>{exportNotice}</span>
                      <button
                        type="button"
                        onClick={() => setExportNotice(null)}
                        className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <div ref={printableGiftCardRef}>
                    <PrintableKanyaVivahGiftCard
                      application={selectedApp}
                      approvedAmount={savedApprovedAmount}
                      logoUrl={settings.logoUrl}
                      chairpersonName={settings.chairpersonName}
                    />
                  </div>
                </div>
              ) : modalView === 'edit-form' ? (
                <form onSubmit={handleSaveFormEdit} className="no-print space-y-5">
                  <div className="bg-indigo-50 border-2 border-indigo-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-indigo-950 font-extrabold text-sm">
                      <Pencil className="w-4 h-4 text-indigo-700" />
                      <span>कन्या विवाह सहायता आवेदन फॉर्म एडिट करें ({selectedApp.id})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setModalView('review')}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
                    >
                      रद्द करें
                    </button>
                  </div>

                  {formEditFeedback && (
                    <div
                      className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                        formEditFeedback.type === 'success'
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                          : 'bg-red-100 text-red-900 border border-red-300'
                      }`}
                    >
                      {formEditFeedback.type === 'success' ? (
                        <CheckCircle className="w-4 h-4 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0" />
                      )}
                      <span>{formEditFeedback.text}</span>
                    </div>
                  )}

                  {/* Section 1: Applicant / Guardian Details */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                    <h4 className="text-xs sm:text-sm font-extrabold text-rose-900 border-b border-rose-100 pb-2">
                      1. आवेदक / अभिभावक का विवरण
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">आवेदक का पूरा नाम *</label>
                        <input
                          type="text"
                          required
                          value={formEditData.fullName}
                          onChange={(e) => setFormEditData((p) => ({ ...p, fullName: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">पिता / पति का नाम</label>
                        <input
                          type="text"
                          value={formEditData.fatherOrHusbandName}
                          onChange={(e) => setFormEditData((p) => ({ ...p, fatherOrHusbandName: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">मोबाइल नंबर</label>
                        <input
                          type="tel"
                          value={formEditData.mobile}
                          onChange={(e) => setFormEditData((p) => ({ ...p, mobile: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">आवेदक आधार संख्या</label>
                        <input
                          type="text"
                          value={formEditData.aadhaarNumber}
                          onChange={(e) => setFormEditData((p) => ({ ...p, aadhaarNumber: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">व्यवसाय (Occupation)</label>
                        <input
                          type="text"
                          value={formEditData.occupation}
                          onChange={(e) => setFormEditData((p) => ({ ...p, occupation: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">परिवार की वार्षिक आय (₹)</label>
                        <input
                          type="text"
                          value={formEditData.annualIncome}
                          onChange={(e) => setFormEditData((p) => ({ ...p, annualIncome: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">आवेदन दिनांक</label>
                        <input
                          type="date"
                          value={formEditData.applicationDate}
                          onChange={(e) => setFormEditData((p) => ({ ...p, applicationDate: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">ग्राम / मोहल्ला</label>
                        <input
                          type="text"
                          value={formEditData.village}
                          onChange={(e) => setFormEditData((p) => ({ ...p, village: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">जिला (District)</label>
                        <input
                          type="text"
                          value={formEditData.district}
                          onChange={(e) => setFormEditData((p) => ({ ...p, district: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">राज्य (State)</label>
                        <input
                          type="text"
                          value={formEditData.state}
                          onChange={(e) => setFormEditData((p) => ({ ...p, state: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">पिन कोड (PIN Code)</label>
                        <input
                          type="text"
                          maxLength={6}
                          value={formEditData.pinCode}
                          onChange={(e) =>
                            setFormEditData((p) => ({ ...p, pinCode: e.target.value.replace(/\D/g, '') }))
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2 lg:col-span-3">
                        <label className="block font-bold text-slate-700 mb-1">पूरा पता (Address)</label>
                        <input
                          type="text"
                          value={formEditData.address}
                          onChange={(e) => setFormEditData((p) => ({ ...p, address: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Bride & Groom Details */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                    <h4 className="text-xs sm:text-sm font-extrabold text-rose-900 border-b border-rose-100 pb-2">
                      2. वधू एवं वर का विवरण (विवाह जानकारी)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">वधू (कन्या) का नाम *</label>
                        <input
                          type="text"
                          required
                          value={formEditData.brideName}
                          onChange={(e) => setFormEditData((p) => ({ ...p, brideName: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">वधू आधार संख्या</label>
                        <input
                          type="text"
                          maxLength={12}
                          value={formEditData.brideAadhaar}
                          onChange={(e) =>
                            setFormEditData((p) => ({
                              ...p,
                              brideAadhaar: e.target.value.replace(/\D/g, ''),
                            }))
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">वधू की जन्म तिथि</label>
                        <input
                          type="date"
                          value={formEditData.brideDob}
                          onChange={(e) => {
                            const val = e.target.value;
                            const age = calculateAgeFromDobAdmin(val);
                            setFormEditData((p) => ({
                              ...p,
                              brideDob: val,
                              ...(age ? { brideAge: age } : {}),
                            }));
                          }}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">वधू की उम्र (वर्ष)</label>
                        <input
                          type="text"
                          value={formEditData.brideAge}
                          onChange={(e) => setFormEditData((p) => ({ ...p, brideAge: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">वर का नाम *</label>
                        <input
                          type="text"
                          required
                          value={formEditData.groomName}
                          onChange={(e) => setFormEditData((p) => ({ ...p, groomName: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">वर की जन्म तिथि</label>
                        <input
                          type="date"
                          value={formEditData.groomDob}
                          onChange={(e) => {
                            const val = e.target.value;
                            const age = calculateAgeFromDobAdmin(val);
                            setFormEditData((p) => ({
                              ...p,
                              groomDob: val,
                              ...(age ? { groomAge: age } : {}),
                            }));
                          }}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">वर की उम्र (वर्ष)</label>
                        <input
                          type="text"
                          value={formEditData.groomAge}
                          onChange={(e) => setFormEditData((p) => ({ ...p, groomAge: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">वर के पिता का नाम</label>
                        <input
                          type="text"
                          value={formEditData.groomFatherName}
                          onChange={(e) => setFormEditData((p) => ({ ...p, groomFatherName: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-rose-900 mb-1">विवाह / निकाह तिथि</label>
                        <input
                          type="date"
                          value={formEditData.weddingDate}
                          onChange={(e) => setFormEditData((p) => ({ ...p, weddingDate: e.target.value }))}
                          className="w-full px-3 py-2 border-2 border-rose-300 bg-rose-50/40 rounded-xl font-mono font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">आवेदक हस्ताक्षर (नाम)</label>
                        <input
                          type="text"
                          value={formEditData.applicantSignatureText}
                          onChange={(e) => setFormEditData((p) => ({ ...p, applicantSignatureText: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">विवाह स्थान (Wedding Venue)</label>
                          <input
                            type="text"
                            value={formEditData.weddingVenue}
                            onChange={(e) => setFormEditData((p) => ({ ...p, weddingVenue: e.target.value }))}
                            className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">वर पक्ष का पता</label>
                          <input
                            type="text"
                            value={formEditData.groomAddress}
                            onChange={(e) => setFormEditData((p) => ({ ...p, groomAddress: e.target.value }))}
                            className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Assistance Types, Document Checklist & Uploaded Photos Edit */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 text-xs">
                    <h4 className="text-xs sm:text-sm font-extrabold text-rose-900 border-b border-rose-100 pb-2">
                      3. अपेक्षित सहायता, दस्तावेज़ चेकलिस्ट एवं अपलोड किए गए फोटो सुधारें
                    </h4>

                    <div>
                      <p className="font-bold text-slate-700 mb-2">अपेक्षित सहायता का प्रकार:</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {KANYA_VIVAH_ASSISTANCE_OPTIONS.map((opt) => {
                          const checked = formEditData.assistanceTypes.includes(opt);
                          return (
                            <label
                              key={opt}
                              className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer font-semibold ${
                                checked
                                  ? 'bg-rose-50 border-rose-300 text-rose-950'
                                  : 'bg-slate-50 border-slate-200 text-slate-700'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  setFormEditData((p) => ({
                                    ...p,
                                    assistanceTypes: e.target.checked
                                      ? [...p.assistanceTypes, opt]
                                      : p.assistanceTypes.filter((x) => x !== opt),
                                  }));
                                }}
                                className="rounded text-rose-700"
                              />
                              <span>{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <p className="font-bold text-slate-700 mb-2">
                        संलग्न दस्तावेज़ चेकलिस्ट एवं फोटो (गलत दस्तावेज़ बदलें या नया अपलोड करें):
                      </p>
                      <div className="space-y-2">
                        {KANYA_VIVAH_DOCUMENT_ITEMS.map((item) => {
                          const docUrl = editDocs[item.docKey];
                          const isBusy = uploadingEditDocKey === item.docKey;
                          return (
                            <div
                              key={item.key}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200"
                            >
                              <label className="flex items-start gap-2 cursor-pointer flex-1">
                                <input
                                  type="checkbox"
                                  checked={formEditData.documentChecklist[item.key]}
                                  onChange={(e) =>
                                    setFormEditData((p) => ({
                                      ...p,
                                      documentChecklist: {
                                        ...p.documentChecklist,
                                        [item.key]: e.target.checked,
                                      },
                                    }))
                                  }
                                  className="mt-0.5 rounded text-indigo-700 shrink-0"
                                />
                                <span className="text-slate-700 font-medium">{item.label}</span>
                              </label>
                              <div className="flex items-center gap-2 shrink-0 pl-6 sm:pl-0">
                                {docUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setLightboxImage({ url: docUrl, title: item.label })}
                                    className="w-9 h-9 rounded-lg border border-emerald-300 overflow-hidden bg-white cursor-pointer shrink-0"
                                    title="दस्तावेज़ बड़ा देखें"
                                  >
                                    <img src={docUrl} alt={item.label} className="w-full h-full object-cover" />
                                  </button>
                                )}
                                <label className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-indigo-50 border border-slate-300 hover:border-indigo-400 text-slate-700 text-[11px] font-bold rounded-lg cursor-pointer">
                                  {isBusy ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-700" />
                                  ) : (
                                    <Upload className="w-3.5 h-3.5 text-indigo-700" />
                                  )}
                                  <span>{docUrl ? 'फोटो बदलें' : 'फोटो अपलोड'}</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleEditDocUpload(item.docKey, e, item.key)}
                                    className="hidden"
                                  />
                                </label>
                                {docUrl && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveEditDoc(item.docKey)}
                                    className="p-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg cursor-pointer"
                                    title="फोटो हटाएं"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {/* Applicant Signature Image Replace / Upload */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200">
                          <div className="font-bold text-amber-950">
                            आवेदक के हस्ताक्षर / अंगूठे के निशान की फोटो
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {editDocs.signatureUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setLightboxImage({
                                    url: editDocs.signatureUrl!,
                                    title: 'आवेदक के हस्ताक्षर / अंगूठे का निशान',
                                  })
                                }
                                className="h-9 px-2 rounded-lg border border-emerald-300 bg-white flex items-center cursor-pointer"
                                title="हस्ताक्षर बड़ा देखें"
                              >
                                <img
                                  src={editDocs.signatureUrl}
                                  alt="Signature"
                                  className="max-h-7 max-w-20 object-contain"
                                />
                              </button>
                            )}
                            <label className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-indigo-50 border border-slate-300 hover:border-indigo-400 text-slate-700 text-[11px] font-bold rounded-lg cursor-pointer">
                              {uploadingEditDocKey === 'signatureUrl' ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-700" />
                              ) : (
                                <Upload className="w-3.5 h-3.5 text-indigo-700" />
                              )}
                              <span>{editDocs.signatureUrl ? 'हस्ताक्षर बदलें' : 'हस्ताक्षर अपलोड'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleEditDocUpload('signatureUrl', e)}
                                className="hidden"
                              />
                            </label>
                            {editDocs.signatureUrl && (
                              <button
                                type="button"
                                onClick={() => handleRemoveEditDoc('signatureUrl')}
                                className="p-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg cursor-pointer"
                                title="हस्ताक्षर फोटो हटाएं"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Save / Cancel Footer */}
                  <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setModalView('review')}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm rounded-xl cursor-pointer"
                    >
                      रद्द करें
                    </button>
                    <button
                      type="submit"
                      disabled={savingFormEdit}
                      className="px-6 py-2.5 bg-indigo-700 hover:bg-indigo-800 disabled:opacity-60 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow flex items-center gap-2 cursor-pointer"
                    >
                      {savingFormEdit ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      <span>{savingFormEdit ? 'सेव हो रहा है...' : 'फॉर्म बदलाव सेव करें'}</span>
                    </button>
                  </div>
                </form>
              ) : modalView === 'form-print' ? (
                <div className="space-y-3">
                  <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2">
                    <span className="text-xs font-bold text-slate-700">
                      आधिकारिक भरा हुआ आवेदन पत्र प्रीव्यू
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                      {selectedApp.kanyaVivahDocs &&
                        KANYA_VIVAH_DOCUMENT_ITEMS.some((it) =>
                          Boolean(selectedApp.kanyaVivahDocs?.[it.docKey])
                        ) && (
                          <label className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-900 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={includeDocsOnPrint}
                              onChange={(e) => setIncludeDocsOnPrint(e.target.checked)}
                              className="w-3.5 h-3.5 accent-rose-700 rounded cursor-pointer"
                            />
                            <span>संलग्न दस्तावेज़ फोटो भी प्रिंट करें</span>
                          </label>
                        )}
                      <button
                        type="button"
                        onClick={() => {
                          hydrateFormEditState(selectedApp);
                          setModalView('edit-form');
                        }}
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>इस फॉर्म को एडिट करें</span>
                      </button>
                    </div>
                  </div>
                  <div ref={printableFormRef}>
                    <PrintableKanyaVivahForm
                      application={selectedApp}
                      logoUrl={settings.logoUrl}
                      includeAttachedDocs={includeDocsOnPrint}
                    />
                  </div>
                </div>
              ) : (
                <>
                  {/* Office Verification & Approval Form (केवल ट्रस्ट कार्यालय के उपयोग हेतु) */}
                  <form
                    onSubmit={handleSaveOfficeReview}
                    className="no-print bg-amber-50/80 border-2 border-amber-300 rounded-2xl p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2 text-amber-950 font-extrabold text-sm">
                        <ShieldCheck className="w-5 h-5 text-amber-700" />
                        <span>केवल ट्रस्ट कार्यालय के उपयोग हेतु (सत्यापन, स्वीकृति एवं राशि)</span>
                      </div>
                      {getStatusBadge(selectedApp.status)}
                    </div>

                    {reviewFeedback && (
                      <div
                        className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                          reviewFeedback.type === 'success'
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                            : 'bg-red-100 text-red-900 border border-red-300'
                        }`}
                      >
                        {reviewFeedback.type === 'success' ? (
                          <CheckCircle className="w-4 h-4 shrink-0" />
                        ) : (
                          <AlertCircle className="w-4 h-4 shrink-0" />
                        )}
                        <span>{reviewFeedback.text}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          आवेदन की स्थिति (Approval Status)
                        </label>
                        <select
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value as ApplicationStatus)}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold"
                        >
                          <option value="Pending">लंबित (Pending)</option>
                          <option value="Under Review">समीक्षाधीन (Under Review)</option>
                          <option value="Approved">स्वीकृत (Approved)</option>
                          <option value="Completed">सहायता वितरित / पूर्ण (Completed)</option>
                          <option value="Rejected">अस्वीकृत (Rejected)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          स्वीकृत सहायता राशि (₹) / Approval Amount
                        </label>
                        <div className="relative">
                          <IndianRupee className="w-3.5 h-3.5 text-emerald-700 absolute left-3 top-2.5" />
                          <input
                            type="number"
                            min={0}
                            step={100}
                            value={editApprovedAmount}
                            onChange={(e) => setEditApprovedAmount(e.target.value)}
                            placeholder="उदा. 11000"
                            className="w-full pl-8 pr-3 py-2 bg-white border border-emerald-400 rounded-xl text-xs sm:text-sm font-mono font-bold text-emerald-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                          />
                        </div>
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {[5100, 11000, 21000, 51000].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setEditApprovedAmount(String(preset))}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer transition-colors ${
                                Number(editApprovedAmount) === preset
                                  ? 'bg-emerald-700 text-white border-emerald-700'
                                  : 'bg-white hover:bg-emerald-50 text-emerald-800 border-emerald-300'
                              }`}
                            >
                              ₹{preset.toLocaleString('en-IN')}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          सत्यापनकर्ता का नाम व टिप्पणी
                        </label>
                        <input
                          type="text"
                          value={editVerifierNotes}
                          onChange={(e) => setEditVerifierNotes(e.target.value)}
                          placeholder="उदा. सत्येन्द्र कुमार — दस्तावेज़ सत्यापित"
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm"
                        />
                      </div>

                      <div className="md:col-span-3">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          स्वीकृत सहायता का अतिरिक्त विवरण (राशन, वस्त्र, उपहार आदि)
                        </label>
                        <input
                          type="text"
                          value={editApprovedAssistance}
                          onChange={(e) => setEditApprovedAssistance(e.target.value)}
                          placeholder="उदा. राशन सामग्री, वस्त्र एवं घरेलू बर्तन सेट सहित आर्थिक सहयोग स्वीकृत"
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <p className="text-[11px] font-semibold text-amber-900">
                        {canPrintGiftCard
                          ? `गिफ्ट कार्ड प्रिंट हेतु तैयार है (स्वीकृत राशि: ₹${savedApprovedAmount.toLocaleString('en-IN')})`
                          : 'स्थिति "स्वीकृत (Approved)" चुनें, राशि (₹) भरें और सेव करें — इसके बाद गिफ्ट कार्ड प्रिंट बटन खुल जाएगा।'}
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        {canPrintGiftCard && (
                          <button
                            type="button"
                            onClick={() => setModalView('gift-card')}
                            className="px-4 py-2.5 bg-gradient-to-r from-rose-700 to-amber-600 hover:from-rose-800 hover:to-amber-700 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow flex items-center gap-2 cursor-pointer"
                          >
                            <Gift className="w-4 h-4 text-amber-200" />
                            <span>गिफ्ट कार्ड देखें / प्रिंट करें</span>
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={savingReview}
                          className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold text-xs sm:text-sm rounded-xl shadow flex items-center gap-2 cursor-pointer"
                        >
                          {savingReview ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Save className="w-4 h-4" />
                          )}
                          <span>{savingReview ? 'सेव हो रहा है...' : 'स्वीकृति व राशि सेव करें'}</span>
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Uploaded Documents Gallery (if any) */}
                  {selectedApp.kanyaVivahDocs &&
                    Object.values(selectedApp.kanyaVivahDocs).some(Boolean) && (
                      <div className="no-print bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                        <h4 className="text-xs font-extrabold text-slate-800 uppercase">
                          अपलोड किए गए संलग्न दस्तावेज़ एवं हस्ताक्षर (बड़ा देखने के लिए क्लिक करें)
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                          {KANYA_VIVAH_DOCUMENT_ITEMS.map((item) => {
                            const url = selectedApp.kanyaVivahDocs?.[item.docKey];
                            if (!url) return null;
                            return (
                              <button
                                key={item.docKey}
                                type="button"
                                onClick={() => setLightboxImage({ url, title: item.label })}
                                className="bg-white rounded-xl border border-slate-200 overflow-hidden text-left hover:border-rose-400 transition-colors cursor-pointer group"
                              >
                                <div className="h-24 bg-slate-100 overflow-hidden">
                                  <img
                                    src={url}
                                    alt={item.label}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                  />
                                </div>
                                <div className="p-2 text-[10px] font-bold text-slate-700 line-clamp-2">
                                  {item.label}
                                </div>
                              </button>
                            );
                          })}
                          {selectedApp.kanyaVivahDocs?.signatureUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxImage({
                                  url: selectedApp.kanyaVivahDocs!.signatureUrl!,
                                  title: 'आवेदक के हस्ताक्षर / अंगूठे का निशान',
                                })
                              }
                              className="bg-white rounded-xl border border-slate-200 overflow-hidden text-left hover:border-rose-400 transition-colors cursor-pointer"
                            >
                              <div className="h-24 bg-white flex items-center justify-center p-2">
                                <img
                                  src={selectedApp.kanyaVivahDocs.signatureUrl}
                                  alt="Signature"
                                  className="max-h-full max-w-full object-contain"
                                />
                              </div>
                              <div className="p-2 text-[10px] font-bold text-slate-700">
                                आवेदक हस्ताक्षर
                              </div>
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                  {/* Full Filled Official Form Preview */}
                  <div className="space-y-2.5">
                    <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-indigo-50/80 border border-indigo-200 rounded-xl px-4 py-2.5">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-indigo-950">
                        <FileText className="w-4 h-4 text-indigo-700" />
                        <span>भरा हुआ कन्या विवाह आवेदन पत्र (Filled Application Form)</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          hydrateFormEditState(selectedApp);
                          setModalView('edit-form');
                        }}
                        className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold rounded-lg inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>आवेदन फॉर्म एडिट करें</span>
                      </button>
                    </div>
                    <div ref={printableFormRef}>
                      <PrintableKanyaVivahForm
                        application={selectedApp}
                        logoUrl={settings.logoUrl}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        );
      })()}

      {/* Full-size Document Image Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4 no-print"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2">
              <span className="text-xs font-bold truncate">{lightboxImage.title}</span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="p-1 hover:bg-white/20 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-100 flex items-center justify-center max-h-[80vh] overflow-auto">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.title}
                className="max-w-full max-h-[72vh] object-contain rounded shadow"
              />
            </div>
          </div>
        </div>
      )}

      {/* Safe Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4 border border-slate-200">
            <h3 className="font-bold text-base text-slate-900">
              कन्या विवाह आवेदन हटाएं?
            </h3>
            <p className="text-xs text-slate-600">
              क्या आप वाकई आवेदन <strong className="font-mono text-rose-800">{deleteTarget.id}</strong> ({deleteTarget.fullName}) को Supabase और एडमिन रिकॉर्ड से स्थायी रूप से हटाना चाहते हैं?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl cursor-pointer"
              >
                रद्द करें
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteApplication(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                हाँ, स्थायी रूप से हटाएं
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
