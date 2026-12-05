import React, { useMemo, useRef, useState } from 'react';
import { useTrust } from '../context/TrustContext';
import { ApplicationStatus, ServiceApplication } from '../types';
import { SupabaseService } from '../lib/supabaseService';
import {
  PrintableKanyaVivahForm,
  KANYA_VIVAH_DOCUMENT_ITEMS,
} from './PrintableKanyaVivahForm';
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
} from 'lucide-react';

export const KanyaVivahAdminPanel: React.FC = () => {
  const {
    applications,
    settings,
    language,
    updateKanyaVivahReview,
    deleteApplication,
    refreshApplications,
  } = useTrust();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [refreshing, setRefreshing] = useState(false);

  // View / Office Review modal state
  const [selectedApp, setSelectedApp] = useState<ServiceApplication | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [printMode, setPrintMode] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);
  const printableFormRef = useRef<HTMLDivElement | null>(null);

  const printIsolatedForm = () => {
    const formEl = printableFormRef.current;
    if (!formEl) {
      window.print();
      return;
    }

    try {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iframe);

      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!doc || !iframe.contentWindow) {
        iframe.remove();
        window.print();
        return;
      }

      doc.open();
      doc.write(`<!doctype html>
<html lang="hi">
<head>
  <meta charset="UTF-8" />
  <style>
    @page { size: A4 portrait; margin: 8mm 10mm; }
    html, body {
      background: #ffffff !important;
      margin: 0 !important;
      padding: 0 !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .print-page {
      box-shadow: none !important;
      margin: 0 auto !important;
      max-width: 100% !important;
      width: 100% !important;
    }
  </style>
</head>
<body></body>
</html>`);
      doc.close();
      doc.title = `कन्या विवाह सहायता आवेदन पत्र - ${selectedApp?.id || ''}`;

      document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
        doc.head.appendChild(doc.importNode(node, true));
      });
      doc.body.appendChild(doc.importNode(formEl, true));

      let cleanedUp = false;
      const cleanup = () => {
        if (cleanedUp) return;
        cleanedUp = true;
        setTimeout(() => {
          iframe.remove();
        }, 300);
      };

      iframe.contentWindow.onafterprint = cleanup;

      const triggerPrint = () => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch {
          cleanup();
          window.print();
        }
        setTimeout(cleanup, 60000);
      };

      const imgs = Array.from(doc.images);
      if (imgs.length === 0) {
        setTimeout(triggerPrint, 200);
      } else {
        let loaded = 0;
        let fired = false;
        const done = () => {
          loaded += 1;
          if (!fired && loaded >= imgs.length) {
            fired = true;
            setTimeout(triggerPrint, 150);
          }
        };
        imgs.forEach((img) => {
          if (img.complete) {
            done();
          } else {
            img.onload = done;
            img.onerror = done;
          }
        });
        setTimeout(() => {
          if (!fired) {
            fired = true;
            triggerPrint();
          }
        }, 1200);
      }
    } catch {
      window.print();
    }
  };

  const handlePrintFormClick = () => {
    if (!printMode) {
      setPrintMode(true);
      setTimeout(() => {
        printIsolatedForm();
      }, 120);
    } else {
      printIsolatedForm();
    }
  };

  // Office Use Editable Fields
  const [editStatus, setEditStatus] = useState<ApplicationStatus>('Pending');
  const [editVerifierNotes, setEditVerifierNotes] = useState('');
  const [editApprovedAssistance, setEditApprovedAssistance] = useState('');
  const [savingReview, setSavingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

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

  const openAppModal = async (app: ServiceApplication, startInPrintMode = false) => {
    setSelectedApp(app);
    setPrintMode(startInPrintMode);
    setEditStatus(app.status);
    setEditVerifierNotes(app.kanyaVivah?.officeVerifierNotes || app.statusRemarks || '');
    setEditApprovedAssistance(app.kanyaVivah?.officeApprovedAssistance || '');
    setReviewFeedback(null);
    setLoadingDetails(true);
    try {
      const full = await SupabaseService.fetchApplicationDetails(app.id);
      if (full) {
        const merged: ServiceApplication = {
          ...app,
          kanyaVivah: full.kanyaVivah || app.kanyaVivah,
          kanyaVivahDocs: full.kanyaVivahDocs || app.kanyaVivahDocs,
        };
        setSelectedApp(merged);
        setEditVerifierNotes(merged.kanyaVivah?.officeVerifierNotes || merged.statusRemarks || '');
        setEditApprovedAssistance(merged.kanyaVivah?.officeApprovedAssistance || '');
      }
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleSaveOfficeReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp || savingReview) return;
    setSavingReview(true);
    setReviewFeedback(null);
    try {
      const res = await updateKanyaVivahReview(selectedApp.id, {
        status: editStatus,
        statusRemarks: editVerifierNotes.trim(),
        officeVerifierNotes: editVerifierNotes.trim(),
        officeApprovedAssistance: editApprovedAssistance.trim(),
        officeVerifiedBy: settings.chairpersonName || 'Trust Admin',
      });
      if (res.success) {
        setSelectedApp((prev) =>
          prev
            ? {
                ...prev,
                status: editStatus,
                statusRemarks: editVerifierNotes.trim(),
                kanyaVivah: prev.kanyaVivah
                  ? {
                      ...prev.kanyaVivah,
                      officeVerifierNotes: editVerifierNotes.trim(),
                      officeApprovedAssistance: editApprovedAssistance.trim(),
                    }
                  : prev.kanyaVivah,
              }
            : null
        );
        setReviewFeedback({
          type: 'success',
          text: 'कार्यालय सत्यापन एवं स्थिति Supabase रिकॉर्ड में सफलतापूर्वक सेव हो गई।',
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
                        {kv?.officeApprovedAssistance && (
                          <span className="block text-[10px] text-emerald-700 font-semibold mt-1 max-w-[150px] truncate" title={kv.officeApprovedAssistance}>
                            स्वीकृत: {kv.officeApprovedAssistance}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openAppModal(app, false)}
                            className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer"
                            title="विवरण देखें और सत्यापित करें"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>देखें / सत्यापित</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openAppModal(app, true)}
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
      {selectedApp && (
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

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPrintMode(!printMode)}
                  className="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  {printMode ? 'सत्यापन फॉर्म पर लौटें' : 'प्रिंट प्रीव्यू देखें'}
                </button>
                <button
                  type="button"
                  onClick={handlePrintFormClick}
                  className="px-3 py-1.5 bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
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

              {printMode ? (
                <div ref={printableFormRef}>
                  <PrintableKanyaVivahForm
                    application={selectedApp}
                    logoUrl={settings.logoUrl}
                  />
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
                        <span>केवल ट्रस्ट कार्यालय के उपयोग हेतु (सत्यापन एवं स्वीकृति)</span>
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
                          आवेदन की स्थिति (Status)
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

                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          सत्यापनकर्ता का नाम व टिप्पणी
                        </label>
                        <input
                          type="text"
                          value={editVerifierNotes}
                          onChange={(e) => setEditVerifierNotes(e.target.value)}
                          placeholder="उदा. सत्येन्द्र कुमार — दस्तावेज़ व आयु सत्यापित, परिवार पात्र है"
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm"
                        />
                      </div>

                      <div className="md:col-span-3">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          स्वीकृत सहायता का विवरण
                        </label>
                        <input
                          type="text"
                          value={editApprovedAssistance}
                          onChange={(e) => setEditApprovedAssistance(e.target.value)}
                          placeholder="उदा. ₹11,000 चेक + राशन सामग्री एवं घरेलू बर्तन सेट स्वीकृत"
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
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
                        <span>{savingReview ? 'सेव हो रहा है...' : 'सत्यापन रिकॉर्ड Supabase में सेव करें'}</span>
                      </button>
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
                  <div ref={printableFormRef}>
                    <PrintableKanyaVivahForm
                      application={selectedApp}
                      logoUrl={settings.logoUrl}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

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
