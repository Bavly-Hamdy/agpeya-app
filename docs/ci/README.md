# CI

`verify.yml` هنا لأن التوكن اللي بيشتغل بيه الرفع من الجهاز مش معاه صلاحية
`workflow`، فمش قادر ينشئ ملف جوه `.github/workflows/`. الملف جاهز ومكتوب
ومختبَر منطقيًا، وناقصه خطوة واحدة:

    cp docs/ci/verify.yml .github/workflows/verify.yml

وبعد كده، عشان خطوة التحقق من التوقيع تشتغل، محتاج متغير في الريبو:

    AGPEYA_CERT_SHA256 = be1f498b92b8612a4cb14c976ed2d3c23d3c044fc1663377899de2180934a3a2

(Repo → Settings → Secrets and variables → Actions → Variables.)

أو اعمل توكن جديد بصلاحية `workflow` واستخدمه في الرفع، وبعدها الملف يترفع
عادي من غير الخطوة اليدوية دي.
