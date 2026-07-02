import { useState, useCallback } from 'react';

const now = () => new Date().toISOString();

// Verification tiers — what each unlocks. Tier is DERIVED from an explicit
// requirements table (REQUIREMENTS below), which also drives the upgrade ladder
// so the two can never disagree. Tier gates how much the school can collect and
// whether it can withdraw.
export const TIERS = {
  1: { label: 'Tier 1', limit: 50000,   note: 'Basic — collect up to ₦50,000 while verification completes.' },
  2: { label: 'Tier 2', limit: 500000,  note: 'Verified — collect up to ₦500,000. Owner identity + core business records confirmed.' },
  3: { label: 'Tier 3', limit: Infinity, note: 'Full — unlimited collections, and payouts to your settlement account enabled.' },
};

// Explicit per-tier requirements. Each requirement names the verification item
// it checks, a human label, and WHERE the owner completes it (deep link). MoE
// licence is intentionally ABSENT from every tier — it is optional and never
// gates an upgrade. This table is the single source of truth for both the
// derived tier and the upgrade checklist.
//   group: 'kyc' (owner) | 'kyb' (business) | 'field' (a profile field)
//   page:  where to go to complete it
export const TIER_REQUIREMENTS = {
  2: [
    { id: 'bvn',        group: 'kyc',   label: 'Verify your BVN',                page: 'profile',       where: 'My Profile → Identity verification' },
    { id: 'nin',        group: 'kyc',   label: 'Verify your NIN',                page: 'profile',       where: 'My Profile → Identity verification' },
    { id: 'cacNumber',  group: 'field', label: 'Add your CAC (RC) number',       page: 'schoolprofile', where: 'School Profile → Business details' },
    { id: 'cac',        group: 'kyb',   label: 'Upload your CAC certificate',    page: 'schoolprofile', where: 'School Profile → Business documents' },
  ],
  3: [
    { id: 'idDoc',      group: 'kyc',   label: 'Upload a government photo ID',   page: 'profile',       where: 'My Profile → Identity verification' },
    { id: 'liveness',   group: 'kyc',   label: 'Complete the liveness check',    page: 'profile',       where: 'My Profile → Identity verification' },
    { id: 'address',    group: 'kyc',   label: 'Upload proof of residential address', page: 'profile', where: 'My Profile → Identity verification' },
    { id: 'tin',        group: 'kyb',   label: 'Verify your TIN',                page: 'schoolprofile', where: 'School Profile → Business details' },
    { id: 'memart',     group: 'kyb',   label: 'Upload your MEMART',             page: 'schoolprofile', where: 'School Profile → Business documents' },
    { id: 'settlement', group: 'kyb',   label: 'Confirm your settlement (payout) account', page: 'schoolprofile', where: 'School Profile → Business documents' },
  ],
};

/**
 * useSchoolProfile — the permanent home for what signup/onboarding/KYC collect.
 *
 * Holds the institution's editable identity (profile) and the verification
 * records (KYB business + KYC owner). Verification is stored as STATUS + DATE,
 * never raw secrets: we show "BVN verified 12 Jun", not the BVN itself.
 * The verified set determines the collection tier.
 */
