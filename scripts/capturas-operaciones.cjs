const fs = require('node:fs');
const path = require('node:path');

const BASE = 'http://127.0.0.1:9333';
const APP = 'http://localhost:9000';
const OUT = path.resolve(process.argv[2] || 'validacion-operaciones');

fs.mkdirSync(OUT, { recursive: true });

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function json(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`HTTP ${response.status} en ${url}`);
  return response.json();
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(`${message.error.code}: ${message.error.message}`));
        else resolve(message.result);
      }
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

async function abrirCdp() {
  const target = await json(
    `${BASE}/json/new?${encodeURIComponent(`${APP}/#/iniciar-sesion`)}`,
    { method: 'PUT' },
  );
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  return new Cdp(ws);
}

async function evaluar(cdp, expression) {
  const result = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
    userGesture: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  }
  return result.result.value;
}

async function iniciarSesion(cdp) {
  await wait(1600);
  const result = await evaluar(
    cdp,
    `(async () => {
      const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const inputs = [...document.querySelectorAll('form input')];
      if (inputs.length < 2) return { ok: false, motivo: 'sin campos', texto: document.body.innerText.slice(0, 300) };
      const fijar = (input, valor) => {
        const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
        descriptor.set.call(input, valor);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      };
      fijar(inputs[0], 'admin.pruebas.ops@comarapa.test');
      fijar(inputs[1], 'PruebaOps2026!');
      await esperar(150);
      const boton = [...document.querySelectorAll('button')].find((elemento) => elemento.textContent.includes('Iniciar sesión'));
      boton?.click();
      for (let intento = 0; intento < 60; intento += 1) {
        await esperar(250);
        if (sessionStorage.getItem('comarapa_market_sesion')) {
          return { ok: true, url: location.href };
        }
      }
      return { ok: false, motivo: 'sin sesión', url: location.href, texto: document.body.innerText.slice(0, 500) };
    })()`,
  );
  if (!result?.ok) throw new Error(`No se pudo iniciar sesión: ${JSON.stringify(result)}`);
  console.log('Sesión iniciada:', result.url);
}

async function navegar(cdp, url) {
  await cdp.send('Page.navigate', { url });
  await wait(2300);
}

async function metricas(cdp, width, height, mobile) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
    screenWidth: width,
    screenHeight: height,
  });
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 });
  await wait(500);
}

async function menuAbierto(cdp) {
  return evaluar(
    cdp,
    `(() => {
      const drawer = document.querySelector('.q-drawer');
      if (!drawer) return null;
      return getComputedStyle(drawer).transform;
    })()`,
  );
}

async function abrirMenu(cdp, abrir) {
  const transform = await menuAbierto(cdp);
  if (!transform) return;
  const estaAbierto = !String(transform).includes('-270');
  if (estaAbierto === abrir) return;
  await evaluar(
    cdp,
    `(() => {
      const boton = [...document.querySelectorAll('button')].find((elemento) => elemento.getAttribute('aria-label') === 'Abrir menú');
      boton?.click();
      return Boolean(boton);
    })()`,
  );
  await wait(800);
}

async function expandirOperaciones(cdp, expandido) {
  const estado = await evaluar(
    cdp,
    `(() => {
      const primero = document.querySelector('.menu-administracion__subitem');
      if (!primero) return null;
      const rect = primero.getBoundingClientRect();
      return rect.height > 0 && rect.width > 0;
    })()`,
  );
  if (estado === null || estado === expandido) return;
  await evaluar(
    cdp,
    `(() => {
      const cabecera = [...document.querySelectorAll('.menu-administracion .q-expansion-item .q-item')]
        .find((elemento) => elemento.textContent.includes('Operaciones'));
      cabecera?.click();
      return Boolean(cabecera);
    })()`,
  );
  await wait(700);
}

async function capturar(cdp, nombre, fullPage = false) {
  const params = { format: 'png', fromSurface: true, captureBeyondViewport: fullPage };
  if (fullPage) {
    const layout = await cdp.send('Page.getLayoutMetrics');
    const ancho = Math.ceil(layout.cssContentSize.width);
    const alto = Math.ceil(layout.cssContentSize.height);
    params.clip = { x: 0, y: 0, width: ancho, height: alto, scale: 1 };
  }
  const screenshot = await cdp.send('Page.captureScreenshot', params);
  const archivo = path.join(OUT, `${nombre}.png`);
  fs.writeFileSync(archivo, Buffer.from(screenshot.data, 'base64'));
  const bytes = fs.statSync(archivo).size;
  console.log(`Captura ${archivo} (${bytes} bytes)`);
  return archivo;
}

async function prepararVista(cdp, ancho, alto, movil, modulo, menu, expandido) {
  await metricas(cdp, ancho, alto, movil);
  await navegar(cdp, `${APP}/#/administracion/operaciones?modulo=${modulo}`);
  if (menu) {
    await abrirMenu(cdp, true);
    await expandirOperaciones(cdp, expandido);
  } else {
    await abrirMenu(cdp, false);
  }
  await wait(500);
}

async function main() {
  const cdp = await abrirCdp();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await iniciarSesion(cdp);

  // Escritorio: el drawer es persistente desde el breakpoint lg.
  await prepararVista(cdp, 1440, 900, false, 'ventas', true, true);
  await capturar(cdp, '01-escritorio-menu-expandido');
  await expandirOperaciones(cdp, false);
  await capturar(cdp, '02-escritorio-menu-contraido');
  await expandirOperaciones(cdp, true);

  const modulos = ['soporte', 'reportes', 'ventas', 'compras', 'pagos', 'caja', 'qr'];
  for (let i = 0; i < modulos.length; i += 1) {
    const modulo = modulos[i];
    await prepararVista(cdp, 1440, 900, false, modulo, true, true);
    await capturar(cdp, `${String(i + 3).padStart(2, '0')}-escritorio-${modulo}`);
  }

  // Tablet.
  await prepararVista(cdp, 820, 1100, false, 'ventas', true, true);
  await capturar(cdp, '11-tablet-menu-expandido');
  await abrirMenu(cdp, false);
  await capturar(cdp, '12-tablet-ventas');

  // Móvil.
  await prepararVista(cdp, 390, 844, true, 'soporte', true, true);
  await capturar(cdp, '21-movil-menu-expandido');
  await abrirMenu(cdp, false);
  await capturar(cdp, '23-movil-soporte');

  for (const modulo of ['ventas', 'compras', 'pagos', 'caja', 'qr', 'reportes']) {
    await prepararVista(cdp, 390, 844, true, modulo, false, true);
    await capturar(cdp, `24-movil-${modulo}`);
  }

  await cdp.ws.close();
  console.log('Capturas completadas en', OUT);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
