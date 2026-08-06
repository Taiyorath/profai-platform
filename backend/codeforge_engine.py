"""
CodeForge AI Engine — Question Generation, Resume Parsing, Code Execution, Hints
"""
import asyncio
import json
import subprocess
import tempfile
import os
import sys
import time
from ai_engine import _get_groq_client

# ── Resume Parsing ─────────────────────────────────────────────────────────────

async def parse_resume_for_codeforge(resume_text: str) -> dict:
    """Parse resume and extract coding-interview relevant info."""
    client = _get_groq_client()
    
    prompt = f"""You are a technical resume analyzer for a coding practice platform.

Extract from the resume text below:
1. Full name
2. Technical skills (programming languages, frameworks, DSA knowledge)
3. Experience level: "Fresher" (0-1 yr), "Intermediate" (1-3 yr), "Senior" (3+ yr)
4. Weak areas: Common skills missing for their role level
5. Suggested DSA topics to practice (pick from: Arrays, Strings, Linked Lists, Trees, Graphs, DP, Recursion, Sorting, Hashing, Stacks, Queues, Heaps, Bit Manipulation)
6. Detected target companies from resume

Resume text:
{resume_text[:3000]}

Respond ONLY with valid JSON. No markdown, no explanation:
{{"name":"...","skills":["..."],"experience_level":"...","weak_areas":["..."],"suggested_topics":["..."],"target_companies_detected":["..."]}}"""

    if not client:
        return _fallback_resume_parse()

    try:
        completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            max_tokens=600,
            response_format={"type": "json_object"}
        )
        data = json.loads(completion.choices[0].message.content)
        return data
    except Exception as e:
        print(f"❌ Resume parse error: {e}")
        return _fallback_resume_parse()


def _fallback_resume_parse():
    return {
        "name": "Candidate",
        "skills": ["Python", "JavaScript", "React", "SQL"],
        "experience_level": "Intermediate",
        "weak_areas": ["Dynamic Programming", "Trees", "Graphs"],
        "suggested_topics": ["Arrays", "DP", "Trees", "Graphs"],
        "target_companies_detected": ["Amazon", "Google"]
    }


# ── Question Generation ────────────────────────────────────────────────────────

async def generate_coding_question(
    language: str = "python",
    difficulty: str = "medium",
    topic: str = "arrays",
    company: str = "amazon",
    weak_areas: list = None
) -> dict:
    """Generate a personalized coding question using LLM."""
    client = _get_groq_client()
    weak_str = ", ".join(weak_areas) if weak_areas else "None specified"

    prompt = f"""You are a coding interview problem designer for a practice platform.

Generate ONE original coding problem with these specs:
- Difficulty: {difficulty} (Easy = brute force OK, Medium = optimization needed, Hard = advanced DS/algo)
- Topic: {topic}
- Company style: {company} (Amazon = system design + arrays, Google = graphs + math, etc.)
- User's weak areas (make this slightly challenge them): {weak_str}
- Target language: {language}

Requirements:
- Original problem (not a direct LeetCode copy, but similar style)
- Clear problem statement (3-5 sentences)
- Realistic constraints
- 2 example inputs/outputs with explanation
- Starter code in Python, C, and Java
- 5 test cases (dict format: input → expected_output)
- Hints about expected time and space complexity

Respond ONLY with valid JSON in this exact format:
{{
  "title": "...",
  "description": "...",
  "constraints": ["...", "..."],
  "examples": [{{"input": "...", "output": "...", "explanation": "..."}}],
  "starter_code": {{"python": "...", "c": "...", "java": "..."}},
  "test_cases": [{{"input": "...", "expected_output": "..."}}],
  "time_complexity_hint": "O(...)",
  "space_complexity_hint": "O(...)",
  "tags": ["...", "..."]
}}"""

    if not client:
        return _fallback_question(topic, difficulty, company)

    try:
        completion = client.chat.completions.create(
            model="llama-3.1-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.7,
            max_tokens=2000,
            response_format={"type": "json_object"}
        )
        data = json.loads(completion.choices[0].message.content)
        # Ensure starter_code fallback
        if "starter_code" not in data:
            data["starter_code"] = _get_starter_code(data.get("title", "Solution"))
        return data
    except Exception as e:
        print(f"❌ Question generation error: {e}")
        return _fallback_question(topic, difficulty, company)


