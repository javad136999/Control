# قرارداد تله‌متری خودرو (پیشنهادی)

این قرارداد برای مرحلهٔ بعد است؛ API یا WebSocket اجراشده‌ای در مخزن حاضر وجود ندارد. سمت مرورگر هرگز با credential دستگاه تماس نمی‌گیرد.

## GET `/api/v1/vehicles/positions`

نمونهٔ پاسخ:

```json
[
  {
    "id": "F-01",
    "callsign": "آذرخش ۱",
    "type": "خودروی سنگین آتش‌نشانی",
    "status": "responding",
    "latitude": 27.5,
    "longitude": 52.6,
    "heading": 270,
    "crew": 4,
    "updatedAt": "۱۴:۳۲:۰۰"
  }
]
```

پاسخ فعلی رابط آرایه است. API تولیدی باید احراز هویت کاربر را اعمال کند و هنگام نبود داده پاسخ آرایهٔ خالی بدهد. بررسی محدودهٔ معتبرمختصات، timestamp، تازگی، pagination در history و سازگاری با `src/types.ts` پیش از انتشار لازم است.

## WebSocket `wss://<host>/ws/v1/vehicles`

پیام پیشنهادیِ هر به‌روزرسانی یک آرایه با شکل بالا است. پروتکل تولید باید نسخه‌بندی پیام، مجوز اتصال و channel، heartbeat/ping، سقف اندازه، backpressure، reconnect با backoff، رویداد قطع/کهنگی و کنترل replay را تعریف کند. اکنون `VITE_TELEMETRY_WS_URL` یک payload آرایه‌ای را انتظار دارد؛ قبل از انتخاب schema متنی/بسته‌ای، adapter آن را اصلاح کنید.

## وضعیت‌ها و کیفیت داده

`available`, `responding`, `on_scene` مقدارهای مورد انتظار رابط‌اند؛ unknown، stale یا missing باید در API به وضعیت مجزا نگاشت شوند و «آخرین محل ثبت‌شده» به عنوان محل زنده وانمود نشود. `heading` درجهٔ قطب‌نما از ۰ تا کمتر از ۳۶۰ است. `updatedAt` در این نسخه رشتهٔ نمایشی است؛ در API واقعی timestamp استاندارد UTC/RFC 3339 و فیلد freshness مستقل داشته باشید.
