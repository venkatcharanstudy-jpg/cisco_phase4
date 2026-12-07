import unittest
from unittest.mock import patch

import pymysql
from fastapi import HTTPException
from pydantic import ValidationError

import main


class EmployeeCreationTests(unittest.TestCase):
    def setUp(self):
        self.details = {
            "name": "Venkat",
            "age": 22,
            "department": "Software",
            "salary": 38000,
        }

    def test_creation_requires_valid_id_without_changing_update_body(self):
        for value in (None, 0, -1, 2147483648):
            with self.subTest(id=value), self.assertRaises(ValidationError):
                main.EmployeeCreate(**self.details, **({} if value is None else {"id": value}))
        self.assertEqual(main.Employee(**self.details).name, "Venkat")
        schemas = main.app.openapi()["components"]["schemas"]
        self.assertIn("id", schemas["EmployeeCreate"]["required"])
        self.assertNotIn("id", schemas["Employee"]["properties"])

    @patch("main.get_employee")
    @patch("main.connection")
    def test_creation_inserts_and_returns_supplied_id(self, connection, get_employee):
        cursor = connection.return_value.__enter__.return_value.cursor.return_value.__enter__.return_value
        employee = main.EmployeeCreate(id=101, **self.details)
        get_employee.return_value = {"id": 101}

        self.assertEqual(main.create_employee(employee, "admin"), {"id": 101})
        sql, params = cursor.execute.call_args.args
        self.assertIn("(id, name, age, department, salary)", sql)
        self.assertEqual(params, (101, employee.name, employee.age, employee.department, employee.salary))
        get_employee.assert_called_once_with(101, "admin")

    @patch("main.connection")
    def test_duplicate_id_returns_conflict(self, connection):
        cursor = connection.return_value.__enter__.return_value.cursor.return_value.__enter__.return_value
        cursor.execute.side_effect = pymysql.IntegrityError(1062, "Duplicate entry")
        employee = main.EmployeeCreate(id=101, **self.details)

        with self.assertRaises(HTTPException) as raised:
            main.create_employee(employee, "admin")
        self.assertEqual(raised.exception.status_code, 409)

    @patch("main.connection")
    def test_other_integrity_errors_are_not_hidden(self, connection):
        cursor = connection.return_value.__enter__.return_value.cursor.return_value.__enter__.return_value
        cursor.execute.side_effect = pymysql.IntegrityError(1048, "Unexpected constraint")
        employee = main.EmployeeCreate(id=101, **self.details)

        with self.assertRaises(pymysql.IntegrityError):
            main.create_employee(employee, "admin")


class RegistrationTests(unittest.TestCase):
    @patch("main.connection")
    def test_register_inserts_user(self, connection):
        cursor = connection.return_value.__enter__.return_value.cursor.return_value.__enter__.return_value
        result = main.register(main.UserRegister(username="venkat", password="secret1"))
        self.assertEqual(result, {"username": "venkat"})
        self.assertEqual(cursor.execute.call_args.args[1], ("venkat", "secret1"))

    @patch("main.connection")
    def test_duplicate_username_returns_conflict(self, connection):
        cursor = connection.return_value.__enter__.return_value.cursor.return_value.__enter__.return_value
        cursor.execute.side_effect = pymysql.IntegrityError(1062, "Duplicate entry")
        with self.assertRaises(HTTPException) as raised:
            main.register(main.UserRegister(username="venkat", password="secret1"))
        self.assertEqual(raised.exception.status_code, 409)

    def test_register_rejects_invalid_input(self):
        for username, password in (("ab", "secret1"), ("bad name", "secret1"), ("venkat", "short")):
            with self.subTest(username=username), self.assertRaises(ValidationError):
                main.UserRegister(username=username, password=password)


if __name__ == "__main__":
    unittest.main()
