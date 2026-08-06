import asyncio
import random
import hashlib

async def analyze_skill_gap(has_jd: bool, resume_hash: str = None):
    """
    Returns structured, highly detailed mock data with multiple question pools.
    Uses deterministic scoring based on resume hash to ensure consistency.
    """
    await asyncio.sleep(3.0)
    
    # Deterministic score based on hash (ensures same resume = same score)
    if resume_hash:
        # Convert hash to a score between 72-92
        hash_value = int(hashlib.md5(resume_hash.encode()).hexdigest(), 16)
        score = 72 + (hash_value % 21)  # Range: 72-92
    else:
        score = 78  # Default score
    
    # Pools for dynamic selection
    tech_pools = {
        "Easy": [
            {"question": "What is the difference between let, const, and var?", "suggestion": "Explain scope and hoisting. mention const is for reassignment prevention."},
            {"question": "How do you pass data from a parent to a child in React?", "suggestion": "Explain props and the unidirectional data flow."},
            {"question": "What are the common HTTP status codes (200, 404, 500)?", "suggestion": "Success, Not Found, and Server Error definitions."},
            {"question": "What is an Index in a database?", "suggestion": "Like a book index, it speeds up retrieval but slows down writes."},
            {"question": "Explain the use of 'alt' attribute in images.", "suggestion": "Accessibility and SEO importance."}
        ],
        "Medium": [
            {"question": "Explain React's useEffect hook and its dependency array.", "suggestion": "Discuss side effects and how the array controls re-execution."},
            {"question": "What is a Closure in JavaScript?", "suggestion": "Function bundled with its lexical environment."},
            {"question": "Explain the difference between a SQL and NoSQL database.", "suggestion": "Relational vs Document-based. Schema-on-write vs Schema-on-read."},
            {"question": "How does JWT authentication work?", "suggestion": "Header, Payload, Signature. Statelessness advantage."},
            {"question": "What is the 'Box Model' in CSS?", "suggestion": "Margin, Border, Padding, Content."}
        ],
        "Hard": [
            {"question": "Explain the internals of React's Fiber architecture.", "suggestion": "Incremental rendering and prioritization of updates."},
            {"question": "How would you design a rate-limiting system for a high-traffic API?", "suggestion": "Discuss Token Bucket or Leaky Bucket algorithms."},
            {"question": "What is the CAP theorem in distributed systems?", "suggestion": "Consistency, Availability, Partition Tolerance trade-offs."},
            {"question": "Explain Prototypes and the Prototype Chain in depth.", "suggestion": "Linkage between objects and property resolution."},
            {"question": "How do you optimize a PostgreSQL query with millions of rows?", "suggestion": "Indexing, Partitioning, and Query Plan analysis."}
        ]
    }

    # Base response
    response = {
        "user": { "name": "Candidate" },
        "match_score": score,  # Deterministic based on resume hash
        "matched_skills": ["React", "JavaScript", "HTML/CSS", "Git", "PostgreSQL"],
        "weak_skills": ["Node.js", "Express", "REST APIs", "Unit Testing"],
        "skill_gaps": ["Docker", "CI/CD", "TypeScript", "System Design", "Kubernetes"],
        "resume_suggestions": [
            "Quantify your project metrics (e.g., 'Reduced load times by 40%').",
            "Add custom React hooks examples to your portfolio.",
            "Include your experience with Dockerized environments."
        ],
        "roadmap": [
            { "week": 1, "focus": "TypeScript Mastery", "tasks": ["Generics", "Type Guards"], "resource": "TS Docs" }
        ],
        "interview_prep": {
            "pools": tech_pools,
            "hr": [
                {"question": "Tell me about a difficult technical challenge you solved.", "suggestion": "Use STAR method. Focus on the 'Action' and 'Result'."},
                {"question": "How do you keep your skills up to date?", "suggestion": "Mention newsletters, documentation, and side projects."}
            ],
            "config_defaults": {
                "difficulty": "Medium",
                "question_count": 5
            }
        }
    }

    if has_jd:
        response["company_intel"] = {
            "company_name": "TechCorp",
            "focus_trends": ["System Reliability", "Scalable UI"]
        }
        response["interview_prep"]["company_specific"] = [
            {"question": "Why TechCorp? How does your background fit our fintech mission?", "suggestion": "Focus on security and transaction reliability."}
        ]
        response["interview_prep"]["company_focus_meta"] = {
            "strategy": "TechCorp values precision and deep understanding of browser internals."
        }
    
    return response
