# Share order via bottom sheet: WhatsApp direct + clipboard copy

The original send flow used `https://wa.me/` with `Linking.canOpenURL`. Because the scheme is `https://`, `canOpenURL` always returns `true` on iOS (Safari catches it), so the guard is broken — WhatsApp absent means the link silently opens in the browser with no way to know if the user sent the message.

We replaced it with a bottom sheet offering two options:

1. **Send via WhatsApp** — uses `whatsapp://send` (custom URL scheme), which `canOpenURL` correctly reports as `false` when WhatsApp is not installed. Requires `LSApplicationQueriesSchemes: ["whatsapp"]` in `Info.plist` (set via `app.json`) and a `<queries>` package entry for `com.whatsapp` in `AndroidManifest.xml` (added via `plugins/withWhatsAppQuery.js`). A "Mark as sent?" confirmation appears immediately after WhatsApp opens, since we cannot observe whether the user tapped Send inside WhatsApp.

2. **Copy to clipboard** — copies the formatted message silently. No mark-as-sent prompt; the user can mark the order sent later via the "Mark as sent" button on the order-detail screen (visible while status is `draft`).

The `phone` field is kept on the `Vendor` table for use by the WhatsApp path and any future share integrations.
