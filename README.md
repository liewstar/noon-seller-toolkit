# Noon 卖家工具包（开放数据集 + 费用计算 + MCP Server，2026）

给在 Noon（中东电商平台，阿联酋、沙特站）开店的中国卖家和开发者：把 Noon 卖家帮助中心和公开类目接口的资料整理成**可直接下载、跑代码和接入 AI 助手（MCP）**的结构化数据与工具包。

- 费用表执行日期：2026-09-10；核对日期：2026-11-24
- 公开类目快照：2026-09-15（38 个一级大类、360+ 二级类目、6,783 个末级类目）
- 许可协议：代码 MIT、数据集 CC-BY 4.0（署名 [BetterNoon](https://betternoon.com) 即可免费使用）
- 本仓库不是 Noon 官方资料。平台规则和费用可能随时调整，上架和报价前请以 Noon 卖家后台为准。

## 在线免费工具（免注册）

不想跑代码，可以直接用网页版：

- [Noon 佣金与利润计算器](https://betternoon.com/tools/noon-profit-calculator/)：选站点和类目，填售价、包装尺寸和采购成本，算佣金、FBN 出库费、VAT、每件利润与建议售价
- [Noon 类目中文查询](https://betternoon.com/tools/noon-category-lookup/)：输入中文或英文商品名，查 Noon 6,783 个末级类目、是否必须填品牌、是否支持多规格
- [NGS 计费重量计算器](https://betternoon.com/tools/ngs-weight-calculator/)：估算体积重（长×宽×高÷5000）与计费重量
- [Noon 开放数据集与报错字典](https://betternoon.com/tools/noon-issue-checker/)：View issue 英文报错代码速查与中文排查步骤

## 仓库内容

| 文件 | 内容 |
| --- | --- |
| `data/noon-taxonomy-zh.json` | Noon 全部 6,783 个公开末级类目的中英文对照、是否必填品牌（`brandRequired`）、是否支持多规格（`hasVariants`），CC-BY 4.0 |
| `data/noon-referral-fees.json` | 阿联酋、沙特 22 个常用类目的佣金规则（含按价格分档的类目） |
| `data/noon-fbn-size-tiers.json` | FBN 出库费的尺寸档、包材重量和重量上限 |
| `data/noon-offer-issues.json` | 15 条常见 Noon View issue / NGS / FBN / NIS 报错代码、中文原因与排查步骤 |
| `src/noon-fees.ts` | 佣金、FBN 出库费、每件利润、目标利润率反推售价的计算函数，零依赖 |
| `mcp/server.mjs` | 零依赖标准 MCP Server（stdio），可直接接入 Claude Desktop / Cursor / Windsurf 等 AI 助手 |

## 接入 AI 助手（MCP Server）

需要 Node.js 22.18+（内置 TypeScript 支持，无需 `npm install`）。在 Claude Desktop 或 Cursor 的 MCP 配置里加入：

```json
{
  "mcpServers": {
    "noon-seller": {
      "command": "node",
      "args": ["/path/to/noon-seller-toolkit/mcp/server.mjs"]
    }
  }
}
```

接入后，AI 助手可直接调用 4 个本地工具：
1. `calculate_noon_profit`：计算阿联酋/沙特佣金、FBN 出库费、VAT 与利润
2. `lookup_noon_category`：按中英文查 Noon 6,783 个末级类目及品牌/变体要求
3. `calculate_ngs_weight`：计算 NGS 体积重与计费重量
4. `diagnose_noon_issue`：诊断 `Inactive SKU`、`Unable to list for International Sale` 等报错

## 直接在代码里调用费用函数

```js
import { FEE_CATEGORIES, referralFee, fbnOutboundFee, profit } from './src/noon-fees.ts';

const home = FEE_CATEGORIES.find(c => c.id === 'home');
referralFee(home.ae, 65);                       // 9.75 AED（家居类阿联酋 15%）
fbnOutboundFee('ae', [26, 8, 8], 0.4, 65);      // 标准包裹，计费 0.5 kg，9.5 AED

profit({
  market: 'ae', price: 65, category: home, fulfillmentFee: 9.5,
  costCny: 20, freightCny: 6, otherCny: 2,
  cnyPerUnit: 3.6725 / 7.1,
  feeVat: true,
}).profit;
```

## Noon 实操指南索引

- [Noon 佣金和费用明细（2026）](https://betternoon.com/guides/noon-fees/)
- [Noon 三种履约模式：NGS、FBP、FBN 怎么选](https://betternoon.com/guides/noon-fulfillment-modes/)
- [Noon View issue 是什么意思？报错代码与解决办法](https://betternoon.com/guides/noon-offer-issues/)
- [Noon FBN 入仓指南与约仓流程](https://betternoon.com/guides/noon-fbn-guide/)
- [Noon HS 编码怎么填](https://betternoon.com/guides/noon-hs-code/)
- [Noon 卖家后台入口与中文导航](https://betternoon.com/guides/noon-seller-center/)

---

维护方：[BetterNoon](https://betternoon.com)（面向中国卖家的 Noon 上架、翻译与 FBN 约仓工具，独立第三方产品，非 Noon 官方）。
