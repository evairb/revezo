from rest_framework import generics, permissions
import calendar

from datetime import date

from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.db import transaction


from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError
from rest_framework.exceptions import PermissionDenied
from rest_framework import status

from apps.churches.models import Church
from apps.services.models import Service
from apps.ministries.models import MinistryMembership
from apps.churches.models import ChurchMembership
from apps.notifications.services import (
    notify_assignment_published,
    notify_active_assignments,
)

from .models import (
    ServiceOccurrence,
    OccurrenceMinistry,
    OccurrenceFunctionRequirement,
    ServiceMinistryConfiguration,
    ServiceFunctionRequirement,
    OccurrenceAssignment,
)
from .serializers import (
    ServiceOccurrenceSerializer,
    OccurrenceMinistrySerializer,
    OccurrenceFunctionRequirementSerializer,
    OccurrenceFunctionRequirementUpdateSerializer,
    ServiceMinistryConfigurationSerializer,
    ServiceFunctionRequirementSerializer,
    ServiceFunctionRequirementUpdateSerializer,
    OccurrenceAssignmentSerializer,
    OccurrenceAssignmentCreateSerializer,
)
from .permissions import IsSystemMasterOrOccurrenceMinistryAdmin
from django.utils import timezone
from .eligibility import get_member_ineligibility_reason


class ServiceOccurrenceListView(generics.ListAPIView):
    serializer_class = ServiceOccurrenceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        queryset = ServiceOccurrence.objects.select_related(
            "service",
            "church",
        )

        if user.is_superuser:
            return queryset

        return queryset.filter(
            church__memberships__user=user,
            church__memberships__is_active=True,
            church__is_active=True,
        ).distinct()


class OccurrenceMinistryListCreateView(generics.ListCreateAPIView):
    serializer_class = OccurrenceMinistrySerializer
    permission_classes = [IsSystemMasterOrOccurrenceMinistryAdmin]

    def get_queryset(self):
        user = self.request.user

        queryset = OccurrenceMinistry.objects.select_related(
            "occurrence",
            "occurrence__church",
            "ministry",
            "ministry__church",
        )

        if not user.is_superuser:
            queryset = queryset.filter(
                Q(
                    occurrence__church__memberships__user=user,
                    occurrence__church__memberships__role=ChurchMembership.Role.ADMIN,
                    occurrence__church__memberships__is_active=True,
                    occurrence__church__is_active=True,
                )
                | Q(
                    ministry__memberships__user=user,
                    ministry__memberships__role=MinistryMembership.Role.ADMIN,
                    ministry__memberships__is_active=True,
                    ministry__is_active=True,
                    ministry__church__is_active=True,
                )
            ).distinct()

        occurrence_id = self.request.query_params.get("occurrence")

        if occurrence_id:
            queryset = queryset.filter(occurrence_id=occurrence_id)

        ministry_id = self.request.query_params.get("ministry")

        if ministry_id:
            queryset = queryset.filter(ministry_id=ministry_id)

        return queryset

    def perform_create(self, serializer):
        user = self.request.user
        ministry = serializer.validated_data["ministry"]

        permission = IsSystemMasterOrOccurrenceMinistryAdmin()

        if not user.is_superuser:
            authorized = permission.has_scope_permission(user, ministry)

            if not authorized:
                raise PermissionDenied(
                    "Você não tem autorização para configurar este ministério."
                )

        serializer.save()


