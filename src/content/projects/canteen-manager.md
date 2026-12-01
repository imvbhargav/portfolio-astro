---
name: "MunchUp Canteen Manager"
category: "Ordering and payments"
order: 20
repo: "canteen-manager"
stack: ["SvelteKit","PostgreSQL","Drizzle","Pusher"]
tone: "lavender"
---

A campus canteen has to take orders from students at a shared kiosk and from students on their phones. I built separate ordering screens for both, with on-device student ID scanning, digital wallets, and QR checkout. Once an order is placed, Pusher sends it to the companion Printer Hub.

The two screens taught me to think about where the ordering flow should differ and where it should stay consistent. A kiosk has to be quick to use and ready for the next person, while payment and order handling still need to work the same way.

I’d improve recovery from an interrupted checkout, especially the moment when a student has paid and needs to know whether their order went through.
