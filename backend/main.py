from fastapi import FastAPI

app = FastAPI(title="Portal Event dan Open Recruitment UKM")


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}
