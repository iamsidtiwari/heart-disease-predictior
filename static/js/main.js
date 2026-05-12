/**
 * Heart Disease Predictor — Clinical Dashboard Engine
 * Handles form interaction, API calls, result rendering, and PDF download.
 */
document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    // ─── State ───
    let lastResult = null;
    let shapChart = null;

    // ─── DOM References ───
    const els = {
        form: document.getElementById("clinicalForm"),
        predictBtn: document.getElementById("predict-btn"),
        resetBtn: document.getElementById("reset-btn"),
        downloadBtn: document.getElementById("download-report-btn"),
        emptyState: document.getElementById("empty-state"),
        loader: document.getElementById("loader"),
        resultsView: document.getElementById("results-view"),
        riskBadge: document.getElementById("risk-badge"),
        riskLevelText: document.getElementById("risk-level-text"),
        riskScore: document.getElementById("risk-score"),
        riskBar: document.getElementById("risk-bar"),
        interpretation: document.getElementById("clinical-interpretation"),
        comparisonGrid: document.getElementById("comparison-grid"),
        factorList: document.getElementById("factor-list"),
        recommendationList: document.getElementById("recommendation-list"),
        shapCanvas: document.getElementById("shap-chart"),
        footerAccuracy: document.getElementById("footer-accuracy"),
        footerF1: document.getElementById("footer-f1"),
        footerRecall: document.getElementById("footer-recall"),
        topbarModel: document.getElementById("topbar-model-type"),
    };

    // ─── Slider Sync ───
    const sliders = [
        { id: "age", display: "age-display" },
        { id: "trestbps", display: "trestbps-display" },
        { id: "chol", display: "chol-display" },
        { id: "thalach", display: "thalach-display" },
        { id: "oldpeak", display: "oldpeak-display" },
        { id: "ca", display: "ca-display" },
    ];

    sliders.forEach(({ id, display }) => {
        const slider = document.getElementById(id);
        const label = document.getElementById(display);
        if (slider && label) {
            label.textContent = slider.value;
            slider.addEventListener("input", () => {
                label.textContent = slider.value;
            });
        }
    });

    // ─── Load Model Metrics ───
    async function loadModelInfo() {
        try {
            const res = await fetch("/api/model-info");
            const data = await res.json();
            els.footerAccuracy.textContent = (data.accuracy * 100).toFixed(1) + "%";
            els.footerF1.textContent = data.f1_score.toFixed(2);
            els.footerRecall.textContent = (data.recall * 100).toFixed(1) + "%";
            els.topbarModel.textContent = data.algorithm || "—";
        } catch (e) {
            console.error("Failed to load model info:", e);
        }
    }

    // ─── Collect Form Data ───
    function collectFormData() {
        return {
            age: document.getElementById("age").value,
            sex: document.getElementById("sex").value,
            cp: document.getElementById("cp").value,
            trestbps: document.getElementById("trestbps").value,
            chol: document.getElementById("chol").value,
            fbs: document.getElementById("fbs").value,
            restecg: document.getElementById("restecg").value,
            thalach: document.getElementById("thalach").value,
            exang: document.getElementById("exang").value,
            oldpeak: document.getElementById("oldpeak").value,
            slope: document.getElementById("slope").value,
            ca: document.getElementById("ca").value,
            thal: document.getElementById("thal").value,
        };
    }

    // ─── UI State Management ───
    function showView(view) {
        els.emptyState.style.display = view === "empty" ? "block" : "none";
        els.loader.style.display = view === "loading" ? "flex" : "none";

        if (view === "results") {
            els.resultsView.classList.add("visible");
        } else {
            els.resultsView.classList.remove("visible");
        }
    }

    // ─── Predict Handler ───
    els.predictBtn.addEventListener("click", async function () {
        const formData = collectFormData();

        showView("loading");
        els.predictBtn.disabled = true;
        els.predictBtn.textContent = "Analyzing…";

        try {
            const res = await fetch("/api/predict", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            });

            const data = await res.json();

            if (data.success) {
                lastResult = data;
                renderResults(data);
                showView("results");
            } else {
                showView("empty");
                showError(data.error || "Analysis failed. Please verify inputs.");
            }
        } catch (e) {
            console.error("Prediction error:", e);
            showView("empty");
            showError("Unable to connect to the analysis engine.");
        } finally {
            els.predictBtn.disabled = false;
            els.predictBtn.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
                </svg>
                Run Clinical Analysis
            `;
        }
    });

    // ─── Reset Handler ───
    els.resetBtn.addEventListener("click", function () {
        lastResult = null;
        showView("empty");
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // ─── Error Toast ───
    function showError(message) {
        // Simple inline alert — no external dependency
        const existing = document.querySelector(".error-toast");
        if (existing) existing.remove();

        const toast = document.createElement("div");
        toast.className = "error-toast";
        toast.style.cssText = `
            position: fixed; bottom: 1.5rem; right: 1.5rem; z-index: 1000;
            background: #fef2f2; color: #dc2626; border: 1px solid #fecaca;
            padding: 0.75rem 1.25rem; border-radius: 8px;
            font-size: 0.8125rem; font-weight: 500; font-family: var(--font-sans);
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            max-width: 360px;
        `;
        toast.textContent = message;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 5000);
    }

    // ─── Render Results ───
    function renderResults(data) {
        // Risk badge
        const levelClass = getRiskClass(data.risk_level);
        els.riskBadge.className = `risk-level-badge ${levelClass}`;
        els.riskLevelText.textContent = data.risk_level;

        // Score
        els.riskScore.textContent = data.probability + "%";

        // Progress bar
        els.riskBar.style.width = data.probability + "%";
        els.riskBar.className = `risk-bar-fill ${levelClass}`;

        // Interpretation
        els.interpretation.textContent = data.clinical_interpretation;

        // Set interpretation border color based on risk
        const borderColors = {
            low: "var(--color-success-light)",
            moderate: "var(--color-warning-light)",
            high: "var(--color-danger-light)",
            critical: "var(--color-danger)",
        };
        els.interpretation.style.borderLeftColor = borderColors[levelClass] || "var(--color-primary-light)";

        // Comparison
        renderComparison(data.comparison);

        // SHAP Factors
        renderFactors(data.top_factors);

        // Chart
        renderSHAPChart(data.top_factors);

        // Recommendations
        renderRecommendations(data.recommendations);
    }

    function getRiskClass(level) {
        const l = (level || "").toUpperCase();
        if (l === "CRITICAL") return "critical";
        if (l === "HIGH") return "high";
        if (l === "MODERATE") return "moderate";
        return "low";
    }

    // ─── Comparison Rendering ───
    function renderComparison(comparison) {
        if (!comparison || Object.keys(comparison).length === 0) {
            els.comparisonGrid.innerHTML = '<p style="color: var(--text-muted); font-size: 0.8125rem;">Comparison data unavailable.</p>';
            return;
        }

        const labels = {
            trestbps: { name: "Blood Pressure", unit: "mmHg" },
            chol: { name: "Cholesterol", unit: "mg/dl" },
            thalach: { name: "Max Heart Rate", unit: "bpm" },
        };

        let html = "";
        Object.keys(comparison).forEach((key) => {
            const item = comparison[key];
            const meta = labels[key] || { name: key, unit: "" };
            const isAbnormal = item.is_abnormal;
            const statusClass = isAbnormal ? "abnormal" : "normal";

            // Determine arrow direction
            const diff = item.patient - item.avg;
            let dotClass = "neutral";
            let arrow = "Within range";
            if (diff > 0 && key !== "thalach") {
                dotClass = "up";
                arrow = `+${Math.abs(diff).toFixed(0)} above avg`;
            } else if (diff < 0 && key === "thalach") {
                dotClass = "up";
                arrow = `${Math.abs(diff).toFixed(0)} below avg`;
            } else if (diff > 0 && key === "thalach") {
                dotClass = "neutral";
                arrow = `+${Math.abs(diff).toFixed(0)} above avg`;
            } else if (diff < 0) {
                dotClass = "down";
                arrow = `${Math.abs(diff).toFixed(0)} below avg`;
            }

            if (isAbnormal) dotClass = "up";

            html += `
                <div class="comparison-item">
                    <div class="comparison-item-label">${meta.name}</div>
                    <div class="comparison-item-value ${statusClass}">
                        ${item.patient}
                        <span style="font-size: 0.75rem; font-weight: 500; color: var(--text-muted);"> ${meta.unit}</span>
                    </div>
                    <div class="comparison-item-range">
                        <span class="range-dot ${dotClass}"></span>
                        ${arrow} (Avg: ${item.avg.toFixed(0)})
                    </div>
                </div>
            `;
        });

        els.comparisonGrid.innerHTML = html;
    }

    // ─── SHAP Factor List ───
    function renderFactors(factors) {
        if (!factors || factors.length === 0) {
            els.factorList.innerHTML = '<li style="color: var(--text-muted); font-size: 0.8125rem; padding: 0.75rem 0;">Factor analysis unavailable.</li>';
            return;
        }

        // Find max absolute effect for bar scaling
        const maxEffect = Math.max(...factors.map((f) => Math.abs(f.effect)));

        let html = "";
        factors.forEach((factor, index) => {
            const isPositive = factor.effect > 0;
            const dirClass = isPositive ? "positive" : "negative";
            const barWidth = maxEffect > 0 ? (Math.abs(factor.effect) / maxEffect) * 100 : 0;

            // Generate plain-language description
            const description = generateFactorDescription(factor);

            html += `
                <li class="factor-item">
                    <span class="factor-rank">${index + 1}</span>
                    <div class="factor-details">
                        <div class="factor-name">${factor.feature}</div>
                        <div class="factor-description">${description}</div>
                    </div>
                    <div class="factor-bar-container">
                        <div class="factor-bar-track">
                            <div class="factor-bar-fill ${dirClass}" style="width: ${barWidth}%"></div>
                        </div>
                        <div class="factor-effect ${dirClass}">
                            ${isPositive ? "+" : ""}${factor.effect.toFixed(1)}%
                        </div>
                    </div>
                </li>
            `;
        });

        els.factorList.innerHTML = html;
    }

    function generateFactorDescription(factor) {
        const id = factor.id;
        const effect = factor.effect;
        const value = factor.value;
        const direction = effect > 0 ? "increases" : "decreases";

        const descriptions = {
            age: `Patient age (${value}) ${direction} risk`,
            sex: `Biological sex ${direction} risk for this profile`,
            cp: `Chest pain type ${direction} predicted risk`,
            trestbps: `Resting BP of ${value} mmHg ${direction} risk`,
            chol: `Cholesterol at ${value} mg/dl ${direction} risk`,
            fbs: `Fasting blood sugar status ${direction} risk`,
            restecg: `ECG interpretation ${direction} risk`,
            thalach: `Max heart rate of ${value} bpm ${direction} risk`,
            exang: `Exercise angina status ${direction} risk`,
            oldpeak: `ST depression of ${value} ${direction} risk`,
            slope: `ST slope pattern ${direction} risk`,
            ca: `${value} major vessel(s) colored ${direction} risk`,
            thal: `Thalassemia type ${direction} risk`,
        };

        return descriptions[id] || `This factor ${direction} cardiovascular risk`;
    }

    // ─── SHAP Chart (Horizontal Bar) ───
    function renderSHAPChart(factors) {
        if (!factors || factors.length === 0) return;

        if (shapChart) {
            shapChart.destroy();
        }

        const ctx = els.shapCanvas.getContext("2d");

        const labels = factors.map((f) => f.feature);
        const values = factors.map((f) => f.effect);
        const colors = values.map((v) =>
            v > 0 ? "rgba(239, 68, 68, 0.7)" : "rgba(16, 185, 129, 0.7)"
        );
        const borderColors = values.map((v) =>
            v > 0 ? "rgba(239, 68, 68, 1)" : "rgba(16, 185, 129, 1)"
        );

        shapChart = new Chart(ctx, {
            type: "bar",
            data: {
                labels: labels,
                datasets: [
                    {
                        label: "Risk Contribution (%)",
                        data: values,
                        backgroundColor: colors,
                        borderColor: borderColors,
                        borderWidth: 1,
                        borderRadius: 4,
                        barThickness: 18,
                    },
                ],
            },
            options: {
                indexAxis: "y",
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: "#0f172a",
                        titleFont: { family: "Inter", size: 12 },
                        bodyFont: { family: "Inter", size: 11 },
                        cornerRadius: 6,
                        padding: 10,
                        callbacks: {
                            label: function (context) {
                                const val = context.raw;
                                return `${val > 0 ? "+" : ""}${val.toFixed(1)}% contribution`;
                            },
                        },
                    },
                },
                scales: {
                    x: {
                        grid: {
                            color: "rgba(226, 232, 240, 0.6)",
                            drawBorder: false,
                        },
                        ticks: {
                            color: "#64748b",
                            font: { family: "Inter", size: 11 },
                            callback: (v) => v + "%",
                        },
                    },
                    y: {
                        grid: { display: false, drawBorder: false },
                        ticks: {
                            color: "#334155",
                            font: { family: "Inter", size: 11, weight: "600" },
                        },
                    },
                },
            },
        });
    }

    // ─── Recommendations ───
    function renderRecommendations(recommendations) {
        if (!recommendations || recommendations.length === 0) {
            els.recommendationList.innerHTML = '<li style="color: var(--text-muted); font-size: 0.8125rem; padding: 0.5rem 0;">No specific recommendations.</li>';
            return;
        }

        let html = "";
        recommendations.forEach((rec) => {
            html += `
                <li class="recommendation-item">
                    <svg class="recommendation-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M9 11l3 3L22 4"/>
                        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                    </svg>
                    ${rec}
                </li>
            `;
        });

        els.recommendationList.innerHTML = html;
    }

    // ─── PDF Report Download ───
    els.downloadBtn.addEventListener("click", async function () {
        if (!lastResult) return;

        els.downloadBtn.disabled = true;
        els.downloadBtn.textContent = "Generating report…";

        try {
            const res = await fetch("/api/download-report", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(lastResult),
            });

            if (!res.ok) throw new Error("Report generation failed");

            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `Heart_Disease_Predictor_Report_${Date.now()}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch (e) {
            console.error("Report download error:", e);
            showError("Failed to generate clinical report.");
        } finally {
            els.downloadBtn.disabled = false;
            els.downloadBtn.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="7 10 12 15 17 10"/>
                    <line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                Download Clinical Report (PDF)
            `;
        }
    });

    // ─── Initialize ───
    showView("empty");
    loadModelInfo();
});
