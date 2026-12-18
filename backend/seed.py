from datetime import timedelta
import bcrypt
from app import create_app
from models import db, Location, User, Ride, utcnow

LOCATIONS = [
    ("RSET Main Entrance", ["rset", "college gate", "main gate"], 9.9975, 76.3573),
    ("Boys Hostel", ["hostel", "boys hostel rset"], 9.9990, 76.3580),
    ("Assumption", ["assumption junction", "assumption bus stop"], 9.9950, 76.3600),
    ("Daya Bhavan", ["daya", "daya bhavan hostel"], 9.9930, 76.3590),
    ("Thrippunithura Railway Station", ["tripunithura", "thrippunithura station", "tpra"], 9.9435, 76.3510),
    ("Vyttila Mobility Hub", ["vytilla", "vyttila", "vyttila hub", "mobility hub"], 9.9684, 76.3199),
    ("Ernakulam North Railway Station", ["ern", "ernakulam north", "north station"], 9.9929, 76.2909),
    ("Ernakulam South Railway Station", ["ers", "ernakulam south", "south station", "ernakulam junction"], 9.9690, 76.2910),
    ("Aluva Railway Station", ["aluva", "alwaye"], 10.1076, 76.3505),
]


def seed_locations():
    for name, aliases, lat, lng in LOCATIONS:
        if not Location.query.filter_by(name=name).first():
            db.session.add(Location(name=name, aliases=aliases, lat=lat, lng=lng))
    db.session.commit()


def _user(name, email, phone):
    pw = bcrypt.hashpw(b"demo123", bcrypt.gensalt()).decode()
    u = User(name=name, email=email, password_hash=pw, phone=phone)
    db.session.add(u)
    return u


def seed_demo():
    """Wipes everything and recreates demo data. Run before every demo."""
    db.drop_all()
    db.create_all()
    seed_locations()
    rahul = _user("Rahul", "rahul@rset.edu.in", "9000000001")
    anjali = _user("Anjali", "anjali@rset.edu.in", "9000000002")
    _user("Meera", "meera@rset.edu.in", "9000000003")
    db.session.commit()

    loc = {l.name: l.id for l in Location.query.all()}
    now = utcnow()
    db.session.add_all([
        Ride(creator_id=rahul.id, ride_type="own_vehicle", origin_id=loc["RSET Main Entrance"],
             destination_id=loc["Vyttila Mobility Hub"], depart_at=now + timedelta(hours=3),
             total_seats=3, seats_available=3, total_cost=240, notes="Swift, leaving from main gate"),
        Ride(creator_id=anjali.id, ride_type="shared_cab", origin_id=loc["RSET Main Entrance"],
             destination_id=loc["Ernakulam North Railway Station"], depart_at=now + timedelta(hours=5),
             total_seats=2, seats_available=2, total_cost=None, notes="Booking an Uber, fare after booking"),
    ])
    db.session.commit()
    print("Demo data ready. Login: rahul@rset.edu.in / demo123")


if __name__ == "__main__":
    with create_app().app_context():
        seed_demo()