def _get_starter_code(title: str) -> dict:
    slug = title.lower().replace(" ", "_")
    return {
        "python": f"def solution(nums):\n    # Write your code here\n    pass\n\n# Test\nprint(solution([2, 7, 11, 15]))",
        "c": f"#include <stdio.h>\n#include <stdlib.h>\n\nint solution(int* nums, int n) {{\n    // Write your code here\n    return 0;\n}}\n\nint main() {{\n    int nums[] = {{2, 7, 11, 15}};\n    printf(\"%d\\n\", solution(nums, 4));\n    return 0;\n}}",
        "java": f"class Solution {{\n    public int solution(int[] nums) {{\n        // Write your code here\n        return 0;\n    }}\n    \n    public static void main(String[] args) {{\n        Solution s = new Solution();\n        System.out.println(s.solution(new int[]{{2, 7, 11, 15}}));\n    }}\n}}"
    }


def _fallback_question(topic: str, difficulty: str, company: str) -> dict:
    import random
    pool = [
        {
            "title": "Invert Binary Tree",
            "description": "Given the root of a binary tree, invert the tree, and return its root. Inverting a tree means for every node, you swap its left and right children.",
            "constraints": ["The number of nodes in the tree is in the range [0, 100]", "-100 ≤ Node.val ≤ 100"],
            "examples": [{"input": "root = [4,2,7,1,3,6,9]", "output": "[4,7,2,9,6,3,1]", "explanation": "Standard tree inversion."}],
            "starter_code": {
                "python": "class TreeNode:\n    def __init__(self, val=0, left=None, right=None):\n        self.val = val\n        self.left = left\n        self.right = right\n\ndef solution(root):\n    # Write inversion logic here\n    pass",
                "c": "struct TreeNode {\n    int val;\n    struct TreeNode *left;\n    struct TreeNode *right;\n};\n\nstruct TreeNode* solution(struct TreeNode* root) {\n    return root;\n}",
                "java": "class Solution {\n    public TreeNode solution(TreeNode root) {\n        return root;\n    }\n}"
            },
            "test_cases": [{"input": "[]", "expected_output": "[]"}],
            "time_complexity_hint": "O(n)", "space_complexity_hint": "O(h) where h is height", "tags": ["trees", "recursion"]
        },
        {
            "title": "Longest Substring Without Repeating",
            "description": "Given a string s, find the length of the longest substring without repeating characters.",
            "constraints": ["0 ≤ s.length ≤ 5 * 10⁴", "s consists of English letters, digits, symbols and spaces."],
            "examples": [{"input": "s = 'abcabcbb'", "output": "3", "explanation": "The answer is 'abc', with the length of 3."}],
            "starter_code": {
                "python": "def solution(s):\n    # Write logic here\n    return 0",
                "c": "int solution(char* s) {\n    return 0;\n}",
                "java": "class Solution {\n    public int solution(String s) {\n        return 0;\n    }\n}"
            },
            "test_cases": [{"input": "'abcabcbb'", "expected_output": "3"}, {"input": "'bbbbb'", "expected_output": "1"}],
            "time_complexity_hint": "O(n)", "space_complexity_hint": "O(min(m, n))", "tags": ["strings", "sliding-window"]
        },
        {
            "title": "Valid Parentheses",
            "description": "Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid. An input string is valid if brackets are closed in the correct order.",
            "constraints": ["1 ≤ s.length ≤ 10⁴", "s consists of parentheses only '()[]{}'."],
            "examples": [{"input": "s = '()[]{}'", "output": "true", "explanation": "All brackets closed correctly."}],
            "starter_code": {
                "python": "def solution(s):\n    # Write stack logic here\n    return True",
                "c": "bool solution(char* s) {\n    return true;\n}",
                "java": "class Solution {\n    public boolean solution(String s) {\n        return true;\n    }\n}"
            },
            "test_cases": [{"input": "'()[]{}'", "expected_output": "true"}, {"input": "'(]'", "expected_output": "false"}],
            "time_complexity_hint": "O(n)", "space_complexity_hint": "O(n)", "tags": ["stack", "strings"]
        }
    ]
    
    # Try to filter by topic if possible
    topic_matches = [p for p in pool if topic.lower() in [t.lower() for t in p.get("tags", [])]]
    q = random.choice(topic_matches if topic_matches else pool)
    
    # Personalize slightly
    q["title"] = f"{q['title']} ({company} Edition)"
    return q