class OccurrenceFunctionRequirementListCreateView(generics.ListCreateAPIView):
    serializer_class = OccurrenceFunctionRequirementSerializer
    permission_classes = [IsSystemMasterOrOccurrenceMinistryAdmin]

    def get_queryset(self):
        user = self.request.user

        queryset = OccurrenceFunctionRequirement.objects.select_related(
            "occurrence_ministry",
            "occurrence_ministry__occurrence",
            "occurrence_ministry__ministry",
            "function",
        )

        if not user.is_superuser:
            queryset = queryset.filter(
                Q(
                    occurrence_ministry__occurrence__church__memberships__user=user,
                    occurrence_ministry__occurrence__church__memberships__role=ChurchMembership.Role.ADMIN,
                    occurrence_ministry__occurrence__church__memberships__is_active=True,
                    occurrence_ministry__occurrence__church__is_active=True,
                )
                | Q(
                    occurrence_ministry__ministry__memberships__user=user,
                    occurrence_ministry__ministry__memberships__role=MinistryMembership.Role.ADMIN,
                    occurrence_ministry__ministry__memberships__is_active=True,
                    occurrence_ministry__ministry__is_active=True,
                    occurrence_ministry__ministry__church__is_active=True,
                )
            ).distinct()

        occurrence_id = self.request.query_params.get("occurrence")

        if occurrence_id:
            queryset = queryset.filter(occurrence_ministry__occurrence_id=occurrence_id)

        ministry_id = self.request.query_params.get("ministry")

        if ministry_id:
            queryset = queryset.filter(occurrence_ministry__ministry_id=ministry_id)

        return queryset

    def perform_create(self, serializer):
        user = self.request.user
        occurrence_ministry = serializer.validated_data["occurrence_ministry"]

        permission = IsSystemMasterOrOccurrenceMinistryAdmin()

        if not user.is_superuser:
            authorized = permission.has_scope_permission(
                user,
                occurrence_ministry,
            )

            if not authorized:
                raise PermissionDenied(
                    "Você não tem autorização para configurar este ministério."
                )

        serializer.save()


class OccurrenceFunctionRequirementUpdateView(generics.UpdateAPIView):
    queryset = OccurrenceFunctionRequirement.objects.select_related(
        "occurrence_ministry",
        "occurrence_ministry__ministry",
        "occurrence_ministry__occurrence",
        "function",
    )
    serializer_class = OccurrenceFunctionRequirementUpdateSerializer
    permission_classes = [IsSystemMasterOrOccurrenceMinistryAdmin]


class MonthlyOccurrencePreviewView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user

        church_id = request.query_params.get("church")
        year = request.query_params.get("year")
        month = request.query_params.get("month")

        if not church_id or not year or not month:
            raise ValidationError({"detail": "Informe church, year e month."})

        try:
            year = int(year)
            month = int(month)
            church_id = int(church_id)

            if year < 1 or year > 9999:
                raise ValueError()

            if month < 1 or month > 12:
                raise ValueError()

        except (ValueError, TypeError):
            raise ValidationError({"detail": "Informe uma igreja, ano e mês válidos."})

        church = get_object_or_404(
            Church,
            pk=church_id,
            is_active=True,
        )

        if not user.is_superuser:
            is_church_admin = ChurchMembership.objects.filter(
                user=user,
                church=church,
                role=ChurchMembership.Role.ADMIN,
                is_active=True,
                church__is_active=True,
            ).exists()

            if not is_church_admin:
                raise PermissionDenied(
                    "Você não tem permissão para gerar escalas nesta igreja."
                )

        first_day = date(year, month, 1)
        last_day_number = calendar.monthrange(year, month)[1]
        last_day = date(year, month, last_day_number)

        services = Service.objects.filter(
            church=church,
            is_active=True,
        )

        existing_occurrences = ServiceOccurrence.objects.filter(
            church=church,
            date__range=(first_day, last_day),
        )

        existing_keys = set(
            existing_occurrences.values_list(
                "service_id",
                "date",
            )
        )

        candidates = []

        fixed_services = services.filter(
            service_type=Service.ServiceType.FIXED,
        )

        special_services = services.filter(
            service_type=Service.ServiceType.SPECIAL,
            date__range=(first_day, last_day),
        )

        for service in fixed_services:
            for day in range(1, last_day_number + 1):
                occurrence_date = date(year, month, day)

                if occurrence_date.weekday() == service.day_of_week:
                    candidates.append(
                        {
                            "service_id": service.id,
                            "name": service.name,
                            "service_type": service.service_type,
                            "description": service.description,
                            "date": occurrence_date.isoformat(),
                            "time": service.time.isoformat(),
                            "day_of_week": service.day_of_week,
                            "already_generated": (
                                service.id,
                                occurrence_date,
                            )
                            in existing_keys,
                        }
                    )

        for service in special_services:
            candidates.append(
                {
                    "service_id": service.id,
                    "name": service.name,
                    "service_type": service.service_type,
                    "description": service.description,
                    "date": service.date.isoformat(),
                    "time": service.time.isoformat(),
                    "day_of_week": None,
                    "already_generated": (
                        service.id,
                        service.date,
                    )
                    in existing_keys,
                }
            )

        candidates.sort(
            key=lambda item: (
                item["date"],
                item["time"],
                item["name"],
            )
        )

        return Response(
            {
                "church": church.id,
                "church_name": church.name,
                "year": year,
                "month": month,
                "total": len(candidates),
                "occurrences": candidates,
            }
        )


class MonthlyOccurrenceGenerateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user

        church_id = request.data.get("church")
        year = request.data.get("year")
        month = request.data.get("month")
        selected_occurrences = request.data.get("occurrences")

        if (
            church_id is None
            or year is None
            or month is None
            or not isinstance(selected_occurrences, list)
        ):
            raise ValidationError(
                {"detail": "Informe church, year, month e occurrences."}
            )

        try:
            church_id = int(church_id)
            year = int(year)
            month = int(month)

            if not 1 <= year <= 9999 or not 1 <= month <= 12:
                raise ValueError()

        except (ValueError, TypeError):
            raise ValidationError({"detail": "Igreja, ano ou mês inválidos."})

        church = get_object_or_404(
            Church,
            pk=church_id,
            is_active=True,
        )

        if not user.is_superuser:
            is_church_admin = ChurchMembership.objects.filter(
                user=user,
                church=church,
                role=ChurchMembership.Role.ADMIN,
                is_active=True,
                church__is_active=True,
            ).exists()

            if not is_church_admin:
                raise PermissionDenied(
                    "Você não tem permissão para gerar ocorrências nesta igreja."
                )

        first_day = date(year, month, 1)

        import calendar

        last_day = date(
            year,
            month,
            calendar.monthrange(year, month)[1],
        )

        validated_selections = []
        selected_keys = set()

        with transaction.atomic():
            for item in selected_occurrences:
                if not isinstance(item, dict):
                    raise ValidationError(
                        {"occurrences": "Cada ocorrência deve ser um objeto."}
                    )

                service_id = item.get("service_id")
                occurrence_date_value = item.get("date")

                try:
                    service_id = int(service_id)
                    occurrence_date = date.fromisoformat(occurrence_date_value)
                except (ValueError, TypeError):
                    raise ValidationError({"occurrences": "Culto ou data inválidos."})

                if not first_day <= occurrence_date <= last_day:
                    raise ValidationError(
                        {
                            "occurrences": (
                                "A data selecionada não pertence ao mês informado."
                            )
                        }
                    )

                key = (service_id, occurrence_date)

                if key in selected_keys:
                    raise ValidationError(
                        {"occurrences": "Existem seleções duplicadas."}
                    )

                selected_keys.add(key)

                service = (
                    Service.objects.select_for_update()
                    .filter(
                        pk=service_id,
                        church=church,
                        is_active=True,
                    )
                    .first()
                )

                if service is None:
                    raise ValidationError(
                        {
                            "occurrences": (
                                "Um dos cultos não existe, está inativo "
                                "ou não pertence à igreja."
                            )
                        }
                    )

                if service.service_type == Service.ServiceType.FIXED:
                    if (
                        service.day_of_week is None
                        or occurrence_date.weekday() != service.day_of_week
                    ):
                        raise ValidationError(
                            {
                                "occurrences": (
                                    f"A data selecionada não corresponde "
                                    f"ao dia cadastrado para {service.name}."
                                )
                            }
                        )

                    day_of_week = service.day_of_week

                elif service.service_type == Service.ServiceType.SPECIAL:
                    if service.date != occurrence_date:
                        raise ValidationError(
                            {
                                "occurrences": (
                                    f"A data selecionada não corresponde "
                                    f"à data cadastrada para {service.name}."
                                )
                            }
                        )

                    day_of_week = None

                else:
                    raise ValidationError({"occurrences": "Tipo de culto inválido."})

                validated_selections.append(
                    {
                        "service": service,
                        "date": occurrence_date,
                        "day_of_week": day_of_week,
                    }
                )

            created = []
            already_generated = []

            for selection in validated_selections:
                service = selection["service"]
                occurrence_date = selection["date"]

                existing = ServiceOccurrence.objects.filter(
                    service=service,
                    church=church,
                    date=occurrence_date,
                ).first()

                if existing:
                    already_generated.append(
                        {
                            "occurrence_id": existing.id,
                            "service_id": service.id,
                            "date": occurrence_date.isoformat(),
                        }
                    )
                    continue

                occurrence = ServiceOccurrence.objects.create(
                    service=service,
                    church=church,
                    name=service.name,
                    service_type=service.service_type,
                    description=service.description,
                    date=occurrence_date,
                    time=service.time,
                    day_of_week=selection["day_of_week"],
                )

                standard_configurations = ServiceMinistryConfiguration.objects.filter(
                    service=service
                ).prefetch_related("function_requirements")

                for standard_configuration in standard_configurations:
                    occurrence_ministry = OccurrenceMinistry.objects.create(
                        occurrence=occurrence,
                        ministry=standard_configuration.ministry,
                    )

                    for (
                        requirement
                    ) in standard_configuration.function_requirements.all():
                        OccurrenceFunctionRequirement.objects.create(
                            occurrence_ministry=occurrence_ministry,
                            function=requirement.function,
                            quantity=requirement.quantity,
                        )

                created.append(
                    {
                        "id": occurrence.id,
                        "service_id": service.id,
                        "name": occurrence.name,
                        "date": occurrence.date.isoformat(),
                        "time": occurrence.time.isoformat(),
                    }
                )

        return Response(
            {
                "message": "Processamento das ocorrências concluído.",
                "created_count": len(created),
                "already_generated_count": len(already_generated),
                "created": created,
                "already_generated": already_generated,
            },
            status=(status.HTTP_201_CREATED if created else status.HTTP_200_OK),
        )


