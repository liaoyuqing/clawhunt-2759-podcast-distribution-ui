import type { DistributionCell, DistributionStatus, Episode, FeedLink } from '../types';

/** mock 接口的数据基准时间：所有「超过 N 天」的判断都以它为准，保证演示与测试可复现 */
export const MOCK_SERVER_TIME = '2026-12-13T10:00:00+08:00';

export const MOCK_FEEDS: FeedLink[] = [
  { id: 'industry-salon', show: '产业会客厅', url: 'https://feed.spaceshow.fm/shows/industry-salon.xml', updatedAt: '2026-12-12T18:00:00+08:00' },
  { id: 'member-stories', show: '会员故事', url: 'https://feed.spaceshow.fm/shows/member-stories.xml', updatedAt: '2026-12-11T18:00:00+08:00' },
  { id: 'monthly-roundtable', show: '月度圆桌', url: 'https://feed.spaceshow.fm/shows/monthly-roundtable.xml', updatedAt: '2026-12-05T18:00:00+08:00' },
];

function cell(
  status: DistributionStatus,
  externalUrl: string | null,
  note: string,
  submittedAt: string | null,
  updatedAt: string,
): DistributionCell {
  return { status, externalUrl, note, submittedAt, updatedAt };
}

/** 10 期虚构节目，40 个分发单元覆盖全部 6 种分发状态 */
export const MOCK_EPISODES: Episode[] = [
  {
    id: 'ep-101',
    title: '第 18 期｜从场地运营到产业路由：会员空间的三次转身',
    status: 'published',
    publishedAt: '2026-12-09T08:30:00+08:00',
    guest: '园区运营负责人（虚构访客）',
    durationMinutes: 42,
    distributions: {
      xiaoyuzhou: cell('live', 'https://www.xiaoyuzhoufm.com/episode/industry-salon-18', '', '2026-12-09T09:10:00+08:00', '2026-12-09T09:10:00+08:00'),
      ximalaya: cell('live', 'https://www.ximalaya.com/sound/industry-salon-18', '平台标签已按栏目统一', '2026-12-09T09:20:00+08:00', '2026-12-10T11:00:00+08:00'),
      apple: cell('live', 'https://podcasts.apple.com/cn/podcast/industry-salon/id1749035221?i=1000673120', '', '2026-12-10T10:00:00+08:00', '2026-12-10T10:00:00+08:00'),
      other: cell('submitted', null, '已提交 Spotify，等待审核回执', '2026-11-20T09:00:00+08:00', '2026-11-20T09:00:00+08:00'),
    },
  },
  {
    id: 'ep-102',
    title: '第 17 期｜商机流转表怎么用：一次真实的资源对接复盘',
    status: 'published',
    publishedAt: '2026-12-02T08:30:00+08:00',
    guest: '招商业务员与会员企业采购负责人（虚构访客）',
    durationMinutes: 38,
    distributions: {
      xiaoyuzhou: cell('live', 'https://www.xiaoyuzhoufm.com/episode/industry-salon-17', '', '2026-12-02T09:00:00+08:00', '2026-12-02T09:00:00+08:00'),
      ximalaya: cell('pending_takedown', 'https://www.ximalaya.com/sound/industry-salon-17', '平台方通知涉及背景音乐版权复核，需在 12 月 18 日前下架后重新上传', '2026-12-02T09:15:00+08:00', '2026-12-12T09:30:00+08:00'),
      apple: cell('live', 'https://podcasts.apple.com/cn/podcast/industry-salon/id1749035221?i=1000673018', '', '2026-12-03T10:20:00+08:00', '2026-12-03T10:20:00+08:00'),
      other: cell('rejected', null, '音频码率 96kbps 不满足平台 128kbps 要求，需重新导出', '2026-12-03T11:00:00+08:00', '2026-12-05T15:40:00+08:00'),
    },
  },
  {
    id: 'ep-103',
    title: '第 16 期｜招商业务员的 30 天：把线索变成会员',
    status: 'published',
    publishedAt: '2026-11-25T08:30:00+08:00',
    guest: '招商团队负责人（虚构访客）',
    durationMinutes: 45,
    distributions: {
      xiaoyuzhou: cell('submitted', null, '11 月 25 日提交，仍在排队审核', '2026-11-25T14:30:00+08:00', '2026-11-25T14:30:00+08:00'),
      ximalaya: cell('live', 'https://www.ximalaya.com/sound/industry-salon-16', '', '2026-11-25T15:00:00+08:00', '2026-11-26T09:00:00+08:00'),
      apple: cell('live', 'https://podcasts.apple.com/cn/podcast/industry-salon/id1749035221?i=1000672901', '', '2026-11-26T10:00:00+08:00', '2026-11-26T10:00:00+08:00'),
      other: cell('not_submitted', null, '', null, '2026-11-25T14:30:00+08:00'),
    },
  },
  {
    id: 'ep-104',
    title: '第 15 期｜知识库与 SOP：把老师傅的经验写下来',
    status: 'published',
    publishedAt: '2026-11-18T08:30:00+08:00',
    guest: '会员企业生产负责人（虚构访客）',
    durationMinutes: 51,
    distributions: {
      xiaoyuzhou: cell('rejected', null, '封面图尺寸不是 3000×3000，需按平台规范重做', '2026-11-18T09:00:00+08:00', '2026-11-20T09:00:00+08:00'),
      ximalaya: cell('submitted', null, '11 月 10 日提交后平台未回执，需人工跟进', '2026-11-10T10:00:00+08:00', '2026-11-10T10:00:00+08:00'),
      apple: cell('live', 'https://podcasts.apple.com/cn/podcast/industry-salon/id1749035221?i=1000672788', '', '2026-11-19T10:00:00+08:00', '2026-11-19T10:00:00+08:00'),
      other: cell('taken_down', null, '11 月 30 日按栏目调整从 Spotify 下架，保留历史播放数据', '2026-11-01T09:00:00+08:00', '2026-11-30T17:20:00+08:00'),
    },
  },
  {
    id: 'ep-105',
    title: '第 14 期｜会员数据中台：一张表看清 100 家会员企业',
    status: 'published',
    publishedAt: '2026-11-11T08:30:00+08:00',
    guest: '数据中台产品负责人（虚构访客）',
    durationMinutes: 47,
    distributions: {
      xiaoyuzhou: cell('live', 'https://www.xiaoyuzhoufm.com/episode/industry-salon-14', '', '2026-11-11T09:00:00+08:00', '2026-11-11T09:00:00+08:00'),
      ximalaya: cell('live', 'https://www.ximalaya.com/sound/industry-salon-14', '', '2026-11-11T09:20:00+08:00', '2026-11-12T09:20:00+08:00'),
      apple: cell('pending_takedown', 'https://podcasts.apple.com/cn/podcast/industry-salon/id1749035221?i=1000672644', '节目简介出现已变更的会员权益描述，需下架改文案后重提', '2026-11-12T10:00:00+08:00', '2026-12-12T14:10:00+08:00'),
      other: cell('live', 'https://open.spotify.com/episode/industry-salon-14', '', '2026-11-12T11:00:00+08:00', '2026-11-12T11:00:00+08:00'),
    },
  },
  {
    id: 'ep-106',
    title: '第 13 期｜产业园的二次招商：存量空间怎么盘活',
    status: 'published',
    publishedAt: '2026-11-04T08:30:00+08:00',
    guest: '产业园区招商负责人（虚构访客）',
    durationMinutes: 40,
    distributions: {
      xiaoyuzhou: cell('submitted', null, '11 月 4 日提交，平台审核未回执', '2026-11-04T09:40:00+08:00', '2026-11-04T09:40:00+08:00'),
      ximalaya: cell('not_submitted', null, '', null, '2026-11-04T09:40:00+08:00'),
      apple: cell('live', 'https://podcasts.apple.com/cn/podcast/industry-salon/id1749035221?i=1000672510', '', '2026-11-05T10:00:00+08:00', '2026-11-05T10:00:00+08:00'),
      other: cell('not_submitted', null, '', null, '2026-11-04T09:40:00+08:00'),
    },
  },
  {
    id: 'ep-107',
    title: '第 12 期｜小程序会员端上线前后：三个月的取舍',
    status: 'published',
    publishedAt: '2026-10-28T08:30:00+08:00',
    guest: '会员端产品与运营负责人（虚构访客）',
    durationMinutes: 44,
    distributions: {
      xiaoyuzhou: cell('live', 'https://www.xiaoyuzhoufm.com/episode/industry-salon-12', '', '2026-10-28T09:00:00+08:00', '2026-10-28T09:00:00+08:00'),
      ximalaya: cell('live', 'https://www.ximalaya.com/sound/industry-salon-12', '', '2026-10-28T09:10:00+08:00', '2026-10-28T09:10:00+08:00'),
      apple: cell('live', 'https://podcasts.apple.com/cn/podcast/industry-salon/id1749035221?i=1000672402', '', '2026-10-29T10:00:00+08:00', '2026-10-29T10:00:00+08:00'),
      other: cell('live', 'https://open.spotify.com/episode/industry-salon-12', '', '2026-10-29T11:00:00+08:00', '2026-10-29T11:00:00+08:00'),
    },
  },
  {
    id: 'ep-108',
    title: '第 19 期｜年度合同里的三个坑：法务视角的会员协议',
    status: 'scheduled',
    publishedAt: '2026-12-16T08:30:00+08:00',
    guest: '会员企业法务负责人（虚构访客）',
    durationMinutes: 36,
    distributions: {
      xiaoyuzhou: cell('not_submitted', null, '', null, '2026-12-12T10:00:00+08:00'),
      ximalaya: cell('submitted', null, '12 月 11 日提交预审，待上线后同步节目状态', '2026-12-11T16:20:00+08:00', '2026-12-11T16:20:00+08:00'),
      apple: cell('not_submitted', null, '', null, '2026-12-12T10:00:00+08:00'),
      other: cell('not_submitted', null, '', null, '2026-12-12T10:00:00+08:00'),
    },
  },
  {
    id: 'ep-109',
    title: '第 11 期｜AI 辅助工具的边界：哪些活不该交给模型',
    status: 'published',
    publishedAt: '2026-10-21T08:30:00+08:00',
    guest: '内部工具组负责人（虚构访客）',
    durationMinutes: 49,
    distributions: {
      xiaoyuzhou: cell('taken_down', null, '10 月 30 日按内容复核要求下架，等待重新剪辑', '2026-10-21T09:00:00+08:00', '2026-10-30T16:00:00+08:00'),
      ximalaya: cell('taken_down', null, '与第 11 期旧版本重复，已下架', '2026-10-21T09:10:00+08:00', '2026-10-30T16:10:00+08:00'),
      apple: cell('live', 'https://podcasts.apple.com/cn/podcast/industry-salon/id1749035221?i=1000672299', '', '2026-10-22T10:00:00+08:00', '2026-10-22T10:00:00+08:00'),
      other: cell('rejected', null, '第三方平台判定简介含未备案服务描述，需改写后重提', '2026-10-22T11:00:00+08:00', '2026-10-25T09:30:00+08:00'),
    },
  },
  {
    id: 'ep-110',
    title: '第 20 期｜会员活动日历：把一场沙龙做成一条内容线',
    status: 'draft',
    publishedAt: '2026-12-23T08:30:00+08:00',
    guest: '会员运营负责人（虚构访客）',
    durationMinutes: 33,
    distributions: {
      xiaoyuzhou: cell('not_submitted', null, '', null, '2026-12-12T17:00:00+08:00'),
      ximalaya: cell('not_submitted', null, '', null, '2026-12-12T17:00:00+08:00'),
      apple: cell('not_submitted', null, '', null, '2026-12-12T17:00:00+08:00'),
      other: cell('not_submitted', null, '', null, '2026-12-12T17:00:00+08:00'),
    },
  },
];
