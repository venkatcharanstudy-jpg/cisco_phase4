import json

from django.test import SimpleTestCase
from django.urls import reverse

from .views import employees


class EmployeeTests(SimpleTestCase):
    def setUp(self):
        employees.clear()

    def tearDown(self):
        employees.clear()

    def test_home_page(self):
        self.assertContains(self.client.get(reverse("home")), "Employee Directory")

    def test_create_and_list_employees(self):
        employee = {"id": 1, "name": "Alex", "age": 30, "salary": 50000, "desig": "Engineer"}
        response = self.client.post(reverse("employees"), json.dumps(employee), content_type="application/json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json(), employee)
        self.assertEqual(self.client.get(reverse("employees")).json(), [employee])

    def test_invalid_requests(self):
        url = reverse("employees")
        self.assertEqual(self.client.post(url, "{", content_type="application/json").status_code, 400)
        self.assertEqual(self.client.post(url, "{}", content_type="application/json").status_code, 400)
        self.assertEqual(self.client.put(url).status_code, 405)

    def test_update_and_delete_employee(self):
        employee = {"id": 1, "name": "Alex", "age": 30, "salary": 50000, "desig": "Engineer"}
        self.client.post(reverse("employees"), json.dumps(employee), content_type="application/json")
        url = reverse("employee-detail", args=[1])
        employee["salary"] = 60000
        response = self.client.put(url, json.dumps(employee), content_type="application/json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), employee)
        self.assertEqual(self.client.get(reverse("employees")).json(), [employee])
        self.assertEqual(self.client.delete(url).status_code, 200)
        self.assertEqual(self.client.get(reverse("employees")).json(), [])
        self.assertEqual(self.client.delete(url).status_code, 404)
        self.assertEqual(self.client.put(url, json.dumps(employee), content_type="application/json").status_code, 404)

    def test_invalid_ids_and_update(self):
        url = reverse("employees")
        employee = {"id": 1, "name": "Alex", "age": 30, "salary": 50000, "desig": "Engineer"}
        self.client.post(url, json.dumps(employee), content_type="application/json")
        self.assertEqual(self.client.post(url, json.dumps(employee), content_type="application/json").status_code, 409)
        employee["id"] = "1"
        self.assertEqual(self.client.post(url, json.dumps(employee), content_type="application/json").status_code, 400)
        employee["id"] = 2
        detail_url = reverse("employee-detail", args=[1])
        self.assertEqual(self.client.put(detail_url, json.dumps(employee), content_type="application/json").status_code, 400)
        self.assertEqual(self.client.put(detail_url, "{", content_type="application/json").status_code, 400)
        self.assertEqual(self.client.get(url).json()[0]["id"], 1)

    def test_swagger_and_schema(self):
        self.assertEqual(self.client.get(reverse("swagger-ui")).status_code, 200)
        schema = self.client.get(reverse("openapi-schema")).json()
        self.assertIn("get", schema["paths"]["/employees/"])
        self.assertIn("post", schema["paths"]["/employees/"])
        self.assertIn("put", schema["paths"]["/employees/{employee_id}/"])
        self.assertIn("delete", schema["paths"]["/employees/{employee_id}/"])