class ServiceMinistryConfigurationListCreateView(generics.ListCreateAPIView):
    serializer_class = ServiceMinistryConfigurationSerializer
    permission_classes = [IsSystemMasterOrOccurrenceMinistryAdmin]

    def get_queryset(self):
        user = self.request.user

        queryset = ServiceMinistryConfiguration.objects.select_related(
            "service",
            "service__church",
            "ministry",
            "ministry__church",
        )

        if not user.is_superuser:
            queryset = queryset.filter(
                Q(
                    service__church__memberships__user=user,
                    service__church__memberships__role=ChurchMembership.Role.ADMIN,
                    service__church__memberships__is_active=True,
                    service__church__is_active=True,
                )
                | Q(
                    ministry__memberships__user=user,
                    ministry__memberships__role=MinistryMembership.Role.ADMIN,
                    ministry__memberships__is_active=True,
                    ministry__is_active=True,
                    ministry__church__is_active=True,
                )
            ).distinct()

        service_id = self.request.query_params.get("service")
        ministry_id = self.request.query_params.get("ministry")

        if service_id:
            queryset = queryset.filter(service_id=service_id)

        if ministry_id:
            queryset = queryset.filter(ministry_id=ministry_id)

        return queryset

    def perform_create(self, serializer):
        user = self.request.user
        ministry = serializer.validated_data["ministry"]

        permission = IsSystemMasterOrOccurrenceMinistryAdmin()

        if not user.is_superuser and not permission.has_scope_permission(
            user,
            ministry,
        ):
            raise PermissionDenied(
                "Você não tem autorização para configurar este ministério."
            )

        serializer.save()


