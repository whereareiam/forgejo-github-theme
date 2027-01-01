<h1 align="center">
  <p>Forgejo GitHub Theme</p>
  <img src="https://img.shields.io/github/issues-raw/whereareiam/forgejo-github-theme?style=for-the-badge&labelColor=25292e&color=1a7f37">
  <img src="https://img.shields.io/github/issues-closed-raw/whereareiam/forgejo-github-theme?style=for-the-badge&labelColor=25292e&color=8250df">
  <img src="https://img.shields.io/github/downloads/whereareiam/forgejo-github-theme/total?style=for-the-badge&labelColor=25292e&color=1f6feb">
  <img src="https://img.shields.io/github/downloads/whereareiam/forgejo-github-theme/latest/total?style=for-the-badge&labelColor=25292e&color=238636">
</h1>

<h4 align="center">

A Forgejo theme that pursues GitHub style not only in colors but also in styling details.

</h4>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset=".github/assets/showcase/showcase-still.png">
  <source media="(prefers-color-scheme: light)" type="image/avif" srcset=".github/assets/showcase/showcase-light.avif">
  <source media="(prefers-color-scheme: dark)" type="image/avif" srcset=".github/assets/showcase/showcase-dark.avif">
  <img alt="A repository page changing part by part from Forgejo's default look to the GitHub theme" src=".github/assets/showcase/showcase-still.png">
</picture>

## Compatibility

This project is a Forgejo-focused fork of [Gitea GitHub Theme](https://github.com/lutinglt/gitea-github-theme). It
retains the upstream theme engine and design system while adapting styles and templates to Forgejo's native markup.

The standard `bun bundle` command generates all themes in `dist`; generated CSS remains excluded from Git. The included
templates are version-bound and should not be installed on another Forgejo release without reviewing its routes and
template data.

Releases are not tied to a Forgejo version number. Each release states the supported Forgejo major version and the exact
Forgejo version used for testing in its release notes.

This project is licensed under the Apache License 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE) for the upstream
copyright and attribution information.

## Installation

> [!IMPORTANT]
>
> Because the project uses new CSS features, ensure styles are applied correctly by keeping Chrome/Edge >= 120,
> Firefox >= 121, Safari >= 16.5

Choose one of the following ways to obtain the assets:

