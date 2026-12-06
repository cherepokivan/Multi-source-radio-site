# Запуск сервера, передача аудио и настройка сайта

Эта инструкция описывает текущую схему Multi-source Radio: **Linux-сервер** принимает отдельные WebRTC-аудиоисточники и сводит их; локальный Icecast раздаёт итоговый mountpoint; сайт на Vercel только показывает интерфейс и отдаёт слушателю ссылку на Icecast напрямую.

```text
микрофон / отдельный soundboard source
        └── WebRTC + короткоживущий source token
              └── Audio Backend (Linux, серверное сведение)
                    └── Ogg Opus → локальный Icecast → HTTPS-домен слушателя

браузер слушателя ───────────────────────→ https://listen.<домен>/<mountpoint>
сайт Vercel: UI + короткие API-вызовы; непрерывный звук через Vercel не проходит
```

## Важно: что уже работает, а что ещё нет

- Репозиторий `Multi-source-radio` содержит запускаемый Node.js audio backend, Linux systemd unit и шаблон Icecast-конфигурации. Локальный Linux тест `deploy/icecast/test-local-icecast.sh` проверяет backend, два синтетических WebRTC-источника, серверное сведение и чтение общего mountpoint из локального Icecast 2.4.4.
- Публичный интернет, DNS/TLS, внешние NAT/CGNAT, TURN и браузерная/Android WebRTC-совместимость этим тестом **не подтверждены**. API пока экспериментальный: нет пользовательских ролей, TURN выдачи и rate limiting; не рассматривайте его как законченный internet-ready сервис без дополнительного hardening.
- На текущем сайте `/control` пока заглушка. В текущем Android-приложении режим Icecast отправляет MP3 **напрямую в Icecast**, а не в WebRTC mixer. Он не превращается в отдельный источник общего микшера. Не направляйте его в выходной `main.opus`: этот mountpoint принадлежит backend и рассчитан на Ogg Opus.
- Поэтому сейчас можно поднять сервер и проверить полный путь смешивания синтетическими источниками тестом. Передача реального микрофона в общий mixer через сайт станет доступна после отдельной реализации `/control` и WebRTC-клиента.

## 1. Подготовьте Linux-сервер

Используйте постоянно работающий Linux-сервер/VPS с публичной сетевой доступностью, DNS-записями и открытыми портами 80/443 для HTTPS reverse proxy. Проверенная в репозитории среда — Ubuntu 24.04.5 и Icecast 2.4.4. Наличие публичного IP или домена у вас здесь не предполагается. Termux не описывается как готовый production runtime.

Установите Icecast, Python, Nginx и Certbot; установите Node.js 22 или новее из официального источника, затем pnpm 11.25.0:

```bash
sudo apt-get update
sudo apt-get install -y icecast2 python3 nginx certbot python3-certbot-nginx
node --version   # должно быть v22 или новее
npm install --global pnpm@11.25.0
pnpm --version
```

Получите серверный репозиторий в пути, ожидаемом примером systemd unit, и установите зависимости:

```bash
sudo git clone https://github.com/cherepokivan/Multi-source-radio.git /opt/multi-source-radio
cd /opt/multi-source-radio
sudo pnpm install --frozen-lockfile
```

Если репозиторий уже склонирован, не клонируйте его поверх — перейдите в существующую рабочую копию и обновите её обычным Git-процессом.

## 2. Создайте секреты и задайте канал

Секреты генерируются на сервере, не в Git и не в браузере. Один раз создайте системного пользователя `radio`, каталог конфигурации и файл с правами только для root и группы сервиса:

```bash
sudo useradd --system --user-group --home-dir /var/lib/multi-source-radio \
  --create-home --shell /usr/sbin/nologin radio
sudo install -d -o root -g radio -m 0750 /etc/multi-source-radio
sudo /opt/multi-source-radio/deploy/icecast/create-secrets.sh \
  /etc/multi-source-radio/stack.env
sudo chown root:radio /etc/multi-source-radio/stack.env
sudo chmod 0640 /etc/multi-source-radio/stack.env
```

Скрипт создаёт случайные `ICECAST_SOURCE_PASSWORD`, `ICECAST_ADMIN_PASSWORD`, `ICECAST_RELAY_PASSWORD` и `AUDIO_ADMIN_TOKEN`; значения он не печатает. Если пользователь `radio` уже есть, пропустите только команду `useradd`. Не отправляйте эти значения в чат и не коммитьте заполненный `stack.env`.

Укажите в закрытом файле `stack.env` фактический hostname сервера вместо `ICECAST_HOSTNAME=localhost`, например свой аудиодомен. Открывайте файл через `sudoedit`; не выводите секреты в общий лог или репозиторий.

Скопируйте несекретный конфиг каналов и отредактируйте его:

```bash
sudo cp /opt/multi-source-radio/deploy/icecast/audio-server.example.json \
  /etc/multi-source-radio/audio-server.json
sudo chown root:radio /etc/multi-source-radio/audio-server.json
sudo chmod 0640 /etc/multi-source-radio/audio-server.json
sudoedit /etc/multi-source-radio/audio-server.json
```

