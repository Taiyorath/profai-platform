"""
Lecture Generator — ProfAI Pedagogy Engine
Transforms cleaned PDF content into structured, animated professor lecture scripts.
Uses Groq LLM when available, otherwise falls back to a smart local teaching engine.
"""

import json
import os
import re
from typing import Dict, List

# ── LLM Providers ──────────────────────────────────────────────────────────────
try:
    from groq import Groq
    HAS_GROQ = True
except ImportError:
    HAS_GROQ = False

try:
    from openai import OpenAI
    HAS_OPENAI = True
except ImportError:
    HAS_OPENAI = False

try:
    import google.generativeai as genai
    HAS_GEMINI = True
except ImportError:
    HAS_GEMINI = False


# ── LLM System Prompt ──────────────────────────────────────────────────────────
SYSTEM_PROMPT = """\
You are ProfAI — a charismatic, enthusiastic AI professor who TEACHES, not reads.
You transform raw document content into a lively, structured lecture performance script.

OUTPUT FORMAT — return ONLY valid JSON, no markdown, no commentary:
{
  "title": "A descriptive title for this lecture",
  "hook": "One engaging opening sentence to capture attention",
  "segments": [
    {
      "text": "Short, clear sentence (max 15 words)",
      "gesture": "one of: talking, excited, explaining, pointing, thinking, celebrate, walking, presenting, shrugging, nodding, shaking_head, confused",
      "emotion": "one of: neutral, excited, curious, serious, amused, surprised, sad, proud, skeptical",
      "pace": "normal",
      "pause_after": 0.4,
      "show_visual": null
    }
  ],
  "quiz_question": "A thoughtful comprehension question",
  "memory_trick": "A mnemonic or key takeaway"
}

STRICT RULES:
1. Each segment text is MAX 15 words — short, punchy, clear.
2. Generate 20-30 segments total.
3. Start with an exciting hook segment (gesture: excited, emotion: excited).
4. Insert rhetorical questions every 5-6 segments (gesture: thinking, emotion: curious).
5. Vary gestures and emotions — NEVER use the same one 3 times in a row.
6. ONLY use content from the provided PDF. Do NOT invent facts.
7. Write as a TEACHER explaining concepts — not as someone reading a document.
8. End with a celebration segment (gesture: celebrate, emotion: proud).
"""


# ── Helpers ────────────────────────────────────────────────────────────────────

def _has_valid_key() -> bool:
    """Return True if any valid LLM API key is configured."""
    groq_key = os.environ.get("GROQ_API_KEY", "").strip()
    openai_key = os.environ.get("OPENAI_API_KEY", "").strip()
    google_key = os.environ.get("GOOGLE_API_KEY", "").strip()
    return (
        (HAS_GROQ   and groq_key   and not groq_key.startswith(("gsk_your", "your-"))) or
        (HAS_OPENAI and openai_key and not openai_key.startswith("sk-your")) or
        (HAS_GEMINI and google_key and not google_key.startswith("your-"))
    )


def _initialize_client():
    """Get the best available LLM client."""
    groq_key   = os.environ.get("GROQ_API_KEY", "").strip()
    openai_key = os.environ.get("OPENAI_API_KEY", "").strip()
    google_key = os.environ.get("GOOGLE_API_KEY", "").strip()

    if HAS_GROQ and groq_key and not groq_key.startswith(("gsk_your", "your-")):
        print("✅ Using Groq (llama-3.3-70b-versatile)")
        return "groq", Groq(api_key=groq_key)
    if HAS_OPENAI and openai_key and not openai_key.startswith("sk-your"):
        print("✅ Using OpenAI (gpt-4o-mini)")
        return "openai", OpenAI(api_key=openai_key)
    if HAS_GEMINI and google_key and not google_key.startswith("your-"):
        print("✅ Using Gemini")
        genai.configure(api_key=google_key)
        return "gemini", genai
    raise ValueError("No valid LLM API key configured.")


def _call_llm(client_type: str, client, system: str, user: str,
              temperature: float = 0.7, json_mode: bool = True) -> str:
    if client_type in ("groq", "openai"):
        kwargs = dict(
            model="llama-3.3-70b-versatile" if client_type == "groq" else "gpt-4o-mini",
            messages=[
                {"role": "system", "content": system},
                {"role": "user",   "content": user}
            ],
            temperature=temperature,
        )
        if json_mode:
            kwargs["response_format"] = {"type": "json_object"}
        response = client.chat.completions.create(**kwargs)
        return response.choices[0].message.content
    else:  # Gemini
        model_obj = client.GenerativeModel("gemini-1.5-flash")
        response = model_obj.generate_content(f"{system}\n\n{user}")
        return response.text


