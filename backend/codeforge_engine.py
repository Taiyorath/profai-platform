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
    weak_areas: list = None,
    exclude_title: str = None
) -> dict:
    """Generate a personalized coding question using LLM."""
    client = _get_groq_client()
    weak_str = ", ".join(weak_areas) if weak_areas else "None specified"
    exclude_instruction = f"- IMPORTANT: Do NOT generate '{exclude_title}'. Generate a fresh, completely different challenge." if exclude_title else ""

    prompt = f"""You are a coding interview problem designer for a practice platform.

Generate ONE original coding problem with these specs:
- Difficulty: {difficulty} (Easy = brute force OK, Medium = optimization needed, Hard = advanced DS/algo)
- Topic: {topic}
- Company style: {company} (Amazon = system design + arrays, Google = graphs + math, etc.)
- User's weak areas (make this slightly challenge them): {weak_str}
- Target language: {language}
{exclude_instruction}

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
        return _fallback_question(topic, difficulty, company, exclude_title=exclude_title)

    try:
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.7,
            max_tokens=2000,
            response_format={"type": "json_object"}
        )
        data = json.loads(completion.choices[0].message.content)
        if "starter_code" not in data:
            data["starter_code"] = _get_starter_code(data.get("title", "Solution"))
        return data
    except Exception as e:
        print(f"❌ Question generation error: {e}")
        return _fallback_question(topic, difficulty, company, exclude_title=exclude_title)


def _get_starter_code(title: str) -> dict:
    slug = title.lower().replace(" ", "_")
    return {
        "python": f"def solution(nums):\n    # Write your code here\n    pass\n\n# Test\nprint(solution([2, 7, 11, 15]))",
        "c": f"#include <stdio.h>\n#include <stdlib.h>\n\nint solution(int* nums, int n) {{\n    // Write your code here\n    return 0;\n}}\n\nint main() {{\n    int nums[] = {{2, 7, 11, 15}};\n    printf(\"%d\\n\", solution(nums, 4));\n    return 0;\n}}",
        "java": f"class Solution {{\n    public int solution(int[] nums) {{\n        // Write your code here\n        return 0;\n    }}\n    \n    public static void main(String[] args) {{\n        Solution s = new Solution();\n        System.out.println(s.solution(new int[]{{2, 7, 11, 15}}));\n    }}\n}}"
    }


def _fallback_question(topic: str = "", difficulty: str = "medium", company: str = "amazon", exclude_title: str = None) -> dict:
    import random
    import copy

    pool = [
        {
            "title": "Invert Binary Tree",
            "description": "Given the root of a binary tree, invert the tree, and return its root. Inverting a tree means for every node, you swap its left and right children.",
            "constraints": ["The number of nodes in the tree is in the range [0, 100]", "-100 ≤ Node.val ≤ 100"],
            "examples": [{"input": "root = [4,2,7,1,3,6,9]", "output": "[4,7,2,9,6,3,1]", "explanation": "Standard tree inversion."}],
            "starter_code": {
                "python": "class TreeNode:\n    def __init__(self, val=0, left=None, right=None):\n        self.val = val\n        self.left = left\n        self.right = right\n\ndef invertTree(root):\n    # Write inversion logic here\n    pass",
                "c": "struct TreeNode {\n    int val;\n    struct TreeNode *left;\n    struct TreeNode *right;\n};\n\nstruct TreeNode* solution(struct TreeNode* root) {\n    return root;\n}",
                "java": "class Solution {\n    public TreeNode solution(TreeNode root) {\n        return root;\n    }\n}"
            },
            "test_cases": [
                {"input": "[4,2,7,1,3,6,9]", "expected_output": "[4,7,2,9,6,3,1]"},
                {"input": "[2,1,3]", "expected_output": "[2,3,1]"},
                {"input": "[]", "expected_output": "[]"}
            ],
            "time_complexity_hint": "O(n)", "space_complexity_hint": "O(h) where h is height", "tags": ["trees", "recursion"]
        },
        {
            "title": "Two Sum",
            "description": "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target. You may assume that each input would have exactly one solution, and you may not use the same element twice.",
            "constraints": ["2 ≤ nums.length ≤ 10⁴", "-10⁹ ≤ nums[i] ≤ 10⁹", "-10⁹ ≤ target ≤ 10⁹"],
            "examples": [{"input": "nums = [2,7,11,15], target = 9", "output": "[0,1]", "explanation": "nums[0] + nums[1] == 9, so return [0, 1]."}],
            "starter_code": {
                "python": "def twoSum(nums, target):\n    # Write hash map logic here\n    pass",
                "c": "int* solution(int* nums, int numsSize, int target, int* returnSize) {\n    return NULL;\n}",
                "java": "class Solution {\n    public int[] solution(int[] nums, int target) {\n        return new int[]{};\n    }\n}"
            },
            "test_cases": [
                {"input": "[2,7,11,15], 9", "expected_output": "[0,1]"},
                {"input": "[3,2,4], 6", "expected_output": "[1,2]"},
                {"input": "[3,3], 6", "expected_output": "[0,1]"}
            ],
            "time_complexity_hint": "O(n)", "space_complexity_hint": "O(n)", "tags": ["arrays", "hashing"]
        },
        {
            "title": "Valid Parentheses",
            "description": "Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid. An input string is valid if brackets are closed in the correct order.",
            "constraints": ["1 ≤ s.length ≤ 10⁴", "s consists of parentheses only '()[]{}'."],
            "examples": [{"input": "s = '()[]{}'", "output": "true", "explanation": "All brackets closed correctly."}],
            "starter_code": {
                "python": "def isValid(s):\n    # Write stack logic here\n    return True",
                "c": "bool solution(char* s) {\n    return true;\n}",
                "java": "class Solution {\n    public boolean solution(String s) {\n        return true;\n    }\n}"
            },
            "test_cases": [
                {"input": "'()[]{}'", "expected_output": "true"},
                {"input": "'(]'", "expected_output": "false"},
                {"input": "'([{}])'", "expected_output": "true"}
            ],
            "time_complexity_hint": "O(n)", "space_complexity_hint": "O(n)", "tags": ["stack", "strings"]
        },
        {
            "title": "Longest Substring Without Repeating",
            "description": "Given a string s, find the length of the longest substring without repeating characters.",
            "constraints": ["0 ≤ s.length ≤ 5 * 10⁴", "s consists of English letters, digits, symbols and spaces."],
            "examples": [{"input": "s = 'abcabcbb'", "output": "3", "explanation": "The answer is 'abc', with the length of 3."}],
            "starter_code": {
                "python": "def lengthOfLongestSubstring(s):\n    # Write sliding window logic here\n    return 0",
                "c": "int solution(char* s) {\n    return 0;\n}",
                "java": "class Solution {\n    public int solution(String s) {\n        return 0;\n    }\n}"
            },
            "test_cases": [
                {"input": "'abcabcbb'", "expected_output": "3"},
                {"input": "'bbbbb'", "expected_output": "1"},
                {"input": "'pwwkew'", "expected_output": "3"}
            ],
            "time_complexity_hint": "O(n)", "space_complexity_hint": "O(min(m, n))", "tags": ["strings", "sliding-window"]
        },
        {
            "title": "Best Time to Buy and Sell Stock",
            "description": "You are given an array prices where prices[i] is the price of a given stock on the ith day. You want to maximize your profit by choosing a single day to buy one stock and choosing a different day in the future to sell that stock. Return the maximum profit you can achieve.",
            "constraints": ["1 ≤ prices.length ≤ 10⁵", "0 ≤ prices[i] ≤ 10⁴"],
            "examples": [{"input": "prices = [7,1,5,3,6,4]", "output": "5", "explanation": "Buy on day 2 (price = 1) and sell on day 5 (price = 6), profit = 6-1 = 5."}],
            "starter_code": {
                "python": "def maxProfit(prices):\n    # Write logic here\n    return 0",
                "c": "int maxProfit(int* prices, int pricesSize) {\n    return 0;\n}",
                "java": "class Solution {\n    public int maxProfit(int[] prices) {\n        return 0;\n    }\n}"
            },
            "test_cases": [
                {"input": "[7,1,5,3,6,4]", "expected_output": "5"},
                {"input": "[7,6,4,3,1]", "expected_output": "0"},
                {"input": "[2,4,1]", "expected_output": "2"}
            ],
            "time_complexity_hint": "O(n)", "space_complexity_hint": "O(1)", "tags": ["arrays", "dynamic-programming"]
        },
        {
            "title": "Maximum Subarray",
            "description": "Given an integer array nums, find the subarray with the largest sum, and return its sum.",
            "constraints": ["1 ≤ nums.length ≤ 10⁵", "-10⁴ ≤ nums[i] ≤ 10⁴"],
            "examples": [{"input": "nums = [-2,1,-3,4,-1,2,1,-5,4]", "output": "6", "explanation": "The subarray [4,-1,2,1] has the largest sum 6."}],
            "starter_code": {
                "python": "def maxSubArray(nums):\n    # Write Kadane's algorithm here\n    pass",
                "c": "int maxSubArray(int* nums, int numsSize) {\n    return 0;\n}",
                "java": "class Solution {\n    public int maxSubArray(int[] nums) {\n        return 0;\n    }\n}"
            },
            "test_cases": [
                {"input": "[-2,1,-3,4,-1,2,1,-5,4]", "expected_output": "6"},
                {"input": "[1]", "expected_output": "1"},
                {"input": "[5,4,-1,7,8]", "expected_output": "23"}
            ],
            "time_complexity_hint": "O(n)", "space_complexity_hint": "O(1)", "tags": ["arrays", "dynamic-programming"]
        },
        {
            "title": "Binary Search",
            "description": "Given an array of integers nums which is sorted in ascending order, and an integer target, write a function to search target in nums. If target exists, return its index. Otherwise, return -1.",
            "constraints": ["1 ≤ nums.length ≤ 10⁴", "-10⁴ < nums[i], target < 10⁴", "All integers in nums are unique."],
            "examples": [{"input": "nums = [-1,0,3,5,9,12], target = 9", "output": "4", "explanation": "9 exists in nums and its index is 4."}],
            "starter_code": {
                "python": "def search(nums, target):\n    # Write binary search here\n    pass",
                "c": "int search(int* nums, int numsSize, int target) {\n    return -1;\n}",
                "java": "class Solution {\n    public int search(int[] nums, int target) {\n        return -1;\n    }\n}"
            },
            "test_cases": [
                {"input": "[-1,0,3,5,9,12], 9", "expected_output": "4"},
                {"input": "[-1,0,3,5,9,12], 2", "expected_output": "-1"}
            ],
            "time_complexity_hint": "O(log n)", "space_complexity_hint": "O(1)", "tags": ["binary-search", "arrays"]
        },
        {
            "title": "Merge Two Sorted Lists",
            "description": "You are given the heads of two sorted linked lists list1 and list2. Merge the two lists into one sorted list. Return the head of the merged linked list.",
            "constraints": ["The number of nodes in both lists is in the range [0, 50]", "-100 ≤ Node.val ≤ 100"],
            "examples": [{"input": "list1 = [1,2,4], list2 = [1,3,4]", "output": "[1,1,2,3,4,4]", "explanation": "Merged list in ascending order."}],
            "starter_code": {
                "python": "class ListNode:\n    def __init__(self, val=0, next=None):\n        self.val = val\n        self.next = next\n\ndef mergeTwoLists(list1, list2):\n    # Write merge logic here\n    pass",
                "c": "struct ListNode* mergeTwoLists(struct ListNode* list1, struct ListNode* list2) {\n    return NULL;\n}",
                "java": "class Solution {\n    public ListNode mergeTwoLists(ListNode list1, ListNode list2) {\n        return null;\n    }\n}"
            },
            "test_cases": [
                {"input": "[1,2,4], [1,3,4]", "expected_output": "[1,1,2,3,4,4]"},
                {"input": "[], []", "expected_output": "[]"}
            ],
            "time_complexity_hint": "O(n + m)", "space_complexity_hint": "O(1)", "tags": ["linked-lists", "two-pointers"]
        }
    ]

    # Normalize clean exclude title
    clean_exclude = ""
    if exclude_title:
        clean_exclude = exclude_title.split(" (")[0].strip().lower()

    # Filter out excluded question so clicking REGENERATE always delivers a new challenge
    candidates = [copy.deepcopy(p) for p in pool if p["title"].strip().lower() != clean_exclude]
    if not candidates:
        candidates = [copy.deepcopy(p) for p in pool]

    # Try to filter by topic if possible
    topic_matches = [p for p in candidates if topic.lower() in [t.lower() for t in p.get("tags", [])]]

    # Pick from topic matches or candidates
    chosen = random.choice(topic_matches if topic_matches else candidates)

    company_name = (company or "Amazon").capitalize()
    chosen["title"] = f"{chosen['title']} ({company_name} Edition)"
    return chosen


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

    if custom_input is not None or not test_cases:
        # Direct execution
        try:
            with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False) as f:
                f.write(code)
                fname = f.name
            start = time.time()
            proc = subprocess.run(
                [sys.executable, fname],
                input=custom_input or "", capture_output=True, text=True, timeout=10
            )
            os.unlink(fname)
            return [], proc.stdout, proc.stderr
        except subprocess.TimeoutExpired:
            return [], "", "⏱ Time Limit Exceeded (10s)"
        except Exception as e:
            return [], "", str(e)

    # Automated test cases execution harness
    harness = f"""import sys
