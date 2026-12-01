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

## Architecture Rules
- Use manifest-only metadata for app installation; add app-shell service workers only when offline use is explicitly requested, because installed-app support does not require offline caching.
- Save product additions, edits, stock changes, and deletions immediately by product ID; keep coupon and APK-setting drafts staged for the shared Save Changes action to avoid catalog-wide writes.
- Keep storefront catalog reads paginated and defer product image arrays until cards approach view or a product is opened, because catalog images are stored as large base64 payloads.
