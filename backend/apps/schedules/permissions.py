
from apps.core.permission import IsSystemMasterOrMinistryAdmin

from .models import (
    OccurrenceMinistry,
    OccurrenceFunctionRequirement,
)


class IsSystemMasterOrOccurrenceMinistryAdmin(
    IsSystemMasterOrMinistryAdmin
):
    """
    Permite acesso ao Master, administrador da igreja
    ou administrador do ministério relacionado à ocorrência.
    """

    def has_scope_permission(self, user, obj):
        if isinstance(obj, OccurrenceMinistry):
            ministry = obj.ministry

        elif isinstance(obj, OccurrenceFunctionRequirement):
            ministry = obj.occurrence_ministry.ministry

        else:
            return super().has_scope_permission(user, obj)

        return (
            self.is_church_admin(user, ministry.church)
            or self.is_ministry_admin(user, ministry)
        )
