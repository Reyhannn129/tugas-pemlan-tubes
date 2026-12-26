class AppError(Exception):
    """Base application error with a safe public message."""

    status_code = 500
    error_code = "internal_error"

    def __init__(self, message: str = "An internal error occurred") -> None:
        super().__init__(message)
        self.message = message


class RequestValidationError(AppError):
    status_code = 422
    error_code = "validation_error"


class AuthenticationError(AppError):
    status_code = 401
    error_code = "authentication_error"


class AuthorizationError(AppError):
    status_code = 403
    error_code = "authorization_error"


class ResourceNotFoundError(AppError):
    status_code = 404
    error_code = "not_found"


class DuplicateRegistrationError(AppError):
    status_code = 409
    error_code = "duplicate_registration"


class DeadlinePassedError(AppError):
    status_code = 409
    error_code = "deadline_passed"


class QuotaFullError(AppError):
    status_code = 409
    error_code = "quota_full"


class InvalidStatusTransitionError(AppError):
    status_code = 409
    error_code = "invalid_status_transition"


class SystemFailureError(AppError):
    status_code = 500
    error_code = "system_failure"
