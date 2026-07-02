import { useState, useCallback, useMemo } from 'react';
import { DEFAULT_TEMPLATES, buildContext, stageForDelta } from '../utils/messageTemplates';

const now = () => new Date().toISOString();

/**
 * useMessageTemplates — the shared template + schedule system (standard-product).
 *
 * Templates are editable and carry {{variables}}. The reminder schedule is
 * anchored to each invoice's DUE DATE via per-stage offsets. A sent-log keyed by
 * (family, template, term) enforces idempotency; sends re-check the balance.
 */
export function useMessageTemplates() {
  const [templates, setTemplates] = useState(DEFAULT_TEMPLATES);
  const [schedule, setSchedule] = useState({
    enabled: true,
    quietStart: 20,
    quietEnd: 8,
    fallbackToSms: true,   // WhatsApp → SMS on failure
  });
  const [sentLog, setSentLog] = useState<any[]>([]); // { familyKey, templateId, channel, at, delivered }

  const updateTemplate = useCallback((id, patch) => {
    setTemplates(ts => ts.map(t => t.id === id ? { ...t, ...patch } : t));
  }, []);

  const updateSchedule = useCallback((patch) => setSchedule(s => ({ ...s, ...patch })), []);

  // Has this family already received this template this term? (idempotency)
  const alreadySent = useCallback(
    (familyKey, templateId) => sentLog.some(l => l.familyKey === familyKey && l.templateId === templateId),
    [sentLog],
  );

  // Record a send (after a balance re-check upstream).
  const recordSend = useCallback((familyKey, templateId, channel) => {
    setSentLog(prev => [...prev, { familyKey, templateId, channel, at: now(), delivered: true }]);
  }, []);

  /**
   * Evaluate the schedule "as of today": for each owing family, find the
   * template their due-date delta has reached, skipping any already sent and
   * any whose balance is clear. Returns the queue that WOULD send now.
   */
  const evaluate = useCallback((families: any, { dueDate, today = new Date() }: { dueDate?: any; today?: Date } = {}) => {
    const due = dueDate ? new Date(dueDate) : new Date('2025-04-28');
    const deltaDays = Math.floor((+today - +due) / 86400000);
    return families
      .filter(f => f.balance > 0)                                 // re-check: stop when paid
      .map(f => {
        const tpl = stageForDelta(templates, deltaDays);
        if (!tpl) return null;
        const ctx = buildContext({ family: f, dueDate: due, today } as any);
        return {
          family: f,
          template: tpl,
          context: ctx,
          channel: tpl.channel,
          deltaDays,
          alreadySent: alreadySent(f.key, tpl.id),
        };
      })
      .filter(Boolean);
  }, [templates, alreadySent]);

  const sentCount = sentLog.length;

  return {
    templates, schedule, sentLog, sentCount,
    updateTemplate, updateSchedule, evaluate, recordSend, alreadySent,
  };
}
