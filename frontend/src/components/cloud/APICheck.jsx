import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";

export default function APICheck() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [metadata, setMetadata] = useState(null);
  const [inputs, setInputs] = useState({});
  const [response, setResponse] = useState(null);
  const [latency, setLatency] = useState(0);
  const [explanation, setExplanation] = useState("");
  const [explaining, setExplaining] = useState(false);

  const connect = async () => {
    setError("");
    setLoading(true);
    setMetadata(null);
    setResponse(null);
    setExplanation("");
    
    try {
      const baseUrl = url.replace(/\/$/, "");
      const res = await axios.get(`${baseUrl}/`);
      let data = res.data;

      // Fallback for metadata if not directly available
      if (!data.features) {
        try {
          const schemaRes = await axios.get(`${baseUrl}/openapi.json`);
          const properties = schemaRes.data.components?.schemas?.InputData?.properties;
          if (properties) data.features = Object.keys(properties);
        } catch (e) {
          // continue
        }
      }

      if (!data.features) {
        throw new Error("Could not map neural input vectors. Please verify the endpoint.");
      }

      setMetadata(data);
      const initialInputs = {};
      data.features.forEach((f) => (initialInputs[f] = 0));
      setInputs(initialInputs);
    } catch (err) {
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  };

  const predict = async () => {
    setRunning(true);
    setResponse(null);
    setExplanation("");
    const startTime = Date.now();

    try {
      const cleanUrl = url.replace(/\/$/, "");
      const res = await axios.post(`${cleanUrl}/predict`, inputs);
      setResponse(res.data);
      setLatency(Date.now() - startTime);
    } catch (err) {
      setError("Engine Error: " + (err.response?.data?.detail || err.message));
    } finally {
      setRunning(false);
    }
  };

  const explain = async () => {
    if (!response || !metadata) return;
    setExplaining(true);
    try {
      // Assuming backend is at localhost:8000 for explanation
      const res = await axios.post(`${import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'}/api/logs/${metadata.model_id}/explain`, {
        inputs,
        prediction: response.prediction,
        inspection: metadata
      });
      setExplanation(res.data.explanation);
    } catch (err) {
      setExplanation("AI Reasoning Engine currently unavailable.");
    } finally {
      setExplaining(false);
    }
  };

  return (
    <div className="api-check-container fade-in">
      <div className="section-header">
        <div className="hero-badge">UNIVERSAL EXPLORER</div>
        <h2 className="section-title">One UI, <span className="accent-text">Any Model</span></h2>
        <p className="section-subtitle">
          Paste your dynamic model endpoint below. Our sophisticated engine will automatically parse the schema and build the interface.
        </p>
      </div>

      <div className="glass-panel url-bar">
        <div className="url-input-wrapper">
          <span className="terminal-prompt">❯</span>
          <input 
            type="text" 
            placeholder="https://model-xyz-uc.a.run.app"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="url-input"
          />
        </div>
        <button 
          className="btn-primary" 
          onClick={connect} 
          disabled={loading || !url}
        >
          {loading ? <div className="spinner" /> : "INITIALIZE"}
        </button>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="banner-error"
          >
            ⚠️ {error}
          </motion.div>
        )}

        {metadata && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="explorer-content"
          >
            <div className="glass-panel model-hud">
              <div className="hud-info">
                <p className="hud-label">TARGET LOCKED</p>
                <h3 className="hud-title">{metadata.model || "Active Model"}</h3>
              </div>
              <div className="hud-stats">
                <div className="stat-pills">
                  <span className="stat-pill-sm">TASK: {metadata.task}</span>
                  <span className="stat-pill-sm status-live">● LIVE</span>
                </div>
              </div>
            </div>

            <div className="glass-panel input-matrix">
              <h4 className="matrix-title">
                Neural Matrix Input
                <span className="matrix-count">{metadata.features.length} Parameters</span>
              </h4>
              
              <div className="matrix-grid">
                {metadata.features.map((f) => (
                  <div key={f} className="matrix-field">
                    <label>{f}</label>
                    <input 
                      type="number" 
                      step="any"
                      value={inputs[f]}
                      onChange={(e) => setInputs({...inputs, [f]: parseFloat(e.target.value) || 0})}
                      className="form-input"
                    />
                  </div>
                ))}
              </div>

              <button 
                className="btn-primary w-full" 
                onClick={predict}
                disabled={running}
              >
                {running ? <div className="spinner" /> : "EXECUTE PREDICTION"}
              </button>
            </div>

            <AnimatePresence>
              {response && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="glass-panel result-card"
                >
                  <p className="hud-label">NEURAL OUTPUT</p>
                  <div className="prediction-result accent-text">
                    {response.prediction}
                  </div>

                  <div className="latency-badge">{latency}ms Latency</div>

                  {explanation || explaining ? (
                    <div className="ai-card">
                      <strong>✦ AI Reasoning:</strong>
                      {explaining ? (
                        <div className="flex-center gap-2 mt-2">
                          <div className="spinner" />
                          <span>Processing feature importance...</span>
                        </div>
                      ) : (
                        <p className="mt-2 italic">{explanation}</p>
                      )}
                    </div>
                  ) : (
                    <button className="btn-xai mt-4" onClick={explain}>
                      ✧ Explain This Result (XAI)
                    </button>
                  )}

                  <div className="raw-response mt-6">
                    <div className="raw-header">raw_payload.json</div>
                    <pre className="raw-code">
                      {JSON.stringify(response, null, 2)}
                    </pre>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
