import { supabase } from './supabase';
import {
  SeniorRespectApplication,
  SeniorRespectServiceLog,
  SeniorRespectServiceType,
  SeniorRespectStatus,
  SeniorRespectVerificationResult,
} from '../types';
import { safeSetItem } from '../utils/safeStorage';

const LOCAL_APPS_KEY = 'lkst_senior_respect_apps_v1';
const LOCAL_SERVICES_KEY = 'lkst_senior_respect_services_v1';

export const SENIOR_RESPECT_SERVICES_META: Record<
  SeniorRespectServiceType,
  { hi: string; en: string; descHi: string; descEn: string }
> = {
  food_annadaan: {
    hi: 'भोजन एवं अन्नदान सेवा',
    en: 'Food & Annadaan Service',
    descHi: 'जरूरतमंद वरिष्ठ नागरिकों को पौष्टिक भोजन एवं राशन सहायता।',
    descEn: 'Nutritious meals and dry ration assistance for needy senior citizens.',
  },
  clothing_distribution: {
    hi: 'वस्त्र वितरण',
    en: 'Clothing Distribution',
    descHi: 'मौसम के अनुसार स्वच्छ वस्त्र, कंबल एवं आवश्यक परिधान वितरण।',
    descEn: 'Seasonal clothing, winter blankets, and essential garments distribution.',
  },
  health_assistance: {
    hi: 'स्वास्थ्य सहायता',
    en: 'Health Assistance',
    descHi: 'निःशुल्क स्वास्थ्य जांच शिविर, दवाएं एवं प्राथमिक चिकित्सा सहयोग।',
    descEn: 'Free health checkup camps, essential medicines, and primary medical aid.',
  },
  needy_elder_support: {
    hi: 'जरूरतमंद बुजुर्गों की सहायता',
    en: 'Needy Elder Support',
    descHi: 'आर्थिक रूप से कमजोर, असहाय एवं एकाकी बुजुर्गों को प्राथमिकता सहायता।',
    descEn: 'Priority relief and welfare support for economically weak and lonely elders.',
  },
  respect_social_support: {
    hi: 'सम्मान एवं सामाजिक सहयोग',
    en: 'Respect & Social Support',
    descHi: 'वरिष्ठ नागरिक सम्मान समारोह, परामर्श एवं सामाजिक देखभाल।',
    descEn: 'Elder honour programs, counselling, and dignified community companionship.',
  },
};

function getAdminToken(): string | null {
  try {
    return localStorage.getItem('lkst_admin_token');
  } catch {
    return null;
  }
}

