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

import { css, cssCombine, customThemeVars, otherThemeVars, themeVars } from "@lutinglt/gitea-github-theme/core";
import { fallbackVar } from "@vanilla-extract/css";

const navbarRight = css`
  #navbar {
    padding: 8px 16px; /* 上下内边距 + .navbar-left & .navbar-right 的 min-height = 64px */
    min-height: 64px;
    .navbar-left,
    .navbar-right {
      min-height: 48px;
    }
    .navbar-left > .item,
    .navbar-right > .item,
    .navbar-mobile-right > .item {
      color: ${themeVars.color.nav.text};
      position: relative;
      text-decoration: none;
    }
    /* GitHub marks unread notifications and a running stopwatch with a blue dot, not a count. The header renders its
       icons twice, in .navbar-right for desktop and in .navbar-mobile-right for phones, so the dot belongs to the
       navbar's items, not to either group. As on GitHub, a shadow in the header's colour rings the 8px dot in every
       state of its button; Forgejo rings it with a border that it recolours on hover. */
    a.item {
      .notification_count,
      .header-stopwatch-dot {
        content-visibility: hidden;
        background-color: ${themeVars.github.fgColor.accent};
        border: 0;
        border-radius: 50%;
        box-shadow: 0 0 0 2px ${themeVars.color.nav.bg};
        top: -9px;
        left: calc(100% + 1px);
        height: 8px;
        width: 8px;
        min-height: 8px;
        min-width: 8px;
        display: block;
        padding: 0;
      }
    }
    /* GitHub's header icon buttons, one look for all of them: the menu button, the signed-in buttons on the right
       except the avatar, and the phone's group. A 32px square with the default button's border and a muted icon, the
       transparent control's fill on hover and while pressed, and a focus ring without a fill, where Forgejo fills a
       focused item like a hovered one, and an open menu's trigger too.
       The right-hand group is signed in when it holds the template pack's .user-menu or, in Forgejo's own header, its
       sign-out form. There Forgejo's create menu is a <details> whose <summary> is the button. Forgejo's phone menu
       lists the same items as rows when it is open, so they are buttons only while it is closed. */
    #navbar-drawer-toggle,
    &:not(.navbar-menu-open)
      > .navbar-right:has(.user-menu, #logout-user-action)
      > :is(a.item, .ui.dropdown.item:not(:last-child)),
    &:not(.navbar-menu-open) > .navbar-right:has(#logout-user-action) > details.dropdown:not(:last-child) > summary,
    .navbar-mobile-right > .item {
      align-items: center;
      justify-content: center;
      gap: 4px;
      box-sizing: border-box;
      border: 1px solid ${themeVars.color.light.border};
      border-radius: ${otherThemeVars.border.radius};
      margin: 0;
      padding: 0;
      height: 32px;
      min-width: 32px;
      min-height: 32px;
      background: transparent;
      color: ${themeVars.color.text.light.num1};
      cursor: pointer;
      &:focus {
        background: transparent;
      }
      &:hover {
        background: ${themeVars.github.control.transparent.bgColor.hover};
      }
      &:active {
        background: ${themeVars.github.control.transparent.bgColor.active};
      }
      /* Primer's focus outline colour is its emphasised accent border. */
      &:focus-visible {
        outline: 2px solid ${themeVars.github.borderColor.accent.emphasis};
        outline-offset: -2px;
      }
      /* The icon's box is the icon itself, so the icon sits in the centre and the dot at its corner. */
      .tw-relative,
      .notification-icon-relative {
        height: 16px;
        width: 16px;
      }
      .svg {
        margin: 0;
      }
      /* The create menu's button holds the plus and a caret, 8px in from the left and 4px from the right, as GitHub's
         50px button does. */
      &:is(.dropdown.item, summary) {
        padding: 0 4px 0 8px;
      }
      /* GitHub draws issues, pull requests and repositories as one segmented button: 29.4px segments with the corners
         rounded only at the ends of the run, one divider between neighbours and no gap, which cancels the group's 8px.
         Its dividers are the first segment's right border and the last segment's left one, and the middle segment has
         neither, so a run of two keeps only the first's. The focus ring stays inside each segment's border, so a
         neighbour never clips it. */
      &:is(.navbar-segment) {
        width: 29.4px;
        min-width: 0;
      }
      &:is(.navbar-segment + .navbar-segment) {
        margin-left: -8px;
        border-left-width: 0;
        border-top-left-radius: 0;
        border-bottom-left-radius: 0;
      }
      &:is(.navbar-segment + .navbar-segment:has(+ .navbar-segment)) {
        border-right-width: 0;
      }
      &:is(.navbar-segment + .navbar-segment + .navbar-segment) {
        border-left-width: 1px;
      }
      &:is(.navbar-segment:has(+ .navbar-segment)) {
        border-top-right-radius: 0;
        border-bottom-right-radius: 0;
      }
    }
    /* GitHub sets the create button, the first of the buttons that are about you and not about searching, apart with a
       20px divider 12px from each neighbour. The button's 17px margin adds to the group's 8px gap, and the divider hangs
       13px left of the button. Forgejo's own header holds the create menu as a <details>, the template pack's as a dropdown. */
    &:not(.navbar-menu-open)
      > .navbar-right:has(.user-menu, #logout-user-action)
      > :is(.ui.dropdown.item:not(:last-child), details.dropdown:not(:last-child)) {
      position: relative;
      margin-left: 17px;
      &::after {
        content: "";
        position: absolute;
        top: 50%;
        left: -13px;
        width: 1px;
        height: 20px;
        transform: translateY(-50%);
        background: ${themeVars.color.light.border};
      }
    }
    /* Forgejo lays out its .item links as flex boxes; the menu button is a <button> and needs it said. */
    #navbar-drawer-toggle {
      display: flex;
    }
    /* GitHub's avatar button, the last of the signed-in group: a 32px round avatar without a caret. Its fill is
       GitHub's neutral one on hover and keyboard focus and the pressed control's while pressed, under the avatar, and
       its focus ring stands 2px outside it. It is the template pack's menu or the <summary> of Forgejo's own. */
    &:not(.navbar-menu-open) > .navbar-right > .ui.dropdown.item:last-child,
    &:not(.navbar-menu-open) > .navbar-right > details.dropdown:last-child > summary {
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      border-radius: 50%;
      margin: 0;
      padding: 0;
      width: 32px;
      min-width: 32px;
      height: 32px;
      min-height: 32px;
      background: transparent;
      &:focus {
        background: transparent;
      }
      &:hover,
      &:focus-visible {
        background: ${themeVars.github.bgColor.neutral.muted};
      }
      &:active {
        background: ${themeVars.github.control.transparent.bgColor.active};
      }
      &:focus-visible {
        outline: 2px solid ${themeVars.github.borderColor.accent.emphasis};
        outline-offset: 2px;
      }
      .not-mobile {
        display: none;
      }
      img {
        border-radius: 50%;
        width: 32px;
        max-width: 32px;
        height: 32px;
        max-height: 32px;
      }
    }
    /* GitHub names the current context after the logo: the owner, or the page (Dashboard, Issues, Notifications). Like
       the repository breadcrumb, the name starts 6px into its link. */
    .navbar-left > .navbar-context-title {
      padding-inline: 6px;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 600;
    }
    /* The owner switcher's caret sits 2px after the name, as it does after a repository's owner. Admins hide it with
       --custom-owner-switcher: none. */
    .repository-navbar-switcher.navbar-owner-switcher {
      display: ${fallbackVar(customThemeVars.ownerSwitcher, "flex")};
    }
    .navbar-left > .navbar-context-title + .navbar-owner-switcher {
      margin-left: -6px;
    }
    /* GitHub's header search: a 227px field, the width of its 197px field and the command palette button after it, first
       on the right from 1012px, a search button below that. */
    .navbar-search {
      width: 227px;
    }
    .navbar-search-field {
      --theme-search-inset: 12px;
      background: transparent;
    }
    .navbar-search-button {
      order: -1;
    }
    @media (min-width: 1012px) {
      .navbar-search-button {
        display: none !important;
      }
    }
    @media (max-width: 1011.98px) {
      .navbar-search {
        display: none;
      }
    }
    /* On phones GitHub keeps search, the inbox and the avatar on the right; the drawer has the dashboard links. The
       menu's own 14px margin made the header taller than its 64px. */
    .navbar-mobile-right.ui.secondary.menu {
      flex: none;
      order: 2;
      align-items: center;
      gap: 8px;
      margin: 0 0 0 auto;
      > .navbar-dashboard-link {
        display: none !important;
      }
    }
    #navbar-account-toggle {
      flex: none;
      width: 32px;
      height: 32px;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: transparent;
      cursor: pointer;
      &:focus-visible {
        outline: 2px solid ${themeVars.github.borderColor.accent.emphasis};
        outline-offset: 2px;
      }
      img {
        display: block;
        width: 32px;
        height: 32px;
        border-radius: 50%;
      }
    }
    /* The name of the page or the profile stays in the header on phones, except on Home. */
    @media (max-width: 767.98px) {
      .navbar-left > .navbar-context-title.not-mobile:not(.navbar-context-home) {
        display: block !important;
        flex: 0 1 auto;
        box-sizing: border-box;
        height: 32px;
        padding-block: 0;
        line-height: 32px;
      }
    }
    /* GitHub drops the logo below 600px. */
    @media (max-width: 599.98px) {
      .navbar-left > #navbar-logo.item {
        display: none;
      }
    }
    .navbar-left {
      gap: 8px;
      > .item {
        border-radius: ${otherThemeVars.border.radius};
        padding: 4px 8px;
        min-height: 20px;
        &:hover {
          box-shadow: inset 0 0 0 1px ${themeVars.github.control.transparent.borderColor.active};
        }
        &.active {
          font-weight: 600;
        }
        &#navbar-logo {
          /* GitHub: a bare 32px mark 12px after the menu button. */
          flex: none;
          box-sizing: border-box;
          width: 32px;
          min-width: 32px;
          height: 32px;
          min-height: 32px;
          margin-left: 4px;
          padding: 0;
          &:hover {
            background: unset;
            box-shadow: none;
          }
          img {
            height: 32px;
            width: 32px;
          }
        }
      }
    }
    /* 进入用户页面后, 避免注册, 登录和首页等意外覆盖 */
    .navbar-right:has(.user-menu, #logout-user-action) {
      gap: 8px;
      /* 带下拉菜单的按钮 */
      > .item.ui.dropdown:not(:last-child) {
        .text {
          display: grid;
          grid-auto-flow: column;
          align-items: center;
          > svg {
            margin-right: 4px;
          }
          /* 三角号纠正高度保持居中 */
          .not-mobile {
            height: 16px;
          }
        }
      }
    }
    .navbar-right:not(:has(.user-menu, #logout-user-action)) {
      gap: 8px;
      > a.item {
        align-items: center;
        justify-content: center;
        min-height: 32px;
        padding: 4px 8px;
        border: 1px solid transparent;
        border-radius: ${otherThemeVars.border.radius};
        &.navbar-register {
          border-color: ${themeVars.color.light.border};
        }
        &:hover {
          background-color: ${themeVars.color.nav.hoverBg};
        }
      }
    }
    /* 用户菜单 */
    .navbar-right .user-menu {
      width: ${fallbackVar(customThemeVars.userMenuWidth, "256px")};
      max-width: 320px;
      padding: 8px !important;
      > .header {
        font-size: 14px;
        align-items: center;
        display: flex;
        gap: 8px;
        line-height: 24px;
        margin: 0;
        min-height: 32px;
        padding: 0 8px;
        text-transform: none;
        strong {
          font-weight: 600;
          line-height: 24px;
          text-transform: none;
        }
        .user-menu-avatar {
          border-radius: 9999px;
          flex: 0 0 auto;
          height: 32px;
          width: 32px;
        }
      }
      > .divider {
        margin: 8px 0;
        width: 100%;
      }
      > .item {
        margin: 0 !important;
        height: 32px !important;
        min-height: 32px !important;
        width: 100%;
      }
    }
    .navbar-right .ui.dropdown > .menu > .item {
      height: 32px !important;
      min-height: 32px !important;
    }
  }
`;

// 二级导航栏
const secondaryNav = css`
  .page-content > :first-child.secondary-nav {
    margin-bottom: 16px;
    /* 仪表板界面的二级导航栏用户菜单 */
    > .ui.secondary.stackable.menu {
      gap: 0px;
      min-height: 48px;
      > .item {
        /* 修复手机下的菜单按钮没有居中的问题 */
        margin-top: auto;
        margin-bottom: auto;
        > .ui.dropdown > .text {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          svg {
            margin-right: 4px;
          }
        }
      }
      > .right.menu {
        gap: 4px;
      }
    }
  }
  .ui.secondary.pointing.menu .active.item:hover {
    border-bottom-color: transparent !important;
  }
`;

export default cssCombine(navbarRight, secondaryNav);
