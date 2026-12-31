/*!
 * Copyright (c) https://github.com/lutinglt
 *
 * See the NOTICE file distributed with this work for additional
 * information regarding copyright ownership.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { css, cssCombine, otherThemeVars, themeVars } from "@lutinglt/gitea-github-theme/core";

const repositoryHeader = css`
  /*
 * GitHub's repository header has two navigation rows: the repository
 * breadcrumb shares the global navbar, then the repository tabs occupy a
 * full-width row using the same navbar background. The template separates the
 * repository title and actions from the tabs while retaining native routes and
 * controls.
 */
  #navbar.repository-navbar {
    border-bottom: 0;
    box-sizing: border-box;
    height: 52px;
    min-height: 52px;
    padding-bottom: 4px;
    padding-top: 16px;
  }

  #navbar.repository-navbar .navbar-left,
  #navbar.repository-navbar .navbar-right {
    height: 32px;
    min-height: 32px;
  }

  #navbar.repository-navbar .navbar-left {
    gap: 8px;
  }

  #navbar .repository-navbar-breadcrumb {
    align-items: center;
    display: flex;
    gap: 0;
    height: 32px;
    min-width: 0;
  }

  #navbar .repository-navbar-breadcrumb a {
    align-items: center;
    border-radius: ${otherThemeVars.border.radius};
    box-sizing: border-box;
    color: ${themeVars.color.nav.text};
    display: flex;
    height: 32px;
    line-height: 24px;
    padding: 4px 6px;
    text-decoration: none;
  }

  #navbar .repository-navbar-breadcrumb a:hover {
    background: ${themeVars.color.nav.hoverBg};
  }

  #navbar .repository-navbar-breadcrumb > a.repository-navbar-name {
    gap: 8px;
    font-weight: 600;
    padding: 4px;
  }

  /* GitHub's repository switcher: a caret beside the name opening the owner's repositories with a search field. */
  #navbar .repository-navbar-switcher {
    display: flex;
    flex: none;
    margin-left: 2px;
    > .theme-dropdown > summary.theme-control {
      color: ${themeVars.color.text.light.num1};
    }
    .theme-dropdown-panel {
      inset: calc(100% + 8px) auto auto 0;
      width: 320px;
      padding: 0 8px 8px;
    }
    .theme-repo-picker-search {
      padding-top: 8px;
    }
    .theme-repo-picker-list {
      max-height: 320px;
      overflow-y: auto;
    }
  }

  #navbar .repository-navbar-separator {
    align-items: center;
    box-sizing: border-box;
    color: transparent;
    display: flex;
    flex: none;
    font-size: 0;
    height: 32px;
    justify-content: center;
    margin: 0 7px;
    width: 1px;
  }

  #navbar .repository-navbar-separator::after {
    border-right: 1px solid ${themeVars.color.text.light.num1};
    content: "";
    height: 20px;
    transform: rotate(15deg);
  }

  .repository-tab-nav.page-content.repository {
    background: ${themeVars.color.nav.bg};
    box-sizing: border-box;
    flex: none;
    height: 48px;
    margin-bottom: 0;
    min-height: 48px;
    width: 100%;
  }

  .repository-tab-nav.page-content.repository > .secondary-nav {
    background: ${themeVars.color.nav.bg} !important;
    box-sizing: border-box;
    height: 48px;
    margin-bottom: 0;
    min-height: 48px;
    padding-top: 0;
  }

  .repository-tab-nav.page-content.repository > .secondary-nav > overflow-menu.ui.container {
    box-sizing: border-box;
    height: 48px;
    margin-left: 0 !important;
    margin-right: 0 !important;
    max-width: none;
    min-height: 48px;
    padding-bottom: 0;
    padding-left: 16px;
    padding-right: 16px;
    padding-top: 8px !important;
    width: 100%;
  }

  /* GitHub's "More" after a divider, in place of Forgejo's "…" button, with the word from the
     template, for a repository's, a profile's and an organization's tabs. Forgejo's
     script keeps only 38px free for its button, measured from the menu's right edge. So the menu ends 80px early and the
     button stands in that space: 16px from the window's edge, up to 90px wide. */
  :is(.repository-tab-nav.page-content.repository > .secondary-nav, .profile-global-header > .profile-navigation) {
    position: relative;
    > overflow-menu.ui.container {
      width: calc(100% - 80px);
    }
    .overflow-menu-button {
      position: absolute;
      top: 8px;
      right: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
      height: 32px;
      max-width: 90px;
      padding: 0 8px 0 12px !important;
      border-radius: ${otherThemeVars.border.radius};
      color: ${themeVars.color.text.self};
      font-size: 14px;
      font-weight: 400;
      line-height: 21px;
      /* Forgejo's dots become the divider, 24px tall and 8px before the button. */
      > svg {
        position: absolute;
        top: 4px;
        left: -9px;
        width: 1px;
        min-width: 0;
        height: 24px;
        background: ${themeVars.color.light.border};
        color: transparent;
      }
      &::before {
        content: var(--theme-tabs-more);
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      /* GitHub's triangle-down, 16px. */
      &::after {
        content: "";
        flex: none;
        width: 16px;
        height: 16px;
        background: ${themeVars.color.text.light.num1};
        clip-path: polygon(27% 44%, 73% 44%, 50% 68%);
      }
      &:hover,
      &[aria-expanded="true"] {
        background: ${themeVars.github.control.transparent.bgColor.hover};
      }
    }
  }

  .repository-tab-nav.page-content.repository .ui.secondary.pointing.menu .overflow-menu-items {
    align-items: flex-start;
    gap: 8px;
    height: 40px;
  }

  .repository-tab-nav.page-content.repository .ui.secondary.pointing.menu .overflow-menu-items > .item {
    border-bottom: 0 !important;
    box-sizing: border-box;
    /* GitHub: 8px between the icon, the label and the counter. */
    gap: 8px;
    & > svg {
      margin-right: 0;
    }
    height: 32px;
    line-height: 21px;
    margin: 0 0 8px !important;
    min-height: 32px;
    padding: 6px 8px !important;
  }

  .repository-tab-nav.page-content.repository > .secondary-nav > .ui.tabs.divider {
    border-top-color: ${themeVars.color.light.border};
    margin: -1px 0 0;
  }

  /* GitHub starts a repository page 24px below the tabs. Same specificity as Forgejo's 16px rule, so page layouts such
     as the sidebar still set their own. */
  .page-content.repository > :first-child:where(:not(.secondary-nav)) {
    margin-top: 24px;
  }

  .page-content.repository > .repository-content-header {
    border-bottom: 0;
    margin-bottom: 24px;
    margin-top: 0;
    padding: 20px 0 0;
  }

  .page-content.repository > .repository-content-header > .ui.container {
    border-bottom: 1px solid ${themeVars.color.light.border};
    padding-bottom: 20px;
  }

  .page-content.repository > .secondary-nav {
    padding-top: 0;
  }

  .page-content.repository .repo-header {
    align-items: center;
    margin-bottom: 0;
    padding: 1em 0 0.25em;
  }

  .page-content.repository > .repository-content-header .repo-header {
    padding: 0;
  }

  .page-content.repository > .repository-content-header .repository-content-avatar {
    display: flex;
  }

  .page-content.repository > .repository-content-header .repository-content-avatar img {
    border-radius: 9999px;
    height: 24px;
    margin: 0 !important;
    width: 24px;
  }

  .page-content.repository .repo-header > .flex-item > .flex-item-main > .flex-item-title {
    align-items: center;
    color: ${themeVars.color.text.light.num1};
    font-size: 18px;
  }

  .page-content.repository .repo-header > .flex-item > .flex-item-main > .flex-item-title > a {
    align-items: center;
    border-radius: ${otherThemeVars.border.radius};
    color: ${themeVars.color.text.self};
    display: flex;
    font-size: 18px;
    margin-bottom: 8px;
    margin-top: 8px;
    min-width: 3ch;
    padding: 0 6px;
    text-decoration: none !important;
  }

  .page-content.repository
    > .repository-content-header
    .repo-header
    > .flex-item
    > .flex-item-main
    > .flex-item-title
    > a {
    background: transparent;
    font-size: 20px;
    font-weight: 600;
    margin: 0;
    padding: 0;
  }

  .page-content.repository
    > .repository-content-header
    .repo-header
    > .flex-item
    > .flex-item-main
    > .flex-item-title
    > a:hover {
    background: transparent;
    /* Forgejo's generic flex-item link hover forces the primary color. */
    color: ${themeVars.color.text.self} !important;
    text-decoration: underline !important;
  }

  .page-content.repository .repo-header > .flex-item > .flex-item-main > .flex-item-title > a:hover {
    background: ${themeVars.github.control.transparent.bgColor.hover};
  }

  .page-content.repository .repo-header > .flex-item > .flex-item-trailing > .ui.label {
    background: ${themeVars.color.button};
    border: 1px solid ${themeVars.color.light.border};
    color: ${themeVars.color.text.light.self};
  }

  .page-content.repository > .repository-content-header .repo-header > .flex-item > .flex-item-trailing > .ui.label {
    background: transparent;
  }

  .page-content.repository
    > .repository-content-header
    .repo-header
    > .flex-item
    > .flex-item-trailing
    > .ui.label.repository-visibility-label {
    color: ${themeVars.color.text.light.num1};
  }

  .page-content.repository > .secondary-nav > .ui.tabs.divider {
    border-top-color: ${themeVars.color.light.border};
    margin-bottom: 12px;
    margin-top: -1px;
  }

  /*
 * The current theme draws the active repository-tab indicator on a child
 * span, but Forgejo 15 renders these labels as bare text. Reuse the otherwise
 * hidden Fomantic item pseudo-element with the theme's exact indicator
 * geometry so the coral line meets the neutral divider instead of leaving a
 * plain full-width separator. Counter labels must not inherit the newer
 * span-based indicator.
 */
  .page-content.repository > .secondary-nav .ui.secondary.pointing.menu .active.item::after {
    background: ${themeVars.github.underlineNav.borderColor.active};
    border: 0;
    border-radius: ${otherThemeVars.border.radius};
    bottom: -8px;
    content: "";
    display: block;
    height: 2px;
    left: 0;
    margin: 0;
    position: absolute;
    right: auto;
    top: auto;
    transform: none;
    transition: none;
    visibility: visible;
    width: 100%;
    z-index: 1;
  }

  .page-content.repository > .secondary-nav .ui.secondary.pointing.menu .active.item > .theme-counter::after {
    content: none;
  }

  /* Forgejo's labeled wrappers otherwise retain extra line-box height around 28px controls. */
  .page-content.repository .repo-buttons.button-row {
    align-items: center;
    gap: 8px;
  }
  .page-content.repository .repo-buttons.button-row > form,
  .page-content.repository .repo-buttons.button-row > details,
  .page-content.repository .repo-buttons.button-row .ui.labeled.button {
    display: inline-flex;
    align-items: center;
    vertical-align: middle;
    height: 28px;
    min-height: 28px;
    margin: 0;
    padding: 0;
    line-height: 20px;
  }
  .page-content.repository .repo-buttons.button-row .ui.labeled.button > .ui.button,
  .page-content.repository .repo-buttons.button-row .ui.labeled.button > .ui.label,
  .page-content.repository .repo-buttons.button-row > a.ui.button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    height: 28px;
    min-height: 28px;
    padding-top: 3px;
    padding-bottom: 3px;
    font-size: 12px;
    line-height: 20px;
  }
  /* GitHub's Sponsor button keeps its heart pink, unlike the muted icons of the other header buttons. */
  .page-content.repository .repo-buttons.button-row > .repo-header-donation > svg {
    color: ${themeVars.color.pink.self};
  }
  .page-content.repository .repo-buttons.button-row .ui.labeled.button > .ui.button > .text {
    line-height: 20px;
  }
  .page-content.repository .repo-buttons.button-row .ui.labeled.button > .ui.button > svg,
  .page-content.repository .repo-buttons.button-row > a.ui.button > svg {
    display: block;
    margin-top: 0;
    margin-bottom: 0;
    top: auto;
  }

  @media (max-width: 767.98px) {
    #navbar.repository-navbar .navbar-left {
      min-width: 0;
    }
    /* GitHub stacks the owner, 12px, over the repository, 14px, each line 20px tall, with the switcher after the name. */
    #navbar.repository-navbar .repository-navbar-breadcrumb.not-mobile {
      display: grid !important;
      order: 1;
      flex: 1;
      grid-template-columns: minmax(0, max-content) 20px;
      grid-template-rows: 20px 20px;
      height: 40px;
      margin: -4px 0;
      min-width: 0;
    }
    #navbar.repository-navbar .repository-navbar-breadcrumb > a {
      height: 20px;
      min-width: 0;
      line-height: 16px;
      padding: 2px 6px;
      & > span {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      & > svg {
        flex: none;
      }
    }
    #navbar.repository-navbar .repository-navbar-breadcrumb > a.repository-navbar-owner {
      grid-area: 1 / 1 / 2 / 3;
      justify-self: start;
      max-width: 100%;
      font-size: 12px;
    }
    #navbar.repository-navbar .repository-navbar-breadcrumb > a.repository-navbar-name {
      grid-area: 2 / 1;
      gap: 4px;
      padding-right: 4px;
      font-size: 14px;
    }
    #navbar.repository-navbar .repository-navbar-separator {
      display: none;
    }
    #navbar.repository-navbar .repository-navbar-switcher:not(.navbar-owner-switcher) {
      grid-area: 2 / 2;
      align-items: flex-start;
      height: 20px;
      margin: 0;
      > .theme-dropdown > summary.theme-control {
        width: 20px;
        min-width: 20px;
        height: 20px;
        min-height: 20px;
        padding: 0;
      }
      /* From the window's edge, 8px in, as GitHub's. */
      > .theme-dropdown {
        display: flex;
        position: static;
      }
      .theme-dropdown-panel {
        inset: 56px auto auto 8px;
      }
    }
    #navbar.repository-navbar .navbar-mobile-right {
      order: 2;
      flex-shrink: 0;
    }

    /* GitHub drops the tab icons once the tabs run out of room; with Forgejo's longer tab list that is mobile. */
    .repository-tab-nav.page-content.repository .ui.secondary.pointing.menu .overflow-menu-items > .item > svg {
      display: none;
    }
    /* The menu behind "More" stands outside the tabs; only a tab's label is a resize-for-semibold. GitHub's has no icons
       either, and the counts at its right edge. */
    .tippy-target > .item > svg:has(+ .resize-for-semibold) {
      display: none;
    }
    .tippy-target > .item > .resize-for-semibold {
      min-width: 110px;
      + :is(.theme-counter, .label) {
        margin-left: auto;
      }
    }

    .page-content.repository > .repository-content-header {
      margin-bottom: 16px;
      padding-top: 16px;
    }

    .page-content.repository > .repository-content-header > .ui.container {
      padding-bottom: 16px;
    }

    .page-content.repository > .repository-content-header .repo-header {
      align-items: flex-start;
      gap: 12px;
    }

    .page-content.repository > .repository-content-header .repo-buttons {
      justify-content: flex-start;
      width: 100%;
    }
  }
`;

export default cssCombine(repositoryHeader);
