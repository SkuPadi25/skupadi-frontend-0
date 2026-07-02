import { useState, useCallback, useMemo } from 'react';

const now = () => new Date().toISOString();
let _seq = 0;
const mid = () => 'msg-' + (Date.now().toString(36)) + '-' + (_seq++).toString(36);

// Delivery lifecycle: queued → sent → delivered | failed (→ fell back to SMS)
export const DELIVERY_STATES = {
  delivered: { label: 'Delivered', tone: 'green' },
  sent:      { label: 'Sent',      tone: 'sky' },
  failed:    { label: 'Failed',    tone: 'coral' },
  queued:    { label: 'Queued',    tone: 'gray' },
};

export const CHANNEL_LABEL = { whatsapp: 'WhatsApp', sms: 'SMS', email: 'Email' };

// Simulated provider outcome. Most messages deliver; WhatsApp occasionally
// can't be delivered (number not on WhatsApp) and falls back to SMS.
function simulateDelivery(channel, phone) {
  // deterministic-ish: use last phone digit so the demo is stable per recipient
  const d = parseInt(String(phone || '').slice(-1), 10) || 0;
  if (channel === 'whatsapp' && d % 5 === 0) return 'wa_fail';   // not on WhatsApp
  if (channel === 'email' && d % 7 === 0)   return 'failed';     // bad address
  return 'delivered';
}

/**
 * useOutbox — the outbound dispatch layer (the missing send mechanism).
 * Takes a rendered message + recipient + channel and "sends" it through a
 * simulated provider, tracking delivery state, executing WhatsApp→SMS fallback,
 * and recording everything in a delivery log. Idempotency is enforced by the
 * caller's sent-key where relevant; here we log every dispatch attempt.
 */
export function useOutbox({ fallbackToSms = true } = {}) {
  const [messages, setMessages] = useState<any[]>([]);

  // Dispatch one message. Returns the final record.
  const send = useCallback(({ to, phone, channel, subject, body, kind = 'manual', meta = {} }) => {
    const base = { id: mid(), to, phone, subject, body, kind, meta, at: now() };
    const outcome = simulateDelivery(channel, phone);

    let record;
    if (outcome === 'wa_fail' && fallbackToSms) {
      // WhatsApp couldn't deliver → fall back to SMS
      record = { ...base, channel: 'sms', status: 'delivered', fellBackFrom: 'whatsapp' };
    } else if (outcome === 'wa_fail') {
      record = { ...base, channel: 'whatsapp', status: 'failed', reason: 'Not registered on WhatsApp' };
    } else if (outcome === 'failed') {
      record = { ...base, channel, status: 'failed', reason: 'Delivery failed' };
    } else {
      record = { ...base, channel, status: 'delivered' };
    }

    setMessages(prev => [record, ...prev]);
    return record;
  }, [fallbackToSms]);

  // Bulk dispatch (e.g. a reminder run)
  const sendMany = useCallback((items) => items.map(send), [send]);

  const stats = useMemo(() => {
    const delivered = messages.filter(m => m.status === 'delivered').length;
    const failed = messages.filter(m => m.status === 'failed').length;
    const fellBack = messages.filter(m => m.fellBackFrom).length;
    return { total: messages.length, delivered, failed, fellBack };
  }, [messages]);

  return { messages, send, sendMany, stats };
}
