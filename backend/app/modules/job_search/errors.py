from app.core.errors import AppError


class SearchInProgress(AppError):
    status_code = 409
    code = "SEARCH_IN_PROGRESS"


class SourceUnavailable(AppError):
    status_code = 502
    code = "SOURCE_UNAVAILABLE"
