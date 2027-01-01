// KY family rules page. Edit the wording here; numbers come from KY_RULES in config.ts.
import { KY_RULES as R } from '../engine/config';

export function kyRulesHTML(): string {
  return `<section>
  <h2>KY 规则</h2>
  <ul>
    <li>每人 ${R.handSize} 张，庄家多一张。胡牌：四组加一对。</li>
    <li>风杠：自己回合，手里有东南西北各一张可以杠，补一张牌。得牌不能代替。算 ${R.hu.concealedKongHonor} 胡，不算四风会齐。</li>
    <li>底胡 ${R.baseHu}，封顶 ${R.capPoints}。</li>
    <li>牌墙剩 ${R.reserveTiles} 张就流局。</li>
    <li>白板不当花。</li>
    <li>听牌提示：房主可以开关。</li>
  </ul>
  <p>其他规则见下面。</p>
</section>`;
}
