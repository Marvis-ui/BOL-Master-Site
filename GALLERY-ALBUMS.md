# Memory Lane — Google Photos album mapping

All ten album links were provided and matched to the named cards by the BOL administrator on 28 November 2026.

The public page uses `gallery-albums.js`. Each card has its own `url` and opens that Google Photos album directly in a new tab. No intermediate album chooser or list of unrelated collections should appear.

| Album card | Google Photos share link |
| --- | --- |
| Annual Dinner 2023 | https://photos.app.goo.gl/DjXnirnajGbrNFJK7 |
| Annual Thanksgiving - August 2023 | https://photos.app.goo.gl/2f9TnEXDdTWxZ5PX9 |
| 2020 - Covid era | https://photos.app.goo.gl/eqDZHuW4LM5GQrym8 |
| Summer 2018–2019 | https://photos.app.goo.gl/NDaTsKJ8Hgap22uUA |
| 2026 Summer Picnic | https://photos.app.goo.gl/u44dwdPwDkPDEDsaA |
| May 2026 | https://photos.app.goo.gl/t5noMTbZSGRfBHiR7 |
| Annual Picnic - August 2025 | https://photos.app.goo.gl/Hsbw1s1jan55tLrj8 |
| September 2025 | https://photos.app.goo.gl/X29soGq5UVznTT9G7 |
| 2024 | https://photos.app.goo.gl/oSQSwfvKrzyBZJBo6 |
| 2022 | https://photos.app.goo.gl/48BDorZa4daVFPZ89 |

## Maintenance

- Each new card must have one explicitly confirmed Google Photos link. Never substitute a generic three-link chooser.
- A card with no valid URL remains non-clickable, with a clear pending label.
- The site can validate URL format, but album identity and access permissions are controlled in Google Photos. Test every link while signed out or in a private window to check access.
- If a link is removed or replaced, update the corresponding `url` in `gallery-albums.js` and verify the live page after deployment.