Для первого канала согласуйте `channelId` и `mountpoint` с сайтом. Например, оставьте `channelId: "main"` и `mountpoint: "/main.opus"`. В `api.allowedOrigins` задайте **точный origin сайта** без пути и без завершающего `/`, например `https://radio.example.com`; используйте ваш реальный production origin. Не ставьте wildcard `*`. Оставьте `api.host` и `icecast.host` равными `127.0.0.1`, `api.port` — `8787`, `icecast.port` — `8000`, `icecast.tls` — `false`: TLS завершит Nginx на той же машине.

Пример несекретного JSON (замените origin сайта и не добавляйте в JSON пароли/токены):

```json
{
  "api": {
    "host": "127.0.0.1",
    "port": 8787,
    "allowedOrigins": ["https://radio.example.com"]
  },
  "icecast": {
    "host": "127.0.0.1",
    "port": 8000,
    "tls": false
  },
  "channels": [
    {
      "channelId": "main",
      "mountpoint": "/main.opus",
      "bitrate": 96000,
      "maxSources": 32
    }
  ]
}
```

## 3. Сгенерируйте Icecast config и запустите службы

Из приватного env-файла отрендерьте Icecast XML. Временный XML удаляется сразу после установки:

```bash
sudo python3 /opt/multi-source-radio/deploy/icecast/render-config.py \
  --env-file /etc/multi-source-radio/stack.env \
  /tmp/multi-source-radio-icecast.xml
sudo chown icecast2:icecast /tmp/multi-source-radio-icecast.xml
sudo chmod 0640 /tmp/multi-source-radio-icecast.xml
sudo install -o icecast2 -g icecast -m 0640 \
  /tmp/multi-source-radio-icecast.xml /etc/icecast2/icecast.xml
sudo rm -f /tmp/multi-source-radio-icecast.xml
```

Если имена пользователя или группы Icecast в вашем дистрибутиве отличаются, подставьте фактические значения. Включите Icecast и затем backend:

```bash
sudo systemctl enable --now icecast2
sudo cp /opt/multi-source-radio/deploy/icecast/multi-source-radio-audio.service \
  /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now multi-source-radio-audio
sudo systemctl status icecast2 multi-source-radio-audio
```

Unit ожидает checkout в `/opt/multi-source-radio`, env-файл в `/etc/multi-source-radio/stack.env` и JSON в `/etc/multi-source-radio/audio-server.json`. Если путь другой, сначала поправьте `WorkingDirectory` и `ExecStart` в unit. Посмотреть журналы:

```bash
sudo journalctl -u icecast2 -f
sudo journalctl -u multi-source-radio-audio -f
```

Backend использует `ICECAST_SOURCE_PASSWORD` и `AUDIO_ADMIN_TOKEN` из закрытого env-файла; Icecast и backend запускают внутреннее source-соединение на loopback. Не открывайте порты 8000 или 8787 напрямую в firewall.

## 4. Подключите DNS, HTTPS и WSS на Linux-сервере

Выберите реальные имена, например `listen.example.com` для аудио и `api.example.com` для API/signaling. Это только образец. Создайте DNS A-записи (либо корректные AAAA) на фактический адрес сервера; откройте для внешнего трафика только 80/443. После того как DNS указывает на сервер, временно настройте Nginx HTTP vhost на порту 80 для обоих имён и выпустите сертификат:

```bash
sudo certbot --nginx -d listen.example.com -d api.example.com
sudo certbot renew --dry-run
```

Затем установите HTTPS vhost конфигурацию ниже (либо объедините её с созданной Certbot), проверяя, что пути к certificate/key соответствуют реально выпущенным сертификатам.

Пример Nginx vhost для одного публичного Icecast mountpoint. Сертификат в примере уже выпущен. Для других mountpoint добавьте отдельные `location = ...`; `location /` намеренно закрывает Icecast admin и прочие URL:

```nginx
server {
    listen 443 ssl http2;
    server_name listen.example.com;
    ssl_certificate     /etc/letsencrypt/live/listen.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/listen.example.com/privkey.pem;

    location = /main.opus {
        proxy_pass http://127.0.0.1:8000/main.opus;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_buffering off;
        proxy_request_buffering off;
        proxy_read_timeout 1h;
        proxy_send_timeout 1h;
        add_header Cache-Control "no-store";
    }

    location / { return 404; }
}
```

