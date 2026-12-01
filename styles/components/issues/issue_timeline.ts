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
import { botLabelStyle } from "@lutinglt/gitea-github-theme/styles/common";

// 时间线
const timeline = css`
  .repository.view.issue {
    .comment-list {
      /* 时间线本线 */
      .timeline::before {
        /* 不遮挡归档信息框, 归档信息框背景色有透明度时会漏出线 */
        height: calc(100% - 62px);
      }
      .timeline-item,
      .timeline-item-group {
        padding: 12px 0;
        /* Forgejo's .text.grey forces --color-text-light, the default text colour here, so the sentence redefines it
           to GitHub's muted colour. */
        > .text.grey.muted-links {
          --color-text-light: ${themeVars.color.text.light.num1};
          /* What Forgejo's translations set in <b>, such as a milestone or a title, keeps the default text colour. */
          b,
          b a {
            color: ${themeVars.color.text.self};
          }
          /* GitHub underlines the time and never breaks it across lines. */
          a:has(relative-time) {
            text-decoration: underline;
          }
          relative-time {
            white-space: nowrap;
          }
        }
        /* 事件 */
        &.event {
          /* GitHub's event row: a 32px badge 8px from the top, the sentence 13px from the top in 21px lines, 8px below
             the last line, and at least the badge's 48px. The badge is taken out of the flow, so the avatar and the
             sentence wrap as one text and a second line starts under the avatar. It stays centred on Forgejo's
             timeline line, where its float with a -33px margin put Forgejo's 34px badge, and keeps its place 5px above
             the sentence, also where Forgejo takes the padding off the first event of a review. */
          min-height: 48px;
          padding: 13px 0 8px 23px;
          > .badge {
            position: absolute;
            inset-inline-start: -17px;
            width: 32px;
            height: 32px;
            margin: -5px 0 0;
          }
          > a.avatar > img.ui.avatar {
            width: 16px;
            height: 16px;
            margin-inline-end: 4px;
          }
          /* On the baseline, not Forgejo's middle, which makes every line taller than 21px. */
          > .text {
            line-height: 21px;
            vertical-align: baseline;
          }
          /* 批准时间的头像: a review's 40px avatar, which Forgejo moves down beside the review's comment, stays level with
             that comment's header, 4px above its centre as before. */
          .timeline-avatar {
            top: 4px;
          }
          /* bot 标签 */
          > .text.grey.muted-links .ui.basic.label {
            ${botLabelStyle}
          }
          /* A title change: GitHub strikes the old title through and sets both titles in the sentence's weight, where
             Forgejo's translation (and the theme's GitHub wording, which reuses its markup) puts them in <b>. Forgejo's
             markup tells this event apart only by its pencil badge. */
          &:has(> .badge > .octicon-pencil) > .text b {
            font-weight: inherit;
          }
          /* A milestone or project: GitHub links it in the sentence's weight and underlines the link, where Forgejo's
             translations put it in <b>. People stay bold, as on GitHub, so only these badges' events change. */
          &:has(> .badge > :is(.octicon-milestone, .octicon-project)) > .text b {
            font-weight: inherit;
            a {
              text-decoration: underline;
            }
          }
          /* A deleted branch, a changed target branch or an issue's reference: GitHub's ref pill (.commit-ref) for every
             name Forgejo's translations put in <b>. Forgejo's markup tells these events apart from others only by the
             branch badge. A changed reference keeps its strike-through. */
          &:has(> .badge > .octicon-git-branch) > .text b {
            display: inline-block;
            padding: 0 4px;
            border-radius: ${otherThemeVars.border.radius};
            background-color: ${themeVars.github.bgColor.accent.muted};
            color: ${themeVars.color.text.light.num1};
            font: 0.85em/1.8 var(--fonts-monospace);
            white-space: nowrap;
          }
          .badge {
            border: 2px solid ${themeVars.color.body};
          }
          /* 仅匹配只有 badge */
          [class="badge"] {
            background-color: ${themeVars.github.control.bgColor.rest};
            svg {
              color: ${themeVars.color.text.light.num1};
            }
          }
        }
        /* 提交 */
        &.commits-list {
          /* 每个提交之间的间隔 */
          .flex-text-block {
            padding-top: 4px;
          }
          .badge svg {
            color: ${themeVars.color.text.light.num1};
          }
          /* 仅覆盖左侧 commit 不覆盖右侧 SHA */
          a.muted {
            font-size: 12px;
            color: ${themeVars.color.text.light.num1};
            text-decoration-line: underline;
            &:hover {
              color: ${themeVars.color.primary.self};
            }
          }
        }
      }
    }
  }
`;

export default cssCombine(timeline);
