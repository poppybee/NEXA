# NEXA for WeChat

A native WeChat mini program with the same six pages and night sky as the app. Everything is stored on the phone. It has no login, server, AI or payments.

It is a separate build because WeChat does not let individual accounts show a web page (`web-view`) inside a mini program. A text or idea changed in `app/index.html` must also be changed in `lib/words.js` or `lib/content.js`.

## Open it

1. Install [WeChat DevTools](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html).
2. Import this `miniprogram` folder. Before you have an AppID, choose the test account.
3. After registering, put the real AppID in `project.config.json`. The AppID is not secret. Never commit the AppSecret; this mini program does not need it.

## Tests

```bash
cd miniprogram && npm test
```

## Check on a real phone before submitting

- Swiping a card sideways moves the card, and swiping elsewhere turns the page.
- The title fonts load, and the capsule at the top right covers nothing.
- Holding the two lights sends warmth.
- The keyboard does not hide the box being typed in.
- Copy all data, erase, then restore: everything comes back.
- Closing and reopening the mini program keeps the records.

## Rules to keep (WeChat review, individual account)

- Categories: Tools > Calendar and Tools > Memo (工具-日历, 工具-备忘录).
- No zodiac or fortune content, AI chat, sharing between users, or paid features. A test checks for the obvious cases.
- Copying and restoring use the clipboard, so declare clipboard access in the privacy guide (用户隐私保护指引) in the WeChat admin site.
- The upload must stay under 2 MB.

## Layout

- `lib/`: words, ideas, dates, storage and the logic that builds each page. Only `store.js` calls WeChat, for local storage.
- `components/deck/`: the swipeable cards.
- `pages/index/`: the page itself.

The title font is Cormorant Garamond, under the SIL Open Font License.
