export function calculateTotal(amounts: string): number {
  if (!amounts || amounts.trim() === "") {
    return 0;
  }

  // Split by both commas and newlines, filter out empty strings
  const amountArray = amounts
    .split(/[,\n]+/)
    .map((amt) => amt.trim())
    .filter((amt) => amt !== "")
    .map((amt) => parseFloat(amt));

  // Sum all valid numbers
  return amountArray
    .filter((amt) => !isNaN(amt))
    .reduce((sum, amt) => sum + amt, 0);
}
