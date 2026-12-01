---
name: "YooTwo"
category: "Peer-to-peer media"
order: 60
repo: "YooTwo"
stack: ["React","TypeScript","WebRTC","Socket.io"]
live: "https://yootwo.vercel.app/"
tone: "blue"
---

Watching a video together on a call usually means counting down and hoping both people press play at the same time. YooTwo puts a two-person WebRTC call and synced playback in one place. It works with YouTube and local videos, and Socket.io handles signaling between the browsers.

I learned to think about video playback separately from the call. Even with a working audio and video connection, each browser needs to know where the other viewer is in the film.

I’d improve how playback catches up after one viewer buffers or reconnects, with an explicit resync control when the two positions drift apart.
