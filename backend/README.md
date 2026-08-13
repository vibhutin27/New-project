# Backend

## Run

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -e .
uvicorn app.main:app --reload
```

## Current scope

- FastAPI API scaffold
- In-memory job store
- Mock CrewAI pipeline runner
- Progress categories for fonts, images, components, layout, and other

