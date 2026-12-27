import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Database,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  HandHeart,
  Loader2,
  MessageSquare,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { useTrust } from '../context/TrustContext';
import {
  SeniorRespectApplication,
  SeniorRespectServiceLog,
  SeniorRespectServiceType,
  SeniorRespectStatus,
  SeniorRespectVerificationResult,
} from '../types';
import {
  SENIOR_RESPECT_SERVICES_META,
  SeniorRespectService,
} from '../lib/seniorRespectService';
import { SENIOR_RESPECT_SQL_MIGRATION } from '../lib/supabaseService';
import {
  exportSeniorRespectExcelCsv,
  exportSeniorRespectReportPdf,
  SENIOR_RESPECT_SLOGAN_HI,
} from '../utils/seniorRespectCardHelper';
import { SeniorRespectDigitalCard } from './SeniorRespectDigitalCard';
import { getCardPhotoUrl } from '../utils/idCardHelper';
import { compressImageFile } from '../utils/imageCompressor';
import {
  dispatchStatusSmsNotification,
  StatusNotificationResponse,
} from '../lib/smsNotificationService';
import { StatusSmsModal } from './StatusSmsModal';

function formatDateDisplay(iso?: string): string {
  if (!iso) return '—';
  const clean = iso.split('T')[0];
  const parts = clean.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : iso;
}

function calcAgeFromDob(dob: string): number {
  if (!dob) return 60;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return 60;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age -= 1;
  return Math.max(0, Math.min(130, age));
}

const SERVICE_KEYS: SeniorRespectServiceType[] = [
  'food_annadaan',
  'clothing_distribution',
  'health_assistance',
  'needy_elder_support',
  'respect_social_support',
];

interface SeniorRespectAdminPanelProps {
  onCountChange?: (counts: { total: number; pending: number }) => void;
}

