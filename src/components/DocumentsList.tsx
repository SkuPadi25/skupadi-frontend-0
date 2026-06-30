import { useState, useRef } from 'react';
import Icon from './Icon';
import { fmtDate } from '../utils/formatting';

/**
 * Shared documents list — used by both School Profile (business / KYB docs) and
 * My Profile (owner identity / KYC docs). The underlying `documents` state is a
 * single source of truth in useSchoolProfile; each page passes a filtered slice
 * plus the shared re-upload / view handlers, so the rejection and
 * re-verification flow follows each document to its proper home.
 */
export default function DocumentsList({ documents = [], onReupload, onViewDoc, canEdit, onAccessLogged }: any) {
  const [reupDoc, setReupDoc] = useState<any>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function pickReupload(doc: any) { setReupDoc(doc); setTimeout(() => fileRef.current?.click(), 0); }
  function onFile(e: any) {
    const f = e.target.files?.[0];
    if (f && reupDoc && onReupload) {
      onReupload(reupDoc.id, f.name);
      setReupDoc(null);
    }
    e.target.value = '';
  }

  return (
    <div className="card-body">
      <input ref={fileRef} type="file" accept="application/pdf,image/*" onChange={onFile} style={{ display: 'none' }} />
      {documents.map((d: any) => {
        const st = d.status === 'verified' ? { l: 'Verified', t: 'green' }
          : d.status === 'rejected' ? { l: 'Rejected', t: 'coral' }
          : d.status === 'pending' ? { l: 'Pending', t: 'amber' }
          : { l: 'Not uploaded', t: 'gray' };
        const rejected = d.status === 'rejected';
        return (
          <div key={d.id} style={{ padding: '12px 0', borderBottom: '1px solid #f3f3f3' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 30, height: 30, borderRadius: 8, background: rejected ? 'var(--coral-light)' : 'var(--bg)', color: rejected ? 'var(--coral)' : 'var(--muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name={rejected ? 'warning' : 'doc'} size={15} /></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>
                  {d.type}
                  {d.sensitive && <span style={{ marginLeft: 8, fontSize: 10, color: 'var(--muted)', border: '1px solid var(--border)', borderRadius: 4, padding: '1px 5px', verticalAlign: 'middle' }}>Personal</span>}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                  {d.file ? <>On file{d.verifiedAt ? ` · verified ${fmtDate(d.verifiedAt)}` : ''}{d.expires ? ` · expires ${fmtDate(d.expires)}` : ''}</> : 'No document uploaded'}
                  {d.pending && <span style={{ color: '#92610a' }}> · new copy pending re-verification</span>}
                </div>
              </div>
              <span className={`badge badge-${st.t}`}>{st.l}</span>
              {d.file && onViewDoc && <button className="btn btn-outline btn-sm" onClick={() => { onViewDoc(d); onAccessLogged?.(); }}>View</button>}
              {canEdit && <button className={`btn btn-sm ${rejected ? 'btn-primary' : 'btn-outline'}`} onClick={() => pickReupload(d)}>{d.file ? 'Replace' : 'Upload'}</button>}
            </div>
            {rejected && d.rejection && (
              <div style={{ marginLeft: 42, marginTop: 8, background: 'var(--coral-light)', border: '1px solid var(--coral)', borderRadius: 8, padding: '10px 12px' }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--coral)' }}>Rejected by {d.rejection.by} · {fmtDate(d.rejection.at)}</div>
                <div style={{ fontSize: 12, color: 'var(--ink)', marginTop: 3 }}>{d.rejection.reason}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Fix the issue and use <strong>Replace</strong> to re-submit for verification.</div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
