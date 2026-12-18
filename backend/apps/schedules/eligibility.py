
from datetime import datetime, timedelta

from apps.availability.models import Unavailability

from .models import OccurrenceAssignment


def get_occurrence_interval(occurrence):
    """
    Retorna o intervalo de ocupação previsto da ocorrência.
    Os horários são tratados como horários locais cadastrados no culto.
    """
    start = datetime.combine(
        occurrence.date,
        occurrence.time,
    )

    end = start + timedelta(
        minutes=occurrence.duration_minutes,
    )

    return start, end


def intervals_overlap(start_a, end_a, start_b, end_b):
    """
    Intervalos adjacentes não são considerados conflitantes.
    """
    return start_a < end_b and start_b < end_a


def get_unavailability_conflict(user_id, start, end):
    """
    Verifica indisponibilidades globais do usuário,
    inclusive quando a ocorrência atravessa a meia-noite.
    """
    last_date = (
        end - timedelta(microseconds=1)
    ).date()

    unavailabilities = Unavailability.objects.filter(
        user_id=user_id,
        date__range=(start.date(), last_date),
    )

    for item in unavailabilities:
        if item.is_all_day:
            return (
                f"Integrante indisponível em {item.date:%d/%m/%Y}."
            )

        unavailable_start = datetime.combine(
            item.date,
            item.start_time,
        )

        unavailable_end = datetime.combine(
            item.date,
            item.end_time,
        )

        if intervals_overlap(
            start,
            end,
            unavailable_start,
            unavailable_end,
        ):
            return (
                f"Integrante indisponível em "
                f"{item.date:%d/%m/%Y}, entre "
                f"{item.start_time:%H:%M} e "
                f"{item.end_time:%H:%M}."
            )

    return None


def get_schedule_conflict(membership, occurrence, exclude_assignment_id=None):
    """
    Verifica atribuições ativas do mesmo usuário,
    inclusive em outros ministérios e igrejas.

    Permite múltiplas funções no mesmo ministério
    e na mesma ocorrência.
    """
    start, end = get_occurrence_interval(occurrence)

    assignments = (
        OccurrenceAssignment.objects.filter(
            membership__user_id=membership.user_id,
            status=OccurrenceAssignment.Status.ACTIVE,
        )
        .select_related(
            "requirement__occurrence_ministry__occurrence",
            "requirement__occurrence_ministry__ministry",
        )
    )

    if exclude_assignment_id:
        assignments = assignments.exclude(
            pk=exclude_assignment_id,
        )

    for assignment in assignments:
        other_occurrence = (
            assignment.requirement
            .occurrence_ministry.occurrence
        )

        other_ministry = (
            assignment.requirement
            .occurrence_ministry.ministry
        )

        # Mais de uma função no mesmo ministério
        # e na mesma ocorrência é permitido.
        if (
            other_occurrence.id == occurrence.id
            and other_ministry.id == membership.ministry_id
        ):
            continue

        other_start, other_end = get_occurrence_interval(
            other_occurrence
        )

        if intervals_overlap(
            start,
            end,
            other_start,
            other_end,
        ):
            return (
                f"Integrante já escalado para "
                f"{other_occurrence.name}, em "
                f"{other_occurrence.date:%d/%m/%Y}, "
                f"às {other_occurrence.time:%H:%M}."
            )

    return None


def get_member_ineligibility_reason(membership, occurrence):
    """
    Validador central de disponibilidade e conflitos.
    Retorna uma mensagem quando o integrante não pode
    participar da ocorrência.
    """
    start, end = get_occurrence_interval(occurrence)

    unavailability_reason = get_unavailability_conflict(
        membership.user_id,
        start,
        end,
    )

    if unavailability_reason:
        return unavailability_reason

    return get_schedule_conflict(
        membership,
        occurrence,
    )
