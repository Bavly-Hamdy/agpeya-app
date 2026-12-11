## 1.3.0

The first signed build for direct distribution. Package `com.agpeya.hours`, versionName 1.3.0, versionCode 13, signed with the upload key.

**Install:** uninstall any earlier debug build first. It is signed with a different key, so Android will refuse to update over it. Then open `agpeya-1.3.0.apk` and allow installs from your file manager or browser.

### What is new

- **Verse card styles** — three treatments in Settings (modern, illuminated, Coptic pattern) with a live preview at share size. The choice is stored and the share sheet uses it.
- **Backup and restore** — export one file with marks, notes, tasbeha counts, settings, card style, reading positions and the plan; import it with merge or replace, and the app tells you which ran. The file leaves the phone through the same share sheet as the card.
- **Data statement** — a new in-app page: nothing is collected, nothing is sent, and exactly what is stored on the device is listed.
- **Legal pages finished** — licence, privacy, data statement and copyright, with every font named and its licence.
- **One version source** — `version.json` feeds both the web build and Gradle, and the app shows its own version in Settings and About.
- **README** — rewritten with real screenshots of this build in Arabic and English.

### Known open gate

The prayer text comes from published Coptic web sources and is credited in-app, but the rights to redistribute this particular edition are unresolved and need the owner's decision before any public release.

### Verification

- Signed with CN=Bavly Hamdy, O=Agpeya, C=EG (upload key), cert SHA-256 `be1f498b92b8612a4cb14c976ed2d3c23d3c044fc1663377899de2180934a3a2`
- APK sha256 `2ac0a7a352c3c5650dde26707b6d118e87b2fe5bc2fdacac2d513c283541c38e`, 7,726,771 bytes
