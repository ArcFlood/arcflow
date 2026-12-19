---
name: design-rules
description: The person's own product, layout and interaction rules for UI work. Use when designing, building, changing or reviewing any UI, screen, component, form, menu or animation, alongside frontend-ui-engineering. Where the two disagree, these rules win.
---

# Design rules

## Product

- Build for how the work should be done, not for every request. Push back on features that undercut trust or focus.
- Keep the basics working every day before adding features. Fix small things on purpose and often.
- Do not ship half-baked work to meet a date. Say it needs more time.
- For a new surface, build several real directions and use them before choosing.
- Reuse an existing pattern before inventing one. Make a new surface behave like the closest thing users already know in the app.
- Build big systems from a few inputs, such as a theme from three values, not ninety hand-set ones.
- Give every record exactly one responsible person. Do not add shared ownership to avoid choosing.

## Layout and input

- Order from general to specific, top to bottom and left to right. Show the overview first and detail on demand.
- Hide rarely needed fields until they are set or asked for. Do not remove them.
- Make every control discoverable. Never make a special gesture the only way to reveal one.
- Never ask for what the system already knows. Derive it, prefill it or skip the question.
- Size each input to the answer you want: small box for a short note, page-sized box for an essay.

## Interaction

- Show already-seen data at once and refresh it quietly. Never show a spinner for data the app already has.
- Apply edits on screen first and save in the background. On failure, roll back clearly.
- Show the state of all background work: working, needs you, done.
- Provide undo for anything a misclick can cost, not just deletes.
- Animate only to explain something, such as where an item went or what opened from where. Grow menus out of their trigger. Keep everything else still. Respect reduced motion.
- Give every control a tooltip, even if it has text. Delay the first one briefly. Show the next instantly while the pointer is still browsing.
- Open pickers focused on a filter box, with arrow-key support. Never reorder while open. Group selected items at the top only on the next open.
- Give hover menus a safe path toward submenus and a short close delay.
- Write as many small interaction rules as needed, and keep them invisible. The user should see only that it does what they expect.
