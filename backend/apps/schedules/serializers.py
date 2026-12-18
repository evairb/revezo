from rest_framework import serializers
from .eligibility import get_member_ineligibility_reason

from .models import (
    ServiceOccurrence,
    OccurrenceMinistry,
    OccurrenceFunctionRequirement,
    ServiceMinistryConfiguration,
    ServiceFunctionRequirement,
    OccurrenceAssignment,
)
from apps.ministries.models import MinistryMembership


class ServiceOccurrenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceOccurrence
        fields = [
            "id",
            "service",
            "church",
            "name",
            "service_type",
            "description",
            "date",
            "time",
            "duration_minutes",
            "day_of_week",
            "created_at",
        ]
        read_only_fields = fields


class OccurrenceMinistrySerializer(serializers.ModelSerializer):
    class Meta:
        model = OccurrenceMinistry
        fields = [
            "id",
            "occurrence",
            "ministry",
            "created_at",
            "publication_status",
            "published_at",
            "published_by",
        ]
        read_only_fields = [
            "id",
            "created_at",
            "publication_status",
            "published_at",
            "published_by",
        ]

    def validate(self, attrs):
        occurrence = attrs.get(
            "occurrence",
            getattr(self.instance, "occurrence", None),
        )
        ministry = attrs.get(
            "ministry",
            getattr(self.instance, "ministry", None),
        )

        if occurrence and ministry:
            if occurrence.church_id != ministry.church_id:
                raise serializers.ValidationError(
                    {
                        "ministry": (
                            "O ministério precisa pertencer "
                            "à mesma igreja da ocorrência."
                        )
                    }
                )

            if not ministry.is_active:
                raise serializers.ValidationError(
                    {"ministry": "Não é possível selecionar um ministério inativo."}
                )

            if not ministry.church.is_active:
                raise serializers.ValidationError(
                    {
                        "ministry":
                        "Não é possível configurar ministérios de uma igreja inativa."
                    }
                )

        return attrs


class OccurrenceFunctionRequirementSerializer(serializers.ModelSerializer):
    class Meta:
        model = OccurrenceFunctionRequirement
        fields = [
            "id",
            "occurrence_ministry",
            "function",
            "quantity",
        ]
        read_only_fields = ["id"]

    def validate(self, attrs):
        occurrence_ministry = attrs.get(
            "occurrence_ministry",
            getattr(self.instance, "occurrence_ministry", None),
        )
        function = attrs.get(
            "function",
            getattr(self.instance, "function", None),
        )

        if occurrence_ministry and function:
            if occurrence_ministry.ministry_id != function.ministry_id:
                raise serializers.ValidationError(
                    {
                        "function": (
                            "A função precisa pertencer ao ministério selecionado."
                        )
                    }
                )

            # Funções desativadas não podem ser selecionadas
            # em novas configurações ou substituições.
            function_changed = (
                self.instance is None or self.instance.function_id != function.id
            )

            if function_changed and not function.is_active:
                raise serializers.ValidationError(
                    {"function": ("Não é possível selecionar uma função desativada.")}
                )

        return attrs


class OccurrenceFunctionRequirementUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = OccurrenceFunctionRequirement
        fields = ["id", "quantity"]
        read_only_fields = ["id"]

    def validate_quantity(self, value):
        active_assignments = self.instance.assignments.filter(
            status=OccurrenceAssignment.Status.ACTIVE
        ).count()

        if value < active_assignments:
            raise serializers.ValidationError(
                "A quantidade necessária não pode ser menor "
                "que o número de integrantes já atribuídos."
            )

        return value


class ServiceMinistryConfigurationSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceMinistryConfiguration
        fields = [
            "id",
            "service",
            "ministry",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate(self, attrs):
        service = attrs.get(
            "service",
            getattr(self.instance, "service", None),
        )
        ministry = attrs.get(
            "ministry",
            getattr(self.instance, "ministry", None),
        )

        if service and ministry:
            if service.church_id != ministry.church_id:
                raise serializers.ValidationError(
                    {
                        "ministry": (
                            "O ministério precisa pertencer à mesma igreja do culto."
                        )
                    }
                )

            if not ministry.is_active:
                raise serializers.ValidationError(
                    {"ministry": "Não é possível adicionar um ministério inativo."}
                )

            if not service.church.is_active:
                raise serializers.ValidationError(
                    {"service": "Não é possível configurar um culto de igreja inativa."}
                )

        return attrs


class ServiceFunctionRequirementSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceFunctionRequirement
        fields = [
            "id",
            "service_ministry",
            "function",
            "quantity",
        ]
        read_only_fields = ["id"]

    def validate(self, attrs):
        service_ministry = attrs.get(
            "service_ministry",
            getattr(self.instance, "service_ministry", None),
        )
        function = attrs.get(
            "function",
            getattr(self.instance, "function", None),
        )

        if service_ministry and function:
            if service_ministry.ministry_id != function.ministry_id:
                raise serializers.ValidationError(
                    {
                        "function": (
                            "A função precisa pertencer ao ministério selecionado."
                        )
                    }
                )

            function_changed = (
                self.instance is None or self.instance.function_id != function.id
            )

            if function_changed and not function.is_active:
                raise serializers.ValidationError(
                    {"function": ("Não é possível selecionar uma função desativada.")}
                )

        return attrs


class ServiceFunctionRequirementUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceFunctionRequirement
        fields = ["id", "quantity"]
        read_only_fields = ["id"]


class OccurrenceAssignmentSerializer(serializers.ModelSerializer):
    membership_id = serializers.IntegerField(
        source="membership.id",
        read_only=True,
    )

    member_name = serializers.SerializerMethodField()
    member_email = serializers.CharField(
        source="membership.user.email",
        read_only=True,
    )

    created_by_name = serializers.CharField(
        source="created_by.email",
        read_only=True,
    )

    closed_by_name = serializers.CharField(
        source="closed_by.email",
        read_only=True,
        allow_null=True,
    )

    class Meta:
        model = OccurrenceAssignment
        fields = [
            "id",
            "requirement",
            "membership_id",
            "member_name",
            "member_email",
            "status",
            "created_by_name",
            "created_at",
            "closed_by_name",
            "closed_at",
            "replaced_by",
            "confirmation_status",
            "confirmation_responded_at",
        ]
        read_only_fields = fields

    def get_member_name(self, obj):
        user = obj.membership.user
        full_name = f"{user.first_name} {user.last_name}".strip()
        return full_name or user.email


class OccurrenceAssignmentCreateSerializer(serializers.Serializer):
    requirement = serializers.PrimaryKeyRelatedField(
        queryset=OccurrenceFunctionRequirement.objects.select_related(
            "occurrence_ministry",
            "occurrence_ministry__ministry",
            "function",
        )
    )

    membership = serializers.PrimaryKeyRelatedField(
        queryset=MinistryMembership.objects.select_related(
            "ministry",
            "user",
        )
    )

    def validate(self, attrs):
        requirement = attrs["requirement"]
        membership = attrs["membership"]

        ministry = requirement.occurrence_ministry.ministry
        function = requirement.function

        if membership.ministry_id != ministry.id:
            raise serializers.ValidationError(
                {
                    "membership": (
                        "O integrante não pertence ao ministério desta função."
                    )
                }
            )

        if not membership.is_active:
            raise serializers.ValidationError(
                {
                    "membership": (
                        "Não é possível escalar um integrante com vínculo inativo."
                    )
                }
            )

        if not membership.user.is_active:
            raise serializers.ValidationError(
                {"membership": ("A conta deste integrante está inativa.")}
            )

        if not function.is_active:
            raise serializers.ValidationError(
                {
                    "requirement": (
                        "Não é possível atribuir pessoas a uma função desativada."
                    )
                }
            )

        if not membership.functions.filter(pk=function.pk).exists():
            raise serializers.ValidationError(
                {"membership": ("O integrante não possui esta função em seu cadastro.")}
            )

        already_assigned = OccurrenceAssignment.objects.filter(
            requirement=requirement,
            membership=membership,
            status=OccurrenceAssignment.Status.ACTIVE,
        ).exists()

        if already_assigned:
            raise serializers.ValidationError(
                {"membership": ("Este integrante já está atribuído a esta função.")}
            )

        occurrence = (
            requirement.occurrence_ministry.occurrence
        )

        ineligibility_reason = get_member_ineligibility_reason(
            membership,
            occurrence,
        )

        if ineligibility_reason:
            raise serializers.ValidationError({
                "membership": ineligibility_reason,
            })

        active_count = OccurrenceAssignment.objects.filter(
            requirement=requirement,
            status=OccurrenceAssignment.Status.ACTIVE,
        ).count()

        if active_count >= requirement.quantity:
            raise serializers.ValidationError(
                {"requirement": ("Todas as vagas desta função já estão preenchidas.")}
            )

        return attrs


class OccurrenceAssignmentReplacementSerializer(serializers.Serializer):
    membership = serializers.PrimaryKeyRelatedField(
        queryset=MinistryMembership.objects.select_related(
            "ministry",
            "user",
        )
    )
