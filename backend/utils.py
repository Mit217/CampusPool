from datetime import datetime, timedelta, timezone
from models import db, Notification, Ride, JoinRequest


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

def has_conflict(user_id, when, window_hours=1):
    """True if the user already offers or has joined a ride within the window around `when`."""
    lo, hi = when - timedelta(hours=window_hours), when + timedelta(hours=window_hours)
    offered = Ride.query.filter(
        Ride.creator_id == user_id, Ride.status != "cancelled",
        Ride.depart_at.between(lo, hi)).first()
    if offered:
        return True
    joined = (JoinRequest.query.join(Ride, JoinRequest.ride_id == Ride.id)
              .filter(JoinRequest.passenger_id == user_id,
                      JoinRequest.status.in_(("pending", "accepted")),
                      Ride.status != "cancelled",
                      Ride.depart_at.between(lo, hi)).first())
    return joined is not None