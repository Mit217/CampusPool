from datetime import timedelta
from decimal import Decimal, InvalidOperation
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import select
from models import db, Ride, Location, JoinRequest, utcnow
from services.fare import split_fare
from services.matching import resolve_location
from utils import err, parse_dt, notify
from utils import err, parse_dt, notify, has_conflict

bp = Blueprint("rides", __name__)
RIDE_TYPES = ("own_vehicle", "shared_cab")


def ride_to_dict(r, viewer_id=None):
    accepted = r.total_seats - r.seats_available
    my_req = None
    if viewer_id:
        my_req = JoinRequest.query.filter_by(ride_id=r.id, passenger_id=viewer_id).first()
    # Phone numbers only visible to the driver and accepted passengers
    show_phone = viewer_id == r.creator_id or (my_req is not None and my_req.status == "accepted")
    return {
        "id": r.id,
        "ride_type": r.ride_type,
        "origin": r.origin.to_dict(),
        "destination": r.destination.to_dict(),
        "depart_at": r.depart_at.isoformat() + "Z",
        "total_seats": r.total_seats,
        "seats_available": r.seats_available,
        "total_cost": float(r.total_cost) if r.total_cost is not None else None,
        "per_head": split_fare(r.total_cost, accepted),
        "per_head": split_fare(r.total_cost, accepted),
        "per_head_if_join": split_fare(r.total_cost, accepted + 1) if r.seats_available > 0 else None,
        "status": r.status,
        "notes": r.notes,
        "creator": {"id": r.creator.id, "name": r.creator.name,
                    "phone": r.creator.phone if show_phone else None},
        "is_mine": viewer_id == r.creator_id,
        "my_request": {"id": my_req.id, "status": my_req.status} if my_req else None,
    }


def parse_cost(value):
    if value in (None, ""):
        return None
    try:
        cost = Decimal(str(value))
    except InvalidOperation:
        raise ValueError("Cost must be a number")
    if cost < 0 or cost > 100000:
        raise ValueError("Cost must be between 0 and 100000")
    return cost


@bp.get("/locations")
def locations():
    return [l.to_dict() for l in Location.query.order_by(Location.name).all()]


@bp.post("/rides")
@jwt_required()
def create_ride():
    uid = int(get_jwt_identity())
    d = request.get_json(silent=True) or {}

    if d.get("ride_type") not in RIDE_TYPES:
        return err("ride_type must be own_vehicle or shared_cab")
    try:
        origin_id, dest_id = int(d.get("origin_id")), int(d.get("destination_id"))
        seats = int(d.get("total_seats"))
        depart_at = parse_dt(d.get("depart_at"))
        cost = parse_cost(d.get("total_cost"))
    except (TypeError, ValueError, AttributeError) as e:
        return err(str(e) if isinstance(e, ValueError) and "Cost" in str(e)
                   else "Please fill in all fields correctly")

    if origin_id == dest_id:
        return err("Origin and destination must be different")
    if not (1 <= seats <= 6):
        return err("Seats must be between 1 and 6")
    if depart_at <= utcnow():
        return err("Departure time must be in the future")
    if not db.session.get(Location, origin_id) or not db.session.get(Location, dest_id):
        return err("Unknown location")
    if has_conflict(uid, depart_at):
        return err("You already have a ride around this time", 409)

    ride = Ride(creator_id=uid, ride_type=d["ride_type"], origin_id=origin_id,
                destination_id=dest_id, depart_at=depart_at, total_seats=seats,
                seats_available=seats, total_cost=cost,
                notes=(d.get("notes") or "")[:300] or None)
    db.session.add(ride)
    db.session.commit()
    return ride_to_dict(ride, uid), 201


@bp.get("/rides")
@jwt_required()
def search_rides():
    uid = int(get_jwt_identity())
    q = Ride.query.filter(Ride.status == "open", Ride.seats_available > 0,
                          Ride.depart_at > utcnow())      # expired rides auto-hidden

    origin = request.args.get("origin", type=int)
    dest = request.args.get("destination", type=int)
    if origin:
        q = q.filter(Ride.origin_id == origin)
    if dest:
        q = q.filter(Ride.destination_id == dest)

    text = request.args.get("q")                          # free-text destination search
    if text:
        loc = resolve_location(text, Location.query.all())
        if not loc:
            return []
        q = q.filter(Ride.destination_id == loc.id)

    t = request.args.get("time")                          # +/- 1 hour window
    if t:
        try:
            target = parse_dt(t)
        except ValueError:
            return err("Invalid time")
        q = q.filter(Ride.depart_at.between(target - timedelta(hours=1), target + timedelta(hours=1)))

    min_seats = request.args.get("min_seats", type=int)
    if min_seats:
        q = q.filter(Ride.seats_available >= min_seats)

    return [ride_to_dict(r, uid) for r in q.order_by(Ride.depart_at).limit(50).all()]


@bp.get("/rides/<int:ride_id>")
@jwt_required()
def get_ride(ride_id):
    ride = db.session.get(Ride, ride_id)
    if not ride:
        return err("Ride not found", 404)
    return ride_to_dict(ride, int(get_jwt_identity()))


@bp.patch("/rides/<int:ride_id>/cost")
@jwt_required()
def set_cost(ride_id):
    """Creator enters the actual cab fare (or fuel estimate) -> per-head updates."""
    uid = int(get_jwt_identity())
    ride = db.session.get(Ride, ride_id)
    if not ride:
        return err("Ride not found", 404)
    if ride.creator_id != uid:
        return err("Only the ride creator can set the cost", 403)
    if ride.status == "cancelled":
        return err("Ride is cancelled", 409)
    try:
        cost = parse_cost((request.get_json(silent=True) or {}).get("total_cost"))
    except ValueError as e:
        return err(str(e))
    if cost is None:
        return err("total_cost is required")
    ride.total_cost = cost
    for jr in JoinRequest.query.filter_by(ride_id=ride.id, status="accepted"):
        notify(jr.passenger_id, f"Fare updated for your ride: ₹{ride_to_dict(ride)['per_head']} per person")
    db.session.commit()
    return ride_to_dict(ride, uid)


@bp.post("/rides/<int:ride_id>/cancel")
@jwt_required()
def cancel_ride(ride_id):
    uid = int(get_jwt_identity())
    ride = db.session.execute(select(Ride).where(Ride.id == ride_id).with_for_update()).scalar_one_or_none()
    if not ride:
        return err("Ride not found", 404)
    if ride.creator_id != uid:
        return err("Only the ride creator can cancel", 403)
    if ride.status == "cancelled":
        return err("Already cancelled", 409)

    ride.status = "cancelled"
    for jr in JoinRequest.query.filter(JoinRequest.ride_id == ride.id,
                                       JoinRequest.status.in_(("pending", "accepted"))):
        jr.status = "cancelled"
        notify(jr.passenger_id, f"The ride to {ride.destination.name} was cancelled by the driver")
    db.session.commit()
    return {"ok": True}


@bp.get("/my/rides")
@jwt_required()
def my_rides():
    uid = int(get_jwt_identity())
    created = Ride.query.filter_by(creator_id=uid).order_by(Ride.depart_at.desc()).all()
    joined = (db.session.query(JoinRequest).filter_by(passenger_id=uid)
              .order_by(JoinRequest.created_at.desc()).all())
    return {
        "created": [ride_to_dict(r, uid) for r in created],
        "joined": [{"request_id": j.id, "status": j.status,
                    "pickup": j.pickup.name, "dropoff": j.dropoff.name,
                    "ride": ride_to_dict(j.ride, uid)} for j in joined],
    }