from tests.conftest import register

base = {
    "name": "Yuki Shafa",
    "campus": "Universitas Gadjah Mada",
    "major": "Teknologi Informasi",
    "semester": 5,
}


def test_old_clients_still_save_and_get_defaults(client):
    headers = register(client)
    saved = client.put("/api/profile", headers=headers, json=base)
    assert saved.status_code == 200
    body = saved.json()
    assert body["phone"] == "" and body["birth_date"] is None and body["work_modes"] == []
    assert body["career_interest"] == "" and body["six_month_goal"] == ""


def test_figma_profile_fields_round_trip(client):
    headers = register(client)
    data = base | {
        "career_interest": "UI/UX Designer",
        "phone": "+62 812-1234-567",
        "birth_date": "2005-01-01",
        "location": "Yogyakarta",
        "job_type": "Internship",
        "industry": "Teknologi",
        "preferred_location": "Jakarta",
        "work_modes": ["Office", "Hybrid", "Office"],
    }
    assert client.put("/api/profile", headers=headers, json=data).status_code == 200
    got = client.get("/api/profile", headers=headers).json()
    assert got["work_modes"] == ["Office", "Hybrid"]
    assert got["birth_date"] == "2005-01-01" and got["phone"] == "+62 812-1234-567"
    assert got["preferred_location"] == "Jakarta" and got["career_interest"] == "UI/UX Designer"


def test_invalid_profile_values_are_rejected(client):
    headers = register(client)
    for bad in (
        {"phone": "telepon saya"},
        {"birth_date": "2999-01-01"},
        {"work_modes": ["Kantor"]},
    ):
        assert client.put("/api/profile", headers=headers, json=base | bad).status_code == 422
