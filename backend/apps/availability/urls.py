from django.urls import path

from .views import (
    UnavailabilityListCreateView,
    UnavailabilityDetailView,
)


urlpatterns = [
    path(
        "",
        UnavailabilityListCreateView.as_view(),
        name="unavailability-list-create",
    ),
    path(
        "<int:pk>/",
        UnavailabilityDetailView.as_view(),
        name="unavailability-detail",
    ),
]
