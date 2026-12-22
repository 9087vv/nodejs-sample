// 本地自测：启动 app.js 并请求 /fib 接口（对应手册 图9-1 的 app.js 逻辑）
// 使用 Node 内置 http 模块，兼容 Node 14/16/18
const { spawn } = require('child_process');
const path = require('path');
const http = require('http');

const port = 3456;
const appPath = path.join(__dirname, '..', 'app.js');

const child = spawn(process.execPath, [appPath, String(port)], {
  env: Object.assign({}, process.env, { PORT: String(port) }),
  stdio: ['ignore', 'pipe', 'pipe']
});

const timer = setTimeout(() => {
  child.kill();
  console.error('TIMEOUT: server did not respond');
  process.exit(1);
}, 10000);

function request() {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${port}/fib?n=10`, (res) => {
      let body = '';
      res.on('data', (c) => { body += c; });
      res.on('end', () => resolve({ status: res.statusCode, body }));
    }).on('error', reject);
  });
}

async function waitServer() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await request();
      if (r.status === 200) return r.body;
    } catch (e) { /* retry */ }
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error('server not ready');
}

waitServer().then(body => {
  console.log('GET /fib?n=10 =>', body);
  if (body !== '55') throw new Error('unexpected result: ' + body);
  console.log('TEST PASS');
  clearTimeout(timer);
  child.kill();
  process.exit(0);
}).catch(err => {
  console.error('TEST FAIL:', err.message);
  clearTimeout(timer);
  child.kill();
  process.exit(1);
});
