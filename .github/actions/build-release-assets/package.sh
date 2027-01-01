#!/usr/bin/env bash
set -Eeuo pipefail

bun release

(
  cd dist
  tar -zcf theme-github-base.tar.gz \
    theme-github-auto.css theme-github-light.css theme-github-dark.css theme-github-soft-dark.css
)

(
  cd dist
  tar -zcf theme-github-accessibility.tar.gz \
    theme-github-colorblind-*.css theme-github-tritanopia-*.css \
    theme-github-high-contrast-*.css
)

(
  cd dist
  tar -zcf theme-github-extras.tar.gz \
    theme-github-pink-*.css theme-github-gitea-*.css theme-github-catppuccin-*.css
)

# Template assets must extract beside templates under the documented custom root.
# Keep page-specific styles out of theme packs; they are required by the templates.
template_stage=$(mktemp -d)
trap 'rm -rf "$template_stage"' EXIT
mkdir -p "$template_stage/public/assets/css" "$template_stage/public/assets/js" "$template_stage/public/assets/img"
cp -R dist/forgejo/templates "$template_stage/templates"
cp -R dist/forgejo/public/assets/js/. "$template_stage/public/assets/js/"
# The optional file icons, in a folder of their own beside Forgejo's img/svg.
cp -R dist/forgejo/public/assets/img/. "$template_stage/public/assets/img/"
while IFS= read -r stylesheet; do
  relative=${stylesheet#dist/forgejo/public/assets/css/}
  target="$template_stage/public/assets/css/$(dirname "$relative")"
  mkdir -p "$target"
  cp "$stylesheet" "$target/"
done < <(find dist/forgejo/public/assets/css -type f -name "*.css" ! -name "theme-*")
tar -zcf dist/theme-github-templates.tar.gz -C "$template_stage" templates public

# The optional GitHub wording replaces one template of the pack, so it extracts over it.
tar -zcf dist/theme-github-wording.tar.gz -C dist/github-wording templates

# Optional Primer-styled Forgejo site icons, shipped separately so upgrades do not overwrite custom instance logos.
tar -zcf dist/theme-github-icons.tar.gz -C dist/github-icons public
