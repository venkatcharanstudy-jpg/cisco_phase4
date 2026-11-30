from django.urls import path

from employees.views import employee_detail, employee_list, home, openapi_schema, swagger_ui

urlpatterns = [
    path("", home, name="home"),
    path("employees/", employee_list, name="employees"),
    path("employees/<int:employee_id>/", employee_detail, name="employee-detail"),
    path("openapi.json", openapi_schema, name="openapi-schema"),
    path("swagger/", swagger_ui, name="swagger-ui"),
]