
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

from .models import (
    ServiceOccurrence,
    OccurrenceMinistry,
    OccurrenceFunctionRequirement,
    OccurrenceAssignment,
)


class OccurrenceAssignmentAPITests(TestCase):
    """
    Testes da distribuição manual de integrantes nas ocorrências.

    Abrange criação, validações, permissões, consulta,
    substituição e cancelamento de atribuições.
    """

    def setUp(self):
        self.client = APIClient()

        # Igrejas
        self.church = Church.objects.create(name="Igreja Teste")
        self.other_church = Church.objects.create(name="Outra Igreja")

        # Administrador da igreja
        self.church_admin = User.objects.create_user(
            email="admin.igreja@example.com",
            password="test-password",
        )

        ChurchMembership.objects.create(
            user=self.church_admin,
            church=self.church,
            role=ChurchMembership.Role.ADMIN,
        )

        # Administrador de outro ministério/igreja
        self.other_church_admin = User.objects.create_user(
            email="admin.outra@example.com",
            password="test-password",
        )

        ChurchMembership.objects.create(
            user=self.other_church_admin,
            church=self.other_church,
            role=ChurchMembership.Role.ADMIN,
        )

        # Administrador do ministério
        self.ministry_admin = User.objects.create_user(
            email="admin.ministerio@example.com",
            password="test-password",
        )

        # Integrantes
        self.member_user = User.objects.create_user(
            email="membro@example.com",
            password="test-password",
            first_name="João",
            last_name="Silva",
        )

        self.second_member_user = User.objects.create_user(
            email="membro2@example.com",
            password="test-password",
            first_name="Maria",
            last_name="Souza",
        )

        self.unqualified_member_user = User.objects.create_user(
            email="sem.funcao@example.com",
            password="test-password",
        )

        # Ministérios
        self.ministry = Ministry.objects.create(
            church=self.church,
            name="Louvor",
        )

        self.other_ministry = Ministry.objects.create(
            church=self.church,
            name="Recepção",
        )

        self.other_church_ministry = Ministry.objects.create(
            church=self.other_church,
            name="Louvor",
        )

        # Vínculos ministeriais
        self.ministry_admin_membership = MinistryMembership.objects.create(
            user=self.ministry_admin,
            ministry=self.ministry,
            role=MinistryMembership.Role.ADMIN,
        )

        self.member_membership = MinistryMembership.objects.create(
            user=self.member_user,
            ministry=self.ministry,
            role=MinistryMembership.Role.MEMBER,
        )

        self.second_member_membership = MinistryMembership.objects.create(
            user=self.second_member_user,
            ministry=self.ministry,
            role=MinistryMembership.Role.MEMBER,
        )

        self.unqualified_membership = MinistryMembership.objects.create(
            user=self.unqualified_member_user,
            ministry=self.ministry,
            role=MinistryMembership.Role.MEMBER,
        )

        self.other_ministry_membership = MinistryMembership.objects.create(
            user=self.unqualified_member_user,
            ministry=self.other_ministry,
            role=MinistryMembership.Role.MEMBER,
        )

        # Funções
        self.function = MinistryFunction.objects.create(
            ministry=self.ministry,
            name="Vocalista",
        )

        self.second_function = MinistryFunction.objects.create(
            ministry=self.ministry,
            name="Instrumentista",
        )

        self.other_ministry_function = MinistryFunction.objects.create(
            ministry=self.other_ministry,
            name="Recepcionista",
        )

        # Associação de funções aos integrantes
        self.member_membership.functions.add(
            self.function,
            self.second_function,
        )

        self.second_member_membership.functions.add(
            self.function,
            self.second_function,
        )

        # Culto e ocorrência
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
            date=date(2026, 12, 6),
            time=self.service.time,
            day_of_week=self.service.day_of_week,
        )

        self.occurrence_ministry = OccurrenceMinistry.objects.create(
            occurrence=self.occurrence,
            ministry=self.ministry,
        )

        self.requirement = OccurrenceFunctionRequirement.objects.create(
            occurrence_ministry=self.occurrence_ministry,
            function=self.function,
            quantity=2,
        )

        self.second_requirement = OccurrenceFunctionRequirement.objects.create(
            occurrence_ministry=self.occurrence_ministry,
            function=self.second_function,
            quantity=1,
        )

        self.assignments_url = "/api/schedules/assignments/"
        self.candidates_url = "/api/schedules/assignment-candidates/"

    def authenticate_as(self, user):
        self.client.force_authenticate(user=user)

    def create_assignment(self, membership=None, requirement=None):
        return OccurrenceAssignment.objects.create(
            requirement=requirement or self.requirement,
            membership=membership or self.member_membership,
            created_by=self.church_admin,
        )

    # ---------------------------------------------------------
    # CRIAÇÃO DE ATRIBUIÇÕES
    # ---------------------------------------------------------

    def test_church_admin_can_create_assignment(self):
        self.authenticate_as(self.church_admin)

        response = self.client.post(
            self.assignments_url,
            {
                "requirement": self.requirement.id,
                "membership": self.member_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        self.assertTrue(
            OccurrenceAssignment.objects.filter(
                requirement=self.requirement,
                membership=self.member_membership,
                status=OccurrenceAssignment.Status.ACTIVE,
            ).exists()
        )

    def test_ministry_admin_can_create_assignment_in_own_ministry(self):
        self.authenticate_as(self.ministry_admin)

        response = self.client.post(
            self.assignments_url,
            {
                "requirement": self.requirement.id,
                "membership": self.member_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

    def test_regular_member_cannot_create_assignment(self):
        self.authenticate_as(self.member_user)

        response = self.client.post(
            self.assignments_url,
            {
                "requirement": self.requirement.id,
                "membership": self.member_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.assertEqual(OccurrenceAssignment.objects.count(), 0)

    def test_admin_from_another_church_cannot_create_assignment(self):
        self.authenticate_as(self.other_church_admin)

        response = self.client.post(
            self.assignments_url,
            {
                "requirement": self.requirement.id,
                "membership": self.member_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_assignment_rejects_member_from_another_ministry(self):
        self.authenticate_as(self.church_admin)

        response = self.client.post(
            self.assignments_url,
            {
                "requirement": self.requirement.id,
                "membership": self.other_ministry_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertEqual(OccurrenceAssignment.objects.count(), 0)

    def test_assignment_rejects_member_without_required_function(self):
        self.authenticate_as(self.church_admin)

        response = self.client.post(
            self.assignments_url,
            {
                "requirement": self.requirement.id,
                "membership": self.unqualified_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertEqual(OccurrenceAssignment.objects.count(), 0)

    def test_assignment_rejects_inactive_ministry_membership(self):
        self.member_membership.is_active = False
        self.member_membership.save()

        self.authenticate_as(self.church_admin)

        response = self.client.post(
            self.assignments_url,
            {
                "requirement": self.requirement.id,
                "membership": self.member_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertEqual(OccurrenceAssignment.objects.count(), 0)

    def test_assignment_rejects_inactive_user(self):
        self.member_user.is_active = False
        self.member_user.save()

        self.authenticate_as(self.church_admin)

        response = self.client.post(
            self.assignments_url,
            {
                "requirement": self.requirement.id,
                "membership": self.member_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertEqual(OccurrenceAssignment.objects.count(), 0)

    def test_assignment_rejects_inactive_function(self):
        self.function.is_active = False
        self.function.save()

        self.authenticate_as(self.church_admin)

        response = self.client.post(
            self.assignments_url,
            {
                "requirement": self.requirement.id,
                "membership": self.member_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertEqual(OccurrenceAssignment.objects.count(), 0)

    def test_member_cannot_be_assigned_twice_to_same_requirement(self):
        self.create_assignment()

        self.authenticate_as(self.church_admin)

        response = self.client.post(
            self.assignments_url,
            {
                "requirement": self.requirement.id,
                "membership": self.member_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertEqual(
            OccurrenceAssignment.objects.filter(
                requirement=self.requirement,
                membership=self.member_membership,
                status=OccurrenceAssignment.Status.ACTIVE,
            ).count(),
            1,
        )

    def test_assignment_rejects_when_all_slots_are_filled(self):
        self.create_assignment(
            membership=self.member_membership,
        )

        self.create_assignment(
            membership=self.second_member_membership,
        )

        self.authenticate_as(self.church_admin)

        third_user = User.objects.create_user(
            email="terceiro@example.com",
            password="test-password",
        )

        third_membership = MinistryMembership.objects.create(
            user=third_user,
            ministry=self.ministry,
            role=MinistryMembership.Role.MEMBER,
        )

        third_membership.functions.add(self.function)

        response = self.client.post(
            self.assignments_url,
            {
                "requirement": self.requirement.id,
                "membership": third_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertEqual(
            OccurrenceAssignment.objects.filter(
                requirement=self.requirement,
                status=OccurrenceAssignment.Status.ACTIVE,
            ).count(),
            2,
        )

    def test_member_can_receive_different_functions_in_same_occurrence(self):
        self.authenticate_as(self.church_admin)

        first_response = self.client.post(
            self.assignments_url,
            {
                "requirement": self.requirement.id,
                "membership": self.member_membership.id,
            },
            format="json",
        )

        second_response = self.client.post(
            self.assignments_url,
            {
                "requirement": self.second_requirement.id,
                "membership": self.member_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            first_response.status_code,
            status.HTTP_201_CREATED,
        )

        self.assertEqual(
            second_response.status_code,
            status.HTTP_201_CREATED,
        )

        self.assertEqual(
            OccurrenceAssignment.objects.filter(
                membership=self.member_membership,
                status=OccurrenceAssignment.Status.ACTIVE,
            ).count(),
            2,
        )

    # ---------------------------------------------------------
    # CONSULTA DE ATRIBUIÇÕES
    # ---------------------------------------------------------

    def test_admin_can_list_assignments_and_open_slots(self):
        self.create_assignment()

        self.authenticate_as(self.church_admin)

        response = self.client.get(
            self.assignments_url,
            {"requirement": self.requirement.id},
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(response.data["requirement"], self.requirement.id)
        self.assertEqual(response.data["quantity"], 2)
        self.assertEqual(response.data["filled_count"], 1)
        self.assertEqual(response.data["open_slots"], 1)
        self.assertEqual(len(response.data["assignments"]), 1)

    def test_member_cannot_list_assignments(self):
        self.authenticate_as(self.member_user)

        response = self.client.get(
            self.assignments_url,
            {"requirement": self.requirement.id},
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_assignment_list_requires_requirement_parameter(self):
        self.authenticate_as(self.church_admin)

        response = self.client.get(self.assignments_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    # ---------------------------------------------------------
    # LISTAGEM DE CANDIDATOS
    # ---------------------------------------------------------

    def test_admin_can_list_eligible_candidates(self):
        self.authenticate_as(self.church_admin)

        response = self.client.get(
            self.candidates_url,
            {"requirement": self.requirement.id},
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        candidate_ids = [
            item["membership"]
            for item in response.data
        ]

        self.assertIn(self.member_membership.id, candidate_ids)
        self.assertIn(self.second_member_membership.id, candidate_ids)
        self.assertNotIn(self.unqualified_membership.id, candidate_ids)

    def test_candidates_exclude_members_already_assigned(self):
        self.create_assignment()

        self.authenticate_as(self.church_admin)

        response = self.client.get(
            self.candidates_url,
            {"requirement": self.requirement.id},
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        candidate_ids = [
            item["membership"]
            for item in response.data
        ]

        self.assertNotIn(self.member_membership.id, candidate_ids)
        self.assertIn(self.second_member_membership.id, candidate_ids)

    def test_candidates_reject_regular_member(self):
        self.authenticate_as(self.member_user)

        response = self.client.get(
            self.candidates_url,
            {"requirement": self.requirement.id},
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    # ---------------------------------------------------------
    # SUBSTITUIÇÃO
    # ---------------------------------------------------------

    def test_church_admin_can_replace_assignment(self):
        original = self.create_assignment()

        self.authenticate_as(self.church_admin)

        response = self.client.post(
            f"{self.assignments_url}{original.id}/replace/",
            {
                "membership": self.second_member_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        original.refresh_from_db()

        self.assertEqual(
            original.status,
            OccurrenceAssignment.Status.REPLACED,
        )

        self.assertEqual(original.closed_by, self.church_admin)
        self.assertIsNotNone(original.closed_at)
        self.assertIsNotNone(original.replaced_by)

        replacement = original.replaced_by

        self.assertEqual(
            replacement.membership,
            self.second_member_membership,
        )

        self.assertEqual(
            replacement.status,
            OccurrenceAssignment.Status.ACTIVE,
        )

        self.assertEqual(replacement.created_by, self.church_admin)

    def test_replacement_preserves_original_assignment_history(self):
        original = self.create_assignment()

        self.authenticate_as(self.church_admin)

        response = self.client.post(
            f"{self.assignments_url}{original.id}/replace/",
            {
                "membership": self.second_member_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        original.refresh_from_db()

        self.assertEqual(
            OccurrenceAssignment.objects.count(),
            2,
        )

        self.assertEqual(
            OccurrenceAssignment.objects.filter(
                pk=original.pk,
            ).count(),
            1,
        )

    def test_replacement_rejects_member_without_required_function(self):
        original = self.create_assignment()

        self.authenticate_as(self.church_admin)

        response = self.client.post(
            f"{self.assignments_url}{original.id}/replace/",
            {
                "membership": self.unqualified_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        original.refresh_from_db()

        self.assertEqual(
            original.status,
            OccurrenceAssignment.Status.ACTIVE,
        )

        self.assertEqual(OccurrenceAssignment.objects.count(), 1)

    def test_replacement_rejects_inactive_membership(self):
        original = self.create_assignment()

        self.second_member_membership.is_active = False
        self.second_member_membership.save()

        self.authenticate_as(self.church_admin)

        response = self.client.post(
            f"{self.assignments_url}{original.id}/replace/",
            {
                "membership": self.second_member_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        original.refresh_from_db()

        self.assertEqual(
            original.status,
            OccurrenceAssignment.Status.ACTIVE,
        )

        self.assertEqual(OccurrenceAssignment.objects.count(), 1)

    def test_replacement_rejects_already_replaced_assignment(self):
        original = self.create_assignment()

        self.authenticate_as(self.church_admin)

        first_response = self.client.post(
            f"{self.assignments_url}{original.id}/replace/",
            {
                "membership": self.second_member_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            first_response.status_code,
            status.HTTP_200_OK,
        )

        second_response = self.client.post(
            f"{self.assignments_url}{original.id}/replace/",
            {
                "membership": self.member_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            second_response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertEqual(OccurrenceAssignment.objects.count(), 2)

    def test_regular_member_cannot_replace_assignment(self):
        original = self.create_assignment()

        self.authenticate_as(self.member_user)

        response = self.client.post(
            f"{self.assignments_url}{original.id}/replace/",
            {
                "membership": self.second_member_membership.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        original.refresh_from_db()

        self.assertEqual(
            original.status,
            OccurrenceAssignment.Status.ACTIVE,
        )

    # ---------------------------------------------------------
    # CANCELAMENTO
    # ---------------------------------------------------------

    def test_church_admin_can_cancel_assignment(self):
        assignment = self.create_assignment()

        self.authenticate_as(self.church_admin)

        response = self.client.post(
            f"{self.assignments_url}{assignment.id}/cancel/",
            {},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        assignment.refresh_from_db()

        self.assertEqual(
            assignment.status,
            OccurrenceAssignment.Status.CANCELLED,
        )

        self.assertEqual(assignment.closed_by, self.church_admin)
        self.assertIsNotNone(assignment.closed_at)
        self.assertIsNone(assignment.replaced_by)

    def test_cancellation_preserves_assignment_history(self):
        assignment = self.create_assignment()

        self.authenticate_as(self.church_admin)

        response = self.client.post(
            f"{self.assignments_url}{assignment.id}/cancel/",
            {},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(OccurrenceAssignment.objects.count(), 1)

        assignment.refresh_from_db()

        self.assertEqual(
            assignment.status,
            OccurrenceAssignment.Status.CANCELLED,
        )

    def test_cancellation_releases_open_slot(self):
        self.create_assignment()

        self.authenticate_as(self.church_admin)

        response = self.client.post(
            f"{self.assignments_url}1/cancel/",
            {},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        list_response = self.client.get(
            self.assignments_url,
            {"requirement": self.requirement.id},
        )

        self.assertEqual(
            list_response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(list_response.data["filled_count"], 0)
        self.assertEqual(list_response.data["open_slots"], 2)

    def test_cannot_cancel_already_cancelled_assignment(self):
        assignment = self.create_assignment()
        assignment.status = OccurrenceAssignment.Status.CANCELLED
        assignment.save(update_fields=["status"])

        self.authenticate_as(self.church_admin)

        response = self.client.post(
            f"{self.assignments_url}{assignment.id}/cancel/",
            {},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertEqual(OccurrenceAssignment.objects.count(), 1)

    def test_regular_member_cannot_cancel_assignment(self):
        assignment = self.create_assignment()

        self.authenticate_as(self.member_user)

        response = self.client.post(
            f"{self.assignments_url}{assignment.id}/cancel/",
            {},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        assignment.refresh_from_db()

        self.assertEqual(
            assignment.status,
            OccurrenceAssignment.Status.ACTIVE,
        )
