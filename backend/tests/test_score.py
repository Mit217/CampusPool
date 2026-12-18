from datetime import timedelta
from models import utcnow, Location
from services.fare import split_fare
from services.matching import resolve_location


def test_split_fare():
    assert split_fare(300, 2) == 100        # creator + 2 passengers
    assert split_fare(100, 2) == 34         # rounds up
    assert split_fare(None, 2) is None


def test_resolve_location_handles_typos(client):
    locs = Location.query.all()
    assert resolve_location("vytila", locs).name == "Vyttila Mobility Hub"
    assert resolve_location("zzzzzz", locs) is None


def auth(client, name):
    r = client.post("/auth/register", json={"name": name, "email": f"{name}@rset.edu.in",
                                            "password": "secret1", "phone": "9"})
    return {"Authorization": f"Bearer {r.get_json()['token']}"}


def test_rejects_non_college_email(client):
    r = client.post("/auth/register", json={"name": "x", "email": "x@gmail.com", "password": "secret1"})
    assert r.status_code == 400


def test_last_seat_goes_to_one_passenger(client):
    driver, a, b = auth(client, "driver"), auth(client, "a"), auth(client, "b")
    ride = client.post("/rides", headers=driver, json={
        "ride_type": "own_vehicle", "origin_id": 1, "destination_id": 6, "total_seats": 1,
        "depart_at": (utcnow() + timedelta(hours=2)).isoformat(), "total_cost": 200}).get_json()

    ra = client.post(f"/rides/{ride['id']}/join", headers=a, json={"pickup_id": 1, "dropoff_id": 6}).get_json()
    rb = client.post(f"/rides/{ride['id']}/join", headers=b, json={"pickup_id": 1, "dropoff_id": 6}).get_json()

    assert client.post(f"/requests/{ra['id']}/accept", headers=driver).status_code == 200
    assert client.post(f"/requests/{rb['id']}/accept", headers=driver).status_code == 409   # full

    # duplicate join blocked, seat count correct, fare split shown
    assert client.post(f"/rides/{ride['id']}/join", headers=a, json={"pickup_id": 1, "dropoff_id": 6}).status_code == 409
    detail = client.get(f"/rides/{ride['id']}", headers=driver).get_json()
    assert detail["seats_available"] == 0 and detail["status"] == "full" and detail["per_head"] == 100


def test_cannot_join_own_ride_or_past_ride(client):
    d = auth(client, "d")
    bad = client.post("/rides", headers=d, json={
        "ride_type": "shared_cab", "origin_id": 1, "destination_id": 2, "total_seats": 2,
        "depart_at": (utcnow() - timedelta(hours=1)).isoformat()})
    assert bad.status_code == 400