# ── Code Execution ─────────────────────────────────────────────────────────────

def execute_code(code: str, language: str, test_cases: list = None, custom_input: str = None) -> dict:
    """Execute code safely using subprocess with timeout."""
    results = []
    stdout_output = ""
    stderr_output = ""

    if language == "python":
        results, stdout_output, stderr_output = _run_python(code, test_cases, custom_input)
    elif language == "c":
        results, stdout_output, stderr_output = _run_c(code, test_cases, custom_input)
    elif language == "java":
        results, stdout_output, stderr_output = _run_java(code, test_cases, custom_input)
    else:
        results, stdout_output, stderr_output = _run_python(code, test_cases, custom_input)

    passed = sum(1 for r in results if r.get("passed", False))
    total = len(results)

    return {
        "status": "success" if not stderr_output else "error",
        "results": results,
        "overall": f"{passed}/{total} passed" if total > 0 else "Ran",
        "stdout": stdout_output,
        "stderr": stderr_output
    }


def _run_python(code: str, test_cases: list, custom_input: str):
    results = []
    stdout_all = ""
    stderr_all = ""

    if custom_input is not None:
        # Run with custom stdin
        try:
            with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False) as f:
                f.write(code)
                fname = f.name
            start = time.time()
            proc = subprocess.run(
                [sys.executable, fname],
                input=custom_input, capture_output=True, text=True, timeout=10
            )
            elapsed = int((time.time() - start) * 1000)
            os.unlink(fname)
            return [], proc.stdout, proc.stderr
        except subprocess.TimeoutExpired:
            return [], "", "⏱ Time Limit Exceeded (10s)"
        except Exception as e:
            return [], "", str(e)

    if not test_cases:
        # Just run the code
        try:
            with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False) as f:
                f.write(code)
                fname = f.name
            start = time.time()
            proc = subprocess.run(
                [sys.executable, fname],
                capture_output=True, text=True, timeout=10
            )
            elapsed = int((time.time() - start) * 1000)
            os.unlink(fname)
            return [], proc.stdout, proc.stderr
        except subprocess.TimeoutExpired:
            return [], "", "⏱ Time Limit Exceeded (10s)"
        except Exception as e:
            return [], "", str(e)

    for i, tc in enumerate(test_cases[:5]):  # max 5 test cases
        try:
            with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False) as f:
                f.write(code)
                fname = f.name
            start = time.time()
            proc = subprocess.run(
                [sys.executable, fname],
                input=str(tc.get("input", "")),
                capture_output=True, text=True, timeout=5
            )
            elapsed = int((time.time() - start) * 1000)
            os.unlink(fname)

            actual = proc.stdout.strip()
            expected = str(tc.get("expected_output", "")).strip()
            passed = actual == expected or (not expected)

            results.append({
                "test_id": i + 1,
                "passed": passed,
                "input": tc.get("input", ""),
                "expected": expected,
                "got": actual,
                "execution_time_ms": elapsed,
                "memory_kb": 0
            })
            stdout_all += proc.stdout
            if proc.stderr:
                stderr_all += proc.stderr
        except subprocess.TimeoutExpired:
            results.append({"test_id": i + 1, "passed": False, "input": tc.get("input", ""), "expected": tc.get("expected_output", ""), "got": "TLE", "execution_time_ms": 5000, "memory_kb": 0})
        except Exception as e:
            results.append({"test_id": i + 1, "passed": False, "input": tc.get("input", ""), "expected": tc.get("expected_output", ""), "got": f"Error: {e}", "execution_time_ms": 0, "memory_kb": 0})

    return results, stdout_all, stderr_all


