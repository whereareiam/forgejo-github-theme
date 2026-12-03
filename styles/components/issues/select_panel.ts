import { css, otherThemeVars, themeVars } from "@lutinglt/gitea-github-theme/core";
import { checkboxCheckedStyle, checkboxStyle } from "@lutinglt/gitea-github-theme/styles/common";

/**
 * GitHub's SelectPanel, the one look of the theme's choice menus, for two kinds of Forgejo dropdowns:
 *
 * - the pickers of the issue sidebar, on the new issue and compare pages and on issues and pull requests alike:
 *   reviewers, assignees, labels, projects, milestone and Development. Each is Forgejo's dropdown with its heading as
 *   the trigger and a menu holding a filter field, a "Clear ..." row and the choices; the template pack moves the
 *   choices into a list of their own (.scrolling.menu), which scrolls below the filter as GitHub's does;
 * - the menus of a list's filter bar: the issue and pull request lists' filters (author, label, milestone, project,
 *   assignee, type and sort) and, while issues are ticked, the bulk actions in their place, and the Actions run list's
 *   filters (workflow, status and actor). Each is Forgejo's dropdown with the filter field, the choices, group headings
 *   and dividers in one menu; the template pack adds GitHub's title above them and its check or checkbox before the
 *   choices (components/common/select-panel) and draws a label as GitHub's colour dot and name. Their triggers are
 *   GitHub's ListFilterButton, below.
 *
 * Values from Primer: the trigger is a small invisible block Button (28px, 6px radius, the hover background, muted
 * title and gear, 12px right padding) reaching 8px past the section's content on each side; the panel is an Overlay
 * 320px wide with a 12px radius, right-aligned to the trigger, 4px below it; the filter is a 32px TextInput with the
 * page's background and a leading search icon, in 8px of padding over a full-width divider; the choices are ActionList
 * items (32px, 6px 8px padding, 8px from the panel's sides, 14px text) with a 16px checkbox in a multiple-choice picker
 * and a 20px avatar; group headings are 12px semibold muted text and dividers the muted border.
 */
const pickers =
  ":is(.select-reviewers-modify, .select-assignees, .select-assignees-modify, .select-label, .select-project, .select-milestone, .theme-issue-development)";
const multiple = ":is(.select-reviewers-modify, .select-assignees, .select-assignees-modify, .select-label)";
const picker = `.issue-content-right .ui.dropdown${pickers}`;
/** A menu of the list's filter bar, from the row or from its "⋯" menu (components/common/overflow). The
 * filter menu and the item in the selector outrank the item rules of every dropdown menu (styles/public/dropdown). */
const filter = ":is(.issue-list-toolbar-right, .actions-main) .filter.menu .ui.dropdown.item > .menu";
/** A filter bar's own controls: its dropdowns and, in the issue lists' bulk bar, Forgejo's action buttons. */
const filterButton =
  ":is(.issue-list-toolbar-right, .actions-main) > .ui.secondary.filter.menu > :is(.ui.dropdown.item, .ui.button.issue-action)";
const panel = `:is(${picker} > .menu, ${filter})`;

