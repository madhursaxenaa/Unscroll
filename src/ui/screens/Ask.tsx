'use client';
import { useState } from 'react';
import { answer, ASK_EXAMPLES, FOLLOW_UPS, legacyLink } from '@/core/ask';
import { createEngine } from '@/core/engine';
import type { ChatMsg } from '@/core/state';
import { act, getUI, setUI, useAppState, useEngine, useUI, getCatalogue } from '../store';
import { navigate } from '../router';
import { Icon } from '../Icon';
import { Chip, Header, Li } from '../bits';
import { toggleSave } from '../actions';

const toBottom = () => requestAnimationFrame(() => window.scrollTo(0, document.body.scrollHeight));

/** Ask a question (from the Ask tab, the Home search box or a follow-up chip). */
export function sendAsk(q: string) {
  q = q.trim();
  if (!q || getUI().thinking) return;
  navigate('/ask', { keepScroll: true });
  act((S) => { S.chat.push({ r: 'u', t: q }); });
  setUI({ thinking: true });
  toBottom();
  setTimeout(() => {
    act((S) => {
      S.chat.push(answer(createEngine(S, getCatalogue()), q));
      S.chat = S.chat.slice(-30);
    });
    setUI({ thinking: false });
    toBottom();
  }, 550);
}

function Msg({ m }: { m: ChatMsg }) {
  const E = useEngine();
  if (m.r === 'u') return <div className="msg u">{m.t}</div>;
  return (
    <div className="msg a">
      <p style={{ margin: '0 0 6px' }}>{m.t}</p>
      {(m.ids || []).filter((id) => E.BY[id]).map((id) => (
        <Li key={id} r={{ it: E.BY[id], why: m.why[id] }}
          extra={<button className="x" onClick={() => toggleSave(id)} aria-label={E.isSaved(id) ? `Unsave ${E.BY[id].t}` : `Save ${E.BY[id].t}`} aria-pressed={E.isSaved(id)}><Icon n={E.isSaved(id) ? 'check' : 'bookmark'} s={18} /></button>} />
      ))}
      {(m.links || []).map(legacyLink).map(([to, l]) => <button key={l} className="btn sm" style={{ margin: '8px 8px 0 0' }} onClick={() => navigate(to)}>{l}</button>)}
      {m.ids && m.ids.length > 0 && <div className="chips" style={{ marginTop: 10 }}>{FOLLOW_UPS.map((f) => <Chip key={f} onClick={() => sendAsk(f)}>{f}</Chip>)}</div>}
    </div>
  );
}

export function Ask() {
  const S = useAppState();
  const ui = useUI();
  const [q, setQ] = useState('');
  return (
    <>
      <Header t="Ask" s="Tell us what you're in the mood for." />
      <p><span className="simtag"><Icon n="info" s={14} /> Simulated assistant — rule-based matching over the sample catalogue, not a live AI model</span></p>
      <div aria-live="polite">
        {S.chat.length
          ? S.chat.map((m, i) => <Msg key={i} m={m} />)
          : <div className="panel" style={{ marginTop: 12 }}><b>Try asking</b><div className="chips" style={{ marginTop: 10 }}>{ASK_EXAMPLES.map((x) => <Chip key={x} onClick={() => sendAsk(x)}>{x}</Chip>)}</div></div>}
        {ui.thinking && <div className="msg a" aria-label="Thinking"><div className="sk" style={{ height: 14, width: '60%' }} /><div className="sk" style={{ height: 56, marginTop: 10 }} /></div>}
      </div>
      <form className="ask" onSubmit={(e) => { e.preventDefault(); sendAsk(q); setQ(''); }}>
        <div className="search" style={{ margin: 0 }}>
          <input name="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Something short and funny in Hindi" aria-label="Message" autoComplete="off" />
          <button type="submit" aria-label="Send"><Icon n="send" s={18} /></button>
        </div>
        {S.chat.length > 0 && <button type="button" className="lnk" onClick={() => act((s) => { s.chat = []; })}>Clear conversation</button>}
      </form>
    </>
  );
}
