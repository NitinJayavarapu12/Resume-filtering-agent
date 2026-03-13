import asyncio
import json
import os
import tempfile
import uuid
from typing import Dict, Any

from fastapi import FastAPI, File, UploadFile, Form, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, FileResponse

from services.jd_parser import parse_jd
from services.resume_parser import get_pdf_files, parse_single_resume
from services.keyword_matcher import keyword_match
from services.claude_reranker import claude_rerank
from services.file_manager import copy_filtered_resumes
from services.excel_exporter import export_to_excel

app = FastAPI(title="Resume Screener API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory job store
jobs: Dict[str, Any] = {}


# ── Helper ────────────────────────────────────────────────────────────────────

def init_job() -> Dict:
    return {
        "status": "pending",
        "phase": "Initializing...",
        "progress": 0,
        "total": 0,
        "current_file": "",
        "results": [],
        "excel_path": None,
        "filtered_folder": None,
        "error": None,
    }


# ── Routes ────────────────────────────────────────────────────────────────────

@app.post("/api/screen")
async def screen_resumes(
    background_tasks: BackgroundTasks,
    jd_file: UploadFile = File(...),
    resume_folder: str = Form(...),
    min_score: float = Form(...),
):
    """Start a screening job. Returns a job_id for tracking progress."""
    job_id = str(uuid.uuid4())
    jobs[job_id] = init_job()

    # Save JD to temp file
    content = await jd_file.read()
    ext = os.path.splitext(jd_file.filename)[1]
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=ext)
    tmp.write(content)
    tmp.close()

    background_tasks.add_task(
        run_screening,
        job_id=job_id,
        jd_path=tmp.name,
        jd_filename=jd_file.filename,
        resume_folder=resume_folder.strip(),
        min_score=float(min_score),
    )

    return {"job_id": job_id}


@app.get("/api/progress/{job_id}")
async def stream_progress(job_id: str):
    """Server-Sent Events stream for live progress updates."""
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")

    async def event_generator():
        while True:
            job = jobs.get(job_id)
            if not job:
                break

            payload = {k: v for k, v in job.items() if k != "excel_path"}
            yield f"data: {json.dumps(payload)}\n\n"

            if job["status"] in ("complete", "error"):
                break

            await asyncio.sleep(0.4)

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@app.get("/api/results/{job_id}")
async def get_results(job_id: str):
    """Get final results for a completed job."""
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    job = jobs[job_id]
    return {
        "status": job["status"],
        "results": job["results"],
        "filtered_folder": job["filtered_folder"],
        "error": job["error"],
    }


@app.get("/api/download/{job_id}")
async def download_excel(job_id: str):
    """Download the generated Excel report."""
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")

    excel_path = jobs[job_id].get("excel_path")
    if not excel_path or not os.path.exists(excel_path):
        raise HTTPException(status_code=404, detail="Excel report not yet available")

    return FileResponse(
        excel_path,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        filename=os.path.basename(excel_path),
    )


# ── Background task ───────────────────────────────────────────────────────────

async def run_screening(
    job_id: str,
    jd_path: str,
    jd_filename: str,
    resume_folder: str,
    min_score: float,
):
    try:
        job = jobs[job_id]

        # Step 1: Parse JD
        job["status"] = "running"
        job["phase"] = "Parsing job description..."
        jd_text = parse_jd(jd_path)

        # Step 2: Get list of PDF files
        job["phase"] = "Scanning resume folder..."
        from services.resume_parser import get_pdf_files, parse_single_resume
        pdf_files = get_pdf_files(resume_folder)
        total = len(pdf_files)
        job["total"] = total

        if total == 0:
            job["status"] = "error"
            job["error"] = "No PDF resumes found in the specified folder."
            return

        # Step 3: Parse + keyword match each resume one by one (with live progress)
        job["phase"] = "Phase 1: Reading and scoring resumes..."
        scored = []
        loop = asyncio.get_event_loop()

        for i, filename in enumerate(pdf_files):
            job["progress"] = i + 1
            job["current_file"] = filename

            file_path = os.path.join(resume_folder, filename)

            # Run OCR/parsing in thread so it doesn't block SSE updates
            resume = await loop.run_in_executor(
                None, parse_single_resume, file_path, filename
            )

            if resume:
                resume["keyword_score"] = keyword_match(jd_text, resume["text"])
                print(f"[SCORED] {filename}: {resume['keyword_score']}%")
                scored.append(resume)

            await asyncio.sleep(0)  # yield to event loop for SSE

        # Filter by threshold
        passing = [r for r in scored if r["keyword_score"] >= min_score]
        passing.sort(key=lambda x: x["keyword_score"], reverse=True)

        if not passing:
            job["status"] = "complete"
            job["phase"] = f"Done — no resumes met the {min_score}% threshold."
            job["results"] = []
            return

        # Step 4: Claude re-ranking
        job["phase"] = f"Phase 2: Claude is re-ranking {len(passing)} resumes..."
        results = await claude_rerank(jd_text, passing)

        # Step 5: Copy filtered resumes
        job["phase"] = "Saving filtered resumes..."
        filtered_folder = copy_filtered_resumes(
            resume_folder, [r["filename"] for r in results]
        )
        job["filtered_folder"] = filtered_folder

        # Step 6: Generate Excel
        job["phase"] = "Generating Excel report..."
        excel_path = export_to_excel(results, jd_filename)

        job["results"] = results
        job["excel_path"] = excel_path
        job["status"] = "complete"
        job["phase"] = f"Done! {len(results)} candidates found."

    except Exception as e:
        jobs[job_id]["status"] = "error"
        jobs[job_id]["error"] = str(e)
        jobs[job_id]["phase"] = "Error occurred."

    finally:
        try:
            os.unlink(jd_path)
        except Exception:
            pass