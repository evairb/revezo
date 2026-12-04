from datetime import date, time

from django.db import IntegrityError, transaction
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
    ServiceMinistryConfiguration,
    ServiceFunctionRequirement,
)


class ScheduleAPITests(TestCase):
    """
    Testes da API de configuração de ministérios e funções por ocorrência.

    Os testes usam force_authenticate para isolar as regras de autorização
    dos detalhes do fluxo JWT.
    """

    def setUp(self):
        self.client = APIClient()

        self.church = Church.objects.create(name="Igreja A")
        self.other_church = Church.objects.create(name="Igreja B")

        self.church_admin = User.objects.create_user(
            email="admin.igreja@example.com",
            password="test-password",
        )
        ChurchMembership.objects.create(
            user=self.church_admin,
            church=self.church,
            role=ChurchMembership.Role.ADMIN,
        )

        self.ministry_admin = User.objects.create_user(
            email="admin.ministerio@example.com",
            password="test-password",
        )
        self.member = User.objects.create_user(
            email="membro@example.com",
            password="test-password",
        )
        self.other_church_admin = User.objects.create_user(
            email="admin.outra@example.com",
            password="test-password",
        )
        ChurchMembership.objects.create(
            user=self.other_church_admin,
            church=self.other_church,
            role=ChurchMembership.Role.ADMIN,
        )

        self.ministry = Ministry.objects.create(
            church=self.church,
            name="Louvor",
        )
        self.other_ministry = Ministry.objects.create(
            church=self.church,
            name="Recepção",
        )
        self.ministry_from_other_church = Ministry.objects.create(
            church=self.other_church,
            name="Louvor",
        )

        MinistryMembership.objects.create(
            user=self.ministry_admin,
            ministry=self.ministry,
            role=MinistryMembership.Role.ADMIN,
        )
        MinistryMembership.objects.create(
            user=self.member,
            ministry=self.ministry,
            role=MinistryMembership.Role.MEMBER,
        )

        self.function = MinistryFunction.objects.create(
            ministry=self.ministry,
            name="Vocalista",
        )
        self.other_ministry_function = MinistryFunction.objects.create(
            ministry=self.other_ministry,
            name="Recepcionista",
        )

        self.service = Service.objects.create(
            church=self.church,
            name="Culto de domingo",
            service_type=Service.ServiceType.FIXED,
            day_of_week=Service.Weekday.SUNDAY,
            time=time(19, 0),
        )
        self.other_service = Service.objects.create(
            church=self.other_church,
            name="Culto de quarta",
            service_type=Service.ServiceType.FIXED,
            day_of_week=Service.Weekday.WEDNESDAY,
            time=time(19, 30),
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
        self.other_occurrence = ServiceOccurrence.objects.create(
            service=self.other_service,
            church=self.other_church,
            name=self.other_service.name,
            service_type=self.other_service.service_type,
            description=self.other_service.description,
            date=date(2026, 12, 9),
            time=self.other_service.time,
            day_of_week=self.other_service.day_of_week,
        )

        self.occurrence_ministry = OccurrenceMinistry.objects.create(
            occurrence=self.occurrence,
            ministry=self.ministry,
        )

    def authenticate_as(self, user):
        self.client.force_authenticate(user=user)

    def test_master_can_list_occurrences_from_all_churches(self):
        master = User.objects.create_superuser(
            email="master@example.com",
            password="test-password",
        )
        self.authenticate_as(master)

        response = self.client.get("/api/schedules/occurrences/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 2)

    def test_church_admin_only_lists_occurrences_from_own_church(self):
        self.authenticate_as(self.church_admin)

        response = self.client.get("/api/schedules/occurrences/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["id"], self.occurrence.id)

    def test_ministry_admin_can_add_own_ministry_to_occurrence(self):
        self.authenticate_as(self.ministry_admin)

        another_occurrence = ServiceOccurrence.objects.create(
            service=self.service,
            church=self.church,
            name=self.service.name,
            service_type=self.service.service_type,
            description=self.service.description,
            date=date(2026, 12, 13),
            time=self.service.time,
            day_of_week=self.service.day_of_week,
        )

        response = self.client.post(
            "/api/schedules/occurrence-ministries/",
            {
                "occurrence": another_occurrence.id,
                "ministry": self.ministry.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(
            OccurrenceMinistry.objects.filter(
                occurrence=another_occurrence,
                ministry=self.ministry,
            ).exists()
        )

    def test_ministry_admin_cannot_add_ministry_from_another_ministry(self):
        self.authenticate_as(self.ministry_admin)

        response = self.client.post(
            "/api/schedules/occurrence-ministries/",
            {
                "occurrence": self.occurrence.id,
                "ministry": self.other_ministry.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_regular_member_cannot_add_ministry_to_occurrence(self):
        self.authenticate_as(self.member)

        response = self.client.post(
            "/api/schedules/occurrence-ministries/",
            {
                "occurrence": self.occurrence.id,
                "ministry": self.other_ministry.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_occurrence_ministry_rejects_ministry_from_another_church(self):
        self.authenticate_as(self.church_admin)

        response = self.client.post(
            "/api/schedules/occurrence-ministries/",
            {
                "occurrence": self.occurrence.id,
                "ministry": self.ministry_from_other_church.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("ministry", response.data)

    def test_ministry_admin_can_create_function_requirement(self):
        self.authenticate_as(self.ministry_admin)

        response = self.client.post(
            "/api/schedules/function-requirements/",
            {
                "occurrence_ministry": self.occurrence_ministry.id,
                "function": self.function.id,
                "quantity": 2,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(
            OccurrenceFunctionRequirement.objects.filter(
                occurrence_ministry=self.occurrence_ministry,
                function=self.function,
                quantity=2,
            ).exists()
        )

    def test_function_requirement_rejects_function_from_another_ministry(self):
        self.authenticate_as(self.ministry_admin)

        response = self.client.post(
            "/api/schedules/function-requirements/",
            {
                "occurrence_ministry": self.occurrence_ministry.id,
                "function": self.other_ministry_function.id,
                "quantity": 1,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("function", response.data)

    def test_function_requirement_rejects_quantity_zero(self):
        self.authenticate_as(self.ministry_admin)

        response = self.client.post(
            "/api/schedules/function-requirements/",
            {
                "occurrence_ministry": self.occurrence_ministry.id,
                "function": self.function.id,
                "quantity": 0,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(
            OccurrenceFunctionRequirement.objects.filter(
                occurrence_ministry=self.occurrence_ministry,
                function=self.function,
            ).exists()
        )

    def test_requirement_update_rejects_quantity_zero(self):
        requirement = OccurrenceFunctionRequirement.objects.create(
            occurrence_ministry=self.occurrence_ministry,
            function=self.function,
            quantity=1,
        )
        self.authenticate_as(self.ministry_admin)

        response = self.client.patch(
            f"/api/schedules/function-requirements/{requirement.id}/",
            {"quantity": 0},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        requirement.refresh_from_db()
        self.assertEqual(requirement.quantity, 1)

    def test_database_constraint_rejects_quantity_zero(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                OccurrenceFunctionRequirement.objects.create(
                    occurrence_ministry=self.occurrence_ministry,
                    function=self.function,
                    quantity=0,
                )


class MonthlyOccurrencePreviewAPITests(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.church = Church.objects.create(name="Igreja Teste")

        self.admin = User.objects.create_user(
            email="admin.preview@example.com",
            password="test-password",
        )

        ChurchMembership.objects.create(
            user=self.admin,
            church=self.church,
            role=ChurchMembership.Role.ADMIN,
        )

        self.fixed_service = Service.objects.create(
            church=self.church,
            name="Culto de Domingo",
            service_type=Service.ServiceType.FIXED,
            day_of_week=Service.Weekday.SUNDAY,
            time=time(19, 0),
        )

        self.special_service = Service.objects.create(
            church=self.church,
            name="Culto Especial",
            service_type=Service.ServiceType.SPECIAL,
            date=date(2027, 1, 15),
            time=time(20, 0),
        )

        self.inactive_service = Service.objects.create(
            church=self.church,
            name="Culto Inativo",
            service_type=Service.ServiceType.FIXED,
            day_of_week=Service.Weekday.SUNDAY,
            time=time(10, 0),
            is_active=False,
        )

        self.client.force_authenticate(user=self.admin)

        self.url = (
            "/api/schedules/occurrences/monthly-preview/"
            f"?church={self.church.id}&year=2027&month=1"
        )

    def test_preview_lists_fixed_and_special_services(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        occurrences = response.data["occurrences"]

        self.assertEqual(response.data["total"], 6)

        names = [item["name"] for item in occurrences]

        self.assertEqual(names.count("Culto de Domingo"), 5)
        self.assertEqual(names.count("Culto Especial"), 1)

    def test_preview_does_not_include_inactive_services(self):
        response = self.client.get(self.url)

        names = [
            item["name"]
            for item in response.data["occurrences"]
        ]

        self.assertNotIn("Culto Inativo", names)

    def test_preview_identifies_existing_occurrences_without_creating_new_ones(self):
        ServiceOccurrence.objects.create(
            service=self.fixed_service,
            church=self.church,
            name=self.fixed_service.name,
            service_type=self.fixed_service.service_type,
            description=self.fixed_service.description,
            date=date(2027, 1, 3),
            time=self.fixed_service.time,
            day_of_week=self.fixed_service.day_of_week,
        )

        initial_count = ServiceOccurrence.objects.count()

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        occurrences = response.data["occurrences"]

        existing = next(
            item for item in occurrences
            if item["service_id"] == self.fixed_service.id
            and item["date"] == "2027-01-03"
        )

        self.assertTrue(existing["already_generated"])

        self.assertEqual(
            ServiceOccurrence.objects.count(),
            initial_count,
        )

    def test_non_church_admin_cannot_preview(self):
        member = User.objects.create_user(
            email="member.preview@example.com",
            password="test-password",
        )

        self.client.force_authenticate(user=member)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_preview_requires_all_parameters(self):
        response = self.client.get(
            "/api/schedules/occurrences/monthly-preview/"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class MonthlyOccurrenceGenerateAPITests(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.church = Church.objects.create(name="Igreja Geração")

        self.admin = User.objects.create_user(
            email="admin.generate@example.com",
            password="test-password",
        )

        ChurchMembership.objects.create(
            user=self.admin,
            church=self.church,
            role=ChurchMembership.Role.ADMIN,
        )

        self.service = Service.objects.create(
            church=self.church,
            name="Culto de Domingo",
            service_type=Service.ServiceType.FIXED,
            day_of_week=Service.Weekday.SUNDAY,
            time=time(19, 0),
        )

        self.special_service = Service.objects.create(
            church=self.church,
            name="Culto Especial",
            service_type=Service.ServiceType.SPECIAL,
            date=date(2027, 1, 15),
            time=time(20, 0),
        )

        self.client.force_authenticate(user=self.admin)

        self.url = "/api/schedules/occurrences/monthly-generate/"

    def payload(self, occurrences):
        return {
            "church": self.church.id,
            "year": 2027,
            "month": 1,
            "occurrences": occurrences,
        }

    def test_creates_only_selected_occurrences(self):
        response = self.client.post(
            self.url,
            self.payload([
                {"service_id": self.service.id, "date": "2027-01-03"},
                {"service_id": self.service.id, "date": "2027-01-10"},
            ]),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["created_count"], 2)
        self.assertEqual(ServiceOccurrence.objects.count(), 2)

    def test_creates_special_service_occurrence(self):
        response = self.client.post(
            self.url,
            self.payload([
                {
                    "service_id": self.special_service.id,
                    "date": "2027-01-15",
                }
            ]),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["created_count"], 1)

    def test_does_not_duplicate_existing_occurrence(self):
        ServiceOccurrence.objects.create(
            service=self.service,
            church=self.church,
            name=self.service.name,
            service_type=self.service.service_type,
            description=self.service.description,
            date=date(2027, 1, 3),
            time=self.service.time,
            day_of_week=self.service.day_of_week,
        )

        response = self.client.post(
            self.url,
            self.payload([
                {"service_id": self.service.id, "date": "2027-01-03"},
            ]),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["created_count"], 0)
        self.assertEqual(response.data["already_generated_count"], 1)
        self.assertEqual(ServiceOccurrence.objects.count(), 1)

    def test_rejects_date_that_does_not_match_fixed_service(self):
        response = self.client.post(
            self.url,
            self.payload([
                {"service_id": self.service.id, "date": "2027-01-04"},
            ]),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(ServiceOccurrence.objects.count(), 0)

    def test_rejects_date_that_does_not_match_special_service(self):
        response = self.client.post(
            self.url,
            self.payload([
                {
                    "service_id": self.special_service.id,
                    "date": "2027-01-16",
                }
            ]),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(ServiceOccurrence.objects.count(), 0)

    def test_rejects_inactive_service(self):
        self.service.is_active = False
        self.service.save()

        response = self.client.post(
            self.url,
            self.payload([
                {"service_id": self.service.id, "date": "2027-01-03"},
            ]),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(ServiceOccurrence.objects.count(), 0)

    def test_rejects_duplicate_selection(self):
        response = self.client.post(
            self.url,
            self.payload([
                {"service_id": self.service.id, "date": "2027-01-03"},
                {"service_id": self.service.id, "date": "2027-01-03"},
            ]),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(ServiceOccurrence.objects.count(), 0)

    def test_rejects_occurrence_from_another_church(self):
        other_church = Church.objects.create(name="Outra Igreja")

        other_service = Service.objects.create(
            church=other_church,
            name="Culto de outra igreja",
            service_type=Service.ServiceType.FIXED,
            day_of_week=Service.Weekday.SUNDAY,
            time=time(19, 0),
        )

        response = self.client.post(
            self.url,
            self.payload([
                {"service_id": other_service.id, "date": "2027-01-03"},
            ]),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(ServiceOccurrence.objects.count(), 0)

    def test_rejects_non_church_admin(self):
        member = User.objects.create_user(
            email="member.generate@example.com",
            password="test-password",
        )

        self.client.force_authenticate(user=member)

        response = self.client.post(
            self.url,
            self.payload([
                {"service_id": self.service.id, "date": "2027-01-03"},
            ]),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(ServiceOccurrence.objects.count(), 0)

    def test_invalid_selection_does_not_create_partial_results(self):
        response = self.client.post(
            self.url,
            self.payload([
                {"service_id": self.service.id, "date": "2027-01-03"},
                {"service_id": self.service.id, "date": "2027-01-04"},
            ]),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(ServiceOccurrence.objects.count(), 0)


class ServiceConfigurationAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()

        self.church = Church.objects.create(name="Igreja Principal")
        self.other_church = Church.objects.create(name="Outra Igreja")

        self.church_admin = User.objects.create_user(
            email="admin.padrao@example.com",
            password="test-password",
        )

        ChurchMembership.objects.create(
            user=self.church_admin,
            church=self.church,
            role=ChurchMembership.Role.ADMIN,
        )

        self.ministry_admin = User.objects.create_user(
            email="admin.ministerio.padrao@example.com",
            password="test-password",
        )

        ChurchMembership.objects.create(
            user=self.ministry_admin,
            church=self.church,
            role=ChurchMembership.Role.MEMBER,
        )

        self.member = User.objects.create_user(
            email="membro.padrao@example.com",
            password="test-password",
        )

        ChurchMembership.objects.create(
            user=self.member,
            church=self.church,
            role=ChurchMembership.Role.MEMBER,
        )

        self.ministry = Ministry.objects.create(
            church=self.church,
            name="Louvor",
        )

        self.other_ministry = Ministry.objects.create(
            church=self.church,
            name="Recepção",
        )

        self.foreign_ministry = Ministry.objects.create(
            church=self.other_church,
            name="Louvor",
        )

        MinistryMembership.objects.create(
            user=self.ministry_admin,
            ministry=self.ministry,
            role=MinistryMembership.Role.ADMIN,
        )

        self.function = MinistryFunction.objects.create(
            ministry=self.ministry,
            name="Vocal",
        )

        self.other_function = MinistryFunction.objects.create(
            ministry=self.other_ministry,
            name="Recepcionista",
        )

        self.service = Service.objects.create(
            church=self.church,
            name="Culto de Domingo",
            service_type=Service.ServiceType.FIXED,
            day_of_week=Service.Weekday.SUNDAY,
            time=time(19, 0),
        )

        self.configuration_url = (
            "/api/schedules/service-ministry-configurations/"
        )

        self.requirement_url = (
            "/api/schedules/service-function-requirements/"
        )

        self.client.force_authenticate(user=self.church_admin)

    def create_configuration(self):
        return ServiceMinistryConfiguration.objects.create(
            service=self.service,
            ministry=self.ministry,
        )

    def create_requirement(self, configuration=None, quantity=2):
        configuration = configuration or self.create_configuration()

        return ServiceFunctionRequirement.objects.create(
            service_ministry=configuration,
            function=self.function,
            quantity=quantity,
        )

    def test_church_admin_can_create_standard_configuration(self):
        response = self.client.post(
            self.configuration_url,
            {
                "service": self.service.id,
                "ministry": self.ministry.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        self.assertTrue(
            ServiceMinistryConfiguration.objects.filter(
                service=self.service,
                ministry=self.ministry,
            ).exists()
        )

    def test_ministry_admin_can_configure_own_ministry(self):
        self.client.force_authenticate(user=self.ministry_admin)

        response = self.client.post(
            self.configuration_url,
            {
                "service": self.service.id,
                "ministry": self.ministry.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_ministry_admin_cannot_configure_another_ministry(self):
        self.client.force_authenticate(user=self.ministry_admin)

        response = self.client.post(
            self.configuration_url,
            {
                "service": self.service.id,
                "ministry": self.other_ministry.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_regular_member_cannot_create_configuration(self):
        self.client.force_authenticate(user=self.member)

        response = self.client.post(
            self.configuration_url,
            {
                "service": self.service.id,
                "ministry": self.ministry.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_rejects_ministry_from_another_church(self):
        response = self.client.post(
            self.configuration_url,
            {
                "service": self.service.id,
                "ministry": self.foreign_ministry.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_church_admin_can_create_function_requirement(self):
        configuration = self.create_configuration()

        response = self.client.post(
            self.requirement_url,
            {
                "service_ministry": configuration.id,
                "function": self.function.id,
                "quantity": 3,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        self.assertTrue(
            ServiceFunctionRequirement.objects.filter(
                service_ministry=configuration,
                function=self.function,
                quantity=3,
            ).exists()
        )

    def test_rejects_function_from_another_ministry(self):
        configuration = self.create_configuration()

        response = self.client.post(
            self.requirement_url,
            {
                "service_ministry": configuration.id,
                "function": self.other_function.id,
                "quantity": 2,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_rejects_quantity_below_one(self):
        configuration = self.create_configuration()

        response = self.client.post(
            self.requirement_url,
            {
                "service_ministry": configuration.id,
                "function": self.function.id,
                "quantity": 0,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_can_update_standard_requirement_quantity(self):
        requirement = self.create_requirement(quantity=2)

        response = self.client.patch(
            f"{self.requirement_url}{requirement.id}/",
            {"quantity": 5},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        requirement.refresh_from_db()
        self.assertEqual(requirement.quantity, 5)

    def test_monthly_generation_copies_standard_configuration(self):
        configuration = self.create_configuration()
        self.create_requirement(configuration, quantity=3)

        response = self.client.post(
            "/api/schedules/occurrences/monthly-generate/",
            {
                "church": self.church.id,
                "year": 2027,
                "month": 1,
                "occurrences": [
                    {
                        "service_id": self.service.id,
                        "date": "2027-01-03",
                    }
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        occurrence = ServiceOccurrence.objects.get(
            service=self.service,
            date=date(2027, 1, 3),
        )

        participation = OccurrenceMinistry.objects.get(
            occurrence=occurrence,
            ministry=self.ministry,
        )

        requirement = OccurrenceFunctionRequirement.objects.get(
            occurrence_ministry=participation,
            function=self.function,
        )

        self.assertEqual(requirement.quantity, 3)

    def test_standard_changes_do_not_change_existing_occurrences(self):
        configuration = self.create_configuration()
        standard_requirement = self.create_requirement(
            configuration,
            quantity=2,
        )

        self.client.post(
            "/api/schedules/occurrences/monthly-generate/",
            {
                "church": self.church.id,
                "year": 2027,
                "month": 1,
                "occurrences": [
                    {
                        "service_id": self.service.id,
                        "date": "2027-01-03",
                    }
                ],
            },
            format="json",
        )

        occurrence = ServiceOccurrence.objects.get(
            service=self.service,
            date=date(2027, 1, 3),
        )

        participation = OccurrenceMinistry.objects.get(
            occurrence=occurrence,
            ministry=self.ministry,
        )

        occurrence_requirement = OccurrenceFunctionRequirement.objects.get(
            occurrence_ministry=participation,
            function=self.function,
        )

        self.client.patch(
            f"{self.requirement_url}{standard_requirement.id}/",
            {"quantity": 6},
            format="json",
        )

        occurrence_requirement.refresh_from_db()

        self.assertEqual(occurrence_requirement.quantity, 2)

    def test_duplicate_service_copies_standard_configuration(self):
        configuration = self.create_configuration()
        self.create_requirement(configuration, quantity=4)

        response = self.client.post(
            f"/api/services/{self.service.id}/duplicate/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        duplicated_service = Service.objects.get(
            pk=response.data["id"],
        )

        duplicated_configuration = ServiceMinistryConfiguration.objects.get(
            service=duplicated_service,
            ministry=self.ministry,
        )

        duplicated_requirement = ServiceFunctionRequirement.objects.get(
            service_ministry=duplicated_configuration,
            function=self.function,
        )

        self.assertEqual(duplicated_requirement.quantity, 4)
