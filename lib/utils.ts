import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const isValidTC = (value: string) => {
  if (!/^[1-9][0-9]{9}[02468]$/.test(value)) return false; 

  const digits = value.split("").map(Number);
  
  const oddSum = digits[0] + digits[2] + digits[4] + digits[6] + digits[8];
  const evenSum = digits[1] + digits[3] + digits[5] + digits[7];
  
  const tenthDigit = (oddSum * 7 - evenSum) % 10;
  
  const totalFirstTen = digits.slice(0, 10).reduce((a, b) => a + b, 0);
  const eleventhDigit = totalFirstTen % 10;

  return digits[9] === tenthDigit && digits[10] === eleventhDigit;
};