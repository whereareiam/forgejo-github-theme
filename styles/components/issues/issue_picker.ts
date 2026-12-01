import { css, otherThemeVars, themeVars } from "@lutinglt/gitea-github-theme/core";
import { checkboxCheckedStyle, checkboxStyle } from "@lutinglt/gitea-github-theme/styles/common";

/**
 * The pickers of the issue sidebar as GitHub's SelectPanel, on the new issue and compare pages and on issues and pull
 * requests alike: reviewers, assignees, labels, projects, milestone and Development. Each is Forgejo's dropdown with its
 * heading as the trigger and a menu holding a filter field, a "Clear ..." row and the choices; the template pack moves
 * the choices into a list of their own (.scrolling.menu), which scrolls below the filter as GitHub's does.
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
  ${picker} > .menu {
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
    &:not(:has(> .ui.input)) {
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
     outrank the fixed 32px rows of every menu, and leaves out the rows the filter field hides. */
  .ui.dropdown.select-label > .filter.menu.ugc-labels .item:not(.no-select):not(.tw-hidden):not(.filtered) {
    display: grid !important;
    grid-template-columns: 16px auto minmax(0, 1fr);
    grid-template-areas:
      "check label hint"
      ". description description";
    align-items: center;
    gap: 4px 8px;
    height: auto !important;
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
`;
