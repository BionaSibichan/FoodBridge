from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.models import Organization, User


class WorkflowTest(APITestCase):
    def make(self, name, role):
        u = User.objects.create_user(name, password="pass12345", role=role)
        Organization.objects.create(user=u, name=name, organization_type="x", address="a",
                                    verification_status="VERIFIED")
        return u

    def test_full_flow(self):
        donor, ngo1, ngo2 = self.make("d", "DONOR"), self.make("n1", "NGO"), self.make("n2", "NGO")
        now = timezone.now()
        self.client.force_authenticate(donor)
        r = self.client.post("/api/donations/", {
            "food_name": "Meals", "total_quantity": 30,
            "pickup_deadline": now + timedelta(hours=3), "best_before": now + timedelta(hours=5)}, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        did = r.data["id"]

        self.client.force_authenticate(ngo1)
        r = self.client.post("/api/requests/", {"donation": did, "requested_quantity": 20}, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        rid = r.data["id"]

        self.client.force_authenticate(donor)
        self.assertEqual(self.client.post(f"/api/requests/{rid}/approve/").status_code, 200)

        self.client.force_authenticate(ngo2)  # only 10 left -> 15 must fail
        r = self.client.post("/api/requests/", {"donation": did, "requested_quantity": 15}, format="json")
        self.assertEqual(r.status_code, 400)

        self.client.force_authenticate(ngo1)
        r = self.client.post("/api/pickups/", {"request_id": rid, "scheduled_at": now + timedelta(hours=1)}, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        pid, code = r.data["id"], r.data["pickup_code"]

        self.client.force_authenticate(donor)
        wrong = "111111" if code != "111111" else "222222"
        self.assertEqual(self.client.post(f"/api/pickups/{pid}/verify-code/", {"code": wrong}).status_code, 400)
        self.assertEqual(self.client.post(f"/api/pickups/{pid}/verify-code/", {"code": code}).status_code, 200)

        self.client.force_authenticate(ngo1)
        r = self.client.post(f"/api/pickups/{pid}/complete/")
        self.assertEqual(r.data["status"], "DELIVERED")
        self.client.force_authenticate(donor)
        self.assertEqual(self.client.get("/api/stats/").data["meals_rescued"], 20)
