from django.core.management.base import BaseCommand
from django.db import transaction

from devices.models import Device


SEED_DEVICES = (
    ("RTR-001", "Chennai Core Router", "Router", "10.10.1.1", "Online", "Chennai"),
    ("RTR-002", "Bengaluru Edge Router", "Router", "10.20.1.1", "Online", "Bengaluru"),
    ("RTR-003", "Hyderabad Core Router", "Router", "10.30.1.1", "Offline", "Hyderabad"),
    ("RTR-004", "Coimbatore Branch Router", "Router", "10.40.1.1", "Online", "Coimbatore"),
    ("RTR-005", "Mumbai Gateway Router", "Router", "10.50.1.1", "Online", "Mumbai"),
    ("SWT-001", "Chennai Access Switch", "Switch", "10.10.2.1", "Online", "Chennai"),
    ("SWT-002", "Bengaluru Floor Switch", "Switch", "10.20.2.1", "Offline", "Bengaluru"),
    ("SWT-003", "Hyderabad Access Switch", "Switch", "10.30.2.1", "Online", "Hyderabad"),
    ("SWT-004", "Coimbatore Distribution Switch", "Switch", "10.40.2.1", "Online", "Coimbatore"),
    ("SWT-005", "Mumbai Core Switch", "Switch", "10.50.2.1", "Online", "Mumbai"),
    ("SRV-001", "Chennai Application Server", "Server", "10.10.3.10", "Online", "Chennai"),
    ("SRV-002", "Bengaluru Database Server", "Server", "10.20.3.10", "Online", "Bengaluru"),
    ("SRV-003", "Hyderabad Backup Server", "Server", "10.30.3.10", "Online", "Hyderabad"),
    ("SRV-004", "Coimbatore File Server", "Server", "10.40.3.10", "Offline", "Coimbatore"),
    ("SRV-005", "Mumbai Monitoring Server", "Server", "10.50.3.10", "Offline", "Mumbai"),
)


class Command(BaseCommand):
    help = "Add 15 predefined devices without modifying existing records."

    @transaction.atomic
    def handle(self, *args, **options):
        created_count = 0
        for device_id, name, device_type, address, status, location in SEED_DEVICES:
            device, created = Device.objects.get_or_create(device_id=device_id, defaults={
                "device_name": name, "device_type": device_type, "ip_address": address,
                "status": status, "location": location,
            })
            created_count += int(created)
        self.stdout.write(self.style.SUCCESS(
            f"Created: {created_count} | Existing: {len(SEED_DEVICES) - created_count} | Current total: {Device.objects.count()}"
        ))