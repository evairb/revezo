from django.conf import settings
from django.db import models


class Notification(models.Model):
    class NotificationType(models.TextChoices):
        SCHEDULE_PUBLISHED = (
            "schedule_published",
            "Escala publicada",
        )

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )

    church = models.ForeignKey(
        "churches.Church",
        on_delete=models.CASCADE,
        related_name="notifications",
    )

    occurrence = models.ForeignKey(
        "schedules.ServiceOccurrence",
        on_delete=models.CASCADE,
        related_name="notifications",
    )

    assignment = models.ForeignKey(
        "schedules.OccurrenceAssignment",
        on_delete=models.CASCADE,
        related_name="notifications",
        null=True,
        blank=True,
    )

    notification_type = models.CharField(
        max_length=40,
        choices=NotificationType.choices,
    )

    title = models.CharField(max_length=150)
    message = models.TextField()

    created_at = models.DateTimeField(auto_now_add=True)

    read_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Notificação"
        verbose_name_plural = "Notificações"

        constraints = [
            models.UniqueConstraint(
                fields=["assignment", "notification_type"],
                condition=models.Q(assignment__isnull=False),
                name="unique_assignment_notification_type",
            ),
        ]

    @property
    def is_read(self):
        return self.read_at is not None

    def __str__(self):
        return f"{self.title} - {self.recipient.email}"