class ServiceFunctionRequirementListCreateView(generics.ListCreateAPIView):
    serializer_class = ServiceFunctionRequirementSerializer
    permission_classes = [IsSystemMasterOrOccurrenceMinistryAdmin]

    def get_queryset(self):
        user = self.request.user

        queryset = ServiceFunctionRequirement.objects.select_related(
            "service_ministry",
            "service_ministry__service",
            "service_ministry__ministry",
            "function",
        )

        if not user.is_superuser:
            queryset = queryset.filter(
                Q(
                    service_ministry__service__church__memberships__user=user,
                    service_ministry__service__church__memberships__role=ChurchMembership.Role.ADMIN,
                    service_ministry__service__church__memberships__is_active=True,
                    service_ministry__service__church__is_active=True,
                )
                | Q(
                    service_ministry__ministry__memberships__user=user,
                    service_ministry__ministry__memberships__role=MinistryMembership.Role.ADMIN,
                    service_ministry__ministry__memberships__is_active=True,
                    service_ministry__ministry__is_active=True,
                    service_ministry__ministry__church__is_active=True,
                )
            ).distinct()

        service_id = self.request.query_params.get("service")
        ministry_id = self.request.query_params.get("ministry")

        if service_id:
            queryset = queryset.filter(service_ministry__service_id=service_id)

        if ministry_id:
            queryset = queryset.filter(service_ministry__ministry_id=ministry_id)

        return queryset

    def perform_create(self, serializer):
        user = self.request.user
        service_ministry = serializer.validated_data["service_ministry"]

        permission = IsSystemMasterOrOccurrenceMinistryAdmin()

        if not user.is_superuser and not permission.has_scope_permission(
            user,
            service_ministry,
        ):
            raise PermissionDenied(
                "Você não tem autorização para configurar este ministério."
            )

        serializer.save()


class ServiceFunctionRequirementUpdateView(generics.UpdateAPIView):
    queryset = ServiceFunctionRequirement.objects.select_related(
        "service_ministry",
        "service_ministry__service",
        "service_ministry__ministry",
        "function",
    )
    serializer_class = ServiceFunctionRequirementUpdateSerializer
    permission_classes = [IsSystemMasterOrOccurrenceMinistryAdmin]


class OccurrenceAssignmentListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_requirement(self, requirement_id):
        return get_object_or_404(
            OccurrenceFunctionRequirement.objects.select_related(
                "occurrence_ministry",
                "occurrence_ministry__ministry",
                "occurrence_ministry__occurrence",
                "function",
            ),
            pk=requirement_id,
        )

    def check_scope(self, user, requirement):
        permission = IsSystemMasterOrOccurrenceMinistryAdmin()

        if not user.is_superuser and not permission.has_scope_permission(
            user, requirement
        ):
            raise PermissionDenied(
                "Você não tem autorização para administrar esta escala."
            )

    def get(self, request):
        requirement_id = request.query_params.get("requirement")

        if not requirement_id:
            raise ValidationError(
                {"requirement": "Informe o ID da necessidade da função."}
            )

        requirement = self.get_requirement(requirement_id)
        self.check_scope(request.user, requirement)

        assignments = (
            OccurrenceAssignment.objects.filter(requirement=requirement)
            .select_related(
                "membership",
                "membership__user",
                "created_by",
                "closed_by",
                "replaced_by",
            )
            .order_by("created_at")
        )

        active_count = assignments.filter(
            status=OccurrenceAssignment.Status.ACTIVE
        ).count()

        return Response(
            {
                "requirement": requirement.id,
                "quantity": requirement.quantity,
                "filled_count": active_count,
                "open_slots": max(requirement.quantity - active_count, 0),
                "assignments": OccurrenceAssignmentSerializer(
                    assignments, many=True
                ).data,
            }
        )

    def post(self, request):
        requirement_id = request.data.get("requirement")

        if not requirement_id:
            raise ValidationError({"requirement": "Informe a necessidade da função."})

        with transaction.atomic():
            # Serializa as operações que disputam vagas da mesma função.
            requirement = get_object_or_404(
                OccurrenceFunctionRequirement.objects.select_for_update(),
                pk=requirement_id,
            )
            participation = OccurrenceMinistry.objects.select_for_update().get(
                pk=requirement.occurrence_ministry_id
            )

            self.check_scope(request.user, requirement)

            serializer = OccurrenceAssignmentCreateSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)

            assignment = OccurrenceAssignment.objects.create(
                requirement=requirement,
                membership=serializer.validated_data["membership"],
                created_by=request.user,
            )

            if (
                participation.publication_status
                == OccurrenceMinistry.PublicationStatus.PUBLISHED
            ):
                notify_assignment_published(assignment)

        return Response(
            OccurrenceAssignmentSerializer(assignment).data,
            status=status.HTTP_201_CREATED,
        )


