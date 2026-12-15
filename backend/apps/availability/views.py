from django.db.models import Q
from django.shortcuts import get_object_or_404

from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.ministries.models import Ministry, MinistryMembership
from apps.core.permission import IsSystemMasterOrMinistryAdmin

from .models import Unavailability
from .serializers import UnavailabilitySerializer


class UnavailabilityListCreateView(generics.ListCreateAPIView):
    serializer_class = UnavailabilitySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        ministry_id = self.request.query_params.get("ministry")

        queryset = Unavailability.objects.select_related("user")

        # Consulta administrativa por ministério.
        if ministry_id:
            try:
                ministry_id = int(ministry_id)
            except (TypeError, ValueError):
                raise ValidationError({
                    "ministry": "Informe um ministério válido."
                })

            ministry = get_object_or_404(
                Ministry.objects.select_related("church"),
                pk=ministry_id,
            )

            permission = IsSystemMasterOrMinistryAdmin()

            if not user.is_superuser and not permission.has_scope_permission(
                user,
                ministry,
            ):
                raise PermissionDenied(
                    "Você não pode consultar a disponibilidade deste ministério."
                )

            active_members = MinistryMembership.objects.filter(
                ministry=ministry,
                is_active=True,
                user__is_active=True,
            ).values_list("user_id", flat=True)

            queryset = queryset.filter(user_id__in=active_members)

        else:
            # Consulta pessoal: somente os registros do usuário autenticado.
            queryset = queryset.filter(user=user)

        date_from = self.request.query_params.get("date_from")
        date_to = self.request.query_params.get("date_to")

        if date_from:
            queryset = queryset.filter(date__gte=date_from)

        if date_to:
            queryset = queryset.filter(date__lte=date_to)

        return queryset

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class UnavailabilityDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = UnavailabilitySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Unavailability.objects.filter(
            user=self.request.user,
        )
