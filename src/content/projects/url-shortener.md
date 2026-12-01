---
name: "SnipLnk"
category: "Link analytics"
order: 110
repo: "url-shortener"
stack: ["Next.js","Prisma","PostgreSQL"]
live: "https://sniplnk.vercel.app/"
tone: "lavender"
---

SnipLnk turns a long URL into a short link and shows how often it’s visited. The creation screen uses a custom animated grid. When someone opens a short link, the service looks up its stored destination, counts the visit, and redirects them.

Working on it taught me to distinguish the creation screen, where motion can make the experience feel more considered, from the redirect, where the visitor simply wants to reach the destination.

I’d make the visit count more useful by giving link owners a timeline and making it clear what the count includes.
