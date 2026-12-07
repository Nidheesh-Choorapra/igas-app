# Button

Buttons are tailored rectangles with uppercase `button` text and `radius-sm` corners. There is one primary button per view.

- **Primary.** `emerald-900` with `on-emerald` text in the light theme, and `gold` with `on-gold` text in the dark theme. Use it for the main action: "Save booking", "Send agreement".
- **Secondary.** A 1px `gold` outline with `gold-text`, and a `gold-soft` fill on hover.
- **Quiet.** Text with a `gold` underline rule. Use it for editorial links on the website ("Read her story").
- The consumer provides the label (a verb plus a noun, two or three words) and the handler. Focus is a 2px `focus` ring with a 2px offset. The disabled state is 45% opacity.
- Don't use pill shapes, gradients or icons-only buttons without an `aria-label`.
