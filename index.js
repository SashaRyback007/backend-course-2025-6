const http = require('http');
const { program } = require('commander');
const fs = require('fs');
const path = require('path');

// 1. Налаштування аргументів командного рядка через Commander.js
program
  .requiredOption('-h, --host <type>', 'адреса сервера')
  .requiredOption('-p, --port <number>', 'порт сервера')
  .requiredOption('-c, --cache <path>', 'шлях до директорії з кешованими файлами');

program.parse(process.argv);
const options = program.opts();

// 2. Перевірка та створення директорії кешу
const cachePath = path.resolve(options.cache);
if (!fs.existsSync(cachePath)) {
    try {
        fs.mkdirSync(cachePath, { recursive: true });
        console.log(`Директорію для кешу створено: ${cachePath}`);
    } catch (err) {
        console.error(`Помилка при створенні директорії: ${err.message}`);
        process.exit(1);
    }
}

// 3. Створення HTTP сервера
const server = http.createServer((req, res) => {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/plain');
    res.end('Inventory Service is running\n');
});

// 4. Запуск сервера з параметрами з командного рядка
server.listen(options.port, options.host, () => {
    console.log(`Сервер запущено за адресою http://${options.host}:${options.port}/`);
    console.log(`Кеш зберігається у: ${cachePath}`);
});