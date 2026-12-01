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
       navbar's items, not to either group. */
    a.item {
      .notification_count,
      .header-stopwatch-dot {
        content-visibility: hidden;
        background-color: ${themeVars.github.fgColor.accent};
        border-radius: 50%;
        border-color: ${themeVars.color.nav.bg};
        bottom: calc(100% - 1px);
        left: calc(100% - 1px);
        height: 12px;
        width: 12px;
        min-height: 12px;
        min-width: 12px;
        display: block;
        padding: 0;
      }
    }
    /* GitHub: the menu button, 12px, the logo, 8px, the page's name. Header controls are transparent with a border. */
    #navbar-drawer-toggle {
      background: transparent;
      &:hover {
        background: ${themeVars.github.control.transparent.bgColor.hover};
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
    /* GitHub's header search: a 197px field first on the right from 1012px, a search button below that. */
    .navbar-search {
      width: 197px;
    }
    .navbar-search-field {
      padding-left: 12px;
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
    /* On mobile GitHub keeps only search and the inbox on the right; the drawer has the dashboard links. */
    .navbar-mobile-right > .navbar-dashboard-link {
      display: none !important;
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
    .navbar-right:has(.user-menu) {
      gap: 8px;
      /* 右侧按钮, 但不包括头像 */
      > .item:not(:last-child) {
        align-items: center;
        justify-content: center;
        gap: 4px;
        border: 1px solid ${themeVars.color.light.border};
        border-radius: ${otherThemeVars.border.radius};
        padding: 0;
        height: 32px;
        min-width: 32px;
        min-height: 32px;
        /* 纠正内容保证居中 */
        .tw-relative {
          height: 16px;
          width: 16px;
        }
        .svg {
          color: ${themeVars.color.text.light.num1};
        }
        /* 带下拉菜单的按钮 */
        &.ui.dropdown {
          padding: 0 8px;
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
          &:hover {
            background-color: ${themeVars.color.nav.hoverBg};
          }
        }
      }
      .item.ui.dropdown {
        /* 头像菜单 */
        &:last-child {
          padding: 0;
          .text {
            /* 不显示头像右侧的小箭头下拉菜单标识 */
            > .not-mobile {
              display: none;
            }
            /* 手机下的用户名 */
            > .only-mobile {
              margin-left: 12px;
              font-weight: 600;
            }
            .navbar-avatar {
              /* 头像 */
              img {
                border-radius: 9999px;
                height: 32px;
                max-height: 32px;
                width: 32px;
                max-width: 32px;
                margin: 0 !important;
              }
            }
          }
          &.active {
            background: unset;
          }
        }
      }
    }
    .navbar-right:not(:has(.user-menu)) {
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
  /* 手机下的导航栏 */
  @media (max-width: 767.98px) {
    #navbar {
      .navbar-mobile-right {
        gap: 8px;
        > .item {
          align-items: center;
          justify-content: center;
          border: 1px solid ${themeVars.color.light.border};
          border-radius: ${otherThemeVars.border.radius};
          padding: 0;
          height: 32px;
          min-width: 32px;
          min-height: 32px;
          /* 纠正内容保证居中 */
          .tw-relative {
            height: 16px;
            width: 16px;
          }
          .svg {
            margin: 0;
          }
        }
      }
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
