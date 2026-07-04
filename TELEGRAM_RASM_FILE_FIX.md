# Telegram rasm yuborish tuzatildi

Bu versiyada zakazga biriktirilgan rasm Telegramga oddiy `sendPhoto` orqali emas, `sendDocument` orqali fayl sifatida yuboriladi.

Sabab: Telegram `sendPhoto` rasmni siqib yuborishi mumkin. `sendDocument` fayl sifatida yuboradi va sifat yaxshiroq saqlanadi.

Yuborish tartibi:
1. Zakaz matni alohida xabar bo‘lib ketadi.
2. Rasm bo‘lsa, keyingi xabarda fayl sifatida ketadi.
3. Fayl nomi: `TH-000103072026_rasm.jpg`.
