from datetime import date, time

from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.churches.models import Church, ChurchMembership
from apps.ministries.models import (
    Ministry,
    MinistryFunction,
    MinistryMembership,
)
from apps.services.models import Service
from apps.notifications.models import Notification

from .models import (
    ServiceOccurrence,
    OccurrenceMinistry,
    OccurrenceFunctionRequirement,
    OccurrenceAssignment,
)


class OccurrencePublicationAPITests(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.church = Church.objects.create(name="Igreja Teste")

        self.admin = User.objects.create_user(
            email="admin.publicacao@example.com",
            password="test-password",
        )

        self.ministry_admin = User.objects.create_user(
            email="lider.publicacao@example.com",
            password="test-password",
        )

        self.member = User.objects.create_user(
            email="membro.publicacao@example.com",
            password="test-password",
            first_name="João",
            last_name="Silva",
        )

        self.second_member = User.objects.create_user(
            email="membro2.publicacao@example.com",
            password="test-password",
        )

        for user, role in [
            (self.admin, ChurchMembership.Role.ADMIN),
            (self.ministry_admin, ChurchMembership.Role.MEMBER),
            (self.member, ChurchMembership.Role.MEMBER),
            (self.second_member, ChurchMembership.Role.MEMBER),
        ]:
            ChurchMembership.objects.create(
                user=user,
                church=self.church,
                role=role,
            )

        self.ministry = Ministry.objects.create(
            church=self.church,
            name="Louvor",
        )

        self.ministry_admin_membership = MinistryMembership.objects.create(
            user=self.ministry_admin,
            ministry=self.ministry,
            role=MinistryMembership.Role.ADMIN,
        )

        self.member_membership = MinistryMembership.objects.create(
            user=self.member,
            ministry=self.ministry,
            role=MinistryMembership.Role.MEMBER,
        )

        self.second_member_membership = MinistryMembership.objects.create(
            user=self.second_member,
            ministry=self.ministry,
            role=MinistryMembership.Role.MEMBER,
        )

        self.function = MinistryFunction.objects.create(
            ministry=self.ministry,
            name="Vocalista",
        )

        self.member_membership.functions.add(self.function)
        self.second_member_membership.functions.add(self.function)

        self.service = Service.objects.create(
            church=self.church,
            name="Culto de Domingo",
            service_type=Service.ServiceType.FIXED,
            day_of_week=Service.Weekday.SUNDAY,
            time=time(19, 0),
        )

        self.occurrence = ServiceOccurrence.objects.create(
            service=self.service,
            church=self.church,
            name=self.service.name,
            service_type=self.service.service_type,
            description=self.service.description,
            date=date(2026, 12, 13),
            time=self.service.time,
            day_of_week=self.service.day_of_week,
        )

        self.participation = OccurrenceMinistry.objects.create(
            occurrence=self.occurrence,
            ministry=self.ministry,
        )

        self.requirement = OccurrenceFunctionRequirement.objects.create(
            occurrence_ministry=self.participation,
            function=self.function,
            quantity=2,
        )

        self.assignment = OccurrenceAssignment.objects.create(
            requirement=self.requirement,
            membership=self.member_membership,
            created_by=self.admin,
        )

        self.publish_url = (
            f"/api/schedules/occurrence-ministries/"
            f"{self.participation.id}/publish/"
        )

        self.schedule_url = (
            f"/api/schedules/occurrences/"
            f"{self.occurrence.id}/published-schedule/"
        )

    def authenticate(self, user):
        self.client.force_authenticate(user=user)

    def publish(self):
        self.authenticate(self.admin)
        return self.client.post(self.publish_url)

    def test_church_admin_can_publish_ministry_schedule(self):
        response = self.publish()

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.participation.refresh_from_db()

        self.assertEqual(
            self.participation.publication_status,
            OccurrenceMinistry.PublicationStatus.PUBLISHED,
        )

        self.assertIsNotNone(self.participation.published_at)
        self.assertEqual(self.participation.published_by, self.admin)

    def test_ministry_admin_can_publish_own_ministry(self):
        self.authenticate(self.ministry_admin)

        response = self.client.post(self.publish_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_regular_member_cannot_publish(self):
        self.authenticate(self.member)

        response = self.client.post(self.publish_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_publication_creates_individual_notification(self):
        response = self.publish()

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assertEqual(
            Notification.objects.filter(
                recipient=self.member,
                assignment=self.assignment,
            ).count(),
            1,
        )

    def test_republishing_does_not_duplicate_notification(self):
        self.publish()
        self.publish()

        self.assertEqual(
            Notification.objects.filter(
                recipient=self.member,
                assignment=self.assignment,
            ).count(),
            1,
        )

    def test_can_publish_with_open_slots(self):
        self.assignment.delete()

        response = self.publish()

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.authenticate(self.member)

        schedule_response = self.client.get(self.schedule_url)

        self.assertEqual(
            schedule_response.status_code,
            status.HTTP_200_OK,
        )

        requirement = (
            schedule_response.data["ministries"][0]["requirements"][0]
        )

        self.assertEqual(requirement["open_slots"], 2)

    def test_member_can_view_published_schedule(self):
        self.publish()

        self.authenticate(self.member)

        response = self.client.get(self.schedule_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["ministries"]), 1)

    def test_member_cannot_view_unpublished_schedule_data(self):
        self.authenticate(self.member)

        response = self.client.get(self.schedule_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["ministries"], [])

    def test_assigned_member_can_confirm_participation(self):
        self.publish()
        self.authenticate(self.member)

        response = self.client.post(
            f"/api/schedules/assignments/{self.assignment.id}/confirmation/",
            {"confirmation_status": "confirmed"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assignment.refresh_from_db()

        self.assertEqual(
            self.assignment.confirmation_status,
            OccurrenceAssignment.ConfirmationStatus.CONFIRMED,
        )

        self.assertEqual(
            self.assignment.status,
            OccurrenceAssignment.Status.ACTIVE,
        )

        self.assertIsNotNone(
            self.assignment.confirmation_responded_at
        )

    def test_assigned_member_can_decline_without_cancelling_assignment(self):
        self.publish()
        self.authenticate(self.member)

        response = self.client.post(
            f"/api/schedules/assignments/{self.assignment.id}/confirmation/",
            {"confirmation_status": "declined"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assignment.refresh_from_db()

        self.assertEqual(
            self.assignment.confirmation_status,
            OccurrenceAssignment.ConfirmationStatus.DECLINED,
        )

        self.assertEqual(
            self.assignment.status,
            OccurrenceAssignment.Status.ACTIVE,
        )

    def test_member_cannot_respond_to_another_members_assignment(self):
        self.publish()
        self.authenticate(self.second_member)

        response = self.client.post(
            f"/api/schedules/assignments/{self.assignment.id}/confirmation/",
            {"confirmation_status": "confirmed"},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_cannot_respond_twice(self):
        self.publish()
        self.authenticate(self.member)

        url = (
            f"/api/schedules/assignments/{self.assignment.id}/confirmation/"
        )

        first_response = self.client.post(
            url,
            {"confirmation_status": "confirmed"},
            format="json",
        )

        second_response = self.client.post(
            url,
            {"confirmation_status": "declined"},
            format="json",
        )

        self.assertEqual(
            first_response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(
            second_response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_new_assignment_after_publication_creates_notification(self):
        self.publish()
        self.authenticate(self.admin)

        response = self.client.post(
            "/api/schedules/assignments/",
            {
                "requirement": self.requirement.id,
                "membership": self.second_member_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        assignment_id = response.data["id"]

        self.assertTrue(
            Notification.objects.filter(
                recipient=self.second_member,
                assignment_id=assignment_id,
            ).exists()
        )
