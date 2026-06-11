import type { BlindDefinition } from './blinds';

export type ContractChoice = 'safe' | 'risky';

export const CONTRACT_TARGET_MULT: Record<ContractChoice, number> = {
  safe: 0.85,
  risky: 1.15,
};

export const CONTRACT_REWARD_MULT: Record<ContractChoice, number> = {
  safe: 0.75,
  risky: 1,
};

export function canOfferContract(blind: BlindDefinition): boolean {
  return blind.blindType === 'small' || blind.blindType === 'big';
}

export function getContractLabel(choice: ContractChoice): string {
  return choice === 'safe' ? 'Güvenli Sözleşme' : 'Riskli Sözleşme';
}

export function getContractTargetScore(
  blind: BlindDefinition,
  choice: ContractChoice,
): number {
  return Math.round(blind.targetScore * CONTRACT_TARGET_MULT[choice]);
}

export function getContractRewardMoney(
  blind: BlindDefinition,
  choice: ContractChoice,
): number {
  return Math.round(blind.rewardMoney * CONTRACT_REWARD_MULT[choice]);
}

/** Short HUD message after picking a contract. */
export function getContractDescription(choice: ContractChoice): string {
  if (choice === 'safe') {
    return 'Güvenli sözleşme: düşük hedef, düşük ödül';
  }
  return 'Riskli sözleşme: yüksek hedef, anında bonus';
}

/** Blind intro — shown under each contract button. */
export function getContractPreview(
  choice: ContractChoice,
  blind: BlindDefinition,
): string {
  const target = getContractTargetScore(blind, choice);
  const reward = getContractRewardMoney(blind, choice);
  if (choice === 'safe') {
    return `Hedef: ${target}\nBlind ödülü: $${reward}\nSeçince bonus yok`;
  }
  return `Hedef: ${target}\nBlind ödülü: $${reward}\nSeçince: +$8 veya\nrastgele el +2 lv`;
}
