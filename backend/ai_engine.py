import os
import json
import asyncio
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

# Support multiple Groq API keys for load distribution. Use GROQ_API_KEYS (comma-separated)
GROQ_KEYS_RAW = os.getenv("GROQ_API_KEYS") or os.getenv("GROQ_API_KEY")
GROQ_KEYS = [k.strip() for k in (GROQ_KEYS_RAW or "").split(",") if k.strip()]

_groq_clients = []
for key in GROQ_KEYS:
    try:
        _groq_clients.append(Groq(api_key=key))
    except Exception:
        # don't leak key or error details
        pass

_groq_index = 0

def _get_groq_client():
    """Round-robin selection of available Groq clients."""
    global _groq_index
    if not _groq_clients:
        return None
    client = _groq_clients[_groq_index % len(_groq_clients)]
    _groq_index += 1
    return client

# Mock fallback questions for when Groq is unavailable
FALLBACK_TECHNICAL_QUESTIONS = [
    {"question": "Explain the difference between let, const, and var in JavaScript.", "suggestion": "Focus on scope, hoisting, and reassignment rules."},
    {"question": "What are the key differences between React hooks and class components?", "suggestion": "Compare lifecycle methods with hooks like useEffect, useState, etc."},
    {"question": "How would you optimize a React component's performance?", "suggestion": "Discuss memoization, useMemo, useCallback, and lazy loading."},
    {"question": "Explain the concept of closure in JavaScript.", "suggestion": "Describe lexical scoping and how inner functions access outer scope variables."},
    {"question": "What is the difference between SQL and NoSQL databases?", "suggestion": "Discuss relational vs document-based models, ACID vs BASE."},
    {"question": "How does Promise chaining work? What's the difference from async/await?", "suggestion": "Explain .then() chains and how async/await makes it more readable."},
    {"question": "What is the Event Loop in JavaScript?", "suggestion": "Explain call stack, callback queue, and how the event loop processes tasks."},
    {"question": "How would you implement authentication in a REST API?", "suggestion": "Discuss JWT, OAuth, sessions, and best practices for token storage."},
]

FALLBACK_HR_QUESTIONS = [
    {"question": "Tell me about a challenging project you worked on and how you overcame obstacles.", "suggestion": "Use STAR method: Situation, Task, Action, Result. Focus on your contribution."},
    {"question": "How do you stay updated with the latest technologies and trends?", "suggestion": "Mention learning resources like blogs, courses, communities, and personal projects."},
    {"question": "Describe your experience working in a team. How do you handle disagreements?", "suggestion": "Emphasize collaboration, communication skills, and willingness to listen to others."},
    {"question": "What's your greatest weakness and how are you working to improve it?", "suggestion": "Choose a genuine area for growth and show concrete steps you're taking."},
    {"question": "Why do you want to join our company?", "suggestion": "Research the company. Show genuine interest in their mission, culture, and problems they solve."},
]

