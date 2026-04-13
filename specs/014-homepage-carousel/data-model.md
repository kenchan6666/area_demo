# Data Model: 公开主页（首页）

**Branch**: `014-homepage-carousel` | **Date**: 2026-04-10  
**Note**: 首页为纯静态展示层，无后端持久化数据。所有实体均为前端内容数据结构，定义在 `homeContent.ts` 中以 TypeScript 类型约束。

---

## 实体定义

### 1. `Slide` — 轮播图幻灯片

```typescript
interface Slide {
  id: string                // 唯一标识符，用于 React key
  headline: string          // 主标题（建议 ≤ 20 字）
  subline: string           // 副标题/简短描述（建议 ≤ 40 字）
  backgroundImage?: string  // 背景图 URL（可选，无则使用渐变背景色）
  backgroundColor?: string  // 背景色（CSS 颜色值，backgroundImage 优先）
  cta: {
    label: string           // 按钮文字
    href: string            // 跳转路径（'/login' 或 '/dashboard'）
  }
}
```

**验证规则**:
- `slides` 数组长度：1–6 项（为 1 时不显示切换控件）
- `headline` 不得为空
- `cta.href` 必须以 `/` 开头（站内路由）

**状态转换**:
```
slides[0] (初始激活)
    ↓ 5s 自动播放 / 手动点击箭头或圆点
slides[n % slides.length] (循环)
    ← hover 暂停自动播放
    → 离开 hover 后 5s 恢复
```

---

### 2. `PainPoint` — 痛点项

```typescript
interface PainPoint {
  id: string
  icon: string       // SVG 图标字符串或图标名称
  title: string      // 痛点标题（≤ 15 字）
  description: string // 简短描述（≤ 60 字）
}
```

**默认数据**（预填充，产品团队可替换）:

| id | title | 代表场景 |
|----|-------|----------|
| `pain-1` | 报价耗时费力 | 手工列项、计算繁琐 |
| `pain-2` | 漏项频发超预算 | 装修途中追加费用 |
| `pain-3` | 沟通不透明 | 承包商与业主信息不对称 |
| `pain-4` | 修改成本高 | 报价修改牵一发动全身 |

---

### 3. `FeatureCard` — 产品功能点

```typescript
interface FeatureCard {
  id: string
  icon: string        // SVG 图标字符串
  title: string       // 功能标题（≤ 12 字）
  description: string // 功能描述（≤ 60 字）
  highlight?: boolean // 是否高亮（视觉突出某个核心功能）
}
```

**默认数据**（预填充）:

| id | title |
|----|-------|
| `feat-1` | 智能报价生成 |
| `feat-2` | 实时预算追踪 |
| `feat-3` | 多方协作可见 |
| `feat-4` | 合同与进度管理 |

---

### 4. `BenefitStat` — 好处/数据指标

```typescript
interface BenefitStat {
  id: string
  value: number       // 数字目标值（计数动画终点）
  unit: string        // 单位（如 '%'、'x'、'小时'）
  label: string       // 指标说明（≤ 20 字）
  prefix?: string     // 前缀（如 '节省'、'提升'）
}
```

**默认数据**:

| id | 显示效果 | 说明 |
|----|----------|------|
| `stat-1` | 节省 **60%** 报价时间 | 对比传统手工报价 |
| `stat-2` | 预算误差降低 **3x** | 减少漏项与追加 |
| `stat-3` | **500+** 项目使用中 | 用户规模（占位数据） |

---

### 5. `ComparisonRow` — 对比维度行

```typescript
interface ComparisonRow {
  id: string
  dimension: string      // 对比维度名称（≤ 10 字）
  traditional: {
    label: string        // 传统方式描述（≤ 30 字）
    sentiment: 'negative' | 'neutral'
  }
  modern: {
    label: string        // 工具方式描述（≤ 30 字）
    sentiment: 'positive'
  }
}
```

**默认数据**（至少 4 行）:

| dimension | 传统方式 | 工程寶 |
|-----------|----------|--------|
| 报价速度 | 手工逐项计算，数天 | 自动生成，分钟级 |
| 预算准确性 | 容易漏项，误差大 | 系统校验，误差可控 |
| 修改灵活性 | 改动牵一发动全身 | 一键更新，实时同步 |
| 沟通透明度 | 各方信息不对称 | 全程可见，记录留存 |

---

### 6. `NavItem` — 导航项

```typescript
interface NavItem {
  label: string       // 显示文字
  href: string        // 锚点（'#features'）或路由（'/login'）
  variant?: 'link' | 'button-ghost' | 'button-primary'
}
```

**导航结构**:
```
[Logo: 工程寶]  [功能介绍] [痛点] [对比] [价格(暂隐)] ... [登录] [免费试用 →]
```

---

### 7. `HomePageContent` — 顶层内容聚合

```typescript
interface HomePageContent {
  slides: Slide[]
  painPoints: PainPoint[]
  features: FeatureCard[]
  benefits: BenefitStat[]
  comparisons: ComparisonRow[]
  nav: NavItem[]
  footer: {
    copyright: string
    links: Array<{ label: string; href: string }>
    socials: Array<{ platform: string; href: string; icon: string }>
  }
}
```

---

## 组件状态（UI State，非持久化）

| 状态 | 类型 | 所在组件 | 说明 |
|------|------|----------|------|
| `activeSlide` | `number` | `HeroCarousel` | 当前激活幻灯片 index |
| `isAutoPlaying` | `boolean` | `HeroCarousel` | 是否自动播放中 |
| `isNavScrolled` | `boolean` | `HomepageNav` | 是否滚动超过首屏（控制导航栏背景）|
| `isMobileMenuOpen` | `boolean` | `HomepageNav` | 移动端汉堡菜单是否展开 |
| `hasRevealed` | `Set<string>` | 各 Section | 已触发 scroll reveal 的元素 ID 集合 |
| `countStarted` | `boolean` | `BenefitsSection` | 数字计数动画是否已启动 |

---

## 状态转换图

```
HomepageNav:
  isNavScrolled: false ──scrollY > window.innerHeight──→ true

HeroCarousel:
  isAutoPlaying: true ──hover──→ false ──mouseleave(5s)──→ true
                       ──manual click──→ false ──5s idle──→ true

BenefitsSection:
  countStarted: false ──intersect──→ true (不可逆，动画只触发一次)
```