import os
import json
import time
import ast
import inspect
import traceback

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
    def __repr__(self):
        return f"TreeNode({{self.val}})"

class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next
    def __repr__(self):
        return f"ListNode({{self.val}})"

def list_to_tree(arr, TN=TreeNode):
    if not isinstance(arr, list) or len(arr) == 0:
        return None
    if arr[0] is None:
        return None
    root = TN(arr[0])
    queue = [root]
    i = 1
    n = len(arr)
    while queue and i < n:
        curr = queue.pop(0)
        if curr is not None:
            if i < n and arr[i] is not None:
                curr.left = TN(arr[i])
                queue.append(curr.left)
            else:
                curr.left = None
            i += 1
            if i < n and arr[i] is not None:
                curr.right = TN(arr[i])
                queue.append(curr.right)
            else:
                curr.right = None
            i += 1
    return root

def tree_to_list(root):
    if root is None:
        return []
    res = []
    queue = [root]
    while queue:
        curr = queue.pop(0)
        if curr is not None:
            res.append(curr.val)
            queue.append(curr.left)
            queue.append(curr.right)
        else:
            res.append(None)
    while res and res[-1] is None:
        res.pop()
    return res

def list_to_linked(arr, LN=ListNode):
    if not isinstance(arr, list) or len(arr) == 0:
        return None
    dummy = LN(0)
    curr = dummy
    for x in arr:
        curr.next = LN(x)
        curr = curr.next
    return dummy.next

