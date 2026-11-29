import enum


class JobSource(str, enum.Enum):
    GREENHOUSE = "GREENHOUSE"
    LEVER = "LEVER"
    ASHBY = "ASHBY"
    LINKEDIN = "LINKEDIN"
    GUPY = "GUPY"
    INDEED = "INDEED"
    CATHO = "CATHO"
    INFOJOBS = "INFOJOBS"
    VAGAS_COM = "VAGAS_COM"
    PANDAPE = "PANDAPE"
    WORKDAY = "WORKDAY"
    MANUAL = "MANUAL"
    OTHER = "OTHER"


class WorkModel(str, enum.Enum):
    REMOTE = "REMOTE"
    HYBRID = "HYBRID"
    ONSITE = "ONSITE"
    UNKNOWN = "UNKNOWN"


class ApplicationStatus(str, enum.Enum):
    DISCOVERED = "DISCOVERED"
    SHORTLISTED = "SHORTLISTED"
    PREPARING = "PREPARING"
    READY_TO_APPLY = "READY_TO_APPLY"
    APPLIED = "APPLIED"
    IN_REVIEW = "IN_REVIEW"
    INTERVIEW = "INTERVIEW"
    TEST = "TEST"
    OFFER = "OFFER"
    REJECTED = "REJECTED"
    WITHDRAWN = "WITHDRAWN"


class Seniority(str, enum.Enum):
    JUNIOR = "JUNIOR"
    MID = "MID"
    SENIOR = "SENIOR"
    STAFF = "STAFF"
    LEAD = "LEAD"
    DIRECTOR = "DIRECTOR"
    EXECUTIVE = "EXECUTIVE"


class DocumentKind(str, enum.Enum):
    RESUME = "RESUME"
    COVER_LETTER = "COVER_LETTER"
    OTHER = "OTHER"