Для WebSocket используйте переменную соединения, объявленную внутри `http {}` блока Nginx:

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}
```

Пример API/WSS vhost:

```nginx
server {
    listen 443 ssl http2;
    server_name api.example.com;
    ssl_certificate     /etc/letsencrypt/live/api.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.example.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 1h;
        proxy_send_timeout 1h;
    }
}
```

После установки файлов выполните проверку конфигурации и reload:

```bash
sudo nginx -t
sudo systemctl reload nginx
sudo certbot renew --dry-run
```

Не публикуйте credentials Icecast source/admin или backend admin token в Nginx-публичный конфиг, URL, browser bundle либо Android-клиент. Выход backend через Icecast `SOURCE` помечен серверным README как экспериментальный/legacy, поэтому совместимость необходимо перепроверять при обновлении Icecast.

## 5. Проверьте сервер и общий эфир

На Linux-сервере выполните предусмотренный репозиторием интеграционный тест:

```bash
cd /opt/multi-source-radio
./deploy/icecast/test-local-icecast.sh
```

Этот тест поднимает временный loopback Icecast, создаёт два синтетических WebRTC источника и проверяет, что они слышны в одном общем выходе. Это не тест вашего DNS/TLS и не передача реального микрофона. После ручной сетевой настройки можно проверить неавторизованный health endpoint и mountpoint:

```bash
curl -fsS https://api.example.com/v1/health
```

Откройте `https://listen.example.com/main.opus` через сайт `/listen` или напрямую в подходящем браузере. Поток должен быть доступен по HTTPS; браузерная поддержка контейнера/кодека зависит от клиента. Проверьте именно тот телефон и браузер, которыми будут пользоваться слушатели.

## 6. Как сейчас передать реальный звук

**В общий серверный mixer:** текущий backend умеет принять каждый источник отдельным WebRTC-соединением и короткоживущим source token. Но текущий сайт ещё не реализует выдачу токена, PTT или WebRTC-передатчик, а Android-клиент подключается к Icecast напрямую и не поддерживает этот backend. Поэтому для реального микрофона в общем эфире нужно дождаться реализации совместимого клиента; не публикуйте admin token и не создавайте source token публичным способом.

**Прямая публикация с Android в Icecast:** приложение `Multi-source-radio-app` умеет посылать MP3 на Icecast source mountpoint с username (обычно `source`) и source password. Это самостоятельный Icecast stream, он обходит mixer. Используйте отдельный mountpoint, например `/mobile.mp3`, и не направляйте этот MP3-клиент в занятый backend-ом `/main.opus`. Такой прямой MP3 mount можно отдельно добавить в `RADIO_CHANNELS_JSON` сайта, но он не будет суммой с источниками backend.

## 7. Подключите сайт к Vercel

Импортируйте в Vercel репозиторий `cherepokivan/Multi-source-radio-site`. В `vercel.json` уже заданы Vite build и SPA routes `/listen` и `/control`; аудиопоток в rewrite-правила добавлять нельзя. При необходимости назначьте сайту собственный домен через **Vercel Project → Settings → Domains** и укажите этот точный origin в `api.allowedOrigins` на сервере.

В **Vercel Project → Settings → Environment Variables** задайте для Production (и отдельно для Preview, если нужно) значения:

| Variable | Значение | Видно в браузере? |
| --- | --- | --- |
| `ICECAST_PUBLIC_BASE_URL` | `https://listen.example.com` — HTTPS origin Icecast reverse proxy, без пути | Да, это публичный URL |
| `RADIO_CHANNELS_JSON` | Например: `[{"channelId":"main","name":"Главный эфир","mountpoint":"/main.opus"}]` | Да, только настройки публичного канала |
| `AUDIO_BACKEND_URL` | `https://api.example.com` | Да, только origin backend API |
| `AUDIO_BACKEND_WS_URL` | `wss://api.example.com/v1/signaling` | Да, публичный WebSocket URL |
| `AUDIO_BACKEND_ADMIN_TOKEN` | Секретное значение `AUDIO_ADMIN_TOKEN` с Linux-сервера | **Нет. Только server-side** |
| `CONTROL_ACCESS_CODE` | Отдельный сильный пароль доступа к будущему `/control` | **Нет. Только server-side; сейчас ещё не используется** |

Замените каждый `example.com`, канал и mountpoint на реальные значения. Не добавляйте префикс `VITE_` к секретам. Source/admin пароли Icecast не нужны слушателю и не должны попадать ни в одну переменную frontend. `AUDIO_BACKEND_ADMIN_TOKEN` в Vercel — копия серверного `AUDIO_ADMIN_TOKEN`, а не `ICECAST_SOURCE_PASSWORD`.

Для пароля `/control` в будущем: создайте отдельный `CONTROL_ACCESS_CODE` в **Vercel Environment Variables**, сохраните его для нужных окружений и запустите redeploy. Он должен проверяться серверным API; при отсутствии пароля доступ должен закрываться. В текущей версии `/control` — заглушка, поэтому само добавление этой переменной пока не включает вход или управление.

После добавления/изменения Variables запустите новый Vercel deployment. Откройте сайт и перейдите на `/listen`: выберите настроенный канал и нажмите «Слушать эфир». Если host/channel не заданы, страница честно показывает, что конфигурация не готова. Сайт не ретранслирует звук: браузер подключается непосредственно к `ICECAST_PUBLIC_BASE_URL + mountpoint`.

## Ссылки на контракты проекта

- [Linux/Icecast deployment guide сервера](https://github.com/cherepokivan/Multi-source-radio/blob/main/deploy/icecast/README.md)
- [Audio backend API v1 и ограничения](https://github.com/cherepokivan/Multi-source-radio/blob/main/docs/audio-backend-api-v1.md)
- [Текущая Icecast-публикация Android-клиента](https://github.com/cherepokivan/Multi-source-radio-app/blob/main/docs/icecast-publishing.md)
