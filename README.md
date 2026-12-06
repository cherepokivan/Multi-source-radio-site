# Multi-source Radio Site

Веб-сайт интернет-радио: Vercel обслуживает интерфейс, а браузер слушателя запрашивает собранный серверный эфир непосредственно у HTTPS-домена собственного Icecast. Vercel не проксирует аудио и не смешивает источники.

## Полная инструкция

Порядок установки Linux audio backend и Icecast, DNS/TLS/WSS, проверки микшера, Vercel deployment, настройки Environment Variables и ограничения текущих способов передачи звука описаны в [инструкции по серверу, вещанию и настройке сайта](docs/server-and-site-setup-ru.md).

## Страницы

- `/listen` — готовый эфир Icecast, выбор канала, play/pause, громкость и понятные состояния соединения.
- `/control` — маршрут зарезервирован; защищённый браузерный PTT и Soundboard реализуются отдельным следующим этапом. Пока раздел явно сообщает, что управление не подключено.
- `/` — краткий обзор маршрутов и схемы «источники → серверный микшер → Icecast».

Плеер использует `<audio>` с публичным URL `ICECAST_PUBLIC_BASE_URL + mountpoint` напрямую. На первом открытии воспроизведение не запускается автоматически: браузеру требуется явное действие пользователя. При отсутствии адреса или списка каналов UI показывает, что эфир не настроен; тестовые хосты и фиктивные каналы не подставляются.

## Настройка Vercel

В **Project Settings → Environment Variables** задайте публичные runtime-параметры (без префикса `VITE_`):

- `ICECAST_PUBLIC_BASE_URL` — HTTPS origin вашего домена на стороне Icecast, например `https://listen.example.com`. Это только формат-пример: реальный домен и IP не заданы.
- `RADIO_CHANNELS_JSON` — JSON-массив каналов с `channelId`, отображаемым `name` и точным Icecast `mountpoint`, например `[ {"channelId":"main","name":"Главный эфир","mountpoint":"/main.opus"} ]`.

`ICECAST_PUBLIC_BASE_URL` должен быть origin без пути, параметров и учётных данных. Mountpoint задаётся отдельно для каждого канала. После смены Environment Variables нужно заново развернуть проект на Vercel. Адрес должен действительно обслуживаться вашим сервером по HTTPS и вести к доступному Icecast mountpoint; одного заполнения переменной недостаточно для запуска эфира.

`AUDIO_BACKEND_URL` и `AUDIO_BACKEND_WS_URL` относятся к следующему этапу `/control`. `AUDIO_BACKEND_ADMIN_TOKEN` и `CONTROL_ACCESS_CODE` — только серверные секреты: не задавайте их с `VITE_`, не включайте в frontend bundle и не коммитьте реальные значения. Source/admin credentials Icecast на странице прослушивания не используются.

## Локальная разработка

```sh
pnpm install
cp .env.example .env.local
# Заполните ICECAST_PUBLIC_BASE_URL и RADIO_CHANNELS_JSON только своими реальными настройками.
pnpm dev
```

Локальный Vite endpoint `/api/public-config` читает локальные runtime-переменные только для разработки; на Vercel запрос обслуживает функция `api/public-config.ts`. Проверки:

```sh
pnpm typecheck
pnpm test
pnpm build
```

Публичный маршрут `/listen` использует SPA rewrite в `vercel.json`; audio URL в rewrite-правила не добавлять.

## Инфраструктурные границы

- Сведение независимых аудиоисточников выполняется только на собственном audio backend.
- Icecast выдаёт общий результат микшера; Vercel остаётся статическим сайтом с короткими config/API запросами.
- Клиенты получают только публичные stream URL и не получают Icecast source/admin credentials или backend admin token.
- Для реальной проверки нужны настроенный публичный домен, DNS, TLS, доступный Icecast mountpoint и фактический deploy. Эти данные пока не предоставлены; их работоспособность здесь не заявляется.
