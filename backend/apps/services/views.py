
from django.db.models import Q

from rest_framework import filters, viewsets
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.churches.models import ChurchMembership
from apps.services.models import Service
from apps.services.serializers import ServiceSerializer
from apps.services.permissions import ServicePermission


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

        if user.is_superuser:
            return queryset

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

        service_type = self.request.query_params.get("service_type")

        if service_type:
            queryset = queryset.filter(service_type=service_type)

        status = self.request.query_params.get("status")

        if status == "active":
            queryset = queryset.filter(is_active=True)
        elif status == "inactive":
            queryset = queryset.filter(is_active=False)
        elif status not in (None, "", "all"):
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
