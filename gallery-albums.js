// Each Memory Lane card must link to its OWN confirmed Google Photos album.
// An absent or unverified url leaves the card noninteractive; never offer other albums as substitutes.
// To enable a card, add its verified Google Photos share link as an `url` property to that entry.
window.BOL_GALLERY_ALBUMS = [
  {
    "title": "Annual Dinner 2023",
    "category": "Fellowship",
    "year": "2023",
    "description": "Church family dinner"
  },
  {
    "title": "Annual Thanksgiving - August 2023",
    "category": "Thanksgiving",
    "year": "2023",
    "description": "Thanksgiving celebration"
  },
  {
    "title": "2020 - Covid era",
    "category": "Online Fellowship",
    "year": "2020",
    "description": "Staying connected online"
  },
  {
    "title": "Summer 2018–2019",
    "category": "Community",
    "year": "2018–2019",
    "description": "Moments from earlier summer gatherings"
  },
  {
    "title": "2026 Summer Picnic",
    "category": "Annual Picnic",
    "year": "2026",
    "description": "Summer picnic"
  },
  {
    "title": "May 2026",
    "category": "Community",
    "year": "2026",
    "description": "Memories from May"
  },
  {
    "title": "Annual Picnic - August 2025",
    "category": "Annual Picnic",
    "year": "2025",
    "description": "Our annual picnic"
  },
  {
    "title": "September 2025",
    "category": "Worship & Fellowship",
    "year": "2025",
    "description": "Gathering in September"
  },
  {
    "title": "2024",
    "category": "Community",
    "year": "2024",
    "description": "Church memories from 2024"
  },
  {
    "title": "2022",
    "category": "Community",
    "year": "2022",
    "description": "Church memories from 2022"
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
