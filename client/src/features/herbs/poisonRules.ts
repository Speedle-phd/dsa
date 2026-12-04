// Giftprobe (DSA5 Regelwerk, S. 341): three attributes of 10 + level, FW = level, modified by the victim's ZK or SK.
// Success = the full effect, failure = the weaker one. Mirrors server/src/utils/herbs/drugs.ts poisonCheck.
export function poisonCheck(level: number, resistance: number, rolls: readonly number[]) {
   if (rolls.length !== 3 || rolls.some((roll) => !Number.isInteger(roll) || roll < 1 || roll > 20)) return null
   const target = 10 + level - resistance
   const spent = rolls.reduce((sum, roll) => sum + Math.max(0, roll - target), 0)
   const ones = rolls.filter((roll) => roll === 1).length
   const twenties = rolls.filter((roll) => roll === 20).length
   // Doppel-1 succeeds and Doppel-20 fails regardless of the remaining points (RW S. 24)
   const success = twenties >= 2 ? false : ones >= 2 ? true : level - spent >= 0
   return { success, target }
}
