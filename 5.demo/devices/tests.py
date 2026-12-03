from io import StringIO

from django.contrib import admin
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from django.core.management import call_command
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.test import TestCase
from django.urls import reverse

from .models import Device


class DeviceModelTests(TestCase):
    def setUp(self):
        self.payload = {
            "device_id": "RTR-001", "device_name": "Chennai Core Router",
            "device_type": "Router", "ip_address": "10.1.0.1", "location": "Chennai",
        }

    def test_default_status_and_readable_string(self):
        device = Device.objects.create(**self.payload)
        self.assertEqual(device.status, "Online")
        self.assertEqual(str(device), "RTR-001 - Chennai Core Router")
        self.assertIsNotNone(device.created_at)

    def test_unique_device_id(self):
        Device.objects.create(**self.payload)
        with self.assertRaises(IntegrityError), transaction.atomic():
            Device.objects.create(**self.payload)

    def test_ip_and_choice_validation(self):
        for field, value in [("ip_address", "invalid"), ("status", "Unknown"), ("device_type", "Phone")]:
            with self.subTest(field=field), self.assertRaises(ValidationError):
                Device(**{**self.payload, field: value}).full_clean()

    def test_admin_registration_and_configuration(self):
        self.assertTrue(admin.site.is_registered(Device))
        configuration = admin.site._registry[Device]
        self.assertEqual(configuration.ordering, ("device_id",))
        self.assertEqual(configuration.list_filter, ("device_type", "status"))
        self.assertIn("ip_address", configuration.search_fields)


class InventoryTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        Device.objects.create(device_id="RTR-001", device_name="Chennai Core", device_type="Router", ip_address="10.1.0.1", location="Chennai")
        Device.objects.create(device_id="SWT-001", device_name="Mumbai Access", device_type="Switch", ip_address="10.2.0.1", status="Offline", location="Mumbai")
        Device.objects.create(device_id="SRV-001", device_name="Chennai Application", device_type="Server", ip_address="10.1.0.10", location="Chennai")

    def test_dashboard_totals_are_database_derived(self):
        response = self.client.get(reverse("devices:dashboard"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.context["totals"], {"total": 3, "online": 2, "offline": 1, "locations": 2})
        self.assertTemplateUsed(response, "devices/dashboard.html")

    def test_inventory_fields_and_admin_add_link(self):
        response = self.client.get(reverse("devices:list"))
        for text in ["RTR-001", "Chennai Core", "10.1.0.1", "Router", "Online", "Chennai", reverse("admin:devices_device_add")]:
            self.assertContains(response, text)

    def test_search_matches_all_required_fields(self):
        for query in ["rtr-001", "core", "10.1.0.1", "Chennai"]:
            with self.subTest(query=query):
                response = self.client.get(reverse("devices:list"), {"q": query})
                self.assertIn("RTR-001", list(response.context["devices"].values_list("device_id", flat=True)))
                self.assertNotContains(response, "Mumbai Access")

    def test_status_and_type_filters_combine_with_search(self):
        for route in ["devices:list", "devices:dashboard"]:
            response = self.client.get(reverse(route), {"q": "Mumbai", "status": "Offline", "device_type": "Switch"})
            self.assertEqual(list(response.context["devices"].values_list("device_id", flat=True)), ["SWT-001"])
            self.assertEqual(response.context["totals"]["total"], 3)
            self.assertContains(response, 'value="Offline" selected')
            self.assertContains(response, 'value="Switch" selected')

    def test_invalid_choices_are_ignored_and_search_is_escaped(self):
        response = self.client.get(reverse("devices:list"), {"device_type": "Invalid", "status": "Invalid"})
        self.assertEqual(len(response.context["devices"]), 3)
        response = self.client.get(reverse("devices:list"), {"q": '<script>alert("test")</script>'})
        self.assertNotContains(response, '<script>alert("test")</script>')
        self.assertContains(response, "No matching devices")

    def test_clear_filters_and_get_do_not_change_records(self):
        response = self.client.get(reverse("devices:list"), {"status": "Offline"})
        self.assertContains(response, f'href="{reverse("devices:list")}">Clear</a>')
        self.assertEqual(Device.objects.count(), 3)


class EmptyInventoryTests(TestCase):
    def test_empty_dashboard_and_inventory(self):
        for route in ["devices:dashboard", "devices:list"]:
            response = self.client.get(reverse(route))
            self.assertEqual(response.context["totals"], {"total": 0, "online": 0, "offline": 0, "locations": 0})
            self.assertContains(response, "No devices yet")


class SeedTests(TestCase):
    def test_seed_exact_counts_and_valid_records(self):
        output = StringIO()
        call_command("seed_devices", stdout=output)
        self.assertIn("Created: 15 | Existing: 0 | Current total: 15", output.getvalue())
        self.assertEqual(Device.objects.count(), 15)
        self.assertEqual(Device.objects.filter(status="Online").count(), 11)
        self.assertEqual(Device.objects.filter(status="Offline").count(), 4)
        self.assertEqual(set(Device.objects.values_list("location", flat=True)), {"Chennai", "Bengaluru", "Hyderabad", "Coimbatore", "Mumbai"})
        for device_type in Device.DeviceType.values:
            self.assertEqual(Device.objects.filter(device_type=device_type).count(), 5)
        for device in Device.objects.all():
            device.full_clean()

    def test_seed_is_idempotent(self):
        call_command("seed_devices", stdout=StringIO())
        output = StringIO()
        call_command("seed_devices", stdout=output)
        self.assertIn("Created: 0 | Existing: 15 | Current total: 15", output.getvalue())

    def test_seed_preserves_existing_and_modified_records(self):
        Device.objects.create(device_id="RTR-001", device_name="Learner custom router", device_type="Router", ip_address="192.168.1.1", status="Offline", location="Pune")
        manual = Device.objects.create(device_id="MANUAL-001", device_name="Learner server", device_type="Server", ip_address="192.168.1.2", location="Pune")
        call_command("seed_devices", stdout=StringIO())
        self.assertEqual(Device.objects.get(device_id="RTR-001").device_name, "Learner custom router")
        self.assertEqual(Device.objects.get(pk=manual.pk).device_name, "Learner server")
        self.assertEqual(Device.objects.count(), 16)

    def test_seeded_dashboard_and_combined_filters(self):
        call_command("seed_devices", stdout=StringIO())
        response = self.client.get(reverse("devices:dashboard"))
        self.assertEqual(response.context["totals"], {"total": 15, "online": 11, "offline": 4, "locations": 5})
        response = self.client.get(reverse("devices:list"), {"device_type": "Server", "status": "Offline"})
        self.assertEqual(len(response.context["devices"]), 2)


class AdminWorkflowTests(TestCase):
    def setUp(self):
        self.staff = get_user_model().objects.create_user(username="test-staff", is_staff=True)
        self.staff.user_permissions.set(Permission.objects.filter(content_type__app_label="devices", content_type__model="device"))
        self.payload = {"device_id": "TEST-001", "device_name": "Test Router", "device_type": "Router", "ip_address": "10.0.0.1", "status": "Online", "location": "Chennai"}

    def test_admin_requires_login(self):
        response = self.client.get(reverse("admin:devices_device_add"))
        self.assertRedirects(response, f'{reverse("admin:login")}?next={reverse("admin:devices_device_add")}')

    def test_staff_can_create_change_search_filter_and_delete(self):
        self.client.force_login(self.staff)
        response = self.client.post(reverse("admin:devices_device_add"), self.payload)
        self.assertEqual(response.status_code, 302)
        device = Device.objects.get(device_id="TEST-001")
        response = self.client.post(reverse("admin:devices_device_change", args=[device.pk]), {**self.payload, "device_name": "Updated Router"})
        self.assertEqual(response.status_code, 302)
        device.refresh_from_db()
        self.assertEqual(device.device_name, "Updated Router")
        response = self.client.get(reverse("admin:devices_device_changelist"), {"q": "Updated", "device_type__exact": "Router", "status__exact": "Online"})
        self.assertContains(response, "Updated Router")
        response = self.client.post(reverse("admin:devices_device_delete", args=[device.pk]), {"post": "yes"})
        self.assertEqual(response.status_code, 302)
        self.assertFalse(Device.objects.exists())