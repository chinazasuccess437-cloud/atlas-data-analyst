import { useEffect, useMemo, useRef, useState } from "react";
import { importDatasetFile, ACCEPTED_DATASET_TYPES } from "./utils/importers";
import {
  Activity, ArrowDownToLine, ArrowUpRight, BarChart3, Check, ChevronDown,
  CircleHelp, Database, FileSpreadsheet, Filter, LayoutDashboard, Menu,
  Search, Settings2, ShieldCheck, Sparkles, Upload, WandSparkles, X
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  AreaChart, Area
} from "recharts";
import AIAnalyst from "./components/AIAnalyst";

type Row = Record<string, string>;
type ColumnProfile = {
  name: string; type: "Text" | "Numeric"; missing: number; unique: number;
  mean?: number; median?: number; q1?: number; q3?: number; stdDev?: number;
  min?: number; max?: number; outliers?: number;
};

const median = (values: number[]) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a,b) => a-b), mid = Math.floor(sorted.length/2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid-1] + sorted[mid]) / 2;
};
const hasValue = (row: Row, key: string) => row[key] !== undefined && row[key].trim() !== "";

function profile(rows: Row[]): ColumnProfile[] {
  const keys = Object.keys(rows[0] || {});
  return keys.map(name => {
    const values = rows.map(row => row[name] || "").filter(value => value.trim() !== "");
    const numeric = values.length > 0 && values.every(value => Number.isFinite(Number(value)));
    if (!numeric) return { name, type: "Text", missing: rows.length-values.length, unique: new Set(values).size };
    const numbers = values.map(Number), sorted = [...numbers].sort((a,b)=>a-b);
    const q1 = median(sorted.slice(0, Math.ceil(sorted.length/2)));
    const q3 = median(sorted.slice(Math.floor(sorted.length/2)));
    const mean = numbers.reduce((sum,value)=>sum+value,0)/numbers.length;
    const iqr = q3-q1;
    return {
      name, type: "Numeric", missing: rows.length-values.length, unique: new Set(values).size,
      mean, median: median(numbers), q1, q3,
      stdDev: Math.sqrt(numbers.reduce((sum,value)=>sum+(value-mean)**2,0)/numbers.length),
      min: Math.min(...numbers), max: Math.max(...numbers),
      outliers: numbers.filter(value=>value<q1-1.5*iqr||value>q3+1.5*iqr).length
    };
  });
}

function correlation(x: number[], y: number[]) {
  const mx=x.reduce((s,v)=>s+v,0)/x.length, my=y.reduce((s,v)=>s+v,0)/y.length;
  const dx=Math.sqrt(x.reduce((s,v)=>s+(v-mx)**2,0)), dy=Math.sqrt(y.reduce((s,v)=>s+(v-my)**2,0));
  return dx && dy ? x.reduce((s,v,i)=>s+(v-mx)*(y[i]-my),0)/(dx*dy) : null;
}
function ranks(values: number[]) {
  const sorted=values.map((value,index)=>({value,index})).sort((a,b)=>a.value-b.value);
  const result=Array(values.length).fill(0);
  for(let i=0;i<sorted.length;){let j=i+1;while(j<sorted.length&&sorted[j].value===sorted[i].value)j++;const rank=(i+1+j)/2;for(let k=i;k<j;k++)result[sorted[k].index]=rank;i=j;}
  return result;
}

