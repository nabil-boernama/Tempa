from app.core.config import get_settings
from app.db import get_engine
from app.models import User
from tests.conftest import register


def test_report_resolution_audit_names_the_job(client):
    owner = register(client)
    admin = register(client, "boss@ugm.ac.id")
    job = {
        "title": "Magang Data",
        "organization": "Perusahaan Contoh",
        "location": "Jakarta",
        "description": "Mengolah data.",
        "required_skills": ["SQL"],
        "source_url": None,
    }
    saved = client.post("/api/my-jobs", headers=owner, json=job).json()
    report = client.post(f"/api/my-jobs/{saved['id']}/report", headers=owner, json={"reason": "x"})
    assert report.status_code == 204

    with get_engine(get_settings().database_url).begin() as conn:
        conn.execute(
            User.__table__.update().where(User.email == "boss@ugm.ac.id").values(role="super_admin")
        )
    response = client.patch(
        f"/api/admin/job-reports/{saved['id']}", headers=admin, json={"resolved": True}
    )
    assert response.status_code == 200

    logs = client.get("/api/admin/audit-logs", headers=admin).json()["items"]
    entry = next(item for item in logs if item["action"] == "job_report.resolve")
    assert entry["details"] == {"title": "Magang Data"}
