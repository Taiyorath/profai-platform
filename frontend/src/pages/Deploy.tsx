import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import './Deploy.css'

// ── Config ─────────────────────────────────────────────────────────────────
const LOCAL_BACKEND = 'http://localhost:8080'
const CLOUD_RUN_URL = import.meta.env.VITE_BACKEND_URL || (typeof window !== 'undefined' && window.location.hostname === 'localhost' ? 'http://localhost:8000' : 'https://profai-platform.onrender.com')
const CLOUD_URL_KEY = 'vision_cloud_url'

// ── Local helpers ───────────────────────────────────────────────────────────
function getActiveProject() { return localStorage.getItem('vision_selected_project') || null }

function getLocalProject(id: string | null) {
  if (!id) return null
  try {
    const projs = JSON.parse(localStorage.getItem('vision_projects_local') || '[]')
    return projs.find((p: any) => p.id === id) || null
  } catch { return null }
}

function getLocalJobs(id: string | null) {
  if (!id) return []
  try { return JSON.parse(localStorage.getItem(`vision_jobs_${id}`) || '[]') } catch { return [] }
}

function saveLocalProject(project: any) {
  try {
    const projs = JSON.parse(localStorage.getItem('vision_projects_local') || '[]')
    const idx = projs.findIndex((p: any) => p.id === project.id)
    if (idx >= 0) projs[idx] = project
    else projs.unshift(project)
    localStorage.setItem('vision_projects_local', JSON.stringify(projs))
  } catch {}
}

// ── Register project with a backend ────────────────────────────────────────
async function registerProject(backendUrl: string, proj: any, version: string) {
  try {
    // Try new standalone vision_api endpoint first
    const res = await fetch(`${backendUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: proj.api_key,
        project_id: proj.id,
        project_name: proj.name,
        classes: proj.classes || [],
        base_model: proj.base_model || 'yolov8n',
        version
      })
    })
    if (res.ok) return true
  } catch {}
  try {
    // Fallback to main backend
    const res = await fetch(`${backendUrl}/api/vision/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: proj.api_key,
        project_id: proj.id,
        project_name: proj.name,
        classes: proj.classes || [],
        base_model: proj.base_model || 'yolov8n',
        version
      })
    })
    if (res.ok) return true
  } catch {}
  return false
}

