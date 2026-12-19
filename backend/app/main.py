from fastapi import FastAPI

app = FastAPI(
    title="Walton Lift - Project and Tender Management API",
    version="0.1.0",
)


@app.get("/health", tags=["System"])
def health_check():
    """Simple check that the API server is running."""
    return {"status": "ok", "service": "walton-lift-api"}