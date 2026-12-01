---
name: "MunchUp Printer Hub"
category: "Real-time hardware integration"
order: 30
repo: "canteen-printer-hub"
stack: ["React Native","TypeScript","Pusher","ESC/POS"]
tone: "plum"
---

Canteen staff need a ticket they can work from as soon as an order arrives. This React Native agent listens for live orders, queues print jobs, and retries failures. It sends ESC/POS tickets to receipt printers over the network, USB, or Bluetooth.

The queue taught me to treat receiving an order and printing it as two distinct events. A job can be ready while the printer is disconnected or busy. Giving each job its own state makes those situations easier to reason about.

I’d add a clearer recovery screen that shows which tickets are waiting, which need attention, and what happened on the last retry.
