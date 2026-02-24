import uuid
from datetime import datetime, timezone
from enum import Enum as PyEnum

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


def new_uuid():
    return str(uuid.uuid4())


# ── Enums ──────────────────────────────────────────────
class Department(str, PyEnum):
    MANAGEMENT = "관리부"
    PRODUCTION = "생산기술"
    MANUFACTURING = "생산부"
    QUALITY = "품질보증"


class Role(str, PyEnum):
    ADMIN = "admin"
    MANAGER = "manager"
    MEMBER = "member"


class MenuType(str, PyEnum):
    MANUAL = "MANUAL"
    DRAWING = "DRAWING"


class EventType(str, PyEnum):
    CONSTRUCTION = "CONSTRUCTION"
    MAINTENANCE = "MAINTENANCE"
    LEAVE = "LEAVE"


class EventStatus(str, PyEnum):
    SCHEDULED = "SCHEDULED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


class MaintenanceStatus(str, PyEnum):
    SCHEDULED = "SCHEDULED"
    COMPLETED = "COMPLETED"


class ImprovementStatus(str, PyEnum):
    PLANNED = "PLANNED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


class RepairStatus(str, PyEnum):
    REPORTED = "REPORTED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"


# ── User ───────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True, default=new_uuid)
    email = Column(String, unique=True, nullable=False, index=True)
    username = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)

    display_name = Column(String)
    department = Column(String, default=Department.PRODUCTION.value)
    role = Column(String, default=Role.MEMBER.value)
    avatar_url = Column(String)
    is_active = Column(Boolean, default=True)

    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)


# ── Document Management (4.1, 4.2) ────────────────────
class Category(Base):
    __tablename__ = "categories"
    id = Column(String, primary_key=True, default=new_uuid)
    name = Column(String, nullable=False)
    parent_id = Column(String, ForeignKey("categories.id"), nullable=True)
    menu_type = Column(String, nullable=False)  # MANUAL / DRAWING
    order = Column(Integer, default=0)

    parent = relationship("Category", remote_side="Category.id", backref="children")
    documents = relationship("Document", back_populates="category")


class Document(Base):
    __tablename__ = "documents"
    id = Column(String, primary_key=True, default=new_uuid)
    title = Column(String, nullable=False, index=True)
    category_id = Column(String, ForeignKey("categories.id"), nullable=True)
    author_id = Column(String, ForeignKey("users.id"), nullable=False)
    content = Column(Text)
    version = Column(String, default="1.0")
    tags = Column(String)  # comma-separated
    menu_type = Column(String, nullable=False)  # MANUAL / DRAWING

    created_at = Column(DateTime, default=utcnow, index=True)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    category = relationship("Category", back_populates="documents")
    author = relationship("User")
    attachments = relationship(
        "Attachment", back_populates="document", cascade="all,delete-orphan"
    )


class Attachment(Base):
    __tablename__ = "attachments"
    id = Column(String, primary_key=True, default=new_uuid)
    document_id = Column(String, ForeignKey("documents.id"), index=True)
    filename = Column(String, nullable=False)
    original_name = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    file_size = Column(Integer)
    mime_type = Column(String)

    created_at = Column(DateTime, default=utcnow)

    document = relationship("Document", back_populates="attachments")


# ── Schedule (4.3, 4.4) ───────────────────────────────
class ScheduleEvent(Base):
    __tablename__ = "schedule_events"
    id = Column(String, primary_key=True, default=new_uuid)
    title = Column(String, nullable=False)
    event_type = Column(String, nullable=False)  # CONSTRUCTION / MAINTENANCE / LEAVE
    start_date = Column(String, nullable=False)  # YYYY-MM-DD
    end_date = Column(String, nullable=False)
    status = Column(String, default=EventStatus.SCHEDULED.value)
    assignee_id = Column(String, ForeignKey("users.id"), nullable=True)
    color = Column(String, default="#3B82F6")
    description = Column(Text)
    created_by = Column(String, ForeignKey("users.id"), nullable=False)

    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    assignee = relationship("User", foreign_keys=[assignee_id])
    creator = relationship("User", foreign_keys=[created_by])

    __table_args__ = (
        Index("ix_schedule_dates", "start_date", "end_date"),
    )


