import os
import json
import re
from typing import Dict, Any, List, Optional

try:
    from google import genai
    from google.genai import types
    GENAI_AVAILABLE = True
except ImportError:
    GENAI_AVAILABLE = False

# System Safety Disclaimer
SAFETY_DISCLAIMER = (
    "IMPORTANT MEDICAL DISCLAIMER: This information is AI-generated for educational and health awareness "
    "purposes only. It is NOT professional medical advice, diagnosis, or treatment. Always consult a qualified "
    "healthcare provider for medical concerns. In an emergency, call 911 (or your local emergency services) immediately."
)

RED_FLAG_KEYWORDS = [
    "chest pain", "crushing pain", "shortness of breath", "difficulty breathing",
    "slurred speech", "facial drooping", "sudden weakness", "numbness on one side",
    "unconscious", "fainting", "severe allergic reaction", "anaphylaxis",
    "coughing up blood", "severe bleeding", "sudden vision loss", "suicidal"
]

def check_red_flags(text: str) -> bool:
    text_lower = text.lower()
    return any(keyword in text_lower for keyword in RED_FLAG_KEYWORDS)

def get_client(api_key: Optional[str] = None):
    key = api_key or os.environ.get("GEMINI_API_KEY")
    if GENAI_AVAILABLE and key:
        return genai.Client(api_key=key)
    return None

def analyze_symptoms(symptoms: str, body_region: str = "General", age: str = "Adult", duration: str = "Recent", api_key: Optional[str] = None) -> Dict[str, Any]:
    is_emergency = check_red_flags(symptoms) or check_red_flags(body_region)
    
    client = get_client(api_key)
    if client and not is_emergency:
        prompt = f"""
You are a highly knowledgeable, empathetic, and responsible AI Health Advisor.
Analyze the following symptoms submitted by a user for educational health awareness:

- Primary Symptoms: {symptoms}
- Body Region / Area: {body_region}
- Demographic Context: {age}
- Symptom Duration: {duration}

Provide a structured, evidence-informed response in JSON format matching this schema:
{{
  "triage_level": "Mild/Self-Care" OR "Doctor Consultation Recommended" OR "Urgent Medical Care",
  "summary": "Clear, concise 2-sentence empathetic summary of what may be occurring",
  "possible_causes": [
    {{"condition": "Condition Name", "description": "Simple plain-English explanation", "commonality": "Common / Moderate / Rare"}}
  ],
  "home_care_steps": ["Step 1", "Step 2", "Step 3"],
  "warning_signs": ["When to seek urgent care signal 1", "Signal 2"],
  "questions_for_doctor": ["Question 1 to ask physician", "Question 2", "Question 3"],
  "prevention_tips": ["Prevention tip 1", "Prevention tip 2"]
}}

Return ONLY valid JSON.
"""
        try:
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.2,
                )
            )
            parsed = json.loads(response.text)
            parsed["disclaimer"] = SAFETY_DISCLAIMER
            parsed["is_emergency"] = False
            return parsed
        except Exception as e:
            print(f"Gemini API call failed, falling back: {e}")

    # Fallback / Smart Dynamic Response Generator
    if is_emergency:
        return {
            "triage_level": "Emergency Alert",
            "is_emergency": True,
            "summary": "CRITICAL HEALTH ALERT: The symptoms described include potential medical emergency indicators.",
            "possible_causes": [
                {"condition": "Acute Cardiovascular / Neurological / Severe Respiratory Alert", "description": "Immediate evaluation required to rule out acute conditions such as myocardial infarction, stroke, or severe respiratory distress.", "commonality": "Urgent"}
            ],
            "home_care_steps": [
                "Call 911 (or local emergency number 112) immediately.",
                "Do NOT attempt to drive yourself to the hospital.",
                "Sit or lie down in a safe, comfortable position while awaiting responders.",
                "If available, unlock the front door for emergency medical technicians."
            ],
            "warning_signs": [
                "Crushing or radiating chest discomfort",
                "Difficulty speaking or breathing",
                "Loss of consciousness or severe dizziness"
            ],
            "questions_for_doctor": [
                "What immediate diagnostic tests (ECG, bloodwork, CT) were performed?",
                "What are the urgent follow-up steps after stabilization?"
            ],
            "prevention_tips": ["Follow immediate emergency responder instructions."],
            "disclaimer": SAFETY_DISCLAIMER
        }

    # Rich contextual fallback for offline / keyless operation
    symptoms_clean = symptoms.strip().capitalize()
    triage = "Doctor Consultation Recommended" if ("severe" in symptoms.lower() or "fever" in symptoms.lower()) else "Mild/Self-Care"
    
    return {
        "triage_level": triage,
        "is_emergency": False,
        "summary": f"Your report of '{symptoms_clean}' in the {body_region} area has been evaluated. Below is a structured educational breakdown of possible underlying factors and wellness steps.",
        "possible_causes": [
            {
                "condition": f"Localized Sensitivity / Inflammation in {body_region}",
                "description": f"Commonly associated with strain, mild tissue inflammation, or environmental stressors presenting as {symptoms_clean}.",
                "commonality": "Common"
            },
            {
                "condition": "Systemic Stress or Fatigue Response",
                "description": "Physical or mental fatigue can lower immune resilience and heighten symptom perception across body systems.",
                "commonality": "Moderate"
            },
            {
                "condition": "Benign Functional Discomfort",
                "description": "Transient changes in hydration, sleep, or routine diet frequently manifest as non-specific discomfort.",
                "commonality": "Common"
            }
        ],
        "home_care_steps": [
            "Maintain optimal hydration (8-10 glasses of water daily).",
            "Ensure restful sleep (7-8 hours) in a comfortable environment.",
            "Apply mild warm/cool compress if appropriate for muscle discomfort.",
            "Keep a symptom log tracking onset time, severity scale (1-10), and triggers."
        ],
        "warning_signs": [
            "Symptom worsens rapidly over 24-48 hours.",
            "Development of high fever (>101°F / 38.3°C) or chills.",
            "Inability to retain fluids or severe shortness of breath."
        ],
        "questions_for_doctor": [
            f"Could my symptoms of '{symptoms}' be related to recent routine changes?",
            "Are there specific diagnostic tests (blood panel, physical exam) recommended?",
            "What specific baseline thresholds should prompt a follow-up visit?"
        ],
        "prevention_tips": [
            "Incorporate ergonomic adjustments during prolonged sitting or physical work.",
            "Prioritize balanced nutrition rich in antioxidants and fiber."
        ],
        "disclaimer": SAFETY_DISCLAIMER
    }

