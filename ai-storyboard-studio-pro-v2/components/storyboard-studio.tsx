/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useMemo, useState } from "react";
import type { Scene, Settings, StoryboardResult } from "@/lib/types";

type AIProvider = "gemini" | "grok" | "openai";
type AIConfig = { provider: AIProvider; apiKey: string; model: string };

const providerDefaults: Record<AIProvider, { label: string; model: string; help: string }> = {
  gemini: {
    label: "Google Gemini",
    model: "gemini-3.5-flash",
    help: "Cocok untuk analisis gambar dan storyboard multimodal."
  },
  grok: {
    label: "xAI Grok",
    model: "grok-4.20-reasoning",
    help: "Cocok untuk reasoning, continuity, dan prompt engineering."
  },
  openai: {
    label: "OpenAI",
    model: "gpt-5.4",
    help: "Cocok untuk structured storyboard dan analisis multimodal."
  }
};

const defaultSettings: Settings = {
  contentType: "Short Movie",
  ratio: "9:16 Vertical",
  visualStyle: "Cinematic Realistic",
  directorMode: "Professional Cinematic",
  duration: "60 seconds",
  sceneCount: 6,
  language: "Bahasa Indonesia",
  customBrief: ""
};

const tabs = [
  ["dashboard", "⌂", "Dashboard"],
  ["project", "▣", "Project"],
  ["scenes", "▤", "Scene"],
  ["character", "◉", "Character"],
  ["voice", "♬", "Voice Over"],
  ["prompts", "✎", "12V Prompt"],
  ["export", "⇩", "Export"]
];

