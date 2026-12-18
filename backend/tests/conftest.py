import pytest
from app import create_app
from models import db
from seed import seed_locations


@pytest.fixture
def client():
    app = create_app({"SQLALCHEMY_DATABASE_URI": "sqlite://", "TESTING": True,
                      "ALLOWED_EMAIL_DOMAIN": "rset.edu.in"})
    with app.app_context():
        db.drop_all()
        db.create_all()
        seed_locations()
        yield app.test_client()