function readLocalApps(): SeniorRespectApplication[] {
  try {
    const raw = localStorage.getItem(LOCAL_APPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalApps(apps: SeniorRespectApplication[]) {
  safeSetItem(LOCAL_APPS_KEY, JSON.stringify(apps));
}

function readLocalServices(): SeniorRespectServiceLog[] {
  try {
    const raw = localStorage.getItem(LOCAL_SERVICES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalServices(logs: SeniorRespectServiceLog[]) {
  safeSetItem(LOCAL_SERVICES_KEY, JSON.stringify(logs));
}

function mapSupabaseAppRow(row: any): SeniorRespectApplication {
  return {
    id: row.id,
    applicationNumber: row.application_number,
    cardNumber: row.card_number || undefined,
    verificationToken: row.verification_token || undefined,
    fullName: row.full_name,
    guardianName: row.guardian_name,
    dob: row.dob,
    age: Number(row.age || 60),
    gender: row.gender || 'Male',
    mobile: row.mobile,
    alternateMobile: row.alternate_mobile || undefined,
    address: row.address,
    panchayatWard: row.panchayat_ward,
    district: row.district,
    state: row.state || 'Bihar',
    familyContactName: row.family_contact_name,
    emergencyContact: row.emergency_contact,
    photoUrl: row.photo_url || undefined,
    idProofUrl: row.id_proof_url || undefined,
    idProofName: row.id_proof_name || undefined,
    specialAssistance: row.special_assistance || undefined,
    status: row.status || 'Pending',
    issueDate: row.issue_date || undefined,
    adminRemarks: row.admin_remarks || undefined,
    rejectionReason: row.rejection_reason || undefined,
    approvedBy: row.approved_by || undefined,
    approvedAt: row.approved_at || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at || undefined,
  };
}

function mapSupabaseServiceRow(row: any): SeniorRespectServiceLog {
  return {
    id: row.id,
    applicationId: row.application_id,
    cardNumber: row.card_number || undefined,
    beneficiaryName: row.beneficiary_name,
    serviceType: row.service_type,
    serviceDate: row.service_date,
    details: row.details,
    location: row.location || undefined,
    providedBy: row.provided_by || 'Luv Kush Seva Trust',
    remarks: row.remarks || undefined,
    createdAt: row.created_at,
  };
}

async function parseJsonSafe(res: Response): Promise<any | null> {
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (!ct.includes('application/json')) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export interface SeniorRespectRegisterInput {
  fullName: string;
  guardianName: string;
  dob: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  mobile: string;
  alternateMobile?: string;
  address: string;
  panchayatWard: string;
  district: string;
  state: string;
  familyContactName: string;
  emergencyContact: string;
  photoUrl?: string;
  idProofUrl?: string;
  idProofName?: string;
  specialAssistance?: string;
}

export const SeniorRespectService = {
  /**
   * 1. Public Registration with Duplicate Prevention
   * Tries Express API -> Supabase SECURITY DEFINER RPC -> Local fallback (if SQL migration not yet run)
   */
  async registerApplication(input: SeniorRespectRegisterInput): Promise<{
    success: boolean;
    applicationNumber?: string;
    id?: string;
    savedToCloud?: boolean;
    duplicate?: boolean;
    existingApplicationNumber?: string;
    migrationPending?: boolean;
    error?: string;
  }> {
    const cleanMobile = input.mobile.replace(/\D/g, '').slice(-10);
    const cleanEmergency = input.emergencyContact.replace(/\D/g, '').slice(-10);

    // Path A: Express Server API (when SUPABASE_SERVICE_ROLE_KEY is configured)
    try {
      const res = await fetch('/api/senior-respect/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await parseJsonSafe(res);
      if (data) {
        if (res.status === 409 && data.code === 'DUPLICATE_REGISTRATION') {
          return {
            success: false,
            duplicate: true,
            existingApplicationNumber: data.existingApplicationNumber,
            error: data.error,
          };
        }
        if (res.ok && data.success && data.application?.applicationNumber) {
          return {
            success: true,
            id: data.application.id,
            applicationNumber: data.application.applicationNumber,
            savedToCloud: true,
          };
        }
        if (res.status === 400) {
          return { success: false, error: data.error };
        }
      }
    } catch {
      // Proceed to Supabase RPC path
    }

    // Path B: Direct Supabase SECURITY DEFINER RPC (works on static/Vercel hosts too!)
    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc('register_senior_respect_application', {
        p_full_name: input.fullName.trim(),
        p_guardian_name: input.guardianName.trim(),
        p_dob: input.dob.trim(),
        p_age: Math.round(Number(input.age) || 60),
        p_gender: input.gender,
        p_mobile: cleanMobile,
        p_alternate_mobile: input.alternateMobile?.replace(/\D/g, '').slice(-10) || null,
        p_address: input.address.trim(),
        p_panchayat_ward: input.panchayatWard.trim(),
        p_district: input.district.trim(),
        p_state: input.state.trim() || 'Bihar',
        p_family_contact_name: input.familyContactName.trim(),
        p_emergency_contact: cleanEmergency,
        p_photo_url: input.photoUrl || null,
        p_id_proof_url: input.idProofUrl || null,
        p_id_proof_name: input.idProofName || null,
        p_special_assistance: input.specialAssistance?.trim() || null,
      });

      if (!rpcErr && rpcData) {
        if (rpcData.code === 'DUPLICATE_REGISTRATION') {
          return {
            success: false,
            duplicate: true,
            existingApplicationNumber: rpcData.existingApplicationNumber,
            error: rpcData.error,
          };
        }
        if (rpcData.success && rpcData.applicationNumber) {
          return {
            success: true,
            id: rpcData.id,
            applicationNumber: rpcData.applicationNumber,
            savedToCloud: true,
          };
        }
        if (rpcData.error) {
          return { success: false, error: rpcData.error };
        }
      }
    } catch {
      // Fallback below if SQL migration hasn't been executed yet in Supabase
    }

    // Path C: Local storage resilience (prevents duplicate locally too, marks migrationPending)
    const localApps = readLocalApps();
    const dup = localApps.find(
      (a) =>
        a.status !== 'Rejected' &&
        a.mobile.replace(/\D/g, '').slice(-10) === cleanMobile &&
        (a.dob === input.dob || a.fullName.trim().toLowerCase() === input.fullName.trim().toLowerCase())
    );
    if (dup) {
      return {
        success: false,
        duplicate: true,
        existingApplicationNumber: dup.applicationNumber,
        error: `Duplicate registration blocked. Existing Application: ${dup.applicationNumber}`,
      };
    }

    const yr = new Date().getFullYear();
    const serial = String(1001 + localApps.length).padStart(4, '0');
    const appNumber = `LKST-SRC-APP-${yr}-${serial}`;
    const nowIso = new Date().toISOString();
    const newRecord: SeniorRespectApplication = {
      id: `src-local-${Date.now()}`,
      applicationNumber: appNumber,
      fullName: input.fullName.trim(),
      guardianName: input.guardianName.trim(),
      dob: input.dob.trim(),
      age: Math.round(Number(input.age) || 60),
      gender: input.gender,
      mobile: cleanMobile,
      alternateMobile: input.alternateMobile?.replace(/\D/g, '').slice(-10) || undefined,
      address: input.address.trim(),
      panchayatWard: input.panchayatWard.trim(),
      district: input.district.trim(),
      state: input.state.trim() || 'Bihar',
      familyContactName: input.familyContactName.trim(),
      emergencyContact: cleanEmergency,
      photoUrl: input.photoUrl,
      idProofUrl: input.idProofUrl,
      idProofName: input.idProofName,
      specialAssistance: input.specialAssistance?.trim() || undefined,
      status: 'Pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    writeLocalApps([newRecord, ...localApps]);
    return {
      success: true,
      id: newRecord.id,
      applicationNumber: appNumber,
      savedToCloud: false,
      migrationPending: true,
    };
  },

  /**
   * 2. Public ZERO-PII QR Code / Card Number Validity Check
   */
  async verifyCardByCode(code: string): Promise<SeniorRespectVerificationResult> {
    const clean = code.replace(/[^A-Za-z0-9\-]/g, '').trim().toUpperCase();
    if (clean.length < 6) {
      return { found: false, valid: false };
    }

    // Path A: Express API
    try {
      const res = await fetch(`/api/senior-respect/verify?code=${encodeURIComponent(clean)}`);
      const data = await parseJsonSafe(res);
      if (res.ok && data?.success) {
        return {
          found: Boolean(data.found),
          valid: Boolean(data.valid),
          status: data.status,
          applicationNumber: data.applicationNumber,
          cardNumber: data.cardNumber,
          fullName: data.fullName,
          issueDate: data.issueDate,
          trustName: data.trustName || 'Luv Kush Seva Trust, Rajgir, Bihar',
          founderName: data.founderName || 'Satyendra Kumar',
        };
      }
    } catch {
      // Next path
    }

    // Path B: Supabase Zero-PII RPC
    try {
      const { data, error } = await supabase.rpc('verify_senior_respect_card', { p_code: clean });
      if (!error && Array.isArray(data)) {
        const row = data[0];
        if (row) {
          return {
            found: true,
            valid: row.status === 'Approved' && Boolean(row.card_number),
            status: row.status,
            applicationNumber: row.application_number,
            cardNumber: row.card_number || undefined,
            fullName: row.full_name,
            issueDate: row.issue_date || undefined,
            trustName: row.trust_name || 'Luv Kush Seva Trust, Rajgir, Bihar',
            founderName: row.founder_name || 'Satyendra Kumar',
          };
        }
        return { found: false, valid: false };
      }
    } catch {
      // Fallback to local
    }

    // Path C: Local preview cache (non-PII fields ONLY)
    const match = readLocalApps().find(
      (a) =>
        (a.cardNumber && a.cardNumber.toUpperCase() === clean) ||
        a.applicationNumber.toUpperCase() === clean ||
        (a.verificationToken && a.verificationToken.toUpperCase() === clean)
    );
    if (!match) return { found: false, valid: false };
    return {
      found: true,
      valid: match.status === 'Approved' && Boolean(match.cardNumber),
      status: match.status,
      applicationNumber: match.applicationNumber,
      cardNumber: match.cardNumber,
      fullName: match.fullName,
      issueDate: match.issueDate,
      trustName: 'Luv Kush Seva Trust, Rajgir, Bihar',
      founderName: 'Satyendra Kumar',
    };
  },

  /**
   * 3. Public Self-Service Card Status & Download Lookup (Requires DOB match; card-face fields only)
   */
  async lookupOwnCard(
    query: string,
    dob: string
  ): Promise<{
    found: boolean;
    record?: Pick<
      SeniorRespectApplication,
      'id' | 'applicationNumber' | 'cardNumber' | 'fullName' | 'status' | 'issueDate' | 'photoUrl' | 'rejectionReason' | 'createdAt'
    >;
  }> {
    const cleanQ = query.trim();
    const cleanDob = dob.trim();
    if (cleanQ.length < 6 || cleanDob.length < 8) return { found: false };

    // Path A: Express API
    try {
      const res = await fetch('/api/senior-respect/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: cleanQ, dob: cleanDob }),
      });
      const data = await parseJsonSafe(res);
      if (res.ok && data?.success) {
        return data.record ? { found: true, record: data.record } : { found: false };
      }
    } catch {
      // Next path
    }

    // Path B: Supabase RPC
    try {
      const { data, error } = await supabase.rpc('lookup_senior_respect_card', {
        p_query: cleanQ,
        p_dob: cleanDob,
      });
      if (!error && Array.isArray(data)) {
        const row = data[0];
        if (!row) return { found: false };
        return {
          found: true,
          record: {
            id: row.id,
            applicationNumber: row.application_number,
            cardNumber: row.card_number || undefined,
            fullName: row.full_name,
            status: row.status,
            issueDate: row.issue_date || undefined,
            photoUrl: row.photo_url || undefined,
            rejectionReason: row.rejection_reason || undefined,
            createdAt: row.created_at,
          },
        };
      }
    } catch {
      // Local fallback
    }

    const upper = cleanQ.toUpperCase();
    const digits = cleanQ.replace(/\D/g, '').slice(-10);
    const localMatch = readLocalApps().find(
      (a) =>
        a.dob === cleanDob &&
        (a.applicationNumber.toUpperCase() === upper ||
          (a.cardNumber && a.cardNumber.toUpperCase() === upper) ||
          (digits.length === 10 && a.mobile.replace(/\D/g, '').slice(-10) === digits))
    );
    if (!localMatch) return { found: false };
    return {
      found: true,
      record: {
        id: localMatch.id,
        applicationNumber: localMatch.applicationNumber,
        cardNumber: localMatch.cardNumber,
        fullName: localMatch.fullName,
        status: localMatch.status,
        issueDate: localMatch.issueDate,
        photoUrl: localMatch.photoUrl,
        rejectionReason: localMatch.rejectionReason,
        createdAt: localMatch.createdAt,
      },
    };
  },

  /**
   * 4. Admin: Fetch All Applications
   */
  async adminFetchApplications(): Promise<{
    applications: SeniorRespectApplication[];
    source: 'api' | 'supabase' | 'local';
    migrationRequired?: boolean;
  }> {
    const token = getAdminToken();

    if (token) {
      try {
        const res = await fetch('/api/admin/senior-respect/applications', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await parseJsonSafe(res);
        if (res.ok && data?.success && Array.isArray(data.applications)) {
          writeLocalApps(data.applications);
          return { applications: data.applications, source: 'api' };
        }
        if (data?.code === '42P01' || data?.code === 'PGRST205') {
          return { applications: readLocalApps(), source: 'local', migrationRequired: true };
        }
      } catch {
        // Fallback to direct Supabase Auth
      }
    }

    try {
      const { data, error } = await supabase
        .from('senior_respect_applications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);
      if (!error && Array.isArray(data)) {
        const mapped = data.map(mapSupabaseAppRow);
        writeLocalApps(mapped);
        return { applications: mapped, source: 'supabase' };
      }
      if (error && (error.code === '42P01' || error.code === 'PGRST205')) {
        return { applications: readLocalApps(), source: 'local', migrationRequired: true };
      }
    } catch {
      // Fallback
    }

    return { applications: readLocalApps(), source: 'local', migrationRequired: true };
  },

  /**
   * 5. Admin: Approve / Reject Application (auto-generates Card Number + Issue Date)
   */
  async adminUpdateDecision(
    id: string,
    status: SeniorRespectStatus,
    params?: { adminRemarks?: string; rejectionReason?: string }
  ): Promise<{ success: boolean; application?: SeniorRespectApplication; error?: string }> {
    const token = getAdminToken();

    if (token) {
      try {
        const res = await fetch(`/api/admin/senior-respect/applications/${encodeURIComponent(id)}/decision`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status,
            adminRemarks: params?.adminRemarks,
            rejectionReason: params?.rejectionReason,
          }),
        });
        const data = await parseJsonSafe(res);
        if (res.ok && data?.success && data.application) {
          return { success: true, application: data.application };
        }
      } catch {
        // Next path
      }
    }

    const nowIso = new Date().toISOString();
    const todayDate = nowIso.split('T')[0];

    // Direct Supabase Auth path
    try {
      const { data: existing } = await supabase
        .from('senior_respect_applications')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (existing) {
        let cardNumber = existing.card_number;
        if (status === 'Approved' && !cardNumber) {
          const { data: rpcNum } = await supabase.rpc('generate_senior_respect_card_number');
          cardNumber =
            typeof rpcNum === 'string' && rpcNum.startsWith('LKST-SRC-')
              ? rpcNum
              : `LKST-SRC-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
        }
        const updatePayload: Record<string, any> = {
          status,
          admin_remarks: params?.adminRemarks ?? existing.admin_remarks,
          updated_at: nowIso,
        };
        if (status === 'Approved') {
          updatePayload.card_number = cardNumber;
          updatePayload.issue_date = existing.issue_date || todayDate;
          updatePayload.approved_by = 'Trust Admin';
          updatePayload.approved_at = nowIso;
          updatePayload.rejection_reason = null;
        } else if (status === 'Rejected') {
          updatePayload.rejection_reason = params?.rejectionReason || params?.adminRemarks || null;
        }
        const { data: updated, error } = await supabase
          .from('senior_respect_applications')
          .update(updatePayload)
          .eq('id', id)
          .select('*')
          .single();
        if (!error && updated) {
          return { success: true, application: mapSupabaseAppRow(updated) };
        }
      }
    } catch {
      // Fallback local
    }

    // Local fallback
    const apps = readLocalApps();
    const yr = new Date().getFullYear();
    const issuedCount = apps.filter((a) => Boolean(a.cardNumber)).length;
    let updatedApp: SeniorRespectApplication | undefined;
    const nextApps = apps.map((a) => {
      if (a.id !== id) return a;
      const nextCardNo =
        status === 'Approved'
          ? a.cardNumber || `LKST-SRC-${yr}-${String(issuedCount + 1).padStart(4, '0')}`
          : a.cardNumber;
      updatedApp = {
        ...a,
        status,
        cardNumber: nextCardNo,
        issueDate: status === 'Approved' ? a.issueDate || todayDate : a.issueDate,
        adminRemarks: params?.adminRemarks !== undefined ? params.adminRemarks : a.adminRemarks,
        rejectionReason:
          status === 'Rejected'
            ? params?.rejectionReason || params?.adminRemarks || a.rejectionReason
            : undefined,
        approvedBy: status === 'Approved' ? 'Trust Admin' : a.approvedBy,
        approvedAt: status === 'Approved' ? nowIso : a.approvedAt,
        updatedAt: nowIso,
      };
      return updatedApp;
    });
    writeLocalApps(nextApps);
    return updatedApp ? { success: true, application: updatedApp } : { success: false, error: 'Not found' };
  },

  /**
   * 6. Admin: Edit Application Fields
   */
  async adminUpdateApplication(
    id: string,
    updates: Partial<SeniorRespectApplication>
  ): Promise<{ success: boolean; application?: SeniorRespectApplication; error?: string }> {
    const token = getAdminToken();
    if (token) {
      try {
        const res = await fetch(`/api/admin/senior-respect/applications/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(updates),
        });
        const data = await parseJsonSafe(res);
        if (res.ok && data?.success && data.application) {
          return { success: true, application: data.application };
        }
      } catch {
        // Next path
      }
    }

    const nowIso = new Date().toISOString();
    try {
      const dbUpdates: Record<string, any> = { updated_at: nowIso };
      if (updates.fullName !== undefined) dbUpdates.full_name = updates.fullName;
      if (updates.guardianName !== undefined) dbUpdates.guardian_name = updates.guardianName;
      if (updates.dob !== undefined) dbUpdates.dob = updates.dob;
      if (updates.age !== undefined) dbUpdates.age = updates.age;
      if (updates.gender !== undefined) dbUpdates.gender = updates.gender;
      if (updates.mobile !== undefined) dbUpdates.mobile = updates.mobile.replace(/\D/g, '').slice(-10);
      if (updates.alternateMobile !== undefined) dbUpdates.alternate_mobile = updates.alternateMobile || null;
      if (updates.address !== undefined) dbUpdates.address = updates.address;
      if (updates.panchayatWard !== undefined) dbUpdates.panchayat_ward = updates.panchayatWard;
      if (updates.district !== undefined) dbUpdates.district = updates.district;
      if (updates.state !== undefined) dbUpdates.state = updates.state;
      if (updates.familyContactName !== undefined) dbUpdates.family_contact_name = updates.familyContactName;
      if (updates.emergencyContact !== undefined) dbUpdates.emergency_contact = updates.emergencyContact.replace(/\D/g, '').slice(-10);
      if (updates.specialAssistance !== undefined) dbUpdates.special_assistance = updates.specialAssistance || null;
      if (updates.adminRemarks !== undefined) dbUpdates.admin_remarks = updates.adminRemarks || null;
      if (updates.photoUrl !== undefined) dbUpdates.photo_url = updates.photoUrl;
      if (updates.idProofUrl !== undefined) dbUpdates.id_proof_url = updates.idProofUrl;
      if (updates.idProofName !== undefined) dbUpdates.id_proof_name = updates.idProofName;

      const { data, error } = await supabase
        .from('senior_respect_applications')
        .update(dbUpdates)
        .eq('id', id)
        .select('*')
        .single();
      if (!error && data) {
        return { success: true, application: mapSupabaseAppRow(data) };
      }
    } catch {
      // Fallback local
    }

    let updated: SeniorRespectApplication | undefined;
    const next = readLocalApps().map((a) => {
      if (a.id !== id) return a;
      updated = { ...a, ...updates, updatedAt: nowIso };
      return updated;
    });
    writeLocalApps(next);
    return updated ? { success: true, application: updated } : { success: false, error: 'Not found' };
  },

  /**
   * 7. Admin: Delete Application
   */
  async adminDeleteApplication(id: string): Promise<boolean> {
    const token = getAdminToken();
    if (token) {
      try {
        const res = await fetch(`/api/admin/senior-respect/applications/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await parseJsonSafe(res);
        if (res.ok && data?.success) {
          writeLocalApps(readLocalApps().filter((a) => a.id !== id));
          return true;
        }
      } catch {
        // Next path
      }
    }

    try {
      const { error } = await supabase.from('senior_respect_applications').delete().eq('id', id);
      if (!error) {
        writeLocalApps(readLocalApps().filter((a) => a.id !== id));
        return true;
      }
    } catch {
      // Fallback local
    }

    writeLocalApps(readLocalApps().filter((a) => a.id !== id));
    return true;
  },

  /**
   * 8. Admin: Fetch Assistance & Service Management Logs
   */
  async adminFetchServices(): Promise<SeniorRespectServiceLog[]> {
    const token = getAdminToken();
    if (token) {
      try {
        const res = await fetch('/api/admin/senior-respect/services', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await parseJsonSafe(res);
        if (res.ok && data?.success && Array.isArray(data.services)) {
          writeLocalServices(data.services);
          return data.services;
        }
      } catch {
        // Next path
      }
    }

    try {
      const { data, error } = await supabase
        .from('senior_respect_services')
        .select('*')
        .order('service_date', { ascending: false })
        .limit(500);
      if (!error && Array.isArray(data)) {
        const mapped = data.map(mapSupabaseServiceRow);
        writeLocalServices(mapped);
        return mapped;
      }
    } catch {
      // Fallback
    }

    return readLocalServices();
  },

  /**
   * 9. Admin: Log a Service Provided to an Elder
   */
  async adminLogService(input: {
    applicationId: string;
    cardNumber?: string;
    beneficiaryName: string;
    serviceType: SeniorRespectServiceType;
    serviceDate: string;
    details: string;
    location?: string;
    providedBy?: string;
    remarks?: string;
  }): Promise<{ success: boolean; service?: SeniorRespectServiceLog; error?: string }> {
    const token = getAdminToken();
    if (token) {
      try {
        const res = await fetch('/api/admin/senior-respect/services', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(input),
        });
        const data = await parseJsonSafe(res);
        if (res.ok && data?.success && data.service) {
          return { success: true, service: data.service };
        }
      } catch {
        // Next path
      }
    }

    try {
      const { data, error } = await supabase
        .from('senior_respect_services')
        .insert({
          application_id: input.applicationId,
          card_number: input.cardNumber || null,
          beneficiary_name: input.beneficiaryName,
          service_type: input.serviceType,
          service_date: input.serviceDate,
          details: input.details,
          location: input.location || null,
          provided_by: input.providedBy || 'Luv Kush Seva Trust',
          remarks: input.remarks || null,
        })
        .select('*')
        .single();
      if (!error && data) {
        return { success: true, service: mapSupabaseServiceRow(data) };
      }
    } catch {
      // Fallback local
    }

    const created: SeniorRespectServiceLog = {
      id: `srv-local-${Date.now()}`,
      applicationId: input.applicationId,
      cardNumber: input.cardNumber,
      beneficiaryName: input.beneficiaryName,
      serviceType: input.serviceType,
      serviceDate: input.serviceDate,
      details: input.details,
      location: input.location,
      providedBy: input.providedBy || 'Luv Kush Seva Trust',
      remarks: input.remarks,
      createdAt: new Date().toISOString(),
    };
    writeLocalServices([created, ...readLocalServices()]);
    return { success: true, service: created };
  },

  /**
   * 10. Admin: Delete Service Log
   */
  async adminDeleteService(id: string): Promise<boolean> {
    const token = getAdminToken();
    if (token) {
      try {
        const res = await fetch(`/api/admin/senior-respect/services/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await parseJsonSafe(res);
        if (res.ok && data?.success) {
          writeLocalServices(readLocalServices().filter((s) => s.id !== id));
          return true;
        }
      } catch {
        // Next path
      }
    }

    try {
      const { error } = await supabase.from('senior_respect_services').delete().eq('id', id);
      if (!error) {
        writeLocalServices(readLocalServices().filter((s) => s.id !== id));
        return true;
      }
    } catch {
      // Fallback
    }

    writeLocalServices(readLocalServices().filter((s) => s.id !== id));
    return true;
  },
};
