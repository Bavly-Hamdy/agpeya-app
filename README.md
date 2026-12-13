# أجبية السواعي · Agpeya

صلوات الساعات القبطية الأرثوذكسية بالعربي والإنجليزي، في تطبيق واحد يفتح على الساعة اللي إنت فيها.
The Coptic Orthodox Hours of Prayer in Arabic and English, in one app that opens on the hour you are in.

**آخر نسخة: 1.11.19** — [تحميل الـAPK](https://github.com/Bavly-Hamdy/agpeya-app/releases/download/v1.11.19/agpeya-1.11.19.apk) · [صفحة الإصدار](https://github.com/Bavly-Hamdy/agpeya-app/releases/tag/v1.11.19) · [ملاحظات الإصدار](releases/v1.11.19.md) · [تقرير المراجعة الشاملة](previews/v1.11.11/review.md) · [تقرير المراجعة الشاملة](previews/v1.11.11/review.md) · [تقرير المراجعة الشاملة](previews/v1.11.11/review.md) · [تقرير المراجعة الشاملة](previews/v1.11.11/review.md)

![الرئيسية](docs/screenshots/home-ar.png)

## اللي جوه التطبيق · What is in it

| | |
|---|---|
| **سبع ساعات + صلاة النوم** | السبع ساعات المعتادة، كل ساعة بأقسامها ومزاميرها وإنجيلها. |
| **يفتح على ساعتك** | التطبيق بيعرف الساعة اللي إنت فيها من التوقيت المحلي ويفتح عليها. |
| **بحث في كل النصوص** | بحث نصي كامل في كل الأجبية، بالعربي أو بالإنجليزي. |
| **التعليم والملاحظات** | علّم أي سطر، واكتب ملاحظة عليه، وارجع له من «تحديداتي». |
| **آية اليوم** | آية من مزمور اليوم، مشكولة بالكامل، وتتصدّر كصورة لوحة بهوية التطبيق، ومعاها أرشيف آخر ٣٠ يوم. |
| **ثلاثة أشكال لكارت الآية** | «عصري»، «مذهّب»، «زخرفة قبطية» — يختارها من الإعدادات ويشوف معاينتها قبل ما يشارك. |
| **تذكيرات** | تذكير بمواعيد السواعي قبلها بـ ٥ أو ١٠ أو ١٥ دقيقة، وتنبيه لآية اليوم. |
| **التسبيح** | عدّاد تسبيح بأهداف ٣٣ و٤١ و١٠٠، وبيحفظ عدده على الجهاز، ومعاه إحصائية يوم وأسبوع وشهر وسلسلة أيام. |
| **خط ووضع ليلي** | تكبير الخط على كل شاشات القراءة، ووضع ليلي كامل. |
| **نسخة احتياطية** | ملف واحد فيه المحفوظات والملاحظات وعدّاد التسبيح والإعدادات ومواضع القراءة، بيتصدّر ويتستورد بدمج أو استبدال. |

### بالعربي

| الرئيسية | الساعة | الطقس | البحث | تحديداتي | التسبيح | الإعدادات | بيان البيانات |
|---|---|---|---|---|---|---|---|
| ![](docs/screenshots/home-ar.png) | ![](docs/screenshots/hour-ar.png) | ![](docs/screenshots/today-ar.png) | ![](docs/screenshots/search-ar.png) | ![](docs/screenshots/favorites-ar.png) | ![](docs/screenshots/tasbeha-ar.png) | ![](docs/screenshots/settings-ar.png) | ![](docs/screenshots/data-ar.png) |

### In English

| Home | Hour | Calendar | Search | Marks | Tasbeha | Settings | Data |
|---|---|---|---|---|---|---|---|
| ![](docs/screenshots/home-en.png) | ![](docs/screenshots/hour-en.png) | ![](docs/screenshots/today-en.png) | ![](docs/screenshots/search-en.png) | ![](docs/screenshots/favorites-en.png) | ![](docs/screenshots/tasbeha-en.png) | ![](docs/screenshots/settings-en.png) | ![](docs/screenshots/data-en.png) |

## الخصوصية · Privacy

التطبيق مابيجمعش أي بيانات، ومفيش فيه تحليلات ولا تتبّع ولا إعلانات ولا حساب. كل حاجة بتتحفظ على الجهاز: المحفوظات والملاحظات، عدّاد التسبيح، الإعدادات، مواضع القراءة.

الطلب الشبكي الوحيد هو تنزيل التسجيلات الصوتية من صفحة إصدارات الريبو ده على GitHub، وبيحصل بس لما تضغط «استمع» أو تنزّل ساعة. مفيش أي بيانات عنك بتتبعت مع الطلب. الحاجتين التانيتين اللي بيخرجوا من الجهاز هما صورة الآية وملف النسخة الاحتياطية، وإنت اللي بتبعتهما بنفسك.

The app collects nothing: no analytics, no tracking, no ads, no account. Everything stays on the device.

The only network request is downloading the audio recordings from this repository's release page on GitHub, and only when you tap listen or download an hour. No data about you is sent with it. The only other things that leave the device are the verse image and the backup file, both sent by you.

## الإصدارات والتوقيع · Versions and signing

رقم الإصدار في مكان واحد: [`version.json`](version.json). الويب بيقرأ منه وقت البناء (`__APP_VERSION_NAME__`)، وأندرويد بيقرأ منه في `build.gradle`، والشاشة بتعرض نفس الرقم في آخر الإعدادات.

```json
{ "versionName": "1.11.19", "versionCode": 60 }
```

بناء نسخة موقَّعة للتوزيع المباشر:

```bash
npm ci
npm run build
npx cap sync android
cd android && ./gradlew assembleRelease
```

التوقيع بيقرأ ملف أسرار **بره الريبو**:

```
~/.keys/agpeya-upload.properties   # storeFile / storePassword / keyAlias / keyPassword
~/.keys/agpeya-upload.p12          # مفتاح الرفع (upload key)
```

أو من مسار تحدده في `AGPEYA_SIGNING_PROPERTIES`. الملف ده مش في الريبو ولا في `.gitignore` بس، والنسخة اللي فيه هي اللي بيفتح بيها كل تحديث بعد كده. **لو المفتاح ضاع، مفيش تحديث للنسخة المنشورة تحت نفس الاسم** — لازم مفتاح جديد، والتطبيق يتثبت من الأول.

The signing config reads `~/.keys/agpeya-upload.properties`, never the repo. Lose the keystore and you cannot ship an update under the same package again; you would need a new key and a fresh install for every user.

## التطوير · Development

```bash
npm install
npm run dev        # Vite على 5173
npm run typecheck  # TypeScript
npm run lint       # oxlint
npm run build      # بناء الويب
```

البنية: `src/core` منطق خالص بلا React (الأجبية، الإعدادات، القراءة، النسخ الاحتياطي)، و`src/screens` الشاشات، و`src/platform` كل حاجة بتلمس النظام (المشاركة، الحفظ في الصور، الإشعارات، التخزين).

## النصوص ومصادرها · The text and where it comes from

النص العربي هو نص تطبيق «أرثوذكسي + القطمارس» (com.app.orsozoxi) إصدار ٧.٣.١، ومذكور في صفحة «عن النصوص» جوه التطبيق باسمه ولينكه وتاريخ الوصول ليه. النص الإنجليزي من الترجمات المنشورة لنفس المزامير. الصلوات نفسها ملك عام، والتطبيق بيعرض النصوص كما هي وما بيدّعيش ملكية النص.

The prayer texts are public domain; the Arabic text is the text of the «أرثوذكسي + القطمارس» app (com.app.orsozoxi), credited in-app with its link and access date.

## الرخصة · Licence

كود التطبيق وتصميمه من عمل بافلي حمدي، © ٢٠٢٦ · https://github.com/Bavly-Hamdy · https://www.linkedin.com/in/bavly-hamdy . الخطوط (Amiri, Aref Ruqaa, EB Garamond, IBM Plex Sans, IBM Plex Sans Arabic, Scheherazade New, Cairo, Alexandria) كلها برخصة SIL Open Font License 1.1. React و Capacitor برخصة MIT.
