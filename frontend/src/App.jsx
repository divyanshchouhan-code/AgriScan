
import { useState } from "react";
import {
  Leaf,
  Upload,
  Sprout,
  ShieldCheck,
  Activity,
  Image as ImageIcon,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import { predictDisease } from "./services/api";
import "./index.css";

const recommendations = {
  "Tomato Bacterial Spot": [
    "Remove severely affected leaves where practical.",
    "Avoid overhead watering.",
    "Clean gardening tools after handling affected plants.",
    "Consult a local agricultural expert.",
  ],
  "Tomato Early Blight": [
    "Remove heavily infected lower leaves.",
    "Avoid splashing soil onto foliage.",
    "Maintain good spacing and airflow.",
    "Follow local agricultural guidance.",
  ],
  "Tomato Healthy": [
    "Continue monitoring your plant.",
    "Water near the soil rather than over the leaves.",
    "Maintain suitable growing conditions.",
    "Inspect new leaves regularly.",
  ],
  "Tomato Late Blight": [
    "Inspect nearby plants for similar symptoms.",
    "Remove severely affected plant material carefully.",
    "Avoid handling wet foliage.",
    "Seek prompt agricultural advice.",
  ],
  "Tomato Leaf Mold": [
    "Improve airflow around plants.",
    "Reduce excessive humidity and leaf wetness.",
    "Remove severely affected leaves where practical.",
    "Monitor nearby plants.",
  ],
};

function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    if (!["image/jpeg", "image/png"].includes(selectedFile.type)) {
      setError("Please upload a JPG or PNG image.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("Image size must be less than 10 MB.");
      return;
    }

    setFile(selectedFile);
    setPreview(URL.createObjectURL(selectedFile));
    setResult(null);
    setError("");
  };

  const handlePrediction = async () => {
    if (!file) {
      setError("Please upload a tomato leaf image first.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await predictDisease(file);

      setResult(response);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to connect to AgriScan server. Check whether the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setError("");
  };

  return (
    <div className="app">
      <nav className="navbar">
        <a href="/" className="brand">
          <div className="brand-icon"><Leaf size={23} /></div>
          <span>Agri<span>Scan</span></span>
        </a>

        <div className="nav-status">
          <span className="status-dot"></span>
          AI System Ready
        </div>
      </nav>

      <main>
        <section className="hero">
          <div className="hero-tag">
            <Sprout size={15} />
            DEEP LEARNING POWERED AGRICULTURE
          </div>

          <h1>
            Protect Your Crops.<br />
            <span>Detect Diseases Early.</span>
          </h1>

          <p>
            Upload a tomato leaf photograph and let AgriScan's
            deep learning model analyze its condition.
          </p>
        </section>

        <section className="workspace">
          <div className="upload-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">IMAGE ANALYSIS</span>
                <h2>Upload Leaf Image</h2>
              </div>
              <ImageIcon size={24} />
            </div>

            <label className="upload-area">
              {preview ? (
                <img
                  src={preview}
                  alt="Uploaded tomato leaf"
                  className="preview-image"
                />
              ) : (
                <>
                  <div className="upload-icon">
                    <Upload size={30} />
                  </div>
                  <h3>Choose a leaf photograph</h3>
                  <p>Drag and drop or click to browse</p>
                  <span>PNG or JPG · Maximum 10 MB</span>
                </>
              )}

              <input
                type="file"
                accept="image/png,image/jpeg"
                onChange={handleFileChange}
                hidden
              />
            </label>

            {file && (
              <div className="file-info">
                <CheckCircle2 size={17} />
                <span>{file.name}</span>
                <button onClick={handleReset}>Remove</button>
              </div>
            )}

            <button
              className="analyze-button"
              onClick={handlePrediction}
              disabled={!file || loading}
            >
              {loading ? (
                <>
                  <LoaderCircle className="spin" size={19} />
                  Analyzing Leaf...
                </>
              ) : (
                <>
                  <Activity size={19} />
                  Analyze Leaf
                </>
              )}
            </button>

            {error && (
              <div className="error-message">
                <AlertCircle size={18} />
                {error}
              </div>
            )}
          </div>

          <div className="result-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">AI DIAGNOSIS</span>
                <h2>Analysis Results</h2>
              </div>
              <ShieldCheck size={25} />
            </div>

            {!result ? (
              <div className="empty-result">
                <div className="empty-icon">
                  <Leaf size={38} />
                </div>
                <h3>Waiting for your image</h3>
                <p>
                  Your disease prediction and class-wise
                  model scores will appear here.
                </p>
              </div>
            ) : (
              <div className="prediction-result">
                <div className="result-label">PREDICTED CLASS</div>

                <h2>{result.predicted_class}</h2>

                <div className="confidence-card">
                  <span>Model score</span>
                  <strong>
                    {(result.confidence * 100).toFixed(2)}%
                  </strong>
                </div>

                <h3>Class-wise Scores</h3>

                {Object.entries(result.class_scores).map(
                  ([name, score]) => (
                    <div className="score-row" key={name}>
                      <div className="score-heading">
                        <span>{name}</span>
                        <strong>{(score * 100).toFixed(2)}%</strong>
                      </div>

                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${score * 100}%` }}
                        />
                      </div>
                    </div>
                  )
                )}

                <div className="recommendations">
                  <h3>Suggested Next Steps</h3>
                  <ul>
                    {recommendations[result.predicted_class]?.map(
                      (item, index) => (
                        <li key={index}>{item}</li>
                      )
                    )}
                  </ul>
                </div>

                <div className="disclaimer">
                  This is an experimental AI prediction, not a
                  confirmed plant disease diagnosis. The model
                  was trained on controlled PlantVillage images
                  and may perform differently in real farms.
                  Consult an agricultural expert before treatment.
                </div>

                <button className="reset-button" onClick={handleReset}>
                  Analyze Another Image
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="features">
          <div>
            <Sprout size={23} />
            <h3>5 Tomato Classes</h3>
            <p>Detect five supported tomato leaf conditions.</p>
          </div>

          <div>
            <Activity size={23} />
            <h3>MobileNetV2</h3>
            <p>Transfer learning with a trained deep learning model.</p>
          </div>

          <div>
            <ShieldCheck size={23} />
            <h3>Decision Support</h3>
            <p>Basic guidance to support further plant inspection.</p>
          </div>
        </section>
      </main>

      <footer>
        <Leaf size={16} /> AgriScan · AI-Powered Crop Disease Detection
      </footer>
    </div>
  );
}

export default App;
