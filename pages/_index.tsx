import React, { useEffect, useMemo, useState } from "react";
import { FileText, Search, Upload, BookOpen, Activity, CheckCircle2, Clock3, AlertCircle, Library, Settings2, Database, ShieldCheck, Download, Plus, Command, RefreshCw } from "lucide-react";
import styles from "./_index.module.css";

type Paper = { id: string; title: string; doi?: string | null; pmid?: string | null; pmcid?: string | null; authors?: string | null; journal?: string | null; publicationYear?: number | null; isOpenAccess?: boolean; retrievalStatus?: string; source?: string };

export default function Home() {
  const [ids, setIds] = useState("");
  const [tab, setTab] = useState("All papers");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("Connecting to your private research library…");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [papers, setPapers] = useState<Paper[]>([]);
  const [total, setTotal] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const parsed = useMemo(() => ids.split(/[\\n,;\\t ]+/).map(x => x.trim()).filter(Boolean), [ids]);
  useEffect(() => {
    let live = true;
    setLoading(true);
    fetch(`/_api/library?limit=100&query=${encodeURIComponent(query)}`)
      .then(async r => { const data = await r.json(); if (!r.ok) throw new Error(data.error || "Library access failed"); return data; })
      .then(data => { if (live) { setPapers(data.items ?? []); setTotal(data.total ?? 0); setNotice(""); } })
      .catch(e => { if (live) setNotice(e.message || "Sign in to Floot to access the private library."); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [query, refresh]);
  const rows = papers.map(p => {
    const id = p.doi || (p.pmid ? `PMID: ${p.pmid}` : p.pmcid || String(p.id));
    const available = !!p.pmcid && !!p.isOpenAccess;
    return { id, title: p.title || "Untitled article", source: p.source || "Europe PMC", status: available ? "Open full text" : "Metadata found", detail: p.journal ? `${p.journal}${p.publicationYear ? " · " + p.publicationYear : ""}` : "Full text availability not confirmed", tone: available ? "good" : "info" };
  }).filter(x => tab === "All papers" || (tab === "Available" ? x.tone === "good" : x.tone !== "good"));
  const availableCount = papers.filter(p => !!p.pmcid && !!p.isOpenAccess).length;
  async function startBatch() {
    if (!parsed.length) { setNotice("Paste one or more DOI or PMID identifiers first."); return; }
    if (parsed.length > 500) { setNotice("A batch can contain up to 500 identifiers."); return; }
    setBusy(true); setNotice("Resolving identifiers in Europe PMC…");
    try {
      const response = await fetch("/_api/batch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ identifiers: parsed }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Batch retrieval failed");
      setNotice(`Batch ${data.batchId} complete: ${data.resolved} of ${data.unique} unique identifiers resolved; ${data.failed} need attention.`);
      setIds(""); setRefresh(x => x + 1);
    } catch (e) { setNotice(e instanceof Error ? e.message : "Batch retrieval failed."); }
    finally { setBusy(false); }
  }
  return <div className={styles.shell}>
    <aside className={styles.sidebar}>
      <div className={styles.brand}><div className={styles.brandMark}><BookOpen size={19}/></div><div><strong>ARH</strong><small>ACADEMIC RETRIEVAL HUB</small></div></div>
      <div className={styles.workspace}><span className={styles.dot}/><span>Research workspace</span><span className={styles.chev}>⌄</span></div>
      <div className={styles.navLabel}>WORKSPACE</div>
      <button className={`${styles.nav} ${styles.active}`}><Library size={17}/> Research library <span className={styles.navCount}>{total}</span></button>
      <button className={styles.nav}><Upload size={17}/> Batch retrieval</button>
      <button className={styles.nav}><Activity size={17}/> Jobs & activity</button>
      <div className={styles.navLabel}>TOOLS</div>
      <button className={styles.nav}><Command size={17}/> MCP connections</button>
      <button className={styles.nav}><Settings2 size={17}/> Sources & settings</button>
      <div className={styles.sideBottom}><div className={styles.secure}><ShieldCheck size={16}/><div><b>Private workspace</b><small>Requires Floot sign-in</small></div></div><div className={styles.profile}><div className={styles.avatar}>AR</div><div><b>Researcher</b><small>Workspace owner</small></div><span>···</span></div></div>
    </aside>
    <main className={styles.main}>
      <header className={styles.topbar}><div className={styles.breadcrumb}>Workspace <span>/</span> <b>Research library</b></div><div className={styles.topActions}><span className={styles.connection}><i/> {loading ? "Connecting…" : notice ? "Access needs attention" : "Library connected"}</span><button className={styles.iconBtn} onClick={()=>setRefresh(x=>x+1)} aria-label="Refresh library"><RefreshCw size={18}/></button></div></header>
      <div className={styles.content}>
        <div className={styles.heading}><div><div className={styles.eyebrow}>YOUR KNOWLEDGE BASE</div><h1>Research library</h1><p>Find, retrieve and organise scholarly literature across trusted sources.</p></div><button className={styles.outlineBtn} onClick={()=>setNotice("Citation export is the next feature to add.")}><Download size={16}/> Export library</button></div>
        <section className={styles.stats}>
          <div className={styles.stat}><span>LIBRARY ITEMS</span><div><b>{total}</b><span className={styles.statIcon}><Library size={17}/></span></div><small>Saved paper records</small></div>
          <div className={styles.stat}><span>OPEN FULL TEXT</span><div><b>{availableCount}</b><span className={styles.statIcon}><CheckCircle2 size={17}/></span></div><small>Europe PMC archive available</small></div>
          <div className={styles.stat}><span>IN PROGRESS</span><div><b>0</b><span className={styles.statIcon}><Clock3 size={17}/></span></div><small>No queued jobs</small></div>
          <div className={styles.stat}><span>NEEDS ATTENTION</span><div><b>{Math.max(0,total-availableCount)}</b><span className={styles.statIcon}><AlertCircle size={17}/></span></div><small>Metadata only or access unverified</small></div>
        </section>
        <section className={styles.batch}>
          <div className={styles.batchHead}><div className={styles.batchIcon}><Upload size={18}/></div><div><h2>Batch paper retrieval</h2><p>Paste DOI or PMID identifiers, one per line, or separated by commas.</p></div><span className={styles.limit}>UP TO 500 PAPERS</span></div>
          <textarea value={ids} onChange={e=>setIds(e.target.value)} placeholder={'10.1016/j.jacc.2024.02.014\\nPMID: 37654321\\n10.1161/CIRCULATIONAHA.123.067891'} />
          <div className={styles.batchFoot}><span>{parsed.length} / 500 identifiers</span><div><button className={styles.ghost} onClick={()=>setIds("")}>Clear</button><button className={styles.primary} onClick={startBatch} disabled={busy}><Search size={16}/>{busy?"Resolving…":"Resolve papers"}</button></div></div>
          {notice && <div className={styles.notice}><AlertCircle size={14}/>{notice}</div>}
        </section>
        <div className={styles.sectionHead}><div><h2>Recently added</h2><p>Saved paper records and full-text availability</p></div><div className={styles.search}><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search title, DOI, PMID…"/></div></div>
        <div className={styles.tableWrap}><div className={styles.tableTop}><div className={styles.tabs}>{["All papers","Available","Needs attention"].map(t=><button key={t} className={tab===t?styles.tabActive:styles.tab} onClick={()=>setTab(t)}>{t}</button>)}</div><button className={styles.filter} onClick={()=>setRefresh(x=>x+1)}><RefreshCw size={15}/> Refresh</button></div>
          <div className={styles.tableScroll}><table><thead><tr><th>PAPER</th><th>SOURCE</th><th>RETRIEVAL STATUS</th><th></th></tr></thead><tbody>{rows.map((r)=><tr key={r.id}><td><div className={styles.paper}><FileText size={17}/><div><b>{r.title}</b><small>{r.id}</small></div></div></td><td>{r.source}</td><td><span className={`${styles.status} ${styles[r.tone]}`}>{r.status}</span><small className={styles.detail}>{r.detail}</small></td><td><button className={styles.more}>···</button></td></tr>)}{!rows.length && <tr><td colSpan={4} style={{textAlign:"center",padding:32,color:"var(--muted-foreground)"}}>{loading ? "Loading library…" : "No matching papers yet. Add DOI or PMID identifiers above."}</td></tr>}</tbody></table></div>
          <div className={styles.tableBottom}>Showing {rows.length} saved records <span>Private research library</span></div>
        </div>
        <footer className={styles.footer}><span><Database size={14}/> Provenance-first retrieval</span><span>Academic Retrieval Hub · Private research workspace</span></footer>
      </div>
    </main>
  </div>;
}
   86