from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q


class Unavailability(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="unavailabilities",
        verbose_name="Integrante",
    )

    date = models.DateField(
        verbose_name="Data",
    )

    is_all_day = models.BooleanField(
        default=True,
        verbose_name="Dia inteiro",
    )

    start_time = models.TimeField(
        null=True,
        blank=True,
        verbose_name="Horário inicial",
    )

    end_time = models.TimeField(
        null=True,
        blank=True,
        verbose_name="Horário final",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["date", "start_time"]
        verbose_name = "Indisponibilidade"
        verbose_name_plural = "Indisponibilidades"
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(
                        is_all_day=True,
                        start_time__isnull=True,
                        end_time__isnull=True,
                    )
                    | Q(
                        is_all_day=False,
                        start_time__isnull=False,
                        end_time__isnull=False,
                    )
                ),
                name="availability_valid_time_configuration",
            ),
        ]

    def clean(self):
        super().clean()

        if self.is_all_day:
            if self.start_time or self.end_time:
                raise ValidationError(
                    "Indisponibilidade de dia inteiro não deve possuir horários."
                )
            return

        if not self.start_time or not self.end_time:
            raise ValidationError(
                "Informe o horário inicial e o horário final."
            )

        if self.start_time >= self.end_time:
            raise ValidationError(
                "O horário final precisa ser posterior ao horário inicial."
            )

    def __str__(self):
        if self.is_all_day:
            return f"{self.user.email} - {self.date} (dia inteiro)"

        return (
            f"{self.user.email} - {self.date} "
            f"({self.start_time} às {self.end_time})"
        )
