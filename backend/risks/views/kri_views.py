"""
Key Risk Indicator (KRI) Views — سهيل GRC Platform

ViewSet for KeyRiskIndicator CRUD and measurement recording,
including threshold breach detection and trend analysis.
"""

from datetime import timedelta

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone

from risks.models import KeyRiskIndicator, KRIMeasurement, Notification
from risks.serializers import KeyRiskIndicatorSerializer, KRIMeasurementSerializer


class KeyRiskIndicatorViewSet(viewsets.ModelViewSet):
    """
    CRUD + custom actions for KRI monitoring.
    GET    /api/kris/
    POST   /api/kris/
    GET    /api/kris/{id}/
    PATCH  /api/kris/{id}/
    DELETE /api/kris/{id}/
    POST   /api/kris/{id}/record-measurement/
    GET    /api/kris/{id}/history/
    GET    /api/kris/dashboard/
    """
    permission_classes = [IsAuthenticated]
    serializer_class = KeyRiskIndicatorSerializer
    pagination_class = None

    def get_queryset(self):
        qs = KeyRiskIndicator.objects.select_related('risk', 'owner', 'created_by')

        risk_id = self.request.query_params.get('risk')
        if risk_id:
            qs = qs.filter(risk_id=risk_id)

        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(current_status=status_filter)

        active_only = self.request.query_params.get('active')
        if active_only == 'true':
            qs = qs.filter(is_active=True)

        return qs

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=['post'], url_path='record-measurement')
    def record_measurement(self, request, pk=None):
        """POST /api/kris/{id}/record-measurement/"""
        kri = self.get_object()
        value = request.data.get('value')

        if value is None:
            return Response({'error': 'القيمة مطلوبة'}, status=status.HTTP_400_BAD_REQUEST)

        value = float(value)
        calculated_status = kri.calculate_status(value)

        measurement = KRIMeasurement.objects.create(
            kri=kri,
            value=value,
            status=calculated_status,
            period=request.data.get('period', ''),
            notes=request.data.get('notes', ''),
            measured_by=request.user,
        )

        kri.current_value = value
        kri.current_status = calculated_status
        kri.last_measured_at = timezone.now()
        kri.save(update_fields=['current_value', 'current_status', 'last_measured_at', 'updated_at'])

        if calculated_status == 'red':
            self._send_alert(kri, value)

        return Response({
            'measurement': KRIMeasurementSerializer(measurement).data,
            'kri': KeyRiskIndicatorSerializer(kri).data,
        })

    @action(detail=True, methods=['get'], url_path='history')
    def history(self, request, pk=None):
        """GET /api/kris/{id}/history/?months=12"""
        kri = self.get_object()
        months = int(request.query_params.get('months', 12))
        cutoff = timezone.now() - timedelta(days=months * 30)

        measurements = kri.measurements.filter(measured_at__gte=cutoff).order_by('measured_at')
        serializer = KRIMeasurementSerializer(measurements, many=True)

        return Response({
            'kri_id': kri.id,
            'kri_name': kri.name,
            'thresholds': {
                'green': kri.threshold_green,
                'yellow': kri.threshold_yellow,
                'red': kri.threshold_red,
                'direction': kri.threshold_direction,
            },
            'measurements': serializer.data,
        })

    @action(detail=False, methods=['get'], url_path='dashboard')
    def dashboard(self, request):
        """GET /api/kris/dashboard/"""
        qs = self.get_queryset().filter(is_active=True)

        total = qs.count()
        green = qs.filter(current_status='green').count()
        yellow = qs.filter(current_status='yellow').count()
        red = qs.filter(current_status='red').count()
        not_measured = qs.filter(current_status='none').count()

        critical_kris = KeyRiskIndicatorSerializer(
            qs.filter(current_status='red'), many=True
        ).data

        freq_days = {'daily': 1, 'weekly': 7, 'monthly': 30, 'quarterly': 90}
        overdue = []
        for kri in qs.exclude(current_status='none'):
            if kri.last_measured_at:
                expected = freq_days.get(kri.frequency, 30)
                if (timezone.now() - kri.last_measured_at).days > expected:
                    overdue.append(KeyRiskIndicatorSerializer(kri).data)

        return Response({
            'total': total,
            'green': green,
            'yellow': yellow,
            'red': red,
            'not_measured': not_measured,
            'critical_kris': critical_kris,
            'overdue_kris': overdue,
        })

    def _send_alert(self, kri, value):
        try:
            recipients = set()
            if kri.owner:
                recipients.add(kri.owner)
            if kri.risk and kri.risk.owner_primary:
                recipients.add(kri.risk.owner_primary)

            from django.contrib.auth import get_user_model
            User = get_user_model()
            for u in User.objects.filter(role__in=['admin', 'grc_manager'], is_active=True):
                recipients.add(u)

            for user in recipients:
                Notification.objects.create(
                    recipient=user,
                    title=f'تنبيه KRI حرج: {kri.name}',
                    message=f'المؤشر "{kri.name}" وصل للحد الأحمر — القيمة: {value} (الحد: {kri.threshold_red})',
                    is_read=False,
                )
        except Exception as e:
            print(f'Failed to send KRI alert: {e}')
