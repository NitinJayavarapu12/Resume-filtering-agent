import json
import asyncio
from typing import List, Dict
import anthropic

client = anthropic.Anthropic()

MAX_RESUME_CHARS = 2500
MAX_JD_CHARS = 3000


def _build_prompt(jd_text: str, resumes: List[Dict]) -> str:
    resume_blocks = ""
    for i, r in enumerate(resumes, 1):
        truncated = r["text"][:MAX_RESUME_CHARS]
        resume_blocks += f"\n\n--- RESUME {i}: {r['filename']} ---\n{truncated}"

    return f"""You are a senior technical recruiter. Carefully evaluate each resume against the job description below.

JOB DESCRIPTION:
{jd_text[:MAX_JD_CHARS]}

RESUMES:
{resume_blocks}

For every resume, extract and score:
1. Candidate's full name (look in header/contact section)
2. Phone number (look for digits in contact section, or return "N/A")
3. Skills that directly match the JD requirements
4. Previous work experience summary (company names, job titles, duration if visible)
5. Final match score (0–100) based on:
   - Skills alignment: 40%
   - Work experience relevance: 35%
   - Education: 15%
   - Overall profile strength: 10%
6. Tier: "Strong Match" (score ≥ 80), "Good Match" (60–79), "Partial Match" (below 60)
7. Reasoning: 2–3 sentences explaining the score

Return ONLY a valid JSON array — no markdown, no extra text — using this exact structure:
[
  {{
    "filename": "exact_filename.pdf",
    "name": "Full Name",
    "phone": "phone or N/A",
    "matched_skills": ["skill1", "skill2", "skill3"],
    "work_experience": "Concise summary of work history",
    "score": 85,
    "tier": "Strong Match",
    "reasoning": "Explanation here."
  }}
]

Sort results by score descending. Return ONLY the JSON array."""


def _parse_response(text: str, resumes: List[Dict]) -> List[Dict]:
    """Parse Claude's JSON response, with fallback on failure."""
    clean = text.strip()
    # Strip markdown code fences if present
    if clean.startswith("```"):
        parts = clean.split("```")
        clean = parts[1] if len(parts) > 1 else clean
        if clean.lower().startswith("json"):
            clean = clean[4:]
    clean = clean.strip()

    try:
        results = json.loads(clean)
        # Attach original keyword scores
        for result in results:
            for r in resumes:
                if r["filename"] == result.get("filename"):
                    result["keyword_score"] = r.get("keyword_score", 0)
                    break
        return results
    except (json.JSONDecodeError, ValueError):
        # Fallback: return basic results without AI scoring
        return [
            {
                "filename": r["filename"],
                "name": "N/A",
                "phone": "N/A",
                "matched_skills": [],
                "work_experience": "Manual review required",
                "score": r.get("keyword_score", 0),
                "tier": "Partial Match",
                "reasoning": "AI re-ranking failed — keyword score used.",
                "keyword_score": r.get("keyword_score", 0),
            }
            for r in resumes
        ]


async def claude_rerank(jd_text: str, resumes: List[Dict]) -> List[Dict]:
    """Phase 2: Use Claude to intelligently re-rank filtered resumes."""
    prompt = _build_prompt(jd_text, resumes)

    loop = asyncio.get_event_loop()

    def call_api():
        response = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=4096,
            messages=[{"role": "user", "content": prompt}],
        )
        return response.content[0].text

    response_text = await loop.run_in_executor(None, call_api)
    return _parse_response(response_text, resumes)