export default css`
  /* The picker reaches 8px past the section's content on each side, so its trigger and panel line up as GitHub's. The
     4px below it keep the value off the trigger and put the panel 4px below the trigger, with every menu's offset. */
  ${picker} {
    box-sizing: border-box;
    width: calc(100% + 16px);
    max-width: none;
    margin: 0 -8px 4px;
    padding: 0;
  }
  ${picker} > .theme-issue-development-ref {
    padding-inline: 8px;
  }
  /* The heading: a full-width button whose background shows on hover, its title and gear both muted. */
  ${picker} > .text {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    box-sizing: border-box;
    width: 100%;
    height: 28px;
    margin: -4px 0 0;
    padding: 0 12px 0 8px;
    border-radius: ${otherThemeVars.border.radius};
    color: ${themeVars.color.text.light.num1};
    font-size: 12px;
    line-height: 18px;
    text-decoration: none;
    & > strong {
      color: inherit;
      font-size: 12px;
      font-weight: 600;
    }
    & > svg {
      flex: none;
      color: inherit;
    }
    &:hover {
      background: ${themeVars.github.control.transparent.bgColor.hover};
      color: ${themeVars.color.text.light.num1};
      text-decoration: none;
    }
    &:active {
      background: ${themeVars.github.control.transparent.bgColor.active};
    }
  }
  /* The panel. Forgejo caps the menu at 270px; GitHub's panel is 320px and ends where the trigger ends. */
  ${panel} {
    left: auto;
    right: 0;
    width: 320px;
    min-width: 0;
    max-width: min(320px, calc(100vw - 32px));
    padding: 0;
    overflow-x: hidden;
    font-size: 14px;
    /* Fomantic animates the field's width; it would not take focus while the menu opens. */
    & input {
      transition: none;
    }

    /* The filter: 8px around a 32px field with the search icon at its start, over a full-width divider. */
    & > .ui.input {
      position: relative;
      display: flex;
      box-sizing: border-box;
      width: auto;
      min-width: 0;
      height: auto;
      margin: 0;
      padding: 8px;
      border-bottom: 1px solid ${themeVars.color.secondary.self};
      & > input {
        width: 100%;
        height: 32px;
        padding: 5px 12px 5px 32px;
        background: ${themeVars.color.body};
        font-size: 14px;
        line-height: 20px;
      }
      & > .icon {
        top: 8px;
        right: auto;
        left: 17px;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 32px;
        margin: 0;
        color: ${themeVars.color.text.light.num1};
        opacity: 1;
      }
    }
    /* Forgejo's milestone menu draws its own divider below the filter, and the label menu one after the repository's
       labels that stays when the organization has none. */
    & > .ui.input + .divider,
    & > .divider:last-child {
      display: none;
    }
    /* With the choices in a list of their own, "Clear ..." stays above it with the filter, and the divider separates
       the two from the list. The list is a menu inside the menu: Fomantic sets its margin with !important when it opens
       the menu leftward (meant for submenus), and every menu's border is none with !important (public/dropdown), so the
       list's own margin and border repeat it. */
    & > .ui.input:has(~ .no-select + .scrolling.menu) {
      border-bottom: 0;
    }
    & > .scrolling.menu {
      margin: 0 !important;
      padding: 0;
      border-top: 0;
      border-radius: 0;
      background: transparent;
      & > .divider:first-child,
      & > .divider:last-child {
        display: none;
      }
      & > .divider:first-child + .header {
        margin-top: 8px;
      }
    }
    & > .no-select.item + .scrolling.menu {
      margin-top: 8px !important;
      border-top: 1px solid ${themeVars.color.secondary.self} !important;
    }
    /* Without a filter (no choices to filter), "Clear ..." starts 8px below the panel's edge. */
    &:not(:has(> .ui.input, > .theme-select-panel-title)) {
      padding-top: 8px;
    }

    /* A choice: 14px text in the default colour beside its icon or avatar. */
    & > .item,
    & > .scrolling.menu > .item {
      color: ${themeVars.color.text.self};
      font-size: 14px;
      font-weight: 400;
      line-height: 20px;
      & > svg {
        flex: none;
        margin: 0;
        color: ${themeVars.color.text.light.num1};
      }
      & > .text {
        display: flex;
        align-items: center;
        min-width: 0;
        padding: 0;
        color: inherit;
        font-size: 14px;
        line-height: 20px;
        & > img.ui.avatar {
          flex: none;
          width: 20px;
          height: 20px;
        }
        & > svg {
          flex: none;
          margin: 0 8px 0 0;
          color: ${themeVars.color.text.light.num1};
        }
      }
    }
    & > .disabled.item {
      color: ${themeVars.color.text.light.num1};
    }
    /* A person's full name, when Forgejo shows full names, as GitHub's inline description: the login semibold, the name
       muted and smaller. */
    & .gt-ellipsis:has(> .search-fullname) {
      font-weight: 600;
    }
    & .search-fullname {
      margin-left: 4px;
      color: ${themeVars.color.text.light.num1};
      font-size: 12px;
      font-weight: 400;
    }

    /* A group's heading. The first choice of a menu keeps the 8px above it that every menu's first row has, which
       stands in for the heading's bottom padding there. */
    & > .header,
    & > .scrolling.menu > .header {
      margin: 0;
      padding: 6px 16px;
      &:has(+ .item:first-of-type) {
        padding-bottom: 0;
      }
      color: ${themeVars.color.text.light.num1};
      font-size: 12px;
      font-weight: 600;
      line-height: 18px;
      text-transform: none;
    }
    & > .divider,
    & > .scrolling.menu > .divider {
      margin: 8px 0;
      border-top: 1px solid ${themeVars.color.secondary.alpha.num70};
    }
  }

  /* A multiple-choice picker shows a checkbox beside every choice. Forgejo's script marks the choice .checked and shows
     its check mark, which becomes the box's tick; a scoped label is exclusive, so its box is round. */
  .issue-content-right .ui.dropdown${multiple} > .menu {
    & > .item:not(.no-select, .disabled),
    & > .scrolling.menu > .item {
      position: relative;
      &::before {
        content: "";
        position: absolute;
        top: 8px;
        left: 8px;
        ${checkboxStyle};
      }
      &.checked::before {
        ${checkboxCheckedStyle};
      }
      &:not([data-scope=""])[data-scope]::before {
        border-radius: 50%;
      }
      & > .octicon-check {
        position: relative;
        display: flex;
        flex: none;
        align-items: center;
        justify-content: center;
        align-self: flex-start;
        width: 16px;
        height: 20px;
        color: ${themeVars.github.fgColor.onEmphasis};
        & > svg {
          width: 12px;
          height: 12px;
          margin: 0;
          color: inherit;
        }
      }
    }
  }

  /* GitHub's label rows: the checkbox beside the label, the description below the label, and the row as tall as its
     text. Forgejo writes two &nbsp; between the check and the label, which become an unplaced grid item; at font size
     0 it takes no room, and every child sets its own size. The selector names the menu by all of Forgejo's classes to
     outrank the flex rows of every menu, and leaves out the rows the filter field hides. */
  .ui.dropdown.select-label > .filter.menu.ugc-labels .item:not(.no-select):not(.tw-hidden):not(.filtered) {
    display: grid !important;
    grid-template-columns: 16px auto minmax(0, 1fr);
    grid-template-areas:
      "check label hint"
      ". description description";
    align-items: center;
    gap: 4px 8px;
    font-size: 0;
    line-height: 0;
    white-space: normal;
    > .octicon-check {
      grid-area: check;
    }
    > :is(.ui.label, .repository-label, .repository-label-scoped) {
      grid-area: label;
      justify-self: start;
    }
    > .archived-label-hint {
      display: flex;
      grid-area: hint;
      float: none;
      margin: 0;
      font-size: 12px;
      line-height: 20px;
      .archived-label-indicator {
        margin: 0 !important;
      }
    }
    > .desc {
      grid-area: description;
      padding: 0;
      color: ${themeVars.color.text.light.num1};
      font-size: 12px;
      line-height: 16px;
      overflow-wrap: anywhere;
    }
  }

  /* The list's panels, measured on GitHub's issue list. A panel hangs from its trigger's end as the sidebar's do, in
     the row and from the "⋯" menu alike, at most 432px tall: the choices scroll under the filter field, which
     stays. */
  ${filter} {
    max-height: min(432px, calc(100vh - 32px));
    overflow-y: auto;
    & > .ui.input {
      position: sticky;
      top: 0;
      z-index: 1;
      background: ${themeVars.color.menu};
    }
  }
  ${filter} {
    /* A group's heading on a filled band between two lines, 8px above its first choice and 8px below the previous
       group, which Forgejo's divider would otherwise separate. */
    & > .header,
    & > .header:has(+ .item:first-of-type) {
      margin: 0 0 8px;
      padding: 6px 16px;
      border-block: 1px solid ${themeVars.color.secondary.alpha.num70};
      background: ${themeVars.color.box.header};
    }
    & > .item ~ .header {
      margin-top: 8px;
    }
    /* Forgejo's dividers before a heading, after the hidden archived-labels toggle and before the authors its script
       adds; GitHub separates a panel's choices only by headings and the lines between them. */
    & > :is(.divider:has(+ .header), .archived-label-filter.tw-hidden + .divider, .divider.dynamic-item) {
      display: none;
    }

    /* A choice: its parts on the first line, a second line (a label's description) below the text. Where the text
       starts sets where the line between two choices starts: after the 8px padding, the check or checkbox the
       template pack adds (--theme-select-panel-marker, styles/pages/issue-list.css) and a 20px avatar or a 16px icon,
       each followed by 8px. */
    & > .item {
      --theme-select-panel-visual: 0px;
      position: relative;
      align-items: flex-start;
      /* Forgejo clips a menu item's overflow, which would hide the keyboard highlight's bar outside it; the text
         parts ellipsize themselves. */
      overflow: visible;
      &:has(> img.ui.avatar) {
        --theme-select-panel-visual: 28px;
      }
      &:has(> svg:not(.theme-select-panel-check)) {
        --theme-select-panel-visual: 24px;
      }
      &:has(.repository-label-dot) {
        --theme-select-panel-visual: 22px;
      }
      /* A person's avatar is round, as GitHub's; the issue lists round theirs, the Actions run list does not. */
      & > img.ui.avatar {
        margin: 0;
        border-radius: 50%;
      }
      & > svg {
        margin: 2px 0 0;
      }
      /* The highlight of the choice the keyboard is on spans the row less 4px at each end, however tall the row; the
         chosen choice shows no highlight of its own. */
      &::after {
        top: 4px;
        height: calc(100% - 8px);
      }
      &.active:not(.selected)::after {
        content: none;
      }
    }
    /* The line between two choices, on the second one's top edge, from where its text starts to 8px before its end.
       Fomantic sets a menu item's background and shadow with !important and the secondary menu hides its ::before,
       so the line is the top border, drawn only there by a border image, and the choice rises by its 1px to keep the
       rows 32px apart. */
    & > :is(.item, .divider.dynamic-item) + .item {
      --theme-select-panel-lead: calc(8px + var(--theme-select-panel-marker, 0px) + var(--theme-select-panel-visual));
      margin-top: -1px;
      border-top: 1px solid transparent;
      border-image: linear-gradient(
          to right,
          transparent var(--theme-select-panel-lead),
          ${themeVars.color.secondary.alpha.num70} var(--theme-select-panel-lead),
          ${themeVars.color.secondary.alpha.num70} calc(100% - 8px),
          transparent calc(100% - 8px)
        )
        1 0 0;
    }
    /* As GitHub's, a hovered or highlighted choice shows no line above or below it. */
    & > :is(.item, .divider.dynamic-item) + .item:is(:hover, .selected),
    & > .item:is(:hover, .selected) + :is(.item, .divider.dynamic-item + .item) {
      border-image-source: none;
    }
    /* The template pack's checkbox before a label (shared/label_filter, filter_actions): GitHub's checkbox on the
       first line, filled and ticked when the label is in the filter. It only shows the state; the row is the link. */
    & > .item > .theme-select-panel-checkbox {
      position: relative;
      flex: none;
      margin-top: 2px;
      ${checkboxStyle};
      &.checked {
        ${checkboxCheckedStyle};
        &::before {
          content: "";
          position: absolute;
          inset: 2px;
          background-color: ${themeVars.github.fgColor.onEmphasis};
          clip-path: polygon(14% 44%, 0 59%, 38% 95%, 100% 20%, 84% 7%, 36% 66%);
        }
      }
    }
    /* A label row, and "No labels", takes the panel's width, its link the row in the text's colour; Forgejo narrows the
       row and indents an unchosen label for the check it draws, where the template pack draws a checkbox. Forgejo's
       exclude button stays over the row's end. */
    & > .item:has(> .label-filter-item) {
      max-width: none;
    }
    & > .item > a {
      align-items: flex-start;
      gap: 8px;
      min-width: 0;
      padding-inline-start: 0;
      color: inherit;
    }
    /* Forgejo's exclude button (⊖), which puts "not this label" in the filter. GitHub's panel has no such control,
       but Forgejo has no other way to exclude a label, so it stays, placed as GitHub places a row's trailing visual:
       a 24px invisible icon button at the end of the first line, the icon flush with the row's content and muted, the
       hover background and the default colour when hovered or reached with the arrow keys, the focus ring, and the
       danger colour, always shown, while it excludes the label. As in Forgejo it shows on the hovered or highlighted
       row only, and always on a touch screen. The label's text keeps clear of it. */
    & > .item:has(> .label-exclude-item-btn) > .label-filter-item {
      padding-inline-end: 24px;
    }
    & > .item > .label-exclude-item-btn {
      top: 4px;
      inset-inline-end: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      padding: 0;
      border: 0;
      border-radius: ${otherThemeVars.border.radius};
      background: transparent;
      color: ${themeVars.color.text.light.num1};
      &:is(:hover, .selected) {
        background: ${themeVars.github.control.transparent.bgColor.hover};
        color: ${themeVars.color.text.self};
      }
      &:active {
        background: ${themeVars.github.control.transparent.bgColor.active};
      }
      &:focus-visible {
        outline: 2px solid ${themeVars.github.borderColor.accent.emphasis};
        outline-offset: -2px;
      }
      &.active {
        color: ${themeVars.color.red.self};
        opacity: 1;
      }
      & > svg {
        margin: 0;
      }
    }
  }

  /* The triggers, GitHub's ListFilterButton: invisible buttons with muted 14px text of normal weight on a 21px line;
     the hover background, the pressed one also while the menu is open, where the text takes the default colour; the
     focus ring inside the button; and the disabled colour, at full opacity, when there is nothing to choose. */
  ${filterButton} {
    background: transparent;
    color: ${themeVars.color.text.light.num1};
    font-weight: 400;
    line-height: 21px;
    &:hover {
      background: ${themeVars.github.control.transparent.bgColor.hover};
    }
    &:active,
    &.active {
      background: ${themeVars.github.control.transparent.bgColor.active};
    }
    &.active {
      color: ${themeVars.color.text.self};
    }
    &:focus-visible {
      outline: 2px solid ${themeVars.github.borderColor.accent.emphasis};
      outline-offset: -2px;
    }
    &:is(.disabled, :disabled) {
      background: transparent;
      color: ${themeVars.github.fgColor.disabled};
      opacity: 1;
    }
  }
`;