def generate_preventive_blueprint(age_group: str, biological_sex: str, lifestyle: str, focus_areas: List[str], api_key: Optional[str] = None) -> Dict[str, Any]:
    client = get_client(api_key)
    if client:
        prompt = f"""
Generate a personalized, evidence-backed Preventive Care & Wellness Blueprint for:
- Age Demographic: {age_group}
- Biological Sex: {biological_sex}
- Lifestyle / Activity Level: {lifestyle}
- Core Focus Areas: {', '.join(focus_areas)}

Respond in JSON matching:
{{
  "title": "Preventive Care Blueprint for {age_group} ({biological_sex})",
  "overview": "Encouraging, personalized wellness overview paragraph",
  "screening_recommendations": [
    {{"test": "Screening Name", "frequency": "Recommended Frequency", "purpose": "Why this screening matters"}}
  ],
  "nutrition_guidelines": ["Guideline 1", "Guideline 2", "Guideline 3"],
  "physical_activity_plan": ["Activity recommendation 1", "Recommendation 2"],
  "stress_and_sleep": ["Habit 1", "Habit 2"],
  "key_biomarkers": ["Blood Pressure", "Lipid Panel", "HbA1c / Fasting Glucose"]
}}
"""
        try:
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.3,
                )
            )
            parsed = json.loads(response.text)
            parsed["disclaimer"] = SAFETY_DISCLAIMER
            return parsed
        except Exception as e:
            print(f"Gemini Blueprint call failed: {e}")

    # Fallback Blueprint
    return {
        "title": f"Personalized Preventive Health Blueprint ({age_group}, {biological_sex})",
        "overview": f"A proactively structured wellness blueprint designed to optimize vitality, prevent chronic metabolic conditions, and address {', '.join(focus_areas) if focus_areas else 'overall health'}.",
        "screening_recommendations": [
            {"test": "Annual Comprehensive Physical & Vital Check", "frequency": "Once every 12 months", "purpose": "Baseline tracking of blood pressure, BMI, heart rate, and lung function."},
            {"test": "Standard Lipid Panel & Fasting Glucose / HbA1c", "frequency": "Every 1-2 years", "purpose": "Early detection of cardiovascular risks and insulin resistance."},
            {"test": "Vision & Ophthalmologic Screen", "frequency": "Every 2 years", "purpose": "Assess visual acuity, intraocular pressure, and digital eye strain."}
        ],
        "nutrition_guidelines": [
            "Emphasize whole foods: unrefined grains, colorful vegetables, lean proteins, and healthy lipids (olive oil, nuts).",
            "Target 25-35 grams of dietary fiber per day to support gut microbiome health.",
            "Limit intake of ultra-processed foods and added sugars (< 25g/day)."
        ],
        "physical_activity_plan": [
            "150 minutes of moderate-intensity aerobic exercise (e.g. brisk walking, cycling) per week.",
            "2 sessions of resistance/strength training per week targeting major muscle groups.",
            "Incorporate periodic mobility breaks every 60 minutes during desk work."
        ],
        "stress_and_sleep": [
            "Maintain consistent sleep schedule (7-9 hours), limiting blue light exposure 1 hour prior to sleep.",
            "Practice box breathing (4 sec inhale, 4 hold, 4 exhale, 4 hold) during stress peaks."
        ],
        "key_biomarkers": ["Blood Pressure (<120/80 mmHg)", "Fasting Lipid Profile", "Fasting Blood Glucose", "Vitamin D3"],
        "disclaimer": SAFETY_DISCLAIMER
    }