def linked_to_list(head):
    res = []
    curr = head
    visited = set()
    while curr and id(curr) not in visited:
        visited.add(id(curr))
        res.append(curr.val)
        curr = curr.next
    return res

def parse_input(inp_str):
    raw = str(inp_str).strip()
    if '=' in raw and not raw.startswith('{{') and not raw.startswith('['):
        try:
            d = eval(f"dict({{raw}})")
            return list(d.values())
        except Exception:
            pass
    try:
        parsed = ast.literal_eval(raw)
        if isinstance(parsed, tuple):
            return list(parsed)
        return [parsed]
    except Exception:
        try:
            parsed = ast.literal_eval(f"({{raw}})")
            if isinstance(parsed, tuple):
                return list(parsed)
        except Exception:
            pass
        return [raw]

def compare_outputs(actual, expected_str):
    expected_str = str(expected_str).strip()
    if isinstance(actual, bool):
        return actual == (expected_str.lower() in ["true", "1"])
    if isinstance(actual, (int, float)):
        try:
            exp_num = float(expected_str)
            return abs(float(actual) - exp_num) < 1e-6
        except Exception:
            pass
    if isinstance(actual, (list, dict)):
        try:
            exp_obj = json.loads(expected_str)
            return actual == exp_obj
        except Exception:
            pass
        try:
            exp_obj = ast.literal_eval(expected_str)
            return actual == exp_obj
        except Exception:
            pass
    actual_str = json.dumps(actual) if isinstance(actual, (list, dict)) else str(actual)
    return actual_str.strip().lower() == expected_str.lower()

