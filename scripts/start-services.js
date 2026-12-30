const { spawn } = require('child_process');
const path = require('path');

const services = [
  { name: 'USER   ', dir: 'services/user-service', entry: 'src/server.js', port: 5001, color: '\x1b[36m' },
  { name: 'PRODUCT', dir: 'services/product-service', entry: 'src/server.js', port: 5002, color: '\x1b[32m' },
  { name: 'ORDER  ', dir: 'services/order-service', entry: 'src/server.js', port: 5003, color: '\x1b[33m' },
  { name: 'PAYMENT', dir: 'services/payment-service', entry: 'src/server.js', port: 5004, color: '\x1b[35m' },
  { name: 'ADMIN  ', dir: 'services/admin-service', entry: 'src/server.js', port: 5005, color: '\x1b[34m' }
];

const processes = [];
const resetColor = '\x1b[0m';

console.log('🚀 Starting all 5 Naveen E-commerce backend microservices...\n');

services.forEach(service => {
  const servicePath = path.resolve(__dirname, '..', service.dir);
  const child = spawn('node', [service.entry], {
    cwd: servicePath,
    env: { ...process.env, PORT: String(service.port) },
    stdio: ['inherit', 'pipe', 'pipe']
  });

  child.stdout.on('data', (data) => {
    const lines = data.toString().trim().split('\n');
    lines.forEach(line => {
      if (line) console.log(`${service.color}[${service.name}]${resetColor} ${line}`);
    });
  });

  child.stderr.on('data', (data) => {
    const lines = data.toString().trim().split('\n');
    lines.forEach(line => {
      if (line) console.error(`${service.color}[${service.name} ERR]${resetColor} \x1b[31m${line}\x1b[0m`);
    });
  });

  child.on('exit', (code) => {
    console.log(`${service.color}[${service.name}]${resetColor} Exited with code ${code}`);
  });

  processes.push(child);
});

const cleanup = () => {
  console.log('\n🛑 Shutting down all microservices...');
  processes.forEach(child => {
    if (!child.killed) {
      child.kill('SIGINT');
    }
  });
  process.exit(0);
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
