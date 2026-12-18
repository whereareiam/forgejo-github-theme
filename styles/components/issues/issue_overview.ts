import { css, themeVars } from "@lutinglt/gitea-github-theme/core";

// The issue list and the pull request list share one layout.
export default css`
  :is(.github-issues, .github-pull-list) {
    /* The heading itself is the shared theme-list-heading component. */
    & .list-header-issues {
      margin: 0 0 16px;
    }
    & .issue-list-new {
      min-height: 32px;
      height: 32px;
      padding: 5px 12px;
      font-size: 14px;
      line-height: 20px;
    }
    & .issue-list-search {
      & {
        width: 100%;
        margin-bottom: 16px;
      }
      & > .show-modal {
        display: none;
      }
    }
    & .issue-list-toolbar {
      & {
        margin-top: 0;
        min-height: 48px;
        padding: 8px 16px;
      }
      & .switch {
        display: flex;
        align-items: center;
        border: 0;
        box-shadow: none;
        background: transparent;
      }
      & .switch > .item {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        border: 0;
        box-shadow: none;
        background: transparent;
        /* Forgejo overlaps the neighbours of the active tab. Each hover surface needs its own full width. */
        margin: 0;
        padding: 0 8px;
        min-height: 30px;
        color: ${themeVars.color.text.light.num1};
        font-size: 14px;
        font-weight: 400;
        line-height: 30px;
        text-decoration: none;
        &:hover {
          background: ${themeVars.github.control.transparent.bgColor.hover};
        }
        &:not(:focus-visible) {
          outline: none;
        }
      }
      & .switch > .item.active {
        color: ${themeVars.color.text.self};
        font-weight: 600;
      }
      & .switch > .item > svg {
        display: none;
      }
      & .switch > .item::before,
      & .switch > .item::after {
        display: none !important;
      }
      & .switch > [data-test-name="all-issue-count"] {
        display: none;
      }
      &-right > .ui.menu {
        gap: 4px;
      }
      &-right > .ui.menu > .item {
        padding: 4px 8px;
        font-size: 14px;
        height: 32px;
        min-height: 32px;
      }
    }
    & #issue-list {
      & > .flex-item {
        padding: 8px 16px 10px;
        min-height: 64px;
        gap: 8px;
      }
      & .flex-item-title {
        font-size: 16px;
        line-height: 24px;
        font-weight: 500;
      }
      & .issue-meta {
        font-size: 12px;
        line-height: 18px;
        margin-top: 2px;
      }
      & .flex-item-icon {
        align-items: flex-start;
        padding-top: 3px;
        gap: 12px;
      }
      & .issue-checkbox {
        margin: 0 !important;
      }
    }
    @media (max-width: 767.98px) {
      & .issue-list-toolbar {
        flex-wrap: nowrap;
        justify-content: space-between;
        position: relative;
      }
      & #issue-list .issue-meta {
        margin-top: 4px;
      }

      & .issue-list-toolbar-right > .ui.menu {
        flex-wrap: wrap;
      }
      & .issue-list-toolbar {
        padding: 8px;
      }
      & #issue-list > .flex-item {
        padding: 12px;
      }
    }
  }
`;