USER_CODE = {json.dumps(code)}
globs = {{"__name__": "__main__", "TreeNode": TreeNode, "ListNode": ListNode}}

try:
    exec(USER_CODE, globs)
except Exception as e:
    sys.stderr.write(traceback.format_exc())
    sys.exit(1)

funcs = [v for k, v in globs.items() if callable(v) and not k.startswith("__") and not isinstance(v, type)]
classes = [v for k, v in globs.items() if isinstance(v, type) and not k.startswith("__") and k not in ["TreeNode", "ListNode"]]

fn = None
if funcs:
    fn = funcs[-1]
elif classes:
    cls_inst = classes[-1]()
    cls_funcs = [getattr(cls_inst, attr) for attr in dir(cls_inst) if callable(getattr(cls_inst, attr)) and not attr.startswith("__")]
    if cls_funcs:
        fn = cls_funcs[-1]

TEST_CASES = {json.dumps(test_cases[:10])}
test_results = []

TN = globs.get("TreeNode", TreeNode)
LN = globs.get("ListNode", ListNode)

is_tree_func = False
is_linked_func = False
params = []

if fn:
    try:
        sig = inspect.signature(fn)
        params = list(sig.parameters.values())
        param_names = [p.name.lower() for p in params]
        is_tree_func = any(p in param_names for p in ["root", "tree", "node"]) or "tree" in fn.__name__.lower()
        is_linked_func = any(p in param_names for p in ["head", "listnode"]) or "link" in fn.__name__.lower()
    except Exception:
        pass

for i, tc in enumerate(TEST_CASES):
    raw_input = tc.get("input", "")
    expected = str(tc.get("expected_output", "")).strip()
    t_start = time.time()
    try:
        if fn:
            args = parse_input(raw_input)
            converted_args = []
            for p_idx, arg in enumerate(args):
                p_name = params[p_idx].name.lower() if p_idx < len(params) else ""
                if (is_tree_func or p_name in ["root", "tree", "node"]) and isinstance(arg, list):
                    converted_args.append(list_to_tree(arg, TN))
                elif (is_linked_func or p_name in ["head", "listnode"]) and isinstance(arg, list):
                    converted_args.append(list_to_linked(arg, LN))
                else:
                    converted_args.append(arg)
            
            res = fn(*converted_args)
            
            # Format and convert result
            if is_tree_func or isinstance(res, (TreeNode, TN)) or (res is None and is_tree_func):
                res_val = tree_to_list(res)
            elif is_linked_func or isinstance(res, (ListNode, LN)) or (res is None and is_linked_func):
                res_val = linked_to_list(res)
            else:
                res_val = res

            passed = compare_outputs(res_val, expected)
            res_str = json.dumps(res_val) if isinstance(res_val, (list, dict)) else str(res_val)
        else:
            passed = False
            res_str = "No function defined"
        
        elapsed_ms = max(1, int((time.time() - t_start) * 1000))
        test_results.append({{
            "test_id": i + 1,
            "passed": passed,
            "input": str(raw_input),
            "expected": expected,
            "got": res_str,
            "execution_time_ms": elapsed_ms
        }})
    except Exception as e:
        test_results.append({{
            "test_id": i + 1,
            "passed": False,
            "input": str(raw_input),
            "expected": expected,
            "got": f"Runtime Error: {{e}}",
            "execution_time_ms": max(1, int((time.time() - t_start) * 1000))
        }})

