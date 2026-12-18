from datetime import datetime, timezone
from models import db, Notification


def err(message, code=400):
    return {"error": message}, code


def parse_dt(value):
    """Parse an ISO string (with or without timezone) into naive UTC."""
    dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if dt.tzinfo:
        dt = dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


def notify(user_id, message):
    db.session.add(Notification(user_id=user_id, message=message))
    