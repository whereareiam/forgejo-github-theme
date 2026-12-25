---
version: 2.0.0
---

# Forgejo GitHub Theme 2.0.0 - Did I ever send that comment?

An optional ✏️ in the tab title now reminds you of the comment you wrote and never sent; the README shows how to turn it
on. Editing a comment uses GitHub's compact form, and the cards on Explore finally agree on where to break their lines.

# Before you upgrade

The templates now need Forgejo `17.0.3` or newer, so upgrade Forgejo first. On an older version, an organization's
overview fails to load for members who do not own it. The themes on their own work as before.

# Thanks

Thanks to [@alexanderadam](https://github.com/alexanderadam) for the ideas, detailed reports and screenshots, and
[@nunoh](https://github.com/nunoh) for tracking down the Sort button on Explore and contributing its fix.

# Compatibility

This release targets Forgejo `17`, from `17.0.3` with the templates. It was tested against Forgejo `17.0.5`, including
the bundled template overrides.