async def generate_interview_questions(resume_text, jd_text=None, count=5, difficulty="Medium"):
    """
    Uses Groq AI to generate tailored interview questions based on resume and JD.
    Falls back to curated questions if Groq is unavailable.
    Ensures the requested count is returned.
    """
    client = _get_groq_client()
    if not client:
        print("⚠️ Groq not configured, using fallback questions")
        return get_fallback_questions(count, difficulty)

    # Extract key skills from resume for better prompting
    resume_preview = resume_text[:2000] if resume_text else "Not provided"
    jd_preview = jd_text[:1000] if jd_text else "Not provided"
    
    prompt = f"""You are an expert technical recruiter and interviewer. Based on the candidate's resume and job description, generate interview questions.

RESUME EXCERPT:
{resume_preview}

JOB DESCRIPTION:
{jd_preview}

Generate exactly {count} questions at {difficulty} difficulty level.

IMPORTANT: Return ONLY valid JSON with this EXACT structure (no markdown, no extra text):
{{
    "technical": [
        {{"question": "...", "suggestion": "..."}},
        ...
    ],
    "hr": [
        {{"question": "...", "suggestion": "..."}},
        ...
    ]
}}

Requirements:
1. Total technical questions: {max(int(count * 0.7), 1)}
2. Total HR questions: {max(int(count * 0.3), 1)}
3. Technical questions specific to resume skills
4. HR questions personality/culture fit focused
5. {difficulty} difficulty level throughout
6. Each suggestion is 1-2 sentences only
7. Return VALID JSON only"""
    
    try:
        try:
            completion = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.7,
                max_tokens=3000,
            )
        except Exception:
            completion = client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.7,
                max_tokens=3000,
            )
        
        response_text = completion.choices[0].message.content.strip()
        # Clean up markdown if present
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
        
        result = json.loads(response_text)
        
        # Validate and ensure we have the right count
        if "technical" in result and "hr" in result:
            tech_questions = result.get('technical', [])
            hr_questions = result.get('hr', [])
            
            # Ensure we return exactly the requested count
            total_q = len(tech_questions) + len(hr_questions)
            if total_q >= count:
                print(f"✅ Generated {total_q} Groq questions ({len(tech_questions)} technical, {len(hr_questions)} HR)")
                return result
            else:
                print(f"⚠️ Groq returned {total_q} questions (wanted {count}), padding with fallback")
                fallback = get_fallback_questions(count - total_q, difficulty)
                result['technical'].extend(fallback.get('technical', []))
                result['hr'].extend(fallback.get('hr', []))
                return result
        else:
            print("⚠️ Invalid Groq response structure, using fallback")
            return get_fallback_questions(count, difficulty)
            
    except json.JSONDecodeError as e:
        print(f"⚠️ Failed to parse Groq JSON response: {e}")
        return get_fallback_questions(count, difficulty)
    except Exception as e:
        print(f"❌ Groq API error: {e}")
        return get_fallback_questions(count, difficulty)

