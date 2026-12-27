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
const CLOUD_APP_CATEGORY = 'senior_respect_card';
const CLOUD_SERVICE_CATEGORY = 'senior_respect_service';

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

function createVerificationToken(): string {
  const yr = new Date().getFullYear();
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `SRCV-${yr}-${rand}`;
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

function mapCloudApplicationRow(row: any): SeniorRespectApplication {
  const raw = row?.raw_data || {};
  return {
    id: row.id,
    applicationNumber: raw.applicationNumber || row.id,
    cardNumber: raw.cardNumber || undefined,
    verificationToken: raw.verificationToken || undefined,
    fullName: row.full_name || raw.fullName || '',
    guardianName: row.father_or_husband_name || raw.guardianName || '',
    dob: row.dob || raw.dob || '',
    age: Number(raw.age || 60),
    gender: row.gender || raw.gender || 'Male',
    mobile: row.mobile || raw.mobile || '',
    alternateMobile: raw.alternateMobile || undefined,
    address: row.address || raw.address || '',
    panchayatWard: raw.panchayatWard || '',
    district: row.district || raw.district || '',
    state: row.state || raw.state || 'Bihar',
    familyContactName: raw.familyContactName || '',
    emergencyContact: raw.emergencyContact || '',
    photoUrl: row.photo_url || raw.photoUrl || undefined,
    idProofUrl: row.aadhaar_front_url || raw.idProofUrl || undefined,
    idProofName: raw.idProofName || undefined,
    specialAssistance: raw.specialAssistance || undefined,
    status: (row.status || raw.status || 'Pending') as SeniorRespectStatus,
    issueDate: raw.issueDate || undefined,
    adminRemarks: raw.adminRemarks ?? row.remarks ?? undefined,
    rejectionReason: raw.rejectionReason || undefined,
    approvedBy: raw.approvedBy || undefined,
    approvedAt: raw.approvedAt || undefined,
    createdAt: row.submitted_at || raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || row.submitted_at || undefined,
  };
}

function toSafeIsoTimestamp(value?: string): string {
  if (!value) return new Date().toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

function buildCloudApplicationRow(app: SeniorRespectApplication): Record<string, any> {
  const safeCreatedAt = toSafeIsoTimestamp(app.createdAt);
  const safeUpdatedAt = toSafeIsoTimestamp(app.updatedAt || safeCreatedAt);
  return {
    id: app.id,
    service_category: CLOUD_APP_CATEGORY,
    service_title_hi: 'बुजुर्ग सम्मान कार्ड',
    full_name: app.fullName || 'Senior Citizen',
    father_or_husband_name: app.guardianName || '',
    dob: app.dob || '',
    gender: app.gender || 'Male',
    mobile: (app.mobile || '').replace(/\D/g, '').slice(-10) || app.mobile || '',
    address: app.address || '',
    state: app.state || 'Bihar',
    district: app.district || '',
    status: app.status || 'Pending',
    submitted_at: safeCreatedAt,
    remarks: app.adminRemarks || app.rejectionReason || null,
    photo_url: app.photoUrl || null,
    aadhaar_front_url: app.idProofUrl || null,
    raw_data: {
      kind: CLOUD_APP_CATEGORY,
      applicationNumber: app.applicationNumber || app.id,
      cardNumber: app.cardNumber || null,
      verificationToken: app.verificationToken || null,
      age: Number(app.age || 60),
      alternateMobile: app.alternateMobile || null,
      panchayatWard: app.panchayatWard || '',
      familyContactName: app.familyContactName || '',
      emergencyContact: app.emergencyContact || '',
      idProofName: app.idProofName || null,
      specialAssistance: app.specialAssistance || null,
      issueDate: app.issueDate || null,
      adminRemarks: app.adminRemarks || null,
      rejectionReason: app.rejectionReason || null,
      approvedBy: app.approvedBy || null,
      approvedAt: app.approvedAt || null,
      createdAt: safeCreatedAt,
      updatedAt: safeUpdatedAt,
    },
  };
}

function mapCloudServiceRow(row: any): SeniorRespectServiceLog {
  const raw = row?.raw_data || {};
  return {
    id: row.id,
    applicationId: raw.applicationId || '',
    cardNumber: raw.cardNumber || undefined,
    beneficiaryName: row.full_name || raw.beneficiaryName || '',
    serviceType: (raw.serviceType || 'food_annadaan') as SeniorRespectServiceType,
    serviceDate: raw.serviceDate || (row.submitted_at ? String(row.submitted_at).split('T')[0] : ''),
    details: raw.details || row.remarks || '',
    location: row.address || raw.location || undefined,
    providedBy: raw.providedBy || 'Luv Kush Seva Trust',
    remarks: raw.remarks || undefined,
    createdAt: row.submitted_at || raw.createdAt || new Date().toISOString(),
  };
}

function buildCloudServiceRow(log: SeniorRespectServiceLog): Record<string, any> {
  return {
    id: log.id,
    service_category: CLOUD_SERVICE_CATEGORY,
    service_title_hi: 'बुजुर्ग सम्मान सेवा रिकॉर्ड',
    full_name: log.beneficiaryName,
    mobile: log.cardNumber || log.applicationId || '0000000000',
    address: log.location || 'Rajgir, Nalanda, Bihar',
    status: 'Completed',
    submitted_at: log.createdAt || new Date().toISOString(),
    remarks: log.details,
    raw_data: {
      kind: CLOUD_SERVICE_CATEGORY,
      applicationId: log.applicationId,
      cardNumber: log.cardNumber || null,
      beneficiaryName: log.beneficiaryName,
      serviceType: log.serviceType,
      serviceDate: log.serviceDate,
      details: log.details,
      location: log.location || null,
      providedBy: log.providedBy || 'Luv Kush Seva Trust',
      remarks: log.remarks || null,
      createdAt: log.createdAt,
    },
  };
}

function computeNextAppNumber(existing: { applicationNumber?: string }[]): string {
  const yr = new Date().getFullYear();
  const prefix = `LKST-SRC-APP-${yr}-`;
  let maxSerial = 1000;
  for (const item of existing) {
    const num = item.applicationNumber || '';
    if (num.startsWith(prefix)) {
      const parsed = parseInt(num.slice(prefix.length), 10);
      if (Number.isFinite(parsed) && parsed > maxSerial) {
        maxSerial = parsed;
      }
    }
  }
  const next = maxSerial + 1;
  return `${prefix}${String(next).padStart(4, '0')}`;
}

function computeNextCardNumber(existing: { cardNumber?: string }[]): string {
  const yr = new Date().getFullYear();
  const prefix = `LKST-SRC-${yr}-`;
  let maxSerial = 0;
  for (const item of existing) {
    const num = item.cardNumber || '';
    if (num.startsWith(prefix)) {
      const parsed = parseInt(num.slice(prefix.length), 10);
      if (Number.isFinite(parsed) && parsed > maxSerial) {
        maxSerial = parsed;
      }
    }
  }
  return `${prefix}${String(maxSerial + 1).padStart(4, '0')}`;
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

export interface SeniorRespectSyncResult {
  syncedCount: number;
  pendingLocalCount: number;
  lastError?: string;
}

let activeSyncPromise: Promise<SeniorRespectSyncResult> | null = null;

export const SeniorRespectService = {
  /**
   * Helper: Count any local-only unsynced applications currently stored in this browser
   */
  getPendingLocalCount(): number {
    return readLocalApps().filter((a) => String(a.id || '').startsWith('src-local-')).length;
  },

  /**
   * 0. Auto-sync any previously saved local-only submissions from this browser up to live Supabase cloud
   * Deduplicates concurrent calls and never discards local records if upload fails.
   */
  async syncPendingLocalApplicationsDetailed(): Promise<SeniorRespectSyncResult> {
    if (activeSyncPromise) {
      return activeSyncPromise;
    }

    activeSyncPromise = (async (): Promise<SeniorRespectSyncResult> => {
      const localApps = readLocalApps();
      const localServices = readLocalServices();
      if (localApps.length === 0 && localServices.length === 0) {
        return { syncedCount: 0, pendingLocalCount: 0 };
      }

      let syncedCount = 0;
      let lastError: string | undefined;

      try {
        if (localApps.length > 0) {
          const { data: cloudRows, error: cloudErr } = await supabase
            .from('applications')
            .select('id, mobile, dob, raw_data')
            .eq('service_category', CLOUD_APP_CATEGORY)
            .limit(500);

          if (cloudErr) {
            lastError = cloudErr.message;
          } else if (Array.isArray(cloudRows)) {
            const existingIds = new Set(cloudRows.map((r: any) => String(r.id).toUpperCase()));
            const existingAppNos = new Set(
              cloudRows.map((r: any) => String(r.raw_data?.applicationNumber || r.id).toUpperCase())
            );
            const existingMobileDob = new Set(
              cloudRows.map((r: any) => `${String(r.mobile || '').replace(/\D/g, '').slice(-10)}|${r.dob || ''}`)
            );

            const updatedLocal: SeniorRespectApplication[] = [];
            for (const app of localApps) {
              const cleanMob = (app.mobile || '').replace(/\D/g, '').slice(-10);
              const appNoUpper = (app.applicationNumber || '').toUpperCase();
              const key = `${cleanMob}|${app.dob || ''}`;
              const alreadyInCloud =
                existingIds.has(String(app.id || '').toUpperCase()) ||
                (appNoUpper && existingAppNos.has(appNoUpper)) ||
                (cleanMob.length === 10 && app.dob && existingMobileDob.has(key));

              if (!alreadyInCloud) {
                const cloudId = String(app.id || '').startsWith('src-local-')
                  ? app.applicationNumber || `LKST-SRC-APP-${Date.now()}`
                  : app.id || app.applicationNumber || `LKST-SRC-APP-${Date.now()}`;
                const normalized: SeniorRespectApplication = {
                  ...app,
                  id: cloudId,
                  applicationNumber: app.applicationNumber || cloudId,
                  mobile: cleanMob || app.mobile,
                  verificationToken: app.verificationToken || createVerificationToken(),
                };
                let { error: upErr } = await supabase
                  .from('applications')
                  .upsert(buildCloudApplicationRow(normalized));

                // Fallback retry: if large ID proof attachment caused payload rejection, upload core record + photo first
                if (upErr && normalized.idProofUrl) {
                  const retryRow = buildCloudApplicationRow({
                    ...normalized,
                    idProofUrl: undefined,
                  });
                  const retry = await supabase.from('applications').upsert(retryRow);
                  upErr = retry.error;
                }

                if (!upErr) {
                  syncedCount += 1;
                  existingIds.add(cloudId.toUpperCase());
                  existingAppNos.add(normalized.applicationNumber.toUpperCase());
                  if (cleanMob.length === 10 && app.dob) {
                    existingMobileDob.add(key);
                  }
                  updatedLocal.push(normalized);
                  continue;
                } else {
                  lastError = upErr.message;
                }
              }
              updatedLocal.push(app);
            }

            if (syncedCount > 0) {
              writeLocalApps(updatedLocal);
            }
          }
        }

        if (localServices.length > 0) {
          const unsyncedServices = localServices.filter((s) => String(s.id || '').startsWith('srv-local-'));
          if (unsyncedServices.length > 0) {
            const nextLogs = [...localServices];
            for (let i = 0; i < nextLogs.length; i++) {
              const log = nextLogs[i];
              if (!String(log.id || '').startsWith('srv-local-')) continue;
              const cloudId = `LKST-SRC-SRV-${Date.now()}-${i}`;
              const normalized = { ...log, id: cloudId };
              const { error: srvErr } = await supabase
                .from('applications')
                .upsert(buildCloudServiceRow(normalized));
              if (!srvErr) {
                nextLogs[i] = normalized;
              }
            }
            writeLocalServices(nextLogs);
          }
        }
      } catch (err: any) {
        lastError = err?.message || 'Cloud sync failed';
      }

      const pendingLocalCount = readLocalApps().filter((a) =>
        String(a.id || '').startsWith('src-local-')
      ).length;
      return { syncedCount, pendingLocalCount, lastError };
    })();

    try {
      return await activeSyncPromise;
    } finally {
      activeSyncPromise = null;
    }
  },

  async syncPendingLocalApplications(): Promise<number> {
    const res = await this.syncPendingLocalApplicationsDetailed();
    return res.syncedCount;
  },

  /**
   * 1. Public Registration with Duplicate Prevention
   * Tries Express API -> Dedicated Supabase RPC -> Live Supabase `applications` Cloud Table -> Local fallback (offline only)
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
    const cleanAlt = input.alternateMobile?.replace(/\D/g, '').slice(-10) || undefined;

    // Path A: Express Server API (when SUPABASE_SERVICE_ROLE_KEY & dedicated table are configured)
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
      // Proceed to Supabase paths
    }

    // Path B1: Dedicated Supabase SECURITY DEFINER RPC (if SQL migration was run)
    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc('register_senior_respect_application', {
        p_full_name: input.fullName.trim(),
        p_guardian_name: input.guardianName.trim(),
        p_dob: input.dob.trim(),
        p_age: Math.round(Number(input.age) || 60),
        p_gender: input.gender,
        p_mobile: cleanMobile,
        p_alternate_mobile: cleanAlt || null,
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
      // Proceed to Path B2 (Live Supabase `applications` table)
    }

    // Path B2: Direct Live Supabase Cloud Table (`public.applications` with service_category = 'senior_respect_card')
    try {
      const { data: existingCloud, error: fetchErr } = await supabase
        .from('applications')
        .select('id, full_name, dob, mobile, status, raw_data')
        .eq('service_category', CLOUD_APP_CATEGORY)
        .limit(500);

      if (!fetchErr && Array.isArray(existingCloud)) {
        const mappedExisting = existingCloud.map(mapCloudApplicationRow);
        const dup = mappedExisting.find(
          (a) =>
            a.status !== 'Rejected' &&
            a.mobile.replace(/\D/g, '').slice(-10) === cleanMobile &&
            (a.dob === input.dob.trim() ||
              a.fullName.trim().toLowerCase() === input.fullName.trim().toLowerCase())
        );

        if (dup) {
          return {
            success: false,
            duplicate: true,
            existingApplicationNumber: dup.applicationNumber,
            error: `Duplicate registration blocked. Existing Application: ${dup.applicationNumber}`,
          };
        }

        let appNumber = computeNextAppNumber(mappedExisting);
        const nowIso = new Date().toISOString();
        const buildRecord = (num: string): SeniorRespectApplication => ({
          id: num,
          applicationNumber: num,
          verificationToken: createVerificationToken(),
          fullName: input.fullName.trim(),
          guardianName: input.guardianName.trim(),
          dob: input.dob.trim(),
          age: Math.round(Number(input.age) || 60),
          gender: input.gender,
          mobile: cleanMobile,
          alternateMobile: cleanAlt,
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
        });

        let record = buildRecord(appNumber);
        let { error: insertErr } = await supabase
          .from('applications')
          .insert(buildCloudApplicationRow(record));

        // Handle rare concurrent serial collision by retrying with unique random 4-digit suffix
        if (insertErr && insertErr.code === '23505') {
          const yr = new Date().getFullYear();
          const rand4 = String(Math.floor(1000 + Math.random() * 9000));
          appNumber = `LKST-SRC-APP-${yr}-${rand4}`;
          record = buildRecord(appNumber);
          const retry = await supabase
            .from('applications')
            .insert(buildCloudApplicationRow(record));
          insertErr = retry.error;
        }

        if (!insertErr) {
          const localApps = readLocalApps().filter((a) => a.id !== record.id);
          writeLocalApps([record, ...localApps]);
          return {
            success: true,
            id: record.id,
            applicationNumber: record.applicationNumber,
            savedToCloud: true,
          };
        }
      }
    } catch {
      // Fallback to local offline cache only if network/Supabase is unreachable
    }

    // Path C: Offline local storage resilience (auto-syncs to Supabase once online)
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

    const appNumber = computeNextAppNumber(localApps);
    const nowIso = new Date().toISOString();
    const newRecord: SeniorRespectApplication = {
      id: `src-local-${Date.now()}`,
      applicationNumber: appNumber,
      verificationToken: createVerificationToken(),
      fullName: input.fullName.trim(),
      guardianName: input.guardianName.trim(),
      dob: input.dob.trim(),
      age: Math.round(Number(input.age) || 60),
      gender: input.gender,
      mobile: cleanMobile,
      alternateMobile: cleanAlt,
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

    // Path B1: Dedicated Supabase Zero-PII RPC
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
      // Next path
    }

    // Path B2: Live Supabase `applications` table (returns non-PII verification fields only)
    try {
      const { data, error } = await supabase
        .from('applications')
        .select('id, full_name, status, raw_data')
        .eq('service_category', CLOUD_APP_CATEGORY)
        .limit(500);
      if (!error && Array.isArray(data)) {
        const match = data
          .map(mapCloudApplicationRow)
          .find(
            (a) =>
              (a.cardNumber && a.cardNumber.toUpperCase() === clean) ||
              a.applicationNumber.toUpperCase() === clean ||
              (a.verificationToken && a.verificationToken.toUpperCase() === clean)
          );
        if (match) {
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

    // Ensure any local-only records saved earlier on this mobile are uploaded to Supabase cloud
    this.syncPendingLocalApplications().catch(() => {});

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

    // Path B1: Dedicated Supabase RPC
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
      // Next path
    }

    const upper = cleanQ.toUpperCase();
    const digits = cleanQ.replace(/\D/g, '').slice(-10);

    // Path B2: Live Supabase `applications` table (DOB-verified card-face fields only)
    try {
      const { data, error } = await supabase
        .from('applications')
        .select('id, full_name, dob, mobile, status, submitted_at, photo_url, raw_data')
        .eq('service_category', CLOUD_APP_CATEGORY)
        .eq('dob', cleanDob)
        .limit(100);
      if (!error && Array.isArray(data)) {
        const match = data
          .map(mapCloudApplicationRow)
          .find(
            (a) =>
              a.applicationNumber.toUpperCase() === upper ||
              (a.cardNumber && a.cardNumber.toUpperCase() === upper) ||
              (digits.length === 10 && a.mobile.replace(/\D/g, '').slice(-10) === digits)
          );
        if (match) {
          return {
            found: true,
            record: {
              id: match.id,
              applicationNumber: match.applicationNumber,
              cardNumber: match.cardNumber,
              fullName: match.fullName,
              status: match.status,
              issueDate: match.issueDate,
              photoUrl: match.photoUrl,
              rejectionReason: match.rejectionReason,
              createdAt: match.createdAt,
            },
          };
        }
        return { found: false };
      }
    } catch {
      // Fallback local
    }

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
   * 3b. Direct 1-Tap Approval SMS Download Lookup (Approved cards only; public card-face fields only)
   */
  async lookupApprovedCardByCode(
    code: string
  ): Promise<{
    found: boolean;
    record?: Pick<
      SeniorRespectApplication,
      'id' | 'applicationNumber' | 'cardNumber' | 'fullName' | 'status' | 'issueDate' | 'photoUrl' | 'createdAt'
    >;
  }> {
    const clean = code.replace(/[^A-Za-z0-9\-]/g, '').trim().toUpperCase();
    if (clean.length < 6) return { found: false };

    // Cloud lookup via live Supabase `applications` table (Approved cards only, card-face fields only)
    try {
      const { data, error } = await supabase
        .from('applications')
        .select('id, full_name, status, submitted_at, photo_url, raw_data')
        .eq('service_category', CLOUD_APP_CATEGORY)
        .limit(500);
      if (!error && Array.isArray(data)) {
        const match = data
          .map(mapCloudApplicationRow)
          .find(
            (a) =>
              a.status === 'Approved' &&
              Boolean(a.cardNumber) &&
              (a.cardNumber!.toUpperCase() === clean ||
                a.applicationNumber.toUpperCase() === clean)
          );
        if (match) {
          return {
            found: true,
            record: {
              id: match.id,
              applicationNumber: match.applicationNumber,
              cardNumber: match.cardNumber,
              fullName: match.fullName,
              status: match.status,
              issueDate: match.issueDate,
              photoUrl: match.photoUrl,
              createdAt: match.createdAt,
            },
          };
        }
      }
    } catch {
      // Fallback to local cache
    }

    const localMatch = readLocalApps().find(
      (a) =>
        a.status === 'Approved' &&
        Boolean(a.cardNumber) &&
        (a.cardNumber!.toUpperCase() === clean ||
          a.applicationNumber.toUpperCase() === clean)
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
        createdAt: localMatch.createdAt,
      },
    };
  },

  /**
   * 4. Admin: Fetch All Applications (with automatic non-destructive sync of any local unsynced forms)
   */
  async adminFetchApplications(): Promise<{
    applications: SeniorRespectApplication[];
    source: 'api' | 'supabase' | 'local';
    migrationRequired?: boolean;
    syncedNowCount?: number;
    pendingLocalCount?: number;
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
          return {
            applications: data.applications,
            source: 'api',
            migrationRequired: false,
            syncedNowCount: 0,
            pendingLocalCount: 0,
          };
        }
      } catch {
        // Fallback to direct Supabase paths
      }
    }

    // Path B1: Dedicated `senior_respect_applications` table (if SQL migration was executed)
    try {
      const { data, error } = await supabase
        .from('senior_respect_applications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);
      if (!error && Array.isArray(data)) {
        const mapped = data.map(mapSupabaseAppRow);
        writeLocalApps(mapped);
        return {
          applications: mapped,
          source: 'supabase',
          migrationRequired: false,
          syncedNowCount: 0,
          pendingLocalCount: 0,
        };
      }
    } catch {
      // Proceed to Path B2
    }

    // Path B2: Live Supabase `applications` table (always available across all mobiles & devices!)
    try {
      // First push any earlier local-only records from this device into Supabase cloud
      const syncRes = await this.syncPendingLocalApplicationsDetailed();

      const { data, error } = await supabase
        .from('applications')
        .select('*')
        .eq('service_category', CLOUD_APP_CATEGORY)
        .order('submitted_at', { ascending: false })
        .limit(500);

      if (!error && Array.isArray(data)) {
        const cloudApps = data.map(mapCloudApplicationRow);
        // Preserve any unsynced local-only records so nothing is ever lost or wiped
        const cloudIds = new Set(cloudApps.map((a) => a.id.toUpperCase()));
        const cloudAppNos = new Set(cloudApps.map((a) => a.applicationNumber.toUpperCase()));
        const remainingUnsynced = readLocalApps().filter(
          (local) =>
            String(local.id || '').startsWith('src-local-') &&
            !cloudIds.has(String(local.id || '').toUpperCase()) &&
            !cloudAppNos.has(String(local.applicationNumber || '').toUpperCase())
        );

        const merged = [...remainingUnsynced, ...cloudApps];
        writeLocalApps(merged);
        return {
          applications: merged,
          source: 'supabase',
          migrationRequired: false,
          syncedNowCount: syncRes.syncedCount,
          pendingLocalCount: remainingUnsynced.length,
        };
      }
    } catch {
      // Fallback to local
    }

    const localOnly = readLocalApps();
    return {
      applications: localOnly,
      source: 'local',
      migrationRequired: true,
      syncedNowCount: 0,
      pendingLocalCount: localOnly.filter((a) => String(a.id || '').startsWith('src-local-')).length,
    };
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

    // Path B1: Dedicated Supabase table
    try {
      const { data: existing, error: exErr } = await supabase
        .from('senior_respect_applications')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (!exErr && existing) {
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
      // Proceed to Path B2
    }

    // Path B2: Live Supabase `applications` table
    try {
      const { data: allCloud, error: fetchErr } = await supabase
        .from('applications')
        .select('*')
        .eq('service_category', CLOUD_APP_CATEGORY)
        .limit(500);

      if (!fetchErr && Array.isArray(allCloud)) {
        const mappedAll = allCloud.map(mapCloudApplicationRow);
        const target = mappedAll.find((a) => a.id === id);
        if (target) {
          const nextCardNo =
            status === 'Approved'
              ? target.cardNumber || computeNextCardNumber(mappedAll)
              : target.cardNumber;

          const updatedApp: SeniorRespectApplication = {
            ...target,
            status,
            cardNumber: nextCardNo,
            verificationToken: target.verificationToken || createVerificationToken(),
            issueDate: status === 'Approved' ? target.issueDate || todayDate : target.issueDate,
            adminRemarks: params?.adminRemarks !== undefined ? params.adminRemarks : target.adminRemarks,
            rejectionReason:
              status === 'Rejected'
                ? params?.rejectionReason || params?.adminRemarks || target.rejectionReason
                : undefined,
            approvedBy: status === 'Approved' ? 'Trust Admin' : target.approvedBy,
            approvedAt: status === 'Approved' ? nowIso : target.approvedAt,
            updatedAt: nowIso,
          };

          const { error: updErr } = await supabase
            .from('applications')
            .update(buildCloudApplicationRow(updatedApp))
            .eq('id', id);

          if (!updErr) {
            const nextCache = mappedAll.map((a) => (a.id === id ? updatedApp : a));
            writeLocalApps(nextCache);
            return { success: true, application: updatedApp };
          }
        }
      }
    } catch {
      // Fallback local
    }

    // Local fallback
    const apps = readLocalApps();
    let updatedApp: SeniorRespectApplication | undefined;
    const nextApps = apps.map((a) => {
      if (a.id !== id) return a;
      const nextCardNo =
        status === 'Approved' ? a.cardNumber || computeNextCardNumber(apps) : a.cardNumber;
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

    // Path B1: Dedicated Supabase table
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
      // Proceed to Path B2
    }

    // Path B2: Live Supabase `applications` table
    try {
      const { data: existingRow, error: fetchErr } = await supabase
        .from('applications')
        .select('*')
        .eq('id', id)
        .eq('service_category', CLOUD_APP_CATEGORY)
        .maybeSingle();

      if (!fetchErr && existingRow) {
        const current = mapCloudApplicationRow(existingRow);
        const merged: SeniorRespectApplication = {
          ...current,
          ...updates,
          mobile:
            updates.mobile !== undefined
              ? updates.mobile.replace(/\D/g, '').slice(-10)
              : current.mobile,
          emergencyContact:
            updates.emergencyContact !== undefined
              ? updates.emergencyContact.replace(/\D/g, '').slice(-10)
              : current.emergencyContact,
          updatedAt: nowIso,
        };
        const { error: updErr } = await supabase
          .from('applications')
          .update(buildCloudApplicationRow(merged))
          .eq('id', id);
        if (!updErr) {
          writeLocalApps(readLocalApps().map((a) => (a.id === id ? merged : a)));
          return { success: true, application: merged };
        }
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
      // Next path
    }

    try {
      const { error } = await supabase
        .from('applications')
        .delete()
        .eq('id', id)
        .eq('service_category', CLOUD_APP_CATEGORY);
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
      // Next path
    }

    try {
      const { data, error } = await supabase
        .from('applications')
        .select('*')
        .eq('service_category', CLOUD_SERVICE_CATEGORY)
        .order('submitted_at', { ascending: false })
        .limit(500);
      if (!error && Array.isArray(data)) {
        const mapped = data.map(mapCloudServiceRow);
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
      // Next path
    }

    const nowIso = new Date().toISOString();
    const createdCloud: SeniorRespectServiceLog = {
      id: `LKST-SRC-SRV-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      applicationId: input.applicationId,
      cardNumber: input.cardNumber,
      beneficiaryName: input.beneficiaryName,
      serviceType: input.serviceType,
      serviceDate: input.serviceDate,
      details: input.details,
      location: input.location,
      providedBy: input.providedBy || 'Luv Kush Seva Trust',
      remarks: input.remarks,
      createdAt: nowIso,
    };

    try {
      const { error } = await supabase
        .from('applications')
        .insert(buildCloudServiceRow(createdCloud));
      if (!error) {
        writeLocalServices([createdCloud, ...readLocalServices()]);
        return { success: true, service: createdCloud };
      }
    } catch {
      // Fallback local
    }

    const localCreated: SeniorRespectServiceLog = {
      ...createdCloud,
      id: `srv-local-${Date.now()}`,
    };
    writeLocalServices([localCreated, ...readLocalServices()]);
    return { success: true, service: localCreated };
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
      // Next path
    }

    try {
      const { error } = await supabase
        .from('applications')
        .delete()
        .eq('id', id)
        .eq('service_category', CLOUD_SERVICE_CATEGORY);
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