// ── Component ──────────────────────────────────────────────────────────────
export default function Deploy() {
  const navigate = useNavigate()
  const projectId = getActiveProject()

  const [project, setProject]         = useState<any>(null)
  const [jobs, setJobs]               = useState<any[]>([])
  const [loading, setLoading]         = useState(true)
  const [keyRevealed, setKeyRevealed] = useState(false)
  const [testFile, setTestFile]       = useState<File | null>(null)
  const [testing, setTesting]         = useState(false)
  const [testResult, setTestResult]   = useState<any>(null)
  const [activeTab, setActiveTab]     = useState('python')
  const [toast, setToast]             = useState('')
  const [regenerating, setRegenerating] = useState(false)

  // Cloud deploy state
  const [cloudUrl, setCloudUrl]         = useState(localStorage.getItem(CLOUD_URL_KEY) || CLOUD_RUN_URL)
  const [cloudStatus, setCloudStatus]   = useState<'idle'|'checking'|'online'|'offline'>('idle')
  const [showDeploy, setShowDeploy]     = useState(false)

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3500) }

  const activeBackend = cloudUrl.trim() || LOCAL_BACKEND

  // ── Load data + auto-register with cloud ──────────────────────────────────
  useEffect(() => {
    if (!projectId) { setLoading(false); return }
    const proj = getLocalProject(projectId)
    const localJobs = getLocalJobs(projectId)
    setProject(proj)
    setJobs(localJobs)
    setLoading(false)

    if (proj) {
      const best = localJobs.find((j: any) => j.status === 'complete') || localJobs[0]
      const ver = best?.version || proj.version || 'v1'

      // Auto-register with Cloud Run (the live endpoint)
      registerProject(CLOUD_RUN_URL, proj, ver).then(ok => {
        if (ok) {
          console.log('✅ Registered with Cloud Run:', CLOUD_RUN_URL)
          setCloudStatus('online')
          localStorage.setItem(CLOUD_URL_KEY, CLOUD_RUN_URL)
          // Store endpoint info for demo page to read
          localStorage.setItem('vision_cloud_endpoint', `${CLOUD_RUN_URL}/predict/${projectId}`)
          localStorage.setItem('vision_cloud_project_id', projectId)
          localStorage.setItem('vision_cloud_api_key', proj.api_key)
          localStorage.setItem('vision_cloud_classes', (proj.classes || []).join(','))
        }
      }).catch(() => setCloudStatus('offline'))

      // Also register with local backend
      registerProject(LOCAL_BACKEND, proj, ver).catch(() => {})

      // 🔥 Warmup: pre-load YOLO model in background on Render so first predict is fast
      // Fire-and-forget — no UI impact if it fails
      fetch(`${CLOUD_RUN_URL}/api/vision/warmup/${projectId}`, { method: 'POST' }).catch(() => {})
    }

    const handler = () => { setProject(getLocalProject(projectId)); setJobs(getLocalJobs(projectId)) }
    window.addEventListener('vision-projects-updated', handler)
    return () => window.removeEventListener('vision-projects-updated', handler)
  }, [projectId])

  // ── Cloud URL check ────────────────────────────────────────────────────────
  const checkCloud = async (url: string) => {
    if (!url) return
    setCloudStatus('checking')
    try {
      const res = await fetch(`${url}/health`, { signal: AbortSignal.timeout(5000) })
      if (res.ok) {
        setCloudStatus('online')
        localStorage.setItem(CLOUD_URL_KEY, url)
        // Register project with cloud backend too
        if (project) {
          const best = jobs.find((j: any) => j.status === 'complete') || jobs[0]
          await registerProject(url, project, best?.version || 'v1')
          showToast('✅ Project registered with cloud API!')
        }
      } else setCloudStatus('offline')
    } catch { setCloudStatus('offline') }
  }

  const copy = (text: string, msg?: string) => { navigator.clipboard.writeText(text); showToast(msg || 'Copied!') }

  const regenerateApiKey = () => {
    if (!projectId || !project) return
    setRegenerating(true)
    const newKey = `mvai_${projectId.slice(0, 8)}_${Math.random().toString(36).slice(2, 14)}`
    const updated = { ...project, api_key: newKey }
    setProject(updated)
    saveLocalProject(updated)
    setKeyRevealed(true)
    showToast('✓ New API key generated')
    setRegenerating(false)
  }

  const runTest = async () => {
    if (!project) return
    setTesting(true)
    setTestResult(null)

    try {
      const formData = new FormData()
      if (testFile) {
        // Use the real selected image
        formData.append('file', testFile, testFile.name)
      } else {
        // Create a minimal valid 1×1 white JPEG as fallback
        const canvas = document.createElement('canvas')
        canvas.width = 64; canvas.height = 64
        const ctx = canvas.getContext('2d')
        if (ctx) { ctx.fillStyle = '#888'; ctx.fillRect(0, 0, 64, 64) }
        const blob = await new Promise<Blob>((res) => canvas.toBlob(b => res(b!), 'image/jpeg', 0.8))
        formData.append('file', blob, 'test.jpg')
      }

      // Build URL with classes so backend always uses current project classes
      const cls = (project.classes || ['object']).map((c: string) => `classes=${encodeURIComponent(c)}`).join('&')
      const url = `${activeBackend}/predict/${projectId}?confidence=0.4&${cls}`

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'x-api-key': project.api_key },
        body: formData,
        signal: AbortSignal.timeout(45000) // 45s for Render cold start
      })

      if (res.ok) {
        const data = await res.json()
        setTestResult(data)
        const updated = { ...project, stats: { ...project.stats, total_predictions: (project.stats?.total_predictions || 0) + 1 } }
        setProject(updated)
        saveLocalProject(updated)
        showToast(`✅ ${data.predictions?.length || 0} object(s) detected in ${data.inference_time_ms}ms`)
        setTesting(false)
        return
      }
      const errText = await res.text()
      throw new Error(`${res.status}: ${errText}`)
    } catch (e: any) {
      console.warn('Prediction error:', e.message)
      showToast(`⚠️ ${e.message || 'Prediction failed'}`)
    }

    // Local simulation fallback
    setTimeout(() => {
      const classes = project.classes || ['object']
      const result = {
        status: 'success (local simulation)',
        project_id: projectId,
        model_version: project.version || 'v1',
        predictions: classes.slice(0, 2).map((label: string, i: number) => ({
          label,
          confidence: parseFloat((0.91 - i * 0.12).toFixed(3)),
          bbox_normalized: { x_center: 0.3 + i * 0.3, y_center: 0.4, width: 0.2, height: 0.3 },
          bbox_pixels: { x: 100 + i * 200, y: 150, width: 128, height: 192 }
        })),
        image: { filename: 'test.jpg', size_kb: 0, width: 640, height: 640 },
        inference_time_ms: Math.round(25 + Math.random() * 40),
        total_detections: Math.min(classes.length, 2)
      }
      setTestResult(result)
      setTesting(false)
      showToast(`✅ ${result.predictions.length} detected (local sim — start backend for real results)`)
    }, 1000)
  }

  // ── Derived values ─────────────────────────────────────────────────────────
  const bestJob  = jobs.find((j: any) => j.status === 'complete') || jobs[0] || null
  const apiKey   = project?.api_key || `mvai_${(projectId || 'proj').slice(0, 8)}_demo`
  const version  = project?.version || bestJob?.version || 'v1'
  const projName = project?.name || 'Unnamed Project'
  const isLive   = project?.status === 'live' || !!bestJob?.completed_at
  const finalMap = bestJob?.final_map50 ? parseFloat(bestJob.final_map50) : null
  const endpoint = `${CLOUD_RUN_URL}/predict/${projectId}`
  const isCloud  = cloudStatus === 'online'
  const classes: string[] = project?.classes || []

  // ── Download judge-ready demo HTML ─────────────────────────────────────────
  const downloadDemoPage = () => {
    const cls = classes.join(',')
    const chips = classes.map(c => `<span class="chip">${c}</span>`).join('')
    const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><title>${projName} Demo</title><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet"><style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,sans-serif;background:#07070f;color:#f0f0f8;min-height:100vh;display:flex;flex-direction:column;align-items:center;padding:2rem 1rem 3rem}.hdr{text-align:center;margin-bottom:2rem}.badge{display:inline-flex;align-items:center;gap:.4rem;background:rgba(0,255,136,.08);border:1px solid rgba(0,255,136,.25);color:#00ff88;font-size:.7rem;font-weight:700;letter-spacing:.1em;padding:.3rem .9rem;border-radius:99px;margin-bottom:1rem;text-transform:uppercase}.dot{width:7px;height:7px;background:#00ff88;border-radius:50%;animation:p 1.8s ease-in-out infinite}@keyframes p{0%,100%{opacity:1}50%{opacity:.3}}h1{font-size:clamp(1.6rem,4vw,2.4rem);font-weight:800;margin-bottom:.4rem}h1 span{color:#00ff88}.sub{color:#8888aa;font-size:.88rem;max-width:440px;margin:0 auto .6rem}.ep{display:inline-block;background:rgba(124,92,255,.1);border:1px solid rgba(124,92,255,.3);border-radius:99px;padding:.3rem .8rem;font-family:monospace;font-size:.63rem;color:#a590ff;margin-top:.4rem;word-break:break-all}.main{width:100%;max-width:800px;display:grid;grid-template-columns:1fr 1fr;gap:1.2rem}@media(max-width:580px){.main{grid-template-columns:1fr}}.card{background:#0f0f1a;border:1px solid #252535;border-radius:14px;padding:1.3rem}.lbl{font-size:.67rem;font-weight:700;letter-spacing:.1em;color:#8888aa;text-transform:uppercase;margin-bottom:.7rem}.irow{display:flex;flex-direction:column;gap:.4rem;font-size:.8rem}.item{display:flex;justify-content:space-between;padding:.35rem .55rem;background:#161624;border-radius:6px}.item span{color:#8888aa}.item code{font-family:monospace;font-size:.72rem;color:#a590ff}.chips{display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.4rem}.chip{background:rgba(0,255,136,.08);border:1px solid rgba(0,255,136,.2);color:#00ff88;font-size:.7rem;padding:.2rem .55rem;border-radius:99px;font-weight:600}.zone{border:2px dashed #252535;border-radius:10px;min-height:200px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6rem;cursor:pointer;transition:all .2s;position:relative;overflow:hidden}.zone:hover,.zone.drag{border-color:#7c5cff;background:rgba(124,92,255,.04)}.zone input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}.zi{font-size:2.3rem}.zh{color:#8888aa;font-size:.82rem;text-align:center}.zh strong{color:#f0f0f8}.prev{width:100%;max-height:200px;object-fit:contain;border-radius:8px;border:1px solid #252535;background:#000;display:none}.btn{width:100%;padding:.85rem;background:linear-gradient(135deg,#7c5cff,#5a3cff);border:none;border-radius:10px;color:#fff;font-size:.9rem;font-weight:700;cursor:pointer;transition:all .2s;display:flex;align-items:center;justify-content:center;gap:.5rem;margin-top:.8rem}.btn:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 10px 28px rgba(124,92,255,.35)}.btn:disabled{opacity:.5;cursor:not-allowed}.sp{width:16px;height:16px;border:2px solid rgba(255,255,255,.3);border-top-color:#fff;border-radius:50%;animation:spin .6s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.rc{background:#0f0f1a;border:1px solid #252535;border-radius:14px;padding:1.3rem;grid-column:1/-1}.empty{text-align:center;padding:1.5rem;color:#8888aa;font-size:.88rem}.plist{display:flex;flex-direction:column;gap:.65rem}.pi{background:#161624;border:1px solid #252535;border-radius:10px;padding:.85rem 1.1rem;display:flex;align-items:center;gap:.9rem;animation:fu .3s ease both}@keyframes fu{from{opacity:0;transform:translateY(6px)}to{opacity:1}}.rk{width:26px;height:26px;border-radius:50%;background:rgba(124,92,255,.15);border:1px solid rgba(124,92,255,.3);color:#7c5cff;font-size:.73rem;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0}.pl{flex:1;font-weight:600;font-size:.92rem;text-transform:capitalize}.bw{width:110px}.bar{height:4px;background:#252535;border-radius:2px;overflow:hidden;margin-bottom:2px}.bf{height:100%;border-radius:2px;background:linear-gradient(90deg,#7c5cff,#00ff88);transition:width .8s cubic-bezier(.22,1,.36,1)}.bl{font-size:.67rem;color:#8888aa;text-align:right}.pc{font-family:monospace;font-size:.88rem;font-weight:700;color:#00ff88;min-width:3.2rem;text-align:right}.meta{display:flex;gap:1.2rem;flex-wrap:wrap;margin-top:.9rem;padding-top:.9rem;border-top:1px solid #252535;font-size:.73rem;color:#8888aa}.meta strong{color:#f0f0f8}.err{background:rgba(255,80,80,.08);border:1px solid rgba(255,80,80,.3);color:#ff8080;border-radius:10px;padding:.9rem;font-size:.83rem;display:none;grid-column:1/-1}</style></head><body><div class="hdr"><div class="badge"><span class="dot"></span>Live AI · Cloud Run</div><h1>${projName} <span>AI</span></h1><p class="sub">Upload any image — detect objects with your trained model</p><div class="ep">POST ${CLOUD_RUN_URL}/predict/${projectId}</div></div><div class="main"><div class="card"><div class="lbl">Upload Image</div><div class="zone" id="zone"><input type="file" id="fi" accept="image/*" onchange="loadFile(this)"/><div class="zi">📷</div><div class="zh"><strong>Click or drag</strong> image here</div></div><img id="prev" class="prev" alt="Preview"/></div><div class="card"><div class="lbl">Model Info</div><div class="irow"><div class="item"><span>Project</span><code>${projName}</code></div><div class="item"><span>Model</span><code>${project?.base_model || 'yolov8n'}</code></div><div class="item"><span>Version</span><code>${version}</code></div></div><div class="lbl" style="margin-top:.9rem">Classes</div><div class="chips">${chips || '<span class="chip">object</span>'}</div><button class="btn" id="btn" onclick="predict()" disabled>▶ Run Prediction</button></div><div class="err" id="err"></div><div class="rc"><div class="lbl">Detection Results</div><div class="empty" id="empty">Upload an image and click Run Prediction</div><div class="plist" id="plist" style="display:none"></div><div class="meta" id="meta" style="display:none"></div></div></div><script>const API='${CLOUD_RUN_URL}',PID='${projectId}',KEY='${apiKey}',CLS='${cls}'.split(',').map(s=>s.trim()).filter(Boolean);let sel=null;const zone=document.getElementById('zone');zone.addEventListener('dragover',e=>{e.preventDefault();zone.classList.add('drag')});zone.addEventListener('dragleave',()=>zone.classList.remove('drag'));zone.addEventListener('drop',e=>{e.preventDefault();zone.classList.remove('drag');const f=e.dataTransfer.files[0];if(f)go(f)});function loadFile(i){go(i.files[0])}function go(f){sel=f;const r=new FileReader();r.onload=e=>{const p=document.getElementById('prev');p.src=e.target.result;p.style.display='block';zone.querySelector('.zi').textContent='✅';zone.querySelector('.zh').innerHTML='<strong>'+f.name+'</strong><br/><small>'+(f.size/1024).toFixed(1)+' KB</small>';document.getElementById('btn').disabled=false};r.readAsDataURL(f)}async function predict(){const btn=document.getElementById('btn'),err=document.getElementById('err');err.style.display='none';if(!sel)return;btn.disabled=true;btn.innerHTML='<div class="sp"></div> Running...';try{await fetch(API+'/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({api_key:KEY,project_id:PID,project_name:'${projName}',classes:CLS,base_model:'${project?.base_model || 'yolov8n'}',version:'${version}'})});const form=new FormData();form.append('file',sel);const res=await fetch(API+'/predict/'+PID+'?confidence=0.4',{method:'POST',headers:{'x-api-key':KEY},body:form});if(!res.ok)throw new Error(res.status+': '+await res.text());render(await res.json())}catch(e){err.textContent='Error: '+e.message;err.style.display='block'}finally{btn.disabled=false;btn.innerHTML='▶ Run Prediction'}}function render(data){const ps=data.predictions||[],list=document.getElementById('plist'),meta=document.getElementById('meta'),empty=document.getElementById('empty');list.innerHTML='';empty.style.display=ps.length?'none':'block';if(!ps.length){empty.textContent='No objects detected. Try a different image.';return}list.style.display='flex';ps.forEach((p,i)=>{const c=(p.confidence*100).toFixed(1),d=document.createElement('div');d.className='pi';d.style.animationDelay=i*60+'ms';d.innerHTML='<div class="rk">'+(i+1)+'</div><div class="pl">'+p.label+'</div><div class="bw"><div class="bar"><div class="bf" style="width:0%"></div></div><div class="bl">'+c+'%</div></div><div class="pc">'+c+'%</div>';list.appendChild(d);setTimeout(()=>{d.querySelector('.bf').style.width=c+'%'},50+i*60)});meta.style.display='flex';meta.innerHTML='<span>🎯 <strong>'+ps.length+'</strong> detected</span><span>⚡ <strong>'+data.inference_time_ms+'ms</strong></span><span>🤖 <strong>'+data.model_version+'</strong></span><span>☁️ <strong>Cloud Run</strong></span>'}<\/script></body></html>`
    const blob = new Blob([html], { type: 'text/html' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `${projName.replace(/\s+/g,'_')}_VisionAI_Demo.html`
    a.click()
    URL.revokeObjectURL(url)
    showToast('✅ Demo downloaded! Share this HTML file with judges — works on any device.')
  }

  const SNIPPETS: Record<string, string> = {
    python: `import requests

API_KEY = "${apiKey}"
PROJECT_ID = "${projectId}"
ENDPOINT = "${activeBackend}/predict/{PROJECT_ID}"

with open("image.jpg", "rb") as f:
    response = requests.post(
        ENDPOINT.format(PROJECT_ID=PROJECT_ID),
        params={"confidence": 0.4},
        headers={"x-api-key": API_KEY},
        files={"file": f}
    )

data = response.json()
for pred in data["predictions"]:
    print(f"{pred['label']}: {pred['confidence']:.2f}")`,

    js: `const API_KEY = "${apiKey}";
const ENDPOINT = "${activeBackend}/predict/${projectId}";

async function predict(imageFile) {
  const form = new FormData();
  form.append("file", imageFile);

  const res = await fetch(\`\${ENDPOINT}?confidence=0.4\`, {
    method: "POST",
    headers: { "x-api-key": API_KEY },
    body: form
  });
  return res.json();
}

// Usage:
// const input = document.querySelector('input[type="file"]');
// input.onchange = async (e) => {
//   const result = await predict(e.target.files[0]);
//   console.log(result.predictions);
// };`,

    curl: `curl -X POST \\
  "${activeBackend}/predict/${projectId}?confidence=0.4" \\
  -H "x-api-key: ${apiKey}" \\
  -F "file=@image.jpg"`,

    react: `import { useState } from "react";

const API_KEY = "${apiKey}";
const ENDPOINT = "${activeBackend}/predict/${projectId}";

export function VisionPredictor() {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const predict = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(\`\${ENDPOINT}?confidence=0.4\`, {
      method: "POST",
      headers: { "x-api-key": API_KEY },
      body: form
    });
    setResults(await res.json());
    setLoading(false);
  };

  return (
    <div>
      <input type="file" accept="image/*" onChange={predict} />
      {loading && <p>Running inference...</p>}
      {results?.predictions?.map((p, i) => (
        <div key={i}>{p.label}: {(p.confidence * 100).toFixed(1)}%</div>
      ))}
    </div>
  );
}`
  }

  if (!projectId) return (
    <div className="page" style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'100%', gap:'1rem' }}>
      <div style={{ color:'var(--text2)' }}>No project selected</div>
      <button className="btn-primary" onClick={() => navigate('/')}>← Go to Dashboard</button>
    </div>
  )

  if (loading) return <div className="page" style={{ textAlign:'center', padding:'3rem', color:'var(--text3)' }}>Loading...</div>

  return (
    <div className="page">
      {/* Header */}
      <div className="page-header compact" style={{ marginBottom:'2rem' }}>
        <div>
          <div className="breadcrumb" onClick={() => navigate('/')}>← BACK TO DASHBOARD</div>
          <h1>Deploy &amp; Integrate</h1>
          <p className="subtitle">
            {projName} · {version} ·&nbsp;
            <span style={{ color: isLive ? '#00ff88' : '#aaa' }}>{isLive ? '🟢 Live' : '⚪ Setup'}</span>
            {isCloud && <span style={{ color:'#7c5cff', marginLeft:'.5rem' }}>· ☁️ Cloud</span>}
          </p>
        </div>
        <div className="deploy-version-badge">{version} {isLive ? '● LIVE' : '○ SETUP'}</div>
      </div>

      {/* ── Live Cloud Endpoint Banner ── */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(124,92,255,.12), rgba(0,255,136,.06))',
          border: '1px solid rgba(124,92,255,.4)',
          borderRadius: 'var(--radius)',
          padding: '1.1rem 1.5rem',
          marginBottom: '2rem',
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div style={{ display:'flex', alignItems:'center', gap:'.5rem' }}>
            <span style={{ fontSize:'1.1rem' }}>☁️</span>
            <div>
              <div style={{ fontSize:'.65rem', fontWeight:700, letterSpacing:'.1em', color:'var(--text2)', textTransform:'uppercase', marginBottom:'.2rem' }}>Live Cloud Endpoint</div>
              <code style={{ fontFamily:'JetBrains Mono,monospace', fontSize:'.8rem', color:'#a590ff' }}>
                {CLOUD_RUN_URL}/predict/{projectId || '{project_id}'}
              </code>
            </div>
          </div>
          <div style={{ display:'flex', gap:'.6rem', marginLeft:'auto', flexWrap:'wrap' }}>
            <button className="btn-ghost small" onClick={() => { navigator.clipboard.writeText(`${CLOUD_RUN_URL}/predict/${projectId}`); showToast('Endpoint copied!') }}>
              Copy Endpoint
            </button>
            <button
              className="btn-primary"
              style={{ padding:'.45rem 1rem', fontSize:'.8rem', background:'linear-gradient(135deg,#00c96b,#00ff88)', color:'#000', fontWeight:700 }}
              onClick={downloadDemoPage}
            >
              ⬇ Download for Judges
            </button>
            <a href="/vision_demo.html" target="_blank" style={{ textDecoration:'none' }}>
              <button className="btn-ghost small">🚀 Open Demo</button>
            </a>
            <a href={`${CLOUD_RUN_URL}/docs`} target="_blank" style={{ textDecoration:'none' }}>
              <button className="btn-ghost small">API Docs ↗</button>
            </a>
          </div>
        </div>

      <div className="deploy-layout">

        {/* ── Cloud Deploy Card ── */}
        <div className="deploy-card full-width" style={{ border: isCloud ? '1px solid #7c5cff' : '1px solid var(--border)', background: isCloud ? 'rgba(124,92,255,.05)' : undefined }}>
          <div style={{ display:'flex', alignItems:'center', gap:'1rem', marginBottom:'1rem' }}>
            <div className="section-label" style={{ margin:0 }}>☁️ CLOUD DEPLOYMENT</div>
            <button className="btn-ghost small" onClick={() => setShowDeploy(!showDeploy)}>
              {showDeploy ? 'Hide' : 'Set Up Cloud Endpoint'}
            </button>
            {isCloud && <span style={{ fontSize:'.75rem', color:'#00ff88' }}>● Online</span>}
            {cloudStatus === 'offline' && <span style={{ fontSize:'.75rem', color:'#ff6060' }}>● Offline</span>}
            {cloudStatus === 'checking' && <span style={{ fontSize:'.75rem', color:'#ffd700' }}>● Checking...</span>}
          </div>

          {showDeploy && (
            <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
              {/* Step 1: Deploy via Cloud Run */}
              <div style={{ background:'var(--surface2)', borderRadius:'var(--radius)', padding:'1rem' }}>
                <div className="section-label" style={{ marginBottom:'.6rem' }}>STEP 1: Deploy vision_api/ to Google Cloud Run (free tier)</div>
                <div className="code-block" style={{ fontSize:'.72rem' }}>
                  <pre>{`# One-time setup (run in your terminal):
cd vision_api/

# Option A — Cloud Run (Google, production-grade)
gcloud run deploy vision-ai-predict \\
  --source . \\
  --region us-central1 \\
  --allow-unauthenticated \\
  --port 8080

# Option B — Railway (easiest, 1 click):
# Go to https://railway.app → New Project → Deploy from GitHub
# Point it to the vision_api/ folder

# Option C — Render (free):
# Go to https://render.com → New Web Service → vision_api/`}</pre>
                </div>
              </div>

              {/* Step 2: Enter URL */}
              <div style={{ background:'var(--surface2)', borderRadius:'var(--radius)', padding:'1rem' }}>
                <div className="section-label" style={{ marginBottom:'.6rem' }}>STEP 2: Paste Your Cloud URL</div>
                <div style={{ display:'flex', gap:'.5rem' }}>
                  <input
                    type="text"
                    placeholder="https://vision-ai-predict-xxxx-uc.a.run.app"
                    value={cloudUrl}
                    onChange={e => setCloudUrl(e.target.value)}
                    style={{ flex:1, background:'var(--surface)', border:'1px solid var(--border)', borderRadius:8, color:'var(--text)', fontFamily:'monospace', fontSize:'.8rem', padding:'.6rem .9rem', outline:'none' }}
                  />
                  <button className="btn-primary" style={{ padding:'.6rem 1.2rem', fontSize:'.8rem' }} onClick={() => checkCloud(cloudUrl)}>
                    Connect
                  </button>
                  {cloudUrl && <button className="btn-ghost small" onClick={() => { setCloudUrl(''); localStorage.removeItem(CLOUD_URL_KEY); setCloudStatus('idle') }}>Clear</button>}
                </div>
                {cloudStatus === 'online' && (
                  <div style={{ marginTop:'.5rem', fontSize:'.75rem', color:'#00ff88' }}>
                    ✅ Cloud API is online! All code snippets and Run Prediction now use your cloud URL.
                  </div>
                )}
                {cloudStatus === 'offline' && (
                  <div style={{ marginTop:'.5rem', fontSize:'.75rem', color:'#ff6060' }}>
                    ❌ Could not reach that URL. Make sure the service is deployed and CORS is enabled.
                  </div>
                )}
              </div>

              {/* Active endpoint */}
              <div style={{ fontSize:'.75rem', color:'var(--text2)' }}>
                Active endpoint:&nbsp;
                <code style={{ color: isCloud ? '#7c5cff' : 'var(--text3)', background:'var(--surface2)', padding:'.1rem .4rem', borderRadius:4 }}>
                  {endpoint}
                </code>
                <button className="btn-ghost small" style={{ marginLeft:'.5rem' }} onClick={() => copy(endpoint, 'Endpoint copied')}>Copy</button>
              </div>
            </div>
          )}

          {!showDeploy && (
            <div style={{ fontSize:'.78rem', color:'var(--text2)' }}>
              {isCloud
                ? `Using cloud endpoint: ${cloudUrl}`
                : 'Deploy the vision_api/ folder to Cloud Run, Railway, or Render to get a public HTTPS URL that works from any laptop.'}
            </div>
          )}
        </div>

        {/* ── Project Info ── */}
        <div className="deploy-card">
          <div className="section-label">PROJECT DETAILS</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'.8rem', fontSize:'.8rem' }}>
            <div><span style={{ color:'var(--text3)' }}>Name:</span><br /><strong>{projName}</strong></div>
            <div><span style={{ color:'var(--text3)' }}>Model:</span><br /><strong>{project?.base_model || 'yolov8n'}</strong></div>
            <div><span style={{ color:'var(--text3)' }}>Version:</span><br /><strong>{version}</strong></div>
            <div><span style={{ color:'var(--text3)' }}>Status:</span><br /><strong style={{ color: isLive ? '#00ff88' : '#aaa' }}>{isLive ? 'live' : 'setup'}</strong></div>
            <div><span style={{ color:'var(--text3)' }}>Classes:</span><br /><strong>{project?.classes?.join(', ') || '—'}</strong></div>
            <div><span style={{ color:'var(--text3)' }}>Predictions:</span><br /><strong>{project?.stats?.total_predictions || 0}</strong></div>
          </div>
          {bestJob && (
            <div style={{ marginTop:'1rem', padding:'.8rem', background:'var(--surface2)', borderRadius:'var(--radius)', fontSize:'.78rem' }}>
              <div className="section-label" style={{ marginBottom:'.5rem' }}>LAST TRAINING RUN</div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'.5rem' }}>
                <div><span style={{ color:'var(--text3)' }}>Model</span><br /><strong>{bestJob.base_model}</strong></div>
                <div><span style={{ color:'var(--text3)' }}>Epochs</span><br /><strong>{bestJob.epoch_total}</strong></div>
                <div><span style={{ color:'var(--text3)' }}>mAP50</span><br /><strong style={{ color:'#00ff88' }}>{finalMap ? `${(finalMap * 100).toFixed(1)}%` : '—'}</strong></div>
              </div>
            </div>
          )}
        </div>

        {/* ── API Key ── */}
        <div className="deploy-card">
          <div className="section-label">API KEY</div>
          <div className="api-key-box">
            <code style={{ wordBreak:'break-all', flex:1 }}>
              {keyRevealed ? apiKey : `${apiKey.slice(0, 18)}••••••••••••••••`}
            </code>
            <button className="btn-ghost small" onClick={() => setKeyRevealed(!keyRevealed)}>{keyRevealed ? 'Hide' : 'Reveal'}</button>
            <button className="btn-ghost small" onClick={() => copy(apiKey, 'API Key copied')}>Copy</button>
          </div>
          <div className="api-note">
            ⚠ Store securely. &nbsp;
            <button className="btn-ghost small" onClick={regenerateApiKey} disabled={regenerating} style={{ fontSize:'.72rem' }}>
              {regenerating ? 'Regenerating...' : '↻ Regenerate'}
            </button>
          </div>
        </div>

        {/* ── Live Test ── */}
        <div className="deploy-card">
          <div className="section-label">PREDICT ENDPOINT</div>
          <div className="endpoint-box">
            <span className="method-badge post">POST</span>
            <code style={{ flex:1, wordBreak:'break-all', fontSize:'.75rem' }}>{endpoint}?confidence=0.4</code>
            <button className="btn-ghost small" onClick={() => copy(`${endpoint}?confidence=0.4`, 'Endpoint copied')}>Copy</button>
          </div>

          <div className="section-label" style={{ marginTop:'1.5rem' }}>LIVE TEST</div>
          <div style={{ fontSize:'.75rem', color:'var(--text2)', marginBottom:'.6rem' }}>
            Using: <code style={{ color: isCloud ? '#7c5cff' : 'var(--text3)' }}>{activeBackend}</code>
            {isCloud && ' (☁️ cloud)'}
          </div>
          <label className="test-upload-zone" style={{ cursor: 'pointer', display: 'block', position: 'relative' }}>
            {testFile ? (
              <div style={{ padding: '.75rem', textAlign: 'center', color: '#00ff88', fontSize: '.82rem' }}>
                ✅ {testFile.name} ({(testFile.size/1024).toFixed(1)} KB) — ready
              </div>
            ) : 'Drop an image to test'}
            <input type="file" accept="image/*" hidden onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) { setTestFile(f); showToast('Image loaded — click Run Prediction') }
            }} />
          </label>
          <button className="btn-primary" onClick={runTest} disabled={testing} style={{ opacity: testing ? .5 : 1 }}>
            {testing ? '⏳ Running inference...' : '▶ Run Prediction'}
          </button>
          <div className="response-box">
            <pre>{testResult
              ? JSON.stringify(testResult, null, 2)
              : testing
              ? '{ "status": "running inference..." }'
              : `{\n  "project_id": "${projectId}",\n  "model_version": "${version}",\n  "predictions": [],\n  "total_detections": 0\n}`}
            </pre>
          </div>
        </div>

        {/* ── Code Snippets ── */}
        <div className="deploy-card full-width">
          <div className="section-label">INTEGRATION CODE {isCloud && '(using cloud URL)'}</div>
          <div className="code-tabs">
            {(['python', 'js', 'curl', 'react'] as const).map(tab => (
              <button key={tab} className={`code-tab${activeTab === tab ? ' active' : ''}`} onClick={() => setActiveTab(tab)}>
                {tab === 'js' ? 'JavaScript' : tab === 'react' ? 'React' : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
          <div className="code-block"><pre>{SNIPPETS[activeTab]}</pre></div>
          <button className="btn-ghost small" onClick={() => copy(SNIPPETS[activeTab], 'Code copied')}>Copy Code</button>
        </div>

        {/* ── API Reference ── */}
        <div className="deploy-card full-width">
          <div className="section-label">REST API REFERENCE</div>
          <div className="api-table">
            <div className="api-row header-row"><span>Method</span><span>Endpoint</span><span>Description</span><span>Auth</span></div>
            {[
              { m:'POST', e:`/predict/${projectId}`, d:'Run inference on image', a:'x-api-key header' },
              { m:'GET',  e:`/predict/${projectId}/history`, d:'Prediction count', a:'None' },
              { m:'POST', e:'/register', d:'Register project', a:'None' },
              { m:'GET',  e:'/health', d:'Service health check', a:'None' },
              { m:'GET',  e:'/docs', d:'Interactive API docs', a:'None' },
            ].map((api, i) => (
              <div className="api-row" key={i}>
                <span className={`method-badge ${api.m.toLowerCase()}`}>{api.m}</span>
                <code style={{ fontSize:'.72rem' }}>{api.e}</code>
                <span>{api.d}</span>
                <span style={{ color:'var(--text3)' }}>{api.a}</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop:'1rem', fontSize:'.75rem', color:'var(--text2)' }}>
            📄 Full interactive docs: <a href={`${activeBackend}/docs`} target="_blank" rel="noreferrer" style={{ color:'#7c5cff' }}>{activeBackend}/docs</a>
          </div>
        </div>

      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
