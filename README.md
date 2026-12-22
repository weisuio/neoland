# NeoLand

Static Neovim directory by Wei Su. The catalog comes from [awesome-neovim](https://github.com/rockerBOO/awesome-neovim). The wordmark and favicon come from [NeoLand](https://github.com/akasuv/neoland). Each detail page links to the original repository.

## Local development

Use Node 24 and pnpm 10.8.0. Run `pnpm install --frozen-lockfile` and `pnpm astro dev --background`. Stop with `pnpm astro dev stop`. Development fetches individual documents on demand.

- `pnpm sync:data` updates the directory snapshot.
- `pnpm build` downloads missing or expired documents, then generates static HTML in `dist/`.
- `pnpm sync:readmes --refresh` revalidates all README files with GitHub, even within 24 hours.
- `pnpm astro build` renders only from existing files. Use this after a separate sync.
- `node --test` checks the 24-hour cache, conditional requests and fallback behavior.

The first build requires network access. Keep `.readmes/` between builds to reuse downloads. Failed refreshes preserve the last good copy. Missing documents get a GitHub link. Markdown and sanitized HTML are rendered during build. Images still load from their original hosts.

## Cloudflare Pages

For automatic daily publication, create a Pages project for Direct Upload. Set the GitHub Actions variable `CLOUDFLARE_PAGES_PROJECT` to its name and add the secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` with Pages edit access. The workflow runs on pushes to main, daily at 02:18 UTC or manually. It restores the document cache, refreshes the catalog and documents, and publishes the resulting dist directory from the default branch. No database or runtime functions are needed.

Without the project variable, the workflow updates upstream.md on changes using repository write access. A Pages Git integration can build with `pnpm build` and publish `dist`. README-only changes will then appear on the next site build. The GitHub Actions cache is separate from the Pages build environment.
