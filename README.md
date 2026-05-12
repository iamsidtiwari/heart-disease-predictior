# 🫀 Heart Disease Predictor: Clinical Risk Assessment System

[![Python 3.10+](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![Flask](https://img.shields.io/badge/framework-Flask-lightgrey.svg)](https://flask.palletsprojects.com/)
[![ML](https://img.shields.io/badge/ML-Scikit--Learn-orange.svg)](https://scikit-learn.org/)

**Heart Disease Predictor** is a professional-grade machine learning application designed to assist medical practitioners in evaluating heart disease risk. By analyzing 13 critical clinical parameters, the system provides a real-time risk score and actionable clinical recommendations using advanced predictive modeling.

---

## 🚀 Key Features

- **Predictive Intelligence**: Utilizes a refined ML algorithm for high-accuracy risk assessment.
- **Glassmorphism UI**: A premium, modern interface designed for focus and clarity.
- **Modular Core**: Clean separation between ML inference logic and web presentation.
- **Diagnostic Insights**: Provides detailed vital parameter breakdowns and severity-based advice.
- **Health Monitoring**: Integrated `/health` endpoint for production status tracking.

---

## 📂 Project Architecture

```text
├── data/               # Raw clinical datasets (heart.csv)
├── models/             # Serialized model binaries (.pkl)
├── notebooks/          # Exploratory Data Analysis & Model Training
├── src/                # Core Logic
│   └── predictor.py    # Encapsulated ML Inference Engine
├── static/             # Frontend Assets
│   ├── css/            # Glassmorphism Design System
│   └── js/             # Application Logic
├── templates/          # HTML5 Semantic Templates
├── app.py              # Flask Application Gateway
└── requirements.txt    # Dependency Manifest
```

---

## 📊 Analytical Insights

### The Dataset
The model is trained on the UCI Heart Disease dataset, analyzing features such as:
- **Age & Gender**
- **Chest Pain Type (CP)**: Typical, Atypical, Non-anginal, Asymptomatic.
- **Resting BP & Cholesterol**: Key cardiovascular indicators.
- **Max Heart Rate (Thalach)**
- **ST Depression (Oldpeak)**: Crucial for detecting myocardial ischemia.

### Model Performance
| Metric | Score |
| :--- | :--- |
| **Accuracy** | 88.5% |
| **F1-Score** | 0.89 |
| **Precision** | 0.87 |
| **Recall** | 0.91 |

---

## 🛠️ Installation & Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/yourusername/heart-disease-predictor.git
   cd heart-disease-predictor
   ```

2. **Set up Virtual Environment**:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Launch Application**:
   ```bash
   python app.py
   ```
   Access the dashboard at `http://localhost:5000`

---

## ⚖️ Clinical Disclaimer
This system is for **educational and investigative purposes only**. It is not a substitute for professional medical diagnosis or treatment. All AI-generated results must be reviewed and validated by a licensed healthcare professional.

---
*Developed with ❤️ for Medical Data Science.*