export default function StoryboardStudio() {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [aiConfig, setAiConfig] = useState<AIConfig>({ provider: "gemini", apiKey: "", model: providerDefaults.gemini.model });
  const [showAISettings, setShowAISettings] = useState(false);
  const [image, setImage] = useState<string>("");
  const [result, setResult] = useState<StoryboardResult | null>(null);
  const [tab, setTab] = useState("dashboard");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [selectedScene, setSelectedScene] = useState<number | null>(null);
  const [projectName, setProjectName] = useState("My Magic Storyboard");
  const [voiceTone, setVoiceTone] = useState("Warm cinematic");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("ai-storyboard-v2");
      if (saved) {
        const d = JSON.parse(saved);
        if (d.settings) setSettings(d.settings);
        if (d.aiConfig) setAiConfig({ ...d.aiConfig, apiKey: "" });
        if (d.image) setImage(d.image);
        if (d.result) setResult(d.result);
        if (d.projectName) setProjectName(d.projectName);
      }
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "ai-storyboard-v2",
      JSON.stringify({ settings, aiConfig: { provider: aiConfig.provider, model: aiConfig.model }, image, result, projectName })
    );
  }, [settings, image, result, projectName]);

  const update = <K extends keyof Settings>(key: K, value: Settings[K]) =>
    setSettings((x) => ({ ...x, [key]: value }));

  async function onFile(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Gunakan file gambar.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      alert("Untuk V2 gunakan gambar maksimal 8 MB agar request server tetap aman.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImage(String(reader.result));
    reader.readAsDataURL(file);
  }

  async function generate() {
    if (!image) {
      alert("Upload foto referensi terlebih dahulu.");
      setTab("dashboard");
      return;
    }
    setBusy(true);
    setStatus("AI sedang membaca foto, karakter, komposisi, dan konteks visual...");
    try {
      const res = await fetch("/api/storyboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image, settings, brief: settings.customBrief, providerConfig: aiConfig })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");
      setResult(data);
      setTab("scenes");
      setStatus("Storyboard berhasil dibuat.");
    } catch (e) {
      setStatus("");
      alert(e instanceof Error ? e.message : "Terjadi kesalahan.");
    } finally {
      setBusy(false);
    }
  }

  async function generateSceneImage(index: number) {
    if (!result) return;
    const scene = result.scenes[index];
    const next = structuredClone(result) as StoryboardResult;
    next.scenes[index] = { ...scene, generatedImage: "loading" };
    setResult(next);
    try {
      const res = await fetch("/api/scene-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `${scene.imagePrompt}\n\nSTYLE: ${settings.visualStyle}\nRATIO: ${settings.ratio}\nCONSISTENCY: ${result.characterBible}\nPRODUCT: ${result.productBible}\nNEGATIVE: ${scene.negativePrompt}`
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Image generation failed");
      const updated = structuredClone(next) as StoryboardResult;
      updated.scenes[index] = { ...scene, generatedImage: data.image };
      setResult(updated);
    } catch (e) {
      const rollback = structuredClone(result) as StoryboardResult;
      setResult(rollback);
      alert(e instanceof Error ? e.message : "Gagal membuat gambar scene.");
    }
  }

  function exportFile(filename: string, data: string, mime = "text/plain") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([data], { type: mime }));
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const scenes = result?.scenes || [];
  const voiceLines = useMemo(
    () =>
      scenes.map(
        (s, i) =>
          `SCENE ${String(i + 1).padStart(2, "0")} · ${voiceTone}\n${s.voiceover || s.dialogue || "Tidak ada voice over."}`
      ),
    [scenes, voiceTone]
  );

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brandMark">✦</div>
          <div><b>Magic Storyboard</b><small>Studio PRO · V2</small></div>
        </div>
        <nav>{tabs.map(([id, icon, label]) => (
          <button key={id} className={tab === id ? "nav active" : "nav"} onClick={() => setTab(id)}>
            <span>{icon}</span>{label}
          </button>
        ))}</nav>
        <div className="sideNote"><b>FULL AI ENGINE</b><p>Vision → Story → Shot → Prompt → Scene Image.</p></div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div><span className="eyebrow">AI POWERED · V2</span><h1>{tab === "dashboard" ? "Storyboard Generator" : tabs.find(x => x[0] === tab)?.[2]}</h1></div>
          <div className="actions">
            <span className="live"><i/> {providerDefaults[aiConfig.provider].label}</span>
            <button className="btn ghost" onClick={() => setShowAISettings(true)}>⚙ AI Settings</button>
            <button className="btn ghost" onClick={() => {localStorage.removeItem("ai-storyboard-v2"); location.reload();}}>New Project</button>
            <button className="btn primary" disabled={busy} onClick={generate}>{busy ? "Generating..." : "✦ Generate AI"}</button>
          </div>
        </header>

        {status && <div className="statusBar">{busy ? <span className="spinner"/> : "✓"} {status}</div>}

        {tab === "dashboard" && (
          <section>
            <div className="hero">
              <div><span className="pill">DARI 1 FOTO → FULL AI STORYBOARD</span>
                <h2>Foto masuk. Film blueprint keluar.</h2>
                <p>AI benar-benar membaca referensi, mempertahankan identitas visual, lalu menyusun scene, kamera, dialog, motion, continuity, dan prompt produksi.</p>
              </div>
              <div className="heroOrb">AI<br/><small>VISION</small></div>
            </div>

            <div className="two">
              <div className="card">
                <div className="head"><div><h3>01 · Reference Image</h3><p>Foto karakter, produk, lokasi, atau visual utama.</p></div><span>MAX 8 MB</span></div>
                <label className="drop">
                  <input type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])}/>
                  {image ? <img src={image} alt="Reference"/> : <div><div className="upload">↑</div><b>Upload / drop foto</b><small>JPG · PNG · WEBP</small></div>}
                </label>
                <input className="textInput" value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="Project name"/>
              </div>

              <div className="card">
                <div className="head"><div><h3>02 · Production Brain</h3><p>Parameter ini dikirim ke AI.</p></div></div>
                <div className="form">
                  <Field label="Content Type"><select value={settings.contentType} onChange={e => update("contentType",e.target.value)}><option>Short Movie</option><option>Iklan Produk</option><option>TikTok / Reels</option><option>Company Profile</option><option>Edukasi</option><option>UGC</option><option>Cinematic Content</option></select></Field>
                  <Field label="Aspect Ratio"><select value={settings.ratio} onChange={e => update("ratio",e.target.value)}><option>9:16 Vertical</option><option>16:9 Landscape</option><option>1:1 Square</option><option>4:5 Portrait</option></select></Field>
                  <Field label="Visual Style"><select value={settings.visualStyle} onChange={e => update("visualStyle",e.target.value)}><option>Cinematic Realistic</option><option>Anime Film</option><option>3D Animation</option><option>Luxury Commercial</option><option>Documentary</option><option>Minimal Product</option></select></Field>
                  <Field label="Director Mode"><select value={settings.directorMode} onChange={e => update("directorMode",e.target.value)}><option>Professional Cinematic</option><option>Social Media Fast Cut</option><option>Emotional Storytelling</option><option>Product Commercial</option><option>Documentary Natural</option></select></Field>
                  <Field label="Duration"><select value={settings.duration} onChange={e => update("duration",e.target.value)}><option>30 seconds</option><option>60 seconds</option><option>90 seconds</option><option>120 seconds</option></select></Field>
                  <Field label="Scene Count"><select value={settings.sceneCount} onChange={e => update("sceneCount",Number(e.target.value))}><option value={3}>3 Scenes</option><option value={6}>6 Scenes</option><option value={8}>8 Scenes</option><option value={10}>10 Scenes</option><option value={12}>12 Scenes</option></select></Field>
                  <Field label="Language"><select value={settings.language} onChange={e => update("language",e.target.value)}><option>Bahasa Indonesia</option><option>English</option></select></Field>
                  <Field label="Creative Brief"><textarea value={settings.customBrief} onChange={e => update("customBrief",e.target.value)} placeholder="Contoh: buat terasa seperti iklan premium, emosional, dengan ending kuat."/></Field>
                </div>
                <button className="btn primary big" disabled={busy || !image} onClick={generate}>{busy ? "AI sedang berpikir..." : "✦ Generate Full Magic Storyboard"}</button>
              </div>
            </div>
            <div className="featureGrid">
              {["Vision Analysis","Storyboard AI","Shot List","Camera Motion","Character Lock","Voice Over","12V Prompts","Scene Image"].map((x,i)=><div className="feature" key={x}><b>{["◉","✦","▤","◎","◌","♬","✎","▣"][i]}</b><strong>{x}</strong><span>{["Analisis visual referensi.","Scene dengan continuity.","Shot, lens & composition.","Pan, dolly, orbit, crane.","Identitas konsisten.","Narasi & dialog.","Prompt produksi lengkap.","Generate frame scene."][i]}</span></div>)}
            </div>
          </section>
        )}

        {tab === "project" && <ProjectView result={result} settings={settings} image={image}/>}
        {tab === "scenes" && <ScenesView result={result} image={image} onGenerateImage={generateSceneImage} selected={selectedScene} setSelected={setSelectedScene}/>}
        {tab === "character" && <CharacterView result={result}/>}
        {tab === "voice" && <VoiceView lines={voiceLines}/>}
        {tab === "prompts" && <PromptsView result={result}/>}
        {tab === "export" && <ExportView result={result} projectName={projectName} exportFile={exportFile}/>}

        {showAISettings && (
          <div className="modalBackdrop" onClick={() => setShowAISettings(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modalHead">
                <div><span className="eyebrow">AI PROVIDER SETTINGS</span><h2>Pilih AI Engine</h2></div>
                <button className="close" onClick={() => setShowAISettings(false)}>×</button>
              </div>

              <div className="providerCards">
                {(["gemini","grok","openai"] as AIProvider[]).map((p) => (
                  <button
                    key={p}
                    className={aiConfig.provider === p ? "providerCard selected" : "providerCard"}
                    onClick={() => setAiConfig(x => ({ ...x, provider: p, model: providerDefaults[p].model }))}
                  >
                    <b>{providerDefaults[p].label}</b>
                    <span>{providerDefaults[p].help}</span>
                  </button>
                ))}
              </div>

              <label className="modalField">
                <span>API KEY</span>
                <input
                  type="password"
                  autoComplete="off"
                  value={aiConfig.apiKey}
                  onChange={(e) => setAiConfig(x => ({ ...x, apiKey: e.target.value }))}
                  placeholder={
                    aiConfig.provider === "gemini" ? "AIza..." :
                    aiConfig.provider === "grok" ? "xai-..." : "sk-..."
                  }
                />
                <small>Key dikirim ke server hanya saat Generate. Jangan masukkan key produksi ke kode frontend.</small>
              </label>

              <label className="modalField">
                <span>MODEL ID</span>
                <input value={aiConfig.model} onChange={(e) => setAiConfig(x => ({ ...x, model: e.target.value }))}/>
                <small>Model dapat diganti sesuai model yang tersedia pada akun/provider Anda.</small>
              </label>

              <div className="securityNote">
                <b>🔐 Keamanan</b>
                <p>V2 tidak menaruh API key di source code. Untuk aplikasi SaaS produksi, simpan key di server/secret manager. Penyimpanan lokal browser tetap berisiko karena dapat diakses oleh JavaScript pada origin yang sama.</p>
              </div>

              <button className="btn primary big" onClick={() => setShowAISettings(false)}>Simpan Pengaturan AI</button>
            </div>
          </div>
        )}
        <footer>Magic Storyboard Pro · Vision + Structured Production Workflow</footer>
      </main>
    </div>
  );
}

