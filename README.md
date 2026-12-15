# DocSy

DocSy is a document question-answering and risk-analysis project.

## Setup

1. Create and activate a Python virtual environment.
2. Install dependencies with `pip install -r requirements.txt`.
3. Copy `.env.example` to `.env` and add your API key.
4. Add public sample PDFs to `data/samples/` and personal documents to the
   ignored `data/private/` directory.

## Run

```bash
streamlit run app.py
```

Implementation modules and evaluation workflows are scaffolded under `src/`
and `eval/`.
