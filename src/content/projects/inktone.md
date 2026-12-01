---
name: "Inktone"
category: "Rich-text editing"
order: 70
repo: "inktone"
stack: ["Next.js","Tiptap","Zustand"]
tone: "rose"
---

Inktone brings transliteration into the writing editor so a writer can stay with the draft instead of switching tools mid-sentence. It combines Tiptap rich-text editing with keyboard commands, autosaved drafts, and document export.

Building it made me pay attention to how much has to happen between a keystroke and the text on screen. Formatting, transliteration, and saving all need to respect the writer’s place in the document.

I’d add clearer save and recovery feedback, then test transliteration and keyboard shortcuts together across more draft lengths and editing patterns.
