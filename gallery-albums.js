// Each Memory Lane card must link to its OWN confirmed Google Photos album.
// All 10 album URLs supplied and matched by the administrator on 28 November 2026.
// Each card opens its own Google Photos collection directly; never use a generic chooser.
window.BOL_GALLERY_ALBUMS = [
  {
    "title": "Annual Dinner 2023",
    "category": "Fellowship",
    "year": "2023",
    "description": "Church family dinner",
    "url": "https://photos.app.goo.gl/DjXnirnajGbrNFJK7"
  },
  {
    "title": "Annual Thanksgiving - August 2023",
    "category": "Thanksgiving",
    "year": "2023",
    "description": "Thanksgiving celebration",
    "url": "https://photos.app.goo.gl/2f9TnEXDdTWxZ5PX9"
  },
  {
    "title": "2020 - Covid era",
    "category": "Online Fellowship",
    "year": "2020",
    "description": "Staying connected online",
    "url": "https://photos.app.goo.gl/eqDZHuW4LM5GQrym8"
  },
  {
    "title": "Summer 2018–2019",
    "category": "Community",
    "year": "2018–2019",
    "description": "Moments from earlier summer gatherings",
    "url": "https://photos.app.goo.gl/NDaTsKJ8Hgap22uUA"
  },
  {
    "title": "2026 Summer Picnic",
    "category": "Annual Picnic",
    "year": "2026",
    "description": "Summer picnic",
    "url": "https://photos.app.goo.gl/u44dwdPwDkPDEDsaA"
  },
  {
    "title": "May 2026",
    "category": "Community",
    "year": "2026",
    "description": "Memories from May",
    "url": "https://photos.app.goo.gl/t5noMTbZSGRfBHiR7"
  },
  {
    "title": "Annual Picnic - August 2025",
    "category": "Annual Picnic",
    "year": "2025",
    "description": "Our annual picnic",
    "url": "https://photos.app.goo.gl/Hsbw1s1jan55tLrj8"
  },
  {
    "title": "September 2025",
    "category": "Worship & Fellowship",
    "year": "2025",
    "description": "Gathering in September",
    "url": "https://photos.app.goo.gl/X29soGq5UVznTT9G7"
  },
  {
    "title": "2024",
    "category": "Community",
    "year": "2024",
    "description": "Church memories from 2024",
    "url": "https://photos.app.goo.gl/oSQSwfvKrzyBZJBo6"
  },
  {
    "title": "2022",
    "category": "Community",
    "year": "2022",
    "description": "Church memories from 2022",
    "url": "https://photos.app.goo.gl/48BDorZa4daVFPZ89"
  }
];

(function () {
  "use strict";
  const grid = document.getElementById("gallery-grid");
  if (!grid) return;
  const albums = window.BOL_GALLERY_ALBUMS;
  const filters = [...document.querySelectorAll("[data-album-filter]")];

  function safeAlbumUrl(value) {
    try {
      const u = new URL(value);
      if (u.protocol !== "https:" || u.hostname !== "photos.app.goo.gl" ||
          u.username || u.password || u.search || u.hash) return "";
      const segments = u.pathname.split("/").filter(Boolean);
      if (segments.length !== 1) return "";
      const slug = segments[0];
      return /^[A-Za-z0-9_-]+$/.test(slug) ? u.href : "";
    } catch { return ""; }
  }
  function element(tag, text, cls) {
    const e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }

  function render(category) {
    grid.replaceChildren();
    albums.filter(a => category === "All" || a.category === category).forEach(album => {
      const url = safeAlbumUrl(album.url);
      const card = element(url ? "a" : "article", null, "photo-card" + (url ? "" : " album-pending"));
      if (url) {
        card.href = url;
        card.target = "_blank";
        card.rel = "noopener noreferrer";
        card.setAttribute("aria-label", "Open " + album.title + " in Google Photos");
      } else {
        card.setAttribute("aria-label", album.title + ": album link awaiting verification");
      }

      const frame = element("div", null, "photo-frame album-date-cover");
      frame.append(element("span", album.year, "album-year-text"), element("span", album.category, "album-category-text"));
      const info = element("div", null, "photo-info");
      info.append(element("h3", album.title), element("p", album.description));
      info.append(element("span", url ? "Open Google Photos album ↗" : "Album link awaiting confirmation", "album-status"));
      card.append(frame, info);
      grid.append(card);
    });
  }
  filters.forEach(button => button.addEventListener("click", () => {
    filters.forEach(filter => {
      const active = filter === button;
      filter.classList.toggle("active", active);
      filter.setAttribute("aria-pressed", String(active));
    });
    render(button.dataset.albumFilter);
  }));
  render("All");
}());