- Download the packaged archives from the
  [latest release](https://github.com/whereareiam/forgejo-github-theme/releases/latest).
- Run the
  [Development Build](https://github.com/whereareiam/forgejo-github-theme/actions/workflows/development-build.yml)
  workflow manually and download its artifact.
- Build the assets locally with the commands in
  [Using the Development Version](#using-the-development-version-of-the-theme).

The theme has four parts, each installed into your Forgejo data directory (commonly `data/gitea` in the official
container), shown below as `<forgejo-data>`:

- [Themes](#themes): the colour themes people choose in their settings.
- [Templates](#templates-optional), optional: GitHub's page layout, on top of the themes.
- [GitHub's wording](#githubs-wording-optional), optional: GitHub's text, on top of the templates.
- [Brand icons](#brand-icons-optional), optional: Primer-styled monochrome Forgejo site logo and favicons.

### Themes

1. Extract `theme-github-base.tar.gz`, then place the contained `*.css` files in `<forgejo-data>/public/assets/css`
   (create the directory if necessary). This archive contains the standard light, dark, auto, and soft-dark themes.
2. Optionally extract `theme-github-accessibility.tar.gz` for colorblind and high-contrast themes, or
   `theme-github-extras.tar.gz` for Pink, Gitea-compatible, and Catppuccin themes. Place their CSS files in the same
   `<forgejo-data>/public/assets/css` directory.
3. Modify `<forgejo-data>/conf/app.ini` and append the CSS filename without the `theme-` prefix to `THEMES` under the
   `[ui]` section.
4. Restart Forgejo.
5. Select the theme in the Forgejo settings.

Example: If the theme filename is `theme-github-dark.css`, add `github-dark` to the end of `THEMES`

Example `<forgejo-data>/conf/app.ini`:

```ini
[ui]
THEMES = gitea-auto, gitea-light, gitea-dark, github-auto, github-light, github-dark, github-soft-dark
```

> [!TIP]
>
> When `THEMES` is not set, Forgejo will use all themes

> [!IMPORTANT]
>
> Automatic color theme requires both light and dark theme files.

For details, refer to the [Forgejo documentation](https://forgejo.org/docs/latest/administration/customizing-gitea/).

### Templates (Optional)

The templates change Forgejo's page layout to match GitHub's, beyond what CSS alone can do. Their text is Forgejo's own
translations.

> [!IMPORTANT]
>
> Install only templates from a release that names your Forgejo version in its release notes. Templates from another
> Forgejo version may lead to missing functionality, Forgejo failing to start, and other issues.
>
> Templates apply to the whole Forgejo instance, so they also change the layout for people who choose a theme from
> another project.

1. Extract `theme-github-templates.tar.gz` into `<forgejo-data>`. It contains `templates` and the JavaScript and
   page-specific CSS they need under `public/assets`, with the optional [file icons](#optional-features) in
   `public/assets/img/file-icons`.
2. Restart Forgejo.

#### Optional Features

These features need the templates and are off by default. To turn one on for everyone, add its line to
`<forgejo-data>/templates/custom/header.tmpl` (create the file if it does not exist; the templates archive never
contains it, so updates keep it) and restart Forgejo. A user can turn one on for themselves with the same `:root` rule
in a user stylesheet.

```html
<style>
  :root {
    --custom-file-age-color: 1;
    --custom-repo-size: flex;
    --custom-file-icons: 1;
    --custom-own-highlight: 1;
    --custom-list-avatars: inline-block;
    --custom-home-heatmap: 1;
    --custom-unfinished-comments: 1;
    --custom-404-scene: 1;
  }
</style>
```

<details>
<summary><b>File age colors</b>: <code>--custom-file-age-color: 1;</code></summary>

With the templates, the age column of a repository's file list can show how recent each entry is, like the
[Refined GitHub](https://github.com/refined-github/refined-github) extension's `file-age-color`: an entry changed in the
last 23 days is orange, fading in ten steps to the column's grey, and an entry older than four months is dimmed, more so
after a year. Each theme's orange and grey are used.

It needs the templates; with the theme stylesheets alone the column stays as it is.

</details>

<details>
<summary><b>Repository size</b>: <code>--custom-repo-size: flex;</code></summary>

With the templates, a repository's home page has GitHub's toolbar in place of Forgejo's commits, branches and tags bar,
which also showed the repository's size. The size can be listed in the About sidebar instead, under the activity, stars,
watchers and forks, with the split between Git and LFS on hover.

With the theme stylesheets alone, Forgejo's bar and the size in it stay as they are.

</details>

<details>
<summary><b>File icons</b>: <code>--custom-file-icons: 1;</code></summary>

With the templates, a repository's file list and the file tree beside a file can show an icon for each file's type, as
Gitea does: the [Material Icon Theme](https://github.com/material-extensions/vscode-material-icon-theme) icons in their
own colours, matched by the file's exact name and then by its longest extension, with the set's light variants on a
light theme. Folders and files the set does not know keep their usual icon. Until it is on, a page loads less than 1 KB
for it.

It needs the templates; with the theme stylesheets alone the file list stays as it is.

</details>

<details>
<summary><b>Own issues and pull requests</b>: <code>--custom-own-highlight: 1;</code></summary>

With the templates, issue and pull request lists can highlight the signed-in user's own items, like the
[Refined GitHub](https://github.com/refined-github/refined-github) extension's `conversation-authors`: the author's name
is shown in the colours GitHub gives a mention of you, the theme's highlight colours. Imported issues and pull requests,
which keep their original author's name, are never highlighted, nor is anything for a reader who is signed out.

It needs the templates; with the theme stylesheets alone no list knows who is signed in, and the rows stay as they are.

</details>

<details>
<summary><b>Author avatars in lists</b>: <code>--custom-list-avatars: inline-block;</code></summary>

With the templates, issue and pull request lists can show the author's avatar before the name, like the
[Refined GitHub](https://github.com/refined-github/refined-github) extension's `small-user-avatars`: a round 14px
avatar, 4px from the name. Imported issues and pull requests, which keep their original author's name, have none. Until
it is on, its avatars are not downloaded.

The variable takes the avatar's display value: `inline-block` shows it, and `none`, or leaving it unset, hides it. It
needs the templates, and the author's name shows its avatar only with the [GitHub wording](#githubs-wording-optional)
add-on; without it, the rows keep Forgejo's own sentence, "opened 3 days ago by user". Compact lists, below, show no
avatar, as GitHub's.

</details>

<details>
<summary><b>Contribution heatmap on Home</b>: <code>--custom-home-heatmap: 1;</code></summary>

With the templates, Home follows GitHub's home page, which has no contribution graph, so the heatmap is on your profile
instead. It can be shown on Home again, over the activity feed, as on the profile: the contributions of the last 12
months with the count of each day on hover, and the feed of a day on click. Until it is on, Home loads nothing for it.

It needs the templates, and Forgejo's `[service] ENABLE_USER_HEATMAP`, which is on unless an admin turned it off; with
the theme stylesheets alone Forgejo's own dashboard keeps its heatmap.

</details>

<details>
<summary><b>Unsent comments in the tab title</b>: <code>--custom-unfinished-comments: 1;</code></summary>

With the templates, a tab you leave while a comment is still unsent shows "✏️ Comment - " in front of its title, like
the [Refined GitHub](https://github.com/refined-github/refined-github) extension's `unfinished-comments`, so you can
find the tab with the draft again; the title is restored when you come back. It covers an issue's or pull request's new
comment, an edit of an existing comment or description, and review comments and replies, on issue and pull request pages
and the pages that open a new issue or pull request. A comment counts as unsent once its text differs from what the box
started with: the saved text for an edit, otherwise the box's initial text, so an untouched issue template or an opened
but unchanged edit is not a draft. "Comment" is Forgejo's own word for it, in the reader's language.

It needs the templates; with the theme stylesheets alone the title never changes.

</details>

<details>
<summary><b>GitHub's scene on the 404 page</b>: <code>--custom-404-scene: 1;</code></summary>

With the templates, the "Page not found" page is GitHub's without its illustration. It can have GitHub's layout with one
instead: a landscape across the page, a large 404 beside a character with a speech bubble, moving a little with the
pointer, and a wide search below. The drawing is the theme's own, a small robot at its forge, as GitHub's artwork cannot
be shipped with the theme. With the [GitHub wording](#githubs-wording-optional) add-on the bubble has GitHub's sentence.

It needs the templates; with the theme stylesheets alone Forgejo's own page stays as it is.

</details>

<details>
<summary><b>Compact lists</b>: a toggle in the filter bar, no line needed</summary>

With the templates, issue and pull request lists have GitHub's display density toggle at the end of the filter bar,
after Sort. Compact shows each issue or pull request on one line: the title, the number or repository and the author,
then GitHub's columns: an issue's tracked time, comments, tasks and assignees, or a pull request's review, checks,
comments and assignees. Labels and dates are left out, as on GitHub.

Forgejo has no setting for it, so each browser remembers its own choice in local storage, one for all lists: a
repository's issues and pull requests, a milestone, and the Issues and Pull requests dashboards. Phones keep the
comfortable layout and do not show the toggle. It needs the templates, which run the toggle; with the theme stylesheets
alone the lists stay comfortable.

</details>

<details>
<summary><b>Focused issue timeline</b></summary>

With the templates installed, issues show comments oldest first. Choose **Newest** in the Comments sort menu to move the
latest replies and the comment editor to the top. Without JavaScript, the original conversation stays visible.

The issue header and its sticky bar link to open, draft and merged pull requests that Forgejo marks as closing the
issue. They use the references visible in your timeline without fetching pull requests from the browser.

**Mentioned in** lists the referring issues and pull requests with their current status. Related mentions and label
changes appear together. Long comments and long code blocks can each be expanded independently.

Open **Activity** from the issue header to browse the full history Forgejo makes visible to you. It opens beside the
conversation on desktop and fills the screen on phones. You can combine filters for comments, status, metadata,
relationships, references and moderation, reverse the order or expand all comments. Select a timestamp to jump to the
original entry. Forgejo's permissions and your hidden event settings still apply.

Markdown references show status icons when the issue timeline already contains the target. Opening a hovercard also
updates matching references on the page. Other links keep their original appearance. This adds no requests and preserves
any strikethrough you wrote.

</details>

### GitHub's Wording (Optional)

The wording add-on shows GitHub's text where Forgejo has none of its own, such as "1 failing check" in a pull request's
overview. It covers every language Forgejo enables by default; readers in any other language see Forgejo's text.

1. Install the [templates](#templates-optional) first. The add-on only works on top of them.
2. Extract `theme-github-wording.tar.gz` into `<forgejo-data>`. It replaces `templates/theme/phrase.tmpl` from the
   templates archive.
3. Restart Forgejo.

Each templates update restores Forgejo's wording, so extract `theme-github-wording.tar.gz` again after it. To remove the
add-on, extract `theme-github-templates.tar.gz` again and restart Forgejo.

### Brand Icons (Optional)

The brand icons add-on replaces Forgejo's default orange site logo and favicons with monochrome GitHub Primer variants
that keep Forgejo's mark geometry (`logo.svg`, `favicon.svg`, `logo.png`, `favicon.png`, and `apple-touch-icon.png`). It
works with or without the templates and is packaged separately so template upgrades never overwrite an existing custom
instance logo.

1. Extract `theme-github-icons.tar.gz` into `<forgejo-data>`. It places the five icon files and `BRAND-ICONS-NOTICE.txt`
   under `<forgejo-data>/public/assets/img/`.
2. Hard-refresh the browser (Forgejo serves `/assets/img/*` with a 6-hour cache by default).

`logo.svg` and `favicon.svg` switch between light and dark colours via `@media (prefers-color-scheme: dark)`, following
the operating system colour scheme rather than a manually overridden Forgejo theme. To remove the add-on, delete those
five icon files and `BRAND-ICONS-NOTICE.txt` from `<forgejo-data>/public/assets/img/`.

## Screenshots

### Default Themes

```ini
THEMES = github-auto, github-light, github-dark, github-soft-dark
```

<details>
<summary>Default</summary>
<h4>theme-github-light.css</h4>
<img src=".github/assets/screenshots/light.png"/>
<h4>theme-github-dark.css</h4>
<img src=".github/assets/screenshots/dark.png"/>
<h4>theme-github-soft-dark.css</h4>
<img src=".github/assets/screenshots/soft-dark.png"/>
</details>

### Colorblind Themes (Beta)

```ini
THEMES = github-colorblind-auto, github-colorblind-light, github-colorblind-dark
THEMES = github-tritanopia-auto, github-tritanopia-light, github-tritanopia-dark
```

<details>
<summary>Colorblind & Tritanopia</summary>
<h4>theme-github-colorblind-light.css & theme-github-tritanopia-light.css</h4>
<img src=".github/assets/screenshots/colorblind-light.png"/>
<h4>theme-github-colorblind-dark.css & theme-github-tritanopia-dark.css</h4>
<img src=".github/assets/screenshots/colorblind-dark.png"/>
</details>

### HighContrast Themes

```ini
THEMES = github-high-contrast-auto, github-high-contrast-light, github-high-contrast-dark, github-high-contrast-soft-dark
```

<details>
<summary>HighContrast</summary>
<h4>theme-github-high-contrast-light.css</h4>
<img src=".github/assets/screenshots/high-contrast-light.png"/>
<h4>theme-github-high-contrast-dark.css</h4>
<img src=".github/assets/screenshots/high-contrast-dark.png"/>
<h4>theme-github-high-contrast-soft-dark.css</h4>
<img src=".github/assets/screenshots/high-contrast-soft-dark.png"/>
</details>

### HighContrast Colorblind Themes ( Beta )

```ini
THEMES = github-high-contrast-colorblind-auto, github-high-contrast-colorblind-light, github-high-contrast-colorblind-dark
THEMES = github-high-contrast-tritanopia-auto, github-high-contrast-tritanopia-light, github-high-contrast-tritanopia-dark
```

<details>
<summary>HighContrast Colorblind & Tritanopia</summary>
<h4>theme-github-high-contrast-colorblind-light.css & theme-github-high-contrast-tritanopia-light.css</h4>
<img src=".github/assets/screenshots/high-contrast-colorblind-light.png"/>
<h4>theme-github-high-contrast-colorblind-dark.css & theme-github-high-contrast-tritanopia-dark.css</h4>
<img src=".github/assets/screenshots/high-contrast-colorblind-dark.png"/>
</details>

### Pink Themes

```ini
THEMES = github-pink-auto, github-pink-light, github-pink-dark, github-pink-soft-dark
```

<details>
<summary>Pink</summary>
<h4>theme-github-pink-light.css</h4>
<img src=".github/assets/screenshots/pink-light.png"/>
<h4>theme-github-pink-dark.css</h4>
<img src=".github/assets/screenshots/pink-dark.png"/>
<h4>theme-github-pink-soft-dark.css</h4>
<img src=".github/assets/screenshots/pink-soft-dark.png"/>
</details>

### Gitea-Compatible Themes

```ini
THEMES = github-gitea-auto, github-gitea-light, github-gitea-dark
```

<details>
<summary>Gitea-compatible</summary>
<h4>theme-github-gitea-light.css</h4>
<img src=".github/assets/screenshots/gitea-light.png"/>
<h4>theme-github-gitea-dark.css</h4>
<img src=".github/assets/screenshots/gitea-dark.png"/>
</details>

### Catppuccin Themes

```ini
THEMES = github-catppuccin-auto, github-catppuccin-latte, github-catppuccin-frappe, github-catppuccin-macchiato, github-catppuccin-mocha
```

<details>
<summary>Catppuccin</summary>
<h4>theme-github-catppuccin-latte.css</h4>
<img src=".github/assets/screenshots/catppuccin-latte.png"/>
<h4>theme-github-catppuccin-frappe.css</h4>
<img src=".github/assets/screenshots/catppuccin-frappe.png"/>
<h4>theme-github-catppuccin-macchiato.css</h4>
<img src=".github/assets/screenshots/catppuccin-macchiato.png"/>
<h4>theme-github-catppuccin-mocha.css</h4>
<img src=".github/assets/screenshots/catppuccin-mocha.png"/>
</details>

## Custom CSS Variables

You can customize parts of the theme style according to your preferences

### Usage Method

Add the following code at the beginning or end of the theme's CSS file

```css
:root {
  --custom-branch-menu-width: 400px;
  ...
}
```

> [!IMPORTANT]
>
> Please ensure to add custom variables in the `:root` selector, otherwise they will not take effect
>
> Variables are separated by `;`
>
> It is recommended to place custom variables in a separate file and append them to the theme file using shell commands
> or other methods

### CSS Variables

| Variable Name                     | Description                                              | Default | Github | Recommend | Min   | Max   |
| :-------------------------------- | :------------------------------------------------------- | :------ | :----- | :-------- | :---- | :---- |
| --custom-branch-menu-width        | Branch menu width                                        | 320px   | 320px  | 320px     | Gitea | 640px |
| --custom-user-menu-width          | User menu width                                          | 192px   | 200px  |           | Gitea | 320px |
| --custom-sidebar-width            | Width of the collapsible sidebars (needs the templates)  | 256px   | 256px  |           |       |       |
| --custom-owner-switcher           | Owner switcher in the navbar; `none` hides it            | flex    | flex   |           |       |       |
| --custom-footer-credit            | Theme name and version in the footer; `none` hides it    | inline  | inline |           |       |       |
| --custom-explore-repolist-columns | Number of repository list columns on explore page        | 2       | 2      | 2         |       |       |
| --custom-explore-userlist-columns | Number of user/organization list columns on explore page | 3       | 1      | 2/3       |       |       |
| --custom-user-repolist-columns    | Number of repository list columns on user page           | 2       | 2      | 1/2       |       |       |
| --custom-org-repolist-columns     | Number of repository list columns on organization page   | 1       | 1      | 1/2       |       |       |
| --custom-org-userlist-columns     | Number of user list columns on organization page         | 2       | 1      | 1/2       |       |       |

The optional features' switches are listed in [Optional Features](#optional-features).

## Using the Development Version of the Theme

You might want to use the development version of the theme instead of the released version.

Please ensure you have Bun 1.3.14 or above installed.

```bash
git clone https://github.com/whereareiam/forgejo-github-theme.git
cd forgejo-github-theme
bun install
bun bundle
```

After compilation, CSS files are generated in `dist`. Install them as described above. The full release packaging step,
including templates, is available through the repository's CI workflow.

### Local Forgejo Preview

For faster iteration on CSS and templates, run the pinned local Forgejo preview. Its Compose file and helper code live
under `dev/`; Docker and Bun are required.

```bash
bun dev:forgejo:watch
```

Open [http://localhost:3000](http://localhost:3000). The preview skips Forgejo's first-run setup, selects `github-auto`
by default, and signs in automatically as `alex`, including when a public page is opened first. Set
`FORGEJO_PREVIEW_AUTO_LOGIN=false` to keep the normal sign-in page; the default credentials are `alex` / `preview`. The
watcher rebuilds the theme and restarts Forgejo after source changes so CSS and template updates are visible.

The first start fills the preview from the fixtures under `dev/fixtures`: the users `alex` and `sam`, the organization
`acme`, and two repositories. `acme/webapp` has branches, tags, issues, pull requests in every state, releases including
a draft and a prerelease, packages, and finished workflow runs with logs. `alex/notes` is nearly empty, for checking
empty states. All of it is invented, and dates are written relative to the day of seeding, so the activity feed and
contribution heatmap always look recent. No runner is configured and no workflow executes.

The data is kept in the Docker volume `forgejo-github-theme_forgejo-dev-data`, and a repository that already exists is
not seeded again. After changing a fixture, start from an empty volume:

```bash
bun dev:forgejo:reset
bun dev:forgejo
```

See [`dev/fixtures/README.md`](dev/fixtures/README.md) for the fixture format.

Override the local login before starting when needed:

```bash
FORGEJO_PREVIEW_USER=alice FORGEJO_PREVIEW_PASSWORD='local-password' bun dev:forgejo
```

Stop the preview with:

```bash
bun dev:forgejo:stop
```

To run a second preview beside the first, for example from another worktree, give every command its port:

```bash
FORGEJO_PREVIEW_PORT=3010 bun dev:forgejo
```

It opens at `http://localhost:3010` with its own Compose project (`forgejo-github-theme-3010`), container, data volume
and fixtures, serves the build of the checkout it was started from, and publishes SSH on its port plus 10000. Pass the
same port to `dev:forgejo:sync`, `dev:forgejo:stop` and the other commands. When it is no longer needed, remove it with
its data:

```bash
FORGEJO_PREVIEW_PORT=3010 bun dev:forgejo:reset
```

To rebuild and sync once without watching, use `bun dev:forgejo`. After a later manual build, use `bun dev:forgejo:sync`
to copy the generated files into the running container.

The preview automatically reloads open pages after a successful rebuild or `dev:forgejo:sync`. Each refresh uses
versioned theme stylesheets (including auto-theme imports) and custom scripts, so browser cache clearing is unnecessary.
Run `bun dev:forgejo:watch` while editing to rebuild, restart, and reload automatically. These reload hooks exist only
in the preview's own copy of the build under `dev/.generated`; `dist` and release archives contain the normal theme
assets.
