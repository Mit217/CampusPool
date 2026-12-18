from flask import Blueprint
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db, Notification

bp = Blueprint("notifications", __name__)


@bp.get("/notifications")
@jwt_required()
def list_notifications():
    uid = int(get_jwt_identity())
    items = Notification.query.filter_by(user_id=uid).order_by(Notification.created_at.desc()).limit(30).all()
    return {"unread": sum(1 for n in items if not n.is_read), "items": [n.to_dict() for n in items]}


@bp.post("/notifications/read")
@jwt_required()
def mark_read():
    uid = int(get_jwt_identity())
    Notification.query.filter_by(user_id=uid, is_read=False).update({"is_read": True})
    db.session.commit()
    return {"ok": True}