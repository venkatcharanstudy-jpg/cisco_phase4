from sqlalchemy import and_, case, func, or_, select
from sqlalchemy.orm import Session
from app.db.models import AlertRow, DeviceRow
from app.models import DeviceAnalyticsResponse


class AnalyticsRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def get_device_analytics(self) -> DeviceAnalyticsResponse:
        totals = self.session.execute(
            select(
                func.count(DeviceRow.device_id),
                func.coalesce(func.sum(case((DeviceRow.status == "online", 1), else_=0)), 0),
                func.coalesce(func.sum(case((DeviceRow.status == "offline", 1), else_=0)), 0),
            )
        ).one()

        grouped_status = self.session.execute(
            select(DeviceRow.device_type, DeviceRow.status, func.count(DeviceRow.device_id))
            .where(
                and_(
                    or_(DeviceRow.status == "online", DeviceRow.status == "offline"),
                    DeviceRow.device_type.in_(("router", "switch", "server")),
                )
            )
            .group_by(DeviceRow.device_type, DeviceRow.status)
            .order_by(DeviceRow.device_type, DeviceRow.status)
        ).all()
        by_type = {
            device_type: {"online_count": 0, "offline_count": 0}
            for device_type in ("router", "switch", "server")
        }
        for device_type, status, count in grouped_status:
            by_type[device_type][f"{status}_count"] = count

        per_device = self.session.execute(
            select(
                DeviceRow.device_id,
                DeviceRow.name,
                func.count(AlertRow.alert_id).label("alert_count"),
            )
            .outerjoin(AlertRow, AlertRow.device_id == DeviceRow.device_id)
            .group_by(DeviceRow.device_id, DeviceRow.name)
            .order_by(DeviceRow.device_id)
        ).all()

        repeated = self.session.execute(
            select(
                DeviceRow.device_id,
                DeviceRow.name,
                func.count(AlertRow.alert_id).label("alert_count"),
            )
            .join(AlertRow, AlertRow.device_id == DeviceRow.device_id)
            .group_by(DeviceRow.device_id, DeviceRow.name)
            .having(func.count(AlertRow.alert_id) > 1)
            .order_by(func.count(AlertRow.alert_id).desc(), DeviceRow.device_id)
        ).all()

        latest_subquery = (
            select(
                AlertRow.alert_id,
                AlertRow.device_id,
                AlertRow.severity,
                AlertRow.message,
                AlertRow.created_at,
            )
            .order_by(AlertRow.created_at.desc(), AlertRow.alert_id.desc())
            .limit(10)
            .subquery("latest_alerts")
        )
        latest = self.session.execute(
            select(
                latest_subquery.c.alert_id,
                latest_subquery.c.device_id,
                DeviceRow.name,
                latest_subquery.c.severity,
                latest_subquery.c.message,
                latest_subquery.c.created_at,
            )
            .join(DeviceRow, DeviceRow.device_id == latest_subquery.c.device_id)
            .order_by(latest_subquery.c.created_at.desc(), latest_subquery.c.alert_id.desc())
        ).all()

        return DeviceAnalyticsResponse(
            total_devices=totals[0],
            online_count=totals[1],
            offline_count=totals[2],
            devices_by_type=[
                {
                    "device_type": device_type,
                    **counts,
                    "total_count": counts["online_count"] + counts["offline_count"],
                }
                for device_type, counts in by_type.items()
            ],
            total_alerts=self.session.scalar(select(func.count(AlertRow.alert_id))) or 0,
            alert_counts_per_device=[
                {"device_id": row.device_id, "name": row.name, "alert_count": row.alert_count}
                for row in per_device
            ],
            repeated_alert_devices=[
                {"device_id": row.device_id, "name": row.name, "alert_count": row.alert_count}
                for row in repeated
            ],
            latest_alerts=[
                {
                    "alert_id": row.alert_id,
                    "device_id": row.device_id,
                    "device_name": row.name,
                    "severity": row.severity,
                    "message": row.message,
                    "created_at": row.created_at,
                }
                for row in latest
            ],
        )