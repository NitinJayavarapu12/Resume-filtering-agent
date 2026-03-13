from pydantic import BaseModel
from typing import List, Optional, Any, Dict


class CandidateResult(BaseModel):
    filename: str
    name: str
    phone: str
    matched_skills: List[str]
    work_experience: str
    score: float
    tier: str
    reasoning: str
    keyword_score: Optional[float] = None


class JobStatus(BaseModel):
    status: str
    progress: int
    total: int
    current_file: str
    phase: str
    results: List[Dict[str, Any]]
    excel_path: Optional[str]
    error: Optional[str]
    filtered_folder: Optional[str]