def get_fallback_questions(count=5, difficulty="Medium"):
    """
    Returns curated fallback questions when Groq is unavailable.
    Ensures total count matches requested amount.
    """
    # Define all question pools
    EASY_QUESTIONS = [
        {"question": "What is the difference between let, const, and var?", "suggestion": "Explain scope and hoisting. Mention const for reassignment prevention."},
        {"question": "How do you pass data from a parent to a child in React?", "suggestion": "Explain props and unidirectional data flow."},
        {"question": "What are common HTTP status codes (200, 404, 500)?", "suggestion": "Success, Not Found, Server Error definitions."},
        {"question": "What is an Index in a database?", "suggestion": "Like a book index, speeds up retrieval but slows down writes."},
        {"question": "Explain the use of 'alt' attribute in images.", "suggestion": "Accessibility and SEO importance."},
        {"question": "What is the DOM?", "suggestion": "Document Object Model - how browsers represent HTML."},
        {"question": "What is a REST API?", "suggestion": "Representational State Transfer - architectural style for APIs."},
        {"question": "Explain CSS Flexbox.", "suggestion": "Flexible box layout model for responsive design."},
        {"question": "What is Git?", "suggestion": "Version control system for tracking code changes."},
        {"question": "What is JSON?", "suggestion": "JavaScript Object Notation - lightweight data format."},
    ]
    
    MEDIUM_QUESTIONS = [
        {"question": "Explain React's useEffect hook and its dependency array.", "suggestion": "Discuss side effects and how the array controls re-execution."},
        {"question": "What is a Closure in JavaScript?", "suggestion": "Function bundled with its lexical environment."},
        {"question": "Explain the difference between SQL and NoSQL databases.", "suggestion": "Relational vs Document-based, Schema-on-write vs Schema-on-read."},
        {"question": "How does JWT authentication work?", "suggestion": "Header, Payload, Signature. Statelessness advantage."},
        {"question": "What is the 'Box Model' in CSS?", "suggestion": "Margin, Border, Padding, Content."},
        {"question": "Explain async/await vs Promises.", "suggestion": "async/await is syntactic sugar over Promises for cleaner code."},
        {"question": "What is the difference between == and ===?", "suggestion": "Type coercion: == vs strict equality ===."},
        {"question": "How does the event delegation work?", "suggestion": "Attaching listeners to parent elements instead of children."},
        {"question": "What is middleware in Express.js?", "suggestion": "Functions that process requests between client and server."},
        {"question": "Explain CORS (Cross-Origin Resource Sharing).", "suggestion": "Mechanism for servers to allow cross-origin requests safely."},
        {"question": "What is the virtual DOM in React?", "suggestion": "In-memory representation of the DOM for optimization."},
        {"question": "How do hooks work in React?", "suggestion": "Allow using state and effects in functional components."},
        {"question": "What is Redux?", "suggestion": "State management library for predictable state updates."},
        {"question": "Explain callback functions.", "suggestion": "Functions passed as arguments, executed after an event."},
        {"question": "What is the difference between let and var scope?", "suggestion": "var is function-scoped, let is block-scoped."},
    ]
    
    HARD_QUESTIONS = [
        {"question": "Explain React's Fiber architecture internals.", "suggestion": "Incremental rendering and prioritization of updates."},
        {"question": "How would you design a rate-limiting system for high-traffic API?", "suggestion": "Token Bucket or Leaky Bucket algorithms."},
        {"question": "What is the CAP theorem in distributed systems?", "suggestion": "Consistency, Availability, Partition Tolerance trade-offs."},
        {"question": "Explain Prototypes and the Prototype Chain in depth.", "suggestion": "Linkage between objects and property resolution."},
        {"question": "How do you optimize a PostgreSQL query with millions of rows?", "suggestion": "Indexing, Partitioning, Query Plan analysis."},
        {"question": "Explain the difference between imperative and declarative programming.", "suggestion": "How vs What: procedural vs outcome-focused."},
        {"question": "What is memoization and how does it improve performance?", "suggestion": "Caching results of expensive function calls."},
        {"question": "Explain the Observer Pattern in JavaScript.", "suggestion": "Subject notifies multiple observers of state changes."},
        {"question": "How does garbage collection work in JavaScript?", "suggestion": "Mark-and-sweep: identifying and removing unreachable objects."},
        {"question": "What is the difference between deep and shallow copy?", "suggestion": "Deep copies nested structures, shallow copies only top level."},
        {"question": "Explain how browser rendering works (Critical Rendering Path).", "suggestion": "Parse HTML -> CSS -> Layout -> Paint -> Composite."},
        {"question": "What are Web Workers and when to use them?", "suggestion": "Run scripts in background threads without blocking UI."},
        {"question": "How does HTTP/2 improve performance over HTTP/1.1?", "suggestion": "Multiplexing, header compression, server push."},
        {"question": "Explain the Module Pattern in JavaScript.", "suggestion": "Encapsulation using closures for private variables."},
        {"question": "What is the SOLID principle in software design?", "suggestion": "S-Single Responsibility, O-Open/Closed, L-Liskov, I-Interface, D-Dependency."},
    ]
    
    UNIVERSAL_HR = [
        {"question": "Tell me about a challenging project you worked on.", "suggestion": "Use STAR method. Focus on your contribution and impact."},
        {"question": "How do you stay updated with latest technologies?", "suggestion": "Mention blogs, courses, communities, personal projects."},
        {"question": "Describe your experience working in teams.", "suggestion": "Emphasize collaboration, communication, and conflict resolution."},
        {"question": "What's your greatest weakness and how are you improving?", "suggestion": "Choose genuine growth area. Show concrete improvement steps."},
        {"question": "Why do you want to join our company?", "suggestion": "Research company. Show genuine interest in mission and problems."},
        {"question": "Tell me about a time you had a disagreement with a colleague.", "suggestion": "Describe the situation, your approach, and the resolution."},
        {"question": "How do you handle pressure and tight deadlines?", "suggestion": "Give concrete examples of prioritization and time management."},
        {"question": "Describe a time you failed and what you learned.", "suggestion": "Show growth mindset and specific lessons learned."},
        {"question": "What's your ideal work environment?", "suggestion": "Align with company culture while showing flexibility."},
        {"question": "How do you mentor junior developers?", "suggestion": "Share your approach to knowledge sharing and development."},
        {"question": "Tell me about your most significant achievement.", "suggestion": "Quantify impact and explain your specific role."},
        {"question": "How do you approach learning new technologies?", "suggestion": "Describe your learning process and resources."},
        {"question": "What attracted you to software development?", "suggestion": "Share your passion and journey into tech."},
        {"question": "How do you stay organized on large projects?", "suggestion": "Mention tools, methodologies, and best practices."},
        {"question": "Describe your experience with code reviews.", "suggestion": "Show openness to feedback and collaborative spirit."},
    ]
    
    # Select pool based on difficulty
    difficulty_pool = {
        "Easy": EASY_QUESTIONS,
        "Medium": MEDIUM_QUESTIONS,
        "Hard": HARD_QUESTIONS
    }.get(difficulty, MEDIUM_QUESTIONS)
    
    import random
    
    # Calculate split: 70% technical, 30% HR (minimum 1 each)
    tech_count = max(int(count * 0.7), 1)
    hr_count = max(count - tech_count, 1)
    
    # Ensure we don't ask for more than available
    tech_count = min(tech_count, len(difficulty_pool))
    hr_count = min(hr_count, len(UNIVERSAL_HR))
    
    # Select questions without replacement
    technical = random.sample(difficulty_pool, tech_count)
    hr = random.sample(UNIVERSAL_HR, hr_count)
    
    return {
        "technical": technical,
        "hr": hr,
    }

