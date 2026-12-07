# StatusBadge

StatusBadge shows a booking's stage as a mark plus a word. Colour is never the only signal.

- The consumer provides `status`: one of `lead`, `advance`, `confirmed`, `done` or `cancelled`.
- Marks: a dashed hollow ring for Lead (`status-lead`), a half-filled disc for Advance paid (`status-advance`), a solid disc for Confirmed (`status-confirmed`), a check for Completed (`status-done`) and a cross for Cancelled (`status-cancelled`).
- In calendar cells, the same mark and colour appear as a small mark before the client name. Use the full badge in lists and detail sheets.
- The flow is Lead → Advance paid → Confirmed (agreement signed) → Completed. Cancelled can happen from any stage.