def _run_c(code: str, test_cases: list, custom_input: str):
    """Compile and run C code."""
    try:
        with tempfile.NamedTemporaryFile(mode='w', suffix='.c', delete=False) as f:
            f.write(code)
            src = f.name
        out = src.replace('.c', '')
        compile_proc = subprocess.run(['gcc', src, '-o', out, '-lm'], capture_output=True, text=True, timeout=10)
        if compile_proc.returncode != 0:
            os.unlink(src)
            return [], "", f"Compilation Error:\n{compile_proc.stderr}"
        
        proc = subprocess.run([out], input=custom_input or "", capture_output=True, text=True, timeout=10)
        os.unlink(src)
        try: os.unlink(out)
        except: pass
        return [], proc.stdout, proc.stderr
    except FileNotFoundError:
        return [], "", "gcc not found. Please install GCC."
    except Exception as e:
        return [], "", str(e)


def _run_java(code: str, test_cases: list, custom_input: str):
    """Compile and run Java code."""
    try:
        tmpdir = tempfile.mkdtemp()
        src = os.path.join(tmpdir, "Solution.java")
        with open(src, 'w') as f:
            f.write(code)
        compile_proc = subprocess.run(['javac', src], capture_output=True, text=True, timeout=15, cwd=tmpdir)
        if compile_proc.returncode != 0:
            return [], "", f"Compilation Error:\n{compile_proc.stderr}"
        proc = subprocess.run(['java', '-cp', tmpdir, 'Solution'], input=custom_input or "", capture_output=True, text=True, timeout=10, cwd=tmpdir)
        return [], proc.stdout, proc.stderr
    except FileNotFoundError:
        return [], "", "Java not found. Please install JDK."
    except Exception as e:
        return [], "", str(e)


# ── Hint Generation ────────────────────────────────────────────────────────────

async def generate_hint(
    problem_title: str,
    problem_description: str,
    user_code: str,
    hint_level: int = 1,
    previous_hints: list = None,
    language: str = "python"
) -> dict:
    """Generate a Socratic hint without giving the answer."""
    client = _get_groq_client()
    prev = "\n".join(previous_hints) if previous_hints else "None"

    prompt = f"""You are an AI coding coach. Your job is to guide, NOT to solve.

Problem: {problem_title}
Problem Description: {problem_description}
User's Current Code:
```{language}
{user_code[:1500]}
```

Previous hints given: {prev}
Hint level requested: {hint_level} (1=vague, 2=moderate, 3=detailed approach only)

Rules:
- NEVER write actual solution code
- NEVER give the answer directly
- Use Socratic questioning ("Have you considered...?", "What if you tried...?")
- Be encouraging
- Level 1: Point toward the right data structure or approach category
- Level 2: Mention the specific algorithm or key insight
- Level 3: Walk through the approach step by step in words only

Respond in plain conversational text. Maximum 4 sentences."""

    if not client:
        hints = [
            "Think about what data structure lets you look up values in O(1) time. What are the trade-offs?",
            "A hash map (dictionary in Python) could help you store values you've seen before. How might you use it here?",
            "Walk through this: for each number, check if the number you need to complete the sum already exists in your hash map. If not, store the current number. This gives you O(n) time complexity."
        ]
        return {"hint": hints[min(hint_level - 1, 2)], "hint_level": hint_level, "encouragement": "You're making great progress! Keep thinking!"}

    try:
        completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.7,
            max_tokens=200,
        )
        hint_text = completion.choices[0].message.content.strip()
        return {"hint": hint_text, "hint_level": hint_level, "encouragement": "Keep going, you're on the right track!"}
    except Exception as e:
        print(f"❌ Hint error: {e}")
        return {"hint": "Think about what data structure can help you solve this more efficiently.", "hint_level": hint_level, "encouragement": "You've got this!"}


# ── Analytics (mock with session data) ────────────────────────────────────────

