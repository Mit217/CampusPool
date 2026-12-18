from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import CheckConstraint, UniqueConstraint

db = SQLAlchemy()


def utcnow():
    """Naive UTC datetime (consistent everywhere in the app)."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(128), nullable=False)
    phone = db.Column(db.String(20))
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)


class Location(db.Model):
    __tablename__ = "locations"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)
    aliases = db.Column(db.JSON, default=list, nullable=False)
    lat = db.Column(db.Float, nullable=False)
    lng = db.Column(db.Float, nullable=False)

    def to_dict(self):
        return {"id": self.id, "name": self.name, "lat": self.lat, "lng": self.lng}


class Ride(db.Model):
    __tablename__ = "rides"
    id = db.Column(db.Integer, primary_key=True)
    creator_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    ride_type = db.Column(db.String(20), nullable=False)          # own_vehicle | shared_cab
    origin_id = db.Column(db.Integer, db.ForeignKey("locations.id"), nullable=False)
    destination_id = db.Column(db.Integer, db.ForeignKey("locations.id"), nullable=False)
    depart_at = db.Column(db.DateTime, nullable=False, index=True)
    total_seats = db.Column(db.Integer, nullable=False)           # seats for passengers (excl. creator)
    seats_available = db.Column(db.Integer, nullable=False)
    total_cost = db.Column(db.Numeric(8, 2))                      # fuel estimate or actual cab fare
    status = db.Column(db.String(20), default="open", nullable=False, index=True)  # open|full|cancelled
    notes = db.Column(db.String(300))
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    creator = db.relationship("User")
    origin = db.relationship("Location", foreign_keys=[origin_id])
    destination = db.relationship("Location", foreign_keys=[destination_id])

    __table_args__ = (
        CheckConstraint("seats_available >= 0", name="ck_seats_nonneg"),
        CheckConstraint("seats_available <= total_seats", name="ck_seats_max"),
        CheckConstraint("total_seats >= 1", name="ck_total_seats_pos"),
        CheckConstraint("origin_id <> destination_id", name="ck_diff_locations"),
    )


class JoinRequest(db.Model):
    __tablename__ = "join_requests"
    id = db.Column(db.Integer, primary_key=True)
    ride_id = db.Column(db.Integer, db.ForeignKey("rides.id"), nullable=False, index=True)
    passenger_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    pickup_id = db.Column(db.Integer, db.ForeignKey("locations.id"), nullable=False)
    dropoff_id = db.Column(db.Integer, db.ForeignKey("locations.id"), nullable=False)
    status = db.Column(db.String(20), default="pending", nullable=False)  # pending|accepted|rejected|cancelled
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    ride = db.relationship("Ride")
    passenger = db.relationship("User")
    pickup = db.relationship("Location", foreign_keys=[pickup_id])
    dropoff = db.relationship("Location", foreign_keys=[dropoff_id])

    __table_args__ = (UniqueConstraint("ride_id", "passenger_id", name="uq_ride_passenger"),)


class Notification(db.Model):
    __tablename__ = "notifications"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    message = db.Column(db.String(300), nullable=False)
    is_read = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    def to_dict(self):
        return {"id": self.id, "message": self.message, "is_read": self.is_read,
                "created_at": self.created_at.isoformat() + "Z"}