export function useSchoolProfile() {
  // Editable organisation identity (step-1 signup data, kept current)
  const [profile, setProfile] = useState({
    name: 'Greenfield College International',
    monogram: 'GCI',
    logo: null,
    type: 'Secondary school',
    state: 'Lagos',
    lga: 'Eti-Osa',
    address: 'Plot 14, Admiralty Way, Lekki Phase 1, Lagos',
    cacNumber: 'RC 1839204',          // corporate (CAC/RC) number
    tin: '••••2204',                  // Tax Identification Number
    email: 'admin@greenfield.ng',
    phone: '+234 801 234 5678',
    onboardedAt: '2024-09-02T09:30:00Z',
  });

  // KYB — business verification (status + date + optional expiry). No raw docs shown.
  // The settlement account is the PAYOUT destination money is withdrawn to.
  const [kyb, setKyb] = useState({
    cac:        { status: 'verified', label: 'CAC certificate', ref: 'RC 1839204', at: '2024-09-03T10:00:00Z' },
    memart:     { status: 'verified', label: 'MEMART', ref: 'Filed 2024', at: '2024-09-03T10:00:00Z' },
    tin:        { status: 'verified', label: 'Tax Identification Number', ref: 'TIN ••••2204', at: '2024-09-03T10:00:00Z' },
    settlement: { status: 'verified', label: 'Settlement (payout) account', ref: 'Wema ••••6780', at: '2024-09-06T10:00:00Z' },
    moe:        { status: 'verified', label: 'Ministry of Education licence (optional)', ref: 'LAG/PRI/2024/0881', at: '2024-09-05T10:00:00Z', expires: '2025-12-31T00:00:00Z', optional: true },
  });

  // KYC — owner identity verification. Status only; sensitive values NEVER shown.
  const [kyc, setKyc] = useState({
    bvn:      { status: 'verified', label: 'BVN', at: '2024-09-04T11:00:00Z' },
    nin:      { status: 'verified', label: 'NIN', at: '2024-09-04T11:00:00Z' },
    idDoc:    { status: 'verified', label: 'Government photo ID', at: '2024-09-04T11:05:00Z' },
    liveness: { status: 'verified', label: 'Liveness / selfie check', at: '2024-09-04T11:06:00Z' },
    address:  { status: 'pending',  label: 'Proof of residential address', at: null },
  });

  // Uploaded documents — access-controlled artifacts. The page shows the RECORD
  // (type, status, dates); viewing the file is a gated, logged action. A
  // re-upload goes to 'pending' and does NOT supersede the verified copy until
  // re-verified — the prior version is retained.
  const [documents, setDocuments] = useState<any[]>([
    { id: 'doc-cac',    scope: 'business', type: 'CAC certificate', file: 'CAC_RC1839204.pdf', status: 'verified', uploadedAt: '2024-09-03T10:00:00Z', verifiedAt: '2024-09-03T14:00:00Z', pending: null },
    { id: 'doc-memart', scope: 'business', type: 'MEMART', file: 'MEMART_Greenfield.pdf', status: 'verified', uploadedAt: '2024-09-03T10:05:00Z', verifiedAt: '2024-09-03T14:10:00Z', pending: null },
    { id: 'doc-moe',    scope: 'business', type: 'Ministry of Education licence', optional: true, file: 'MoE_Licence_2024.pdf', status: 'verified', uploadedAt: '2024-09-05T10:00:00Z', verifiedAt: '2024-09-05T15:00:00Z', expires: '2025-12-31T00:00:00Z', pending: null },
    { id: 'doc-id',     scope: 'owner', type: 'Government photo ID', file: 'Owner_ID.pdf', status: 'verified', uploadedAt: '2024-09-04T11:05:00Z', verifiedAt: '2024-09-04T16:00:00Z', pending: null, sensitive: true },
    { id: 'doc-addr',   scope: 'owner', type: 'Proof of residential address', file: null, status: 'missing', uploadedAt: null, verifiedAt: null, pending: null, sensitive: true },
  ]);

  // Re-upload: the new file enters 'pending re-verification'; the existing
  // verified document remains of-record until the new one is verified. A
  // rejected document returning to pending clears its rejection.
  const reuploadDoc = useCallback((docId, fileName) => {
    setDocuments(docs => docs.map(d => d.id === docId
      ? { ...d, pending: { file: fileName, status: 'pending', uploadedAt: now() },
          status: d.status === 'verified' ? 'verified' : 'pending',
          rejection: null }
      : d));
  }, []);

  // Operator rejects a document (demo: triggered from the UI; in production this
  // comes from the platform operator's review console). Carries a REASON — the
  // actionable payload — plus who/when. A rejected KYB/KYC doc drags the tier.
  const rejectDoc = useCallback((docId, reason, by = 'SkuPadi Compliance') => {
    setDocuments(docs => docs.map(d => d.id === docId
      ? { ...d, status: 'rejected', pending: null, rejection: { reason, by, at: now() } }
      : d));
    // Reflect into the matching verification record so the tier responds
    setKyb(k => {
      const map = { 'doc-cac': 'cac', 'doc-memart': 'memart', 'doc-moe': 'moe' };
      const key = map[docId];
      return key && k[key] ? { ...k, [key]: { ...k[key], status: 'rejected' } } : k;
    });
    setKyc(k => (docId === 'doc-id' ? { ...k, idDoc: { ...k.idDoc, status: 'rejected' } } : k));
  }, []);

  const updateProfile = useCallback((patch) => setProfile(p => ({ ...p, ...patch })), []);

  // Resolve a single requirement's status from the live records. A 'field'
  // requirement is met when the profile field is non-empty; kyc/kyb when the
  // matching record is 'verified'. Returns 'verified' | 'rejected' | 'pending' | 'missing'.
  const reqStatus = (req: any): string => {
    if (req.group === 'field') {
      const v = (profile as any)[req.id];
      return v && String(v).trim() ? 'verified' : 'missing';
    }
    const rec = req.group === 'kyc' ? (kyc as any)[req.id] : (kyb as any)[req.id];
    return rec?.status || 'missing';
  };
  const tierMet = (n: number) => (TIER_REQUIREMENTS as any)[n].every((r: any) => reqStatus(r) === 'verified');
  const tierRejected = (n: number) => (TIER_REQUIREMENTS as any)[n].some((r: any) => reqStatus(r) === 'rejected');

  // Derived tier from the explicit requirements table. A rejected requirement in
  // the band you'd otherwise reach caps you below it (you can't sit at a tier
  // with a rejected requirement). MoE is absent from the table, so it never counts.
  const tier = (() => {
    if (tierMet(2) && tierMet(3)) return 3;
    if (tierMet(2)) return 2;
    return 1;
  })();

  // Upgrade ladder: for the NEXT tier above current, the per-requirement
  // checklist with live status and where to complete each. Drives the upgrade UI.
  const tierProgress = (() => {
    const nextTier = tier < 3 ? tier + 1 : null;
    if (!nextTier) {
      return { tier, nextTier: null, items: [], done: 0, total: 0, complete: true };
    }
    const items = (TIER_REQUIREMENTS as any)[nextTier].map((r: any) => ({
      ...r, status: reqStatus(r),
    }));
    const done = items.filter((i: any) => i.status === 'verified').length;
    return {
      tier,
      nextTier,
      nextLimit: (TIERS as any)[nextTier].limit,
      items,
      done,
      total: items.length,
      complete: false,
      hasRejection: items.some((i: any) => i.status === 'rejected'),
    };
  })();

  // Rejected documents (the action items the school must resolve)
  const rejectedDocs = documents.filter(d => d.status === 'rejected');

  // Re-verification flags (expired or expiring within 60 days)
  const reverifyDue = Object.values(kyb).filter((k: any) => {
    if (!k.expires) return false;
    const days = (+new Date(k.expires) - Date.now()) / 86400000;
    return days < 60;
  });

  return { profile, updateProfile, kyb, kyc, tier, tierProgress, reverifyDue, documents, reuploadDoc, rejectDoc, rejectedDocs, TIERS, TIER_REQUIREMENTS };
}