class ConstructionSchedule(Base):
    __tablename__ = "construction_schedules"
    id = Column(String, primary_key=True, default=new_uuid)
    event_id = Column(String, ForeignKey("schedule_events.id"), nullable=False)
    project_name = Column(String, nullable=False)
    contractor = Column(String)
    location = Column(String)
    line = Column(String)
    progress_pct = Column(Integer, default=0)
    gantt_order = Column(Integer, default=0)

    event = relationship("ScheduleEvent")


# ── Maintenance (4.5) ─────────────────────────────────
class MaintenanceSchedule(Base):
    __tablename__ = "maintenance_schedules"
    id = Column(String, primary_key=True, default=new_uuid)
    event_id = Column(String, ForeignKey("schedule_events.id"), nullable=True)
    item_name = Column(String, nullable=False)
    equipment = Column(String)
    line = Column(String)
    scheduled_date = Column(String, nullable=False)  # YYYY-MM-DD
    completed_date = Column(String, nullable=True)
    status = Column(String, default=MaintenanceStatus.SCHEDULED.value)

    created_at = Column(DateTime, default=utcnow)

    event = relationship("ScheduleEvent")


# ── Leave (4.6) ───────────────────────────────────────
class LeaveRecord(Base):
    __tablename__ = "leave_records"
    id = Column(String, primary_key=True, default=new_uuid)
    event_id = Column(String, ForeignKey("schedule_events.id"), nullable=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    leave_type = Column(String, default="annual")  # annual, half, sick
    date = Column(String, nullable=False)  # YYYY-MM-DD
    total_annual_days = Column(Float, default=15.0)
    used_days = Column(Float, default=1.0)
    remaining_days = Column(Float, default=14.0)

    created_at = Column(DateTime, default=utcnow)

    user = relationship("User")
    event = relationship("ScheduleEvent")

    __table_args__ = (
        Index("ix_leave_user_date", "user_id", "date"),
    )


class LeaveConfig(Base):
    __tablename__ = "leave_configs"
    id = Column(String, primary_key=True, default=new_uuid)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    year = Column(Integer, nullable=False)
    total_annual_days = Column(Float, default=15.0)

    user = relationship("User")

    __table_args__ = (
        Index("ix_leave_config_user_year", "user_id", "year", unique=True),
    )


# ── Equipment Improvement (4.7) ───────────────────────
class EquipmentImprovement(Base):
    __tablename__ = "equipment_improvements"
    id = Column(String, primary_key=True, default=new_uuid)
    year = Column(Integer, nullable=False, index=True)
    title = Column(String, nullable=False)
    location = Column(String)
    line = Column(String)
    equipment = Column(String)
    target_date = Column(String)  # YYYY-MM-DD
    completion_date = Column(String, nullable=True)
    status = Column(String, default=ImprovementStatus.PLANNED.value)
    result = Column(Text)

    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)


# ── Repair Log (4.8) ──────────────────────────────────
class RepairLog(Base):
    __tablename__ = "repair_logs"
    id = Column(String, primary_key=True, default=new_uuid)
    year = Column(Integer, nullable=False, index=True)
    repair_date = Column(String, nullable=False)  # YYYY-MM-DD
    equipment = Column(String, nullable=False)
    line = Column(String)
    failure_description = Column(Text)
    cause = Column(Text)
    repair_content = Column(Text)
    downtime_hours = Column(Float, default=0)
    response_time_hours = Column(Float, default=0)
    repair_cost = Column(Float, default=0)
    repairer_id = Column(String, ForeignKey("users.id"), nullable=True)
    status = Column(String, default=RepairStatus.REPORTED.value)

    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    repairer = relationship("User")
