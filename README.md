# PulseMind GenAI Health Assistant 🩺✨

**PulseMind GenAI** is a Generative AI-powered dynamic web application that provides reliable health awareness, symptom explanations, personalized preventive care plans, and medical jargon deciphering.

> ⚠️ **Responsible AI Disclaimer**: PulseMind GenAI is an educational health awareness platform and is **not** a replacement for professional medical advice, diagnosis, or treatment. Red-flag symptoms trigger immediate emergency guidance (911 / 112).

---

## 🌟 Key Features

1. **Interactive Visual Body Map & GenAI Symptom Explainer**
   - Clickable anatomical body map (Head, Chest, Abdomen, Joints, Skin) and text symptom search.
   - Dynamic clinical triage indicator (`Mild/Self-Care`, `Doctor Consultation Recommended`, `Urgent Medical Care`).
   - Generates possible causes, supportive home-care steps, warning signs, and doctor consultation questions.

2. **Personalized Preventive Care Blueprint**
   - Custom wellness plans tailored to age group, biological sex, activity level, and focus areas.
   - Provides recommended health screening schedules, nutrition guidelines, physical activity goals, and biomarker tracking.

3. **Medical Jargon & Lab Report Decipherer**
   - Translates complex lab values (e.g., `HbA1c 6.8%`, `LDL 165 mg/dL`) or clinical notes into clear plain English.

4. **Multi-Turn AI Voice & Chat Companion**
   - Conversational Q&A equipped with Web Speech API for voice speech recognition and text-to-speech reading.

5. **Local Symptom History & Printable Reports**
   - Tracks past evaluated symptoms locally and allows downloading printable summary reports for doctor visits.

---

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- (Optional) Google Gemini API Key

### Installation

```bash
# Clone the repository
git clone https://github.com/vaishnavichitbone/ai-health.git
cd ai-health

# Install dependencies
pip install fastapi uvicorn httpx google-genai
```

### Running the Server

```bash
python -m uvicorn app:app --host 127.0.0.1 --port 8000
```

Open your browser and navigate to **`http://127.0.0.1:8000`**.

---

## 🛠️ Tech Stack

- **Backend**: Python 3, FastAPI, Uvicorn, Google GenAI SDK (`google-genai`)
- **Frontend**: HTML5, Modern Vanilla CSS (Glassmorphism design system), Vanilla JS (ES6+), Web Speech API
- **AI Models**: Google Gemini 2.5 Flash / Smart Contextual Engine
