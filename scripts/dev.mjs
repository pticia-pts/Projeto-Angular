import { spawn } from 'node:child_process';
import { createConnection } from 'node:net';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startApiServer } from '../server/index.mjs';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const apiServer = await startApiServer();
const angularCli = resolve(projectRoot, 'node_modules/@angular/cli/bin/ng.js');

async function portaDisponivel(porta) {
  const enderecoOcupado = (host) => new Promise((resolveOcupado) => {
    const socket = createConnection({ host, port: porta });
    socket.setTimeout(500);
    socket.once('connect', () => {
      socket.destroy();
      resolveOcupado(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolveOcupado(false);
    });
    socket.once('error', () => resolveOcupado(false));
  });
  const [ipv4Ocupado, ipv6Ocupado] = await Promise.all([
    enderecoOcupado('127.0.0.1'),
    enderecoOcupado('::1'),
  ]);
  return !ipv4Ocupado && !ipv6Ocupado;
}

async function escolherPorta() {
  for (let porta = 4200; porta <= 4210; porta += 1) {
    if (await portaDisponivel(porta)) return porta;
  }
  throw new Error('Não há uma porta disponível entre 4200 e 4210 para o Angular.');
}

const porta = await escolherPorta();
if (porta !== 4200) {
  console.log(`A porta 4200 já está ocupada; Angular será iniciado em http://localhost:${porta}`);
}
const angular = spawn(process.execPath, [angularCli, 'serve', '--port', String(porta), '--proxy-config', 'proxy.conf.json'], {
  cwd: projectRoot,
  stdio: 'inherit',
});

let shuttingDown = false;

async function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  angular.kill();
  await new Promise((resolveClose, rejectClose) => {
    apiServer.close((error) => (error ? rejectClose(error) : resolveClose()));
  });
  process.exitCode = code;
}

angular.on('error', (error) => {
  console.error('Não foi possível iniciar o Angular CLI:', error);
  void shutdown(1);
});
angular.on('exit', (code) => void shutdown(code ?? 1));
process.on('SIGINT', () => void shutdown(0));
process.on('SIGTERM', () => void shutdown(0));