def decipher_jargon(text: str, api_key: Optional[str] = None) -> Dict[str, Any]:
    client = get_client(api_key)
    if client:
        prompt = f"""
Simplify and explain the following medical jargon, clinical note, or lab test result into clear, accessible plain English for a patient:

Text/Lab input: "{text}"

Respond in JSON format matching:
{{
  "original_terms": "{text}",
  "simplified_summary": "Friendly, clear overview explaining what this means in simple terms",
  "breakdown": [
    {{"term": "Medical term or metric", "plain_meaning": "Easy explanation", "normal_range_note": "Contextual note on expected standard values if applicable"}}
  ],
  "actionable_takeaway": "What this means for daily health or next appointment",
  "questions_to_ask_doctor": ["Question 1", "Question 2"]
}}
"""
        try:
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.2,
                )
            )
            parsed = json.loads(response.text)
            parsed["disclaimer"] = SAFETY_DISCLAIMER
            return parsed
        except Exception as e:
            print(f"Jargon decipher failed: {e}")

    return {
        "original_terms": text,
        "simplified_summary": f"Explanation of '{text[:50]}...': Medical terminology often uses Latin or clinical abbreviations to describe body states, laboratory concentrations, or anatomical findings.",
        "breakdown": [
            {
                "term": text[:35],
                "plain_meaning": "Refers to a standard clinical measure or diagnostic term evaluated during medical assessments.",
                "normal_range_note": "Reference ranges vary depending on laboratory assay standards and individual baseline patient demographics."
            }
        ],
        "actionable_takeaway": "Bring this lab sheet or medical report to your next consultation so your physician can correlate it with your clinical history.",
        "questions_to_ask_doctor": [
            f"How does my result of '{text[:30]}' fit into my overall health picture?",
            "Are there lifestyle modifications or repeat tests recommended for this metric?"
        ],
        "disclaimer": SAFETY_DISCLAIMER
    }

def chat_response(messages: List[Dict[str, str]], api_key: Optional[str] = None) -> Dict[str, Any]:
    last_user_msg = messages[-1]["content"] if messages else ""
    is_emergency = check_red_flags(last_user_msg)
    
    if is_emergency:
        return {
            "reply": "⚠️ EMERGENCY SAFETY WARNING: The message contains symptoms that may indicate an immediate medical emergency (such as severe chest pain, stroke signs, or extreme breathing distress). Please call 911 (or local emergency 112) immediately or go to the nearest emergency department.",
            "is_emergency": True,
            "disclaimer": SAFETY_DISCLAIMER
        }

    client = get_client(api_key)
    if client:
        formatted_contents = []
        for msg in messages:
            role = "user" if msg["role"] == "user" else "model"
            formatted_contents.append(types.Content(role=role, parts=[types.Part.from_text(text=msg["content"])]))
            
        system_instruction = (
            "You are PulseMind GenAI Health Assistant, an empathetic, clear, evidence-based health awareness companion. "
            "Never claim to give binding medical diagnoses or prescribe Rx drugs. Always include appropriate caution, "
            "and encourage professional medical evaluation."
        )
        try:
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=formatted_contents,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    temperature=0.4,
                    max_output_tokens=800,
                )
            )
            return {
                "reply": response.text,
                "is_emergency": False,
                "disclaimer": SAFETY_DISCLAIMER
            }
        except Exception as e:
            print(f"Chat AI failed: {e}")

    return {
        "reply": f"Thank you for asking about '{last_user_msg}'. Understanding your health is an essential step toward preventive care. "
                 f"While I am an AI assistant and cannot provide clinical diagnosis, general medical evidence suggests staying well-hydrated, "
                 f"tracking symptoms, and discussing persistent concerns with your doctor.",
        "is_emergency": False,
        "disclaimer": SAFETY_DISCLAIMER
    }