class OccurrenceAssignmentCandidatesView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        requirement_id = request.query_params.get("requirement")

        if not requirement_id:
            raise ValidationError(
                {"requirement": "Informe o ID da necessidade da função."}
            )

        requirement = get_object_or_404(
            OccurrenceFunctionRequirement.objects.select_related(
                "occurrence_ministry",
                "occurrence_ministry__ministry",
                "function",
            ),
            pk=requirement_id,
        )

        permission = IsSystemMasterOrOccurrenceMinistryAdmin()

        if not request.user.is_superuser and not permission.has_scope_permission(
            request.user,
            requirement,
        ):
            raise PermissionDenied(
                "Você não tem autorização para consultar os integrantes."
            )

        ministry = requirement.occurrence_ministry.ministry
        function = requirement.function
        if not function.is_active:
            return Response([])

        occurrence = requirement.occurrence_ministry.occurrence

        memberships = (
            MinistryMembership.objects.filter(
                ministry=ministry,
                is_active=True,
                user__is_active=True,
                functions=function,
            )
            .exclude(
                occurrence_assignments__requirement=requirement,
                occurrence_assignments__status=OccurrenceAssignment.Status.ACTIVE,
            )
            .select_related("user")
            .distinct()
            .order_by("user__first_name", "user__last_name", "user__email")
        )

        results = []

        for membership in memberships:
            ineligibility_reason = get_member_ineligibility_reason(
                membership,
                occurrence,
            )

            if ineligibility_reason:
                continue
            user = membership.user
            full_name = f"{user.first_name} {user.last_name}".strip()

            results.append(
                {
                    "membership": membership.id,
                    "name": full_name or user.email,
                    "email": user.email,
                }
            )

        return Response(results)


class OccurrenceAssignmentReplaceView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        with transaction.atomic():
            current = get_object_or_404(
                OccurrenceAssignment.objects.select_related("requirement"),
                pk=pk,
            )

            # Bloqueia a necessidade, não apenas a atribuição antiga.
            requirement = get_object_or_404(
                OccurrenceFunctionRequirement.objects.select_for_update(),
                pk=current.requirement_id,
            )
            participation = OccurrenceMinistry.objects.select_for_update().get(
                pk=requirement.occurrence_ministry_id
            )

            assignment = get_object_or_404(
                OccurrenceAssignment.objects.select_for_update().select_related(
                    "requirement",
                    "requirement__occurrence_ministry",
                    "requirement__occurrence_ministry__ministry",
                ),
                pk=pk,
            )

            permission = IsSystemMasterOrOccurrenceMinistryAdmin()

            if not request.user.is_superuser and not permission.has_scope_permission(
                request.user, assignment
            ):
                raise PermissionDenied(
                    "Você não tem autorização para alterar esta escala."
                )

            if assignment.status != OccurrenceAssignment.Status.ACTIVE:
                raise ValidationError(
                    {"detail": ("Somente atribuições ativas podem ser substituídas.")}
                )

            assignment.status = OccurrenceAssignment.Status.REPLACED
            assignment.closed_by = request.user
            assignment.closed_at = timezone.now()
            assignment.save(update_fields=["status", "closed_by", "closed_at"])

            serializer = OccurrenceAssignmentCreateSerializer(
                data={
                    "requirement": requirement.id,
                    "membership": request.data.get("membership"),
                }
            )
            serializer.is_valid(raise_exception=True)

            replacement = OccurrenceAssignment.objects.create(
                requirement=requirement,
                membership=serializer.validated_data["membership"],
                created_by=request.user,
            )

            if (
                participation.publication_status
                == OccurrenceMinistry.PublicationStatus.PUBLISHED
            ):
                notify_assignment_published(replacement)

            assignment.replaced_by = replacement
            assignment.save(update_fields=["replaced_by"])

        return Response(
            {
                "replaced": OccurrenceAssignmentSerializer(assignment).data,
                "replacement": OccurrenceAssignmentSerializer(replacement).data,
            }
        )


