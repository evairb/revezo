from django.db import models
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.conf import settings


class ServiceOccurrence(models.Model):
    service = models.ForeignKey(
        "services.Service",
        on_delete=models.PROTECT,
        related_name="occurrences",
        verbose_name="Culto de origem",
    )

    church = models.ForeignKey(
        "churches.Church",
        on_delete=models.PROTECT,
        related_name="service_occurrences",
        verbose_name="Igreja",
    )

    name = models.CharField(
        max_length=150,
        verbose_name="Nome do culto",
    )

    service_type = models.CharField(
        max_length=20,
        verbose_name="Tipo de culto",
    )

    description = models.TextField(
        blank=True,
        default="",
        verbose_name="Descrição",
    )

    date = models.DateField(
        verbose_name="Data da ocorrência",
    )

    time = models.TimeField(
        verbose_name="Horário",
    )

    duration_minutes = models.PositiveIntegerField(
        default=120,
        validators=[MinValueValidator(1)],
        verbose_name="Duração prevista em minutos",
    )

    day_of_week = models.IntegerField(
        null=True,
        blank=True,
        verbose_name="Dia da semana de referência",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        ordering = ["date", "time", "name"]
        verbose_name = "Ocorrência de culto"
        verbose_name_plural = "Ocorrências de cultos"
        constraints = [
            models.CheckConstraint(
                condition=models.Q(duration_minutes__gte=1),
                name="occurrence_duration_gte_1",
            ),
        ]

    def __str__(self):
        return f"{self.name} - {self.date}"


class OccurrenceMinistry(models.Model):
    occurrence = models.ForeignKey(
        ServiceOccurrence,
        on_delete=models.PROTECT,
        related_name="ministry_participations",
        verbose_name="Ocorrência",
    )

    ministry = models.ForeignKey(
        "ministries.Ministry",
        on_delete=models.PROTECT,
        related_name="occurrence_participations",
        verbose_name="Ministério",
    )

    class PublicationStatus(models.TextChoices):
        DRAFT = "draft", "Não publicada"
        PUBLISHED = "published", "Publicada"

    publication_status = models.CharField(
        max_length=20,
        choices=PublicationStatus.choices,
        default=PublicationStatus.DRAFT,
        verbose_name="Situação da publicação",
    )

    published_at = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name="Data da publicação",
    )

    published_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="published_occurrence_ministries",
        null=True,
        blank=True,
        verbose_name="Publicado por",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["ministry__name"]
        verbose_name = "Participação de ministério"
        verbose_name_plural = "Participações de ministérios"

        constraints = [
            models.UniqueConstraint(
                fields=["occurrence", "ministry"],
                name="unique_ministry_per_occurrence",
            ),
        ]

    def clean(self):
        super().clean()

        if (
            self.occurrence_id
            and self.ministry_id
            and self.occurrence.church_id != self.ministry.church_id
        ):
            raise ValidationError(
                "O ministério precisa pertencer à mesma igreja da ocorrência."
            )

    def __str__(self):
        return f"{self.ministry.name} - {self.occurrence}"


class OccurrenceFunctionRequirement(models.Model):
    occurrence_ministry = models.ForeignKey(
        OccurrenceMinistry,
        on_delete=models.PROTECT,
        related_name="function_requirements",
        verbose_name="Participação do ministério",
    )

    function = models.ForeignKey(
        "ministries.MinistryFunction",
        on_delete=models.PROTECT,
        related_name="occurrence_requirements",
        verbose_name="Função",
    )

    quantity = models.PositiveIntegerField(validators=[MinValueValidator(1)])

    class Meta:
        ordering = ["function__name"]
        verbose_name = "Necessidade de função"
        verbose_name_plural = "Necessidades de funções"

        constraints = [
            models.UniqueConstraint(
                fields=["occurrence_ministry", "function"],
                name="unique_function_per_occurrence_ministry",
            ),
            models.CheckConstraint(
                condition=models.Q(quantity__gte=1),
                name="requirement_quantity_gte_1",
            ),
        ]

    def clean(self):
        super().clean()

        if (
            self.occurrence_ministry_id
            and self.function_id
            and self.occurrence_ministry.ministry_id != self.function.ministry_id
        ):
            raise ValidationError(
                "A função precisa pertencer ao ministério selecionado."
            )

    def __str__(self):
        return f"{self.function.name} - {self.quantity} pessoa(s)"


