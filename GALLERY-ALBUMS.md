# Memory Lane — Google Photos album mapping

## Rule: one card, one verified album

The Memory Lane page reads the 10 cards from `gallery-albums.js`.
For each card, set its `url` property to the matching Google Photos sharing URL **only after verifying the destination title**. Example:

```js
{
  "title": "2024",
  "category": "Community",
  "year": "2024",
  "description": "Church memories from 2024",
  "url": "https://photos.app.goo.gl/REPLACE_WITH_VERIFIED_ALBUM_LINK"
}
```

Without a verified `url`, the card remains visible but does not open any album.
**Never** offer unrelated albums or a generic three-link chooser as a fallback.

## Existing card titles — awaiting a matching Google Photos link

- Annual Dinner 2023
- Annual Thanksgiving - August 2023
- 2020 - Covid era
- Summer 2018–2019
- 2026 Summer Picnic
- May 2026
- Annual Picnic - August 2025
- September 2025
- 2024
- 2022

## Previously supplied links — identity NOT verified

The following three links were supplied as generic collections before the ten named cards existed. They must **not** be attached to any named card until the Google Photos album title is checked:

- https://photos.app.goo.gl/oSQSwfvKrzyBZJBo6
- https://photos.app.goo.gl/2f9TnEXDdTWxZ5PX9
- https://photos.app.goo.gl/48BDorZa4daVFPZ89

The screenshot supplied 28 November 2026 confirms a Google Photos album titled **2024** exists, but does not show which of the three saved links opened it. Do not infer that mapping.

## Checklist before publishing a link

1. In Google Photos, open the album itself and confirm its exact title and photos.
2. Click **Share → Create link / Copy link** for that particular album.
3. Paste that URL into the corresponding `url` field in `gallery-albums.js`.
4. Check the destination while logged out or in a private browser window; confirm sharing permissions and album identity.
5. Confirm that clicking the whole card opens the one matching album directly, without a chooser.
