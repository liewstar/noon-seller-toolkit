# Noon 卖家工具包：佣金表、FBN 出库费计算和上架约仓要点（2026）

给在 Noon（中东电商平台，阿联酋、沙特站）开店的中国卖家：把 Noon 卖家帮助中心里分散的费用表整理成可以直接用的数据和代码，并附上常用操作的中文说明。

- 费用表执行日期：2026-09-10；核对日期：2026-11-24
- 数据来源：[Noon Seller Help Center](https://helpcenter.noon.partners/en)（英文），每一项都在下方列出原页面
- 本仓库不是 Noon 官方资料。费用经常调整，上架和报价前请以 Noon 官方页面为准

## 在线免费工具

不想跑代码，可以直接用网页版：

- [Noon 佣金与利润计算器](https://betternoon.com/tools/noon-profit-calculator/)：选站点和类目，填售价、包装尺寸和采购成本，算佣金、FBN 出库费、VAT、每件利润和达到目标利润率的建议售价
- [Noon 类目中文查询](https://betternoon.com/tools/noon-category-lookup/)：输入中文商品名，查 Noon 末级类目、是否必须填品牌、是否支持多规格
- [NGS 计费重量计算器](https://betternoon.com/tools/ngs-weight-calculator/)：估算体积重和计费重量

## 仓库内容

| 文件 | 内容 |
| --- | --- |
| `data/noon-referral-fees.json` | 阿联酋、沙特 22 个常用类目的佣金规则（含按价格分档的类目） |
| `data/noon-fbn-size-tiers.json` | FBN 出库费的尺寸档、包材重量和重量上限 |
| `src/noon-fees.ts` | 佣金、FBN 出库费、每件利润、目标利润率反推售价的计算函数，无依赖 |

### 用法（Node.js 22.18+ 可以直接运行 TypeScript）

```js
import { FEE_CATEGORIES, referralFee, fbnOutboundFee, profit } from './src/noon-fees.ts';

const home = FEE_CATEGORIES.find(c => c.id === 'home');
referralFee(home.ae, 65);                       // 9.75 AED（家居类阿联酋 15%）
fbnOutboundFee('ae', [26, 8, 8], 0.4, 65);      // 标准包裹，计费 0.5 kg，9.5 AED

profit({
  market: 'ae', price: 65, category: home, fulfillmentFee: 9.5,
  costCny: 20, freightCny: 6, otherCny: 2,
  cnyPerUnit: 3.6725 / 7.1,  // 1 美元 = 3.6725 AED，美元兑人民币按 7.1
  feeVat: true,
}).profit;                                       // 27.21 AED
```

### 计算规则

- **售价含 VAT**：阿联酋 5%，沙特 15%。
- **佣金**按类目收，每件最低 1 AED / 1 SAR。分档有两种：`item` 是整件按售价所在档收（如母婴售价 ≤50 收 8%，>50 整件 15%）；`portion` 是分段累计（如家具 750 以内 15%，超出部分 10%）。
- **FBN 出库费**：按包装最长、中、短边确定尺寸档，计费重量 = 单件重量 + 包材重量，四舍五入到 50 g，再按售价是否超过 25 查表。额外超大件和大件（Bulky）的新费率官方表未列出，函数返回 `null`。
- **Noon 的费用不含 VAT**，开票另加。`feeVat: true` 时把这部分算进成本。
- 佣金按含税售价计算，结果偏保守。

## 中文操作指南

- [Noon 佣金和费用明细（2026）](https://betternoon.com/guides/noon-fees/)
- [Noon 入驻条件与费用](https://betternoon.com/guides/noon-seller-registration/)
- [Noon 产品上架流程与规则](https://betternoon.com/guides/noon-listing-process/)
- [Noon 批量上品教程：NIS 表格和上架软件](https://betternoon.com/guides/noon-bulk-listing/)
- [Noon 跟卖怎么做：N 码和 Z 码](https://betternoon.com/guides/noon-follow-sell/)
- [Noon 产品图片要求](https://betternoon.com/guides/noon-image-requirements/)
- [Noon FBN 怎么做](https://betternoon.com/guides/noon-fbn-guide/)
- [Noon 约仓流程：预约、改期、取消](https://betternoon.com/guides/noon-asn-booking/)
- [Noon 卖家后台入口与中文导航](https://betternoon.com/guides/noon-seller-center/)

## 数据来源

1. [Fulfilled by noon (FBN) fees in UAE](https://helpcenter.noon.partners/en/category/fulfilled-by-noon-fbn/fulfilled-by-noon-fbn-fees-in-uae)
2. [Fulfilled by noon (FBN) fees in KSA](https://helpcenter.noon.partners/en/category/fulfilled-by-noon-fbn/fulfilled-by-noon-fbn-fees-in-ksa)
3. [How to calculate the FBN outbound fee（UAE）](https://helpcenter.noon.partners/en/category/fulfilled-by-noon-fbn/how-to-calculate-the-fbn-outbound-fee-and-the-inventory-removal-fee-in-uae)
4. [Noon 官方 Fees and Revenue Calculator](https://helpcenter.noon.partners/en/fees-revenue-calculator?tab=existing-product&country=ae)

官方页面之间的出入：阿联酋大信封件售价 25 以上的出库费，费用页写 9 AED、计算说明页写 8.5 AED，这里按费用页；沙特的价格分界写的是“<25”和“>25”，正好 25 SAR 这里按高档计算。

费用表有更新或发现错误，欢迎提 Issue 或 PR。

## 关于

由 [BetterNoon](https://betternoon.com/) 整理维护。BetterNoon 是面向中国卖家的 Noon 上架和运营工具（采集、AI 英阿文、批量上品、FBN 约仓），与 Noon 官方没有隶属关系。

## License

MIT
