import os
from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from models import db

jwt = JWTManager()


def create_app(config=None):
    app = Flask(__name__)
    db_url = os.getenv("DATABASE_URL", "sqlite:///campuspool.db")
    # Force the psycopg2 driver (newer SQLAlchemy defaults to psycopg v3)
    if db_url.startswith("postgres://"):
        db_url = db_url.replace("postgres://", "postgresql+psycopg2://", 1)
    elif db_url.startswith("postgresql://"):
        db_url = db_url.replace("postgresql://", "postgresql+psycopg2://", 1)
    app.config.update(
        SQLALCHEMY_DATABASE_URI=db_url,
        JWT_SECRET_KEY=os.getenv("JWT_SECRET_KEY", "dev-secret-change-me"),
        JWT_ACCESS_TOKEN_EXPIRES=60 * 60 * 24 * 3,   # 3 days, comfortable for a demo
        ALLOWED_EMAIL_DOMAIN=os.getenv("ALLOWED_EMAIL_DOMAIN", "rset.edu.in"),  # confirm real domain
    )
    if config:
        app.config.update(config)

    db.init_app(app)
    jwt.init_app(app)
    CORS(app)

    from routes.auth import bp as auth_bp
    from routes.rides import bp as rides_bp
    from routes.requests import bp as requests_bp
    from routes.notifications import bp as notif_bp
    for bp in (auth_bp, rides_bp, requests_bp, notif_bp):
        app.register_blueprint(bp)

    @app.get("/health")
    def health():
        return {"status": "ok"}

    @app.errorhandler(404)
    def not_found(_):
        return {"error": "Not found"}, 404

    @app.errorhandler(500)
    def server_error(_):
        db.session.rollback()
        return {"error": "Something went wrong. Please try again."}, 500

    with app.app_context():
        db.create_all()
    return app


if __name__ == "__main__":
    create_app().run(debug=True, port=5000)