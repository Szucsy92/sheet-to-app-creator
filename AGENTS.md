<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep each calculator field and control as its own SortableBoard block with no forced column spans; this allows independent placement in either column. Migrate legacy saved block IDs when the block list changes.
- Use compatible row-based live drag placement; DragOverlay follows the destination width and preserves the pointer anchor, while translation-only layout animations avoid stretching content. Focus only scales fields (no column spans).
- Retarget layout animations from their current visual rectangles, and debounce placement with side-zone hysteresis using settled layout rectangles; this prevents interrupted-motion jolts and boundary flicker.
- Animate neighboring surfaces' real width and height with the same timing as the drag overlay, capturing in-flight dimensions before retargeting; this synchronizes resizing without scaling text.
- Hidden blocks (dropped on the bottom trash zone) persist in localStorage; the reset block is undeletable and restores everything.
- Keep deletion-zone eligibility and dwell cancellation in a browser-safe gate shared with tests; disabled deletion zones must not participate in drag collisions.
