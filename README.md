# 📨 Sistema de Rastreo de Paquetes (Docker + Node.js + MongoDB + Monitoring)

Sistema distribuido para rastreo de pedidos con:

- **APIs Node.js** separadas para:
  - Clientes (`/clientes/**`)
  - Empleados (`/empleados/**`)
- **MongoDB Replica Set** (3 nodos: `mongo1`, `mongo2`, `mongo3`)
- **Nginx** como gateway:
  - Balanceo **least_conn** para EMPLEADOS
  - Balanceo **round robin** para CLIENTES
  - **Rate limiting** en rutas públicas de clientes
  - **Autenticación básica** para endpoints de empleados
- **Prometheus + Grafana + cAdvisor + Alertmanager**
- **Autoscaler** que escala servicios usando `docker compose` según alertas
- Políticas de seguridad (Nginx, Helmet, etc.)
- Enfoque de **Teorema CAP: AP (Availability + Partition tolerance)**

---

## 🧱 Arquitectura general

```text
Cliente/Empleado -> Nginx (8080)
  ├── /clientes/*  -> api-clientes-[1..N]
  └── /empleados/* -> api-empleados-[1..N] (Basic Auth)

APIs Node.js
  ├── Servicio CLIENTES  (consultas)
  └── Servicio EMPLEADOS (creación/actualización)

Persistencia
  └── MongoDB Replica Set (mongo1, mongo2, mongo3) con auth y keyfile

Monitoring
  ├── Prometheus (9090)
  ├── cAdvisor   (8080 interno)
  ├── Grafana    (3000)
  └── Alertmanager (9093) → Webhook → Autoscaler

Autoscaler
  └── Servicio Node que recibe alertas y ejecuta:
     docker compose up -d --no-build --no-recreate --scale ...
```