export default function App() {
  const [loading,setLoading]=useState(true);
  const [loadProgress,setLoadProgress]=useState(0);
  useEffect(()=>{
    const started=Date.now();
    const interval=window.setInterval(()=>{
      const next=Math.min(100,Math.round(((Date.now()-started)/2890)*100));
      setLoadProgress(next);
      if(next>=100){
        window.clearInterval(interval);
        window.setTimeout(()=>setLoading(false),420);
      }
    },29);
    return ()=>window.clearInterval(interval);
  },[]);

  const [rows,setRows]=useState<Row[]>([]);
  const [fileName,setFileName]=useState("No dataset loaded");
  const [tab,setTab]=useState("Overview");
  const [search,setSearch]=useState("");
  const [error,setError]=useState("");
  const [mobileMenu,setMobileMenu]=useState(false);
  const inputRef=useRef<HTMLInputElement>(null);

  const keys=useMemo(()=>Object.keys(rows[0]||{}),[rows]);
  const columns=useMemo(()=>profile(rows),[rows]);
  const numeric=columns.filter(column=>column.type==="Numeric");
  const missing=columns.reduce((sum,column)=>sum+column.missing,0);
  const duplicateRows=useMemo(()=>{const signatures=rows.map(row=>JSON.stringify(keys.map(key=>row[key]??"")));return signatures.length-new Set(signatures).size;},[rows,keys]);
  const outliers=columns.reduce((sum,column)=>sum+(column.outliers||0),0);
  const correlations=useMemo(()=>{
    const result:{a:string;b:string;pearson:number|null;spearman:number|null;n:number}[]=[];
    for(let i=0;i<numeric.length;i++)for(let j=i+1;j<numeric.length;j++){
      const a=numeric[i].name,b=numeric[j].name;
      const pairs=rows.filter(row=>hasValue(row,a)&&hasValue(row,b)&&Number.isFinite(Number(row[a]))&&Number.isFinite(Number(row[b])));
      if(pairs.length<3)continue;
      const x=pairs.map(row=>Number(row[a])),y=pairs.map(row=>Number(row[b]));
      result.push({a,b,pearson:correlation(x,y),spearman:correlation(ranks(x),ranks(y)),n:pairs.length});
    }
    return result.sort((a,b)=>Math.abs(b.pearson||0)-Math.abs(a.pearson||0));
  },[rows,numeric]);
  const filtered=useMemo(()=>rows.filter(row=>Object.values(row).some(value=>value.toLowerCase().includes(search.toLowerCase()))),[rows,search]);
  const chartData=rows.slice(0,24).map(row=>({label:row[keys[0]]||"—",value:Number(row[keys[1]])||0}));
  const strongest=correlations[0];
  const findings=rows.length ? [
    `Analysed ${rows.length.toLocaleString()} rows across ${keys.length} columns.`,
    `${missing.toLocaleString()} empty cells were found across the dataset.`,
    `${duplicateRows.toLocaleString()} exact duplicate rows were detected.`,
    columns.some(column=>column.unique===1)?`Constant columns: ${columns.filter(column=>column.unique===1).map(column=>column.name).join(", ")}.`:"No constant columns were detected.",
    `${outliers.toLocaleString()} potential numeric outliers were flagged using the 1.5×IQR rule.`,
    strongest?`${strongest.a} and ${strongest.b} have Pearson r ${strongest.pearson===null?"—":strongest.pearson.toFixed(2)} and Spearman rho ${strongest.spearman===null?"—":strongest.spearman.toFixed(2)} across ${strongest.n} paired rows.`:"Add at least two numeric columns with three or more paired values to calculate correlations."
  ] : ["No analysis has been performed yet. Upload a CSV file to generate dataset statistics and insights."];
  const aiContext=[
    `Dataset: ${fileName}`,`Rows: ${rows.length}`,`Columns: ${keys.length}`,
    "Column profiles:",...columns.map(column=>JSON.stringify(column)),
    "Calculated findings:",...findings,
    "Pairwise correlations:",...correlations.slice(0,12).map(item=>JSON.stringify(item)),
    "Note: These are descriptive checks. Correlation does not establish causation."
  ].join("\n");

  async function upload(file?:File){
    if(!file)return;
    setError("");
    try {
      const importedRows = await importDatasetFile(file);
      if(!importedRows.length || !Object.keys(importedRows[0] || {}).length){
        throw new Error("No usable tabular data was found in this file. Try a document containing a table or structured records.");
      }
      const importedHeaders = [...new Set(importedRows.flatMap(row => Object.keys(row)))];
      const normalizedRows = importedRows.map(row => Object.fromEntries(
        importedHeaders.map(header => [header, String(row[header] ?? "")])
      ));
      setRows(normalizedRows);
      setFileName(file.name);
      setSearch("");
      setError("");
      setTab("Overview");
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : "Atlas could not read this file. Check its format and try again.");
    }
  }
  function exportReport(){
    const report={file:fileName,generatedAt:new Date().toISOString(),rows:rows.length,columns,correlations,findings,methodology:{pearson:"Pairwise complete observations; product-moment linear correlation.",spearman:"Pearson correlation over average-tie ordinal ranks.",outliers:"1.5×IQR candidate flag; requires human review."}};
    const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}));
    const anchor=document.createElement("a");anchor.href=url;anchor.download="atlas-analysis-report.json";anchor.click();URL.revokeObjectURL(url);
  }
  const navItems=[
    {name:"Overview",icon:LayoutDashboard},
    {name:"Data explorer",icon:Database},
    {name:"Insights",icon:Activity},
    {name:"AI Analyst",icon:Sparkles}
  ];

  return <div className="atlas-shell">
    {loading&&<LoadingSplash progress={loadProgress}/> }
    <aside className={mobileMenu?"atlas-sidebar open":"atlas-sidebar"}>
      <div className="atlas-brand"><div className="atlas-logo"><span>A</span><i/></div><div><b>atlas</b><small>DATA INTELLIGENCE</small></div><button className="mobile-close" onClick={()=>setMobileMenu(false)}><X size={18}/></button></div>
      <div className="workspace-switch"><div className="workspace-avatar">P</div><span><b>Personal workspace</b><small>Free workspace</small></span><ChevronDown size={15}/></div>
      <div className="sidebar-label">WORKSPACE</div>
      <nav>{navItems.map(item=><button key={item.name} className={tab===item.name?"side-link selected":"side-link"} onClick={()=>{setTab(item.name);setMobileMenu(false);}}><item.icon size={17}/><span>{item.name}</span>{item.name==="AI Analyst"&&<span className="new-tag">NEW</span>}</button>)}</nav>
      <div className="sidebar-bottom">
        <div className="sidebar-tip"><div className="tip-icon"><ShieldCheck size={17}/></div><b>Private by design</b><p>Your original file is processed in this browser.</p></div>
        <button className="side-link help-link"><CircleHelp size={17}/><span>Help & documentation</span></button>
        <div className="profile-mini"><div className="profile-avatar">A</div><span><b>Atlas workspace</b><small>Local session</small></span><Settings2 size={16}/></div>
      </div>
    </aside>

    <main className="atlas-main">
      <header className="topbar">
        <button className="mobile-menu" onClick={()=>setMobileMenu(true)}><Menu size={19}/></button>
        <div className="breadcrumb">Workspace <span>/</span> <b>{tab}</b></div>
        <div className="topbar-right"><span className="system-status"><i/> Local workspace</span><div className="topbar-avatar">A</div></div>
      </header>

      <div className="page-content">
        {tab==="AI Analyst" ? <AIAnalyst datasetName={fileName} context={aiContext} rowCount={rows.length} columnCount={keys.length}/> :
        <>
          <div className="page-heading">
            <div><div className="eyebrow"><span className="eyebrow-dot"/> YOUR DATA, IN A NEW LIGHT</div><h1>{tab==="Overview"?"Good analysis starts here.":tab==="Data explorer"?"Explore every detail.":"Insights that move you forward."}</h1><p>{tab==="Overview"?"Your analytical workspace, bringing clarity to complex datasets.":tab==="Data explorer"?"Inspect, search and understand the records behind your results.":"A closer look at patterns, relationships and data quality."}</p><small className="supported-formats">SUPPORTED: CSV · XLSX · XLS · PDF · DOCX · JSON · XML · TXT</small></div>
            <div className="heading-actions"><button className="button-quiet" onClick={exportReport} disabled={!rows.length}><ArrowDownToLine size={16}/> Export report</button><button className="button-primary" onClick={()=>inputRef.current?.click()}><Upload size={16}/> Upload dataset</button><input ref={inputRef} hidden type="file" accept={ACCEPTED_DATASET_TYPES} onChange={event=>{upload(event.target.files?.[0]);event.currentTarget.value="";}}/></div>
          </div>
          {error&&<div className="inline-error">{error}<button onClick={()=>setError("")}><X size={14}/></button></div>}
          <div className="dataset-banner"><div className="dataset-icon"><FileSpreadsheet size={20}/></div><div className="dataset-details"><b>{fileName}</b><span>{rows.length ? <>Active dataset <i/> {rows.length.toLocaleString()} records <i/> {keys.length} fields</> : "Upload a supported file to begin analysis"}</span></div><div className="dataset-ready">{rows.length ? <><Check size={14}/> Ready</> : "Waiting for data"}</div><button className="dataset-menu" onClick={()=>inputRef.current?.click()}>Replace file <ArrowUpRight size={14}/></button></div>

          {tab==="Overview"&&<>
            <div className="section-kicker">DATASET AT A GLANCE <span>{rows.length ? "LIVE PROFILE" : "NO ANALYSIS YET"}</span></div>
            <div className="metric-grid">
              {[{label:"Rows analysed",value:rows.length,sub:rows.length ? "Records in this dataset" : "No records analysed",icon:Database,accent:"violet"},{label:"Data columns",value:keys.length,sub:keys.length ? `${numeric.length} numeric fields` : "No columns detected",icon:BarChart3,accent:"blue"},{label:"Missing cells",value:missing,sub:rows.length ? "Values requiring attention" : "Not yet measured",icon:Filter,accent:"amber"},{label:"Potential outliers",value:outliers,sub:rows.length ? "1.5×IQR screening" : "Not yet screened",icon:Activity,accent:"mint"}].map(metric=><article className="metric-card" key={metric.label}><div className={`metric-icon ${metric.accent}`}><metric.icon size={18}/></div><span>{metric.label}</span><strong>{metric.value.toLocaleString()}</strong><small>{metric.sub}</small><div className="metric-glow"/></article>)}
            </div>
            <div className="dashboard-grid">
              <article className="surface chart-surface"><div className="surface-heading"><div><span className="surface-overline">DATA DISTRIBUTION</span><h2>{keys[1]||"Values"} overview</h2><p>First 24 records from your current dataset</p></div><div className="chart-chip"><span/> {rows.length ? "Current dataset" : "Awaiting dataset"}</div></div><div className="main-chart">{rows.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><defs><linearGradient id="atlasFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a78bfa" stopOpacity={0.34}/><stop offset="95%" stopColor="#a78bfa" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#302644" strokeDasharray="4 5" vertical={false}/><XAxis dataKey="label" tick={{fill:"#9d91b0",fontSize:10}} axisLine={false} tickLine={false}/><YAxis tick={{fill:"#9d91b0",fontSize:10}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{background:"#1b1530",border:"1px solid #4a3866",borderRadius:12,color:"#fff"}}/><Area type="monotone" dataKey="value" stroke="#b79aff" strokeWidth={2.5} fill="url(#atlasFill)" activeDot={{r:5,fill:"#e5d7ff",stroke:"#8b5cf6"}}/></AreaChart></ResponsiveContainer> : <div className="empty-state">Upload a supported file to display your data distribution.</div>}</div></article>
              <article className="surface findings-surface"><div className="surface-heading"><div><span className="surface-overline">{rows.length ? "AUTOMATED CHECKS" : "READY WHEN YOU ARE"}</span><h2>What stands out</h2><p>Transparent statistical observations</p></div><div className="sparkle-badge"><Sparkles size={16}/></div></div><div className="finding-list">{findings.slice(0,5).map((finding,index)=><div className="finding-item" key={index}><span>{String(index+1).padStart(2,"0")}</span><p>{finding}</p></div>)}</div><button className="text-action" onClick={()=>setTab("Insights")}>Explore all insights <ArrowUpRight size={15}/></button></article>
            </div>
            <article className="surface preview-surface"><div className="surface-heading"><div><span className="surface-overline">RAW DATA</span><h2>Dataset preview</h2><p>A quick look at the first records in your file</p></div><button className="button-quiet small" onClick={()=>setTab("Data explorer")}>Open data explorer <ArrowUpRight size={14}/></button></div>{rows.length ? <DataTable keys={keys} rows={rows.slice(0,5)}/> : <p className="empty-state">No records to preview. Upload a supported file to get started.</p>}</article>
          </>}
          {tab==="Data explorer"&&<article className="surface explorer-surface"><div className="surface-heading"><div><span className="surface-overline">RECORD INSPECTOR</span><h2>Explore your dataset</h2><p>Search across values and inspect your imported records.</p></div><div className="search-box"><Search size={15}/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search any value…"/></div></div><div className="explorer-meta">Showing <b>{filtered.length.toLocaleString()}</b> matching records <span>·</span> {keys.length} columns</div><DataTable keys={keys} rows={filtered.slice(0,100)}/><p className="table-foot">Showing up to 100 matching records in this preview. Your complete dataset remains loaded locally.</p></article>}
          {tab==="Insights"&&<div className="insights-page"><div className="insight-summary"><div className="insight-summary-icon"><WandSparkles size={22}/></div><div><b>{rows.length ? "Analysis snapshot" : "Analysis not started"}</b><p>{rows.length ? "These results were calculated from the CSV currently loaded in this session." : "No dataset is loaded, so no statistical checks or insights have been generated."}</p></div></div><div className="insight-cards">{findings.map((finding,index)=><article className="surface insight-card" key={index}><span className="insight-number">INSIGHT {String(index+1).padStart(2,"0")}</span><p>{finding}</p></article>)}</div><article className="surface correlation-surface"><div className="surface-heading"><div><span className="surface-overline">RELATIONSHIP ANALYSIS</span><h2>Variable correlations</h2><p>Pearson linear and Spearman rank correlations using paired observations.</p></div></div>{correlations.length?correlations.slice(0,12).map(item=><div className="correlation-row" key={item.a+item.b}><div><b>{item.a}</b><span>with</span><b>{item.b}</b><small>{item.n} paired observations</small></div><div className="correlation-values"><span>Pearson <b>{item.pearson===null?"—":item.pearson.toFixed(3)}</b></span><span>Spearman <b>{item.spearman===null?"—":item.spearman.toFixed(3)}</b></span></div></div>):<p className="empty-state">{rows.length ? "At least two numeric columns with three paired values each are needed for correlation analysis." : "Upload a dataset before correlation analysis can run."}</p>}<p className="table-foot">Correlation describes association, not causation. Outlier flags are candidates for review, not proof of errors.</p></article></div>}
          <footer className="atlas-footer"><span>ATLAS <b>DATA ANALYST</b></span><span>Understand your data. Find your direction.</span><span><ShieldCheck size={13}/> Local-first analysis</span></footer>
        </>}
      </div>
    </main>
  </div>;
}

function LoadingSplash({progress}:{progress:number}){
  const ready=progress>=100;
  return <div className={`atlas-loading${ready?" is-ready":""}`} role="status" aria-live="polite" aria-label={ready?"Atlas is ready":"Atlas is loading"}>
    <div className="loading-aura loading-aura-one"/><div className="loading-aura loading-aura-two"/>
    <div className="loading-content">
      <div className="loading-mark-stage">
        <div className="loading-mark-card"><img src="/icons/atlas.svg" alt="Atlas icon" className="loading-mark"/></div>
        <svg className="loading-ring" viewBox="0 0 156 156" aria-hidden="true"><circle className="loading-ring-track" cx="78" cy="78" r="74"/><circle className="loading-ring-progress" cx="78" cy="78" r="74" style={{strokeDashoffset:465-(465*progress/100)}}/></svg>
      </div>
      <h1>Atlas Data Analyst</h1>
      <p className="loading-status">{ready?"Ready":"Preparing your analytical workspace"}</p>
      <div className="loading-dots" aria-hidden="true"><i/><i/><i/></div>
      <div className="loading-progress-copy"><span>{ready?"Workspace ready":"INITIALIZING WORKSPACE"}</span><b>{progress}%</b></div>
    </div>
  </div>;
}

function DataTable({keys,rows}:{keys:string[];rows:Row[]}){
  return <div className="data-table-wrap"><table className="data-table"><thead><tr>{keys.map(key=><th key={key}>{key}</th>)}</tr></thead><tbody>{rows.map((row,index)=><tr key={index}>{keys.map(key=><td key={key}>{row[key]||<span className="empty-cell">—</span>}</td>)}</tr>)}</tbody></table></div>;
}
