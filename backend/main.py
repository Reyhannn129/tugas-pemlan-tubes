from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from backend.api.routes import router
from backend.audit_log import tracker
from backend.audit_log.middleware import AuditLogMiddleware
from backend.business_logic.exceptions import AppError

app = FastAPI(title="Portal Event dan Open Recruitment UKM")
app.add_middleware(AuditLogMiddleware, tracker=tracker)
app.include_router(router)


@app.exception_handler(AppError)
async def app_error_handler(_request: Request, exc: AppError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": exc.error_code, "message": exc.message},
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={"error": "validation_error", "message": "Request validation failed", "details": exc.errors()},
    )


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}