async def get_chat_response(user_message, context_questions=None):
    """
    Provides a contextual AI response for the interview assistant chat.
    Falls back to helpful suggestions if Groq is unavailable.
    """
    client = _get_groq_client()
    if not client:
        print("⚠️ Groq not configured, providing fallback chat response")
        return get_fallback_chat_response(user_message)

    system_prompt = """You are an AI Interview Assistant helping candidates prepare for technical interviews.
Be encouraging, concise (max 2-3 sentences), and provide strategic, actionable advice.
Focus on helping them understand concepts and improve their interview performance."""
    
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": f"User Message: {user_message}"}
    ]

    try:
        completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=messages,
            temperature=0.7,
            max_tokens=300,
        )
        
        response = completion.choices[0].message.content.strip()
        print(f"✅ Chat response generated")
        return response
        
    except Exception as e:
        print(f"❌ Groq chat error: {e}")
        return get_fallback_chat_response(user_message)


async def generate_personalized_roadmap(resume_text: str, jd_text: str | None = None, weeks: int = 6):
    """
    Generate a multi-week personalized roadmap focused on deep, practical skills,
    and explicit resume-focused tasks (what to add/change in the resume).
    Returns a dict with `weeks` (list) and `resume_optimizations` (list).
    Falls back to a simple heuristic generator when Groq is unavailable.
    """
    client = _get_groq_client()
    resume_preview = (resume_text or "")[:3000]
    jd_preview = (jd_text or "")[:1500] if jd_text else "Not provided"

    prompt = f"""
You are an expert career coach and senior engineering manager. Given the candidate's resume excerpt and optional job description, produce a detailed {weeks}-week learning and project roadmap that will bring the candidate to interview-readiness for roles matching the JD. Return ONLY valid JSON with the structure:
{{
  "weeks": [
    {{"week": 1, "focus": "TypeScript mastery", "tasks": ["..."], "estimated_hours": 8, "resources": [{{"title": "...", "url": "..."}}]}},
    ...
  ],
  "resume_optimizations": ["Bullet suggestions for resume improvements (concrete, line edits)"],
  "summary": "One-paragraph summary of recommended strategy"
}}

RESUME:
{resume_preview}

JD:
{jd_preview}

Requirements:
- Each week's tasks should be explicit (code exercises, projects, readings).
- Include exact resume bullets to add or reword (e.g., "Implemented X using Y, improving Z by 30%.").
- Keep JSON valid and no extra commentary.
"""

    def _get_fallback_roadmap():
        skills = []
        for k in ["React", "JavaScript", "TypeScript", "Node.js", "Docker", "Kubernetes", "PostgreSQL", "System Design"]:
            if k.lower() in (resume_text or "").lower():
                skills.append(k)

        weeks_out = []
        base = skills[:4] or ["JavaScript", "React", "Node.js", "System Design"]
        for i in range(weeks):
            wk_focus = base[i % len(base)] + (" - Advanced Production & Scale" if i >= len(base) else " Architecture & Hands-on")
            weeks_out.append({
                "week": i + 1,
                "focus": wk_focus,
                "tasks": [
                    f"Master core architecture and design patterns for {wk_focus}.",
                    f"Build a production microservice implementing {wk_focus} with end-to-end testing.",
                    "Review system failure modes, benchmarks, and optimization strategies."
                ],
                "estimated_hours": 8 + (i % 3),
                "resource": f"Official {wk_focus} Documentation & Production Guide"
            })

        resume_opts = [
            "Quantify achievements using metrics (e.g., 'Reduced response latency by 45% using Redis caching').",
            "Add a prominent 'Core Competencies' section with targeted ATS keywords.",
            "Explicitly list technology stack and architecture design per project bullet."
        ]

        return {
            "weeks": weeks_out,
            "resume_optimizations": resume_opts,
            "summary": "Targeted, practical roadmap focused on enterprise software engineering readiness."
        }

    if not client:
        return _get_fallback_roadmap()

    try:
        try:
            completion = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.2,
                max_tokens=3000,
            )
        except Exception:
            completion = client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.2,
                max_tokens=3000,
            )
        response_text = completion.choices[0].message.content.strip()
        if response_text.startswith("```"):
            parts = response_text.split("```")
            if len(parts) >= 2:
                response_text = parts[1]
                if response_text.startswith("json"):
                    response_text = response_text[4:]

        data = json.loads(response_text)
        return data
    except Exception as e:
        print(f"⚠️ Roadmap generation error ({e}), returning structured heuristic roadmap.")
        return _get_fallback_roadmap()