class OccurrenceAssignmentCancelView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        with transaction.atomic():
            current = get_object_or_404(
                OccurrenceAssignment.objects.select_related("requirement"),
                pk=pk,
            )

            # Mantém o mesmo bloqueio utilizado na criação e substituição.
            OccurrenceFunctionRequirement.objects.select_for_update().get(
                pk=current.requirement_id
            )

            assignment = get_object_or_404(
                OccurrenceAssignment.objects.select_for_update().select_related(
                    "requirement",
                    "requirement__occurrence_ministry",
                    "requirement__occurrence_ministry__ministry",
                ),
                pk=pk,
            )

            permission = IsSystemMasterOrOccurrenceMinistryAdmin()

            if not request.user.is_superuser and not permission.has_scope_permission(
                request.user, assignment
            ):
                raise PermissionDenied(
                    "Você não tem autorização para alterar esta escala."
                )

            if assignment.status != OccurrenceAssignment.Status.ACTIVE:
                raise ValidationError(
                    {"detail": ("Somente atribuições ativas podem ser canceladas.")}
                )

            assignment.status = OccurrenceAssignment.Status.CANCELLED
            assignment.closed_by = request.user
            assignment.closed_at = timezone.now()
            assignment.save(update_fields=["status", "closed_by", "closed_at"])

        return Response(OccurrenceAssignmentSerializer(assignment).data)


class OccurrenceMinistryPublishView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        with transaction.atomic():
            participation = get_object_or_404(
                OccurrenceMinistry.objects.select_for_update().select_related(
                    "occurrence",
                    "occurrence__church",
                    "ministry",
                    "ministry__church",
                ),
                pk=pk,
            )

            permission = IsSystemMasterOrOccurrenceMinistryAdmin()

            if not request.user.is_superuser and not permission.has_scope_permission(
                request.user,
                participation,
            ):
                raise PermissionDenied(
                    "Você não tem autorização para publicar a escala deste ministério."
                )

            if (
                participation.publication_status
                != OccurrenceMinistry.PublicationStatus.PUBLISHED
            ):
                participation.publication_status = (
                    OccurrenceMinistry.PublicationStatus.PUBLISHED
                )
                participation.published_at = timezone.now()
                participation.published_by = request.user

                participation.save(
                    update_fields=[
                        "publication_status",
                        "published_at",
                        "published_by",
                    ]
                )

            # Também garante que atribuições ativas existentes
            # tenham suas notificações, sem duplicá-las.
            notify_active_assignments(participation)

        return Response(
            {
                "id": participation.id,
                "publication_status": participation.publication_status,
                "published_at": participation.published_at,
                "published_by": participation.published_by_id,
            }
        )


