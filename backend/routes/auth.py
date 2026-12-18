import bcrypt
from flask import Blueprint, request, current_app
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from models import db, User
from utils import err

bp = Blueprint("auth", __name__, url_prefix="/auth")


def user_dict(u):
    return {"id": u.id, "name": u.name, "email": u.email, "phone": u.phone}


@bp.post("/register")
def register():
    d = request.get_json(silent=True) or {}
    name = (d.get("name") or "").strip()
    email = (d.get("email") or "").strip().lower()
    password = d.get("password") or ""
    phone = (d.get("phone") or "").strip()

    if not name or not email or not password:
        return err("Name, email and password are required")
    domain = current_app.config["ALLOWED_EMAIL_DOMAIN"]
    if not email.endswith("@" + domain):
        return err(f"Please use your college email (@{domain})")
    if len(password) < 6:
        return err("Password must be at least 6 characters")
    if User.query.filter_by(email=email).first():
        return err("An account with this email already exists", 409)

    pw = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    user = User(name=name, email=email, password_hash=pw, phone=phone)
    db.session.add(user)
    db.session.commit()
    return {"token": create_access_token(identity=str(user.id)), "user": user_dict(user)}, 201


@bp.post("/login")
def login():
    d = request.get_json(silent=True) or {}
    email = (d.get("email") or "").strip().lower()
    user = User.query.filter_by(email=email).first()
    if not user or not bcrypt.checkpw((d.get("password") or "").encode(), user.password_hash.encode()):
        return err("Invalid email or password", 401)
    return {"token": create_access_token(identity=str(user.id)), "user": user_dict(user)}


@bp.get("/me")
@jwt_required()
def me():
    return user_dict(db.session.get(User, int(get_jwt_identity())))