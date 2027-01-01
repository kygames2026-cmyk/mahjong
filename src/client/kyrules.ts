// KY family rules page. Edit the wording here; numbers come from KY_RULES in config.ts.
import { KY_RULES as R } from '../engine/config';

export function kyRulesHTML(): string {
  return `<section>
  <h2>KY 规则 (KY Rules)</h2>
  <ul>
    <li>每人 ${R.handSize} 张，庄家多一张。胡牌：四组加一对。<br>${R.handSize} tiles each, dealer one more. Win with 4 sets and a pair.</li>
    <li>风杠：自己回合，手里有东南西北各一张可以杠，补一张牌。得牌不能代替。算 ${R.hu.concealedKongHonor} 胡，不算四风会齐。<br>Wind Kong: on your turn, East + South + West + North make one kong, and you draw a replacement. Wilds can't stand in. Worth ${R.hu.concealedKongHonor}.</li>
    <li>底胡 ${R.baseHu}，封顶 ${R.capPoints}。<br>Base ${R.baseHu}, maximum ${R.capPoints}.</li>
    <li>牌墙剩 ${R.reserveTiles} 张就流局。<br>The hand is a draw when ${R.reserveTiles} tiles remain.</li>
    <li>白板不当花。<br>White Dragon is not a flower.</li>
    <li>听牌提示：房主可以开关。<br>The host can turn the ting announcement on or off.</li>
  </ul>
  <p>其他规则见下面。Other rules are below.</p>
</section>`;
}