class ServiceMinistryConfiguration(models.Model):
    service = models.ForeignKey(
        "services.Service",
        on_delete=models.PROTECT,
        related_name="ministry_configurations",
        verbose_name="Culto",
    )

    ministry = models.ForeignKey(
        "ministries.Ministry",
        on_delete=models.PROTECT,
        related_name="service_configurations",
        verbose_name="Ministério",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["ministry__name"]
        verbose_name = "Configuração padrão de ministério"
        verbose_name_plural = "Configurações padrão de ministérios"
        constraints = [
            models.UniqueConstraint(
                fields=["service", "ministry"],
                name="unique_ministry_per_service",
            ),
        ]

    def clean(self):
        super().clean()

        if (
            self.service_id
            and self.ministry_id
            and self.service.church_id != self.ministry.church_id
        ):
            raise ValidationError(
                "O ministério precisa pertencer à mesma igreja do culto."
            )

    def __str__(self):
        return f"{self.ministry.name} - {self.service.name}"


class ServiceFunctionRequirement(models.Model):
    service_ministry = models.ForeignKey(
        ServiceMinistryConfiguration,
        on_delete=models.PROTECT,
        related_name="function_requirements",
        verbose_name="Configuração do ministério",
    )

    function = models.ForeignKey(
        "ministries.MinistryFunction",
        on_delete=models.PROTECT,
        related_name="service_requirements",
        verbose_name="Função",
    )

    quantity = models.PositiveIntegerField(
        validators=[MinValueValidator(1)],
        verbose_name="Quantidade necessária",
    )

    class Meta:
        ordering = ["function__name"]
        verbose_name = "Necessidade padrão de função"
        verbose_name_plural = "Necessidades padrão de funções"
        constraints = [
            models.UniqueConstraint(
                fields=["service_ministry", "function"],
                name="unique_function_per_service_ministry",
            ),
            models.CheckConstraint(
                condition=models.Q(quantity__gte=1),
                name="service_requirement_quantity_gte_1",
            ),
        ]

    def clean(self):
        super().clean()

        if (
            self.service_ministry_id
            and self.function_id
            and self.service_ministry.ministry_id != self.function.ministry_id
        ):
            raise ValidationError(
                "A função precisa pertencer ao ministério selecionado."
            )

    def __str__(self):
        return f"{self.function.name} - {self.quantity} pessoa(s)"


class OccurrenceAssignment(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "active", "Ativa"
        REPLACED = "replaced", "Substituída"
        CANCELLED = "cancelled", "Cancelada"

    class ConfirmationStatus(models.TextChoices):
        PENDING = "pending", "Pendente"
        CONFIRMED = "confirmed", "Confirmada"
        DECLINED = "declined", "Recusada"

    confirmation_status = models.CharField(
        max_length=20,
        choices=ConfirmationStatus.choices,
        default=ConfirmationStatus.PENDING,
        verbose_name="Confirmação do integrante",
    )

    confirmation_responded_at = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name="Data da resposta",
    )

    requirement = models.ForeignKey(
        OccurrenceFunctionRequirement,
        on_delete=models.PROTECT,
        related_name="assignments",
        verbose_name="Necessidade da função",
    )

    membership = models.ForeignKey(
        "ministries.MinistryMembership",
        on_delete=models.PROTECT,
        related_name="occurrence_assignments",
        verbose_name="Integrante",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE,
        verbose_name="Situação",
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_occurrence_assignments",
        verbose_name="Criado por",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    closed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="closed_occurrence_assignments",
        null=True,
        blank=True,
        verbose_name="Encerrado por",
    )

    closed_at = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name="Data de encerramento",
    )

    replaced_by = models.ForeignKey(
        "self",
        on_delete=models.PROTECT,
        related_name="replaces",
        null=True,
        blank=True,
        verbose_name="Substituída por",
    )

    class Meta:
        ordering = ["created_at"]
        verbose_name = "Atribuição de escala"
        verbose_name_plural = "Atribuições de escala"

        constraints = [
            models.UniqueConstraint(
                fields=["requirement", "membership"],
                condition=models.Q(status="active"),
                name="unique_active_assignment_per_member_requirement",
            ),
        ]

    def clean(self):
        super().clean()

        if self.requirement_id and self.membership_id:
            ministry_id = self.requirement.occurrence_ministry.ministry_id

            if self.membership.ministry_id != ministry_id:
                raise ValidationError(
                    "O integrante precisa pertencer ao ministério da função."
                )

    def __str__(self):
        return f"{self.membership.user.email} - {self.requirement.function.name}"
