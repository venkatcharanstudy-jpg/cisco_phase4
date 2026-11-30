# Simple Django Employee API

Employee data is stored in a Python list. It is lost when the server restarts and is not shared between processes. These settings are for local development only.

## Start

```bash
cd /home/venkave7615/Desktop/cisco/django
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python manage.py runserver
```

Open http://127.0.0.1:8000/ to manage employees in the browser.

## API

Open http://127.0.0.1:8000/swagger/ to try GET, POST, PUT, and DELETE in Swagger UI. Select an endpoint, click **Try it out**, then **Execute**. Swagger UI requires internet access to load its assets.

Get employees:

```bash
curl http://127.0.0.1:8000/employees/
```

Add an employee:

```bash
curl -X POST http://127.0.0.1:8000/employees/ \
  -H 'Content-Type: application/json' \
  -d '{"id": 1, "name": "Alex", "age": 30, "salary": 50000, "desig": "Engineer"}'
```

Update an employee (all fields are required; the body ID must match the URL):

```bash
curl -X PUT http://127.0.0.1:8000/employees/1/ \
  -H 'Content-Type: application/json' \
  -d '{"id": 1, "name": "Alex", "age": 30, "salary": 60000, "desig": "Engineer"}'
```

Delete an employee:

```bash
curl -X DELETE http://127.0.0.1:8000/employees/1/
```

IDs must be unique non-negative integers.

Run the tests with `python manage.py test`.