from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import select
from models import db, Ride, JoinRequest, Location, User, utcnow
from utils import err, notify, has_conflict

bp = Blueprint("requests", __name__)


def locked_ride(ride_id):
    """Fetch a ride with a row lock so concurrent accepts/cancels serialise."""
    return db.session.execute(select(Ride).where(Ride.id == ride_id).with_for_update()).scalar_one_or_none()


@bp.post("/rides/<int:ride_id>/join")
@jwt_required()
def join(ride_id):
    uid = int(get_jwt_identity())
    d = request.get_json(silent=True) or {}
    ride = db.session.get(Ride, ride_id)
    if not ride:
        return err("Ride not found", 404)
    if ride.creator_id == uid:
        return err("You can't join your own ride")
    if ride.status != "open" or ride.seats_available < 1:
        return err("This ride is no longer available", 409)
    if ride.depart_at <= utcnow():
        return err("This ride has already departed", 409)
    if has_conflict(uid, ride.depart_at):
        return err("You already have a ride around this time", 409)
    try:
        pickup_id, dropoff_id = int(d.get("pickup_id")), int(d.get("dropoff_id"))
    except (TypeError, ValueError):
        return err("Pickup and drop-off are required")
    if pickup_id == dropoff_id:
        return err("Pickup and drop-off must be different")
    if not db.session.get(Location, pickup_id) or not db.session.get(Location, dropoff_id):
        return err("Unknown location")

    existing = JoinRequest.query.filter_by(ride_id=ride_id, passenger_id=uid).first()
    if existing and existing.status != "cancelled":
        return err("You have already requested this ride", 409)

    if existing:                                  # revive a request the passenger cancelled earlier
        existing.status, existing.pickup_id, existing.dropoff_id = "pending", pickup_id, dropoff_id
        jr = existing
    else:
        jr = JoinRequest(ride_id=ride_id, passenger_id=uid, pickup_id=pickup_id, dropoff_id=dropoff_id)
        db.session.add(jr)

    me = db.session.get(User, uid)
    notify(ride.creator_id, f"{me.name} wants to join your ride to {ride.destination.name}")
    db.session.commit()
    return {"id": jr.id, "status": jr.status}, 201


@bp.get("/rides/<int:ride_id>/requests")
@jwt_required()
def ride_requests(ride_id):
    uid = int(get_jwt_identity())
    ride = db.session.get(Ride, ride_id)
    if not ride:
        return err("Ride not found", 404)
    if ride.creator_id != uid:
        return err("Not your ride", 403)
    out = []
    for jr in JoinRequest.query.filter_by(ride_id=ride_id).order_by(JoinRequest.created_at):
        out.append({"id": jr.id, "status": jr.status,
                    "passenger": {"id": jr.passenger.id, "name": jr.passenger.name,
                                  "phone": jr.passenger.phone if jr.status == "accepted" else None},
                    "pickup": jr.pickup.name, "dropoff": jr.dropoff.name})
    return out


@bp.post("/requests/<int:req_id>/accept")
@jwt_required()
def accept(req_id):
    uid = int(get_jwt_identity())
    req = db.session.get(JoinRequest, req_id)
    if not req:
        return err("Request not found", 404)
    ride = locked_ride(req.ride_id)                   # lock BEFORE checking seats
    db.session.refresh(req)

    if ride.creator_id != uid:
        return err("Not your ride", 403)
    if ride.status == "cancelled":
        return err("Ride is cancelled", 409)
    if req.status != "pending":
        return err("This request was already handled", 409)
    if ride.seats_available < 1:
        return err("Ride is full", 409)

    req.status = "accepted"
    ride.seats_available -= 1
    if ride.seats_available == 0:
        ride.status = "full"
    notify(req.passenger_id, f"Your request to {ride.destination.name} was accepted 🎉")
    db.session.commit()
    return {"ok": True, "seats_available": ride.seats_available}


@bp.post("/requests/<int:req_id>/reject")
@jwt_required()
def reject(req_id):
    uid = int(get_jwt_identity())
    req = db.session.get(JoinRequest, req_id)
    if not req:
        return err("Request not found", 404)
    ride = req.ride
    if ride.creator_id != uid:
        return err("Not your ride", 403)
    if req.status != "pending":
        return err("This request was already handled", 409)
    req.status = "rejected"
    notify(req.passenger_id, f"Your request to {ride.destination.name} was declined")
    db.session.commit()
    return {"ok": True}


@bp.post("/requests/<int:req_id>/cancel")
@jwt_required()
def cancel(req_id):
    uid = int(get_jwt_identity())
    req = db.session.get(JoinRequest, req_id)
    if not req:
        return err("Request not found", 404)
    ride = locked_ride(req.ride_id)
    db.session.refresh(req)

    if req.passenger_id != uid:
        return err("Not your request", 403)
    if req.status not in ("pending", "accepted"):
        return err("This request can't be cancelled", 409)

    was_accepted = req.status == "accepted"
    req.status = "cancelled"
    if was_accepted:
        ride.seats_available += 1                     # release the seat
        if ride.status == "full":
            ride.status = "open"
        me = db.session.get(User, uid)
        notify(ride.creator_id, f"{me.name} cancelled their seat on your ride to {ride.destination.name}")
    db.session.commit()
    return {"ok": True}