def get_mock_analytics(session_data: dict = None) -> dict:
    """Return analytics data for the dashboard."""
    return {
        "total_solved": 12,
        "accuracy": 78.5,
        "streak": 3,
        "average_difficulty": "medium",
        "topics": {
            "Arrays": {"solved": 5, "accuracy": 90},
            "DP": {"solved": 2, "accuracy": 42},
            "Trees": {"solved": 2, "accuracy": 55},
            "Graphs": {"solved": 1, "accuracy": 60},
            "Strings": {"solved": 2, "accuracy": 85}
        },
        "recent_submissions": [
            {"problem": "Two Sum Variant", "language": "Python", "result": "passed", "time": "12ms", "date": "Today"},
            {"problem": "Fibonacci DP", "language": "Python", "result": "failed", "time": "45ms", "date": "Yesterday"},
            {"problem": "Valid Parentheses", "language": "C", "result": "passed", "time": "8ms", "date": "2 days ago"},
        ],
        "daily_progress": [
            {"date": "Apr 23", "solved": 2},
            {"date": "Apr 24", "solved": 3},
            {"date": "Apr 25", "solved": 1},
            {"date": "Apr 26", "solved": 4},
            {"date": "Apr 27", "solved": 0},
            {"date": "Apr 28", "solved": 2},
            {"date": "Apr 29", "solved": 0},
        ]
    }


async def generate_roadmap(skills: list, weak_areas: list, target_company: str = "amazon") -> dict:
    """Generate a 4-week coding roadmap."""
    client = _get_groq_client()
    
    prompt = f"""You are a coding interview coach. Generate a 4-week coding practice roadmap.

Candidate skills: {', '.join(skills[:10])}
Weak areas: {', '.join(weak_areas[:5])}
Target company: {target_company}

Return ONLY valid JSON with this structure:
{{
  "weeks": [
    {{
      "week": 1,
      "theme": "Arrays & Hashing",
      "days": [
        {{"day": 1, "topics": ["Two Sum", "Contains Duplicate"], "completed": false}},
        {{"day": 2, "topics": ["Product of Array Except Self"], "completed": false}}
      ]
    }}
  ]
}}
Include 4 weeks, 5 days per week, 1-2 problems per day."""

    if not client:
        return _fallback_roadmap()

    try:
        completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=1500,
            response_format={"type": "json_object"}
        )
        return json.loads(completion.choices[0].message.content)
    except Exception as e:
        print(f"❌ Roadmap error: {e}")
        return _fallback_roadmap()


def _fallback_roadmap():
    return {
        "weeks": [
            {"week": 1, "theme": "Arrays & Hashing", "days": [
                {"day": 1, "topics": ["Two Sum", "Contains Duplicate"], "completed": False},
                {"day": 2, "topics": ["Product of Array Except Self"], "completed": False},
                {"day": 3, "topics": ["Valid Anagram", "Group Anagrams"], "completed": False},
                {"day": 4, "topics": ["Longest Consecutive Sequence"], "completed": False},
                {"day": 5, "topics": ["Top K Frequent Elements"], "completed": False},
            ]},
            {"week": 2, "theme": "Two Pointers & Sliding Window", "days": [
                {"day": 1, "topics": ["Valid Palindrome", "3Sum"], "completed": False},
                {"day": 2, "topics": ["Container With Most Water"], "completed": False},
                {"day": 3, "topics": ["Best Time to Buy Stock", "Longest Substring Without Repeating"], "completed": False},
                {"day": 4, "topics": ["Longest Repeating Character Replacement"], "completed": False},
                {"day": 5, "topics": ["Minimum Window Substring"], "completed": False},
            ]},
            {"week": 3, "theme": "Trees & Graphs", "days": [
                {"day": 1, "topics": ["Invert Binary Tree", "Max Depth"], "completed": False},
                {"day": 2, "topics": ["Level Order Traversal"], "completed": False},
                {"day": 3, "topics": ["Number of Islands"], "completed": False},
                {"day": 4, "topics": ["Clone Graph"], "completed": False},
                {"day": 5, "topics": ["Course Schedule"], "completed": False},
            ]},
            {"week": 4, "theme": "Dynamic Programming", "days": [
                {"day": 1, "topics": ["Climbing Stairs", "Fibonacci"], "completed": False},
                {"day": 2, "topics": ["House Robber", "Coin Change"], "completed": False},
                {"day": 3, "topics": ["Longest Common Subsequence"], "completed": False},
                {"day": 4, "topics": ["Knapsack 0/1"], "completed": False},
                {"day": 5, "topics": ["Word Break", "Partition Equal Subset Sum"], "completed": False},
            ]},
        ]
    }