export const SeniorRespectAdminPanel: React.FC<SeniorRespectAdminPanelProps> = ({
  onCountChange,
}) => {
  const { language, settings } = useTrust();
  const isHi = language === 'hi';

  const [subView, setSubView] = useState<'applications' | 'services'>('applications');
  const [applications, setApplications] = useState<SeniorRespectApplication[]>([]);
  const [serviceLogs, setServiceLogs] = useState<SeniorRespectServiceLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  // Filters & search
  const [statusFilter, setStatusFilter] = useState<'All' | SeniorRespectStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [serviceTypeFilter, setServiceTypeFilter] = useState<'All' | SeniorRespectServiceType>('All');
  const [serviceSearch, setServiceSearch] = useState('');

  // Inline toast feedback
  const [toast, setToast] = useState<{ text: string; tone: 'success' | 'info' | 'error' } | null>(null);

  // Inline QR / Card Number verifier
  const [verifyInput, setVerifyInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<SeniorRespectVerificationResult | null>(null);

  // Modals
  const [cardModalApp, setCardModalApp] = useState<SeniorRespectApplication | null>(null);
  const [editApp, setEditApp] = useState<SeniorRespectApplication | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editPhotoBusy, setEditPhotoBusy] = useState(false);
  const [editProofBusy, setEditProofBusy] = useState(false);

  const [rejectModalApp, setRejectModalApp] = useState<SeniorRespectApplication | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [decisionBusyId, setDecisionBusyId] = useState<string | null>(null);
  const [smsNotification, setSmsNotification] = useState<StatusNotificationResponse | null>(null);

  const [deleteConfirm, setDeleteConfirm] = useState<
    | { kind: 'application'; id: string; label: string }
    | { kind: 'service'; id: string; label: string }
    | null
  >(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // New Service Log Modal
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [serviceForm, setServiceForm] = useState<{
    applicationId: string;
    serviceType: SeniorRespectServiceType;
    serviceDate: string;
    details: string;
    location: string;
    providedBy: string;
    remarks: string;
  }>({
    applicationId: '',
    serviceType: 'food_annadaan',
    serviceDate: new Date().toISOString().split('T')[0],
    details: '',
    location: 'Rajgir, Nalanda, Bihar',
    providedBy: 'Luv Kush Seva Trust',
    remarks: '',
  });
  const [serviceSaving, setServiceSaving] = useState(false);

  const showToast = (text: string, tone: 'success' | 'info' | 'error' = 'success') => {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const loadAll = async (manual = false) => {
    setLoading(true);
    try {
      const [appRes, srvRes] = await Promise.all([
        SeniorRespectService.adminFetchApplications(),
        SeniorRespectService.adminFetchServices(),
      ]);
      setApplications(appRes.applications);
      setMigrationRequired(Boolean(appRes.migrationRequired));
      setServiceLogs(srvRes);
      if (manual) {
        const syncedExtra = appRes.syncedNowCount
          ? isHi
            ? ` (${appRes.syncedNowCount} लोकल फॉर्म क्लाउड में सिंक हुए)`
            : ` (${appRes.syncedNowCount} local form(s) synced to cloud)`
          : '';
        showToast(
          isHi
            ? `लाइव क्लाउड से ${appRes.applications.length} आवेदन लोड हुए${syncedExtra}`
            : `Loaded ${appRes.applications.length} application(s) from live cloud${syncedExtra}`,
          'info'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll(false);
  }, []);

  const stats = useMemo(() => {
    const total = applications.length;
    const pending = applications.filter((a) => a.status === 'Pending').length;
    const approved = applications.filter((a) => a.status === 'Approved').length;
    const rejected = applications.filter((a) => a.status === 'Rejected').length;
    return { total, pending, approved, rejected, services: serviceLogs.length };
  }, [applications, serviceLogs]);

  useEffect(() => {
    onCountChange?.({ total: stats.total, pending: stats.pending });
  }, [stats.total, stats.pending, onCountChange]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      if (statusFilter !== 'All' && app.status !== statusFilter) return false;
      if (!q) return true;
      return (
        app.fullName.toLowerCase().includes(q) ||
        app.guardianName.toLowerCase().includes(q) ||
        app.applicationNumber.toLowerCase().includes(q) ||
        (app.cardNumber && app.cardNumber.toLowerCase().includes(q)) ||
        app.mobile.includes(q) ||
        app.panchayatWard.toLowerCase().includes(q) ||
        app.district.toLowerCase().includes(q)
      );
    });
  }, [applications, statusFilter, searchQuery]);

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    return serviceLogs.filter((log) => {
      if (serviceTypeFilter !== 'All' && log.serviceType !== serviceTypeFilter) return false;
      if (!q) return true;
      return (
        log.beneficiaryName.toLowerCase().includes(q) ||
        (log.cardNumber && log.cardNumber.toLowerCase().includes(q)) ||
        log.details.toLowerCase().includes(q) ||
        (log.location && log.location.toLowerCase().includes(q))
      );
    });
  }, [serviceLogs, serviceTypeFilter, serviceSearch]);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SENIOR_RESPECT_SQL_MIGRATION);
      setCopiedSql(true);
      showToast(
        isHi
          ? 'SQL माइग्रेशन कॉपी हो गया — इसे Supabase SQL Editor में पेस्ट करके Run करें।'
          : 'SQL migration copied — paste and run once in Supabase SQL Editor.',
        'info'
      );
      setTimeout(() => setCopiedSql(false), 3000);
    } catch {
      showToast(
        isHi ? 'कृपया supabase/senior_respect_card_migration.sql फ़ाइल खोलें।' : 'Please open supabase/senior_respect_card_migration.sql.',
        'error'
      );
    }
  };

  const sendSeniorStatusSms = async (
    app: SeniorRespectApplication,
    status: 'Approved' | 'Rejected',
    reason?: string
  ) => {
    const smsRes = await dispatchStatusSmsNotification({
      mobile: app.mobile,
      applicantName: app.fullName,
      status,
      kind: 'senior_respect',
      referenceId: app.applicationNumber,
      cardNumber: app.cardNumber,
      reason,
    });
    if (smsRes.delivered) {
      showToast(
        isHi
          ? `आवेदक (+91 ${smsRes.mobile10}) को ${status === 'Approved' ? 'स्वीकृति व डाउनलोड लिंक' : 'अस्वीकृति'} SMS भेज दिया गया!`
          : `${status} SMS delivered to +91 ${smsRes.mobile10}!`,
        'success'
      );
    } else {
      setSmsNotification(smsRes);
    }
  };

  const handleApprove = async (app: SeniorRespectApplication) => {
    setDecisionBusyId(app.id);
    try {
      const res = await SeniorRespectService.adminUpdateDecision(app.id, 'Approved', {
        adminRemarks: app.adminRemarks || 'Approved by Trust Admin',
      });
      if (res.success && res.application) {
        const updatedApp = res.application;
        setApplications((prev) =>
          prev.map((item) => (item.id === app.id ? updatedApp : item))
        );
        showToast(
          isHi
            ? `स्वीकृत! कार्ड नंबर जारी: ${updatedApp.cardNumber}`
            : `Approved! Card Number issued: ${updatedApp.cardNumber}`,
          'success'
        );
        await sendSeniorStatusSms(updatedApp, 'Approved');
      } else {
        showToast(res.error || (isHi ? 'स्वीकृति में त्रुटि हुई।' : 'Approval failed.'), 'error');
      }
    } finally {
      setDecisionBusyId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectModalApp) return;
    setDecisionBusyId(rejectModalApp.id);
    const finalReason =
      rejectReason.trim() ||
      (isHi ? 'दस्तावेज़ या विवरण सत्यापित नहीं हो सके।' : 'Details could not be verified.');
    try {
      const res = await SeniorRespectService.adminUpdateDecision(rejectModalApp.id, 'Rejected', {
        rejectionReason: finalReason,
      });
      if (res.success && res.application) {
        const updatedApp = res.application;
        setApplications((prev) =>
          prev.map((item) => (item.id === rejectModalApp.id ? updatedApp : item))
        );
        setRejectModalApp(null);
        setRejectReason('');
        showToast(
          isHi ? 'आवेदन अस्वीकृत (Rejected) किया गया।' : 'Application marked as Rejected.',
          'info'
        );
        await sendSeniorStatusSms(updatedApp, 'Rejected', finalReason);
      } else {
        showToast(res.error || (isHi ? 'त्रुटि हुई।' : 'Update failed.'), 'error');
      }
    } finally {
      setDecisionBusyId(null);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editApp) return;
    setEditSaving(true);
    try {
      const res = await SeniorRespectService.adminUpdateApplication(editApp.id, editApp);
      if (res.success && res.application) {
        setApplications((prev) =>
          prev.map((item) => (item.id === editApp.id ? res.application! : item))
        );
        setEditApp(null);
        showToast(
          isHi ? 'आवेदन की जानकारी सुरक्षित रूप से अपडेट हो गई।' : 'Application updated successfully.',
          'success'
        );
      } else {
        showToast(res.error || (isHi ? 'अपडेट विफल रहा।' : 'Save failed.'), 'error');
      }
    } finally {
      setEditSaving(false);
    }
  };

  const handleEditPhotoUpload = async (file?: File | null) => {
    if (!file || !editApp) return;
    if (!file.type.startsWith('image/')) {
      showToast(isHi ? 'कृपया केवल JPG/PNG फोटो चुनें।' : 'Please select a JPG/PNG image.', 'error');
      return;
    }
    setEditPhotoBusy(true);
    try {
      const compressed = await compressImageFile(file, 450, 0.82);
      setEditApp((prev) => (prev ? { ...prev, photoUrl: compressed } : prev));
    } finally {
      setEditPhotoBusy(false);
    }
  };

  const handleEditProofUpload = async (file?: File | null) => {
    if (!file || !editApp) return;
    setEditProofBusy(true);
    try {
      if (file.type === 'application/pdf') {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setEditApp((prev) =>
              prev ? { ...prev, idProofUrl: reader.result as string, idProofName: file.name } : prev
            );
          }
          setEditProofBusy(false);
        };
        reader.readAsDataURL(file);
        return;
      }
      const compressed = await compressImageFile(file, 720, 0.78);
      setEditApp((prev) =>
        prev ? { ...prev, idProofUrl: compressed, idProofName: file.name } : prev
      );
      setEditProofBusy(false);
    } catch {
      setEditProofBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    setDeleteBusy(true);
    try {
      if (deleteConfirm.kind === 'application') {
        await SeniorRespectService.adminDeleteApplication(deleteConfirm.id);
        setApplications((prev) => prev.filter((a) => a.id !== deleteConfirm.id));
        setServiceLogs((prev) => prev.filter((s) => s.applicationId !== deleteConfirm.id));
        showToast(isHi ? 'आवेदन हटा दिया गया।' : 'Application deleted.', 'info');
      } else {
        await SeniorRespectService.adminDeleteService(deleteConfirm.id);
        setServiceLogs((prev) => prev.filter((s) => s.id !== deleteConfirm.id));
        showToast(isHi ? 'सेवा रिकॉर्ड हटा दिया गया।' : 'Service record deleted.', 'info');
      }
      setDeleteConfirm(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleVerifyCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyInput.trim()) return;
    setVerifying(true);
    try {
      const res = await SeniorRespectService.verifyCardByCode(verifyInput.trim());
      setVerifyResult(res);
    } finally {
      setVerifying(false);
    }
  };

  const openLogServiceFor = (app?: SeniorRespectApplication) => {
    setServiceForm({
      applicationId: app?.id || applications[0]?.id || '',
      serviceType: 'food_annadaan',
      serviceDate: new Date().toISOString().split('T')[0],
      details: '',
      location: app ? `${app.panchayatWard}, ${app.district}` : 'Rajgir, Nalanda, Bihar',
      providedBy: 'Luv Kush Seva Trust',
      remarks: '',
    });
    setShowServiceModal(true);
  };

  const handleSaveServiceLog = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = applications.find((a) => a.id === serviceForm.applicationId);
    if (!target || !serviceForm.details.trim()) {
      showToast(
        isHi ? 'कृपया बुजुर्ग का चयन करें और सेवा का विवरण दर्ज करें।' : 'Please select an elder and enter service details.',
        'error'
      );
      return;
    }
    setServiceSaving(true);
    try {
      const res = await SeniorRespectService.adminLogService({
        applicationId: target.id,
        cardNumber: target.cardNumber,
        beneficiaryName: target.fullName,
        serviceType: serviceForm.serviceType,
        serviceDate: serviceForm.serviceDate,
        details: serviceForm.details.trim(),
        location: serviceForm.location.trim() || undefined,
        providedBy: serviceForm.providedBy.trim() || 'Luv Kush Seva Trust',
        remarks: serviceForm.remarks.trim() || undefined,
      });
      if (res.success && res.service) {
        setServiceLogs((prev) => [res.service!, ...prev]);
        setShowServiceModal(false);
        showToast(
          isHi ? 'सहायता एवं सेवा का रिकॉर्ड सफलतापूर्वक दर्ज हो गया।' : 'Care service record saved.',
          'success'
        );
      } else {
        showToast(res.error || (isHi ? 'सेवा दर्ज करने में त्रुटि हुई।' : 'Could not save service log.'), 'error');
      }
    } finally {
      setServiceSaving(false);
    }
  };

  const serviceCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    serviceLogs.forEach((s) => {
      map[s.applicationId] = (map[s.applicationId] || 0) + 1;
    });
    return map;
  }, [serviceLogs]);

  return (
    <div className="space-y-6">
      {/* Header Strip */}
      <div className="bg-gradient-to-r from-[#7c2d12] via-[#9a3412] to-[#b45309] rounded-2xl p-5 sm:p-6 text-white shadow-md border border-amber-500/40">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-amber-200 text-xs font-bold uppercase tracking-wider">
              <Award className="w-4 h-4" />
              <span>{isHi ? 'लव कुश सेवा ट्रस्ट — वरिष्ठ नागरिक प्रकोष्ठ' : 'Luv Kush Seva Trust — Elder Care Desk'}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {isHi
                ? 'बुजुर्ग सम्मान कार्ड प्रबंधन (Senior Citizen Respect Card)'
                : 'Senior Citizen Respect Card Management (बुजुर्ग सम्मान कार्ड)'}
            </h2>
            <p className="text-xs sm:text-sm text-amber-100/95 font-medium">
              “{SENIOR_RESPECT_SLOGAN_HI}”
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadAll(true)}
              disabled={loading}
              className="px-3.5 py-2 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-bold border border-white/25 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{isHi ? 'क्लाउड रिफ्रेश करें' : 'Refresh Cloud'}</span>
            </button>
            <button
              type="button"
              onClick={() => exportSeniorRespectExcelCsv(filteredApps, serviceLogs)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{isHi ? 'Excel (CSV) रिपोर्ट' : 'Export Excel (.csv)'}</span>
            </button>
            <button
              type="button"
              onClick={() => exportSeniorRespectReportPdf(filteredApps, serviceLogs, settings)}
              className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-[#431407] rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{isHi ? 'PDF रिपोर्ट' : 'Export PDF Report'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline Toast */}
      {toast && (
        <div
          className={`px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 border ${
            toast.tone === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
              : toast.tone === 'error'
              ? 'bg-red-50 text-red-900 border-red-300'
              : 'bg-amber-50 text-amber-950 border-amber-300'
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 rounded hover:bg-black/5 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* One-time Supabase SQL Setup Notice if tables aren't created yet */}
      {migrationRequired && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-amber-950">
              <p className="font-bold">
                {isHi
                  ? 'Supabase क्लाउड टेबल सेटअप बाकी है (एक बार चलाएं)'
                  : 'One-Time Supabase Cloud Table Setup Required'}
              </p>
              <p className="text-amber-900/90 mt-0.5">
                {isHi
                  ? 'स्थायी क्लाउड सेविंग और सुरक्षित फोटो Storage के लिए नीचे दिए बटन से SQL कॉपी करें और अपने मौजूदा Supabase प्रोजेक्ट के SQL Editor में एक बार Run करें।'
                  : 'Copy the isolated SQL migration below and run it once in your existing Supabase SQL Editor to enable permanent cloud storage & private photo bucket.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopySql}
            className="shrink-0 px-4 py-2 bg-[#9a3412] hover:bg-[#7c2d12] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            {copiedSql ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copiedSql ? (isHi ? 'कॉपी हो गया' : 'Copied SQL') : isHi ? 'SQL माइग्रेशन कॉपी करें' : 'Copy SQL Migration'}</span>
          </button>
        </div>
      )}

      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white rounded-xl border border-amber-200 p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide">
            {isHi ? 'कुल आवेदन' : 'Total Applications'}
          </p>
          <p className="text-2xl font-extrabold text-stone-900 tabular-nums mt-1">{stats.total}</p>
        </div>
        <div className="bg-amber-50/70 rounded-xl border border-amber-300 p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-amber-900 uppercase tracking-wide">
            {isHi ? 'लंबित (Pending)' : 'Pending Review'}
          </p>
          <p className="text-2xl font-extrabold text-amber-900 tabular-nums mt-1">{stats.pending}</p>
        </div>
        <div className="bg-emerald-50/70 rounded-xl border border-emerald-300 p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-emerald-900 uppercase tracking-wide">
            {isHi ? 'स्वीकृत कार्ड' : 'Approved Cards'}
          </p>
          <p className="text-2xl font-extrabold text-emerald-800 tabular-nums mt-1">{stats.approved}</p>
        </div>
        <div className="bg-rose-50/60 rounded-xl border border-rose-200 p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-rose-900 uppercase tracking-wide">
            {isHi ? 'अस्वीकृत (Rejected)' : 'Rejected'}
          </p>
          <p className="text-2xl font-extrabold text-rose-800 tabular-nums mt-1">{stats.rejected}</p>
        </div>
        <div className="bg-orange-50/70 rounded-xl border border-orange-200 p-4 shadow-2xs col-span-2 sm:col-span-1">
          <p className="text-[11px] font-semibold text-[#9a3412] uppercase tracking-wide">
            {isHi ? 'प्रदत्त सेवाएं' : 'Services Logged'}
          </p>
          <p className="text-2xl font-extrabold text-[#9a3412] tabular-nums mt-1">{stats.services}</p>
        </div>
      </div>

      {/* Sub-view Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubView('applications')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer ${
              subView === 'applications'
                ? 'bg-[#9a3412] text-white shadow-sm'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-amber-50'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>
              {isHi ? `सभी आवेदन व कार्ड (${stats.total})` : `Applications & Cards (${stats.total})`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('services')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer ${
              subView === 'services'
                ? 'bg-[#9a3412] text-white shadow-sm'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-amber-50'
            }`}
          >
            <HandHeart className="w-4 h-4" />
            <span>
              {isHi ? `सहायता एवं सेवा प्रबंधन (${stats.services})` : `Assistance & Service Log (${stats.services})`}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => openLogServiceFor()}
          disabled={applications.length === 0}
          className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isHi ? 'नई सेवा दर्ज करें' : 'Record Care Service'}</span>
        </button>
      </div>

      {/* =========================================================
          SUB-VIEW A: APPLICATIONS, APPROVAL, QR VERIFY & CARDS
      ========================================================= */}
      {subView === 'applications' && (
        <div key="applications" className="space-y-5 lkst-tab-open">
          {/* Quick QR / Card Validity Check Strip */}
          <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-2xs">
            <form
              onSubmit={handleVerifyCard}
              className="flex flex-col md:flex-row md:items-center gap-3"
            >
              <div className="flex items-center gap-2 text-[#9a3412] font-bold text-xs sm:text-sm shrink-0">
                <QrCode className="w-4 h-4" />
                <span>{isHi ? 'QR / कार्ड वैधता जांच:' : 'QR / Card Validity Check:'}</span>
              </div>
              <input
                type="text"
                value={verifyInput}
                onChange={(e) => setVerifyInput(e.target.value)}
                placeholder={
                  isHi
                    ? 'कार्ड नंबर या आवेदन संख्या दर्ज करें (जैसे LKST-SRC-2026-0001)'
                    : 'Enter Card Number or Application No (e.g. LKST-SRC-2026-0001)'
                }
                className="flex-1 px-3.5 py-2 rounded-xl border border-stone-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="submit"
                disabled={verifying || !verifyInput.trim()}
                className="px-4 py-2 bg-[#9a3412] hover:bg-[#7c2d12] disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {verifying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                <span>{isHi ? 'वैधता जांचें' : 'Verify Card'}</span>
              </button>
              {verifyResult && (
                <button
                  type="button"
                  onClick={() => {
                    setVerifyResult(null);
                    setVerifyInput('');
                  }}
                  className="text-xs text-stone-500 hover:text-stone-800 underline cursor-pointer"
                >
                  {isHi ? 'क्लियर' : 'Clear'}
                </button>
              )}
            </form>

            {verifyResult && (
              <div
                className={`mt-3 p-3 rounded-xl border text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2 ${
                  verifyResult.valid
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : 'bg-rose-50 border-rose-300 text-rose-950'
                }`}
              >
                <div className="flex items-center gap-2 font-bold">
                  {verifyResult.valid ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-700" />
                  )}
                  <span>
                    {verifyResult.valid
                      ? isHi
                        ? `सत्यापित वैध कार्ड — ${verifyResult.fullName} (${verifyResult.cardNumber})`
                        : `Verified Active Card — ${verifyResult.fullName} (${verifyResult.cardNumber})`
                      : verifyResult.found
                      ? isHi
                        ? `आवेदन मिला (${verifyResult.fullName}) — स्थिति: ${verifyResult.status} (कार्ड अभी स्वीकृत नहीं है)`
                        : `Record found (${verifyResult.fullName}) — Status: ${verifyResult.status} (Not yet approved)`
                      : isHi
                      ? 'यह कार्ड नंबर या QR कोड हमारे रिकॉर्ड में नहीं मिला।'
                      : 'No matching Senior Citizen Respect Card found.'}
                  </span>
                </div>
                {verifyResult.issueDate && (
                  <span className="text-xs font-mono text-emerald-900">
                    {isHi ? 'जारी तिथि:' : 'Issued:'} {formatDateDisplay(verifyResult.issueDate)}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Filter Tabs & Search Bar */}
          <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'All', labelHi: `सभी (${stats.total})`, labelEn: `All (${stats.total})` },
                  { id: 'Pending', labelHi: `लंबित (${stats.pending})`, labelEn: `Pending (${stats.pending})` },
                  { id: 'Approved', labelHi: `स्वीकृत (${stats.approved})`, labelEn: `Approved (${stats.approved})` },
                  { id: 'Rejected', labelHi: `अस्वीकृत (${stats.rejected})`, labelEn: `Rejected (${stats.rejected})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-[#9a3412] text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-amber-100'
                  }`}
                >
                  {isHi ? tab.labelHi : tab.labelEn}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-96">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isHi
                    ? 'कार्ड नंबर, आवेदन संख्या, नाम, मोबाइल या पंचायत से खोजें...'
                    : 'Search by Card No, App No, Name, Mobile, Panchayat...'
                }
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Applications Table */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center text-stone-500 gap-2">
                <Loader2 className="w-7 h-7 animate-spin text-[#9a3412]" />
                <p className="text-sm font-medium">
                  {isHi ? 'आवेदन लोड हो रहे हैं...' : 'Loading applications...'}
                </p>
              </div>
            ) : filteredApps.length === 0 ? (
              <div className="py-14 text-center px-6 max-w-xl mx-auto">
                <Award className="w-10 h-10 text-amber-300 mx-auto mb-3" />
                <p className="text-sm font-bold text-stone-800">
                  {isHi ? 'क्लाउड में अभी कोई बुजुर्ग सम्मान कार्ड आवेदन नहीं है' : 'No Senior Citizen Respect Card applications in cloud yet'}
                </p>
                <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
                  {isHi
                    ? 'अब हर नया ऑनलाइन फॉर्म सीधे क्लाउड में सेव होकर तुरंत सभी मोबाइल व एडमिन डैशबोर्ड पर दिखेगा। यदि कोई पुराना फॉर्म अपडेट से पहले दूसरे मोबाइल में भरा गया था, तो उसी मोबाइल के उसी ब्राउज़र में वेबसाइट (बुजुर्ग सम्मान कार्ड पेज) एक बार खोलें — वह अपने-आप यहाँ आ जाएगा।'
                    : 'Every new submission saves directly to cloud and appears across all devices immediately. If an older form was submitted before the cloud update on another phone, open the Senior Citizen Respect Card page once on that same phone browser to auto-sync it here.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[980px]">
                  <thead>
                    <tr className="bg-amber-50/90 border-b border-amber-200 text-[11px] font-bold text-amber-950 uppercase tracking-wider">
                      <th className="py-3 px-4">{isHi ? 'आवेदन / कार्ड नं.' : 'App / Card No.'}</th>
                      <th className="py-3 px-4">{isHi ? 'वरिष्ठ नागरिक' : 'Senior Citizen'}</th>
                      <th className="py-3 px-4">{isHi ? 'संपर्क व आपातकालीन' : 'Contact & Emergency'}</th>
                      <th className="py-3 px-4">{isHi ? 'पता / पंचायत' : 'Address / Panchayat'}</th>
                      <th className="py-3 px-4">{isHi ? 'स्थिति' : 'Status'}</th>
                      <th className="py-3 px-4 text-right">{isHi ? 'कार्यवाही (Actions)' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-xs sm:text-sm">
                    {filteredApps.map((app) => {
                      const photoSrc = getCardPhotoUrl({
                        photoUrl: app.photoUrl,
                        fullName: app.fullName,
                        gender: app.gender,
                      });
                      const busy = decisionBusyId === app.id;
                      const srvCount = serviceCountMap[app.id] || 0;

                      return (
                        <tr key={app.id} className="hover:bg-amber-50/35 transition-colors align-top">
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <p className="font-mono text-xs font-bold text-stone-800">
                              {app.applicationNumber}
                            </p>
                            {app.cardNumber ? (
                              <p className="font-mono text-xs font-extrabold text-[#9a3412] mt-1">
                                {app.cardNumber}
                              </p>
                            ) : (
                              <p className="text-[11px] text-stone-400 mt-1">
                                {isHi ? 'कार्ड जारी नहीं' : 'Card pending'}
                              </p>
                            )}
                            <p className="text-[10px] text-stone-500 mt-1 tabular-nums">
                              {isHi ? 'दिनांक:' : 'Date:'} {formatDateDisplay(app.createdAt)}
                            </p>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex items-start gap-3">
                              <img
                                src={photoSrc}
                                alt={app.fullName}
                                className="w-11 h-12 rounded-lg object-cover object-top border border-amber-200 shrink-0 bg-amber-50"
                              />
                              <div className="min-w-0">
                                <p className="font-bold text-stone-900 leading-snug">{app.fullName}</p>
                                <p className="text-xs text-stone-600 mt-0.5">
                                  {isHi ? 'पिता/पति/पत्नी:' : 'Guardian:'} {app.guardianName}
                                </p>
                                <p className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
                                  {app.age} {isHi ? 'वर्ष' : 'yrs'} • {app.gender} • DOB: {formatDateDisplay(app.dob)}
                                </p>
                                {app.specialAssistance && (
                                  <p className="text-[11px] text-[#9a3412] font-medium mt-1 line-clamp-2">
                                    {isHi ? 'विशेष सहायता:' : 'Assistance:'} {app.specialAssistance}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <p className="font-mono font-bold text-stone-900 text-xs">{app.mobile}</p>
                            {app.alternateMobile && (
                              <p className="font-mono text-[11px] text-stone-500">
                                Alt: {app.alternateMobile}
                              </p>
                            )}
                            <p className="text-[11px] text-stone-700 mt-1">
                              {isHi ? 'परिवार:' : 'Family:'} {app.familyContactName}
                            </p>
                            <p className="font-mono text-[11px] text-rose-700 font-semibold">
                              SOS: {app.emergencyContact}
                            </p>
                          </td>

                          <td className="py-3.5 px-4 max-w-[230px]">
                            <p className="text-xs font-semibold text-stone-800">{app.panchayatWard}</p>
                            <p className="text-xs text-stone-600">
                              {app.district}, {app.state}
                            </p>
                            <p className="text-[11px] text-stone-500 mt-0.5 line-clamp-2">{app.address}</p>
                            {srvCount > 0 && (
                              <p className="text-[11px] font-bold text-emerald-700 mt-1">
                                {isHi ? `सेवाएं प्राप्त: ${srvCount}` : `Services logged: ${srvCount}`}
                              </p>
                            )}
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-bold border ${
                                app.status === 'Approved'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                  : app.status === 'Rejected'
                                  ? 'bg-rose-50 text-rose-800 border-rose-300'
                                  : 'bg-amber-50 text-amber-900 border-amber-300'
                              }`}
                            >
                              {app.status === 'Approved'
                                ? isHi
                                  ? 'स्वीकृत (Approved)'
                                  : 'Approved'
                                : app.status === 'Rejected'
                                ? isHi
                                  ? 'अस्वीकृत (Rejected)'
                                  : 'Rejected'
                                : isHi
                                ? 'लंबित (Pending)'
                                : 'Pending'}
                            </span>
                            {app.issueDate && (
                              <p className="text-[10px] text-stone-500 mt-1 tabular-nums">
                                {isHi ? 'जारी:' : 'Issued:'} {formatDateDisplay(app.issueDate)}
                              </p>
                            )}
                            {app.rejectionReason && app.status === 'Rejected' && (
                              <p className="text-[10px] text-rose-700 mt-1 max-w-[140px] whitespace-normal">
                                {app.rejectionReason}
                              </p>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              {app.status !== 'Approved' && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleApprove(app)}
                                  className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                  title={isHi ? 'स्वीकृत करें और कार्ड नंबर जारी करें' : 'Approve & Issue Card'}
                                >
                                  {busy ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  )}
                                  <span>{isHi ? 'Approve' : 'Approve'}</span>
                                </button>
                              )}

                              {app.status !== 'Rejected' && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => {
                                    setRejectModalApp(app);
                                    setRejectReason(app.rejectionReason || '');
                                  }}
                                  className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                  title={isHi ? 'अस्वीकृत करें' : 'Reject'}
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>{isHi ? 'Reject' : 'Reject'}</span>
                                </button>
                              )}

                              {app.status === 'Approved' && (
                                <button
                                  type="button"
                                  onClick={() => setCardModalApp(app)}
                                  className="px-2.5 py-1.5 bg-[#9a3412] hover:bg-[#7c2d12] text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                  title={isHi ? 'डिजिटल कार्ड देखें व डाउनलोड करें' : 'View & Download Card'}
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>{isHi ? 'कार्ड' : 'Card'}</span>
                                </button>
                              )}

                              {(app.status === 'Approved' || app.status === 'Rejected') && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    sendSeniorStatusSms(
                                      app,
                                      app.status === 'Approved' ? 'Approved' : 'Rejected',
                                      app.rejectionReason
                                    )
                                  }
                                  className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-lg cursor-pointer"
                                  title={isHi ? 'SMS / WhatsApp भेजें' : 'Send Status SMS / WhatsApp'}
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => setEditApp({ ...app })}
                                className="p-1.5 bg-stone-100 hover:bg-amber-100 text-stone-700 hover:text-amber-950 rounded-lg cursor-pointer"
                                title={isHi ? 'जानकारी एडिट करें' : 'Edit Application'}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => openLogServiceFor(app)}
                                className="p-1.5 bg-amber-50 hover:bg-amber-100 text-[#9a3412] border border-amber-200 rounded-lg cursor-pointer"
                                title={isHi ? 'सहायता सेवा दर्ज करें' : 'Log Assistance Service'}
                              >
                                <HandHeart className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteConfirm({
                                    kind: 'application',
                                    id: app.id,
                                    label: `${app.fullName} (${app.applicationNumber})`,
                                  })
                                }
                                className="p-1.5 bg-stone-100 hover:bg-rose-100 text-stone-600 hover:text-rose-700 rounded-lg cursor-pointer"
                                title={isHi ? 'हटाएं' : 'Delete'}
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
        </div>
      )}

      {/* =========================================================
          SUB-VIEW B: सहायता एवं सेवा प्रबंधन (ASSISTANCE & SERVICE LOG)
      ========================================================= */}
      {subView === 'services' && (
        <div key="services" className="space-y-5 lkst-tab-open">
          {/* Mandatory Policy Reminder Banner */}
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 text-xs sm:text-sm text-amber-950 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#9a3412] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                {isHi ? 'सेवा एवं सहायता नीति (अत्यंत आवश्यक)' : 'Assistance & Service Policy Notice'}
              </p>
              <p className="mt-0.5 text-amber-900">
                {isHi
                  ? 'इन सेवाओं का लाभ केवल बुजुर्ग सम्मान कार्ड होने मात्र से स्वतः सुनिश्चित नहीं होता; सहायता संस्था की पात्रता, प्राथमिकता और उपलब्ध संसाधनों के अनुसार प्रदान की जाएगी।'
                  : 'Holding a Senior Citizen Respect Card alone does not automatically guarantee services; all assistance is provided according to Trust eligibility, priority need, and available resources.'}
              </p>
            </div>
          </div>

          {/* 5 Service Categories Overview Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {SERVICE_KEYS.map((key) => {
              const meta = SENIOR_RESPECT_SERVICES_META[key];
              const count = serviceLogs.filter((s) => s.serviceType === key).length;
              const active = serviceTypeFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setServiceTypeFilter(active ? 'All' : key)}
                  className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#9a3412] text-white border-[#7c2d12]'
                      : 'bg-white text-stone-800 border-amber-200 hover:bg-amber-50'
                  }`}
                >
                  <p className={`text-xs font-bold leading-snug ${active ? 'text-white' : 'text-[#9a3412]'}`}>
                    {isHi ? meta.hi : meta.en}
                  </p>
                  <p className={`text-xl font-extrabold tabular-nums mt-1.5 ${active ? 'text-amber-200' : 'text-stone-900'}`}>
                    {count}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Service Search + Action Bar */}
          <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
                placeholder={
                  isHi
                    ? 'बुजुर्ग का नाम, कार्ड नं., विवरण या स्थान खोजें...'
                    : 'Search by elder name, card no, details, or location...'
                }
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="flex items-center gap-2">
              {serviceTypeFilter !== 'All' && (
                <button
                  type="button"
                  onClick={() => setServiceTypeFilter('All')}
                  className="px-3 py-2 text-xs font-bold text-stone-600 hover:text-stone-900 underline cursor-pointer"
                >
                  {isHi ? 'सभी श्रेणियां दिखाएं' : 'Show All Categories'}
                </button>
              )}
              <button
                type="button"
                onClick={() => openLogServiceFor()}
                disabled={applications.length === 0}
                className="px-4 py-2 bg-[#9a3412] hover:bg-[#7c2d12] disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isHi ? 'सेवा रिकॉर्ड जोड़ें' : 'Add Service Record'}</span>
              </button>
            </div>
          </div>

          {/* Service Logs Table */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
            {filteredServices.length === 0 ? (
              <div className="py-14 text-center px-6">
                <HandHeart className="w-10 h-10 text-amber-300 mx-auto mb-2.5" />
                <p className="text-sm font-bold text-stone-800">
                  {isHi ? 'अभी कोई सेवा रिकॉर्ड दर्ज नहीं है' : 'No assistance records logged yet'}
                </p>
                <p className="text-xs text-stone-500 mt-1">
                  {isHi
                    ? 'भोजन, वस्त्र, स्वास्थ्य या सामाजिक सम्मान सेवा प्रदान करने के बाद यहाँ रिकॉर्ड सुरक्षित करें।'
                    : 'Record food, clothing, health, or elder respect assistance provided by the Trust.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[820px]">
                  <thead>
                    <tr className="bg-amber-50/90 border-b border-amber-200 text-[11px] font-bold text-amber-950 uppercase tracking-wider">
                      <th className="py-3 px-4">{isHi ? 'दिनांक' : 'Date'}</th>
                      <th className="py-3 px-4">{isHi ? 'वरिष्ठ नागरिक / कार्ड नं.' : 'Elder / Card No.'}</th>
                      <th className="py-3 px-4">{isHi ? 'सेवा श्रेणी' : 'Service Category'}</th>
                      <th className="py-3 px-4">{isHi ? 'विवरण व स्थान' : 'Details & Location'}</th>
                      <th className="py-3 px-4">{isHi ? 'प्रदानकर्ता' : 'Provided By'}</th>
                      <th className="py-3 px-4 text-right">{isHi ? 'हटाएं' : 'Delete'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-xs sm:text-sm">
                    {filteredServices.map((log) => {
                      const meta = SENIOR_RESPECT_SERVICES_META[log.serviceType];
                      return (
                        <tr key={log.id} className="hover:bg-amber-50/35 align-top">
                          <td className="py-3 px-4 whitespace-nowrap font-mono text-xs text-stone-700 tabular-nums">
                            {formatDateDisplay(log.serviceDate)}
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-bold text-stone-900">{log.beneficiaryName}</p>
                            <p className="font-mono text-[11px] text-[#9a3412] mt-0.5">
                              {log.cardNumber || (isHi ? 'आवेदन स्तर' : 'Application stage')}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-block px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-[#9a3412] text-[11px] font-bold">
                              {isHi ? meta?.hi : meta?.en}
                            </span>
                          </td>
                          <td className="py-3 px-4 max-w-[300px]">
                            <p className="text-xs text-stone-800">{log.details}</p>
                            {log.location && (
                              <p className="text-[11px] text-stone-500 mt-0.5">{log.location}</p>
                            )}
                            {log.remarks && (
                              <p className="text-[11px] text-amber-900 mt-0.5 italic">{log.remarks}</p>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs text-stone-700">{log.providedBy}</td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteConfirm({
                                  kind: 'service',
                                  id: log.id,
                                  label: `${log.beneficiaryName} — ${isHi ? meta?.hi : meta?.en}`,
                                })
                              }
                              className="p-1.5 bg-stone-100 hover:bg-rose-100 text-stone-600 hover:text-rose-700 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 1: DIGITAL CARD VIEW, DOWNLOAD & PRINT
      ========================================================= */}
      {cardModalApp && (
        <div className="fixed inset-0 z-50 bg-stone-950/65 backdrop-blur-xs overflow-y-auto p-4 flex items-start sm:items-center justify-center">
          <div className="bg-white rounded-2xl shadow-2xl border border-amber-300 max-w-4xl w-full p-5 sm:p-6 my-6 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-amber-100 pb-3">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#7c2d12]">
                  {isHi ? 'डिजिटल बुजुर्ग सम्मान कार्ड — डाउनलोड व प्रिंट' : 'Digital Senior Citizen Respect Card — Download & Print'}
                </h3>
                <p className="text-xs text-stone-600 font-mono">
                  {cardModalApp.fullName} • {cardModalApp.cardNumber || cardModalApp.applicationNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCardModalApp(null)}
                className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <SeniorRespectDigitalCard
              card={{
                applicationNumber: cardModalApp.applicationNumber,
                cardNumber: cardModalApp.cardNumber,
                fullName: cardModalApp.fullName,
                issueDate: cardModalApp.issueDate,
                photoUrl: cardModalApp.photoUrl,
                gender: cardModalApp.gender,
                status: cardModalApp.status,
              }}
              settings={settings}
              language={language}
              showActions
            />
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 2: VIEW / EDIT APPLICATION (ALL 15 FIELDS + ID PROOF)
      ========================================================= */}
      {editApp && (
        <div className="fixed inset-0 z-50 bg-stone-950/65 backdrop-blur-xs overflow-y-auto p-4 flex items-start justify-center">
          <div className="bg-white rounded-2xl shadow-2xl border border-amber-300 max-w-3xl w-full p-5 sm:p-6 my-6">
            <div className="flex items-center justify-between gap-3 border-b border-amber-100 pb-3 mb-4">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#7c2d12]">
                  {isHi ? 'आवेदन विवरण देखें / एडिट करें' : 'View / Edit Application Details'}
                </h3>
                <p className="text-xs text-stone-500 font-mono">
                  {editApp.applicationNumber}
                  {editApp.cardNumber ? ` • ${editApp.cardNumber}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditApp(null)}
                className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs sm:text-sm">
              {/* Photo + ID Proof Preview Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-amber-50/70 p-4 rounded-xl border border-amber-200">
                <div className="flex items-center gap-3">
                  <img
                    src={getCardPhotoUrl({
                      photoUrl: editApp.photoUrl,
                      fullName: editApp.fullName,
                      gender: editApp.gender,
                    })}
                    alt={editApp.fullName}
                    className="w-16 h-20 rounded-xl object-cover object-top border border-amber-300 bg-white shrink-0"
                  />
                  <div className="space-y-1.5">
                    <p className="font-bold text-stone-800 text-xs">{isHi ? 'बुजुर्ग की फोटो' : 'Elder Photograph'}</p>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg text-xs font-bold text-[#9a3412] cursor-pointer">
                      {editPhotoBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                      <span>{isHi ? 'फोटो बदलें' : 'Replace Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleEditPhotoUpload(e.target.files?.[0])}
                      />
                    </label>
                  </div>
                </div>

                <div className="flex flex-col justify-center space-y-1.5">
                  <p className="font-bold text-stone-800 text-xs">
                    {isHi ? 'पहचान प्रमाण (वैकल्पिक — केवल एडमिन के लिए)' : 'ID Proof (Optional — Admin Only)'}
                  </p>
                  {editApp.idProofUrl ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={editApp.idProofUrl}
                        download={editApp.idProofName || `${editApp.applicationNumber}-id-proof`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 border border-emerald-300 rounded-lg text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{editApp.idProofName || (isHi ? 'दस्तावेज़ डाउनलोड' : 'Download Proof')}</span>
                      </a>
                    </div>
                  ) : (
                    <p className="text-xs text-stone-500">{isHi ? 'कोई दस्तावेज़ संलग्न नहीं' : 'No document attached'}</p>
                  )}
                  <label className="inline-flex w-fit items-center gap-1.5 px-3 py-1.5 bg-white border border-stone-300 hover:bg-stone-100 rounded-lg text-xs font-bold text-stone-700 cursor-pointer">
                    {editProofBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    <span>{isHi ? 'नया प्रमाण अपलोड करें' : 'Upload / Replace Proof'}</span>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={(e) => handleEditProofUpload(e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>

              {/* 15 Form Fields Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {isHi ? '1. बुजुर्ग का पूरा नाम *' : '1. Full Name *'}
                  </label>
                  <input
                    required
                    value={editApp.fullName}
                    onChange={(e) => setEditApp({ ...editApp, fullName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {isHi ? '2. पिता/पति/पत्नी का नाम *' : '2. Father/Husband/Spouse Name *'}
                  </label>
                  <input
                    required
                    value={editApp.guardianName}
                    onChange={(e) => setEditApp({ ...editApp, guardianName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {isHi ? '3. जन्मतिथि *' : '3. Date of Birth *'}
                  </label>
                  <input
                    type="date"
                    required
                    value={editApp.dob}
                    onChange={(e) =>
                      setEditApp({
                        ...editApp,
                        dob: e.target.value,
                        age: calcAgeFromDob(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      {isHi ? '4. आयु *' : '4. Age *'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={130}
                      required
                      value={editApp.age}
                      onChange={(e) => setEditApp({ ...editApp, age: Number(e.target.value) || 60 })}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      {isHi ? '5. लिंग *' : '5. Gender *'}
                    </label>
                    <select
                      value={editApp.gender}
                      onChange={(e) =>
                        setEditApp({ ...editApp, gender: e.target.value as 'Male' | 'Female' | 'Other' })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white"
                    >
                      <option value="Male">{isHi ? 'पुरुष (Male)' : 'Male'}</option>
                      <option value="Female">{isHi ? 'महिला (Female)' : 'Female'}</option>
                      <option value="Other">{isHi ? 'अन्य (Other)' : 'Other'}</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {isHi ? '6. मोबाइल नंबर *' : '6. Mobile Number *'}
                  </label>
                  <input
                    required
                    value={editApp.mobile}
                    onChange={(e) => setEditApp({ ...editApp, mobile: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {isHi ? '7. वैकल्पिक संपर्क नंबर' : '7. Alternate Contact'}
                  </label>
                  <input
                    value={editApp.alternateMobile || ''}
                    onChange={(e) => setEditApp({ ...editApp, alternateMobile: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {isHi ? '8. पूरा पता *' : '8. Full Address *'}
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={editApp.address}
                    onChange={(e) => setEditApp({ ...editApp, address: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {isHi ? '9. पंचायत / वार्ड *' : '9. Panchayat / Ward *'}
                  </label>
                  <input
                    required
                    value={editApp.panchayatWard}
                    onChange={(e) => setEditApp({ ...editApp, panchayatWard: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      {isHi ? '10. जिला *' : '10. District *'}
                    </label>
                    <input
                      required
                      value={editApp.district}
                      onChange={(e) => setEditApp({ ...editApp, district: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      {isHi ? 'राज्य *' : 'State *'}
                    </label>
                    <input
                      required
                      value={editApp.state}
                      onChange={(e) => setEditApp({ ...editApp, state: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {isHi ? '11. परिवार में संपर्क व्यक्ति *' : '11. Family Contact Person *'}
                  </label>
                  <input
                    required
                    value={editApp.familyContactName}
                    onChange={(e) => setEditApp({ ...editApp, familyContactName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {isHi ? '12. आपातकालीन संपर्क नंबर *' : '12. Emergency Contact *'}
                  </label>
                  <input
                    required
                    value={editApp.emergencyContact}
                    onChange={(e) => setEditApp({ ...editApp, emergencyContact: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {isHi ? '15. विशेष सहायता की आवश्यकता' : '15. Special Assistance Needed'}
                  </label>
                  <textarea
                    rows={2}
                    value={editApp.specialAssistance || ''}
                    onChange={(e) => setEditApp({ ...editApp, specialAssistance: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {isHi ? 'एडमिन टिप्पणी (आंतरिक)' : 'Admin Remarks (Internal)'}
                  </label>
                  <input
                    value={editApp.adminRemarks || ''}
                    onChange={(e) => setEditApp({ ...editApp, adminRemarks: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setEditApp(null)}
                  className="px-4 py-2 rounded-xl border border-stone-300 text-stone-700 font-bold text-xs cursor-pointer"
                >
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="px-5 py-2 rounded-xl bg-[#9a3412] hover:bg-[#7c2d12] disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {editSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isHi ? 'बदलाव सहेजें' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 3: REJECT REASON MODAL
      ========================================================= */}
      {rejectModalApp && (
        <div className="fixed inset-0 z-50 bg-stone-950/65 backdrop-blur-xs p-4 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-2xl border border-rose-200 max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-rose-900">
                {isHi ? 'आवेदन अस्वीकृत (Reject) करें' : 'Reject Application'}
              </h3>
              <button
                type="button"
                onClick={() => setRejectModalApp(null)}
                className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-stone-600">
              <strong>{rejectModalApp.fullName}</strong> ({rejectModalApp.applicationNumber})
            </p>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {isHi ? 'अस्वीकृति का कारण' : 'Reason for Rejection'}
              </label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={
                  isHi
                    ? 'जैसे: आयु पात्रता पूरी नहीं / अस्पष्ट फोटो / डुप्लीकेट आवेदन...'
                    : 'e.g., Unclear photograph / incomplete details / duplicate...'
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs sm:text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalApp(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-bold text-stone-700 cursor-pointer"
              >
                {isHi ? 'रद्द करें' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={decisionBusyId === rejectModalApp.id}
                onClick={handleConfirmReject}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {decisionBusyId === rejectModalApp.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isHi ? 'अस्वीकृत करें' : 'Confirm Reject'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 4: LOG ASSISTANCE / CARE SERVICE MODAL
      ========================================================= */}
      {showServiceModal && (
        <div className="fixed inset-0 z-50 bg-stone-950/65 backdrop-blur-xs p-4 flex items-center justify-center overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-amber-300 max-w-lg w-full p-5 sm:p-6 my-6">
            <div className="flex items-center justify-between border-b border-amber-100 pb-3 mb-4">
              <h3 className="text-base font-extrabold text-[#7c2d12]">
                {isHi ? 'सहायता एवं सेवा रिकॉर्ड दर्ज करें' : 'Record Assistance & Care Service'}
              </h3>
              <button
                type="button"
                onClick={() => setShowServiceModal(false)}
                className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveServiceLog} className="space-y-3.5 text-xs sm:text-sm">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {isHi ? 'वरिष्ठ नागरिक चुनें *' : 'Select Senior Citizen *'}
                </label>
                <select
                  required
                  value={serviceForm.applicationId}
                  onChange={(e) => setServiceForm({ ...serviceForm, applicationId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white"
                >
                  <option value="">{isHi ? '-- बुजुर्ग का चयन करें --' : '-- Select Elder --'}</option>
                  {applications.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.fullName} — {a.cardNumber || a.applicationNumber} ({a.status})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {isHi ? 'सेवा का प्रकार *' : 'Service Category *'}
                  </label>
                  <select
                    required
                    value={serviceForm.serviceType}
                    onChange={(e) =>
                      setServiceForm({
                        ...serviceForm,
                        serviceType: e.target.value as SeniorRespectServiceType,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white"
                  >
                    {SERVICE_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {isHi ? SENIOR_RESPECT_SERVICES_META[key].hi : SENIOR_RESPECT_SERVICES_META[key].en}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {isHi ? 'सेवा की तिथि *' : 'Service Date *'}
                  </label>
                  <input
                    type="date"
                    required
                    value={serviceForm.serviceDate}
                    onChange={(e) => setServiceForm({ ...serviceForm, serviceDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {isHi ? 'प्रदत्त सहायता का विवरण *' : 'Assistance Details *'}
                </label>
                <textarea
                  rows={3}
                  required
                  value={serviceForm.details}
                  onChange={(e) => setServiceForm({ ...serviceForm, details: e.target.value })}
                  placeholder={
                    isHi
                      ? 'जैसे: मासिक राशन किट व गर्म कंबल प्रदान किया गया / निःशुल्क नेत्र जांच एवं दवाएं...'
                      : 'e.g., Monthly dry ration kit & winter blanket / free health checkup & medicines...'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-300"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {isHi ? 'स्थान (Location)' : 'Location'}
                  </label>
                  <input
                    value={serviceForm.location}
                    onChange={(e) => setServiceForm({ ...serviceForm, location: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {isHi ? 'द्वारा प्रदान (Provided By)' : 'Provided By'}
                  </label>
                  <input
                    value={serviceForm.providedBy}
                    onChange={(e) => setServiceForm({ ...serviceForm, providedBy: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {isHi ? 'अतिरिक्त टिप्पणी' : 'Remarks (Optional)'}
                </label>
                <input
                  value={serviceForm.remarks}
                  onChange={(e) => setServiceForm({ ...serviceForm, remarks: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300"
                />
              </div>

              <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                {isHi
                  ? 'नोट: सहायता संस्था की पात्रता और उपलब्ध संसाधनों के अनुसार प्रदान की जाती है।'
                  : 'Note: Assistance is provided strictly per Trust eligibility and available resources.'}
              </p>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowServiceModal(false)}
                  className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-bold text-stone-700 cursor-pointer"
                >
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={serviceSaving}
                  className="px-5 py-2 rounded-xl bg-[#9a3412] hover:bg-[#7c2d12] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {serviceSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isHi ? 'सेवा रिकॉर्ड सहेजें' : 'Save Service Record'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 5: INLINE DELETE CONFIRMATION (NO window.confirm)
      ========================================================= */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 bg-stone-950/65 backdrop-blur-xs p-4 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-2xl border border-rose-200 max-w-md w-full p-5 space-y-4">
            <h3 className="text-base font-extrabold text-rose-900">
              {isHi ? 'हटाने की पुष्टि करें' : 'Confirm Permanent Delete'}
            </h3>
            <p className="text-xs sm:text-sm text-stone-700">
              {isHi
                ? `क्या आप वाकई "${deleteConfirm.label}" को स्थायी रूप से हटाना चाहते हैं?`
                : `Are you sure you want to permanently delete "${deleteConfirm.label}"?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-bold text-stone-700 cursor-pointer"
              >
                {isHi ? 'नहीं, रद्द करें' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={deleteBusy}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {deleteBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isHi ? 'हाँ, हटाएं' : 'Yes, Delete'}</span>
              </button>
            </div>
          </div>
        </div>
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
