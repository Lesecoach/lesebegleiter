/* Prosodie-Analyse-Kern des Lesebegleiters (ohne Oberfläche).
   Genutzt vom Prosodie-Labor und von der App. Läuft vollständig im Browser.
   ProsodyCore.run(samples, sampleRate, words, params) → Messwerte und geprüfte Stellen. */
const ProsodyCore = (()=>{
  const SR = 16000, HOP = 160, WIN = 640;
  const DEFAULTS = {minPause:0.18, phraseGap:0.30, stall:1.0, thrOffset:0, emphDb:2.0, emphSt:1.5, emphDur:1.25, intoSt:2.0, rateMin:2.0, rateMax:5.5, confMin:0.6, simClose:0.6};

  function resample(x, sr){
    if(sr === SR) return Float32Array.from(x);
    const ratio = sr / SR, n = Math.floor(x.length / ratio), out = new Float32Array(n);
    const k = Math.max(1, Math.round(ratio));
    for(let i=0;i<n;i++){
      const c = Math.floor(i*ratio); let s = 0, m = 0;
      for(let j=c-k+1;j<=c+k-1;j++){ if(j>=0 && j<x.length){ s += x[j]; m++; } }
      out[i] = m ? s/m : 0;
    }
    return out;
  }
  function yin(x, start){
    const W = WIN/2, tauMin = Math.floor(SR/600), tauMax = Math.floor(SR/75);
    const d = new Float32Array(tauMax+1);
    for(let tau=1;tau<=tauMax;tau++){
      let s = 0;
      for(let j=0;j<W;j++){ const v = x[start+j] - x[start+j+tau]; s += v*v; }
      d[tau] = s;
    }
    let run = 0; const c = new Float32Array(tauMax+1); c[0] = 1;
    for(let tau=1;tau<=tauMax;tau++){ run += d[tau]; c[tau] = run ? d[tau]*tau/run : 1; }
    let tau = -1;
    for(let t=tauMin;t<=tauMax;t++){ if(c[t] < 0.15){ while(t+1<=tauMax && c[t+1] < c[t]) t++; tau = t; break; } }
    if(tau < 0) return 0;
    const a = c[tau-1], b = c[tau], cc = c[tau+1] ?? b;
    const den = a - 2*b + cc; const shift = den ? 0.5*(a-cc)/den : 0;
    return SR / (tau + Math.max(-1, Math.min(1, shift)));
  }
  function analyzeSignal(x, noiseDb){
    const n = Math.max(0, Math.floor((x.length - WIN - SR/75) / HOP));
    const db = new Float32Array(n), f0 = new Float32Array(n);
    for(let i=0;i<n;i++){
      const s = i*HOP; let e = 0;
      for(let j=0;j<WIN;j++){ const v = x[s+j]; e += v*v; }
      db[i] = 10*Math.log10(e/WIN + 1e-10);
    }
    const dbs = smooth(db, 2);
    const sorted = Array.from(dbs).sort((a,b)=>a-b);
    const pct = p => sorted.length ? sorted[Math.min(sorted.length-1, Math.floor(p*sorted.length))] : -100;
    let floor = pct(0.10); const peak = pct(0.97);
    if(noiseDb != null && isFinite(noiseDb)) floor = Math.min(Math.max(floor, noiseDb), peak - 10);   // measured room noise (countdown)
    for(let i=0;i<n;i++){ f0[i] = dbs[i] > floor + 6 ? yin(x, i*HOP) : 0; }
    // remove isolated pitch jumps (octave errors)
    for(let i=1;i<n-1;i++){ if(f0[i] && f0[i-1] && f0[i+1]){ const m = (f0[i-1]+f0[i+1])/2; if(Math.abs(12*Math.log2(f0[i]/m)) > 7) f0[i] = m; } }
    return {n, db, dbs, f0, floor, peak};
  }
  function smooth(a, r){ const o = new Float32Array(a.length); for(let i=0;i<a.length;i++){ let s=0,m=0; for(let j=i-r;j<=i+r;j++){ if(j>=0&&j<a.length){ s+=a[j]; m++; } } o[i]=s/m; } return o; }
  const st = f => 12*Math.log2(f/100);

  function segment(sig, P){
    const {n, dbs, f0, floor, peak} = sig;
    const thr = floor + Math.max(8, 0.30*(peak-floor)) + P.thrOffset;
    const sp = new Uint8Array(n); for(let i=0;i<n;i++) sp[i] = dbs[i] > thr ? 1 : 0;
    fillRuns(sp, 0, 6, 1); fillRuns(sp, 1, 5, 0);
    let first = sp.indexOf(1), last = sp.lastIndexOf(1);
    const sil = [];
    if(first >= 0){
      let i = first;
      while(i <= last){ if(!sp[i]){ let j = i; while(j<=last && !sp[j]) j++; sil.push({a:i, b:j, dur:(j-i)*HOP/SR}); i = j; } else i++; }
    }
    // syllable nuclei: intensity peaks with a dip of >= 1.5 dB between them, voiced nearby
    const cand = [];
    for(let i=2;i<n-2;i++){ if(sp[i] && dbs[i]>=dbs[i-1] && dbs[i]>=dbs[i+1] && dbs[i]>=dbs[i-2] && dbs[i]>=dbs[i+2]) cand.push(i); }
    const nuc = [];
    for(const c of cand){
      let voiced = false; for(let j=Math.max(0,c-4);j<=Math.min(n-1,c+4);j++) if(f0[j]) voiced = true;
      if(!voiced) continue;
      if(!nuc.length){ nuc.push(c); continue; }
      const k = nuc[nuc.length-1]; let dip = Infinity, gap = false;
      for(let j=k;j<=c;j++){ dip = Math.min(dip, dbs[j]); if(!sp[j]) gap = true; }
      if((gap || Math.min(dbs[k], dbs[c]) - dip >= 1.5) && c - k >= 8) nuc.push(c);
      else if(dbs[c] > dbs[k]) nuc[nuc.length-1] = c;
    }
    return {thr, sp, first, last, sil, nuc};
  }
  function fillRuns(a, val, maxLen, to){
    let i = 0; while(i < a.length){ if(a[i]===val){ let j=i; while(j<a.length && a[j]===val) j++; if(j-i <= maxLen && i>0 && j<a.length) for(let k=i;k<j;k++) a[k]=to; i=j; } else i++; }
  }
  function syllables(word){
    const w = word.toLowerCase().replace(/[^a-zäöüß]/g,"").replace(/(ie|ei|ai|au|eu|äu|ee|aa|oo)/g,"a");
    return Math.max(1, (w.match(/[aeiouäöüy]+/g) || []).length);
  }
  /* align text syllables to detected nuclei (edit-distance DP with position prior) */
  function align(words, seg, P){
    const S = []; words.forEach((w,i)=>{ const k = syllables(w.text); for(let s=0;s<k;s++) S.push({w:i, first:s===0, last:s===k-1}); });
    const N = seg.nuc, K = S.length, M = N.length;
    if(!M) return {S, map:new Array(K).fill(-1)};
    const gapBefore = N.map((c,m)=>{ if(!m) return 0; let g = 0; for(const s of seg.sil){ if(s.a >= N[m-1] && s.b <= c) g = Math.max(g, s.dur); } return g; });
    const INS = 0.7, DEL = 0.6;
    const D = Array.from({length:K+1}, ()=>new Float32Array(M+1).fill(Infinity)), B = Array.from({length:K+1}, ()=>new Uint8Array(M+1));
    D[0][0] = 0;
    for(let k=0;k<=K;k++) for(let m=0;m<=M;m++){
      if(k===0 && m===0) continue;
      let best = Infinity, from = 0;
      if(k>0 && m>0){
        const sy = S[k-1]; const prevW = k>1 ? words[S[k-2].w] : null;
        const expectBreak = sy.first && prevW && prevW.pause >= 0.5;
        const g = gapBefore[m-1];
        let c = 1.6*Math.abs((k-1)/Math.max(1,K-1) - (m-1)/Math.max(1,M-1));
        if(expectBreak && g < P.minPause) c += 0.25;
        if(!sy.first && g >= P.minPause) c += 0.35;
        const v = D[k-1][m-1] + c; if(v < best){ best = v; from = 1; }
      }
      if(k>0){ const v = D[k-1][m] + DEL; if(v < best){ best = v; from = 2; } }
      if(m>0){ const v = D[k][m-1] + INS; if(v < best){ best = v; from = 3; } }
      D[k][m] = best; B[k][m] = from;
    }
    const map = new Array(K).fill(-1); let k = K, m = M;
    while(k>0 || m>0){ const f = B[k][m]; if(f===1){ map[k-1] = m-1; k--; m--; } else if(f===2) k--; else m--; }
    // fill unmatched syllables by interpolation between neighbours
    const t = map.map(v=>v>=0 ? N[v] : null);
    for(let i=0;i<K;i++) if(t[i]===null){
      let a = i-1; while(a>=0 && t[a]===null) a--; let b = i+1; while(b<K && t[b]===null) b++;
      const ta = a>=0 ? t[a] : seg.first, tb = b<K ? t[b] : seg.last;
      const ia = a>=0 ? a : -1, ib = b<K ? b : K;
      t[i] = Math.round(ta + (tb-ta)*(i-ia)/(ib-ia));
    }
    return {S, map, t};
  }
  function wordTimes(words, al, seg){
    const W = words.map(()=>({first:null, last:null, syl:0, matched:0}));
    al.S.forEach((s,i)=>{ const w = W[s.w]; if(w.first===null) w.first = al.t[i]; w.last = al.t[i]; w.syl++; if(al.map[i]>=0) w.matched++; });
    return W.map((w,i)=>{
      const start = Math.max(0, w.first - 8), next = W[i+1] ? W[i+1].first - 4 : seg.last + 2;
      let end = w.last + 12; for(const s of seg.sil){ if(s.a > w.last && s.a < end){ end = s.a; break; } }
      end = Math.min(end, Math.max(next, w.last+3));
      return {start, end, firstNuc:w.first, lastNuc:w.last, syl:w.syl, sure: w.matched/w.syl};
    });
  }
  const sec = f => f*HOP/SR;
  function maxSilBetween(seg, a, b){ let g = 0; for(const s of seg.sil){ const lo = Math.max(s.a,a), hi = Math.min(s.b,b); if(hi>lo) g = Math.max(g, (hi-lo)*HOP/SR); } return g; }
  function feat(sig, a, b){
    let dbMax = -200, stMax = -100, voiced = 0;
    for(let i=Math.max(0,a);i<Math.min(sig.n,b);i++){ dbMax = Math.max(dbMax, sig.dbs[i]); if(sig.f0[i]){ stMax = Math.max(stMax, st(sig.f0[i])); voiced++; } }
    return {dbMax, stMax: voiced ? stMax : null};
  }
  function evaluate(words, sig, seg, WT, P){
    const items = [];
    const add = (comp, i, label, status, value) => items.push({comp, word:i, label, status, value});
    const N = words.length;
    const U = i => !!(WT[i] && (WT[i].unread || WT[i].decode));
    const NR = "Erlesefehler oder nicht gelesen – nicht als Prosodie gewertet";
    // pauses and stalls
    const stalls = [];
    for(let i=0;i<N-1;i++){
      const g = maxSilBetween(seg, WT[i].lastNuc, WT[i+1].firstNuc);
      words[i]._gap = g;
      if(U(i) || U(i+1)){ words[i]._gap = 0; if(words[i].pause > 0) add("pau", i, `Pause nach „${words[i].text}“`, "skip", NR); continue; }
      if(g >= P.stall && !(words[i].pause>0)) stalls.push({word:i+1, dur:g});
      if(words[i].pause > 0) add("pau", i, `Pause nach „${words[i].text}“`, g >= P.minPause ? "ok" : "no", `${g.toFixed(2)} s`);
    }
    // phrasing: no gap inside a sense unit
    const units = {}; words.forEach((w,i)=>{ (units[w.unit] = units[w.unit]||[]).push(i); });
    for(const u of Object.values(units)){
      if(u.length < 2) continue;
      if(u.some(U)){ add("phr", u[0], `„${u.map(i=>words[i].text).join(" ")}“ zusammenhängend`, "skip", NR); continue; }
      let worst = 0, stalled = false;
      for(let k=0;k<u.length-1;k++){ const g = words[u[k]]._gap || 0; if(g >= P.stall) stalled = true; else worst = Math.max(worst, g); }
      const txt = u.map(i=>words[i].text).join(" ");
      add("phr", u[0], `„${txt}“ zusammenhängend`, stalled ? "skip" : worst >= P.phraseGap ? "no" : "ok", stalled ? "Stockung – nicht gewertet" : worst ? `längste Lücke ${worst.toFixed(2)} s` : "ohne Lücke");
    }
    // emphasis: louder, higher or longer than neighbours in the same sentence
    const sentOf = []; let sId = 0; words.forEach((w,i)=>{ sentOf[i] = sId; if(w.pause >= 0.5) sId++; });
    words.forEach((w,i)=>{
      if(!w.em) return;
      if(U(i)){ add("emph", i, `„${w.text}“ hervorgehoben`, "skip", NR); return; }
      const me = feat(sig, WT[i].start, WT[i].end), myDur = sec(WT[i].end - WT[i].start)/WT[i].syl;
      const nb = []; for(let d=1; d<=4 && nb.length<4; d++){ for(const j of [i-d, i+d]){ if(j>=0 && j<N && sentOf[j]===sentOf[i] && !words[j].em && nb.length<4) nb.push(j); } }
      const nbRead = nb.filter(j=>!U(j)); nb.length = 0; nb.push(...nbRead);
      if(!nb.length || WT[i].sure < 0.5){ add("emph", i, `„${w.text}“ hervorgehoben`, "unsure", "zu wenig Vergleich"); return; }
      const f = nb.map(j=>({...feat(sig, WT[j].start, WT[j].end), dur: sec(WT[j].end - WT[j].start)/WT[j].syl}));
      const mean = a => a.length ? a.reduce((x,y)=>x+y,0)/a.length : null;
      const dDb = me.dbMax - mean(f.map(o=>o.dbMax));
      const sts = f.map(o=>o.stMax).filter(v=>v!==null); const dSt = me.stMax!==null && sts.length ? me.stMax - mean(sts) : null;
      const rDur = myDur / mean(f.map(o=>o.dur));
      const pts = (dDb >= P.emphDb) + (dSt!==null && dSt >= P.emphSt) + (rDur >= P.emphDur);
      add("emph", i, `„${w.text}“ hervorgehoben`, pts >= 1 ? "ok" : "no", `${dDb>=0?"+":""}${dDb.toFixed(1)} dB · ${dSt===null?"–":(dSt>=0?"+":"")+dSt.toFixed(1)+" HT"} · Dauer ×${rDur.toFixed(2)}`);
    });
    // intonation at the end of the marked word
    words.forEach((w,i)=>{
      if(!w.tone) return;
      if(U(i)){ add("into", i, `„${w.text}“ ${{up:"steigend", down:"fallend", updown:"steigend-fallend"}[w.tone]}`, "skip", NR); return; }
      const a = Math.max(WT[i].start, WT[i].lastNuc - 10), b = Math.min(sig.n, WT[i].lastNuc + 30, WT[i+1] ? WT[i+1].start : sig.n);
      const pts = []; for(let k=(w.tone==="updown"?WT[i].start:a); k<b; k++) if(sig.f0[k]) pts.push([k, st(sig.f0[k])]);
      const name = {up:"steigend", down:"fallend", updown:"steigend-fallend"}[w.tone];
      if(pts.length < 5){ add("into", i, `„${w.text}“ ${name}`, "unsure", "zu wenig Tonhöhe gemessen"); return; }
      let status, val;
      if(w.tone==="updown"){
        const vs = pts.map(p=>p[1]); const mx = Math.max(...vs), s0 = mean3(vs.slice(0,3)), s1 = mean3(vs.slice(-3));
        const ok = mx - s0 >= P.intoSt*0.75 && mx - s1 >= P.intoSt*0.75;
        status = ok ? "ok" : "no"; val = `hoch +${(mx-s0).toFixed(1)} HT, runter −${(mx-s1).toFixed(1)} HT`;
      } else {
        const delta = slope(pts) * (pts[pts.length-1][0] - pts[0][0]);
        status = w.tone==="up" ? (delta >= P.intoSt ? "ok" : "no") : (delta <= -P.intoSt ? "ok" : "no");
        val = `${delta>=0?"+":""}${delta.toFixed(1)} Halbtöne`;
      }
      add("into", i, `„${w.text}“ ${name}`, status, val);
    });
    // tempo per sentence (syllables per second of speaking time)
    let s0 = 0; let sn = 1;
    for(let i=0;i<N;i++){
      if(words[i].pause >= 0.5 || i===N-1){
        const a = WT[s0].firstNuc, b = WT[i].lastNuc + 6; let silT = 0; for(const s of seg.sil){ const lo=Math.max(s.a,a), hi=Math.min(s.b,b); if(hi>lo && s.dur>=P.minPause) silT += (hi-lo)*HOP/SR; }
        let syl = 0; for(let k=s0;k<=i;k++) syl += WT[k].syl;
        const T = Math.max(0.2, sec(b-a) - silT), rate = syl / T;
        const head = words.slice(s0, Math.min(i+1, s0+3)).map(w=>w.text).join(" ");
        let anyU = false; for(let k=s0;k<=i;k++) if(U(k)) anyU = true;
        if(anyU){ add("tempo", s0, `Satz ${sn} („${head} …“)`, "skip", NR); s0 = i+1; sn++; continue; }
        add("tempo", s0, `Satz ${sn} („${head} …“)`, rate < P.rateMin || rate > P.rateMax ? "no" : "ok", `${rate.toFixed(1)} Silben/s`);
        items[items.length-1].num = rate; items[items.length-1].last = i;
        s0 = i+1; sn++;
      }
    }
    return {items, stalls};
  }
  const mean3 = a => a.reduce((x,y)=>x+y,0)/a.length;
  function slope(p){ const n=p.length; let sx=0,sy=0,sxx=0,sxy=0; for(const [x,y] of p){ sx+=x; sy+=y; sxx+=x*x; sxy+=x*y; } const d = n*sxx - sx*sx; return d ? (n*sxy - sx*sy)/d : 0; }

  /* word times from speech recognition: [startSec, endSec] per word, null = not recognised.
     A single missing word between two recognised ones is treated as read (e.g. a name the
     recogniser does not know); longer gaps count as "nicht gelesen" and are not evaluated. */
  function timesFromRecognition(words, wt){
    const fr = s=>Math.max(0, Math.round(s*SR/HOP));
    const n = words.length, t = wt.slice(0, n);
    const unread = t.map((v,i)=>!v && !(i>0 && t[i-1] && i+1<n && t[i+1]));
    const WT = []; let lastEnd = 0;
    for(let i=0;i<n;i++){
      let v = t[i];
      if(!v && !unread[i]) v = [t[i-1][1], t[i+1][0]];
      const syl = syllables(words[i].text);
      if(!v){ WT.push({start:fr(lastEnd), end:fr(lastEnd), firstNuc:fr(lastEnd), lastNuc:fr(lastEnd), syl, sure:0, unread:true}); continue; }
      const a = fr(v[0]), b = Math.max(fr(v[1]), a+3);
      WT.push({start:a, end:b, firstNuc:Math.min(b, a+3), lastNuc:Math.max(a+1, b-4), syl, sure:1, unread:false});
      lastEnd = v[1];
    }
    return WT;
  }
  function run(samples, sr, words, P, opts){
    P = Object.assign({}, DEFAULTS, P||{});
    const x = resample(samples, sr);
    const sig = analyzeSignal(x, opts && opts.noiseDb);
    const seg = segment(sig, P);
    const rec = opts && opts.wordTimes;
    const readCount = rec ? rec.filter(Boolean).length : 0;
    if(rec && readCount < 2) return {error:"Es wurden kaum Wörter aus dem Text erkannt.", sig, seg, x, notRead:true};
    if(seg.first < 0 || (!rec && seg.nuc.length < 2)) return {error:"Keine Sprache erkannt. Ist das Mikrofon frei und laut genug?", sig, seg, x};
    if(opts && opts.align) refineUnrec(opts.align, seg, words);
    const recT = opts && opts.align ? opts.align.times : rec;
    const al = rec ? null : align(words, seg, P);
    const WT = rec ? timesFromRecognition(words, recT) : wordTimes(words, al, seg);
    if(opts && opts.decode) opts.decode.forEach((d,i)=>{ if(d && WT[i]) WT[i].decode = true; });
    const ev = evaluate(words, sig, seg, WT, P);
    const dur = sec(seg.last - seg.first);
    const sylTotal = WT.reduce((s,w)=>s+w.syl,0);
    const notRead = WT.map((w,i)=>w.unread ? i : -1).filter(i=>i>=0);
    return {x, sig, seg, al, WT, ...ev, dur, wpm: (words.length - notRead.length) / (dur/60), sylTotal, nucCount: seg.nuc.length, P, notRead, recognised: !!rec};
  }

  /* ---------- Lesegenauigkeit: Abgleich der erkannten Wörter mit dem Text ---------- */
  /* Kölner Phonetik: phonetischer Code für deutsche Wörter */
  function koeln(word){
    const s = (word||"").toLowerCase().replace(/ä/g,"a").replace(/ö/g,"o").replace(/ü/g,"u").replace(/ß/g,"s").replace(/[^a-z]/g,"");
    let out = "";
    for(let i=0;i<s.length;i++){
      const c = s[i], prev = s[i-1] || "", next = s[i+1] || "";
      let d = "";
      if("aeijouy".includes(c)) d = "0";
      else if(c==="h") d = "";
      else if(c==="b") d = "1";
      else if(c==="p") d = next==="h" ? "3" : "1";
      else if(c==="d" || c==="t") d = "csz".includes(next) && next ? "8" : "2";
      else if("fvw".includes(c)) d = "3";
      else if("gkq".includes(c)) d = "4";
      else if(c==="c"){
        if(i===0) d = "ahkloqrux".includes(next) && next ? "4" : "8";
        else d = ("ahkoqux".includes(next) && next && !"sz".includes(prev)) ? "4" : "8";
      }
      else if(c==="x") d = "ckq".includes(prev) && prev ? "8" : "48";
      else if(c==="l") d = "5";
      else if(c==="m" || c==="n") d = "6";
      else if(c==="r") d = "7";
      else if(c==="s" || c==="z") d = "8";
      out += d;
    }
    let r = ""; for(const ch of out){ if(ch !== r[r.length-1]) r += ch; }
    return r[0] + r.slice(1).replace(/0/g,"");
  }
  function lev(a, b){
    const m = a.length, n = b.length; if(!m) return n; if(!n) return m;
    let prev = Array.from({length:n+1}, (_,j)=>j);
    for(let i=1;i<=m;i++){ const cur = [i]; for(let j=1;j<=n;j++) cur[j] = Math.min(prev[j]+1, cur[j-1]+1, prev[j-1] + (a[i-1]===b[j-1] ? 0 : 1)); prev = cur; }
    return prev[n];
  }
  /* 0 … 1: Ähnlichkeit aus Schreibung (Levenshtein) und Klang (Kölner Phonetik) */
  function phonSim(a, b){
    if(!a || !b) return 0; if(a===b) return 1;
    const ka = koeln(a), kb = koeln(b);
    const sp = 1 - lev(ka, kb)/Math.max(ka.length, kb.length, 1);
    const sl = 1 - lev(a, b)/Math.max(a.length, b.length, 1);
    return 0.5*sp + 0.5*sl;
  }
  const normW = s => (s||"").toLowerCase().replace(/[^a-zäöüß]/g,"");
  /* tokens: [{word, start, end, conf}] in Lesereihenfolge (alle Ergebnisse der Spracherkennung, „[unk]“ = unverständlich).
     Dynamischer Abgleich (Levenshtein/DTW über Wörter, mit Vertauschung): richtig, ersetzt, ausgelassen, vertauscht,
     dazu eingefügte Wörter (Wiederholung, Selbstkorrektur, Einschub). */
  function alignReading(words, tokens, P){
    P = Object.assign({}, DEFAULTS, P||{});
    const T = words.map(w=>normW(w.text)), R = tokens.map(t=>({...t, w: /\[unk\]/.test(t.word) ? "" : normW(t.word)}));
    const n = T.length, m = R.length;
    const subC = (i,j)=>{ const a = T[i], b = R[j].w; if(a===b) return 0; if(!b) return 0.95; return 1.25 - 0.55*phonSim(a,b); };
    const insC = j=>R[j].w ? 1 : 0.55;
    const D = Array.from({length:n+1}, ()=>new Float64Array(m+1)), B = Array.from({length:n+1}, ()=>new Uint8Array(m+1));
    for(let i=1;i<=n;i++){ D[i][0] = i; B[i][0] = 2; }
    for(let j=1;j<=m;j++){ D[0][j] = D[0][j-1] + insC(j-1); B[0][j] = 3; }
    for(let i=1;i<=n;i++) for(let j=1;j<=m;j++){
      let best = D[i-1][j-1] + subC(i-1,j-1), from = 1;
      const del = D[i-1][j] + 1; if(del < best){ best = del; from = 2; }
      const ins = D[i][j-1] + insC(j-1); if(ins < best){ best = ins; from = 3; }
      if(i>1 && j>1 && T[i-1]!==T[i-2] && R[j-1].w===T[i-2] && R[j-2].w===T[i-1]){ const sw = D[i-2][j-2] + 0.6; if(sw < best){ best = sw; from = 4; } }
      D[i][j] = best; B[i][j] = from;
    }
    const ops = []; let i = n, j = m;
    while(i>0 || j>0){
      const f = B[i][j];
      if(f===1){ ops.push({op: T[i-1]===R[j-1].w ? "ok" : "sub", i:i-1, j:j-1}); i--; j--; }
      else if(f===2){ ops.push({op:"del", i:i-1}); i--; }
      else if(f===3){ ops.push({op:"ins", j:j-1, after:i-1}); j--; }
      else { ops.push({op:"swap", i:i-1, j:j-1}); ops.push({op:"swap", i:i-2, j:j-2, first:true}); i -= 2; j -= 2; }
    }
    ops.reverse();
    const per = T.map(()=>({status:"del", said:"", conf:null, sim:0, time:null}));
    for(const o of ops){
      if(o.op==="ins") continue;
      const p = per[o.i];
      if(o.op==="del"){ p.status = "del"; continue; }
      const r = o.op==="swap" ? R[o.j] : R[o.j];
      if(o.first) p.swapFirst = true;
      p.status = o.op; p.said = r.word; p.conf = r.conf; p.sim = o.op==="ok" ? 1 : phonSim(T[o.i], r.w);
      if(r.start != null) p.time = [r.start, r.end];
    }
    // Einschübe deuten: Wiederholung (schon gelesenes Wort noch einmal) oder Selbstkorrektur (danach folgt das richtige Wort)
    const events = [];
    for(let k=0;k<ops.length;k++){
      const o = ops[k]; if(o.op!=="ins") continue;
      const r = R[o.j]; if(!r.w && !(ops[k+1] && ops[k+1].op==="ok")) continue;        // reines Geräusch
      const nextOk = ops.slice(k+1).find(x=>x.op!=="ins");
      const recent = []; for(let q=o.after; q>=0 && q>o.after-3; q--) recent.push(q);
      if(r.w && (recent.some(q=>T[q]===r.w) || (nextOk && T[nextOk.i]===r.w))) events.push({type:"rep", word: recent.find(q=>T[q]===r.w) ?? (nextOk ? nextOk.i : Math.max(0, o.after)), said:r.word, t:r.start});
      else if(r.w && nextOk && nextOk.op==="ok" && phonSim(r.w, T[nextOk.i]) >= 0.45){ events.push({type:"selfcorr", word:nextOk.i, said:r.word, t:r.start}); per[nextOk.i].selfcorr = true; }
      else if(r.w) events.push({type:"ins", word: Math.max(0, o.after), said:r.word, t:r.start});
    }
    // Auslassungen: ein einzelnes nicht erkanntes Wort zwischen zwei erkannten mit genug Zeit dazwischen gilt als gelesen
    // (das Sprachmodell kennt nicht jedes Wort, z. B. Namen) – ohne Zeitlücke ist es ausgelassen.
    for(let k=0;k<n;k++){
      const p = per[k]; if(p.status!=="del") continue;
      const a = per[k-1], b = per[k+1];
      if(a && b && a.time && b.time && a.status!=="del" && b.status!=="del" && b.time[0] - a.time[1] >= 0.12*syllables(words[k].text)){
        p.status = "unrec"; p.time = [a.time[1], b.time[0]];
      }
    }
    for(let k=0;k<n;k++){
      const p = per[k];
      if(p.status==="del") events.push({type:"omit", word:k});
      else if(p.status==="sub") events.push({type: p.sim >= P.simClose ? "pron" : "sub", word:k, said:p.said, sim:p.sim});
      else if(p.status==="swap" && p.swapFirst) events.push({type:"swap", word:k, said:p.said + " " + per[k+1].said});
      else if(p.status==="ok" && p.conf != null && p.conf < P.confMin && T[k].length >= 4) events.push({type:"unclear", word:k, said:p.said, conf:p.conf});
    }
    events.sort((x,y)=>x.word-y.word);
    const cnt = t=>events.filter(e=>e.type===t).length;
    const S_ = per.filter(p=>p.status==="sub").length, D_ = per.filter(p=>p.status==="del").length, SW = per.filter(p=>p.swapFirst).length;
    const I_ = ops.filter(o=>o.op==="ins" && R[o.j].w).length;
    const correct = per.filter(p=>p.status==="ok" || p.status==="unrec").length;
    const readW = per.filter(p=>p.status!=="del").length;
    const pron = per.filter(p=>p.status==="ok" && (p.conf==null || p.conf >= P.confMin)).length;
    const times = per.map(p=>p.time && p.status!=="del" && (p.status!=="sub" || p.sim >= P.simClose) ? p.time : null);
    // Erlesefehler: diese Wörter werden bei der Prosodie nicht gewertet
    const decode = per.map(p=>p.status==="sub" || p.status==="swap" || !!p.selfcorr);
    return {per, events, times, decode,
      counts:{sub:S_, omit:D_, swap:SW, ins:cnt("ins"), rep:cnt("rep"), selfcorr:cnt("selfcorr"), unclear:cnt("unclear"), pron:cnt("pron")},
      wer: n ? (S_ + D_ + SW + I_)/n : 0,
      accuracy: n ? correct/n : 0,
      pronunciation: readW ? pron/readW : 0, n};
  }
  /* „nicht erkannt, vermutlich gelesen“ nur, wenn in der Lücke wirklich gesprochen wurde – sonst ausgelassen */
  function refineUnrec(RA, seg, words){
    let changed = false;
    RA.per.forEach((p,k)=>{
      if(p.status!=="unrec" || !p.time) return;
      const a = Math.round(p.time[0]*SR/HOP), b = Math.round(p.time[1]*SR/HOP);
      let sp = 0; for(let f=Math.max(0,a); f<Math.min(seg.sp.length,b); f++) sp += seg.sp[f];
      if(sp*HOP/SR < 0.07*syllables(words[k].text)){ p.status = "del"; p.time = null; RA.times[k] = null; RA.events.push({type:"omit", word:k}); RA.counts.omit++; changed = true; }
    });
    if(changed){ RA.events.sort((x,y)=>x.word-y.word); const n = RA.n; RA.accuracy = RA.per.filter(p=>p.status==="ok" || p.status==="unrec").length/n; RA.wer += 0; RA.wer = (RA.counts.sub + RA.counts.omit + RA.counts.swap + RA.counts.ins + RA.counts.rep)/n; }
  }
  /* Raumgeräusch (dB je Rahmen, Median) aus der Aufnahme während des Countdowns */
  function noiseLevel(samples, sr){
    const x = resample(samples, sr); const v = [];
    for(let s=0; s+WIN<=x.length; s+=HOP){ let e = 0; for(let j=0;j<WIN;j++) e += x[s+j]*x[s+j]; v.push(10*Math.log10(e/WIN + 1e-10)); }
    if(!v.length) return null; v.sort((a,b)=>a-b); return v[Math.floor(v.length*0.5)];
  }
  const PKEY = "lesebegleiter.labor.params";
  function loadParams(){ const P = Object.assign({}, DEFAULTS); try{ Object.assign(P, JSON.parse(localStorage.getItem(PKEY) || "{}")); }catch(e){} return P; }
  return {run, DEFAULTS, SR, HOP, syllables, loadParams, PKEY, alignReading, phonSim, koeln, noiseLevel};
})();
