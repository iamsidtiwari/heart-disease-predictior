import os
import logging
import datetime
from flask import Flask, render_template, request, jsonify, send_file
from flask_cors import CORS
from src.predictor import HeartDiseasePredictor
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.lib.colors import HexColor
from reportlab.pdfgen import canvas
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from io import BytesIO

# --- Application Configuration ---
app = Flask(__name__)
CORS(app)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'clinical-guard-3928-x9')

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# --- Initialize Predictor ---
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'models', 'heart_model.pkl')
DATA_PATH = os.path.join(os.path.dirname(__file__), 'data', 'heart.csv')
predictor = HeartDiseasePredictor(model_path=MODEL_PATH, data_path=DATA_PATH)

# --- Feature Labels for Reports ---
FEATURE_DISPLAY_NAMES = {
    'age': 'Age', 'sex': 'Sex', 'cp': 'Chest Pain Type',
    'trestbps': 'Resting Blood Pressure', 'chol': 'Serum Cholesterol',
    'fbs': 'Fasting Blood Sugar > 120', 'restecg': 'Resting ECG',
    'thalach': 'Max Heart Rate', 'exang': 'Exercise Induced Angina',
    'oldpeak': 'ST Depression', 'slope': 'ST Slope',
    'ca': 'Major Vessels (Fluoroscopy)', 'thal': 'Thalassemia'
}

# --- Routes ---

@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/model-info', methods=['GET'])
def get_model_info():
    """Returns model performance metrics for clinical transparency."""
    return jsonify(predictor.get_model_metrics())


