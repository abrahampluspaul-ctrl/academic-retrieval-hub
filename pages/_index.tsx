import React, { useMemo, useState } from "react";
import { FileText, Search, Upload, BookOpen, Activity, CheckCircle2, Clock3, AlertCircle, Library, Settings2, Database, ShieldCheck, Download, Plus, Command } from "lucide-react";
import styles from "./_index.module.css";

const sample = [
  { id: "10.1016/j.jacc.2024.02.014", title: "Contemporary approaches to coronary intervention in complex disease", source: "Crossref · PubMed", status: "Available", detail: "Open full text · Europe PMC", tone: "good" },
  { id: "PMID: 37654321", title: "Acute pancreatitis and myocardial ischemia: clinical mechanisms", source: "PubMed", status: "Metadata found", detail: "Full text not yet resolved", tone: "info" },
  { id: "10.1161/CIRCULATIONAHA.123.067891", title: "Cardiovascular outcomes after contemporary revascularization", source: "Crossref · OpenAlex", status: "Needs access", detail: "Publisher subscription required", tone: "warn" },
];

export default function Home() {
  const [ids, setIds] = useState("");
  const [tab, setTab] = useState("All papers");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("Demo records are illustrative. Connect retrieval sources to start a real batch.");
  const [busy, setBusy] = useState(false);
  const parsed = useMemo(() => ids.split(/[\\n,;\\t ]+/).map(x => x.trim()).filter(Boolean), [ids]);
  const rows = sample.filter(x => (tab === "All papers" || (tab === "Available" ? x.tone === "good" : x.tone !== "good")) && (!query || (x.title + x.id).toLowerCase().includes(query.toLowerCase())));
  async function startBatch() {
    if (!parsed.length) { setNotice("Paste one or more DOI or PMID identifiers first."); return; }
    if (parsed.length > 500) { setNotice("A batch can contain up to 500 identifiers."); return; }
    setBusy(true); setNotice("Batch intake UI is ready; the retrieval API is being connected in the next implementation step."); setBusy(false);
  }
  return <div className={styles.shell}>
    <aside className={styles.sidebar}>
      <div className={styles.brand}><div className={styles.brandMark}><BookOpen size={19}/></div><div><strong>ARH</strong><small>ACADEMIC RETRIEVAL HUB</small></div></div>
      <div className={styles.workspace}><span className={styles.dot}/><span>Research workspace</span><span className={styles.chev}>⌄</span></div>
      <div className={styles.navLabel}>WORKSPACE</div>
      <button className={`${styles.nav} ${styles.active}`}><Library size={17}/> Research library <span className={styles.navCount}>03</span></button>
      <button className={styles.nav}><Upload size={17}/> Batch retrieval</button>
      <button className={styles.nav}><Activity size={17}/> Jobs & activity</button>
      <div className={styles.navLabel}>TOOLS</div>
      <button className={styles.nav}><Command size={17}/> MCP connections</button>
      <button className={styles.nav}><Settings2 size={17}/> Sources & settings</button>
      <div className={styles.sideBottom}><div className={styles.secure}><ShieldCheck size={16}/><div><b>Private workspace</b><small>Your library is not public</small></div></div><div className={styles.profile}><div className={styles.avatar}>AR</div><div><b>Researcher</b><small>Workspace owner</small></div><span>···</span></div></div>
    </aside>
    <main className={styles.main}>
      <header className={styles.topbar}><div className={styles.breadcrumb}>Workspace <span>/</span> <b>Research library</b></div><div className={styles.topActions}><span className={styles.connection}><i/> API status: setup pending</span><button className={styles.iconBtn} aria-label="Settings"><Settings2 size={18}/></button></div></header>
      <div className={styles.content}>
        <div className={styles.heading}><div><div className={styles.eyebrow}>YOUR KNOWLEDGE BASE</div><h1>Research library</h1><p>Find, retrieve and organise scholarly literature across trusted sources.</p></div><button className={styles.outlineBtn}><Download size={16}/> Export library</button></div>
        <section className={styles.stats}>
          <div className={styles.stat}><span>LIBRARY ITEMS · DEMO</span><div><b>03</b><span className={styles.statIcon}><Library size={17}/></span></div><small>Illustrative records only</small></div>
          <div className={styles.stat}><span>FULL TEXT AVAILABLE · DEMO</span><div><b>01</b><span className={styles.statIcon}><CheckCircle2 size={17}/></span></div><small>Sample availability state</small></div>
          <div className={styles.stat}><span>IN PROGRESS · DEMO</span><div><b>00</b><span className={styles.statIcon}><Clock3 size={17}/></span></div><small>No live jobs yet</small></div>
          <div className={styles.stat}><span>NEEDS ATTENTION · DEMO</span><div><b>01</b><span className={styles.statIcon}><AlertCircle size={17}/></span></div><small>Sample access issue</small></div>
        </section>
        <section className={styles.batch}>
          <div className={styles.batchHead}><div className={styles.batchIcon}><Upload size={18}/></div><div><h2>Batch paper retrieval</h2><p>Paste DOI or PMID identifiers, one per line, or separated by commas.</p></div><span className={styles.limit}>UP TO 500 PAPERS</span></div>
          <textarea value={ids} onChange={e=>setIds(e.target.value)} placeholder={"10.1016/j.jacc.2024.02.014\\nPMID: 37654321\\n10.1161/CIRCULATIONAHA.123.067891"} />
          <div className={styles.batchFoot}><span>{parsed.length} / 500 identifiers</span><div><button className={styles.ghost} onClick={()=>setIds("")}>Clear</button><button className={styles.primary} onClick={startBatch} disabled={busy}><Search size={16}/>{busy?"Starting…":"Resolve papers"}</button></div></div>
          {notice && <div className={styles.notice}><AlertCircle size={14}/>{notice}</div>}
        </section>
        <div className={styles.sectionHead}><div><h2>Recently added</h2><p>Paper records and full-text availability</p></div><div className={styles.search}><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search title, DOI, PMID…"/></div></div>
        <div className={styles.tableWrap}><div className={styles.tableTop}><div className={styles.tabs}>{["All papers","Available","Needs attention"].map(t=><button key={t} className={tab===t?styles.tabActive:styles.tab} onClick={()=>setTab(t)}>{t}</button>)}</div><button className={styles.filter}><Plus size={15}/> Add paper</button></div>
          <div className={styles.tableScroll}><table><thead><tr><th>PAPER</th><th>SOURCE</th><th>RETRIEVAL STATUS</th><th></th></tr></thead><tbody>{rows.map((r)=><tr key={r.id}><td><div className={styles.paper}><FileText size={17}/><div><b>{r.title}</b><small>{r.id}</small></div></div></td><td>{r.source}</td><td><span className={`${styles.status} ${styles[r.tone]}`}>{r.status}</span><small className={styles.detail}>{r.detail}</small></td><td><button className={styles.more}>···</button></td></tr>)}</tbody></table></div>
          <div className={styles.tableBottom}>Showing {rows.length} sample records <span>Illustrative preview data</span></div>
        </div>
        <footer className={styles.footer}><span><Database size={14}/> Provenance-first retrieval</span><span>Academic Retrieval Hub · Private research workspace</span></footer>
      </div>
    </main>
  </div>;
}