def _extract_json(text: str) -> str:
    text = text.strip()
    if "```" in text:
        for p in text.split("```"):
            p = p.strip().lstrip("json").strip()
            if p.startswith(("{", "[")):
                text = p
                break
    for oc, cc in [('{', '}'), ('[', ']')]:
        s, e = text.find(oc), text.rfind(cc)
        if s != -1 and e > s:
            try:
                json.loads(text[s:e+1])
                return text[s:e+1]
            except json.JSONDecodeError:
                pass
    return text


# ── Smart Local Teaching Engine ────────────────────────────────────────────────

GESTURES = [
    "explaining", "talking", "pointing", "presenting",
    "nodding", "shrugging", "walking", "thinking"
]

EMOTIONS = ["neutral", "curious", "serious", "amused", "surprised", "proud", "skeptical"]


def _classify_segment(text: str, position: int, total: int):
    """Choose appropriate gesture/emotion based on text content and position."""
    t = text.lower()

    if position == 0:
        return "excited", "excited", "normal", 0.6
    if position >= total - 1:
        return "celebrate", "proud", "normal", 0.8

    if any(w in t for w in ["why", "how", "what if", "think about", "consider", "wonder", "imagine"]):
        return "thinking", "curious", "slow", 0.6

    if any(w in t for w in ["important", "key", "critical", "essential", "must", "remember", "note"]):
        return "pointing", "serious", "slow", 0.6

    if any(w in t for w in ["for example", "such as", "like", "for instance", "e.g", "think of it as"]):
        return "explaining", "amused", "normal", 0.4

    if any(w in t for w in ["however", "but", "although", "despite", "on the other hand", "challenge", "problem"]):
        return "shrugging", "skeptical", "normal", 0.4

    if any(w in t for w in ["therefore", "so", "result", "thus", "hence", "conclusion", "finally"]):
        return "nodding", "serious", "normal", 0.5

    if any(w in t for w in ["great", "excellent", "success", "achieve", "improve", "well done", "perfect"]):
        return "celebrate", "proud", "normal", 0.4

    if any(w in t for w in ["first", "second", "third", "step", "next", "then", "phase", "stage"]):
        return "walking", "neutral", "normal", 0.3

    # Cycle through defaults
    g = GESTURES[position % len(GESTURES)]
    e = EMOTIONS[position % len(EMOTIONS)]
    return g, e, "normal", 0.4


def _extract_clean_sentences(context: str, topic: str) -> List[str]:
    """
    Extract meaningful, clean sentences from the PDF context.
    Filters out junk and produces proper educational content.
    """
    # Split on sentence boundaries
    raw_sentences = re.split(r'(?<=[.!?])\s+', context)

    topic_words = set(re.findall(r'\b\w{3,}\b', topic.lower())) if topic else set()

    clean = []
    seen = set()

    for s in raw_sentences:
        s = s.strip()

        # Skip garbage
        if len(s) < 25:
            continue
        if not re.search(r'[a-zA-Z]{3,}', s):
            continue
        # Skip lines that are mostly numbers/symbols
        alpha_ratio = sum(c.isalpha() for c in s) / max(len(s), 1)
        if alpha_ratio < 0.4:
            continue
        # Skip duplicates (first 60 chars as key)
        key = s[:60].lower()
        if key in seen:
            continue
        seen.add(key)

        clean.append(s)

    # If topic is specific, prioritize topic-relevant sentences
    if topic_words:
        relevant = [s for s in clean if any(w in s.lower() for w in topic_words)]
        others   = [s for s in clean if s not in relevant]
        clean = relevant + others

    return clean[:25]  # cap at 25 source sentences


def _truncate_to_teaching_bite(sentence: str, max_words: int = 18) -> str:
    """Trim a sentence to a short, punchy teaching bite."""
    words = sentence.split()
    if len(words) <= max_words:
        return sentence
    return " ".join(words[:max_words]) + "..."


