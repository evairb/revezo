from rest_framework import serializers

from .models import (
    ServiceOccurrence,
    OccurrenceMinistry,
    OccurrenceFunctionRequirement,
    ServiceMinistryConfiguration,
    ServiceFunctionRequirement,
)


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
        ]
        read_only_fields = ["id", "created_at"]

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
                raise serializers.ValidationError({
                    "ministry": (
                        "O ministério precisa pertencer "
                        "à mesma igreja da ocorrência."
                    )
                })

            if not ministry.is_active:
                raise serializers.ValidationError({
                    "ministry": "Não é possível selecionar um ministério inativo."
                })

            if not ministry.church.is_active:
                raise serializers.ValidationError({
                    "ministry":
                    "Não é possível configurar ministérios de uma igreja inativa."
                })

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
                raise serializers.ValidationError({
                    "function": (
                        "A função precisa pertencer ao ministério selecionado."
                    )
                })

            # Funções desativadas não podem ser selecionadas
            # em novas configurações ou substituições.
            function_changed = (
                self.instance is None
                or self.instance.function_id != function.id
            )

            if function_changed and not function.is_active:
                raise serializers.ValidationError({
                    "function": (
                        "Não é possível selecionar uma função desativada."
                    )
                })

        return attrs


class OccurrenceFunctionRequirementUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = OccurrenceFunctionRequirement
        fields = ["id", "quantity"]
        read_only_fields = ["id"]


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
                raise serializers.ValidationError({
                    "ministry": (
                        "O ministério precisa pertencer à mesma igreja do culto."
                    )
                })

            if not ministry.is_active:
                raise serializers.ValidationError({
                    "ministry": "Não é possível adicionar um ministério inativo."
                })

            if not service.church.is_active:
                raise serializers.ValidationError({
                    "service": "Não é possível configurar um culto de igreja inativa."
                })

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
                raise serializers.ValidationError({
                    "function": (
                        "A função precisa pertencer ao ministério selecionado."
                    )
                })

            function_changed = (
                self.instance is None
                or self.instance.function_id != function.id
            )

            if function_changed and not function.is_active:
                raise serializers.ValidationError({
                    "function": (
                        "Não é possível selecionar uma função desativada."
                    )
                })

        return attrs


class ServiceFunctionRequirementUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceFunctionRequirement
        fields = ["id", "quantity"]
        read_only_fields = ["id"]