async def generate_resume_optimizations(resume_text: str, jd_text: str | None = None):
    """
    Produce a deep list of resume optimization suggestions, including exact bullet rewrites.
    """
    client = _get_groq_client()
    resume_preview = (resume_text or "")[:2000]
    jd_preview = (jd_text or "")[:1000] if jd_text else "Not provided"

    prompt = f"""
You are an expert resume editor focused on technical resumes. Given this resume excerpt and optional job description, produce a JSON array of bullet suggestions to improve the resume. Each item should be an object: {{"current_line": "...", "suggested_line": "...", "reason": "..."}}. Do not include any other text.

RESUME:
{resume_preview}

JD:
{jd_preview}
"""

    if not client:
        return [
            {"current_line": "", "suggested_line": "Add metrics to project bullets, e.g., 'Reduced response time by 40%.'", "reason": "Quantifies impact for recruiters."}
        ]

    try:
        completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            max_tokens=800,
        )
        response_text = completion.choices[0].message.content.strip()
        if response_text.startswith("```"):
            parts = response_text.split("```")
            if len(parts) >= 2:
                response_text = parts[1]
        data = json.loads(response_text)
        return data
    except Exception:
        return [{"current_line": "", "suggested_line": "Add metrics and clearer tech stack per project.", "reason": "Improves clarity and impact."}]

def get_fallback_chat_response(user_message: str) -> str:
    """
    Returns helpful fallback responses when Groq is unavailable.
    """
    message_lower = user_message.lower()
    
    fallback_responses = {
        "hint": "Think about the fundamental concepts involved. What are the core principles? Try breaking the problem into smaller parts.",
        "answer": "Great! To evaluate your answer, consider: Is it technically accurate? Did you explain your reasoning? How would you optimize it further?",
        "next": "Ready! Focus on this one - read it carefully, think about edge cases, and structure your answer clearly with examples.",
        "difficult": "That's a complex topic! Break it down: What's the definition? How does it work in practice? What are the trade-offs?",
        "explain": "Let me help! Can you share what specific part you'd like me to explain? I can help with concepts, best practices, or interview strategies.",
    }
    
    # Match user intent
    for keyword, response in fallback_responses.items():
        if keyword in message_lower:
            return response
    
    # Default helpful response
    return "I'm here to help you prepare! You can ask me to: Give you a hint, Check your answer, Give you the next question, or Explain any concept. What would help most right now?"