function Field({label,children}:{label:string;children:React.ReactNode}){return <label className="field"><span>{label}</span>{children}</label>}

function ProjectView({result,settings,image}:{result:StoryboardResult|null;settings:Settings;image:string}){
  const done = result ? 6 : 1;
  return <section><div className="sectionHead"><div><span className="eyebrow">PROJECT CONTROL ROOM</span><h2>{result?.projectTitle || "Belum ada storyboard"}</h2></div><span className="pill">{result ? "AI GENERATED" : "DRAFT"}</span></div>
    <div className="stats"><Stat n={result?.scenes.length||0} t="Scenes"/><Stat n={settings.duration} t="Duration"/><Stat n={settings.ratio.split(" ")[0]} t="Format"/><Stat n="12V" t="Prompt Engine"/></div>
    <div className="two">
      <div className="card"><h3>Production Status</h3>{["Reference uploaded","Vision analysis","Storyboard generated","Shot list generated","Voice over generated","Prompt package generated"].map((x,i)=><div className="check" key={x}><b>{i<done?"✓":"○"}</b>{x}</div>)}</div>
      <div className="card"><h3>Logline</h3><p className="largeText">{result?.logline || "Upload reference image lalu generate untuk mendapatkan logline AI."}</p>{image&&<img className="smallRef" src={image} alt="Reference"/>}</div>
    </div>
  </section>
}
function Stat({n,t}:{n:any;t:string}){return <div className="stat"><span>{t}</span><b>{n}</b></div>}

