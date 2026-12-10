from apps.schedules.models import OccurrenceAssignment

from .models import Notification


def notify_assignment_published(assignment):
    occurrence_ministry = (
        assignment.requirement.occurrence_ministry
    )

    occurrence = occurrence_ministry.occurrence
    ministry = occurrence_ministry.ministry

    Notification.objects.get_or_create(
        assignment=assignment,
        notification_type=(
            Notification.NotificationType.SCHEDULE_PUBLISHED
        ),
        defaults={
            "recipient": assignment.membership.user,
            "church": occurrence.church,
            "occurrence": occurrence,
            "title": "Nova escala publicada",
            "message": (
                f"Você foi escalado(a) para {occurrence.name}, "
                f"na função {assignment.requirement.function.name}, "
                f"pelo ministério {ministry.name}. "
                "Acesse a escala para confirmar ou recusar."
            ),
        },
    )


def notify_active_assignments(occurrence_ministry):
    assignments = (
        OccurrenceAssignment.objects.filter(
            requirement__occurrence_ministry=occurrence_ministry,
            status=OccurrenceAssignment.Status.ACTIVE,
        )
        .select_related(
            "membership__user",
            "requirement__function",
            "requirement__occurrence_ministry__occurrence",
            "requirement__occurrence_ministry__ministry",
        )
    )

    for assignment in assignments:
        notify_assignment_published(assignment)
