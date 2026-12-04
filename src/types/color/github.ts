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

export const github = {
  avatar: {
    /** 头像的背景颜色 */
    bgColor: null,
    /** 头像的边框颜色 */
    borderColor: null,
  },
  /** 用于 color 属性的颜色 */
  fgColor: {
    /** 强调色
     * @actions `actionViewRight` 右侧日志标题颜色
     * @issue `prBranch` 分支名称文本颜色
     * @repo `repoTopic` 仓库主题标签文本颜色
     * @actions `actions` 分支标签按钮文本颜色
     * @actions `actionViewHeader` 分支标签按钮文本颜色
     * @issue `issueList` 列表行标题的悬停颜色
     */
    accent: null,
    /** 成功的文本颜色
     * @issue `button` 重新开启按钮文本颜色
     * @label `label` 绿色标签的文本颜色
     * @pages `commit.css` text of the commit list's "Verified" signature pill
     */
    success: null,
    /** 完成的文本颜色
     * @issue `button` 关闭工单按钮文本颜色
     * @svg `issueClosed` 工单已关闭图标颜色
     */
    done: null,
    /** Attention text
     * @components `common/status-icon` the checks spinner of a pending state
     */
    attention: null,
    /** 特别强调的文本颜色
     * @input `checkBoxAndRadio` 复选框和单选框的文本颜色
     * @button `baseButton` the inner ring of a focused primary button
     */
    onEmphasis: null,
    /** Disabled text
     * @issue `issueList` a filter or bulk action of the issue list's bar that has nothing to choose
     * @pages `pull-review` the label of a review type the author cannot choose
     */
    disabled: null,
  },
  /** 用于 background 属性的颜色 */
  bgColor: {
    accent: {
      /** 强调色
       * @diff 折叠/展开按钮的悬停颜色
       * @navbar `navbarRight` 头像管理员标识背景颜色
       * @dropdown `dropdown` emoji 的悬停背景色
       * @menu `paginationMenu` 分页菜单的激活背景色
       */
      emphasis: null,
      /** 暗淡的背景颜色
       * @issue `prBranch` 分支名称背景颜色
       * @issue `issue_timeline.ts` timeline events' branch and reference pills
       * @repo `repoTopic` 仓库主题标签背景颜色
       * @actions `actions` 分支标签按钮背景颜色
       * @actions `actionViewHeader` 分支标签按钮背景颜色
       * @notification `notification` 通知列表悬停时的背景颜色
       */
      muted: null,
    },
    success: {
      /** 成功的背景颜色
       * @issue `babel` 重新开启图标背景颜色
       * @issue `prMerge` 合并提交的图标背景色
       * @components `common/progress` GitHub 进度条的填充色
       */
      emphasis: null,
      /** Muted success background
       * @components `common/status-icon` ring around the glyph of a success state
       */
      muted: null,
    },
    attention: {
      /** 注意的背景颜色
       * @issue `prMerge` 头像颜色
       */
      emphasis: null,
      /** Muted attention background
       * @components `common/status-icon` ring around the glyph of a attention state
       */
      muted: null,
    },
    danger: {
      /** 危险的背景颜色
       * @issue `prMerge` 头像颜色
       */
      emphasis: null,
      /** Muted danger background
       * @components `common/status-icon` ring around the glyph of a danger state
       */
      muted: null,
    },
    done: {
      /** 完成的背景颜色
       * @issue `babel` 工单已关闭图标背景颜色
       * @issue `prMerge` 头像颜色
       * @components `common/progress` GitHub 进度环的颜色
       */
      emphasis: null,
      /** Muted done background
       * @components `common/status-icon` ring around the glyph of a done state
       */
      muted: null,
    },
    neutral: {
      /** 中性的背景颜色
       * @action_summary `summaryView` 节点上的端口的填充色
       */
      emphasis: null,
      /** Muted neutral background
       * @pages `pull-review.css` fill of an unavailable bar in the pull request overview
       * @components `common/status-icon` ring around the glyph of a neutral state
       */
      muted: null,
    },
  },
  borderColor: {
    accent: {
      /** 强调色
       * @input `input` 输入框被选中时的边框颜色
       * @clone `clone` 克隆地址框被选中时的边框颜色
       * @issue `comment` 评论框被选中时的边框颜色
       * @actions `actionViewLeft` 左侧子作业激活伪元素颜色
       * @menu `verticalMenu` 垂直菜单项激活时左侧的伪元素颜色
       * @dropdown `selectionDropdown` 选择输入框的内部边框颜色
       * @notification `notification` 通知列表悬停时的左边框颜色
       * @pages `releases.css` 发行版目录当前项左侧的指示条颜色
       * @issue `reactions` 自己的表情回应的边框颜色
       * @issue_comment `commentMenu` focus ring of the comment menu's trigger and rows
       * @components `common/button` focus ring of an icon button
       * @issue `issueList` focus ring of the filter bar's controls
       * @components `common/overflow` focus ring of a row in the "⋯" menu
       * @button `baseButton` the keyboard focus ring of every button
       */
      emphasis: null,
    },
    attention: {
      /** 注意的边框颜色
       * @label `label` 黄色/橙色标签的边框色
       * @pages `commit.css` border of the commit list's untrusted signature pill
       */
      emphasis: null,
    },
    success: {
      /** 成功的边框颜色
       * @label `label` 绿色标签的边框色
       * @pages `commit.css` border of the commit list's "Verified" signature pill
       */
      emphasis: null,
    },
    done: {
      /** 完成的边框颜色
       * @label `label` 红色/紫色标签的边框色
       */
      emphasis: null,
    },
    /** 强调边框颜色
     * @input `checkBoxAndRadio` 复选框和单选框的边框颜色
     * @pages `releases.css` the slanted separator of a single release's breadcrumb
     */
    emphasis: null,
  },
  button: {
    /** 普通按钮 */
    default: {
      bgColor: {
        /** 静止色
         * @button `baseButton` 默认按钮激活颜色
         * @issue `reactions` 添加表情回应按钮的按下颜色
         */
        active: null,
        /** Disabled background
         * @pages `pull-review.css` the overview's disabled merge button
         * @button `disabledButton` a disabled default, basic, icon or danger button
         */
        disabled: null,
      },
      fgColor: {
        /** Disabled text
         * @pages `pull-review.css` the overview's disabled merge button
         * @button `disabledButton` a disabled default, basic or icon button
         */
        disabled: null,
      },
      borderColor: {
        /** Disabled border
         * @pages `pull-review.css` the overview's disabled merge button
         * @button `disabledButton` a disabled default, basic, icon or danger button
         */
        disabled: null,
      },
    },
    /** 主色调按钮 */
    primary: {
      fgColor: {
        /** 静止色
         * @button `primaryStyle` `primaryHoverStyle` 按钮文本颜色
         * @setting `tinyHoverStyle` 按钮的悬停文本颜色
         */
        rest: null,
        /** Disabled text
         * @button `disabledButton` a disabled primary button
         */
        disabled: null,
      },
      bgColor: {
        /** 静止色
         * @button `primaryStyle` 按钮颜色
         */
        rest: null,
        /** 悬停色
         * @button `primaryHoverStyle` 按钮悬停颜色
         * @setting `tinyHoverStyle` 按钮的悬停背景颜色
         */
        hover: null,
        /** 激活色
         * @button `baseButton` primary button 点击时的颜色
         */
        active: null,
        /** Disabled background
         * @button `disabledButton` a disabled primary button
         */
        disabled: null,
      },
      borderColor: {
        /** 静止色
         * @button `primaryStyle` 按钮边框颜色
         */
        rest: null,
        /** 悬停色
         * @button `primaryHoverStyle` 按钮悬停边框颜色
         * @setting `tinyHoverStyle` 按钮的悬停边框颜色
         */
        hover: null,
        /** Disabled border
         * @button `disabledButton` a disabled primary button
         */
        disabled: null,
      },
      shadow: {
        /** Inset shadow while pressed or while its menu is open
         * @pages `pull-review.css` the overview's merge button and caret
         */
        selected: null,
      },
    },
    danger: {
      fgColor: {
        /** 静止色
         * @button `redButton` 红色按钮文本颜色
         */
        rest: null,
        /** 悬停色
         * @button `redButton` 红色按钮悬停文本颜色
         */
        hover: null,
        /** Disabled text
         * @button `disabledButton` a disabled danger button
         */
        disabled: null,
      },
      bgColor: {
        /** 静止色
         * @button `redButton` 红色按钮颜色
         */
        rest: null,
        /** 悬停色
         * @button `redButton` 红色按钮悬停颜色
         */
        hover: null,
        /** 激活色
         * @button `redButton` 红色按钮点击时的颜色
         */
        active: null,
        /** Disabled background
         * @button `disabledButton` a disabled danger button
         */
        disabled: null,
      },
      borderColor: {
        /** 悬停色
         * @button `redButton` 红色按钮悬停边框颜色
         */
        hover: null,
      },
      shadow: {
        /** Inset shadow while pressed
         * @button `redButton` a pressed danger button
         */
        selected: null,
      },
    },
    star: {
      /** 已标星的星星颜色 */
      iconColor: null,
    },
    invisible: {
      iconColor: {
        /** 静止色
         * @templates view_content.ts & view_list.ts 专用图标色(基本是 soft-dark 主题专用色)
         */
        rest: null,
      },
    },
  },
  control: {
    bgColor: {
      /** 背景色
       * @issue `timeline` 时间线标签背景色
       */
      rest: null,
      /** Disabled control
       * @pages `pull-review` the radio of a review type the author cannot choose
       */
      disabled: null,
    },
    borderColor: {
      /** Disabled control border
       * @pages `pull-review` the radio of a review type the author cannot choose
       */
      disabled: null,
    },
    transparent: {
      bgColor: {
        /** 悬停色
         * @clone `clone` 克隆按钮下按钮组和面板操作列表的悬停背景颜色
         * @input `inputAction` 输入框动作按钮的悬停背景颜色
         * @dropdown `dropdown` 下拉框子项的悬停背景颜色
         * @menu `verticalMenu` 垂直菜单项的悬停背景颜色
         * @menu `menu` 菜单项的悬停背景颜色
         * @menu `secondaryMenu` 二级菜单按钮的悬停背景颜色
         * @repo `repoHeader` 仓库标题的悬停背景颜色
         * @commit `commit` 提交信息的 Action 按钮的悬停背景颜色
         * @filelist `repoFiles` README 栏的按钮的悬停背景颜色
         * @issue_sidebar `issueSidebar` 操作按钮的悬停背景颜色
         * @issue_comment `commentMenu` hover background of the comment menu's trigger and rows
         * @issue `issueList` 头部菜单左侧开启关闭菜单的悬停背景颜色, hover background of a bulk action
         * @dashboard `dashboard` 仓库列表项目的悬停背景颜色
         * @notification `notification` 通知列表的按钮悬停背景颜色
         * @actions `actions` 列表页运行信息的三点操作按钮悬停背景颜色
         * @button `commitBodyToggle` hover background of the commit message toggle
         */
        hover: null,
        /** 激活色
         * @clone `clone` 克隆按钮下按钮组和面板操作列表的激活背景颜色
         * @dropdown `dropdown` 下拉框子项的激活背景颜色
         * @menu `verticalMenu` 垂直菜单项的激活背景颜色
         * @issue_sidebar `issueSidebar` 操作按钮的激活背景颜色
         * @issue_comment `commentMenu` background of the comment menu's trigger while pressed or open, and of a pressed row
         * @button `commitBodyToggle` background of the commit message toggle while pressed or open
         * @issue `issueList` background of a bulk action while pressed
         */
        active: null,
      },
      borderColor: {
        /** 激活色, 默认 #0000, 高对比度专属色
         * @dropdown `dropdown` 下拉框子项悬停时的边框色
         * @sha_label `shaLabel` 提交 SHA 标签悬停时的边框色
         * @commit `commit` 提交信息的 Action 按钮的悬停边框色
         * @repo_files `fileSearch` 文件搜索框子项的悬停边框色 `repoFiles` README 右侧操作悬停边框色
         * @clone `clone` 克隆按钮和面板操作列表的悬停边框色
         * @templates @commit_sign_badge `commitSignBadge` SHA 标签悬停时的边框色
         * @templates @commits_list `commitsList` 提交操作按钮悬停时的边框色
         * @templates @view_list `repoFileLastCommit` 提交历史按钮悬停时的边框色
         */
        active: null,
      },
    },
    danger: {
      fgColor: {
        /** Hover text
         * @pages `issue-list.css` the bulk delete action in the "⋯" menu, hovered or pressed
         */
        hover: null,
      },
      bgColor: {
        /** Hover background
         * @pages `issue-list.css` the bulk delete action in the "⋯" menu, hovered
         */
        hover: null,
        /** 激活色
         * @repo_file_view `repoFileView` 菜单删除操作项激活颜色
         * @issue_comment `commentMenu` 菜单删除操作项激活颜色
         * @pages `issue-list.css` the bulk delete action in the "⋯" menu, pressed
         */
        active: null,
      },
    },
  },
  controlTrack: {
    bgColor: {
      /** 背景色
       * @compact_menu `smallCompactMenu` 背景色
       */
      rest: null,
    },
    borderColor: {
      /** Segmented control track border
       * @components `common/density` border of the list density toggle
       */
      rest: null,
    },
  },
  controlKnob: {
    bgColor: {
      /** 背景色
       * @compact_menu `smallCompactMenu` 激活项背景色
       */
      rest: null,
    },
    borderColor: {
      /** Segmented control knob border
       * @components `common/density` border of the list density toggle's selected button
       */
      rest: null,
    },
  },
  shadow: {
    floating: {
      /** 悬浮阴影
       * @tippy `tippyBox` 悬浮框阴影
       * @dropdown `dropdown` 下拉框阴影
       * @dashboard `dashboard` 仓库/组织切换按钮和列表边框和阴影
       * @heatmap `heatmap` 热力图阴影
       * @heatmap `activity` 动态活动阴影
       * @components `common/search` 搜索语法菜单阴影
       * @pages `projects.css` 项目侧边面板阴影
       * @public `navbar-drawer.css` 导航抽屉阴影 `repo-mirror.css` 镜像信息浮层阴影
       */
      small: null,
    },
    /** 内嵌阴影
     * @input `input` 输入框阴影
     * @components `common/form` 表单输入框和选择框阴影
     */
    inset: null,
    resting: {
      /** 静止阴影
       * @button `primaryStyle` 主色调按钮阴影
       * @button `redButton` 红色按钮悬浮阴影
       * @setting `button` 红色按钮阴影
       */
      small: null,
      /** 中等阴影
       * @workflow_summary `summaryView` 节点悬浮时的阴影
       */
      medium: null,
    },
  },
  underlineNav: {
    borderColor: {
      /** 下划线导航栏的边框颜色
       * @clone `clone` 按钮组的按钮下划线颜色
       * @menu `secondaryMenu` 二级菜单按钮的下划线颜色
       * @filelist `repoFiles` README 栏的左边按钮下划线颜色
       */
      active: null,
    },
  },
  /** 热力图 */
  contribution: {
    default: {
      /** 热力图方块的颜色 */
      bgColor: {
        num0: null,
        num1: null,
        num2: null,
        num3: null,
        num4: null,
      },
      /** 热力图方块的内边框颜色 */
      borderColor: {
        num0: null,
        num1: null,
        num2: null,
        num3: null,
        num4: null,
      },
    },
  },
  /** 工作流流程图节点背景色
   * @workflow_summary `summaryView` 节点背景色
   */
  workflowCardBg: "github-workflow-card-bg",
  counter: {
    /** 标签的边框色, 默认为 #0000, 高对比度专属颜色
     * @label `label` 标签的边框色
     * @dashboard `dashboard` 仓库/组织列表标签的边框色
     */
    borderColor: null,
  },
  progressBar: {
    track: {
      /** 进度条轨道背景色, 默认为 #0000, 高对比度专属颜色
       * @repo_sidebar `repoSidebarBottom` 语言统计条的背景色
       * @components `common/progress` GitHub 进度条的轨道色
       */
      bgColor: null,
      /** 进度条轨道边框色, 默认为 #0000, 高对比度专属颜色
       * @repo_sidebar `repoSidebarBottom` 语言统计条的边框色
       */
      borderColor: null,
    },
  },
  topicTag: {
    /** 主题标签的边框色, 默认为 #0000, 高对比度专属颜色
     * @repo `repoTopic` 仓库标签的边框色
     */
    borderColor: null,
  },
  /** 主题额外的 GitHub 颜色 */
  themeExtra: {
    button: {
      /** 主色调按钮 */
      primary: {
        fgColor: {
          /** 强调色
           * @setting `tinyStyle` 按钮的文本颜色
           */
          accent: null,
        },
      },
    },
    contribution: {
      default: {
        /** 热力图方块的颜色 */
        bgColor: {
          /** Gitea 比 GitHub 多出一阶的颜色 */
          num5: null,
        },
        /** 热力图方块的内边框颜色 */
        borderColor: {
          /** Gitea 比 GitHub 多出一阶的颜色
           * @example 目前均取 num0 的值
           */
          num5: null,
        },
      },
    },
  },
};