function ScenesView({result,image,onGenerateImage,selected,setSelected}:{result:StoryboardResult|null;image:string;onGenerateImage:(i:number)=>void;selected:number|null;setSelected:(i:number|null)=>void}){
  if(!result)return <Empty title="Belum ada storyboard" text="Upload foto dan klik Generate AI di Dashboard."/>
  return <section><div className="sectionHead"><div><span className="eyebrow">SCENE EDITOR</span><h2>Magic Storyboard & Shot List</h2></div></div>
    <div className="sceneGrid">{result.scenes.map((s,i)=><article className="sceneCard" key={s.id}>
      <div className="sceneImage">{s.generatedImage && s.generatedImage!=="loading" ? <img src={s.generatedImage} alt={s.title}/> : image ? <img src={image} alt={s.title}/> : <div className="placeholder">SCENE {String(i+1).padStart(2,"0")}</div>}<span className="sceneNo">SCENE {String(i+1).padStart(2,"0")}</span><span className="time">{s.duration}</span></div>
      <div className="sceneBody"><h3>{s.title}</h3><p>{s.storyBeat}</p><div className="meta"><b>{s.shotType}</b> · {s.lens} · {s.cameraMovement}</div><div className="sceneButtons"><button className="btn ghost" onClick={()=>setSelected(selected===i?null:i)}>{selected===i?"Hide Details":"Details"}</button><button className="btn primary" disabled={s.generatedImage==="loading"} onClick={()=>onGenerateImage(i)}>{s.generatedImage==="loading"?"Generating...":"Generate Frame"}</button></div>
      {selected===i&&<div className="detail"><p><b>Composition:</b> {s.composition}</p><p><b>Lighting:</b> {s.lighting}</p><p><b>Action:</b> {s.action}</p><p><b>Dialogue:</b> {s.dialogue||"—"}</p><p><b>Voice Over:</b> {s.voiceover||"—"}</p><p><b>Transition:</b> {s.transition}</p><p><b>Video Prompt:</b> {s.videoPrompt}</p><p><b>Negative:</b> {s.negativePrompt}</p></div>}</div>
    </article>)}</div>
  </section>
}

