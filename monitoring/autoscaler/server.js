const express = require('express');
const bodyParser = require('body-parser');
const { exec } = require('child_process');

const app = express();
app.use(bodyParser.json());

const estadoEscala = {
  clientes: 'normal',
  empleados: 'normal'
};

function ejecutarComando(comando, descripcion) {
  console.log(`\n[AUTOSCALER] Ejecutando: ${descripcion}`);
  console.log(`[AUTOSCALER] ${comando}`);
  exec(comando, (error, stdout, stderr) => {
    if (error) {
      console.error('[AUTOSCALER] Error ejecutando comando:', error.message);
      if (stderr) console.error('[AUTOSCALER] STDERR:', stderr);
      return;
    }
    if (stdout) console.log('[AUTOSCALER] STDOUT:', stdout);
  });
}

app.post('/alerts', (req, res) => {
  console.log('\n*** Alertmanager webhook recibido ***');
  const alerts = req.body.alerts || [];

  alerts.forEach((alert) => {
    console.log(`Alerta: ${alert.labels.alertname} - estado: ${alert.status}`);

    const tipoServicio = alert.labels.tipo_servicio; // clientes / empleados
    const instancia = alert.labels.instance || 'desconocida';

    if (!tipoServicio) {
      console.log('→ Alerta sin tipo_servicio, solo se registra.');
      return;
    }

    // 🔥 FIRING → ESCALAR
    if (alert.status === 'firing') {
      if (tipoServicio === 'clientes' && estadoEscala.clientes === 'normal') {
        console.log(`→ Alto tráfico en CLIENTES (${instancia}). Escalando servicios de clientes...`);
        estadoEscala.clientes = 'escalado';

        const cmd =
          'docker-compose -f /workspace/docker-compose.yml -p sistema-rastreo-paquetes ' +
          'up -d --no-build --no-recreate ' +
          '--scale api-clientes-1=3 --scale api-clientes-2=3 ' +
          'api-clientes-1 api-clientes-2';
        ejecutarComando(cmd, 'Escalar servicios de CLIENTES a 3 réplicas');
      }

      if (tipoServicio === 'empleados' && estadoEscala.empleados === 'normal') {
        console.log(`→ Alto tráfico en EMPLEADOS (${instancia}). Escalando servicios de empleados...`);
        estadoEscala.empleados = 'escalado';

        const cmd =
          'docker-compose -f /workspace/docker-compose.yml -p sistema-rastreo-paquetes ' +
          'up -d --no-build --no-recreate ' +
          '--scale api-empleados-1=3 --scale api-empleados-2=3 ' +
          'api-empleados-1 api-empleados-2';
        ejecutarComando(cmd, 'Escalar servicios de EMPLEADOS a 3 réplicas');
      }
    }

    // ✅ RESOLVED → VOLVER A NORMAL
    if (alert.status === 'resolved') {
      if (tipoServicio === 'clientes' && estadoEscala.clientes === 'escalado') {
        console.log('→ Alerta de CLIENTES resuelta. Bajando escala a valores normales...');
        estadoEscala.clientes = 'normal';

        const cmd =
          'docker-compose -f /workspace/docker-compose.yml -p sistema-rastreo-paquetes ' +
          'up -d --no-build --no-recreate ' +
          '--scale api-clientes-1=2 --scale api-clientes-2=2 ' +
          'api-clientes-1 api-clientes-2';
        ejecutarComando(cmd, 'Bajar servicios de CLIENTES a 2 réplicas');
      }

      if (tipoServicio === 'empleados' && estadoEscala.empleados === 'escalado') {
        console.log('→ Alerta de EMPLEADOS resuelta. Bajando escala a valores normales...');
        estadoEscala.empleados = 'normal';

        const cmd =
          'docker-compose -f /workspace/docker-compose.yml -p sistema-rastreo-paquetes ' +
          'up -d --no-build --no-recreate ' +
          '--scale api-empleados-1=2 --scale api-empleados-2=2 ' +
          'api-empleados-1 api-empleados-2';
        ejecutarComando(cmd, 'Bajar servicios de EMPLEADOS a 2 réplicas');
      }
    }
  });

  res.json({ status: 'ok' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'autoscaler ok' });
});

const port = process.env.PORT || 8082;
app.listen(port, () => {
  console.log(`Autoscaler escuchando en puerto ${port}`);
});
