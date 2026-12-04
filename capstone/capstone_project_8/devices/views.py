from django.db.models import Count, Q
from django.shortcuts import render

from .models import Device


def inventory_context(request):
    query = request.GET.get("q", "").strip()[:100]
    device_type = request.GET.get("device_type", "")
    status = request.GET.get("status", "")
    if device_type not in Device.DeviceType.values:
        device_type = ""
    if status not in Device.Status.values:
        status = ""
    devices = Device.objects.all()
    if query:
        devices = devices.filter(
            Q(device_name__icontains=query) | Q(device_id__icontains=query)
            | Q(ip_address__icontains=query) | Q(location__icontains=query)
        )
    if device_type:
        devices = devices.filter(device_type=device_type)
    if status:
        devices = devices.filter(status=status)
    totals = Device.objects.aggregate(
        total=Count("id"), online=Count("id", filter=Q(status=Device.Status.ONLINE)),
        offline=Count("id", filter=Q(status=Device.Status.OFFLINE)),
        locations=Count("location", distinct=True),
    )
    return {
        "devices": devices, "totals": totals, "query": query,
        "selected_type": device_type, "selected_status": status,
        "device_types": Device.DeviceType.choices, "statuses": Device.Status.choices,
        "filtered": bool(query or device_type or status),
    }


def dashboard(request):
    return render(request, "devices/dashboard.html", {**inventory_context(request), "page": "dashboard"})


def device_list(request):
    return render(request, "devices/device_list.html", {**inventory_context(request), "page": "inventory"})