function CharacterView({result}:{result:StoryboardResult|null}){
 if(!result)return <Empty title="Character Bible belum tersedia" text="Generate storyboard terlebih dahulu."/>
 return <section><div className="sectionHead"><div><span className="eyebrow">CONSISTENCY ENGINE</span><h2>Character & Product Bible</h2></div></div><div className="two"><Bible title="Visual Bible" text={result.visualBible}/><Bible title="Character Bible" text={result.characterBible}/><Bible title="Product Bible" text={result.productBible}/><Bible title="Location Bible" text={result.locationBible}/></div><div className="card"><h3>Global Negative Prompt</h3><pre>{result.globalNegativePrompt}</pre></div></section>
}
function Bible({title,text}:{title:string;text:string}){return <div className="card"><h3>{title}</h3><p className="pre">{text}</p></div>}
function VoiceView({lines}:{lines:string[]}){return <section><div className="sectionHead"><div><span className="eyebrow">AUDIO</span><h2>Voice Over & Dialog</h2></div></div><div className="card">{lines.length?lines.map((x,i)=><div className="voice" key={i}><b>{x.split("\n")[0]}</b><p>{x.split("\n").slice(1).join("\n")}</p></div>):<Empty title="Belum ada script" text="Generate storyboard terlebih dahulu."/>}</div></section>}
function PromptsView({result}:{result:StoryboardResult|null}){if(!result)return <Empty title="Prompt engine kosong" text="Generate storyboard terlebih dahulu."/>;return <section><div className="sectionHead"><div><span className="eyebrow">12-V PROMPT ENGINE</span><h2>Production Prompts</h2></div></div><div className="promptGrid">{result.twelveVPrompts.map((p,i)=><div className="prompt" key={i}><header><b>12V {String(i+1).padStart(2,"0")}</b><button onClick={()=>navigator.clipboard.writeText(p)}>COPY</button></header><pre>{p}</pre></div>)}</div></section>}
function ExportView({result,projectName,exportFile}:{result:StoryboardResult|null;projectName:string;exportFile:(f:string,d:string,m?:string)=>void}){if(!result)return <Empty title="Belum ada data" text="Generate storyboard terlebih dahulu."/>;const json=JSON.stringify(result,null,2);const txt=`PROJECT: ${projectName}\n\n${result.logline}\n\n${result.scenes.map(s=>`SCENE ${s.id}: ${s.title}\n${s.storyBeat}\nSHOT: ${s.shotType} / ${s.lens}\nCAMERA: ${s.cameraMovement}\nVIDEO PROMPT: ${s.videoPrompt}\nVOICE: ${s.voiceover}`).join("\n\n")}\n\n12V PROMPTS\n${result.twelveVPrompts.map((x,i)=>`${i+1}. ${x}`).join("\n\n")}`;return <section><div className="sectionHead"><div><span className="eyebrow">DELIVERY</span><h2>Export Center</h2></div></div><div className="exportGrid"><button className="export" onClick={()=>exportFile("storyboard.json",json,"application/json")}><b>JSON</b><span>Project data lengkap</span></button><button className="export" onClick={()=>exportFile("storyboard-production.txt",txt)}><b>TXT</b><span>Storyboard + prompts + VO</span></button><button className="export" onClick={()=>window.print()}><b>PRINT / PDF</b><span>Gunakan dialog cetak browser</span></button></div></section>}
function Empty({title,text}:{title:string;text:string}){return <div className="empty"><b>{title}</b><span>{text}</span></div>}
