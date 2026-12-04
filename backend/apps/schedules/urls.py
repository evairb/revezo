from django.urls import path

from .views import (
    ServiceOccurrenceListView,
    OccurrenceMinistryListCreateView,
    OccurrenceFunctionRequirementListCreateView,
    OccurrenceFunctionRequirementUpdateView,
    MonthlyOccurrencePreviewView,
    MonthlyOccurrenceGenerateView,
    ServiceMinistryConfigurationListCreateView,
    ServiceFunctionRequirementListCreateView,
    ServiceFunctionRequirementUpdateView,
)


urlpatterns = [
    path(
        "occurrences/",
        ServiceOccurrenceListView.as_view(),
        name="occurrence-list",
    ),
    path(
        "occurrence-ministries/",
        OccurrenceMinistryListCreateView.as_view(),
        name="occurrence-ministry-list-create",
    ),
    path(
        "function-requirements/",
        OccurrenceFunctionRequirementListCreateView.as_view(),
        name="function-requirement-list-create",
    ),
    path(
        "function-requirements/<int:pk>/",
        OccurrenceFunctionRequirementUpdateView.as_view(),
        name="function-requirement-update",
    ),
    path(
        "occurrences/monthly-preview/",
        MonthlyOccurrencePreviewView.as_view(),
        name="monthly-occurrence-preview",
    ),
    path(
        "occurrences/monthly-generate/",
        MonthlyOccurrenceGenerateView.as_view(),
        name="monthly-occurrence-generate",
    ),
    path(
        "service-ministry-configurations/",
        ServiceMinistryConfigurationListCreateView.as_view(),
        name="service-ministry-configuration-list-create",
    ),
    path(
        "service-function-requirements/",
        ServiceFunctionRequirementListCreateView.as_view(),
        name="service-function-requirement-list-create",
    ),
    path(
        "service-function-requirements/<int:pk>/",
        ServiceFunctionRequirementUpdateView.as_view(),
        name="service-function-requirement-update",
    ),
]
