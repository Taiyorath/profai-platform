import asyncio
import json
from ai_engine import _get_groq_client

async def analyze_skill_gap_real(resume_text: str, jd_text: str | None = None):
    """
    Uses LLM to extract skills from resume and JD, identifies gaps, 
    and computes a match score.
    """
    client = _get_groq_client()
    if not client:
        # Fallback to mock-like but based on text
        return get_heuristic_analysis(resume_text, jd_text)

    prompt = f"""
    You are an expert technical recruiter. Analyze the following candidate resume and (optional) job description.
    
    RESUME:
    {resume_text[:4000]}
    
    JOB DESCRIPTION:
    {jd_text[:3000] if jd_text else "Not provided - analyze general job readiness for a Software Engineer role."}
    
    1. Extract a list of Matched Skills (skills candidate has that match JD).
    2. Extract a list of Weak Skills (candidate has basic exposure but needs depth).
    3. Extract a list of Skill Gaps (skills required by JD but missing in resume).
    4. Calculate a Match Score (0-100) based on JD requirements.
    5. Provide 3 specific resume suggestions to improve alignment.
    6. Identify company-specific focus trends if a JD is provided.
    
    Return ONLY valid JSON:
    {{
      "match_score": 85,
      "matched_skills": ["React", "JavaScript"],
      "weak_skills": ["Node.js"],
      "skill_gaps": ["Docker", "Kubernetes"],
      "resume_suggestions": ["...", "...", "..."],
      "company_intel": {{
        "company_name": "...",
        "focus_trends": ["...", "..."]
      }},
      "user": {{ "name": "Candidate" }}
    }}
    """

    try:
        completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            max_tokens=1000,
            response_format={"type": "json_object"}
        )
        
        result = json.loads(completion.choices[0].message.content)
        return result
    except Exception as e:
        print(f"❌ AI Gap Analysis failed: {e}")
        return get_heuristic_analysis(resume_text, jd_text)

def get_heuristic_analysis(resume_text: str, jd_text: str | None = None):
    """Simple keyword-based fallback analysis."""
    common_skills = ["React", "Node.js", "Python", "JavaScript", "TypeScript", "Docker", "AWS", "SQL", "MongoDB"]
    matched = []
    resume_lower = resume_text.lower()
    
    for skill in common_skills:
        if skill.lower() in resume_lower:
            matched.append(skill)
            
    # Mocking the rest based on what we found
    all_jd_skills = ["React", "Node.js", "PostgreSQL", "Docker", "AWS", "System Design"]
    gaps = [s for s in all_jd_skills if s not in matched]
    
    return {
        "match_score": 60 + (len(matched) * 5),
        "matched_skills": matched[:5],
        "weak_skills": ["System Design"] if "System Design" not in matched else [],
        "skill_gaps": gaps[:5],
        "resume_suggestions": ["Add more metrics to your projects.", "Specify your role in team projects."],
        "user": { "name": "Candidate" },
        "interview_prep": {
            "pools": {}, # Will be filled by main.py
            "hr": []
        }
    }
