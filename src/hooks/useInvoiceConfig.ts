import { useState, useCallback } from 'react';

/**
 * useInvoiceConfig — the school's invoice & receipt branding (PRD §10).
 * The school owns the branding layer (logo, accent, letterhead, signature,
 * footer, watermark). The platform locks the structural parts (QR verify,
 * "Powered by", invoice-number format, account block).
 */
export function useInvoiceConfig() {
  const [config, setConfig] = useState({
    logo: null,                 // data URL of an uploaded logo, or null → monogram
    monogram: 'GCI',            // fallback mark (school initials)
    accent: '#081C48',          // brand accent colour
    letterhead: {
      address: 'Plot 14, Admiralty Way, Lekki Phase 1, Lagos',
      contact: '+234 801 234 5678 · accounts@greenfield.ng',
      motto: 'Knowledge · Character · Service',
    },
    signature: { name: 'Mr. Olubunmi Adesanya', title: 'Bursar' },
    invoiceFooter: 'Payment is due before resumption. A 5% late fee applies after the due date. Thank you.',
    receipt: {
      thankYou: 'Thank you for your payment. Your child’s account has been updated.',
      showBalance: true,
      footer: 'Keep this receipt for your records. Questions? Call the bursary on +234 801 234 5678.',
    },
    watermark: { opacity: 6 },  // percent (0–25); centred logo behind content
  });

  const set = useCallback((patch) => setConfig(c => ({ ...c, ...patch })), []);
  const setNested = useCallback((key, patch) =>
    setConfig(c => ({ ...c, [key]: { ...c[key], ...patch } })), []);

  const setLogo = useCallback((dataUrl) => setConfig(c => ({ ...c, logo: dataUrl })), []);
  const clearLogo = useCallback(() => setConfig(c => ({ ...c, logo: null })), []);

  return { config, set, setNested, setLogo, clearLogo };
}