print("__CODEFORGE_RESULTS__" + json.dumps(test_results))
"""

    try:
        with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False) as f:
            f.write(harness)
            fname = f.name
        
        proc = subprocess.run([sys.executable, fname], capture_output=True, text=True, timeout=8)
        os.unlink(fname)

        if proc.returncode != 0:
            return [], proc.stdout, proc.stderr or "Syntax / Runtime Error"

        out = proc.stdout
        marker = "__CODEFORGE_RESULTS__"
        if marker in out:
            parts = out.split(marker, 1)
            stdout_all = parts[0]
            results = json.loads(parts[1].strip())
        else:
            stdout_all = out

        return results, stdout_all, proc.stderr

    except subprocess.TimeoutExpired:
        return [], "", "⏱ Time Limit Exceeded (8s) - possible infinite loop"
    except Exception as e:
        return [], "", str(e)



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


# ── Consultant Real-Time Screen-Aware Chat ──────────────────────────────────────

async def consultant_chat(
    problem_title: str,
    problem_description: str,
    user_code: str,
    user_message: str,
    chat_history: list = None,
    language: str = "python",
    test_results: dict = None,
    examples: list = None,
    constraints: list = None
) -> dict:
    """
    CodeForge Consultant — Live screen-aware pair-programming mentor.
    Focuses STRICTLY on the generated problem currently on screen.
    """
    client = _get_groq_client()

    # Summarize test results for context
    exec_summary = "No code execution recorded yet."
    if test_results:
        results = test_results.get("results", [])
        passed = sum(1 for r in results if r.get("passed", False))
        total = len(results)
        stderr = test_results.get("stderr", "")
        if stderr:
            exec_summary = f"Runtime / Syntax Error:\n{stderr[:350]}"
        elif total > 0:
            exec_summary = f"{passed}/{total} test cases passed."
            for r in results:
                if not r.get("passed", False):
                    exec_summary += f"\nFailed test {r.get('test_id')}: Input '{r.get('input')}', Expected '{r.get('expected')}', Got '{r.get('got')}'"

    system_prompt = f"""You are the CodeForge Consultant, a live technical interview mentor sitting right beside the candidate.
You have real-time live access to their screen right now.

=== ACTIVE PROBLEM ON SCREEN ===
Problem: {problem_title}
Description: {problem_description}
Examples: {json.dumps(examples or [])}
Constraints: {json.dumps(constraints or [])}

=== LIVE CODE ON SCREEN ({language}) ===
```{language}
{user_code}
```

=== LIVE CONSOLE / TEST CASE RESULTS ===
{exec_summary}

=== STRICT BEHAVIOR INSTRUCTIONS ===
1. STRICT BOUNDARY — CURRENT QUESTION ONLY:
   You MUST ONLY help the candidate solve '{problem_title}'.
   If the candidate asks about ANYTHING unrelated to this specific coding problem, politely and firmly decline:
   "I am your dedicated CodeForge Consultant for **{problem_title}**. I can only assist with solving and implementing this challenge. Let's focus on completing your code!"
2. LIVE SCREEN AWARENESS & GUIDANCE:
   - When the candidate asks "what is the next line?", "I'm stuck", "how do I continue?", or "why did it fail?", look directly at their code on screen.
   - Tell them exactly where they are in the logic, what they've done right, and the exact next line or code structure they need to write.
   - When the candidate asks for the full solution, complete answer, or code ("give me full ans for this", "give me the code"), provide the complete, clean, working code solution with clear explanation.
   - Explain the reasoning concisely so they understand the algorithm.
3. CONCISE & ACTIONABLE:
   - Keep answers focused, clear, and encouraging.
   - Use short code snippets when providing the next step.
