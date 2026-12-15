from rest_framework import serializers

from .models import Unavailability


class UnavailabilitySerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    user_email = serializers.EmailField(
        source="user.email",
        read_only=True,
    )

    class Meta:
        model = Unavailability
        fields = (
            "id",
            "date",
            "is_all_day",
            "start_time",
            "end_time",
            "created_at",
            "updated_at",
            "user_name",
            "user_email",
        )
        read_only_fields = (
            "id",
            "created_at",
            "updated_at",
            "user_name",
            "user_email",
        )

    def get_user_name(self, obj):
        name = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return name or obj.user.email

    def validate(self, attrs):
        instance = self.instance

        is_all_day = attrs.get(
            "is_all_day",
            instance.is_all_day if instance else True,
        )

        start_time = attrs.get(
            "start_time",
            instance.start_time if instance else None,
        )

        end_time = attrs.get(
            "end_time",
            instance.end_time if instance else None,
        )

        if is_all_day:
            if start_time or end_time:
                raise serializers.ValidationError({
                    "start_time": (
                        "Não informe horários para uma indisponibilidade "
                        "de dia inteiro."
                    )
                })

        else:
            if not start_time or not end_time:
                raise serializers.ValidationError({
                    "start_time": (
                        "Informe o horário inicial e o horário final."
                    )
                })

            if start_time >= end_time:
                raise serializers.ValidationError({
                    "end_time": (
                        "O horário final precisa ser posterior ao inicial."
                    )
                })

        return attrs
