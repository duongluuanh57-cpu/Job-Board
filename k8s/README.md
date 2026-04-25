# Kubernetes Configuration

This directory contains Kubernetes manifests for deploying and monitoring the Backend API.

## Files

### Prometheus Monitoring

- **`prometheus-servicemonitor.yaml`** - ServiceMonitor for Prometheus Operator
  - Configures Prometheus to scrape metrics from Backend API
  - Scrape interval: 30 seconds
  - Metrics endpoint: `/metrics`

- **`prometheus-rules.yaml`** - PrometheusRule for alerting
  - Defines alert rules for monitoring
  - Alert groups: Availability, Performance, Authentication, Rate Limiting, Resources, Business Metrics
  - Severity levels: Critical, Warning, Info

## Prerequisites

- Kubernetes cluster (1.19+)
- Prometheus Operator installed
- kubectl configured

## Deployment

### 1. Apply ServiceMonitor

```bash
# Apply ServiceMonitor
kubectl apply -f k8s/prometheus-servicemonitor.yaml

# Verify ServiceMonitor
kubectl get servicemonitor -n production
kubectl describe servicemonitor backend-api -n production
```

### 2. Apply PrometheusRule

```bash
# Apply PrometheusRule
kubectl apply -f k8s/prometheus-rules.yaml

# Verify PrometheusRule
kubectl get prometheusrules -n production
kubectl describe prometheusrule backend-api-alerts -n production
```

### 3. Verify Prometheus Configuration

```bash
# Check if Prometheus picked up the ServiceMonitor
kubectl port-forward -n monitoring svc/prometheus-operated 9090:9090

# Open browser: http://localhost:9090
# Go to Status > Targets
# Look for "backend-api" job
```

### 4. Verify Alerts

```bash
# Check if alerts are loaded
kubectl port-forward -n monitoring svc/prometheus-operated 9090:9090

# Open browser: http://localhost:9090
# Go to Alerts
# Look for "backend-api" alerts
```

## Alert Groups

### 1. Availability Alerts (Critical)
- `BackendServiceDown` - Service is down for > 1 minute
- `BackendCriticalErrorRate` - Error rate > 10% for > 2 minutes

### 2. Performance Alerts (Warning/Critical)
- `BackendHighLatency` - P95 latency > 1s for > 10 minutes
- `BackendVeryHighLatency` - P95 latency > 3s for > 5 minutes (Critical)
- `BackendHighDatabaseLatency` - DB P95 latency > 0.5s for > 10 minutes

### 3. Authentication Alerts (Warning/Critical)
- `BackendHighAuthFailureRate` - Auth failure rate > 30% for > 5 minutes
- `BackendBruteForceAttack` - > 10 failed auth/sec for > 2 minutes (Critical)

### 4. Rate Limiting Alerts (Warning)
- `BackendHighRateLimitHits` - Rate limit hits > 10/sec for > 5 minutes

### 5. Resource Alerts (Warning)
- `BackendHighMemoryUsage` - Memory > 512MB for > 10 minutes
- `BackendHighCPUUsage` - CPU > 80% for > 10 minutes
- `BackendHighEventLoopLag` - Event loop lag > 1s for > 5 minutes
- `BackendDatabaseConnectionsHigh` - Active connections > 8/10 for > 10 minutes

### 6. Business Metrics (Info)
- `BackendLowJobPublishRate` - Job publish rate < 0.01/sec for > 2 hours
- `BackendNoJobViews` - Job view rate < 0.1/sec for > 2 hours

## Customization

### Adjust Alert Thresholds

Edit `prometheus-rules.yaml` and modify the `expr` field:

```yaml
# Example: Change high latency threshold from 1s to 2s
- alert: BackendHighLatency
  expr: |
    histogram_quantile(0.95,
      sum(rate(http_request_duration_seconds_bucket[5m])) by (le)
    ) > 2  # Changed from 1 to 2
```

### Adjust Scrape Interval

Edit `prometheus-servicemonitor.yaml`:

```yaml
endpoints:
- port: http
  path: /metrics
  interval: 60s  # Changed from 30s to 60s
```

### Add New Alerts

Add to `prometheus-rules.yaml` under appropriate group:

```yaml
- alert: MyNewAlert
  expr: my_metric > threshold
  for: 5m
  labels:
    severity: warning
    component: backend-api
  annotations:
    summary: "Alert summary"
    description: "Alert description"
    runbook_url: "https://wiki.example.com/runbooks/my-alert"
```

## Troubleshooting

### ServiceMonitor not working

1. Check if Prometheus Operator is installed:
```bash
kubectl get pods -n monitoring | grep prometheus-operator
```

2. Check ServiceMonitor status:
```bash
kubectl describe servicemonitor backend-api -n production
```

3. Check Prometheus logs:
```bash
kubectl logs -n monitoring prometheus-prometheus-0 -c prometheus
```

### Alerts not firing

1. Check if PrometheusRule is loaded:
```bash
kubectl get prometheusrules -n production
```

2. Check Prometheus rules:
```bash
# Port forward to Prometheus
kubectl port-forward -n monitoring svc/prometheus-operated 9090:9090

# Open browser: http://localhost:9090/rules
```

3. Check alert expression in Prometheus:
```bash
# Open browser: http://localhost:9090/graph
# Enter alert expression and check if it returns data
```

### Metrics not appearing

1. Check if Backend API is exposing metrics:
```bash
kubectl port-forward -n production svc/backend-api 4000:4000
curl http://localhost:4000/metrics
```

2. Check if ServiceMonitor selector matches service labels:
```bash
kubectl get svc backend-api -n production -o yaml
# Check labels match ServiceMonitor selector
```

3. Check Prometheus targets:
```bash
# Port forward to Prometheus
kubectl port-forward -n monitoring svc/prometheus-operated 9090:9090

# Open browser: http://localhost:9090/targets
# Look for backend-api job
```

## Integration with Alertmanager

To receive alerts via Slack, PagerDuty, or email, configure Alertmanager:

```yaml
# alertmanager-config.yaml
route:
  group_by: ['alertname', 'severity']
  group_wait: 10s
  group_interval: 10s
  repeat_interval: 12h
  receiver: 'slack-notifications'
  routes:
  - match:
      severity: critical
    receiver: 'pagerduty-critical'

receivers:
- name: 'slack-notifications'
  slack_configs:
  - api_url: 'https://hooks.slack.com/services/YOUR/WEBHOOK/URL'
    channel: '#alerts'
    title: '{{ .GroupLabels.alertname }}'
    text: '{{ range .Alerts }}{{ .Annotations.description }}{{ end }}'

- name: 'pagerduty-critical'
  pagerduty_configs:
  - service_key: 'YOUR_PAGERDUTY_SERVICE_KEY'
```

## Related Documentation

- [Monitoring and Metrics](../docs/Backend/Monitoring%20and%20Metrics.md) - Complete monitoring guide
- [Security Guide](../docs/Backend/Security%20Guide.md) - Security implementation
- [API Reference](../docs/Backend/API%20Reference.md) - API documentation

## References

- [Prometheus Operator](https://github.com/prometheus-operator/prometheus-operator)
- [ServiceMonitor Spec](https://github.com/prometheus-operator/prometheus-operator/blob/main/Documentation/api.md#servicemonitor)
- [PrometheusRule Spec](https://github.com/prometheus-operator/prometheus-operator/blob/main/Documentation/api.md#prometheusrule)
- [Alertmanager Configuration](https://prometheus.io/docs/alerting/latest/configuration/)
