from __future__ import annotations

from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from backend.auth.security import hash_password
from backend.data_access.database import SessionLocal
from backend.models import Division, Event, Recruitment, RecruitmentDivision, UKM, UKMMember, User


def get_or_create(session, model, lookup: dict, values: dict | None = None):
    instance = session.scalar(select(model).filter_by(**lookup))
    if instance is None:
        instance = model(**lookup, **(values or {}))
        session.add(instance)
        session.flush()
    return instance


def seed() -> None:
    now = datetime.now(timezone.utc)
    with SessionLocal() as session:
        users = [
            ("Alya Putri", "alya@example.com", "student"),
            ("Bima Pratama", "bima@example.com", "student"),
            ("Admin Portal", "admin@example.com", "admin"),
            ("Pengurus Kreasi Digital", "pengurus@example.com", "ukm_admin"),
        ]
        for name, email, role in users:
            get_or_create(
                session,
                User,
                {"email": email},
                {"name": name, "password_hash": hash_password("password123"), "role": role},
            )

        digital = get_or_create(session, UKM, {"name": "Kreasi Digital"}, {"description": "Komunitas produk dan teknologi kampus."})
        olahraga = get_or_create(session, UKM, {"name": "Lembaga Olahraga"}, {"description": "Aktivitas olahraga dan komunitas sehat."})
        seni = get_or_create(session, UKM, {"name": "Seni Panggung"}, {"description": "Ruang berekspresi untuk musik dan pertunjukan."})
        manager = session.scalar(select(User).filter_by(email="pengurus@example.com"))
        get_or_create(session, UKMMember, {"user_id": manager.id, "ukm_id": digital.id})

        riset = get_or_create(session, Division, {"ukm_id": digital.id, "name": "Riset"})
        produk = get_or_create(session, Division, {"ukm_id": digital.id, "name": "Produk"})
        program = get_or_create(session, Division, {"ukm_id": olahraga.id, "name": "Program"})
        media = get_or_create(session, Division, {"ukm_id": olahraga.id, "name": "Media"})

        events = [
            (digital.id, "Campus Design Sprint", "Rancang solusi digital kecil yang membantu aktivitas kampus.", now + timedelta(days=6), now + timedelta(days=3), 120, 76),
            (olahraga.id, "Night Run for Campus", "Lari santai, komunitas baru, dan penggalangan dana sosial.", now + timedelta(days=12), now + timedelta(days=9), 240, 191),
            (seni.id, "Open Mic: Suara Baru", "Panggung kecil untuk musik, puisi, dan cerita mahasiswa.", now + timedelta(days=18), now + timedelta(days=15), 80, 32),
        ]
        for ukm_id, title, description, starts_at, deadline, quota, registered_count in events:
            get_or_create(
                session,
                Event,
                {"title": title},
                {"ukm_id": ukm_id, "description": description, "starts_at": starts_at, "deadline": deadline, "quota": quota, "registered_count": registered_count, "location": "Kampus utama", "status": "published"},
            )

        recruitment = get_or_create(
            session,
            Recruitment,
            {"title": "Open Recruitment 2027"},
            {"ukm_id": digital.id, "description": "Bangun portofolio dan produk digital bersama tim lintas jurusan.", "deadline": now + timedelta(days=10), "status": "published"},
        )
        recruitment2 = get_or_create(
            session,
            Recruitment,
            {"title": "Rekrutmen Pengurus Baru"},
            {"ukm_id": olahraga.id, "description": "Perkuat ekosistem olahraga kampus lewat program mingguan.", "deadline": now + timedelta(days=16), "status": "published"},
        )
        for recruitment_item, division, quota in [(recruitment, riset, 8), (recruitment, produk, 12), (recruitment2, program, 10), (recruitment2, media, 6)]:
            existing = session.get(RecruitmentDivision, (recruitment_item.id, division.id))
            if existing is None:
                session.add(RecruitmentDivision(recruitment_id=recruitment_item.id, division_id=division.id, quota=quota, accepted_count=0))

        session.commit()
        print("Seed selesai: 4 user, 3 event, 2 recruitment.")


if __name__ == "__main__":
    seed()
