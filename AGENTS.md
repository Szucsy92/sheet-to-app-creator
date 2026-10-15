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
- Expand only focused numeric fields across mobile columns; selector focus must not move the grid or its floating panels.
