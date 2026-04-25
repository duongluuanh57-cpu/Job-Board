# Kubernetes Monitoring Configuration

## Overview

This directory contains Kubernetes manifests for Prometheus monitoring integration.

## Files

- `prometheus-servicemonitor.yaml` - ServiceMonitor for automatic service discovery
- `prometheus-rules.yaml` - Alerting and recording rules

## Prerequisites

- Kubernetes cluster with Prometheus Operator installed
- `monitoring` namespace created

```bash
kubectl create namespace monitoring
```

## Installation

### 1. Install Prometheus Operator (if not already installed)

```bash
# Using Helm
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update

helm install prometheus prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  --create-namespace \
  --set prometheus.prometheusSpec.retention=30d \
  --set prometheus.prometheusSpec.storageSpec.volumeClaimTemplate.spec.resources.requests.storage=50Gi
```

### 2. Deploy ServiceMonitor

```bash
kubectl apply -f prometheus-servicemonitor.yaml
```

Verify:
```bash
kubectl get servicemonitor -n production
kubectl describe servicemonitor backend-api -n production
```

### 3. Deploy PrometheusRule

```bash
kubectl apply -f prometheus-rules.yaml
```

Verify:
```bash
kubectl get prometheusrule -n monitoring
kubectl describe prometheusrule backend-api-rules -n monitoring
```

## Verification

### Check Prometheus Targets

1. Port-forward Prometheus:
   ```bash
   kubectl port-forward -n monitoring svc/prometheus-kube-prometheus-prometheus 9090:9090
   ```

2. Open browser: http://localhost:9090/targets

3. Look for `backend-api` job and verify status is "UP"

### Check Metrics

```bash
# Port-forward to backend API
kubectl port-forward -n production svc/backend-api 3000:3000

# Fetch metrics
curl http://localhost:3000/metrics
```

### Check Alerts

1. Port-forward Prometheus:
   ```bash
   kubectl port-forward -n monitoring svc/prometheus-kube-prometheus-prometheus 9090:9090
   ```

2. Open browser: http://localhost:9090/alerts

3. Verify rules are loaded

## Configuration

### ServiceMonitor

The ServiceMonitor automatically discovers backend-api pods and scrapes metrics:

- **Namespace**: `production`
- **Selector**: `app: backend-api`
- **Endpoint**: `/metrics`
- **Interval**: 30s
- **Timeout**: 10s

### PrometheusRule

Includes:

**Alerts:**
- `BackendHighErrorRate` - Error rate > 5%
- `BackendHighLatency` - P95 latency > 1s
- `BackendServiceDown` - Service unavailable
- `BackendHighDatabaseLatency` - DB query P95 > 0.5s
- `BackendHighAuthFailureRate` - Auth failure > 30%
- `BackendHighRateLimitHits` - Rate limit hits > 10/s

**Recording Rules:**
- `backend_api:http_requests:rate5m`
- `backend_api:http_requests:error_rate5m`
- `backend_api:http_request_duration:p50/p95/p99`
- `backend_api:database_query_duration:p95`

## Alertmanager Integration

### Configure Slack Notifications

Edit Alertmanager config:

```yaml
receivers:
- name: backend-team
  slack_configs:
  - channel: '#backend-alerts'
    api_url: 'https://hooks.slack.com/services/YOUR/SLACK/WEBHOOK'
    title: '{{ .GroupLabels.alertname }}'
    text: '{{ range .Alerts }}{{ .Annotations.description }}{{ end }}'
```

Apply:
```bash
kubectl edit secret alertmanager-prometheus-kube-prometheus-alertmanager -n monitoring
```

## Grafana Dashboard

### Access Grafana

```bash
# Port-forward
kubectl port-forward -n monitoring svc/prometheus-grafana 3001:80

# Get admin password
kubectl get secret -n monitoring prometheus-grafana -o jsonpath="{.data.admin-password}" | base64 --decode
```

Open: http://localhost:3001

### Import Dashboard

1. Go to Dashboards → Import
2. Use dashboard ID: `11159` (Node.js Application Dashboard)
3. Or create custom dashboard with queries from `docs/Backend/Monitoring and Metrics.md`

## Troubleshooting

### ServiceMonitor not working

```bash
# Check if ServiceMonitor is created
kubectl get servicemonitor -n production

# Check Prometheus operator logs
kubectl logs -n monitoring -l app.kubernetes.io/name=prometheus-operator

# Check if service has correct labels
kubectl get svc -n production backend-api -o yaml
```

### Metrics not appearing

```bash
# Check if pods are running
kubectl get pods -n production -l app=backend-api

# Check pod logs
kubectl logs -n production -l app=backend-api

# Test metrics endpoint
kubectl exec -n production -it <pod-name> -- curl localhost:3000/metrics
```

### Alerts not firing

```bash
# Check PrometheusRule
kubectl get prometheusrule -n monitoring

# Check Prometheus rules
# Port-forward and visit: http://localhost:9090/rules

# Check Alertmanager
kubectl port-forward -n monitoring svc/prometheus-kube-prometheus-alertmanager 9093:9093
# Visit: http://localhost:9093
```

## Customization

### Adjust Scrape Interval

Edit `prometheus-servicemonitor.yaml`:

```yaml
endpoints:
- port: http
  path: /metrics
  interval: 15s  # Change from 30s to 15s
```

### Modify Alert Thresholds

Edit `prometheus-rules.yaml`:

```yaml
- alert: BackendHighErrorRate
  expr: |
    sum(rate(http_requests_total{status_code=~"5.."}[5m])) /
    sum(rate(http_requests_total[5m])) > 0.10  # Change from 0.05 to 0.10
```

### Add Custom Recording Rules

Edit `prometheus-rules.yaml`:

```yaml
- name: backend_api_custom_rules
  interval: 30s
  rules:
  - record: backend_api:custom_metric
    expr: your_promql_query_here
```

## Security

### Protect Metrics Endpoint

Add authentication to `/metrics` endpoint in production:

```typescript
// In src/plugins/metrics.ts
fastify.get('/metrics', {
  preHandler: async (request, reply) => {
    const token = request.headers['authorization'];
    if (token !== `Bearer ${process.env.METRICS_TOKEN}`) {
      reply.code(401).send({ error: 'Unauthorized' });
    }
  }
}, async (request, reply) => {
  reply.header('Content-Type', register.contentType);
  return register.metrics();
});
```

### Network Policies

Restrict access to metrics endpoint:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: backend-api-metrics
  namespace: production
spec:
  podSelector:
    matchLabels:
      app: backend-api
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          name: monitoring
    ports:
    - protocol: TCP
      port: 3000
```

## Resources

- [Prometheus Operator Documentation](https://prometheus-operator.dev/)
- [ServiceMonitor Spec](https://prometheus-operator.dev/docs/operator/api/#monitoring.coreos.com/v1.ServiceMonitor)
- [PrometheusRule Spec](https://prometheus-operator.dev/docs/operator/api/#monitoring.coreos.com/v1.PrometheusRule)
