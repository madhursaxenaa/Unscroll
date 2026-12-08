// Records what the APPROVED PROTOTYPE answers for fixed test profiles and moments,
// so the new engine can be checked against it (tests/unit/parity.test.ts).
// Run: TZ=Asia/Kolkata node scripts/make-golden.mjs
import fs from 'node:fs';
import { chromium } from 'playwright';
import { PROFILES, MOMENTS, REC_OPTS, PLANS, QUESTIONS, FOLLOW_UP_CHAIN, BUDGETS, EXPLORES } from '../tests/fixtures.mjs';

if (process.env.TZ !== 'Asia/Kolkata') throw new Error('Run with TZ=Asia/Kolkata');
const html = fs.readFileSync(new URL('../docs/prototype/index.html', import.meta.url), 'utf8');
const hook = `
window.__P={BY,today,blank,recs,weights,pickPool,dailyEdit,heroCtx,buildRoutine,dayPicks,slots,slotWhy,persona,genPlan,phases,parse,answer,noteFor,tVerdict,tPrice,scene,THEATRE,
 exResults:x=>{EX=x;exResults();return window.__EXR}, setS:x=>{S=x;W=null},getS:()=>S,resetW:()=>{W=null}};
`;
const i = html.lastIndexOf('\n}\n</script>');
// expose Explore's sorted results (the prototype turns them straight into HTML)
const exAt = 'r.sort(so);\n if(!r.length)';
if (!html.includes(exAt)) throw new Error('prototype Explore code changed');
const patched = (html.slice(0, i) + hook + html.slice(i)).replace(exAt, 'r.sort(so);window.__EXR=r.map(x=>[x.it.id,x.why]);\n if(!r.length)');
const tmp = new URL('../tests/golden/.prototype-patched.html', import.meta.url);
fs.writeFileSync(tmp, patched);

const browser = await chromium.launch();
const ctx = await browser.newContext({ timezoneId: 'Asia/Kolkata', locale: 'en-IN' });
const page = await ctx.newPage();
await page.clock.install({ time: new Date(MOMENTS.tueLunch) });
await page.goto(tmp.href);
await page.clock.runFor(2000);

const out = { generatedFrom: 'docs/prototype/index.html', cases: {}, theatre: {}, art: {} };
for (const [mName, iso] of Object.entries(MOMENTS)) {
  await page.clock.setFixedTime(new Date(iso));
  for (const [pName, prof] of Object.entries(PROFILES)) {
    out.cases[`${pName}@${mName}`] = await page.evaluate(({ prof, REC_OPTS, PLANS, QUESTIONS, FOLLOW_UP_CHAIN, EXPLORES }) => {
      const P = window.__P;
      const fresh = () => { const s = Object.assign(P.blank(), JSON.parse(JSON.stringify(prof))); s.life = Object.assign(P.blank().life, prof.life || {}); P.setS(s); return s; };
      const R = (list) => list.map((r) => [r.it.id, +r.s.toFixed(6), r.why]);
      let S = fresh();
      const res = { weights: P.weights(), recs: REC_OPTS.map((o) => { P.resetW(); return R(P.recs(o)); }) };
      res.pick = {};
      for (const cat of ['watch', 'listen', 'read', 'any']) for (const [mood, time] of [['', 0], ['happy', 0], ['', 30], ['thrilled', 120]]) {
        S = fresh(); S.mood = mood; S.time = time; S.pick = { date: P.today(), skip: [], cur: null, n: 0, cat }; P.resetW();
        res.pick[`${cat}|${mood}|${time}`] = P.pickPool().map((r) => [r.it.id, r.why]);
      }
      S = fresh(); P.resetW(); res.dailyEdit = P.dailyEdit();
      S = fresh(); P.buildRoutine(); P.resetW();
      const h = P.heroCtx(); res.hero = { t: h.t, s: h.s, r: h.r.map((r) => [r.it.id, r.why]) };
      res.routine = P.getS().routine;
      res.day = { ...P.dayPicks() };
      res.slotWhy = Object.fromEntries(P.slots().filter((s) => res.day[s.id]).map((s) => [s.id, P.slotWhy(s, P.BY[res.day[s.id]])]));
      res.persona = P.persona();
      res.notes = P.slots().map((s) => { const n = P.noteFor('slot', s.id); return n && [n.text, n.kind, n.held, n.over]; });
      res.plans = PLANS.map((pl0) => { S = fresh(); P.resetW(); const pl = JSON.parse(JSON.stringify(pl0)); P.genPlan(pl); const ph = P.phases(pl); P.getS().plans.push(pl); const n = P.noteFor('plan', pl.id); return { items: pl.items, allTags: pl.allTags, phases: ph, note: n && [n.text, n.held, n.over] }; });
      res.ask = QUESTIONS.map((q) => { S = fresh(); P.resetW(); const a = P.answer(q); return [a.t, a.ids, a.why, a.links]; });
      S = fresh(); P.resetW();
      res.chain = FOLLOW_UP_CHAIN.map((q) => { P.getS().chat.push({ r: 'u', t: q }); const a = P.answer(q); P.getS().chat.push(a); return [a.t, a.ids]; });
      res.explore = EXPLORES.map((ex) => { fresh(); P.resetW(); return P.exResults({ cat: 'all', q: '', tag: '', lang: '', dur: 0, sort: 'fit', col: '', ...ex }); });
      return res;
    }, { prof, REC_OPTS, PLANS, QUESTIONS, FOLLOW_UP_CHAIN, EXPLORES });
  }
  out.theatre[mName] = await page.evaluate(({ BUDGETS }) => {
    const P = window.__P;
    return P.THEATRE.map((f) => ({ id: f.id, prices: [1, 2, 3, 4, 5, 6, 7, 8].map((w) => P.tPrice(f, w)), verdicts: BUDGETS.map((b) => P.tVerdict(f, b)) }));
  }, { BUDGETS });
}
out.art = await page.evaluate(() => {
  const P = window.__P, o = {};
  for (const id of ['m1', 'm16', 'mu1', 'p1', 'y1', 'b1', 'ar1', 'a1', 'd1', 's1', 'h1', 'm8', 'm20', 'b8', 'm29', 'm34', 's5', 'm4', 'y12']) for (const sh of ['poster', 'sq', 'wide']) {
    const it = P.BY[id];
    if (it) o[id + '|' + sh] = P.scene(it, sh);
  }
  return o;
});
await browser.close();
fs.unlinkSync(tmp);
fs.writeFileSync(new URL('../tests/golden/prototype.json', import.meta.url), JSON.stringify(out));
console.log('cases', Object.keys(out.cases).length, 'art', Object.keys(out.art).length, 'bytes', JSON.stringify(out).length);