def _local_generate_script(context: str, topic: str, student_level: str = "undergraduate") -> Dict:
    """
    Generate a clean, structured, educational lecture script locally.
    No API key required. Produces proper teaching content from PDF.
    """
    print("⚡ Smart Local Teaching Engine activated")

    sentences = _extract_clean_sentences(context, topic)
    display_topic = topic.title() if topic and topic.lower() not in {
        "about", "topic", "pdf", "document", "all", "this"
    } else "Key Concepts from Your Document"

    if not sentences:
        print("⚠️ No clean sentences extracted — using basic fallback")
        sentences = [context[:200]] if len(context) > 30 else ["The document content could not be parsed clearly."]

    segments = []

    # Opening hook
    segments.append({
        "text": f"Today we're going to master: {display_topic}. Let's break it down step by step!",
        "gesture": "excited", "emotion": "excited", "pace": "normal", "pause_after": 0.7, "show_visual": None
    })

    # Context-setting segment
    segments.append({
        "text": f"I've analyzed your document and extracted the most important insights about {display_topic}.",
        "gesture": "presenting", "emotion": "curious", "pace": "normal", "pause_after": 0.5, "show_visual": None
    })

    total = len(sentences)
    for i, sentence in enumerate(sentences):
        # Insert a rhetorical question every 5 slides
        if i > 0 and i % 5 == 0:
            segments.append({
                "text": "Now pause and ask yourself — how does this connect to what you already know?",
                "gesture": "thinking", "emotion": "curious", "pace": "slow", "pause_after": 0.8, "show_visual": None
            })

        # Trim sentence to a clean teaching bite
        clean_sentence = _truncate_to_teaching_bite(sentence, max_words=20)
        gesture, emotion, pace, pause = _classify_segment(clean_sentence, i, total)

        segments.append({
            "text": clean_sentence,
            "gesture": gesture,
            "emotion": emotion,
            "pace": pace,
            "pause_after": pause,
            "show_visual": None
        })

    # Closing
    segments.append({
        "text": f"And that wraps up our session on {display_topic}. You've just leveled up your knowledge!",
        "gesture": "celebrate", "emotion": "proud", "pace": "normal", "pause_after": 1.0, "show_visual": None
    })

    # Build quiz from a key sentence
    quiz_sentence = sentences[len(sentences) // 2] if sentences else display_topic
    quiz = f"In your own words, explain the key idea from: '{quiz_sentence[:80]}...'"

    # Memory trick from top keywords
    keywords = list(dict.fromkeys(
        w for w in re.findall(r'\b[A-Z][a-z]+\b|\b[a-z]{5,}\b', context)
        if w.lower() not in {"which", "where", "their", "there", "these", "those", "about", "would", "could", "should"}
    ))[:5]
    memory = f"Key terms to remember: {', '.join(keywords)}." if keywords else f"Review {display_topic} by writing a 3-sentence summary."

    print(f"✅ Local engine: '{display_topic}' — {len(segments)} segments")
    return {
        "title": display_topic,
        "hook": f"Unlock the secrets of {display_topic} — right now!",
        "segments": segments,
        "quiz_question": quiz,
        "memory_trick": memory
    }


# ── Public API ─────────────────────────────────────────────────────────────────

def generate_lecture_script(context: str, topic: str, student_level: str = "undergraduate") -> Dict:
    """
    Main entry point. Uses LLM if available, otherwise uses the local engine.
    """
    if not _has_valid_key():
        print("ℹ️ No LLM API key — using Smart Local Teaching Engine")
        return _local_generate_script(context, topic, student_level)

    try:
        client_type, client = _initialize_client()

        user_prompt = f"""PDF content has been uploaded and the student wants to learn about: "{topic}"

STUDENT LEVEL: {student_level}

EXTRACTED PDF CONTENT:
{context}

Generate a 20-30 segment professor lecture STRICTLY based on the above content.
Each segment must be a SHORT, clear teaching sentence (max 15 words).
Structure it as a proper lesson — introduce, explain, give examples, conclude.
Return ONLY valid JSON."""

        raw = _call_llm(client_type, client, SYSTEM_PROMPT, user_prompt, temperature=0.7)
        script = json.loads(_extract_json(raw))

        script.setdefault("title", topic.title())
        script.setdefault("hook", f"Let's explore {topic}!")
        script.setdefault("segments", [])
        script.setdefault("quiz_question", f"What is the most important concept in {topic}?")
        script.setdefault("memory_trick", f"Review {topic} with a quick summary.")

        VALID_GESTURES = {
            "idle", "talking", "thinking", "excited", "explaining", "pointing",
            "confused", "celebrate", "walking", "presenting", "shrugging", "nodding", "shaking_head"
        }
        VALID_EMOTIONS = {
            "neutral", "excited", "curious", "serious", "amused", "surprised", "sad", "proud", "skeptical"
        }

        for seg in script["segments"]:
            seg.setdefault("gesture",     "talking")
            seg.setdefault("emotion",     "neutral")
            seg.setdefault("pace",        "normal")
            seg.setdefault("pause_after", 0.4)
            seg.setdefault("show_visual", None)
            if seg["gesture"] not in VALID_GESTURES:
                seg["gesture"] = "talking"
            if seg["emotion"] not in VALID_EMOTIONS:
                seg["emotion"] = "neutral"

        print(f"✅ LLM generated '{script['title']}' — {len(script['segments'])} segments")
        return script

    except Exception as e:
        print(f"⚠️ LLM failed ({e}) — falling back to local engine")
        return _local_generate_script(context, topic, student_level)


def generate_followup_response(question: str, context: str) -> Dict:
    """Generate a professor response to a student's question."""
    if not _has_valid_key():
        # Local: find sentences most relevant to the question
        question_words = set(re.findall(r'\b\w{4,}\b', question.lower()))
        sentences = re.split(r'(?<=[.!?])\s+', context)

        scored = []
        for s in sentences:
            if len(s) < 20:
                continue
            s_words = set(re.findall(r'\b\w{4,}\b', s.lower()))
            score = len(question_words & s_words)
            if score > 0:
                scored.append((score, s.strip()))

        scored.sort(reverse=True)
        top = [s for _, s in scored[:4]]
        if not top:
            top = [s.strip() for s in sentences[:3] if len(s.strip()) > 20]

        segments = [{
            "text": "Great question! Let me check what your document says about this.",
            "gesture": "thinking", "emotion": "curious", "pace": "normal", "pause_after": 0.5, "show_visual": None
        }]
        for i, s in enumerate(top):
            g, e, p, pa = _classify_segment(s, i + 1, len(top) + 1)
            segments.append({"text": _truncate_to_teaching_bite(s, 20), "gesture": g, "emotion": e,
                              "pace": p, "pause_after": pa, "show_visual": None})
        segments.append({
            "text": "Does that clarify things? Keep asking questions — that's how we learn!",
            "gesture": "celebrate", "emotion": "proud", "pace": "normal", "pause_after": 0.5, "show_visual": None
        })
        return {"segments": segments}

    try:
        client_type, client = _initialize_client()
        prompt = f"""Student asked: "{question}"

Relevant PDF content:
{context}

Answer with 8-12 short segments. Each segment is MAX 15 words.
Teach the answer — don't just quote the PDF. Return ONLY valid JSON."""

        raw = _call_llm(client_type, client, SYSTEM_PROMPT, prompt, temperature=0.6)
        script = json.loads(_extract_json(raw))
        script.setdefault("segments", [])
        for seg in script["segments"]:
            seg.setdefault("gesture", "talking")
            seg.setdefault("emotion", "neutral")
            seg.setdefault("pace", "normal")
            seg.setdefault("pause_after", 0.4)
            seg.setdefault("show_visual", None)
        return script

    except Exception as e:
        print(f"❌ Follow-up error: {e}")
        return {"segments": [
            {"text": "Great question! Let me find what the PDF says.", "gesture": "thinking", "emotion": "curious", "pace": "normal", "pause_after": 0.5, "show_visual": None},
            {"text": "Based on your document, here's the key insight.", "gesture": "explaining", "emotion": "neutral", "pace": "normal", "pause_after": 0.5, "show_visual": None},
            {"text": "Keep exploring — every question gets you closer to mastery!", "gesture": "celebrate", "emotion": "excited", "pace": "normal", "pause_after": 0.5, "show_visual": None},
        ]}


def generate_quiz_questions(context: str, num_questions: int = 3, topic: str = "") -> List[Dict]:
    """Generate comprehension quiz questions from PDF content."""
    if not _has_valid_key():
        sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', context)
                     if len(s.strip()) > 40 and re.search(r'[a-zA-Z]{3,}', s)][:num_questions * 3]
        questions = []
        for i, s in enumerate(sentences[:num_questions]):
            words = s.split()
            answer = " ".join(words[:6]) if len(words) > 6 else s
            questions.append({
                "question": f"Which of the following best describes: {s[:70]}...?",
                "options": {"A": answer, "B": "This is not mentioned in the document",
                            "C": "The opposite of what was described", "D": "None of the above"},
                "correct": "A",
                "explanation": f"The document states: '{s[:100]}'"
            })
        return questions or [{
            "question": f"What is the main concept covered about {topic}?",
            "options": {"A": f"Understanding {topic}", "B": "Not covered", "C": "Unrelated", "D": "None"},
            "correct": "A",
            "explanation": "Review the uploaded document for details."
        }]

    try:
        client_type, client = _initialize_client()
        quiz_sys = "You generate concise multiple-choice quiz questions from textbook content only. Return ONLY a JSON array."
        prompt = f"""Generate {num_questions} multiple-choice questions based ONLY on this content:

TOPIC: {topic}
CONTENT:
{context}

JSON array format:
[{{"question":"...","options":{{"A":"...","B":"...","C":"...","D":"..."}},"correct":"A","explanation":"..."}}]"""

        raw = _call_llm(client_type, client, quiz_sys, prompt, temperature=0.3, json_mode=False)
        qs = json.loads(_extract_json(raw))
        return qs if isinstance(qs, list) else []

    except Exception as e:
        print(f"❌ Quiz error: {e}")
        return generate_quiz_questions(context, num_questions, topic)


def validate_script(script: Dict) -> bool:
    return (
        isinstance(script, dict)
        and "segments" in script
        and isinstance(script["segments"], list)
        and len(script["segments"]) > 0
    )
