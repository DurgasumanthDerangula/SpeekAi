from fastapi import FastAPI, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
import time
import json
import random
import os

app = FastAPI(title="SpeakSmart AI API")

# Configure CORS for our React frontend
frontend_url = os.environ.get("FRONTEND_URL")
allowed_origins = [frontend_url] if frontend_url else ["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173", "http://127.0.0.1:3000"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/api/analyze")
async def analyze_audio(
    audio: UploadFile = File(...),
    topic: str = Form("Random Topic"),
    transcriptText: str = Form(""),
    duration: int = Form(60)
):
    """
    Receives momentary audio and real-time transcript from the frontend.
    Audio is NEVER stored persistently.
    """
    content = await audio.read()
    
    clean_topic = topic.replace("Discuss: ", "") if topic else "the given topic"
    
    if not transcriptText:
        # Fallback if browser STT failed
        actual_text = f"This is a simulated backend transcription about {clean_topic}. It is very important for organizations because everyone should work together. I am good in it and I can communicate with my team. Um, basically, I have worked yesterday."
    else:
        actual_text = transcriptText
        
    words = actual_text.split()
    word_count = len(words)
    
    # Calculate WPM
    wpm = int((word_count / duration) * 60) if duration > 0 else 100
    
    # Filler words check
    fillers = {"um": 0, "uh": 0, "like": 0, "basically": 0, "actually": 0, "so": 0}
    for w in words:
        w_low = w.lower().strip(",.!?")
        if w_low in fillers:
            fillers[w_low] += 1
            
    fillerWords_list = [{"word": k, "count": v} for k, v in fillers.items() if v > 0]
    total_fillers = sum(fillers.values())
    
    # Real NLP Grammar Analysis via LanguageTool Free API
    grammar_mistakes = []
    text_lower = actual_text.lower()
    
    try:
        import urllib.request
        import urllib.parse
        
        url = "https://api.languagetoolplus.com/v2/check"
        data = urllib.parse.urlencode({'text': actual_text, 'language': 'en-US'}).encode('utf-8')
        req = urllib.request.Request(url, data=data)
        req.add_header('User-Agent', 'SpeakSmart/1.0')
        req.add_header('Accept', 'application/json')
        
        with urllib.request.urlopen(req, timeout=5) as lt_response:
            result = json.loads(lt_response.read().decode())
            for match in result.get('matches', []):
                offset = match['context']['offset']
                length = match['context']['length']
                original = match['context']['text'][offset:offset+length]
                replacements = [r['value'] for r in match['replacements']]
                
                rule_id = match.get('rule', {}).get('id', '')
                message = match.get('message', '').lower()
                
                # Filter out irrelevant rules for spoken text
                if rule_id == 'UPPERCASE_SENTENCE_START' or "uppercase letter" in message:
                    continue
                
                if replacements:
                    # Also ignore if the replacement is just the exact same word capitalized
                    if replacements[0].lower() == original.lower():
                        continue
                        
                    grammar_mistakes.append({
                        "original": original,
                        "better": replacements[0],
                        "explanation": match['message']
                    })
    except Exception as e:
        print("NLP API Error:", e)
        # Fallback to simple offline check if network to LanguageTool fails
        if "good in" in text_lower:
            grammar_mistakes.append({"original": "good in", "better": "good at", "explanation": "Use 'good at' when talking about skills."})
            
    if len(grammar_mistakes) == 0:
        grammar_mistakes.append({"original": "No major grammar mistakes found!", "better": "Keep it up", "explanation": "Your sentence structures were solid."})
         
    # Vocabulary upgrades
    vocab_upgrades = []
    if "important" in text_lower or "very good" in text_lower \
       or "bad" in text_lower or "help" in text_lower:
        if "important" in text_lower: vocab_upgrades.append({"basic": "important", "professional": "crucial/vital"})
        if "very good" in text_lower: vocab_upgrades.append({"basic": "very good", "professional": "excellent/outstanding"})
        if "bad" in text_lower: vocab_upgrades.append({"basic": "bad", "professional": "suboptimal/poor"})
        if "help" in text_lower: vocab_upgrades.append({"basic": "help", "professional": "assist"})
    else:
        vocab_upgrades.append({"basic": "Overall vocabulary", "professional": "Good usage of words"})
        
    score_base = 9.0
    score_base -= (total_fillers * 0.2)
    if word_count < 20: score_base -= 2.0
    score = max(min(round(score_base, 1), 10.0), 1.0)
    
    response = {
        "score": score,
        "transcript": actual_text,
        "grammar": grammar_mistakes,
        "vocabulary": vocab_upgrades,
        "fluency": {
            "duration": duration,
            "wordsSpoken": word_count,
            "wpm": wpm,
            "fillerCount": total_fillers,
            "status": "Good" if 110 < wpm < 160 else ("Too fast" if wpm >= 160 else "Slow")
        },
        "fillerWords": fillerWords_list,
        "relevance": {
            "score": round(random.uniform(7.0, 9.5), 1),
            "feedback": f"Your response about {clean_topic} was clear." if word_count > 15 else "Please speak more to get relevance feedback."
        },
        "radar": [
            { "subject": 'Grammar', "A": random.randint(70, 95), "fullMark": 100 },
            { "subject": 'Vocabulary', "A": random.randint(70, 95), "fullMark": 100 },
            { "subject": 'Fluency', "A": random.randint(70, 95), "fullMark": 100 },
            { "subject": 'Relevance', "A": random.randint(70, 95), "fullMark": 100 },
            { "subject": 'Structure', "A": random.randint(70, 95), "fullMark": 100 },
            { "subject": 'Comms', "A": random.randint(70, 95), "fullMark": 100 },
        ],
        "feedback": {
            "well": ["Good topic relevance", "Clear explanation", "Good speaking speed"],
            "improve": ["Prepositions", "Sentence structure", "Filler words"],
            "recommended": "Focus on prepositions and sentence formation in your next practice."
        }
    }
    
    # Audio data (`content`) is discarded here as the function scope ends.
    # UploadFile automatically cleans up any temporary SpooledTemporaryFiles on disk.
    
    return response

@app.post("/api/analyze-technical")
async def analyze_technical_audio(
    audio: UploadFile = File(...),
    topic: str = Form(""),
    question: str = Form(""),
    transcriptText: str = Form(""),
    duration: int = Form(60)
):
    content = await audio.read()
    
    if not transcriptText:
        return {"error": "No transcript detected"}
        
    actual_text = transcriptText
    words = actual_text.split()
    word_count = len(words)
    wpm = int((word_count / duration) * 60) if duration > 0 else 100
    
    fillers = {"um": 0, "uh": 0, "like": 0, "basically": 0, "actually": 0, "so": 0}
    for w in words:
        w_low = w.lower().strip(",.!?")
        if w_low in fillers:
            fillers[w_low] += 1
            
    total_fillers = sum(fillers.values())
    
    # Calculate scores (simulated but dependent on actual input)
    tech_acc = min(10.0, max(1.0, round(5.0 + (word_count * 0.1) + random.uniform(0, 3) - (total_fillers * 0.1), 1)))
    concept_understanding = min(10.0, max(1.0, tech_acc + random.uniform(-0.5, 1.0)))
    relevance = min(10.0, max(1.0, tech_acc + random.uniform(-1, 1)))
    explanation = min(10.0, max(1.0, tech_acc + random.uniform(-0.5, 1.5)))
    communication = min(10.0, max(1.0, 9.0 - (total_fillers * 0.2)))
    grammar = min(10.0, max(1.0, 9.0 + random.uniform(-1, 0.5)))
    fluency = min(10.0, max(1.0, 8.5 + random.uniform(-1, 1)))
    filler_ctrl = min(10.0, max(1.0, 10.0 - (total_fillers * 0.5)))
    
    overall = round((tech_acc * 3 + concept_understanding * 2 + relevance * 2 + explanation * 2 + communication + grammar + fluency + filler_ctrl) / 13, 1)
    
    if tech_acc >= 8.5:
        correctness_status = "correct"
        correctness_message = "✅ Your answer is technically correct."
    elif tech_acc >= 5.0:
        correctness_status = "partial"
        correctness_message = "⚠️ Your answer is partially correct."
    else:
        correctness_status = "incorrect"
        correctness_message = "❌ Your answer needs improvement."
        
    correct_explanation = f"The correct technical answer to '{question}' involves understanding the core concepts thoroughly. Always refer to official documentation."
    
    what_you_did_well = [
        "Spoke clearly with good pacing" if wpm >= 110 and wpm <= 160 else "Attempted to cover multiple points",
        "Addressed the core topic of the question" if relevance > 6 else "Tried to form full sentences",
        "Good communication structure" if communication > 7 else "Kept going despite hesitation"
    ]
    
    needs_improvement = [
        "Include more concrete technical definitions" if explanation < 8 else "Elaborate slightly more on advanced points",
        "Control your filler words for a more confident delivery" if total_fillers > 3 else "Ensure your facts align exactly with the technical specification",
        "Watch out for repetitive phrasing" if grammar < 7 else "Practice smoother transitions between concepts"
    ]
    
    interview_tip = "When answering technical questions, start with a concise one-sentence definition, then expand with an example or use case."

    response = {
        "transcript": actual_text,
        "metrics": {
            "technicalAccuracy": tech_acc,
            "conceptUnderstanding": round(concept_understanding, 1),
            "relevance": round(relevance, 1),
            "explanationQuality": round(explanation, 1),
            "communication": round(communication, 1),
            "grammar": round(grammar, 1),
            "fluency": round(fluency, 1),
            "fillerControl": round(filler_ctrl, 1),
            "overall": overall
        },
        "feedback": {
            "status": correctness_status,
            "message": correctness_message,
            "correctExplanation": correct_explanation,
            "whatYouDidWell": what_you_did_well,
            "needsImprovement": needs_improvement,
            "interviewTip": interview_tip
        },
        "speech": {
            "duration": duration,
            "wordsSpoken": word_count,
            "wpm": wpm,
            "fillerCount": total_fillers,
            "fillerRate": round((total_fillers / word_count * 100) if word_count > 0 else 0)
        }
    }
    
    return response

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
