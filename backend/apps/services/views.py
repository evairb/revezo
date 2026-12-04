
from django.db.models import Q

from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from apps.churches.models import ChurchMembership
from apps.services.models import Service
from apps.services.serializers import ServiceSerializer
from apps.services.permissions import ServicePermission
from django.db import transaction


class ServiceViewSet(viewsets.ModelViewSet):
    serializer_class = ServiceSerializer
    permission_classes = [ServicePermission]

    filter_backends = [
        filters.SearchFilter,
        filters.OrderingFilter,
    ]

    search_fields = ["name"]
    ordering_fields = [
        "name",
        "day_of_week",
        "date",
        "time",
        "created_at",
    ]
    ordering = ["name"]

    def get_queryset(self):
        user = self.request.user
        queryset = Service.objects.select_related("church")

        if not user.is_superuser:
            memberships = ChurchMembership.objects.filter(
                user=user,
                is_active=True,
                church__is_active=True,
            )

            member_church_ids = memberships.values_list(
                "church_id",
                flat=True,
            )

            admin_church_ids = memberships.filter(
                role=ChurchMembership.Role.ADMIN,
            ).values_list(
                "church_id",
                flat=True,
            )

            queryset = queryset.filter(
                church_id__in=member_church_ids,
            ).filter(
                Q(is_active=True)
                | Q(church_id__in=admin_church_ids)
            )

        church_id = self.request.query_params.get("church")

        if church_id:
            queryset = queryset.filter(church_id=church_id)

        service_type = self.request.query_params.get("service_type")

        if service_type:
            queryset = queryset.filter(service_type=service_type)

        service_status = self.request.query_params.get("status")

        if service_status == "active":
            queryset = queryset.filter(is_active=True)
        elif service_status == "inactive":
            queryset = queryset.filter(is_active=False)
        elif service_status not in (None, "", "all"):
            from rest_framework.exceptions import ValidationError

            raise ValidationError({
                "status": "Utilize active, inactive ou all."
            })

        return queryset.distinct()

    def _save_service(self, serializer):
        user = self.request.user

        church = serializer.validated_data.get(
            "church",
            serializer.instance.church if serializer.instance else None,
        )

        if user.is_superuser:
            serializer.save()
            return

        is_church_admin = ChurchMembership.objects.filter(
            user=user,
            church=church,
            role=ChurchMembership.Role.ADMIN,
            is_active=True,
            church__is_active=True,
        ).exists()

        if not is_church_admin:
            raise PermissionDenied(
                "Você não tem permissão para administrar cultos nesta igreja."
            )

        serializer.save()

    def perform_create(self, serializer):
        self._save_service(serializer)

    def perform_update(self, serializer):
        self._save_service(serializer)

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save(update_fields=["is_active", "updated_at"])

    @action(
        detail=True,
        methods=["post"],
        url_path="duplicate",
    )
    def duplicate(self, request, pk=None):
        original = self.get_object()

        payload = {
            "church": original.church_id,
            "name": original.name,
            "description": original.description,
            "service_type": original.service_type,
            "day_of_week": original.day_of_week,
            "date": (
                request.data.get("date")
                if original.service_type == Service.ServiceType.SPECIAL
                else None
            ),
            "time": original.time,
            "is_active": True,
        }

        serializer = self.get_serializer(data=payload)
        serializer.is_valid(raise_exception=True)

        from apps.schedules.models import (
            ServiceMinistryConfiguration,
            ServiceFunctionRequirement,
        )

        with transaction.atomic():
            self._save_service(serializer)
            duplicated = serializer.instance

            original_configurations = (
                ServiceMinistryConfiguration.objects
                .filter(service=original)
                .prefetch_related("function_requirements")
            )

            for original_configuration in original_configurations:
                duplicated_configuration = (
                    ServiceMinistryConfiguration.objects.create(
                        service=duplicated,
                        ministry=original_configuration.ministry,
                    )
                )

                for requirement in (
                    original_configuration.function_requirements.all()
                ):
                    ServiceFunctionRequirement.objects.create(
                        service_ministry=duplicated_configuration,
                        function=requirement.function,
                        quantity=requirement.quantity,
                    )

        return Response(
            self.get_serializer(duplicated).data,
            status=status.HTTP_201_CREATED,
        )