class PublishedOccurrenceScheduleView(APIView):
    """
    Exibe somente os ministérios publicados de uma ocorrência
    para integrantes ativos da igreja.
    """

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, occurrence_id):
        occurrence = get_object_or_404(
            ServiceOccurrence.objects.select_related("church"),
            pk=occurrence_id,
        )

        is_member = ChurchMembership.objects.filter(
            user=request.user,
            church=occurrence.church,
            is_active=True,
            church__is_active=True,
        ).exists()

        if not request.user.is_superuser and not is_member:
            raise PermissionDenied("Você não tem acesso à escala desta igreja.")

        participations = (
            OccurrenceMinistry.objects.filter(
                occurrence=occurrence,
                publication_status=(OccurrenceMinistry.PublicationStatus.PUBLISHED),
            )
            .select_related("ministry")
            .prefetch_related(
                "function_requirements__function",
                "function_requirements__assignments__membership__user",
            )
            .order_by("ministry__name")
        )

        ministries_data = []

        for participation in participations:
            requirements_data = []
            total_required = 0
            total_filled = 0

            for requirement in participation.function_requirements.all():
                active_assignments = [
                    assignment
                    for assignment in requirement.assignments.all()
                    if assignment.status == OccurrenceAssignment.Status.ACTIVE
                ]

                total_required += requirement.quantity
                total_filled += len(active_assignments)

                assignments_data = []

                for assignment in active_assignments:
                    user = assignment.membership.user
                    full_name = (f"{user.first_name} {user.last_name}").strip()

                    assignments_data.append(
                        {
                            "assignment_id": assignment.id,
                            "member_name": full_name or user.email,
                            "is_me": (assignment.membership.user_id == request.user.id),
                            "confirmation_status": (
                                assignment.confirmation_status
                                if assignment.membership.user_id == request.user.id
                                else None
                            ),
                        }
                    )

                requirements_data.append(
                    {
                        "requirement_id": requirement.id,
                        "function_id": requirement.function_id,
                        "function_name": requirement.function.name,
                        "quantity": requirement.quantity,
                        "filled_count": len(active_assignments),
                        "open_slots": max(
                            requirement.quantity - len(active_assignments),
                            0,
                        ),
                        "assignments": assignments_data,
                    }
                )

            ministries_data.append(
                {
                    "participation_id": participation.id,
                    "ministry_id": participation.ministry_id,
                    "ministry_name": participation.ministry.name,
                    "published_at": participation.published_at,
                    "total_required": total_required,
                    "total_filled": total_filled,
                    "open_slots": max(total_required - total_filled, 0),
                    "requirements": requirements_data,
                }
            )

        return Response(
            {
                "occurrence": {
                    "id": occurrence.id,
                    "name": occurrence.name,
                    "date": occurrence.date,
                    "time": occurrence.time,
                    "description": occurrence.description,
                    "church_name": occurrence.church.name,
                },
                "ministries": ministries_data,
            }
        )


class OccurrenceAssignmentConfirmationView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        confirmation = request.data.get("confirmation_status")

        allowed_statuses = [
            OccurrenceAssignment.ConfirmationStatus.CONFIRMED,
            OccurrenceAssignment.ConfirmationStatus.DECLINED,
        ]

        if confirmation not in allowed_statuses:
            raise ValidationError(
                {"confirmation_status": ("Informe confirmed ou declined.")}
            )

        with transaction.atomic():
            assignment = get_object_or_404(
                OccurrenceAssignment.objects.select_for_update().select_related(
                    "membership",
                    "requirement__occurrence_ministry",
                    "requirement__occurrence_ministry__occurrence",
                ),
                pk=pk,
            )

            if assignment.membership.user_id != request.user.id:
                raise PermissionDenied(
                    "Você só pode responder às suas próprias atribuições."
                )

            if assignment.status != OccurrenceAssignment.Status.ACTIVE:
                raise ValidationError(
                    {"detail": ("Esta atribuição não está mais ativa.")}
                )

            participation = assignment.requirement.occurrence_ministry

            if (
                participation.publication_status
                != OccurrenceMinistry.PublicationStatus.PUBLISHED
            ):
                raise ValidationError(
                    {"detail": "Esta escala ainda não foi publicada."}
                )

            if (
                assignment.confirmation_status
                != OccurrenceAssignment.ConfirmationStatus.PENDING
            ):
                raise ValidationError(
                    {"detail": ("Você já respondeu a esta solicitação.")}
                )

            assignment.confirmation_status = confirmation
            assignment.confirmation_responded_at = timezone.now()

            assignment.save(
                update_fields=[
                    "confirmation_status",
                    "confirmation_responded_at",
                ]
            )

        return Response(
            {
                "assignment": assignment.id,
                "confirmation_status": assignment.confirmation_status,
                "confirmation_responded_at": (assignment.confirmation_responded_at),
            }
        )
