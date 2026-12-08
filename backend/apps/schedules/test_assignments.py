from datetime import date, time

from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.churches.models import Church, ChurchMembership
from apps.ministries.models import Ministry, MinistryFunction, MinistryMembership
from apps.services.models import Service
from .models import (
    ServiceOccurrence,
    OccurrenceMinistry,
    OccurrenceFunctionRequirement,
    OccurrenceAssignment,
)


class OccurrenceAssignmentAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.church = Church.objects.create(name="Igreja de Teste")
        self.other_church = Church.objects.create(name="Outra Igreja")

        self.church_admin = User.objects.create_user(
            email="admin.igreja.escala@example.com", password="test-password"
        )
        ChurchMembership.objects.create(
            user=self.church_admin,
            church=self.church,
            role=ChurchMembership.Role.ADMIN,
        )

        self.ministry_admin = User.objects.create_user(
            email="admin.ministerio.escala@example.com", password="test-password"
        )
        self.regular_user = User.objects.create_user(
            email="membro.escala@example.com", password="test-password"
        )
        self.second_user = User.objects.create_user(
            email="segundo.membro.escala@example.com", password="test-password"
        )
        self.unqualified_user = User.objects.create_user(
            email="sem.funcao.escala@example.com", password="test-password"
        )
        self.other_church_admin = User.objects.create_user(
            email="admin.outra.igreja.escala@example.com", password="test-password"
        )
        ChurchMembership.objects.create(
            user=self.other_church_admin,
            church=self.other_church,
            role=ChurchMembership.Role.ADMIN,
        )

        self.ministry = Ministry.objects.create(
            church=self.church, name="Louvor"
        )
        self.other_ministry = Ministry.objects.create(
            church=self.other_church, name="Louvor de Outra Igreja"
        )
        MinistryMembership.objects.create(
            user=self.ministry_admin,
            ministry=self.ministry,
            role=MinistryMembership.Role.ADMIN,
        )
        self.member_membership = MinistryMembership.objects.create(
            user=self.regular_user,
            ministry=self.ministry,
            role=MinistryMembership.Role.MEMBER,
        )
        self.second_membership = MinistryMembership.objects.create(
            user=self.second_user,
            ministry=self.ministry,
            role=MinistryMembership.Role.MEMBER,
        )
        self.unqualified_membership = MinistryMembership.objects.create(
            user=self.unqualified_user,
            ministry=self.ministry,
            role=MinistryMembership.Role.MEMBER,
        )

        self.function = MinistryFunction.objects.create(
            ministry=self.ministry, name="Vocalista"
        )
        self.member_membership.functions.add(self.function)
        self.second_membership.functions.add(self.function)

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
            date=date(2027, 1, 3),
            time=self.service.time,
            day_of_week=self.service.day_of_week,
        )
        self.occurrence_ministry = OccurrenceMinistry.objects.create(
            occurrence=self.occurrence, ministry=self.ministry
        )
        self.requirement = OccurrenceFunctionRequirement.objects.create(
            occurrence_ministry=self.occurrence_ministry,
            function=self.function,
            quantity=1,
        )
        self.assignments_url = "/api/schedules/assignments/"

    def authenticate_as(self, user):
        self.client.force_authenticate(user=user)

    def create_assignment(self, membership=None, user=None):
        self.authenticate_as(user or self.church_admin)
        return self.client.post(
            self.assignments_url,
            {
                "requirement": self.requirement.id,
                "membership": (membership or self.member_membership).id,
            },
            format="json",
        )

    def test_church_admin_can_create_assignment(self):
        response = self.create_assignment()
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(
            OccurrenceAssignment.objects.filter(
                requirement=self.requirement,
                membership=self.member_membership,
                status=OccurrenceAssignment.Status.ACTIVE,
            ).exists()
        )

    def test_ministry_admin_can_create_assignment_in_own_ministry(self):
        response = self.create_assignment(user=self.ministry_admin)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_regular_member_cannot_create_assignment(self):
        response = self.create_assignment(user=self.regular_user)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(OccurrenceAssignment.objects.count(), 0)

    def test_assignment_requires_members_own_function(self):
        response = self.create_assignment(membership=self.unqualified_membership)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("membership", response.data)
        self.assertEqual(OccurrenceAssignment.objects.count(), 0)

    def test_assignment_rejects_inactive_membership(self):
        self.member_membership.is_active = False
        self.member_membership.save(update_fields=["is_active"])
        response = self.create_assignment()
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(OccurrenceAssignment.objects.count(), 0)

    def test_assignment_rejects_inactive_user(self):
        self.regular_user.is_active = False
        self.regular_user.save(update_fields=["is_active"])
        response = self.create_assignment()
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(OccurrenceAssignment.objects.count(), 0)

    def test_assignment_rejects_when_all_slots_are_filled(self):
        self.create_assignment()
        response = self.create_assignment(membership=self.second_membership)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("requirement", response.data)
        self.assertEqual(
            OccurrenceAssignment.objects.filter(
                requirement=self.requirement,
                status=OccurrenceAssignment.Status.ACTIVE,
            ).count(),
            1,
        )

    def test_same_member_cannot_be_assigned_twice_to_same_requirement(self):
        self.requirement.quantity = 2
        self.requirement.save(update_fields=["quantity"])
        self.create_assignment()
        response = self.create_assignment()
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_candidates_exclude_already_assigned_members(self):
        self.create_assignment()
        self.authenticate_as(self.church_admin)
        response = self.client.get(
            "/api/schedules/assignment-candidates/",
            {"requirement": self.requirement.id},
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        candidate_ids = [item["membership"] for item in response.data]
        self.assertNotIn(self.member_membership.id, candidate_ids)
        self.assertIn(self.second_membership.id, candidate_ids)
        self.assertNotIn(self.unqualified_membership.id, candidate_ids)

    def test_assignment_list_is_limited_to_authorized_admins(self):
        self.authenticate_as(self.regular_user)
        response = self.client.get(
            self.assignments_url, {"requirement": self.requirement.id}
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_cancel_preserves_history_and_records_actor(self):
        created = self.create_assignment()
        assignment_id = created.data["id"]
        response = self.client.post(
            f"{self.assignments_url}{assignment_id}/cancel/"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        assignment = OccurrenceAssignment.objects.get(pk=assignment_id)
        self.assertEqual(assignment.status, OccurrenceAssignment.Status.CANCELLED)
        self.assertEqual(assignment.closed_by, self.church_admin)
        self.assertIsNotNone(assignment.closed_at)
        self.assertEqual(OccurrenceAssignment.objects.count(), 1)

    def test_replacement_preserves_old_assignment_and_creates_new_one(self):
        created = self.create_assignment()
        old_id = created.data["id"]
        response = self.client.post(
            f"{self.assignments_url}{old_id}/replace/",
            {"membership": self.second_membership.id},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        old = OccurrenceAssignment.objects.get(pk=old_id)
        new = OccurrenceAssignment.objects.get(pk=response.data["replacement"]["id"])
        self.assertEqual(old.status, OccurrenceAssignment.Status.REPLACED)
        self.assertEqual(old.replaced_by_id, new.id)
        self.assertEqual(old.closed_by, self.church_admin)
        self.assertEqual(new.status, OccurrenceAssignment.Status.ACTIVE)
        self.assertEqual(new.membership, self.second_membership)
        self.assertEqual(OccurrenceAssignment.objects.count(), 2)

    def test_replacement_rejects_same_member(self):
        created = self.create_assignment()
        response = self.client.post(
            f"{self.assignments_url}{created.data['id']}/replace/",
            {"membership": self.member_membership.id},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        old = OccurrenceAssignment.objects.get(pk=created.data["id"])
        self.assertEqual(old.status, OccurrenceAssignment.Status.ACTIVE)
        self.assertEqual(OccurrenceAssignment.objects.count(), 1)

    def test_replacement_failure_rolls_back_original_assignment(self):
        created = self.create_assignment()
        response = self.client.post(
            f"{self.assignments_url}{created.data['id']}/replace/",
            {"membership": self.unqualified_membership.id},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        old = OccurrenceAssignment.objects.get(pk=created.data["id"])
        self.assertEqual(old.status, OccurrenceAssignment.Status.ACTIVE)
        self.assertIsNone(old.replaced_by_id)
        self.assertEqual(OccurrenceAssignment.objects.count(), 1)

    def test_cannot_reduce_requirement_below_active_assignments(self):
        self.requirement.quantity = 2
        self.requirement.save(update_fields=["quantity"])
        self.create_assignment()
        self.create_assignment(membership=self.second_membership)
        self.authenticate_as(self.church_admin)
        response = self.client.patch(
            f"/api/schedules/function-requirements/{self.requirement.id}/",
            {"quantity": 1},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.requirement.refresh_from_db()
        self.assertEqual(self.requirement.quantity, 2)

    def test_other_church_admin_cannot_read_or_change_assignment(self):
        created = self.create_assignment()
        self.authenticate_as(self.other_church_admin)
        response = self.client.get(
            self.assignments_url, {"requirement": self.requirement.id}
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        cancel = self.client.post(
            f"{self.assignments_url}{created.data['id']}/cancel/"
        )
        self.assertEqual(cancel.status_code, status.HTTP_403_FORBIDDEN)

    def test_invalid_membership_id_is_not_checked_before_scope(self):
        self.authenticate_as(self.regular_user)
        response = self.client.post(
            self.assignments_url,
            {"requirement": self.requirement.id, "membership": 999999},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
