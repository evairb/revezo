from datetime import date, time

from django.test import TestCase
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.churches.models import Church, ChurchMembership
from apps.ministries.models import Ministry, MinistryMembership

from .models import Unavailability


class UnavailabilityAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()

        self.user = User.objects.create_user(
            email="member@example.com",
            password="test-password",
        )

        self.other_user = User.objects.create_user(
            email="other@example.com",
            password="test-password",
        )

        self.church = Church.objects.create(name="Igreja Principal")

        ChurchMembership.objects.create(
            user=self.user,
            church=self.church,
        )

        self.ministry = Ministry.objects.create(
            church=self.church,
            name="Louvor",
        )

        MinistryMembership.objects.create(
            user=self.user,
            ministry=self.ministry,
        )

        self.client.force_authenticate(user=self.user)

        self.url = "/api/availability/"

    def test_member_can_create_all_day_unavailability(self):
        response = self.client.post(
            self.url,
            {
                "date": "2027-01-10",
                "is_all_day": True,
                "start_time": None,
                "end_time": None,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        self.assertTrue(
            Unavailability.objects.filter(
                user=self.user,
                date=date(2027, 1, 10),
                is_all_day=True,
            ).exists()
        )

    def test_member_can_create_partial_unavailability(self):
        response = self.client.post(
            self.url,
            {
                "date": "2027-01-10",
                "is_all_day": False,
                "start_time": "14:00",
                "end_time": "18:00",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        item = Unavailability.objects.get(user=self.user)

        self.assertEqual(item.start_time, time(14, 0))
        self.assertEqual(item.end_time, time(18, 0))

    def test_rejects_invalid_time_range(self):
        response = self.client.post(
            self.url,
            {
                "date": "2027-01-10",
                "is_all_day": False,
                "start_time": "18:00",
                "end_time": "14:00",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_rejects_missing_partial_times(self):
        response = self.client.post(
            self.url,
            {
                "date": "2027-01-10",
                "is_all_day": False,
                "start_time": None,
                "end_time": None,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_user_only_sees_own_records(self):
        Unavailability.objects.create(
            user=self.user,
            date=date(2027, 1, 10),
            is_all_day=True,
        )

        Unavailability.objects.create(
            user=self.other_user,
            date=date(2027, 1, 11),
            is_all_day=True,
        )

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["results"]), 1)

    def test_user_cannot_edit_another_users_record(self):
        item = Unavailability.objects.create(
            user=self.other_user,
            date=date(2027, 1, 10),
            is_all_day=True,
        )

        response = self.client.patch(
            f"{self.url}{item.id}/",
            {"date": "2027-01-12"},
            format="json",
        )

        self.assertEqual(response.status_code, 404)

    def test_ministry_admin_can_consult_ministry_availability(self):
        admin = User.objects.create_user(
            email="admin@example.com",
            password="test-password",
        )

        ChurchMembership.objects.create(
            user=admin,
            church=self.church,
            role=ChurchMembership.Role.MEMBER,
        )

        MinistryMembership.objects.create(
            user=admin,
            ministry=self.ministry,
            role=MinistryMembership.Role.ADMIN,
        )

        Unavailability.objects.create(
            user=self.user,
            date=date(2027, 1, 10),
            is_all_day=True,
        )

        self.client.force_authenticate(user=admin)

        response = self.client.get(
            self.url,
            {"ministry": self.ministry.id},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["results"]), 1)

    def test_unrelated_user_cannot_consult_ministry_availability(self):
        other_church = Church.objects.create(name="Outra igreja")

        other_admin = User.objects.create_user(
            email="other-admin@example.com",
            password="test-password",
        )

        ChurchMembership.objects.create(
            user=other_admin,
            church=other_church,
            role=ChurchMembership.Role.ADMIN,
        )

        self.client.force_authenticate(user=other_admin)

        response = self.client.get(
            self.url,
            {"ministry": self.ministry.id},
        )

        self.assertEqual(response.status_code, 403)

    def test_availability_is_global_across_churches(self):
        second_church = Church.objects.create(name="Segunda igreja")

        second_ministry = Ministry.objects.create(
            church=second_church,
            name="Música",
        )

        ChurchMembership.objects.create(
            user=self.user,
            church=second_church,
        )

        MinistryMembership.objects.create(
            user=self.user,
            ministry=second_ministry,
        )

        item = Unavailability.objects.create(
            user=self.user,
            date=date(2027, 1, 10),
            is_all_day=True,
        )

        self.assertEqual(item.user, self.user)
        self.assertEqual(
            Unavailability.objects.filter(user=self.user).count(),
            1,
        )
