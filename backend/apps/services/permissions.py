
from rest_framework.permissions import BasePermission, SAFE_METHODS

from apps.churches.models import ChurchMembership


class ServicePermission(BasePermission):
    """
    Administradores de igreja podem gerenciar cultos.
    Membros ativos podem apenas visualizar cultos da própria igreja.
    Administrador Master possui acesso global.
    """

    message = "Você não possui permissão para realizar esta operação."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
        )

    def has_object_permission(self, request, view, obj):
        user = request.user

        if user.is_superuser:
            return True

        membership = ChurchMembership.objects.filter(
            user=user,
            church=obj.church,
            is_active=True,
            church__is_active=True,
        )

        if request.method in SAFE_METHODS:
            return membership.exists()

        return membership.filter(
            role=ChurchMembership.Role.ADMIN
        ).exists()
