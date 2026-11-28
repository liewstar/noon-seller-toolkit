#!/usr/bin/env node
/**
 * Zero-dependency Model Context Protocol (MCP) stdio server for Noon sellers (UAE & KSA).
 * Tools:
 *   - calculate_noon_profit: UAE/KSA referral fee, FBN outbound fee, VAT and profit per unit
 *   - lookup_noon_category: Search 6,783 Noon leaf categories in Chinese or English
 *   - calculate_ngs_weight: Volumetric & chargeable weight for Noon Global Shipping (NGS)
 *   - diagnose_noon_issue: Explain Noon View issue / NGS / FBN / NIS error messages in Chinese
 *
 * Requires Node.js 22.18+ (native TypeScript stripping) or Node.js 20+ with JSON data.
 * Source & full web tools: https://betternoon.com/tools/
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FEE_CATEGORIES, MARKETS, describeRule, fbnOutboundFee, priceForMargin, profit } from '../src/noon-fees.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const taxonomy = JSON.parse(readFileSync(resolve(ROOT, 'data/noon-taxonomy-zh.json'), 'utf8'));
const issuesDoc = JSON.parse(readFileSync(resolve(ROOT, 'data/noon-offer-issues.json'), 'utf8'));

const flatCategories = [];
for (const family of taxonomy.families) {
  for (const type of family.types) {
    for (const sub of type.subtypes) {
      flatCategories.push({
        familyEn: family.en, familyZh: family.zh,
        typeEn: type.en, typeZh: type.zh,
        subEn: sub.en, subZh: sub.zh,
        fulltype: sub.fulltype,
        brandRequired: sub.brandRequired,
        hasVariants: sub.hasVariants,
        searchText: `${family.zh} ${family.en} ${type.zh} ${type.en} ${sub.zh} ${sub.en} ${(sub.kw || []).join(' ')} ${sub.fulltype}`.toLowerCase(),
      });
    }
  }
}

const TOOLS = [
  {
    name: 'calculate_noon_profit',
    description: '计算 Noon 阿联酋(ae)或沙特(sa)商品的佣金、FBN 出库费、VAT、每件利润与目标利润率建议售价。',
    inputSchema: {
      type: 'object',
      properties: {
        market: { type: 'string', enum: ['ae', 'sa'], description: 'ae=阿联酋(AED, VAT 5%), sa=沙特(SAR, VAT 15%)' },
        categoryId: { type: 'string', description: '类目 ID，如 home, fashion, toys, baby, pets, sports, automotive, stationery' },
        price: { type: 'number', description: '含税售价（AED 或 SAR）' },
        lengthCm: { type: 'number', description: '包装长（cm），默认 20' },
        widthCm: { type: 'number', description: '包装宽（cm），默认 15' },
        heightCm: { type: 'number', description: '包装高（cm），默认 10' },
        weightG: { type: 'number', description: '单件重量（克），默认 400' },
        costCny: { type: 'number', description: '采购成本（人民币）' },
        freightCny: { type: 'number', description: '头程运费（人民币），默认 0' },
        usdCny: { type: 'number', description: '美元兑人民币汇率，默认 7.1' },
        targetMarginPct: { type: 'number', description: '目标利润率百分比（如 20），可选' },
      },
      required: ['market', 'categoryId', 'price', 'costCny'],
    },
  },
  {
    name: 'lookup_noon_category',
    description: '按中文或英文关键词检索 Noon 全部 6,783 个末级类目，返回完整类目路径、品牌是否必填及是否支持多规格。',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: '商品中文或英文名称，多个词用空格分隔，例如 "保温杯" 或 "phone case"' },
        limit: { type: 'number', description: '返回条数上限（默认 10，最大 25）' },
      },
      required: ['query'],
    },
  },
  {
    name: 'calculate_ngs_weight',
    description: '计算 Noon NGS（中国直发）商品的体积重（长×宽×高÷5000）与预估计费重量。',
    inputSchema: {
      type: 'object',
      properties: {
        weightG: { type: 'number', description: '实际重量（克）' },
        lengthCm: { type: 'number', description: '包装长（厘米）' },
        widthCm: { type: 'number', description: '包装宽（厘米）' },
        heightCm: { type: 'number', description: '包装高（厘米）' },
      },
      required: ['weightG', 'lengthCm', 'widthCm', 'heightCm'],
    },
  },
  {
    name: 'diagnose_noon_issue',
    description: '诊断 Noon 卖家后台 View issue 英文报错、NGS 跨境错误、FBN 约仓或 NIS 表格报错，返回中文原因和排查步骤。',
    inputSchema: {
      type: 'object',
      properties: {
        errorText: { type: 'string', description: '报错英文、错误代码或中文关键词，如 "Unable to list for International Sale" 或 "psku_active"' },
      },
      required: ['errorText'],
    },
  },
];

function handleToolCall(name, args = {}) {
  if (name === 'calculate_noon_profit') {
    const market = args.market === 'sa' ? 'sa' : 'ae';
    const category = FEE_CATEGORIES.find(c => c.id === args.categoryId) || FEE_CATEGORIES[0];
    const price = Number(args.price);
    const dims = [Number(args.lengthCm || 20), Number(args.widthCm || 15), Number(args.heightCm || 10)];
    const weightKg = Number(args.weightG || 400) / 1000;
    const usdCny = Number(args.usdCny || 7.1);
    const peg = market === 'ae' ? 3.6725 : 3.75;
    const outbound = fbnOutboundFee(market, dims, weightKg, price);
    if (!outbound) {
      return { error: '尺寸或重量超出标准 FBN 费率表范围', source: 'https://betternoon.com/tools/noon-profit-calculator/' };
    }
    const base = {
      market, category, costCny: Number(args.costCny || 0), freightCny: Number(args.freightCny || 0), otherCny: 0,
      cnyPerUnit: peg / usdCny, feeVat: true,
    };
    const res = profit({ ...base, price, fulfillmentFee: outbound.fee });
    const target = Number(args.targetMarginPct);
    const suggestedPrice = Number.isFinite(target) && target > 0 && target < 90
      ? priceForMargin(base, target / 100, s => fbnOutboundFee(market, dims, weightKg, s)?.fee ?? NaN)
      : null;
    return {
      market,
      currency: MARKETS[market].currency,
      category: category.label,
      commissionRule: describeRule(category[market], MARKETS[market].currency),
      fbnTier: outbound.tier.label,
      fbnFee: outbound.fee,
      referralFee: Number(res.referral.toFixed(2)),
      salesVat: Number(res.salesVat.toFixed(2)),
      feesVat: Number(res.feesVat.toFixed(2)),
      profit: Number(res.profit.toFixed(2)),
      profitCny: Number((res.profit / base.cnyPerUnit).toFixed(2)),
      marginPct: Number((res.margin * 100).toFixed(1)),
      suggestedPrice: suggestedPrice ? Number(suggestedPrice.toFixed(2)) : null,
      source: 'https://betternoon.com/tools/noon-profit-calculator/',
    };
  }

  if (name === 'lookup_noon_category') {
    const terms = String(args.query || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    const limit = Math.min(25, Math.max(1, Number(args.limit || 10)));
    const matches = flatCategories
      .filter(row => terms.every(t => row.searchText.includes(t)))
      .slice(0, limit)
      .map(({ searchText, ...rest }) => rest);
    return {
      query: args.query,
      totalMatches: matches.length,
      capturedAt: taxonomy.capturedAt,
      results: matches,
      source: 'https://betternoon.com/tools/noon-category-lookup/',
    };
  }

  if (name === 'calculate_ngs_weight') {
    const actualKg = Number(args.weightG) / 1000;
    const volumeCm3 = Number(args.lengthCm) * Number(args.widthCm) * Number(args.heightCm);
    const volumetricKg = volumeCm3 / 5000;
    const chargeableKg = Math.max(actualKg, volumetricKg);
    return {
      actualKg: Number(actualKg.toFixed(3)),
      volumeCm3: Math.round(volumeCm3),
      volumetricKg: Number(volumetricKg.toFixed(3)),
      chargeableKg: Number(chargeableKg.toFixed(3)),
      billedBy: volumetricKg > actualKg ? 'volumetric' : 'actual',
      note: '最终计费重以 Noon 后台显示为准。',
      source: 'https://betternoon.com/tools/ngs-weight-calculator/',
    };
  }

  if (name === 'diagnose_noon_issue') {
    const terms = String(args.errorText || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = issuesDoc.items.filter(item => {
      const hay = `${item.code} ${item.label} ${item.groupLabel} ${item.summary} ${item.cause} ${item.keywords.join(' ')}`.toLowerCase();
      return terms.every(t => hay.includes(t));
    });
    return {
      query: args.errorText,
      matched: matches.length,
      items: matches,
      source: 'https://betternoon.com/tools/noon-issue-checker/',
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

let buffer = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => {
  buffer += chunk;
  let nl;
  while ((nl = buffer.indexOf('\n')) !== -1) {
    const line = buffer.slice(0, nl).trim();
    buffer = buffer.slice(nl + 1);
    if (!line) continue;
    let req;
    try { req = JSON.parse(line); } catch { continue; }
    if (req.id === undefined) continue;
    const reply = result => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id: req.id, result })}\n`);
    const fail = (code, message) => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id: req.id, error: { code, message } })}\n`);
    try {
      if (req.method === 'initialize') {
        reply({ protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'noon-seller-mcp', version: '0.2.0' } });
      } else if (req.method === 'tools/list') {
        reply({ tools: TOOLS });
      } else if (req.method === 'tools/call') {
        const out = handleToolCall(req.params?.name, req.params?.arguments);
        reply({ content: [{ type: 'text', text: JSON.stringify(out, null, 2) }] });
      } else if (req.method === 'ping') {
        reply({});
      } else {
        fail(-32601, `Method not found: ${req.method}`);
      }
    } catch (err) {
      fail(-32000, err instanceof Error ? err.message : String(err));
    }
  }
});
