import json

from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

employees = []
fields = ("id", "name", "age", "salary", "desig")


def home(request):
    return render(request, "employees/index.html")


def read_employee(request):
    try:
        employee = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None, JsonResponse({"error": "Invalid JSON"}, status=400)

    if not isinstance(employee, dict) or any(field not in employee for field in fields):
        return None, JsonResponse({"error": "Required fields: id, name, age, salary, desig"}, status=400)
    if type(employee["id"]) is not int or employee["id"] < 0:
        return None, JsonResponse({"error": "id must be a non-negative integer"}, status=400)

    return {field: employee[field] for field in fields}, None


@csrf_exempt
@require_http_methods(["GET", "POST"])
def employee_list(request):
    if request.method == "GET":
        return JsonResponse(employees, safe=False)

    employee, error = read_employee(request)
    if error:
        return error
    if any(existing["id"] == employee["id"] for existing in employees):
        return JsonResponse({"error": "Employee id already exists"}, status=409)
    employees.append(employee)
    return JsonResponse(employee, status=201)


@csrf_exempt
@require_http_methods(["PUT", "DELETE"])
def employee_detail(request, employee_id):
    for index, employee in enumerate(employees):
        if employee["id"] == employee_id:
            if request.method == "DELETE":
                employees.pop(index)
                return JsonResponse({"message": "Employee deleted"})

            updated, error = read_employee(request)
            if error:
                return error
            if updated["id"] != employee_id:
                return JsonResponse({"error": "Body id must match the URL id"}, status=400)
            employees[index] = updated
            return JsonResponse(updated)

    return JsonResponse({"error": "Employee not found"}, status=404)


def openapi_schema(request):
    employee_schema = {
        "type": "object",
        "required": ["id", "name", "age", "salary", "desig"],
        "properties": {
            "id": {"type": "integer", "example": 1},
            "name": {"type": "string", "example": "Alex"},
            "age": {"type": "integer", "example": 30},
            "salary": {"type": "number", "example": 50000},
            "desig": {"type": "string", "example": "Engineer"},
        },
    }
    return JsonResponse({
        "openapi": "3.0.3",
        "info": {"title": "Employee API", "version": "1.0.0"},
        "paths": {
            "/employees/": {
                "get": {
                    "summary": "List employees",
                    "responses": {
                        "200": {
                            "description": "List of employees",
                            "content": {"application/json": {"schema": {"type": "array", "items": employee_schema}}},
                        },
                    },
                },
                "post": {
                    "summary": "Add an employee",
                    "requestBody": {
                        "required": True,
                        "content": {"application/json": {"schema": employee_schema}},
                    },
                    "responses": {
                        "201": {
                            "description": "Employee created",
                            "content": {"application/json": {"schema": employee_schema}},
                        },
                        "400": {"description": "Invalid JSON or missing fields"},
                        "409": {"description": "Employee id already exists"},
                    },
                },
            },
            "/employees/{employee_id}/": {
                "parameters": [{
                    "name": "employee_id",
                    "in": "path",
                    "required": True,
                    "schema": {"type": "integer", "minimum": 0},
                }],
                "put": {
                    "summary": "Update an employee",
                    "requestBody": {
                        "required": True,
                        "content": {"application/json": {"schema": employee_schema}},
                    },
                    "responses": {
                        "200": {
                            "description": "Employee updated",
                            "content": {"application/json": {"schema": employee_schema}},
                        },
                        "400": {"description": "Invalid employee or id mismatch"},
                        "404": {"description": "Employee not found"},
                    },
                },
                "delete": {
                    "summary": "Delete an employee",
                    "responses": {
                        "200": {"description": "Employee deleted"},
                        "404": {"description": "Employee not found"},
                    },
                },
            },
        },
    })


def swagger_ui(request):
    return render(request, "employees/swagger.html")