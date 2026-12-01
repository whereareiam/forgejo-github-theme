---
version: 1.7.0
---

# Forgejo GitHub Theme 1.7.0 - GitHub's pull request overview and list options

Pull requests open with GitHub's overview: the merge state, the next step and the merge button, with Checks, Comments
and Approvals segments under them. Issue and pull request lists, timelines, reactions, labels, the sidebar pickers, the
filter bar, diffs and the editor's tabs were measured against GitHub again and now match it more closely, in both the
stylesheets-only install and the templates.

Five new options can be turned on with a `:root` rule in `<forgejo-data>/templates/custom/header.tmpl`: colors for a
file's age in the file list, file type icons in the file list and tree, the repository size in the About sidebar, a
highlight of your own issues and pull requests in lists, and author avatars in those lists. They need the templates and
are all off by default; see
[Templates (Optional)](https://github.com/whereareiam/forgejo-github-theme#templates-optional) in the README.

# Thanks

A huge thank you to [@alexanderadam](https://github.com/alexanderadam), who reported more than twenty issues for this
release, each with clear steps and screenshots. Most of the fixes and several of the new options below started with
those reports. It was a huge help.

# Compatibility

This release targets Forgejo `17`. It was tested against Forgejo `17.0.2`, including the bundled template overrides.