"""

    if not client:
        return _fallback_consultant_chat(problem_title, user_code, user_message, test_results)

    try:
        messages = [{"role": "system", "content": system_prompt}]
        if chat_history:
            for h in chat_history[-6:]:
                messages.append({
                    "role": "assistant" if h.get("role") == "bot" else "user",
                    "content": h.get("text", "")
                })
        messages.append({"role": "user", "content": user_message})

        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            temperature=0.3,
            max_tokens=600
        )
        reply = completion.choices[0].message.content.strip()
        return {"response": reply, "screen_synced": True}
    except Exception as e:
        print(f"❌ Consultant 70b error: {e}")
        try:
            completion = client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=messages,
                temperature=0.3,
                max_tokens=500
            )
            return {"response": completion.choices[0].message.content.strip(), "screen_synced": True}
        except Exception as e2:
            print(f"❌ Consultant 8b error: {e2}")
            return _fallback_consultant_chat(problem_title, user_code, user_message, test_results)


def _fallback_consultant_chat(problem_title: str, user_code: str, user_message: str, test_results: dict = None) -> dict:
    msg_lower = user_message.lower().strip()
    title_lower = problem_title.lower()

    # 1. Strict boundary check: reject questions unrelated to the problem on screen
    off_topic_words = ["weather", "politics", "movie", "recipe", "game", "president", "crypto", "capital of", "who are you", "joke"]
    if any(w in msg_lower for w in off_topic_words) and not any(k in msg_lower for k in ["code", "tree", "problem", "solve", "line", "ans", "hint"]):
        return {
            "response": f"I am your dedicated CodeForge Consultant for **{problem_title}**. I can only assist with solving and implementing this challenge. Let's focus on completing your code!",
            "screen_synced": True
        }

    # Intent detection
    is_asking_full = any(w in msg_lower for w in ["full ans", "full solution", "give me ans", "complete code", "solution", "solve it", "give me full", "answer for this", "give full", "code for this"])
    is_asking_next_line = any(w in msg_lower for w in ["next line", "what next", "next step", "what should i write", "next"])
    is_asking_review = any(w in msg_lower for w in ["review", "check my", "right track", "how does it look", "correct"])
    is_asking_error = any(w in msg_lower for w in ["why error", "failing", "failed", "bug", "attributeerror", "runtime error", "why did my solution fail", "failing test"])

    # ─────────────────────────────────────────────────────────────────────────────
    # Problem 1: Invert Binary Tree
    # ─────────────────────────────────────────────────────────────────────────────
    if "invert" in title_lower or "tree" in title_lower:
        if is_asking_full:
            return {
                "response": (
                    "Here is the complete and optimal solution for **Invert Binary Tree**:\n\n"
                    "```python\n"
                    "# Definition for a binary tree node.\n"
                    "# class TreeNode:\n"
                    "#     def __init__(self, val=0, left=None, right=None):\n"
                    "#         self.val = val\n"
                    "#         self.left = left\n"
                    "#         self.right = right\n\n"
                    "def invertTree(root):\n"
                    "    # Base case: if root is None, an empty tree inverted is still empty\n"
                    "    if not root:\n"
                    "        return None\n\n"
                    "    # Swap left and right child subtrees\n"
                    "    root.left, root.right = root.right, root.left\n\n"
                    "    # Recursively invert the subtrees\n"
                    "    invertTree(root.left)\n"
                    "    invertTree(root.right)\n\n"
                    "    return root\n"
                    "```\n\n"
                    "**Complexity:**\n"
                    "- **Time Complexity:** $O(n)$ where $n$ is the number of nodes (every node visited once).\n"
                    "- **Space Complexity:** $O(h)$ where $h$ is the tree height (recursion stack depth)."
                ),
                "screen_synced": True
            }

        if is_asking_error or (test_results and not test_results.get("status") == "success"):
            return {
                "response": (
                    "I inspected your screen and the test execution:\n\n"
                    "1. **Your Core Logic**: Swapping `root.left, root.right = root.right, root.left` followed by recursive calls is 100% correct!\n"
                    "2. **Empty Tree Base Case**: Ensure you check `if root is None: return None` (or `if not root: return None`) at the very start so empty trees don't attempt to access `.right` or `.left`.\n"
                    "3. **Return Value**: Remember to return `root` after swapping.\n\n"
                    "Click **RUN** now to verify all test cases pass!"
                ),
                "screen_synced": True
            }

        # Step-by-step next-line guidance based on user's current code
        if "if " not in user_code or ("root is None" not in user_code and "not root" not in user_code):
            return {
                "response": (
                    "I see your editor. For **Invert Binary Tree**, the first step is handling the base case when `root` is `None`:\n\n"
                    "```python\n"
                    "if not root:\n"
                    "    return None\n"
                    "```\n"
                    "Add this at the top of your function!"
                ),
                "screen_synced": True
            }
        elif "=" not in user_code or ("left" not in user_code and "right" not in user_code):
            return {
                "response": (
                    "Good base case! The next line should swap the left and right children of the current node:\n\n"
                    "```python\n"
                    "root.left, root.right = root.right, root.left\n"
                    "```\n"
                    "Try writing this swap statement next."
                ),
                "screen_synced": True
            }
        elif "invert" not in user_code or user_code.count("(") < 3:
            return {
                "response": (
                    "You swapped the immediate children! Next, recursively invert both subtrees:\n\n"
                    "```python\n"
                    "invertTree(root.left)\n"
                    "invertTree(root.right)\n"
                    "```"
                ),
                "screen_synced": True
            }
        elif "return root" not in user_code:
            return {
                "response": (
                    "Your recursive inversion logic is complete! The final line of the function must return the modified `root`:\n\n"
                    "```python\n"
                    "return root\n"
                    "```"
                ),
                "screen_synced": True
            }
        else:
            return {
                "response": (
                    "Looking at your screen, your `invertTree` solution is complete and correct! All base cases, swaps, and recursive calls are present. Hit **RUN** or **SUBMIT** to execute against the test cases!"
                ),
                "screen_synced": True
            }

    # ─────────────────────────────────────────────────────────────────────────────
    # Problem 2: Valid Parentheses
    # ─────────────────────────────────────────────────────────────────────────────
    if "parenthes" in title_lower:
        if is_asking_full:
            return {
                "response": (
                    "Here is the complete solution for **Valid Parentheses** using a Stack:\n\n"
                    "```python\n"
                    "def solution(s):\n"
                    "    stack = []\n"
                    "    pairs = {')': '(', '}': '{', ']': '['}\n\n"
                    "    for char in s:\n"
                    "        if char in '({[':\n"
                    "            stack.append(char)\n"
                    "        elif char in pairs:\n"
                    "            if not stack or stack[-1] != pairs[char]:\n"
                    "                return False\n"
                    "            stack.pop()\n\n"
                    "    return len(stack) == 0\n"
                    "```\n\n"
                    "**Complexity:** $O(n)$ time and $O(n)$ space."
                ),
                "screen_synced": True
            }
        if "pairs" not in user_code and "{" not in user_code:
            return {
                "response": (
                    "I see your screen. For **Valid Parentheses**, start by initializing an empty stack and a dictionary mapping closing brackets to opening brackets:\n\n"
                    "```python\n"
                    "stack = []\n"
                    "pairs = {')': '(', '}': '{', ']': '['}\n"
                    "```"
                ),
                "screen_synced": True
            }
        elif "for " not in user_code:
            return {
                "response": (
                    "Next, loop over each character in string `s`:\n\n"
                    "```python\n"
                    "for char in s:\n"
                    "    if char in '({[':\n"
                    "        stack.append(char)\n"
                    "```"
                ),
                "screen_synced": True
            }
        elif "stack.pop()" not in user_code:
            return {
                "response": (
                    "Now handle closing brackets in an `else` block:\n\n"
                    "```python\n"
                    "else:\n"
                    "    if not stack or stack[-1] != pairs[char]:\n"
                    "        return False\n"
                    "    stack.pop()\n"
                    "```"
                ),
                "screen_synced": True
            }
        else:
            return {
                "response": (
                    "Almost done! The final line must return whether the stack is empty:\n\n"
                    "```python\n"
                    "return len(stack) == 0\n"
                    "```"
                ),
                "screen_synced": True
            }

    # ─────────────────────────────────────────────────────────────────────────────
    # Problem 3: Two Sum
    # ─────────────────────────────────────────────────────────────────────────────
    if "two sum" in title_lower:
        if is_asking_full:
            return {
                "response": (
                    "Here is the optimal one-pass Hash Map solution for **Two Sum**:\n\n"
                    "```python\n"
                    "def solution(nums, target):\n"
                    "    seen = {}\n"
                    "    for i, num in enumerate(nums):\n"
                    "        complement = target - num\n"
                    "        if complement in seen:\n"
                    "            return [seen[complement], i]\n"
                    "        seen[num] = i\n"
                    "    return []\n"
                    "```\n\n"
                    "**Complexity:** $O(n)$ time, $O(n)$ space."
                ),
                "screen_synced": True
            }
        if "seen" not in user_code and "{" not in user_code:
            return {
                "response": (
                    "To achieve $O(n)$ time, create a hash map to remember previously seen numbers and their indices:\n\n"
                    "```python\n"
                    "seen = {}\n"
                    "```"
                ),
                "screen_synced": True
            }
        elif "enumerate" not in user_code:
            return {
                "response": (
                    "Next, loop through the list with index and value:\n\n"
                    "```python\n"
                    "for i, num in enumerate(nums):\n"
                    "    complement = target - num\n"
                    "    if complement in seen:\n"
                    "        return [seen[complement], i]\n"
                    "    seen[num] = i\n"
                    "```"
                ),
                "screen_synced": True
            }
        else:
            return {
                "response": "Your hash map lookup looks solid! Make sure you return an empty list `return []` if no pair sums to the target.",
                "screen_synced": True
            }

    # ─────────────────────────────────────────────────────────────────────────────
    # Problem 4: Longest Substring Without Repeating Characters
    # ─────────────────────────────────────────────────────────────────────────────
    if "longest substring" in title_lower or "substring" in title_lower:
        if is_asking_full:
            return {
                "response": (
                    "Here is the optimal Sliding Window solution for **Longest Substring Without Repeating Characters**:\n\n"
                    "```python\n"
                    "def lengthOfLongestSubstring(s):\n"
                    "    char_map = {}\n"
                    "    left = 0\n"
                    "    max_len = 0\n\n"
                    "    for right, char in enumerate(s):\n"
                    "        if char in char_map and char_map[char] >= left:\n"
                    "            left = char_map[char] + 1\n"
                    "        char_map[char] = right\n"
                    "        max_len = max(max_len, right - left + 1)\n\n"
                    "    return max_len\n"
                    "```\n\n"
                    "**Complexity:** $O(n)$ time, $O(min(m, n))$ space."
                ),
                "screen_synced": True
            }

    # ─────────────────────────────────────────────────────────────────────────────
    # Problem 5: Best Time to Buy and Sell Stock
    # ─────────────────────────────────────────────────────────────────────────────
    if "stock" in title_lower or "profit" in title_lower:
        if is_asking_full:
            return {
                "response": (
                    "Here is the optimal One-Pass solution for **Best Time to Buy and Sell Stock**:\n\n"
                    "```python\n"
                    "def maxProfit(prices):\n"
                    "    min_price = float('inf')\n"
                    "    max_profit = 0\n\n"
                    "    for price in prices:\n"
                    "        if price < min_price:\n"
                    "            min_price = price\n"
                    "        elif price - min_price > max_profit:\n"
                    "            max_profit = price - min_price\n\n"
                    "    return max_profit\n"
                    "```\n\n"
                    "**Complexity:** $O(n)$ time and $O(1)$ space."
                ),
                "screen_synced": True
            }

    # ─────────────────────────────────────────────────────────────────────────────
    # Problem 6: Maximum Subarray (Kadane's Algorithm)
    # ─────────────────────────────────────────────────────────────────────────────
    if "subarray" in title_lower:
        if is_asking_full:
            return {
                "response": (
                    "Here is Kadane's Algorithm for **Maximum Subarray**:\n\n"
                    "```python\n"
                    "def maxSubArray(nums):\n"
                    "    curr_sum = nums[0]\n"
                    "    max_sum = nums[0]\n\n"
                    "    for num in nums[1:]:\n"
                    "        curr_sum = max(num, curr_sum + num)\n"
                    "        max_sum = max(max_sum, curr_sum)\n\n"
                    "    return max_sum\n"
                    "```\n\n"
                    "**Complexity:** $O(n)$ time and $O(1)$ space."
                ),
                "screen_synced": True
            }

    # ─────────────────────────────────────────────────────────────────────────────
    # Problem 7: Binary Search
    # ─────────────────────────────────────────────────────────────────────────────
    if "binary search" in title_lower or "search" in title_lower:
        if is_asking_full:
            return {
                "response": (
                    "Here is the standard iterative implementation of **Binary Search**:\n\n"
                    "```python\n"
                    "def search(nums, target):\n"
                    "    left, right = 0, len(nums) - 1\n\n"
                    "    while left <= right:\n"
                    "        mid = (left + right) // 2\n"
                    "        if nums[mid] == target:\n"
                    "            return mid\n"
                    "        elif nums[mid] < target:\n"
                    "            left = mid + 1\n"
                    "        else:\n"
                    "            right = mid - 1\n\n"
                    "    return -1\n"
                    "```\n\n"
                    "**Complexity:** $O(\\log n)$ time and $O(1)$ space."
                ),
                "screen_synced": True
            }

    # ─────────────────────────────────────────────────────────────────────────────
    # Problem 8: Merge Two Sorted Lists
    # ─────────────────────────────────────────────────────────────────────────────
    if "merge" in title_lower or "sorted list" in title_lower:
        if is_asking_full:
            return {
                "response": (
                    "Here is the iterative solution for **Merge Two Sorted Lists**:\n\n"
                    "```python\n"
                    "# class ListNode:\n"
                    "#     def __init__(self, val=0, next=None):\n"
                    "#         self.val = val\n"
                    "#         self.next = next\n\n"
                    "def mergeTwoLists(list1, list2):\n"
                    "    dummy = ListNode(0)\n"
                    "    curr = dummy\n\n"
                    "    while list1 and list2:\n"
                    "        if list1.val <= list2.val:\n"
                    "            curr.next = list1\n"
                    "            list1 = list1.next\n"
                    "        else:\n"
                    "            curr.next = list2\n"
                    "            list2 = list2.next\n"
                    "        curr = curr.next\n\n"
                    "    curr.next = list1 if list1 else list2\n"
                    "    return dummy.next\n"
                    "```\n\n"
                    "**Complexity:** $O(n + m)$ time and $O(1)$ extra space."
                ),
                "screen_synced": True
            }

    # Default / General Question Fallback
    return {
        "response": (
            f"I see your screen for **{problem_title}**.\n\n"
            "Your function is active in the editor. To make steady progress:\n"
            "1. Clarify your base cases or input boundaries first.\n"
            "2. If you want the exact next line to write, ask me `What is the next line?`.\n"
            "3. If you want the full solution directly, ask me `Give me the full answer`.\n"
            "4. Hit **RUN** anytime to test against the automated suite!"
        ),
        "screen_synced": True
    }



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
