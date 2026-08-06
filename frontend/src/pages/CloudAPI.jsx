import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import axios from "axios";

import "../components/cloud/cloud-styles.css";

import UploadZone from "../components/cloud/UploadZone";
import DeployProgress from "../components/cloud/DeployProgress";
import EndpointCard from "../components/cloud/EndpointCard";
import SecurityScan from "../components/cloud/SecurityScan";
import AutoScaleSimulator from "../components/cloud/AutoScaleSimulator";
import Background3D from "../components/cloud/Background3D";

const API_BASE = "http://localhost:8000";

export default function CloudAPI({ onBack }) {
  const [stage, setStage] = useState("upload");
  const [modelData, setModelData] = useState(null);
  const [awaitingSecurityDecision, setAwaitingSecurityDecision] = useState(false);

  const handleUploaded = (data) => {
    setModelData(data);
    if (data.security_scan && (data.security_scan.blocked || data.security_scan.status !== "CLEAN")) {
      setAwaitingSecurityDecision(true);
      return;
    }
    proceedToDeploy(data);
  };

  const proceedToDeploy = async (data) => {
    setAwaitingSecurityDecision(false);
    setStage("deploying");
    try {
      const aiRes = await axios.post(`${API_BASE}/api/upload/analyze/${data.model_id}`, { inspection: data.inspection });
      setModelData(prev => ({ ...prev, aiAnalysis: aiRes.data }));
    } catch { /* skip */ }
  };

  const handleDeployed = (endpoint) => {
    setModelData(prev => ({ ...prev, endpoint, deployedAt: new Date().toISOString() }));
    setStage("done");
  };

  const handleReset = () => {
    setModelData(null);
    setAwaitingSecurityDecision(false);
    setStage("upload");
  };

  return (
    <div className="dashboard-content fade-in" style={{ minHeight: '100vh', position: 'relative', overflowX: 'hidden' }}>
      {/* Background Glow */}
      <div style={{
        position: 'fixed', top: '50%', left: '50%', width: '80vw', height: '80vw',
        transform: 'translate(-50%, -50%)', zIndex: 0,
        background: 'radial-gradient(circle, rgba(255,255,255,0.02) 0%, rgba(0,0,0,0) 60%)',
        filter: 'blur(60px)', pointerEvents: 'none'
      }} />
       
       <header style={{ position: 'relative', zIndex: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px 32px' }}>
         <button
           onClick={onBack}
           style={{ 
             background: 'transparent', 
             border: '1px solid #444', 
             color: '#888',
             padding: '8px 16px',
             fontSize: 11,
             fontWeight: 500,
             letterSpacing: '0.15em',
             textTransform: 'uppercase',
             borderRadius: '4px',
             cursor: 'pointer',
             display: 'flex',
             alignItems: 'center',
             gap: '8px',
             transition: 'all 0.3s ease'
           }}
           onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#ffffff'; e.currentTarget.style.color = '#ffffff'; }}
           onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#444'; e.currentTarget.style.color = '#888'; }}
         >
           <ArrowLeft size={14} /> MAIN TERMINAL
         </button>
       </header>

       <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px', position: 'relative', zIndex: 10 }}>
           <div className="glass-panel main-panel">
             {stage === "upload" && !awaitingSecurityDecision && (
               <UploadZone apiBase={API_BASE} onUploaded={handleUploaded} />
             )}
             {awaitingSecurityDecision && (
               <SecurityScan
                 scanResult={modelData?.security_scan}
                 onProceed={() => proceedToDeploy(modelData)}
                 onCancel={handleReset}
               />
             )}
             {stage === "deploying" && (
               <DeployProgress
                 apiBase={API_BASE}
                 modelData={modelData}
                 onDeployed={handleDeployed}
                 onReset={handleReset}
               />
             )}
             {stage === "done" && (
               <EndpointCard modelData={modelData} onReset={handleReset} />
             )}
           </div>
       </div>
    </div>
  );
}