@app.route('/api/predict', methods=['POST'])
def predict():
    """
    Main prediction endpoint.
    Returns structured JSON with risk_level, probability, top_factors, comparison, and interpretation.
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({'success': False, 'error': 'No input data provided'}), 400

        result = predictor.predict(data)

        # Build structured response
        response = {
            'success': True,
            'risk_level': result['severity']['level'],
            'probability': result['risk_score'],
            'clinical_interpretation': _build_interpretation(result),
            'severity': result['severity'],
            'top_factors': result['explainability'].get('factors', [])[:5],
            'comparison': result['comparison'],
            'recommendations': _build_recommendations(result),
            'input_summary': data
        }

        return jsonify(response)

    except Exception as e:
        logger.error(f"Prediction failed: {e}", exc_info=True)
        return jsonify({'success': False, 'error': str(e)}), 400


@app.route('/api/download-report', methods=['POST'])
def download_report():
    """Generates a professional clinical PDF report."""
    try:
        data = request.get_json()
        buffer = _generate_pdf_report(data)
        return send_file(
            buffer,
            as_attachment=True,
            download_name=f"Heart_Disease_Predictor_Report_{datetime.datetime.now().strftime('%Y%m%d_%H%M%S')}.pdf",
            mimetype='application/pdf'
        )
    except Exception as e:
        logger.error(f"Report generation failed: {e}", exc_info=True)
        return jsonify({'success': False, 'error': str(e)}), 500


# --- Helper Functions ---

def _build_interpretation(result):
    """Generates a clinical-tone interpretation string."""
    score = result['risk_score']
    level = result['severity']['level']

    if score >= 80:
        return f"Critical Risk ({score}%) — Patient presents with significantly elevated cardiovascular risk markers. Urgent cardiology consultation is strongly recommended."
    elif score >= 60:
        return f"High Risk ({score}%) — Patient shows elevated cardiovascular risk. Clinical consultation within 48 hours is advised."
    elif score >= 40:
        return f"Moderate Risk ({score}%) — Patient demonstrates borderline risk indicators. Regular monitoring and metabolic workup are suggested."
    else:
        return f"Low Risk ({score}%) — Patient vitals are within acceptable parameters. Maintain standard preventive care and annual checkups."


def _build_recommendations(result):
    """Generates clinical recommendations based on risk level."""
    score = result['risk_score']
    recs = []

    if score >= 60:
        recs.extend([
            "Schedule immediate cardiology consultation",
            "Order comprehensive lipid panel",
            "Consider stress echocardiography",
            "Review current medication regimen"
        ])
    elif score >= 40:
        recs.extend([
            "Schedule follow-up within 2-4 weeks",
            "Monitor blood pressure regularly",
            "Recommend dietary modifications",
            "Consider baseline cardiac imaging"
        ])
    else:
        recs.extend([
            "Continue routine annual screenings",
            "Maintain balanced diet and exercise",
            "Monitor cholesterol levels annually",
            "No immediate intervention required"
        ])

    # Add factor-specific recommendations
    comparison = result.get('comparison', {})
    if comparison.get('chol', {}).get('is_abnormal'):
        recs.append("Serum cholesterol exceeds normal range — lipid management recommended")
    if comparison.get('trestbps', {}).get('is_abnormal'):
        recs.append("Resting blood pressure elevated — antihypertensive review recommended")

    return recs


def _generate_pdf_report(data):
    """Creates a professional, structured clinical PDF report."""
    buffer = BytesIO()
    p = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter

    # Colors
    primary = HexColor('#1e40af')
    dark = HexColor('#0f172a')
    muted = HexColor('#64748b')
    border = HexColor('#e2e8f0')

    # --- Header ---
    p.setFillColor(primary)
    p.rect(0, height - 80, width, 80, fill=True, stroke=False)
    p.setFillColor(HexColor('#ffffff'))
    p.setFont("Helvetica-Bold", 20)
    p.drawString(40, height - 35, "HEART DISEASE PREDICTOR")
    p.setFont("Helvetica", 11)
    p.drawString(40, height - 55, "Clinical Risk Assessment Report")
    p.drawRightString(width - 40, height - 35, datetime.datetime.now().strftime('%B %d, %Y'))
    p.drawRightString(width - 40, height - 55, datetime.datetime.now().strftime('%I:%M %p'))

    y = height - 120

    # --- Risk Summary ---
    p.setFillColor(dark)
    p.setFont("Helvetica-Bold", 14)
    p.drawString(40, y, "Risk Assessment Summary")
    y -= 5
    p.setStrokeColor(border)
    p.line(40, y, width - 40, y)
    y -= 25

    risk_level = data.get('risk_level', 'N/A')
    probability = data.get('probability', 'N/A')
    interpretation = data.get('clinical_interpretation', '')

    p.setFont("Helvetica-Bold", 12)
    p.setFillColor(dark)
    p.drawString(40, y, f"Risk Classification: {risk_level}")
    y -= 20
    p.drawString(40, y, f"Probability Score: {probability}%")
    y -= 25

    p.setFont("Helvetica", 10)
    p.setFillColor(muted)
    # Word wrap interpretation
    words = interpretation.split()
    line = ""
    for word in words:
        test = line + " " + word if line else word
        if p.stringWidth(test, "Helvetica", 10) < width - 80:
            line = test
        else:
            p.drawString(40, y, line)
            y -= 15
            line = word
    if line:
        p.drawString(40, y, line)
        y -= 30

    # --- Patient Input Data ---
    p.setFillColor(dark)
    p.setFont("Helvetica-Bold", 14)
    p.drawString(40, y, "Patient Parameters")
    y -= 5
    p.setStrokeColor(border)
    p.line(40, y, width - 40, y)
    y -= 20

    input_data = data.get('input_summary', {})
    p.setFont("Helvetica", 10)
    col1_x, col2_x = 40, width / 2 + 20
    items = list(input_data.items())
    for i in range(0, len(items), 2):
        key1, val1 = items[i]
        label1 = FEATURE_DISPLAY_NAMES.get(key1, key1)
        p.setFillColor(muted)
        p.drawString(col1_x, y, f"{label1}:")
        p.setFillColor(dark)
        p.drawString(col1_x + 170, y, str(val1))

        if i + 1 < len(items):
            key2, val2 = items[i + 1]
            label2 = FEATURE_DISPLAY_NAMES.get(key2, key2)
            p.setFillColor(muted)
            p.drawString(col2_x, y, f"{label2}:")
            p.setFillColor(dark)
            p.drawString(col2_x + 170, y, str(val2))
        y -= 18

    y -= 15

    # --- Top Contributing Factors ---
    p.setFillColor(dark)
    p.setFont("Helvetica-Bold", 14)
    p.drawString(40, y, "Primary Contributing Factors (SHAP Analysis)")
    y -= 5
    p.setStrokeColor(border)
    p.line(40, y, width - 40, y)
    y -= 20

    factors = data.get('top_factors', [])
    p.setFont("Helvetica", 10)
    for i, factor in enumerate(factors):
        effect = factor.get('effect', 0)
        direction = "increases" if effect > 0 else "decreases"
        p.setFillColor(muted)
        p.drawString(40, y, f"{i+1}.")
        p.setFillColor(dark)
        p.drawString(60, y, f"{factor.get('feature', 'Unknown')} — {direction} risk by {abs(effect):.1f}%")
        y -= 18

    y -= 15

    # --- Recommendations ---
    p.setFillColor(dark)
    p.setFont("Helvetica-Bold", 14)
    p.drawString(40, y, "Clinical Recommendations")
    y -= 5
    p.setStrokeColor(border)
    p.line(40, y, width - 40, y)
    y -= 20

    recommendations = data.get('recommendations', [])
    p.setFont("Helvetica", 10)
    for rec in recommendations:
        p.setFillColor(dark)
        p.drawString(40, y, f"•  {rec}")
        y -= 18

    # --- Footer / Disclaimer ---
    p.setFillColor(muted)
    p.setFont("Helvetica-Oblique", 8)
    p.drawString(40, 50, "DISCLAIMER: This AI-generated report is intended for clinical decision support only.")
    p.drawString(40, 38, "It does not constitute a medical diagnosis and must be reviewed by a qualified healthcare professional.")
    p.drawString(40, 26, f"Report generated by Heart Disease Predictor Engine — {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")

    p.setStrokeColor(border)
    p.line(40, 60, width - 40, 60)

    p.showPage()
    p.save()
    buffer.seek(0)
    return buffer


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000, use_reloader=False)