// What the compiler and the program in `cart.bray` answer for a number of sacks on line 30. The page shows these answers
// without running Bray, so `npm run check-program` compares them with the real ones.

/** The most that still fits. The cart holds ten sacks, and three are on it already. */
const ROOM = 7;

export const START = 8;

/** Returns null for anything that isn't a number of sacks. */
export function answer(text) {
  if (!/^\d+$/.test(text)) {
    return null;
  }

  const amount = Number(text);

  if (amount > ROOM) {
    return { error: ["error E7149: cannot establish call requirement", `\`(${amount} <= (10 - cart.sacks))\``] };
  }

  const weight = (3 + amount) * 25;
  return { output: `${weight} kg. ${weight > 200 ? "The donkey refuses" : "The donkey considers it"}` };
}
